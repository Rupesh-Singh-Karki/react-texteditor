import { useCallback, useState } from 'react'
import type { Descendant } from 'slate'
import Element from './components/Element'
import Leaf from './components/Leaf'
import WatermarkModal from './components/WatermarkModal'
import type { WatermarkConfig } from './components/WatermarkModal'
import PageSettingsModal from './components/PageSettingsModal'
import PagedEditor from './components/PagedEditor'
import type { PageSettings } from './types/slate'
import Toast from './components/Toast'
import './App.css'

const initialValue: Descendant[] = [
  {
    type: 'paragraph',
    children: [{ text: 'Welcome to your rich text editor!' }],
  },
  {
    type: 'paragraph',
    children: [
      { text: 'Try out the features: ' },
      { text: 'bold', bold: true },
      { text: ', ' },
      { text: 'italic', italic: true },
      { text: ', ' },
      { text: 'underline', underline: true },
      { text: ', and more!' },
    ],
  },
  {
    type: 'heading-one',
    children: [{ text: 'Heading 1' }],
  },
  {
    type: 'heading-two',
    children: [{ text: 'Heading 2' }],
  },
  {
    type: 'block-quote',
    children: [{ text: 'This is a blockquote. Perfect for highlighting important text.' }],
  },
  {
    type: 'bulleted-list',
    children: [
      { type: 'list-item', children: [{ text: 'First bullet point' }] },
      { type: 'list-item', children: [{ text: 'Second bullet point' }] },
      { type: 'list-item', children: [{ text: 'Third bullet point' }] },
    ],
  },
  {
    type: 'numbered-list',
    children: [
      { type: 'list-item', children: [{ text: 'First item' }] },
      { type: 'list-item', children: [{ text: 'Second item' }] },
      { type: 'list-item', children: [{ text: 'Third item' }] },
    ],
  },
  {
    type: 'paragraph',
    children: [
      { text: 'You can also add ' },
      { text: 'colored text', color: '#ff0000' },
      { text: ' and ' },
      { text: 'highlighted text', backgroundColor: '#ffff00' },
      { text: '!' },
    ],
  },
  {
    type: 'code-block',
    children: [{ text: 'const greeting = "Hello, World!";' }],
  },
]

function App() {

  const [isWatermarkModalOpen, setIsWatermarkModalOpen] = useState(false)
  const [watermarkConfig, setWatermarkConfig] = useState<WatermarkConfig>({
    enabled: false,
    type: 'text',
    text: 'CONFIDENTIAL',
    opacity: 0.2,
    position: 'diagonal',
    rotation: -45,
    fontSize: 48,
    color: '#cccccc',
  })

  const [isPageSettingsModalOpen, setIsPageSettingsModalOpen] = useState(false)
  const [pageSettings, setPageSettings] = useState<PageSettings>({
    backgroundColor: '#ffffff',
    backgroundImage: undefined,
    pageSize: 'A4',
    margin: {
      top: 72,
      right: 72,
      bottom: 72,
      left: 72,
      unit: 'px'
    },
    border: {
      width: 0,
      style: 'none',
      color: '#000000'
    },
    header: {
      enabled: false,
      content: '',
      height: 50
    },
    footer: {
      enabled: false,
      content: '',
      height: 50
    }
  })

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null)

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type })
  }

  const renderElement = useCallback((props: any) => <Element {...props} />, [])
  const renderLeaf = useCallback((props: any) => <Leaf {...props} />, [])

  return (
    <div className="w-full max-w-[1200px] mx-auto p-0 shadow-[0_4px_24px_rgba(0,0,0,0.08)] bg-white">
      <div className="text-center px-6 py-8 bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1)] border-b border-gray-200">
        <h1 className="m-0 mb-2 text-gray-800 text-4xl font-bold tracking-tight">Rich Text Editor</h1>
        <p className="m-0 text-gray-500 text-base font-normal">A powerful editor with MS Word/Google Docs-like features</p>
      </div>
      <div className="pt-[72px] bg-[#f5f7fa] min-h-[calc(100vh-72px)]">
        <PagedEditor
          initialValue={initialValue}
          pageSettings={pageSettings}
          watermarkConfig={watermarkConfig}
          renderElement={renderElement}
          renderLeaf={renderLeaf}
          onWatermarkClick={() => setIsWatermarkModalOpen(true)}
          onPageSettingsClick={() => setIsPageSettingsModalOpen(true)}
          onShowToast={showToast}
        />
      </div>
      <WatermarkModal
        isOpen={isWatermarkModalOpen}
        onClose={() => setIsWatermarkModalOpen(false)}
        config={watermarkConfig}
        onSave={setWatermarkConfig}
      />
      <PageSettingsModal
        isOpen={isPageSettingsModalOpen}
        onClose={() => setIsPageSettingsModalOpen(false)}
        currentSettings={pageSettings}
        onSave={setPageSettings}
      />
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  )
}

export default App
