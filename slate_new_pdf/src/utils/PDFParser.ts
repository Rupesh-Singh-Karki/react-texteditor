import * as pdfjsLib from 'pdfjs-dist'
import type { Descendant } from 'slate'
import type { CustomElement, CustomText } from '../types/slate'

// Set up the worker for pdfjs - using local worker file
pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'

const { OPS } = pdfjsLib

export interface PdfTextRun {
  text: string
  fontName?: string
  fontFamily?: string
  fontSize?: number
  color?: string
  backgroundColor?: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strikethrough?: boolean
  x: number
  y: number
  width?: number
  height?: number
  transform?: number[]
  hasEOL?: boolean
}

export interface PdfImageAsset {
  id: string
  page: number
  dataUrl?: string
  width?: number
  height?: number
  contentType?: string
  x?: number
  y?: number
  transform?: number[]
}

export type PdfAlignment = 'left' | 'center' | 'right' | 'justify'

export interface PdfLine {
  runs: PdfTextRun[]
  alignment?: PdfAlignment
  y: number
  x: number
  width: number
  height: number
}

export interface PdfPageContent {
  pageNumber: number
  width: number
  height: number
  text: PdfTextRun[]
  lines: PdfLine[]
  images: PdfImageAsset[]
}

export interface PdfExtractionMetadata {
  title?: string
  author?: string
  subject?: string
  keywords?: string[]
  creationDate?: string
  modificationDate?: string
  creator?: string
  producer?: string
  language?: string
}

export interface PdfExtractionResult {
  pages: PdfPageContent[]
  metadata?: PdfExtractionMetadata
}

const clampByte = (value: number): number => {
  if (Number.isNaN(value)) return 0
  return Math.min(255, Math.max(0, Math.round(value)))
}

const rgbToHex = (r: number, g: number, b: number): string => {
  const toHex = (component: number) => clampByte(component).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

const cmykToRgb = (c: number, m: number, y: number, k: number): { r: number; g: number; b: number } => {
  const r = 255 * (1 - c) * (1 - k)
  const g = 255 * (1 - m) * (1 - k)
  const b = 255 * (1 - y) * (1 - k)
  return { r, g, b }
}

const normalizeColorArgs = (args: number[]): string | undefined => {
  if (!args || args.length === 0) return undefined

  switch (args.length) {
    case 1:
      // grayscale
      return rgbToHex(args[0] * 255, args[0] * 255, args[0] * 255)
    case 3:
      return rgbToHex(args[0] * 255, args[1] * 255, args[2] * 255)
    case 4: {
      const { r, g, b } = cmykToRgb(args[0], args[1], args[2], args[3])
      return rgbToHex(r, g, b)
    }
    default:
      return undefined
  }
}

// Detect font styles from font name
const detectFontStyles = (fontName: string): { bold?: boolean; italic?: boolean } => {
  const name = (fontName || '').toLowerCase()
  return {
    bold: name.includes('bold') || name.includes('black') || name.includes('heavy'),
    italic: name.includes('italic') || name.includes('oblique'),
  }
}

// Get base font family from font name
const extractFontFamily = (fontName: string, styleFamily?: string): string | undefined => {
  if (styleFamily) return styleFamily
  
  // Remove common suffixes
  const cleaned = (fontName || '')
    .replace(/[-+].*$/, '') // Remove everything after - or +
    .replace(/_(Bold|Italic|Regular|Light|Medium|Heavy|Black).*$/i, '')
    .trim()
  
  return cleaned || undefined
}

// Detect text alignment based on x positions and page width
const detectLineAlignment = (runs: PdfTextRun[], pageWidth: number): PdfAlignment => {
  if (runs.length === 0) return 'left'
  
  const leftMost = Math.min(...runs.map(r => r.x))
  const rightMost = Math.max(...runs.map(r => r.x + (r.width || 0)))
  const lineWidth = rightMost - leftMost
  const centerX = leftMost + lineWidth / 2
  const pageCenterX = pageWidth / 2
  
  const leftMargin = leftMost
  const rightMargin = pageWidth - rightMost
  const centerOffset = Math.abs(centerX - pageCenterX)
  
  // Check if centered (within 5% of page center)
  if (centerOffset < pageWidth * 0.05 && Math.abs(leftMargin - rightMargin) < pageWidth * 0.1) {
    return 'center'
  }
  
  // Check if right-aligned (small right margin, large left margin)
  if (rightMargin < pageWidth * 0.1 && leftMargin > pageWidth * 0.3) {
    return 'right'
  }
  
  // Check if justified (text spans most of the line width)
  if (lineWidth > pageWidth * 0.7 && runs.length > 3) {
    return 'justify'
  }
  
  // Default to left
  return 'left'
}

const deriveTextColors = async (page: any, itemCount: number): Promise<(string | undefined)[]> => {
  const colors: (string | undefined)[] = new Array(itemCount).fill(undefined)
  let currentColor = '#000000'
  let textItemIndex = 0

  const operatorList = await page.getOperatorList()

  operatorList.fnArray.forEach((fnId: number, idx: number) => {
    const args = operatorList.argsArray[idx] as number[]

    switch (fnId) {
      case OPS.setFillRGBColor:
        currentColor = normalizeColorArgs(args) ?? currentColor
        break
      case OPS.setFillGray:
        currentColor = normalizeColorArgs([args[0]]) ?? currentColor
        break
      case OPS.setFillCMYKColor:
        currentColor = normalizeColorArgs(args) ?? currentColor
        break
      case OPS.setFillColor:
        if (Array.isArray(args) && typeof args[0] === 'number') {
          currentColor = rgbToHex(args[0], args[0], args[0])
        }
        break
      case OPS.showText:
      case OPS.showSpacedText:
      case OPS.nextLineShowText:
      case OPS.nextLineSetSpacingShowText:
        if (textItemIndex < colors.length) {
          colors[textItemIndex] = currentColor
          textItemIndex += 1
        }
        break
      default:
        break
    }
  })

  return colors
}

const toDataUrlFromImageData = (width: number, height: number, rawData: Uint8ClampedArray | Uint8Array): string | undefined => {
  if (typeof document === 'undefined') return undefined
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) return undefined

  const imageData = context.createImageData(width, height)

  if (rawData.length === width * height * 4) {
    imageData.data.set(rawData)
  } else if (rawData.length === width * height * 3) {
    // Expand RGB to RGBA
    for (let src = 0, dest = 0; src < rawData.length; src += 3, dest += 4) {
      imageData.data[dest] = rawData[src]
      imageData.data[dest + 1] = rawData[src + 1]
      imageData.data[dest + 2] = rawData[src + 2]
      imageData.data[dest + 3] = 255
    }
  } else {
    return undefined
  }

  context.putImageData(imageData, 0, 0)
  return canvas.toDataURL('image/png')
}

