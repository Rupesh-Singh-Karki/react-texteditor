import { useRef } from 'react'
import { useSlate } from 'slate-react'
import { uploadDocxFile } from '../utils/DocumentParser'
import { parsePDFToSlate } from '../utils/PDFParser'
import { parseExcelToSlate } from '../utils/ExcelParser'
import { Transforms, type Descendant } from 'slate'
import './FileUpload.css'
import './Toast.css'
import { FileUp } from 'lucide-react'

interface FileUploadProps {
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void
}

const FileUpload = ({ onShowToast }: FileUploadProps) => {
  const editor = useSlate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const replaceEditorContent = (nodes: Descendant[]) => {
    const childrenLength = editor.children.length
    for (let i = childrenLength - 1; i >= 0; i--) {
      Transforms.removeNodes(editor, { at: [i] })
    }

    Transforms.insertNodes(editor, nodes, { at: [0] })

    try {
      Transforms.select(editor, {
        anchor: { path: [0, 0], offset: 0 },
        focus: { path: [0, 0], offset: 0 },
      })
    } catch (selectionError) {
      console.warn('Could not set cursor position:', selectionError)
    }
  }

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      await processFile(file)
    }
  }

  const processFile = async (file: File) => {
    // Check file type
    const isPDF = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    const isWord = [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword'
    ].includes(file.type) || file.name.toLowerCase().endsWith('.docx') || file.name.toLowerCase().endsWith('.doc')
    const isExcel = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel'
    ].includes(file.type) || file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls')

    if (!isPDF && !isWord && !isExcel) {
      onShowToast('Please upload a valid document (.doc, .docx, .pdf, .xls, .xlsx)', 'error')
      return
    }

    // Show loading state
    const loadingMessage = document.createElement('div')
    loadingMessage.className = 'upload-loading'
    loadingMessage.textContent = isPDF
      ? 'Loading PDF...'
      : isWord
        ? 'Loading document...'
        : 'Loading spreadsheet...'
    document.body.appendChild(loadingMessage)

    try {
      if (isPDF) {
        const nodes = await parsePDFToSlate(file)
        replaceEditorContent(nodes)
        onShowToast(`PDF loaded successfully! Extracted text from ${file.name}`, 'success')
      } else if (isWord) {
        const result = await uploadDocxFile(file, editor)
        
        if (result.success) {
          onShowToast(result.message, 'success')
          if (result.details) {
            console.info('DOCX extraction details:', result.details)
          }
        } else {
          onShowToast(result.message, 'error')
        }
      } else if (isExcel) {
        const { nodes, details } = await parseExcelToSlate(file)
        replaceEditorContent(nodes)
        onShowToast(`Spreadsheet loaded successfully! Parsed ${details.sheets.length} sheet(s).`, 'success')
        console.info('Excel extraction details:', details)
      }
    } catch (error) {
      const fileLabel = isPDF ? 'PDF' : isWord ? 'document' : 'spreadsheet'
      onShowToast(`Error loading ${fileLabel}. Please try again.`, 'error')
      console.error(error)
    } finally {
      document.body.removeChild(loadingMessage)
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleButtonClick = () => {
    fileInputRef.current?.click()
  }

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".doc,.docx,.pdf,.xls,.xlsx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onChange={handleFileSelect}
        style={{ display: 'none' }}
      />
      <button
        onClick={handleButtonClick}
        title="Upload Document (.doc/.docx/.pdf)"
        className="px-3 py-2 border border-emerald-500 bg-emerald-500 text-white cursor-pointer rounded-md font-medium text-sm transition-all duration-200 min-w-[36px] h-9 flex items-center justify-center hover:bg-emerald-600 hover:border-emerald-600 hover:-translate-y-px hover:shadow-[0_2px_4px_rgba(16,185,129,0.3)] active:translate-y-px"
        aria-label="Upload Document"
      >
        <FileUp size={18} />
      </button>
    </>
  )
}

export default FileUpload
