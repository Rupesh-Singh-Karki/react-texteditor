import type { ReactNode } from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { PageSettings } from '../types/slate'
import './MultiPageContainer.css'
import { FileText } from 'lucide-react'

interface MultiPageContainerProps {
  children: ReactNode
  pageSettings: PageSettings
}

// Page size dimensions in pixels (at 96 DPI)
const PAGE_SIZES = {
  'A4': { width: 794, height: 1123 }, // 210mm × 297mm
  'Letter': { width: 816, height: 1056 }, // 8.5" × 11"
  'Legal': { width: 816, height: 1344 }, // 8.5" × 14"
  'A3': { width: 1123, height: 1587 }, // 297mm × 420mm
  'A5': { width: 559, height: 794 }, // 148mm × 210mm
  'Custom': { width: 800, height: 1000 },
}

const MultiPageContainer = ({ children, pageSettings }: MultiPageContainerProps) => {
  const contentRef = useRef<HTMLDivElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [numPages, setNumPages] = useState(1)
  
  const pageSize = PAGE_SIZES[pageSettings.pageSize] || PAGE_SIZES['A4']
  const width = pageSettings.pageSize === 'Custom' && pageSettings.customWidth
    ? pageSettings.customWidth
    : pageSize.width
  const height = pageSettings.pageSize === 'Custom' && pageSettings.customHeight
    ? pageSettings.customHeight
    : pageSize.height

  // Calculate content height available per page
  const headerHeight = pageSettings.header.enabled ? pageSettings.header.height + 20 : 0
  const footerHeight = pageSettings.footer.enabled ? pageSettings.footer.height + 20 : 0
  
  // Convert margin values to pixels
  const convertToPixels = (value: number, unit: string) => {
    if (unit === 'px') return value
    if (unit === 'cm') return value * 37.8 // 1cm = 37.8px at 96 DPI
    if (unit === 'in') return value * 96 // 1in = 96px at 96 DPI
    return value
  }
  
  const marginTop = convertToPixels(pageSettings.margin.top, pageSettings.margin.unit)
  const marginBottom = convertToPixels(pageSettings.margin.bottom, pageSettings.margin.unit)
  const marginLeft = convertToPixels(pageSettings.margin.left, pageSettings.margin.unit)
  const marginRight = convertToPixels(pageSettings.margin.right, pageSettings.margin.unit)
  
  const contentHeightPerPage = Math.max(0, height - marginTop - marginBottom - headerHeight - footerHeight)
  const contentWidth = Math.max(0, width - marginLeft - marginRight)
  const PAGE_GAP = 40

  // Calculate the total repeating pattern height for masking
  const maskPeriod = height + PAGE_GAP
  const visibleBand = contentHeightPerPage
  
  // Create a mask that shows content only in valid page areas, accounting for gaps
  const createPageMask = () => {
    if (contentHeightPerPage <= 0) return undefined
    
    // Build mask stops for each page
    const stops: string[] = []
    for (let i = 0; i < numPages; i++) {
      const pageStart = i * maskPeriod
      const contentStart = pageStart
      const contentEnd = pageStart + visibleBand
      
      if (i === 0) {
        stops.push(`#000 ${contentStart}px`)
      } else {
        stops.push(`transparent ${pageStart}px`)
        stops.push(`#000 ${contentStart}px`)
      }
      
      stops.push(`#000 ${contentEnd}px`)
      
      if (i < numPages - 1) {
        stops.push(`transparent ${contentEnd}px`)
      }
    }
    
    return `linear-gradient(to bottom, ${stops.join(', ')})`
  }
  
  const maskImage = createPageMask()

  const computePageCount = useCallback((totalHeight: number) => {
    if (contentHeightPerPage <= 0) {
      return 1
    }

    if (totalHeight <= 0) {
      return 1
    }

    const SAFETY_EPSILON = 0.5
    return Math.max(1, Math.ceil((totalHeight - SAFETY_EPSILON) / contentHeightPerPage))
  }, [contentHeightPerPage])

  useEffect(() => {
    const updatePages = () => {
      if (contentRef.current) {
        const contentHeight = contentRef.current.scrollHeight
        const pages = computePageCount(contentHeight)

        setNumPages(prev => (prev === pages ? prev : pages))
      }
    }

    updatePages()
    const timer1 = setTimeout(updatePages, 100)
    const timer2 = setTimeout(updatePages, 300)
    const timer3 = setTimeout(updatePages, 600)

    let resizeObserver: ResizeObserver | null = null
    if (contentRef.current && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        setTimeout(updatePages, 150)
      })
      resizeObserver.observe(contentRef.current)
    }

    return () => {
      clearTimeout(timer1)
      clearTimeout(timer2)
      clearTimeout(timer3)
      if (resizeObserver) {
        resizeObserver.disconnect()
      }
    }
  }, [children, computePageCount])

  // Ensure cursor stays visible when editing
  useEffect(() => {
    const handleSelectionChange = () => {
      const selection = window.getSelection()
      if (!selection || selection.rangeCount === 0) return
      
      try {
        const range = selection.getRangeAt(0)
        const rect = range.getBoundingClientRect()
        
        // Check if cursor is near the bottom or top of viewport
        const viewportHeight = window.innerHeight
        const scrollThreshold = 150
        
        if (rect.bottom > viewportHeight - scrollThreshold) {
          // Cursor is near bottom, scroll down
          window.scrollBy({ top: rect.bottom - viewportHeight + scrollThreshold + 50, behavior: 'smooth' })
        } else if (rect.top < scrollThreshold) {
          // Cursor is near top, scroll up
          window.scrollBy({ top: rect.top - scrollThreshold - 50, behavior: 'smooth' })
        }
      } catch (e) {
        // Selection might not have a valid range
      }
    }

    document.addEventListener('selectionchange', handleSelectionChange)
    return () => document.removeEventListener('selectionchange', handleSelectionChange)
  }, [])

  const backgroundStyle = pageSettings.backgroundImage
    ? {
        backgroundImage: `url(${pageSettings.backgroundImage})`,
        backgroundSize: 'cover' as const,
        backgroundPosition: 'center' as const,
        backgroundRepeat: 'no-repeat' as const,
      }
    : {
        backgroundColor: pageSettings.backgroundColor,
      }

  const pages = Array.from({ length: numPages }, (_, i) => i + 1)

  return (
    <div className="relative w-full flex flex-col items-center bg-[#f5f7fa] min-h-[calc(100vh-72px)] px-5 py-10 overflow-y-auto scroll-smooth" ref={wrapperRef}>
      <div className="relative flex flex-col items-center gap-8" style={{ position: 'relative' }}>
        {/* Page backgrounds and borders */}
        {pages.map((pageNum, index) => (
          <div 
            key={`page-${pageNum}`}
            className="relative shadow-md rounded-lg overflow-hidden bg-white" 
            style={{
              width: `${width}px`,
              height: `${height}px`,
              marginBottom: index < pages.length - 1 ? '40px' : '0',
              border: `${pageSettings.border.width}px ${pageSettings.border.style} ${pageSettings.border.color}`,
              ...backgroundStyle,
              position: 'relative',
              pointerEvents: 'none',
            }}
          >
            {/* Margin guide - visual boundary */}
            <div
              style={{
                position: 'absolute',
                top: `${marginTop}px`,
                left: `${marginLeft}px`,
                width: `${contentWidth}px`,
                height: `${height - marginTop - marginBottom}px`,
                border: '1px dashed rgba(200, 200, 200, 0.3)',
                pointerEvents: 'none',
                boxSizing: 'border-box',
              }}
            />
            
            {/* Header overlay */}
            {pageSettings.header.enabled && (
              <div
                style={{
                  position: 'absolute',
                  top: `${marginTop}px`,
                  left: `${marginLeft}px`,
                  width: `${contentWidth}px`,
                  height: `${pageSettings.header.height}px`,
                  marginBottom: '20px',
                  borderBottom: '1px solid #e0e0e0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#666',
                  fontSize: '14px',
                  backgroundColor: 'rgba(255, 255, 255, 0.9)',
                }}
                >
                {pageSettings.header.content || ''}
                {pageSettings.header.showPageNumber && (
                  <span> - Page {pageNum}</span>
                )}
              </div>
            )}
            
            {/* Footer overlay */}
            {pageSettings.footer.enabled && (
              <div
                style={{
                  position: 'absolute',
                  bottom: `${marginBottom}px`,
                  left: `${marginLeft}px`,
                  width: `${contentWidth}px`,
                  height: `${pageSettings.footer.height}px`,
                  marginTop: '20px',
                  borderTop: '1px solid #e0e0e0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#666',
                  fontSize: '14px',
                  backgroundColor: 'rgba(255, 255, 255, 0.9)',
                }}
                >
                {pageSettings.footer.content || ''}
                {pageSettings.footer.showPageNumber && (
                  <span> - Page {pageNum} of {numPages}</span>
                )}
              </div>
            )}
          </div>
        ))}
        
        {/* Single continuous editable content */}
        <div
          className="absolute left-1/2 -translate-x-1/2 z-10 pointer-events-none"
          style={{
            position: 'absolute',
            top: 0,
            left: '50%',
            transform: 'translateX(-50%)',
            width: `${width}px`,
            zIndex: 10,
            pointerEvents: 'none',
          }}
        >
          <div className="relative w-full" style={{ position: 'relative', width: '100%' }}>
            {/* Content wrapper with padding to prevent typing in margins */}
            <div
              className="pointer-events-auto"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: `${width}px`,
                paddingTop: `${marginTop + (pageSettings.header.enabled ? pageSettings.header.height + 20 : 0)}px`,
                paddingLeft: `${marginLeft}px`,
                paddingRight: `${marginRight}px`,
                paddingBottom: `${marginBottom + (pageSettings.footer.enabled ? pageSettings.footer.height + 20 : 0)}px`,
                boxSizing: 'border-box',
                pointerEvents: 'auto',
              }}
            >
              <div
                ref={contentRef}
                className="w-full max-w-full box-border overflow-visible break-words relative"
                style={{
                  width: '100%',
                  maxWidth: '100%',
                  boxSizing: 'border-box',
                  WebkitMaskImage: maskImage,
                  maskImage,
                  overflow: 'visible',
                  wordWrap: 'break-word',
                  overflowWrap: 'break-word',
                  position: 'relative',
                }}
              >
                {children}
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {numPages > 1 && (
        <div className="mt-6 text-center text-gray-500 text-sm font-medium py-3 px-4 bg-gray-50 rounded-lg border border-gray-200">
          <span className="inline-flex items-center gap-1.5" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <FileText size={16} />
            Document has {numPages} page{numPages !== 1 ? 's' : ''}
          </span>
        </div>
      )}
    </div>
  )
}

export default MultiPageContainer
export { PAGE_SIZES }