const inlineImageToDataUrl = (inlineImage: any): PdfImageAsset | undefined => {
  if (!inlineImage) return undefined
  const width = inlineImage.width ?? inlineImage?.w
  const height = inlineImage.height ?? inlineImage?.h
  const data: Uint8ClampedArray | Uint8Array | undefined = inlineImage.imageData?.data ?? inlineImage.data
  if (!width || !height || !data) return undefined

  const dataUrl = toDataUrlFromImageData(width, height, data)
  return {
    id: `inline-${Math.random().toString(36).slice(2)}`,
    page: 0,
    width,
    height,
    contentType: 'image/png',
    dataUrl,
  }
}

const getImageObject = (page: any, name: string): Promise<any> =>
  new Promise((resolve) => {
    if (!page?.objs) {
      resolve(undefined)
      return
    }

    try {
      page.objs.get(name, (image: any) => resolve(image))
    } catch (error) {
      console.warn('Unable to read image object', error)
      resolve(undefined)
    }
  })

const imageObjectToAsset = (image: any, pageNumber: number, name: string): PdfImageAsset | undefined => {
  if (!image) return undefined

  const width = image.width ?? image.bitmap?.width ?? image.imageData?.width
  const height = image.height ?? image.bitmap?.height ?? image.imageData?.height
  const rawData: Uint8ClampedArray | Uint8Array | undefined =
    image.bitmap?.data ?? image.data ?? image.imageData?.data

  if (!width || !height || !rawData) return undefined

  const dataUrl = toDataUrlFromImageData(width, height, rawData)

  return {
    id: `${pageNumber}-${name}`,
    page: pageNumber,
    width,
    height,
    contentType: dataUrl?.includes('image/png') ? 'image/png' : 'image/jpeg',
    dataUrl,
  }
}

