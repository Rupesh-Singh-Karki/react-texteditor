import JSZip from 'jszip'
import { XMLParser } from 'fast-xml-parser'

export type DocxAlignment = 'left' | 'center' | 'right' | 'justify'

export interface DocxTextRun {
  kind: 'text'
  text: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strikethrough?: boolean
  code?: boolean
  color?: string
  backgroundColor?: string
  fontFamily?: string
  fontSizePt?: number
}

export interface DocxBreakRun {
  kind: 'break'
}

export interface DocxImageRun {
  kind: 'image'
  imageId: string
  description?: string
}

export type DocxParagraphChild = DocxTextRun | DocxBreakRun | DocxImageRun

export interface DocxParagraph {
  id: string
  type:
    | 'paragraph'
    | 'heading-one'
    | 'heading-two'
    | 'heading-three'
    | 'heading-four'
    | 'heading-five'
    | 'heading-six'
    | 'list-item'
    | 'blockquote'
    | 'code-block'
  styleId?: string
  styleName?: string
  alignment?: DocxAlignment
  children: DocxParagraphChild[]
}

export interface DocxImage {
  id: string
  relationshipId: string
  filename: string
  contentType: string
  data: string
  widthEmus?: number
  heightEmus?: number
  description?: string
}

export interface DocxExtractionMetadata {
  totalParagraphs: number
  totalRuns: number
  documentTitle?: string
  author?: string
  createdAt?: string
  modifiedAt?: string
}

export interface DocxExtractionResult {
  paragraphs: DocxParagraph[]
  images: DocxImage[]
  metadata: DocxExtractionMetadata
}

type XmlNode = Record<string, any>

type StyleRunProps = Partial<Omit<DocxTextRun, 'kind' | 'text'>>

interface DocxStyleDefinition {
  styleId: string
  name?: string
  type?: string
  basedOn?: string
  runProps?: StyleRunProps
}

const parserOptions = {
  ignoreAttributes: false,
  attributeNamePrefix: '',
  removeNSPrefix: true,
  textNodeName: 'text',
  allowBooleanAttributes: true,
  parseTagValue: false,
}

const ensureArray = <T>(value: T | T[] | undefined | null): T[] => {
  if (value === undefined || value === null) return []
  return Array.isArray(value) ? value : [value]
}

const toHexColor = (value?: string | null): string | undefined => {
  if (!value || value === 'auto') return undefined
  const normalized = value.startsWith('#') ? value : `#${value}`
  return normalized.length === 4 || normalized.length === 7 ? normalized : undefined
}

const emuToPixels = (emu?: number): number | undefined => {
  if (emu === undefined) return undefined
  return Math.round(emu / 9525)
}

const extensionToMime = (filename: string): string => {
  const lower = filename.toLowerCase()
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg'
  if (lower.endsWith('.gif')) return 'image/gif'
  if (lower.endsWith('.bmp')) return 'image/bmp'
  if (lower.endsWith('.svg')) return 'image/svg+xml'
  if (lower.endsWith('.tif') || lower.endsWith('.tiff')) return 'image/tiff'
  return 'application/octet-stream'
}

const parseRunProps = (node?: XmlNode): StyleRunProps => {
  if (!node) return {}
  const props: StyleRunProps = {}

  if (node.b !== undefined) props.bold = true
  if (node.i !== undefined) props.italic = true
  if (node.u !== undefined) props.underline = true
  if (node.strike !== undefined || node.dstrike !== undefined) props.strikethrough = true
  if (node.highlight?.val) props.backgroundColor = toHexColor(node.highlight.val)
  if (node.color?.val) props.color = toHexColor(node.color.val)
  if (node.rFonts?.ascii) props.fontFamily = node.rFonts.ascii
  if (node.rFonts?.hAnsi && !props.fontFamily) props.fontFamily = node.rFonts.hAnsi
  if (node.sz?.val) props.fontSizePt = Number(node.sz.val) / 2

  return props
}

const mergeRunProps = (base: StyleRunProps, override: StyleRunProps): StyleRunProps => ({
  bold: override.bold ?? base.bold,
  italic: override.italic ?? base.italic,
  underline: override.underline ?? base.underline,
  strikethrough: override.strikethrough ?? base.strikethrough,
  code: override.code ?? base.code,
  color: override.color ?? base.color,
  backgroundColor: override.backgroundColor ?? base.backgroundColor,
  fontFamily: override.fontFamily ?? base.fontFamily,
  fontSizePt: override.fontSizePt ?? base.fontSizePt,
})

