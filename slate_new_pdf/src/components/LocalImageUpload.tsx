import { useRef } from 'react'
import { useSlate } from 'slate-react'
import { Transforms } from 'slate'
import type { CustomElement } from '../types/slate'
import { ImageUp } from 'lucide-react'

const LocalImageUpload = () => {
  const editor = useSlate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      await processImageFile(file)
    }
  }

  const processImageFile = async (file: File) => {
    // Check if file is an image
    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid image file (jpg, png, gif, etc.)')
      return
    }

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Image file is too large. Please upload an image smaller than 5MB.')
      return
    }

    try {
      // Convert image to base64 data URL
      const reader = new FileReader()
      
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string
        if (dataUrl) {
          insertImage(dataUrl)
        }
      }

      reader.onerror = () => {
        alert('Error reading image file. Please try again.')
      }

      reader.readAsDataURL(file)
    } catch (error) {
      alert('Error processing image. Please try again.')
      console.error(error)
    } finally {
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const insertImage = (url: string) => {
    const text = { text: '' }
    const image: CustomElement = { type: 'image', url, children: [text] }
    Transforms.insertNodes(editor, image)
    Transforms.insertNodes(editor, {
      type: 'paragraph',
      children: [{ text: '' }],
    } as CustomElement)
  }

  const handleButtonClick = () => {
    fileInputRef.current?.click()
  }

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        style={{ display: 'none' }}
      />
      <button
        onClick={handleButtonClick}
        onMouseDown={(e) => e.preventDefault()}
        title="Upload Image from Computer"
        aria-label="Upload Image from Computer"
        className="px-3 py-1.5 border border-gray-300 bg-white cursor-pointer rounded font-bold text-sm transition-all duration-200 min-w-[30px] h-[30px] flex items-center justify-center"
      >
        <ImageUp size={18} />
      </button>
    </>
  )
}

export default LocalImageUpload
