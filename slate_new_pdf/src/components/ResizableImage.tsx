import { useState, useRef, useEffect } from 'react'
import { Transforms } from 'slate'
import { ReactEditor, useSlateStatic } from 'slate-react'
import type { RenderElementProps } from 'slate-react'
import './ResizableImage.css'

interface ResizableImageProps extends RenderElementProps {
  element: any
}

const ResizableImage = ({ attributes, children, element }: ResizableImageProps) => {
  const editor = useSlateStatic()
  const [isSelected, setIsSelected] = useState(false)
  const [dimensions, setDimensions] = useState({
    width: element.width || 400,
    height: element.height || 300,
  })
  const imageRef = useRef<HTMLImageElement>(null)
  const startPosRef = useRef({ x: 0, y: 0, width: 0, height: 0 })

  useEffect(() => {
    // Update element dimensions when they change
    if (element.width !== dimensions.width || element.height !== dimensions.height) {
      const path = ReactEditor.findPath(editor, element)
      Transforms.setNodes(
        editor,
        { width: dimensions.width, height: dimensions.height } as any,
        { at: path }
      )
    }
  }, [dimensions, editor, element])

  const handleMouseDown = (e: React.MouseEvent, corner: string) => {
    e.preventDefault()
    startPosRef.current = {
      x: e.clientX,
      y: e.clientY,
      width: dimensions.width,
      height: dimensions.height,
    }

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startPosRef.current.x
      const deltaY = moveEvent.clientY - startPosRef.current.y

      let newWidth = startPosRef.current.width
      let newHeight = startPosRef.current.height

      // Calculate new dimensions based on corner
      if (corner.includes('e')) {
        newWidth = Math.max(100, startPosRef.current.width + deltaX)
      }
      if (corner.includes('w')) {
        newWidth = Math.max(100, startPosRef.current.width - deltaX)
      }
      if (corner.includes('s')) {
        newHeight = Math.max(100, startPosRef.current.height + deltaY)
      }
      if (corner.includes('n')) {
        newHeight = Math.max(100, startPosRef.current.height - deltaY)
      }

      // Maintain aspect ratio when resizing from corners
      if (corner.length === 2 && imageRef.current) {
        const aspectRatio = startPosRef.current.width / startPosRef.current.height
        if (Math.abs(deltaX) > Math.abs(deltaY)) {
          newHeight = newWidth / aspectRatio
        } else {
          newWidth = newHeight * aspectRatio
        }
      }

      setDimensions({ width: Math.round(newWidth), height: Math.round(newHeight) })
    }

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }

  return (
    <div {...attributes}>
      <div 
        contentEditable={false} 
        className={`relative inline-block select-none my-2.5 ${isSelected ? 'outline-2 outline-blue-500 outline-offset-2 rounded' : ''}`}
        onClick={() => setIsSelected(true)}
        onBlur={() => setIsSelected(false)}
        style={{ position: 'relative', display: 'inline-block', margin: '10px 0' }}
      >
        <img
          ref={imageRef}
          src={element.url}
          alt="Inserted image"
          style={{
            width: `${dimensions.width}px`,
            height: `${dimensions.height}px`,
            display: 'block',
            cursor: isSelected ? 'move' : 'pointer',
          }}
        />
        
        {isSelected && (
          <>
            {/* Corner Handles */}
            <div
              className="absolute bg-blue-500 border-2 border-white shadow-[0_2px_8px_rgba(0,0,0,0.15)] z-[100] transition-all duration-200 w-3 h-3 rounded-full -top-1.5 -left-1.5"
              onMouseDown={(e) => handleMouseDown(e, 'nw')}
              style={{ cursor: 'nw-resize' }}
            />
            <div
              className="absolute bg-blue-500 border-2 border-white shadow-[0_2px_8px_rgba(0,0,0,0.15)] z-[100] transition-all duration-200 w-3 h-3 rounded-full -top-1.5 -right-1.5"
              onMouseDown={(e) => handleMouseDown(e, 'ne')}
              style={{ cursor: 'ne-resize' }}
            />
            <div
              className="absolute bg-blue-500 border-2 border-white shadow-[0_2px_8px_rgba(0,0,0,0.15)] z-[100] transition-all duration-200 w-3 h-3 rounded-full -bottom-1.5 -left-1.5"
              onMouseDown={(e) => handleMouseDown(e, 'sw')}
              style={{ cursor: 'sw-resize' }}
            />
            <div
              className="absolute bg-blue-500 border-2 border-white shadow-[0_2px_8px_rgba(0,0,0,0.15)] z-[100] transition-all duration-200 w-3 h-3 rounded-full -bottom-1.5 -right-1.5"
              onMouseDown={(e) => handleMouseDown(e, 'se')}
              style={{ cursor: 'se-resize' }}
            />

            {/* Edge Handles */}
            <div
              className="absolute bg-blue-500 border-2 border-white shadow-[0_2px_8px_rgba(0,0,0,0.15)] z-[100] transition-all duration-200 left-1/2 -translate-x-1/2 w-4 h-2 rounded -top-1.5"
              onMouseDown={(e) => handleMouseDown(e, 'n')}
              style={{ cursor: 'n-resize' }}
            />
            <div
              className="absolute bg-blue-500 border-2 border-white shadow-[0_2px_8px_rgba(0,0,0,0.15)] z-[100] transition-all duration-200 left-1/2 -translate-x-1/2 w-4 h-2 rounded -bottom-1.5"
              onMouseDown={(e) => handleMouseDown(e, 's')}
              style={{ cursor: 's-resize' }}
            />
            <div
              className="absolute bg-blue-500 border-2 border-white shadow-[0_2px_8px_rgba(0,0,0,0.15)] z-[100] transition-all duration-200 top-1/2 -translate-y-1/2 w-2 h-4 rounded -right-1.5"
              onMouseDown={(e) => handleMouseDown(e, 'e')}
              style={{ cursor: 'e-resize' }}
            />
            <div
              className="absolute bg-blue-500 border-2 border-white shadow-[0_2px_8px_rgba(0,0,0,0.15)] z-[100] transition-all duration-200 top-1/2 -translate-y-1/2 w-2 h-4 rounded -left-1.5"
              onMouseDown={(e) => handleMouseDown(e, 'w')}
              style={{ cursor: 'w-resize' }}
            />

            {/* Dimension Display */}
            <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-blue-500/95 text-white py-1.5 px-3 rounded-md text-xs font-semibold whitespace-nowrap pointer-events-none shadow-[0_4px_12px_rgba(0,0,0,0.15)] backdrop-blur-sm">
              {dimensions.width} × {dimensions.height}
            </div>
          </>
        )}
      </div>
      {children}
    </div>
  )
}

export default ResizableImage
