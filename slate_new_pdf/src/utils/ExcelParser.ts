import ExcelJS from 'exceljs'
import type { Descendant } from 'slate'
import type { CustomElement, CustomText } from '../types/slate'

import type * as ExcelJSTypes from 'exceljs'
type Worksheet = ExcelJSTypes.Worksheet
type Row = ExcelJSTypes.Row
type Cell = ExcelJSTypes.Cell

interface WorksheetImageRef {
  imageId: number | string
  range: {
    tl: { row: number; col: number }
    br: { row: number; col: number }
  }
}

export interface ExcelCellFont {
  name?: string
  size?: number
  color?: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
}

export interface ExcelCellInfo {
  row: number
  column: number
  value: string
  font?: ExcelCellFont
  fillColor?: string
  alignment?: string
}

export interface ExcelImageInfo {
  id: number
  extension?: string
  dataUrl?: string
  topLeft: { row: number; column: number }
  bottomRight: { row: number; column: number }
}

export interface ExcelSheetInfo {
  name: string
  rowCount: number
  columnCount: number
  cells: ExcelCellInfo[]
  images: ExcelImageInfo[]
}

export interface ExcelExtractionResult {
  sheets: ExcelSheetInfo[]
}

const argbToHex = (argb?: string | null): string | undefined => {
  if (!argb) return undefined
  const hex = argb.replace(/^0x/i, '').replace(/^ff/i, '')
  if (hex.length === 6) {
    return `#${hex.toLowerCase()}`
  }
  if (hex.length === 8) {
    return `#${hex.slice(2).toLowerCase()}`
  }
  return undefined
}

const normaliseValue = (value: unknown, fallbackText: string): string => {
  if (value === null || value === undefined) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (value instanceof Date) return value.toISOString()
  if (Array.isArray(value)) return value.map((entry) => normaliseValue(entry, '')).join(', ')
  if (typeof value === 'object') return fallbackText
  return ''
}

export const extractExcelContent = async (file: File): Promise<ExcelExtractionResult> => {
  const buffer = await file.arrayBuffer()
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(buffer)

  const sheets: ExcelSheetInfo[] = []

  workbook.eachSheet((worksheet: Worksheet) => {
    const cells: ExcelCellInfo[] = []
    const images: ExcelImageInfo[] = []

    worksheet.eachRow({ includeEmpty: false }, (row: Row, rowNumber: number) => {
      row.eachCell({ includeEmpty: false }, (cell: Cell, columnNumber: number) => {
        const font = cell.font
        let fillColor: string | undefined
        const fill = cell.fill as ExcelJSTypes.Fill | undefined
        if (fill && fill.type === 'pattern') {
          const pattern = fill as ExcelJSTypes.FillPattern
          fillColor = argbToHex(pattern.fgColor?.argb ?? null)
        }

        const cellInfo: ExcelCellInfo = {
          row: rowNumber,
          column: columnNumber,
          value: normaliseValue(cell.value, cell.text || ''),
          font: font
            ? {
                name: font.name,
                size: font.size,
                color: argbToHex(font.color?.argb ?? null),
                bold: font.bold,
                italic: font.italic,
                underline: !!font.underline,
              }
            : undefined,
          fillColor,
          alignment: cell.alignment ? String(cell.alignment.horizontal ?? '') : undefined,
        }

        cells.push(cellInfo)
      })
    })

    ;(worksheet.getImages() as WorksheetImageRef[]).forEach((imageRef) => {
      const imageId = typeof imageRef.imageId === 'string' ? Number(imageRef.imageId) : imageRef.imageId
      if (Number.isNaN(imageId)) return

      const workbookImage = workbook.getImage(imageId)
      if (!workbookImage) return

      const dataUrl = workbookImage.base64
        ? `data:image/${workbookImage.extension};base64,${workbookImage.base64}`
        : undefined

      images.push({
        id: imageId,
        extension: workbookImage.extension,
        dataUrl,
        topLeft: { row: imageRef.range.tl.row, column: imageRef.range.tl.col },
        bottomRight: { row: imageRef.range.br.row, column: imageRef.range.br.col },
      })
    })

    sheets.push({
      name: worksheet.name,
      rowCount: worksheet.rowCount,
      columnCount: worksheet.columnCount,
      cells,
      images,
    })
  })

  return { sheets }
}

const groupCellsByRow = (cells: ExcelCellInfo[]): Map<number, ExcelCellInfo[]> => {
  const map = new Map<number, ExcelCellInfo[]>()
  cells.forEach((cell) => {
    const existing = map.get(cell.row) ?? []
    existing.push(cell)
    map.set(cell.row, existing)
  })
  return map
}

const createRowParagraph = (cells: ExcelCellInfo[]): CustomElement => {
  const sorted = [...cells].sort((a, b) => a.column - b.column)
  const children: CustomText[] = []

  sorted.forEach((cell, index) => {
    if (index > 0) {
      children.push({ text: ' | ' })
    }

    children.push({
      text: cell.value,
      bold: cell.font?.bold,
      italic: cell.font?.italic,
      underline: cell.font?.underline,
      color: cell.font?.color,
      fontFamily: cell.font?.name,
      fontSize: cell.font?.size ? `${cell.font.size}pt` : undefined,
      backgroundColor: cell.fillColor,
    })
  })

  if (children.length === 0) {
    children.push({ text: '' })
  }

  return {
    type: 'paragraph',
    children,
  }
}

const buildSlateNodes = (extraction: ExcelExtractionResult): Descendant[] => {
  const nodes: Descendant[] = []

  extraction.sheets.forEach((sheet, sheetIndex) => {
    nodes.push({
      type: sheetIndex === 0 ? 'heading-two' : 'heading-three',
      align: 'left',
      children: [{ text: sheet.name }],
    } as CustomElement)

    const rowMap = groupCellsByRow(sheet.cells)
    const rowNumbers = Array.from(rowMap.keys()).sort((a, b) => a - b)

    if (rowNumbers.length === 0) {
      nodes.push({
        type: 'paragraph',
        children: [{ text: '(Sheet is empty)' }],
      })
    } else {
      rowNumbers.forEach((rowNumber) => {
        const rowCells = rowMap.get(rowNumber) ?? []
        nodes.push(createRowParagraph(rowCells))
      })
    }

    sheet.images.forEach((image) => {
      if (!image.dataUrl) return
      nodes.push({
        type: 'image',
        url: image.dataUrl,
        children: [{ text: '' }],
      } as CustomElement)
    })

    nodes.push({
      type: 'paragraph',
      children: [{ text: '' }],
    })
  })

  return nodes
}

export const parseExcelToSlate = async (
  file: File
): Promise<{ nodes: Descendant[]; details: ExcelExtractionResult }> => {
  const extraction = await extractExcelContent(file)
  const nodes = buildSlateNodes(extraction)
  return { nodes, details: extraction }
}
