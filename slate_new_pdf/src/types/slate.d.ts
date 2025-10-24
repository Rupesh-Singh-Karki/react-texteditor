import { BaseEditor, Descendant } from 'slate'
import { ReactEditor } from 'slate-react'
import { HistoryEditor } from 'slate-history'

export type ParagraphElement = {
  type: 'paragraph'
  align?: 'left' | 'center' | 'right' | 'justify'
  children: CustomText[]
}

export type HeadingElement = {
  type: 'heading-one' | 'heading-two' | 'heading-three' | 'heading-four' | 'heading-five' | 'heading-six'
  align?: 'left' | 'center' | 'right' | 'justify'
  children: CustomText[]
}

export type BlockQuoteElement = {
  type: 'block-quote'
  align?: 'left' | 'center' | 'right' | 'justify'
  children: CustomText[]
}

export type BulletedListElement = {
  type: 'bulleted-list'
  children: ListItemElement[]
}

export type NumberedListElement = {
  type: 'numbered-list'
  children: ListItemElement[]
}

export type ListItemElement = {
  type: 'list-item'
  children: CustomText[]
}

export type LinkElement = {
  type: 'link'
  url: string
  children: CustomText[]
}

export type ImageElement = {
  type: 'image'
  url: string
  width?: number
  height?: number
  children: EmptyText[]
}

export type CodeBlockElement = {
  type: 'code-block'
  children: CustomText[]
}

export type PageBreakElement = {
  type: 'page-break'
  children: EmptyText[]
}

export type CustomElement =
  | ParagraphElement
  | HeadingElement
  | BlockQuoteElement
  | BulletedListElement
  | NumberedListElement
  | ListItemElement
  | LinkElement
  | ImageElement
  | CodeBlockElement
  | PageBreakElement

export type FormattedText = {
  text: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  strikethrough?: boolean
  code?: boolean
  color?: string
  backgroundColor?: string
  fontSize?: string
  fontFamily?: string
}

export type EmptyText = {
  text: string
}

export type CustomText = FormattedText

export type PageSettings = {
  backgroundColor: string
  backgroundImage?: string
  pageSize: 'A4' | 'Letter' | 'Legal' | 'A3' | 'A5' | 'Custom'
  customWidth?: number
  customHeight?: number
  margin: {
    top: number
    right: number
    bottom: number
    left: number
    unit: 'px' | 'cm' | 'in'
  }
  border: {
    width: number
    style: 'none' | 'solid' | 'dashed' | 'dotted' | 'double'
    color: string
  }
  header: {
    enabled: boolean
    content: string
    height: number
    showPageNumber?: boolean
  }
  footer: {
    enabled: boolean
    content: string
    height: number
    showPageNumber?: boolean
  }
}

declare module 'slate' {
  interface CustomTypes {
    Editor: BaseEditor & ReactEditor & HistoryEditor
    Element: CustomElement
    Text: CustomText
  }
}