const extractImagesFromPage = async (page: any, pageNumber: number): Promise<PdfImageAsset[]> => {
  const images: PdfImageAsset[] = []
  const operatorList = await page.getOperatorList()
  const deferredImages = new Set<string>()

  operatorList.fnArray.forEach((fnId: number, idx: number) => {
    const args = operatorList.argsArray[idx]
    switch (fnId) {
      case OPS.paintInlineImageXObject: {
        const inlineAsset = inlineImageToDataUrl(args?.[0])
        if (inlineAsset) {
          inlineAsset.page = pageNumber
          images.push(inlineAsset)
        }
        break
      }
      case OPS.paintImageXObject:
      case OPS.paintImageMaskXObject:
        if (args?.[0]) {
          deferredImages.add(args[0])
        }
        break
      default:
        break
    }
  })

  for (const name of deferredImages) {
    const image = await getImageObject(page, name)
    const asset = imageObjectToAsset(image, pageNumber, name)
    if (asset) {
      images.push(asset)
    }
  }

  return images
}

const computeFontSizeFromTransform = (transform: number[]): number => {
  if (!transform || transform.length < 4) return 0
  const scaleX = transform[0]
  const skewY = transform[1]
  return Math.round(Math.hypot(scaleX, skewY) * 100) / 100
}

export const extractPDFContent = async (file: File): Promise<PdfExtractionResult> => {
  const arrayBuffer = await file.arrayBuffer()
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer })
  const pdf = await loadingTask.promise

  const metadataResult = await pdf.getMetadata().catch(() => undefined)
  const info = metadataResult?.info as Record<string, any> | undefined
  const metadataStream = metadataResult?.metadata as { get?: (key: string) => string | undefined } | undefined

  const keywordRaw = info?.Keywords ?? info?.keywords
  const creationRaw = info?.CreationDate ?? info?.creationDate
  const modifiedRaw = info?.ModDate ?? info?.modDate

  const metadata: PdfExtractionMetadata | undefined = metadataResult
    ? {
        title: info?.Title ?? info?.title ?? undefined,
        author: info?.Author ?? info?.author ?? undefined,
        subject: info?.Subject ?? info?.subject ?? undefined,
        keywords: keywordRaw
          ? String(keywordRaw)
              .split(',')
              .map((keyword: string) => keyword.trim())
              .filter(Boolean)
          : undefined,
        creationDate: creationRaw ?? undefined,
        modificationDate: modifiedRaw ?? undefined,
        creator: info?.Creator ?? info?.creator ?? undefined,
        producer: info?.Producer ?? info?.producer ?? undefined,
        language: metadataStream?.get?.('dc:language') ?? undefined,
      }
    : undefined

  const pages: PdfPageContent[] = []

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber)
    const viewport = page.getViewport({ scale: 1 })
    const textContent = await page.getTextContent({ includeMarkedContent: true })
    const colors = await deriveTextColors(page, textContent.items.length)
    const images = await extractImagesFromPage(page, pageNumber)

    const textRuns: PdfTextRun[] = textContent.items.map((item: any, index: number) => {
      const transform = item.transform || [1, 0, 0, 1, 0, 0]
      const fontSize = computeFontSizeFromTransform(transform)
      const style = textContent.styles?.[item.fontName] ?? {}
      const fontStyles = detectFontStyles(item.fontName || '')
      
      return {
        text: item.str,
        fontName: item.fontName,
        fontFamily: extractFontFamily(item.fontName, style.fontFamily),
        fontSize,
        color: colors[index],
        bold: fontStyles.bold,
        italic: fontStyles.italic,
        x: transform[4],
        y: transform[5],
        width: item.width,
        height: item.height,
        transform,
        hasEOL: item.hasEOL,
      }
    })

    // Group text runs into lines
    const lines = groupRunsIntoLines(textRuns)
    const linesWithAlignment: PdfLine[] = lines.map((lineRuns) => {
      const alignment = detectLineAlignment(lineRuns, viewport.width)
      const minY = Math.min(...lineRuns.map(r => r.y))
      const maxY = Math.max(...lineRuns.map(r => r.y + (r.height || 0)))
      const minX = Math.min(...lineRuns.map(r => r.x))
      const maxX = Math.max(...lineRuns.map(r => r.x + (r.width || 0)))
      
      return {
        runs: lineRuns,
        alignment,
        y: minY,
        x: minX,
        width: maxX - minX,
        height: maxY - minY,
      }
    })

    pages.push({
      pageNumber,
      width: viewport.width,
      height: viewport.height,
      text: textRuns,
      lines: linesWithAlignment,
      images,
    })
  }

  return {
    pages,
    metadata,
  }
}