const buildStylesMap = (stylesXml?: string): Map<string, DocxStyleDefinition> => {
  const map = new Map<string, DocxStyleDefinition>()
  if (!stylesXml) return map

  const parser = new XMLParser(parserOptions)
  const stylesDoc = parser.parse(stylesXml)
  const styles = ensureArray(stylesDoc?.styles?.style)

  styles.forEach((style: XmlNode) => {
    if (!style?.styleId) return
    map.set(style.styleId, {
      styleId: style.styleId,
      name: style?.name?.val,
      type: style?.type,
      basedOn: style?.basedOn?.val,
      runProps: parseRunProps(style?.rPr),
    })
  })

  return map
}

const resolveStyleChain = (
  styleId: string | undefined,
  stylesMap: Map<string, DocxStyleDefinition>
): DocxStyleDefinition | undefined => {
  if (!styleId) return undefined
  const visited = new Set<string>()
  let currentId: string | undefined = styleId
  let resolved: DocxStyleDefinition | undefined

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId)
    const current = stylesMap.get(currentId)
    if (!current) break

    resolved = {
      styleId: resolved?.styleId ?? current.styleId,
      name: resolved?.name ?? current.name,
      type: resolved?.type ?? current.type,
      basedOn: current.basedOn,
      runProps: mergeRunProps(current.runProps ?? {}, resolved?.runProps ?? {}),
    }

    currentId = current.basedOn
  }

  return resolved
}

const extractImagesFromRelationships = async (
  zip: JSZip,
  relationshipsXml?: string
): Promise<Map<string, DocxImage>> => {
  const images = new Map<string, DocxImage>()
  if (!relationshipsXml) return images

  const parser = new XMLParser(parserOptions)
  const relsDoc = parser.parse(relationshipsXml)
  const relationships = ensureArray(relsDoc?.Relationships?.Relationship)

  for (const rel of relationships) {
    if (!rel?.Id || !rel?.Target) continue
    const target = rel.Target.startsWith('media/') ? rel.Target : `media/${rel.Target}`
    const file = zip.file(`word/${target}`)
    if (!file) continue

    const base64Data = await file.async('base64')
    const filename = target.split('/').pop() ?? target
    const contentType = extensionToMime(filename)

    images.set(rel.Id, {
      id: filename,
      relationshipId: rel.Id,
      filename,
      contentType,
      data: `data:${contentType};base64,${base64Data}`,
    })
  }

  return images
}

const parseDrawingDimensions = (drawing: XmlNode): { widthEmus?: number; heightEmus?: number; description?: string } => {
  const inline = drawing?.inline || drawing?.anchor
  const extent = inline?.extent
  const docPr = inline?.docPr

  return {
    widthEmus: extent?.cx ? Number(extent.cx) : undefined,
    heightEmus: extent?.cy ? Number(extent.cy) : undefined,
    description: docPr?.descr || docPr?.title,
  }
}

const classifyParagraphType = (styleName?: string, styleId?: string): DocxParagraph['type'] => {
  const reference = (styleName || styleId || '').toLowerCase()

  if (reference.includes('heading 1') || reference.includes('heading1')) return 'heading-one'
  if (reference.includes('heading 2') || reference.includes('heading2')) return 'heading-two'
  if (reference.includes('heading 3') || reference.includes('heading3')) return 'heading-three'
  if (reference.includes('heading 4') || reference.includes('heading4')) return 'heading-four'
  if (reference.includes('heading 5') || reference.includes('heading5')) return 'heading-five'
  if (reference.includes('heading 6') || reference.includes('heading6')) return 'heading-six'
  if (reference.includes('quote')) return 'blockquote'
  if (reference.includes('code')) return 'code-block'
  if (reference.includes('list')) return 'list-item'

  return 'paragraph'
}

const parseAlignment = (node?: XmlNode): DocxAlignment | undefined => {
  const value = node?.jc?.val
  if (!value) return undefined
  if (['left', 'center', 'right', 'both', 'justify'].includes(value)) {
    return value === 'both' ? 'justify' : value
  }
  return undefined
}

