import { Editor, Transforms, Element as SlateElement } from 'slate'
import type { CustomElement, FormattedText } from '../types/slate'

const LIST_TYPES = ['numbered-list', 'bulleted-list']
const TEXT_ALIGN_TYPES = ['left', 'center', 'right', 'justify']

export const isMarkActive = (editor: Editor, format: keyof Omit<FormattedText, 'text'>) => {
  const marks = Editor.marks(editor)
  return marks ? marks[format] === true : false
}

export const toggleMark = (editor: Editor, format: keyof Omit<FormattedText, 'text'>) => {
  const isActive = isMarkActive(editor, format)

  if (isActive) {
    Editor.removeMark(editor, format)
  } else {
    Editor.addMark(editor, format, true)
  }
}

export const setMarkValue = (editor: Editor, format: keyof Omit<FormattedText, 'text'>, value: string) => {
  Editor.addMark(editor, format, value)
}

export const isBlockActive = (
  editor: Editor,
  format: string,
  blockType: 'type' | 'align' = 'type'
) => {
  const { selection } = editor
  if (!selection) return false

  const [match] = Array.from(
    Editor.nodes(editor, {
      at: Editor.unhangRange(editor, selection),
      match: n =>
        !Editor.isEditor(n) &&
        SlateElement.isElement(n) &&
        (n as any)[blockType] === format,
    })
  )

  return !!match
}

export const toggleBlock = (editor: Editor, format: string) => {
  const isActive = isBlockActive(
    editor,
    format,
    TEXT_ALIGN_TYPES.includes(format) ? 'align' : 'type'
  )
  const isList = LIST_TYPES.includes(format)

  Transforms.unwrapNodes(editor, {
    match: n =>
      !Editor.isEditor(n) &&
      SlateElement.isElement(n) &&
      LIST_TYPES.includes((n as CustomElement).type as string) &&
      !TEXT_ALIGN_TYPES.includes(format),
    split: true,
  })

  let newProperties: Partial<SlateElement>
  if (TEXT_ALIGN_TYPES.includes(format)) {
    newProperties = {
      align: isActive ? undefined : (format as any),
    } as Partial<SlateElement>
  } else {
    newProperties = {
      type: isActive ? 'paragraph' : isList ? 'list-item' : (format as any),
    } as Partial<SlateElement>
  }

  Transforms.setNodes<SlateElement>(editor, newProperties)

  if (!isActive && isList) {
    const block = { type: format, children: [] } as CustomElement
    Transforms.wrapNodes(editor, block)
  }
}

export const insertLink = (editor: Editor, url: string) => {
  if (editor.selection) {
    wrapLink(editor, url)
  }
}

export const isLinkActive = (editor: Editor) => {
  const [link] = Array.from(
    Editor.nodes(editor, {
      match: n =>
        !Editor.isEditor(n) && SlateElement.isElement(n) && (n as CustomElement).type === 'link',
    })
  )
  return !!link
}

export const unwrapLink = (editor: Editor) => {
  Transforms.unwrapNodes(editor, {
    match: n =>
      !Editor.isEditor(n) && SlateElement.isElement(n) && (n as CustomElement).type === 'link',
  })
}

const wrapLink = (editor: Editor, url: string) => {
  if (isLinkActive(editor)) {
    unwrapLink(editor)
  }

  const { selection } = editor
  const isCollapsed = selection && selection.anchor.offset === selection.focus.offset

  const link: CustomElement = {
    type: 'link',
    url,
    children: isCollapsed ? [{ text: url }] : [],
  }

  if (isCollapsed) {
    Transforms.insertNodes(editor, link)
  } else {
    Transforms.wrapNodes(editor, link, { split: true })
    Transforms.collapse(editor, { edge: 'end' })
  }
}

export const insertImage = (editor: Editor, url: string) => {
  const text = { text: '' }
  const image: CustomElement = { type: 'image', url, children: [text] }
  Transforms.insertNodes(editor, image)
  Transforms.insertNodes(editor, {
    type: 'paragraph',
    children: [{ text: '' }],
  } as CustomElement)
}

export const withLinks = (editor: Editor) => {
  const { insertData, insertText, isInline } = editor

  editor.isInline = (element: any) => {
    return (element as CustomElement).type === 'link' ? true : isInline(element)
  }

  editor.insertText = (text: string) => {
    if (text && isUrl(text)) {
      wrapLink(editor, text)
    } else {
      insertText(text)
    }
  }

  editor.insertData = (data: DataTransfer) => {
    const text = data.getData('text/plain')

    if (text && isUrl(text)) {
      wrapLink(editor, text)
    } else {
      insertData(data)
    }
  }

  return editor
}

export const withImages = (editor: Editor) => {
  const { isVoid } = editor

  editor.isVoid = (element: any) => {
    return (element as CustomElement).type === 'image' ? true : isVoid(element)
  }

  return editor
}

export const withPageBreaks = (editor: Editor) => {
  const { isVoid } = editor
  editor.isVoid = (element: any) => {
    if ((element as any).type === 'page-break') return true
    return isVoid(element)
  }
  return editor
}

export const insertPageBreak = (editor: Editor) => {
  const pageBreak: CustomElement = {
    type: 'page-break',
    children: [{ text: '' }],
  } as any
  Transforms.insertNodes(editor, pageBreak)
  // Insert a paragraph after to continue typing
  Transforms.insertNodes(editor, { type: 'paragraph', children: [{ text: '' }] } as any)
}

const isUrl = (string: string) => {
  try {
    new URL(string)
    return true
  } catch {
    return false
  }
}
