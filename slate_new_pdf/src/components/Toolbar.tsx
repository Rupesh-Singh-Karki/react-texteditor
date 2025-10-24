import { useSlate } from 'slate-react'
import { useState, type ReactNode } from 'react'
import {
  toggleMark,
  toggleBlock,
  isMarkActive,
  isBlockActive,
  insertLink,
  insertImage,
  isLinkActive,
  unwrapLink,
  setMarkValue,
} from '../utils/SlateHelpers'
import FileUpload from './FileUpload'
import LocalImageUpload from './LocalImageUpload'
import FontSelector from './FontSelector'
import ColorPickerModal from './ColorPickerModal'
import './Toolbar.css'
import { insertPageBreak } from '../utils/SlateHelpers'
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Quote,
  SquareCode,
  ListOrdered,
  List,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Link2,
  Image as ImageIcon,
  Palette,
  Highlighter,
  Droplet,
  FileCog,
  SeparatorHorizontal,
} from 'lucide-react'

interface ToolbarProps {
  onWatermarkClick: () => void
  onPageSettingsClick: () => void
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void
}

const Toolbar = ({ onWatermarkClick, onPageSettingsClick, onShowToast }: ToolbarProps) => {
  const editor = useSlate()
  const [isTextColorModalOpen, setIsTextColorModalOpen] = useState(false)
  const [isBackgroundColorModalOpen, setIsBackgroundColorModalOpen] = useState(false)

  const BlockButton = ({ format, icon, label }: { format: string; icon: ReactNode; label?: string }) => {
    const isActive = isBlockActive(editor, format, format.includes('left') || format.includes('center') || format.includes('right') || format.includes('justify') ? 'align' : 'type')
    return (
      <button
        className={`bg-white border border-gray-300 rounded-md px-3 py-2 cursor-pointer text-sm font-medium transition-all duration-200 inline-flex items-center justify-center gap-1.5 h-9 min-w-[36px] box-border text-gray-700 hover:bg-gray-50 hover:border-gray-400 hover:-translate-y-px hover:shadow-md focus:outline-2 focus:outline-[rgba(25,118,210,0.25)] focus:outline-offset-2 ${isActive ? 'bg-blue-500 text-white border-blue-500 shadow-[0_1px_2px_rgba(59,130,246,0.3)]' : ''}`}
        onMouseDown={(event) => {
          event.preventDefault()
          toggleBlock(editor, format)
        }}
        title={label ?? format}
        aria-label={label ?? format}
      >
        {icon}
      </button>
    )
  }

  const MarkButton = ({ format, icon, label }: { format: string; icon: ReactNode; label?: string }) => {
    const isActive = isMarkActive(editor, format as any)
    return (
      <button
        className={`bg-white border border-gray-300 rounded-md px-3 py-2 cursor-pointer text-sm font-medium transition-all duration-200 inline-flex items-center justify-center gap-1.5 h-9 min-w-[36px] box-border text-gray-700 hover:bg-gray-50 hover:border-gray-400 hover:-translate-y-px hover:shadow-md focus:outline-2 focus:outline-[rgba(25,118,210,0.25)] focus:outline-offset-2 ${isActive ? 'bg-blue-500 text-white border-blue-500 shadow-[0_1px_2px_rgba(59,130,246,0.3)]' : ''}`}
        onMouseDown={(event) => {
          event.preventDefault()
          toggleMark(editor, format as any)
        }}
        title={label ?? format}
        aria-label={label ?? format}
      >
        {icon}
      </button>
    )
  }

  const LinkButton = () => {
    return (
      <button
        className={`bg-white border border-gray-300 rounded-md px-3 py-2 cursor-pointer text-sm font-medium transition-all duration-200 inline-flex items-center justify-center gap-1.5 h-9 min-w-[36px] box-border text-gray-700 hover:bg-gray-50 hover:border-gray-400 hover:-translate-y-px hover:shadow-md focus:outline-2 focus:outline-[rgba(25,118,210,0.25)] focus:outline-offset-2 ${isLinkActive(editor) ? 'bg-blue-500 text-white border-blue-500 shadow-[0_1px_2px_rgba(59,130,246,0.3)]' : ''}`}
        onMouseDown={(event) => {
          event.preventDefault()
          if (isLinkActive(editor)) {
            unwrapLink(editor)
          } else {
            const url = window.prompt('Enter the URL of the link:')
            if (url) {
              insertLink(editor, url)
            }
          }
        }}
        title="Insert Link"
        aria-label="Insert Link"
      >
        <Link2 size={18} />
      </button>
    )
  }

  const ImageButton = () => {
    return (
      <button
        className="bg-white border border-gray-300 rounded-md px-3 py-2 cursor-pointer text-sm font-medium transition-all duration-200 inline-flex items-center justify-center gap-1.5 h-9 min-w-[36px] box-border text-gray-700 hover:bg-gray-50 hover:border-gray-400 hover:-translate-y-px hover:shadow-md focus:outline-2 focus:outline-[rgba(25,118,210,0.25)] focus:outline-offset-2"
        onMouseDown={(event) => {
          event.preventDefault()
          const url = window.prompt('Enter the URL of the image:')
          if (url) {
            insertImage(editor, url)
          }
        }}
        title="Insert Image"
        aria-label="Insert Image"
      >
        <ImageIcon size={18} />
      </button>
    )
  }

  const ColorPicker = () => {
    return (
      <button
        className="bg-white border border-gray-300 rounded-md px-3 py-2 cursor-pointer text-sm font-medium transition-all duration-200 inline-flex items-center justify-center gap-1.5 h-9 min-w-[36px] box-border text-gray-700 hover:bg-gray-50 hover:border-gray-400 hover:-translate-y-px hover:shadow-md focus:outline-2 focus:outline-[rgba(25,118,210,0.25)] focus:outline-offset-2"
        onMouseDown={(event) => {
          event.preventDefault()
          setIsTextColorModalOpen(true)
        }}
        title="Text Color"
        style={{
          width: '36px',
          height: '36px',
          border: '1px solid #d1d5db',
          cursor: 'pointer',
          background: 'white',
          fontSize: '16px',
          borderRadius: '6px'
        }}
      >
        <Palette size={18} />
      </button>
    )
  }

  const BackgroundColorPicker = () => {
    return (
      <button
        className="bg-white border border-gray-300 rounded-md px-3 py-2 cursor-pointer text-sm font-medium transition-all duration-200 inline-flex items-center justify-center gap-1.5 h-9 min-w-[36px] box-border text-gray-700 hover:bg-gray-50 hover:border-gray-400 hover:-translate-y-px hover:shadow-md focus:outline-2 focus:outline-[rgba(25,118,210,0.25)] focus:outline-offset-2"
        onMouseDown={(event) => {
          event.preventDefault()
          setIsBackgroundColorModalOpen(true)
        }}
        title="Background Color"
        style={{
          width: '36px',
          height: '36px',
          border: '1px solid #d1d5db',
          cursor: 'pointer',
          background: 'white',
          fontSize: '16px',
          borderRadius: '6px'
        }}
      >
        <Highlighter size={18} />
      </button>
    )
  }

  const FontSizeSelector = () => {
    return (
      <select
        className="h-9 px-3 border border-gray-300 rounded-md bg-white text-sm font-medium text-gray-700 transition-all duration-200 ml-2 min-w-[80px]"
        onChange={(event) => {
          event.preventDefault()
          const value = event.target.value
          if (value) {
            setMarkValue(editor, 'fontSize', value)
          }
        }}
        onMouseDown={(event) => {
          // stop propagation so the editor doesn't handle the click, but allow the select's default
          // behavior so the dropdown opens on click
          event.stopPropagation()
        }}
        title="Font Size"
      >
        <option value="">Size</option>
        <option value="12px">12px</option>
        <option value="14px">14px</option>
        <option value="16px">16px</option>
        <option value="18px">18px</option>
        <option value="20px">20px</option>
        <option value="24px">24px</option>
        <option value="28px">28px</option>
        <option value="32px">32px</option>
        <option value="36px">36px</option>
        <option value="48px">48px</option>
      </select>
    )
  }

  return (
    <div className="flex items-center bg-white/95 backdrop-blur-[10px] border-b border-gray-200 px-4 py-3 gap-2 sticky top-0 z-[100] w-full box-border shadow-[0_2px_8px_rgba(0,0,0,0.1)] flex-wrap" role="toolbar" aria-label="Editor toolbar">
      <div className="flex items-center gap-1.5" role="group" aria-label="Text styles">
        <MarkButton format="bold" icon={<Bold size={18} />} label="Bold" />
        <MarkButton format="italic" icon={<Italic size={18} />} label="Italic" />
        <MarkButton format="underline" icon={<Underline size={18} />} label="Underline" />
        <MarkButton format="strikethrough" icon={<Strikethrough size={18} />} label="Strikethrough" />
        <MarkButton format="code" icon={<Code2 size={18} />} label="Inline code" />
      </div>

      <div className="w-px h-6 bg-gray-200 mx-2 flex-shrink-0" />

      <div className="flex items-center gap-1.5" role="group" aria-label="Headings">
        <BlockButton format="heading-one" icon={<Heading1 size={18} />} label="Heading 1" />
        <BlockButton format="heading-two" icon={<Heading2 size={18} />} label="Heading 2" />
        <BlockButton format="heading-three" icon={<Heading3 size={18} />} label="Heading 3" />
      </div>

      <div className="w-px h-6 bg-gray-200 mx-2 flex-shrink-0" />

      <div className="flex items-center gap-1.5" role="group" aria-label="Quotes and code">
        <BlockButton format="block-quote" icon={<Quote size={18} />} label="Blockquote" />
        <BlockButton format="code-block" icon={<SquareCode size={18} />} label="Code block" />
      </div>

      <div className="w-px h-6 bg-gray-200 mx-2 flex-shrink-0" />

      <div className="flex items-center gap-1.5" role="group" aria-label="Lists">
        <BlockButton format="numbered-list" icon={<ListOrdered size={18} />} label="Numbered list" />
        <BlockButton format="bulleted-list" icon={<List size={18} />} label="Bulleted list" />
      </div>

      <div className="w-px h-6 bg-gray-200 mx-2 flex-shrink-0" />

      <div className="flex items-center gap-1.5" role="group" aria-label="Alignment">
        <BlockButton format="left" icon={<AlignLeft size={18} />} label="Align left" />
        <BlockButton format="center" icon={<AlignCenter size={18} />} label="Align center" />
        <BlockButton format="right" icon={<AlignRight size={18} />} label="Align right" />
        <BlockButton format="justify" icon={<AlignJustify size={18} />} label="Justify" />
      </div>

      <div className="w-px h-6 bg-gray-200 mx-2 flex-shrink-0" />

      <div className="flex items-center gap-1.5" role="group" aria-label="Insert">
        <LinkButton />
        <ImageButton />
        <LocalImageUpload />
        <FileUpload onShowToast={onShowToast} />
        <button
          className="bg-white border border-gray-300 rounded-md px-3 py-2 cursor-pointer text-sm font-medium transition-all duration-200 inline-flex items-center justify-center gap-1.5 h-9 min-w-[36px] box-border text-gray-700 hover:bg-gray-50 hover:border-gray-400 hover:-translate-y-px hover:shadow-md focus:outline-2 focus:outline-[rgba(25,118,210,0.25)] focus:outline-offset-2"
          onMouseDown={(event) => {
            event.preventDefault()
            insertPageBreak(editor)
          }}
          title="Insert Page Break"
          aria-label="Insert Page Break"
        >
          <SeparatorHorizontal size={18} />
        </button>
      </div>

      <div className="w-px h-6 bg-gray-200 mx-2 flex-shrink-0" />

      <div className="flex items-center gap-1.5" role="group" aria-label="Colors and fonts">
        <ColorPicker />
        <BackgroundColorPicker />
        <FontSizeSelector />
        <FontSelector />
      </div>

      <div className="w-px h-6 bg-gray-200 mx-2 flex-shrink-0" />

      <div className="flex items-center gap-1.5" role="group" aria-label="Document tools">
        <button
          className="px-3 py-2 border border-gray-300 bg-white cursor-pointer rounded-md font-medium text-sm transition-all duration-200 min-w-[36px] h-9"
          onClick={onWatermarkClick}
          onMouseDown={(e) => e.preventDefault()}
          title="Add Watermark"
          aria-label="Add Watermark"
        >
          <Droplet size={18} />
        </button>
        <button
          className="px-3 py-2 border border-gray-300 bg-white cursor-pointer rounded-md font-medium text-sm transition-all duration-200 min-w-[36px] h-9"
          onClick={onPageSettingsClick}
          onMouseDown={(e) => e.preventDefault()}
          title="Page Settings (Color, Margins, Borders)"
          aria-label="Page Settings"
        >
          <FileCog size={18} />
        </button>
      </div>

      {/* Color Picker Modals */}
      <ColorPickerModal
        isOpen={isTextColorModalOpen}
        onClose={() => setIsTextColorModalOpen(false)}
        onSelectColor={(color) => setMarkValue(editor, 'color', color)}
        title="Text Color"
      />
      <ColorPickerModal
        isOpen={isBackgroundColorModalOpen}
        onClose={() => setIsBackgroundColorModalOpen(false)}
        onSelectColor={(color) => setMarkValue(editor, 'backgroundColor', color)}
        title="Background Color"
      />
    </div>
  )
}

export default Toolbar