export const extractDocxContent = async (file: File): Promise<DocxExtractionResult> => {
  const arrayBuffer = await file.arrayBuffer()
  const zip = await JSZip.loadAsync(arrayBuffer)

  const documentXml = await zip.file('word/document.xml')?.async('string')
  if (!documentXml) {
    throw new Error('Could not locate word/document.xml in .docx archive')
  }

  const stylesXml = await zip.file('word/styles.xml')?.async('string')
  const relationshipsXml = await zip.file('word/_rels/document.xml.rels')?.async('string')
  const coreXml = await zip.file('docProps/core.xml')?.async('string')

  const stylesMap = buildStylesMap(stylesXml)
  const imagesMap = await extractImagesFromRelationships(zip, relationshipsXml)

  const parser = new XMLParser(parserOptions)
  const document = parser.parse(documentXml)

  const body = document?.document?.body
  const paragraphsXml = ensureArray(body?.p)
  const paragraphs: DocxParagraph[] = []

  let totalRuns = 0

  paragraphsXml.forEach((paragraphNode: XmlNode, index: number) => {
    const paragraphId = paragraphNode?.pPr?.pPrChange?.id || `paragraph-${index}`
    const styleId = paragraphNode?.pPr?.pStyle?.val
    const styleDefinition = resolveStyleChain(styleId, stylesMap)
    const alignment = parseAlignment(paragraphNode?.pPr)

    const baseRunProps = styleDefinition?.runProps ?? {}
    const children: DocxParagraphChild[] = []

    const hyperlinkRuns = ensureArray(paragraphNode.hyperlink).flatMap((hyperlinkNode: XmlNode) =>
      ensureArray(hyperlinkNode.r)
    )

    const runNodes = [
      ...ensureArray(paragraphNode.r),
      ...hyperlinkRuns,
    ]

    runNodes.forEach((runNode: XmlNode) => {
      const runProps = mergeRunProps(baseRunProps, parseRunProps(runNode?.rPr))
      const textNodes = ensureArray(runNode?.t)

      if (runNode?.br !== undefined) {
        children.push({ kind: 'break' })
      }

      textNodes.forEach((textNode: XmlNode) => {
        const text = typeof textNode === 'string' ? textNode : textNode?.text ?? ''
        if (text.length === 0) return

        children.push({
          kind: 'text',
          text,
          ...runProps,
        })
        totalRuns += 1
      })

      const drawingNodes = ensureArray(runNode?.drawing)
      drawingNodes.forEach((drawingNode: XmlNode) => {
        const blip = drawingNode?.inline?.graphic?.graphicData?.pic?.blipFill?.blip
          || drawingNode?.anchor?.graphic?.graphicData?.pic?.blipFill?.blip
        const embedId = blip?.embed
        if (!embedId) return

        const image = imagesMap.get(embedId)
        if (!image) return

        const dimensions = parseDrawingDimensions(drawingNode)
        if (dimensions.widthEmus) image.widthEmus = image.widthEmus ?? dimensions.widthEmus
        if (dimensions.heightEmus) image.heightEmus = image.heightEmus ?? dimensions.heightEmus
        if (dimensions.description) image.description = image.description ?? dimensions.description

        children.push({
          kind: 'image',
          imageId: image.id,
          description: image.description,
        })
      })
    })

    if (children.length === 0) {
      children.push({ kind: 'text', text: '' })
    }

    paragraphs.push({
      id: paragraphId,
      type: classifyParagraphType(styleDefinition?.name, styleDefinition?.styleId),
      styleId,
      styleName: styleDefinition?.name,
      alignment,
      children,
    })
  })

  const metadata: DocxExtractionMetadata = {
    totalParagraphs: paragraphs.length,
    totalRuns,
  }

  if (coreXml) {
    const coreParser = new XMLParser(parserOptions)
    const coreDoc = coreParser.parse(coreXml)
    const coreProps = coreDoc?.coreProperties || coreDoc
    metadata.documentTitle = coreProps?.title
    metadata.author = coreProps?.creator
    metadata.createdAt = coreProps?.created
    metadata.modifiedAt = coreProps?.modified
  }

  const images = Array.from(imagesMap.values()).map((image) => ({
    ...image,
    widthEmus: image.widthEmus,
    heightEmus: image.heightEmus,
  }))

  return {
    paragraphs,
    images,
    metadata,
  }
}

export const extractDocxImagesAsDataUrls = (images: DocxImage[]): DocxImage[] =>
  images.map((image) => {
    const dataUrl = image.data.startsWith('data:') ? image.data : `data:${image.contentType};base64,${image.data}`
    return {
      ...image,
      data: dataUrl,
    }
  })

export const imageDimensionsInPixels = (
  image: DocxImage
): { width?: number; height?: number } => ({
  width: emuToPixels(image.widthEmus),
  height: emuToPixels(image.heightEmus),
})
