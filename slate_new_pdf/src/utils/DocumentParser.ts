import { Transforms } from 'slate'
import type { Editor } from 'slate'
import type { CustomElement, CustomText } from '../types/slate'
import {
  extractDocxContent,
  imageDimensionsInPixels,
  type DocxParagraph,
  type DocxParagraphChild,
  type DocxExtractionResult,
  type DocxImage,
} from './DocxExtractor'

// Helper function to clear editor and insert new content
const clearAndInsertContent = (editor: Editor, slateNodes: CustomElement[]) => {
  try {
    // Remove all existing nodes
    const childrenLength = editor.children.length
    for (let i = childrenLength - 1; i >= 0; i--) {
      Transforms.removeNodes(editor, { at: [i] })
    }
    
    // Insert the new content
    Transforms.insertNodes(editor, slateNodes, { at: [0] })
    
    // Move cursor to the start
    try {
      Transforms.select(editor, {
        anchor: { path: [0, 0], offset: 0 },
        focus: { path: [0, 0], offset: 0 },
      })
    } catch (selectError) {
      console.warn('Error selecting position:', selectError)
    }
  } catch (error) {
    console.error('Error in clearAndInsertContent:', error)
    // Last resort - directly replace children
    editor.children = slateNodes
    editor.onChange()
  }
}

export interface UploadDocxFileResult {
  success: boolean
  message: string
  details?: DocxExtractionResult
}

const toSlateElementType = (paragraph: DocxParagraph): CustomElement['type'] => {
  switch (paragraph.type) {
    case 'heading-one':
    case 'heading-two':
    case 'heading-three':
    case 'heading-four':
    case 'heading-five':
    case 'heading-six':
      return paragraph.type
    case 'blockquote':
      return 'block-quote'
    case 'code-block':
      return 'code-block'
    default:
      return 'paragraph'
  }
}

const createBlockElement = (paragraph: DocxParagraph, children: CustomText[]): CustomElement => {
  const type = toSlateElementType(paragraph)
  const clonedChildren = children.map((child) => ({ ...child }))

  switch (type) {
    case 'heading-one':
    case 'heading-two':
    case 'heading-three':
    case 'heading-four':
    case 'heading-five':
    case 'heading-six':
      return {
        type,
        align: paragraph.alignment,
        children: clonedChildren,
      } as CustomElement
    case 'block-quote':
      return {
        type: 'block-quote',
        align: paragraph.alignment,
        children: clonedChildren,
      } as CustomElement
    case 'code-block':
      return {
        type: 'code-block',
        children: clonedChildren,
      } as CustomElement
    default:
      return {
        type: 'paragraph',
        align: paragraph.alignment,
        children: clonedChildren,
      } as CustomElement
  }
}

const docxRunToSlateTexts = (run: DocxParagraphChild): CustomText[] => {
  if (run.kind === 'text') {
    const { fontSizePt, text, ...rest } = run
    return [{
      text,
      fontSize: fontSizePt ? `${fontSizePt}pt` : undefined,
      ...rest,
    }]
  }

  if (run.kind === 'break') {
    return [{ text: '\n' }]
  }

  return []
}

const buildSlateNodesFromDocx = (
  paragraphs: DocxParagraph[],
  images: DocxImage[]
): CustomElement[] => {
  const nodes: CustomElement[] = []
  const imagesById = new Map<string, DocxImage>(images.map((image) => [image.id, image]))

  paragraphs.forEach((paragraph) => {
    const textChildren: CustomText[] = []

    paragraph.children.forEach((child) => {
      if (child.kind === 'image') {
        if (textChildren.length > 0) {
          nodes.push(createBlockElement(paragraph, textChildren))
          textChildren.length = 0
        }

        const image = imagesById.get(child.imageId)
        if (!image) return
        const { width, height } = imageDimensionsInPixels(image)

        nodes.push({
          type: 'image',
          url: image.data,
          width,
          height,
          children: [{ text: '' }],
        })
      } else {
        const slateTexts = docxRunToSlateTexts(child)
        slateTexts.forEach((textNode) => {
          textChildren.push({
            text: textNode.text,
            bold: textNode.bold,
            italic: textNode.italic,
            underline: textNode.underline,
            strikethrough: textNode.strikethrough,
            code: textNode.code,
            color: textNode.color,
            backgroundColor: textNode.backgroundColor,
            fontFamily: textNode.fontFamily,
            fontSize: textNode.fontSize,
          })
        })
      }
    })

    if (textChildren.length > 0) {
      nodes.push(createBlockElement(paragraph, textChildren))
    }
  })

  if (nodes.length === 0) {
    nodes.push({
      type: 'paragraph',
      children: [{ text: 'Document is empty.' }],
    })
  }

  return nodes
}

export const uploadDocxFile = async (file: File, editor: Editor): Promise<UploadDocxFileResult> => {
  try {
    if (file.name.toLowerCase().endsWith('.doc') && !file.name.toLowerCase().endsWith('.docx')) {
      return {
        success: false,
        message: 'Legacy .doc files are not supported. Please convert the document to .docx and try again.',
      }
    }

    const extraction = await extractDocxContent(file)
    const slateNodes = buildSlateNodesFromDocx(extraction.paragraphs, extraction.images)

    clearAndInsertContent(editor, slateNodes as CustomElement[])

    return {
      success: true,
      message: 'Document loaded with rich formatting!',
      details: extraction,
    }
  } catch (error) {
    console.error('Error parsing document:', error)
    return {
      success: false,
      message: `Failed to parse document: ${error instanceof Error ? error.message : 'Unknown error'}`,
    }
  }
}