const createTextNodeFromRun = (run: PdfTextRun): CustomText => {
  const node: CustomText = {
    text: run.text,
  }
  
  if (run.color && run.color !== '#000000') node.color = run.color
  if (run.backgroundColor) node.backgroundColor = run.backgroundColor
  if (run.fontFamily) node.fontFamily = run.fontFamily
  if (run.fontSize) node.fontSize = `${run.fontSize}pt`
  if (run.bold) node.bold = true
  if (run.italic) node.italic = true
  if (run.underline) node.underline = true
  if (run.strikethrough) node.strikethrough = true
  
  return node
}

const lineToParagraph = (line: PdfLine): CustomElement => {
  const children: CustomText[] = []

  line.runs.forEach((run, index) => {
    if (!run.text) {
      return
    }

    // Add space between runs if needed
    if (
      children.length > 0 &&
      !children[children.length - 1].text.endsWith(' ') &&
      !run.text.startsWith(' ')
    ) {
      children.push({ text: ' ' })
    }

    children.push(createTextNodeFromRun(run))

    // Handle hyphenation
    if (index === line.runs.length - 1 && run.text.endsWith('-') && !run.hasEOL) {
      children.push({ text: ' ' })
    }
  })

  if (children.length === 0) {
    children.push({ text: '' })
  }

  const paragraph: any = {
    type: 'paragraph',
    children,
  }

  // Add alignment if not left
  if (line.alignment && line.alignment !== 'left') {
    paragraph.align = line.alignment
  }

  return paragraph as CustomElement
}

const groupRunsIntoLines = (runs: PdfTextRun[]): PdfTextRun[][] => {
  if (runs.length === 0) return []

  const lines: PdfTextRun[][] = []
  let currentLine: PdfTextRun[] = []
  let referenceY: number | undefined

  runs.forEach((run) => {
    if (!currentLine.length) {
      currentLine.push(run)
      referenceY = run.y
      return
    }

    const threshold = (run.fontSize ?? currentLine[0].fontSize ?? 12) * 1.2
    if (referenceY !== undefined && Math.abs(run.y - referenceY) > threshold) {
      lines.push(currentLine)
      currentLine = [run]
      referenceY = run.y
    } else {
      currentLine.push(run)
      referenceY = referenceY ?? run.y
    }
  })

  if (currentLine.length) {
    lines.push(currentLine)
  }

  return lines
}

const buildSlateFromExtraction = (extraction: PdfExtractionResult): Descendant[] => {
  const nodes: Descendant[] = []

  extraction.pages.forEach((page, pageIndex) => {
    // Add page separator for multi-page documents
    if (pageIndex > 0) {
      nodes.push({
        type: 'paragraph',
        children: [{ text: '───────────────────────────────────' }],
      })
      nodes.push({
        type: 'paragraph',
        children: [{ text: `Page ${page.pageNumber}`, bold: true }],
      })
    }

    // Use the pre-computed lines with alignment information
    page.lines.forEach((line) => {
      nodes.push(lineToParagraph(line))
    })

    // Add images with their positions
    page.images.forEach((image) => {
      if (!image.dataUrl) return
      nodes.push({
        type: 'image',
        url: image.dataUrl,
        width: image.width,
        height: image.height,
        children: [{ text: '' }],
      } as CustomElement)
    })

    // Add spacing between pages
    if (pageIndex < extraction.pages.length - 1) {
      nodes.push({
        type: 'paragraph',
        children: [{ text: '' }],
      })
    }
  })

  if (nodes.length === 0) {
    nodes.push({
      type: 'paragraph',
      children: [{ text: 'No text content found in PDF.' }],
    })
  }

  return nodes
}

export const parsePDFToSlate = async (file: File): Promise<Descendant[]> => {
  try {
    const extraction = await extractPDFContent(file)
    return buildSlateFromExtraction(extraction)
  } catch (error) {
    console.error('Error parsing PDF:', error)
    return [
      {
        type: 'paragraph',
        children: [
          {
            text: `Error reading PDF file: ${error instanceof Error ? error.message : 'Unknown error'}`,
          },
        ],
      },
    ]
  }
}

export const extractPDFText = async (file: File): Promise<string> => {
  try {
    const extraction = await extractPDFContent(file)
    const text = extraction.pages
      .map((page) => page.text.map((run) => run.text).join(' '))
      .join('\n')
    return text || 'No text content found in PDF.'
  } catch (error) {
    console.error('Error extracting PDF text:', error)
    return `Error reading PDF file: ${error instanceof Error ? error.message : 'Unknown error'}`
  }
}
