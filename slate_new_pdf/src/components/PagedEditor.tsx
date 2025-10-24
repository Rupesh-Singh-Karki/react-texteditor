import React, { useCallback, useMemo, useState, useRef, useEffect } from 'react'
import { createEditor } from 'slate'
import { Slate, Editable, withReact, ReactEditor } from 'slate-react'
import { withHistory } from 'slate-history'
import type { PageSettings } from '../types/slate'
import { withLinks, withImages, withPageBreaks } from '../utils/SlateHelpers'
import { toggleMark } from '../utils/SlateHelpers'
import WatermarkOverlay from './WatermarkOverlay'
import Toolbar from './Toolbar'
import type { WatermarkConfig } from './WatermarkModal'

interface PagedEditorProps {
  initialValue: any[]
  pageSettings: PageSettings
  watermarkConfig: WatermarkConfig
  onKeyDown?: (event: React.KeyboardEvent) => void
  renderElement: (props: any) => React.ReactElement
  renderLeaf: (props: any) => React.ReactElement
  onWatermarkClick: () => void
  onPageSettingsClick: () => void
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void
}

// Page size dimensions in pixels (at 96 DPI)
const PAGE_SIZES = {
  'A4': { width: 794, height: 1123 },
  'Letter': { width: 816, height: 1056 },
  'Legal': { width: 816, height: 1344 },
  'A3': { width: 1123, height: 1587 },
  'A5': { width: 559, height: 794 },
  'Custom': { width: 800, height: 1000 },
}

const PAGE_CALC_TOLERANCE = 0.5

const PagedEditor: React.FC<PagedEditorProps> = ({
  initialValue,
  pageSettings,
  watermarkConfig,
  onKeyDown,
  renderElement,
  renderLeaf,
  onWatermarkClick,
  onPageSettingsClick,
  onShowToast
}) => {
  const editor = useMemo(
    () => withPageBreaks(withImages(withLinks(withHistory(withReact(createEditor()))))),
    []
  )

  const contentRef = useRef<HTMLDivElement>(null)
  const [numPages, setNumPages] = useState(1)
  const [currentPage, setCurrentPage] = useState(0)
  const [value, setValue] = useState<any[]>(initialValue)
  const lastScrolledPageRef = useRef<number | null>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)

  // Calculate page dimensions
  const pageSize = PAGE_SIZES[pageSettings.pageSize] || PAGE_SIZES['A4']
  const width = pageSettings.pageSize === 'Custom' && pageSettings.customWidth
    ? pageSettings.customWidth
    : pageSize.width
  const height = pageSettings.pageSize === 'Custom' && pageSettings.customHeight
    ? pageSettings.customHeight
    : pageSize.height

  const headerHeight = pageSettings.header.enabled ? pageSettings.header.height : 0
  const footerHeight = pageSettings.footer.enabled ? pageSettings.footer.height : 0
  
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

  const contentHeight = Math.max(0, height - marginTop - marginBottom - headerHeight - footerHeight)

  const computePageCount = useCallback((totalHeight: number) => {
    if (contentHeight <= 0) {
      return 1
    }

    if (totalHeight <= 0) {
      return 1
    }

    return Math.max(1, Math.ceil((totalHeight - PAGE_CALC_TOLERANCE) / contentHeight))
  }, [contentHeight])

  // Update pages when content changes
  useEffect(() => {
    const updatePages = () => {
      if (!contentRef.current) {
        return
      }

      const totalContentHeight = contentRef.current.scrollHeight
      const pages = computePageCount(totalContentHeight)

      setNumPages(prev => (prev === pages ? prev : pages))
    }

    updatePages()
    const timer1 = setTimeout(updatePages, 100)
    const timer2 = setTimeout(updatePages, 300)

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
      if (resizeObserver) {
        resizeObserver.disconnect()
      }
    }
  }, [computePageCount])

  // Auto-scroll when cursor is near viewport edges
  useEffect(() => {
    const handleSelectionChange = () => {
      const selection = window.getSelection()
      if (!selection || selection.rangeCount === 0) return
      const range = selection.getRangeAt(0)
      const rect = range.getBoundingClientRect()
      const viewportHeight = window.innerHeight
      const scrollThreshold = 150
      if (rect.bottom > viewportHeight - scrollThreshold) {
        window.scrollBy({ top: rect.bottom - viewportHeight + scrollThreshold + 50, behavior: 'smooth' })
      } else if (rect.top < scrollThreshold) {
        window.scrollBy({ top: rect.top - scrollThreshold - 50, behavior: 'smooth' })
      }
    }
    document.addEventListener('selectionchange', handleSelectionChange)
    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange)
    }
  }, [])

  useEffect(() => {
    setCurrentPage(prev => {
      const maxPageIndex = Math.max(0, numPages - 1)
      return prev > maxPageIndex ? maxPageIndex : prev
    })
  }, [numPages])

  // Helper: scroll the page that contains the current selection into view
  const scrollSelectionIntoView = () => {
    if (!editor || !editor.selection) return
    try {
      const domRange = ReactEditor.toDOMRange(editor, editor.selection)
      const selRect = domRange.getBoundingClientRect()
      const centerY = (selRect.top + selRect.bottom) / 2
      const pageEls = Array.from(document.querySelectorAll('.page-shell')) as HTMLElement[]

      let foundIndex = -1
      for (let i = 0; i < pageEls.length; i++) {
        const r = pageEls[i].getBoundingClientRect()
        if (centerY >= r.top && centerY <= r.bottom) {
          foundIndex = i
          break
        }
      }

      // Center the caret vertically when moving across pages for a Word-like feel
      if (foundIndex >= 0) {
        const desiredTop = window.scrollY + centerY - window.innerHeight / 2
        const maxTop = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
        const clampedTop = Math.min(maxTop, Math.max(0, desiredTop))

        const delta = Math.abs(window.scrollY - clampedTop)
        const SCROLL_THRESHOLD = 12

        if (delta > SCROLL_THRESHOLD && lastScrolledPageRef.current !== foundIndex) {
          window.scrollTo({ top: clampedTop, behavior: 'auto' })
          setCurrentPage(foundIndex)
          lastScrolledPageRef.current = foundIndex
          window.setTimeout(() => { lastScrolledPageRef.current = null }, 250)
        }
      }
    } catch (e) {
      // ignore
    }
  }

  // Called on every Slate change so pages are recalculated immediately while typing
  const handleSlateChange = (newValue: any[]) => {
    setValue(newValue)
    // Recalculate pages immediately (no delay for instant page creation)
    if (contentRef.current) {
      const totalContentHeight = contentRef.current.scrollHeight
      const pages = computePageCount(totalContentHeight)
      setNumPages(prev => (prev === pages ? prev : pages))
    }
    
    // Keep caret visible - but don't constantly constrain (causes cursor jumping)
    setTimeout(() => {
      scrollSelectionIntoView()
    }, 10)
  }

  // Check if cursor is in a valid content area (not in margins or gaps)
  const isCursorInValidArea = useCallback(() => {
    if (!editor.selection || !contentRef.current) return true

    try {
      const domRange = ReactEditor.toDOMRange(editor, editor.selection)
      const rect = domRange.getBoundingClientRect()
      const contentRect = contentRef.current.getBoundingClientRect()
      
      // Calculate cursor position relative to content container
      const cursorY = rect.top - contentRect.top
      
      // Check which zone the cursor is in (accounting for PAGE_GAP)
      const PAGE_GAP = 32
      const pageWithGap = height + PAGE_GAP
      
      // Determine which page section the cursor is in
      const positionInSection = cursorY % pageWithGap
      
      // Calculate valid content area within this section
      const contentStartInSection = marginTop + headerHeight
      const contentEndInSection = contentStartInSection + contentHeight
      
      // Check if cursor is in an invalid area (margin or gap)
      const isInTopMargin = positionInSection < contentStartInSection
      const isInBottomMarginOrGap = positionInSection > contentEndInSection
      
      if (isInTopMargin || isInBottomMarginOrGap) {
        return false
      }
      
      return true
    } catch (e) {
      // If we can't determine position, assume it's valid
      return true
    }
  }, [editor, contentHeight, height, marginTop, headerHeight])

  // Enhanced keyboard navigation
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    const { selection } = editor
    if (!selection) return
    
    // Before allowing text input, check if cursor is in valid area
    if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.length === 1) {
      // This is a regular character input - prevent typing in margins
      if (!isCursorInValidArea()) {
        event.preventDefault()
        return
      }
    }

    // Rich text shortcuts
    if (event.ctrlKey || event.metaKey) {
      switch (event.key) {
        case 'b': {
          event.preventDefault()
          toggleMark(editor, 'bold')
          return
        }
        case 'i': {
          event.preventDefault()
          toggleMark(editor, 'italic')
          return
        }
        case 'u': {
          event.preventDefault()
          toggleMark(editor, 'underline')
          return
        }
        case '`': {
          event.preventDefault()
          toggleMark(editor, 'code')
          return
        }
      }
    }

    // Handle page navigation with Page Up/Down
    if (event.key === 'PageDown') {
      event.preventDefault()
      if (currentPage < numPages - 1) {
        setCurrentPage(currentPage + 1)
        // Scroll to next page
        const nextPageElement = document.querySelector(`[data-page="${currentPage + 1}"]`)
        if (nextPageElement) {
          nextPageElement.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      }
      return
    }

    if (event.key === 'PageUp') {
      event.preventDefault()
      if (currentPage > 0) {
        setCurrentPage(currentPage - 1)
        // Scroll to previous page
        const prevPageElement = document.querySelector(`[data-page="${currentPage - 1}"]`)
        if (prevPageElement) {
          prevPageElement.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      }
      return
    }

    // Handle content changes that might affect pagination
    if (event.key === 'Enter' || event.key === 'Backspace' || event.key === 'Delete') {
      setTimeout(() => {
        if (contentRef.current) {
          const totalContentHeight = contentRef.current.scrollHeight
          const pages = computePageCount(totalContentHeight)
          setNumPages(prev => (prev === pages ? prev : pages))
        }
      }, 0)
    }

    // Bubble up if provided
    onKeyDown?.(event)
  }, [editor, currentPage, numPages, onKeyDown, isCursorInValidArea, computePageCount])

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
  
  // Gap between pages for visual distinction
  const PAGE_GAP = 32

  return (
  <Slate editor={editor} initialValue={value} onChange={handleSlateChange}>
      <Toolbar 
        onWatermarkClick={onWatermarkClick}
        onPageSettingsClick={onPageSettingsClick}
        onShowToast={onShowToast}
      />
      <div 
        ref={wrapperRef}
        className="multi-page-wrapper" 
        style={{
        position: 'relative',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '40px 20px',
        backgroundColor: '#f5f7fa',
        minHeight: 'calc(100vh - 72px)',
      }}>
        <div className="pages-layer" style={{ 
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: `${PAGE_GAP}px`, // Visual gap for distinction
        }}>
          {/* Page backgrounds and borders */}
          {pages.map((pageNum, index) => (
            <div 
              key={`page-${pageNum}`}
              data-page={index}
              className="page-shell" 
              style={{
                width: `${width}px`,
                height: `${height}px`,
                border: `${pageSettings.border.width}px ${pageSettings.border.style} ${pageSettings.border.color}`,
                ...backgroundStyle,
                position: 'relative',
                borderRadius: '8px',
                overflow: 'hidden', // Clip content at page boundaries
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
                zIndex: 1,
              }}
            >
              {/* Header overlay */}
              {pageSettings.header.enabled && (
                <div
                  style={{
                    position: 'absolute',
                    top: `${marginTop}px`,
                    left: `${marginLeft}px`,
                    right: `${marginRight}px`,
                    height: `${headerHeight}px`,
                    borderBottom: '1px solid #e0e0e0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#666',
                    fontSize: '14px',
                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                    zIndex: 20,
                  }}
                >
                  {pageSettings.header.content || ''}
                  {pageSettings.header.showPageNumber && (
                    <span>Page {pageNum}</span>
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
                    right: `${marginRight}px`,
                    height: `${footerHeight}px`,
                    borderTop: '1px solid #e0e0e0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#666',
                    fontSize: '14px',
                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                    zIndex: 20,
                  }}
                >
                  {pageSettings.footer.content || ''}
                  {pageSettings.footer.showPageNumber && (
                    <span> - Page {pageNum} of {numPages}</span>
                  )}
                </div>
              )}

              {/* Page break indicators */}
              {index < pages.length - 1 && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: '0',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: '100px',
                    height: '2px',
                    background: 'linear-gradient(90deg, transparent, #3b82f6, transparent)',
                    zIndex: 5,
                  }}
                />
              )}

              {/* Watermark overlay for each page */}
              <WatermarkOverlay config={watermarkConfig} />
              
              {/* Margin blockers - prevent interaction with margin areas */}
              {/* Top margin */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: `${marginTop + headerHeight}px`,
                  pointerEvents: 'auto',
                  zIndex: 15,
                  cursor: 'default',
                }}
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                }}
              />
              
              {/* Left margin */}
              <div
                style={{
                  position: 'absolute',
                  top: `${marginTop + headerHeight}px`,
                  left: 0,
                  width: `${marginLeft}px`,
                  height: `${contentHeight}px`,
                  pointerEvents: 'auto',
                  zIndex: 15,
                  cursor: 'default',
                }}
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                }}
              />
              
              {/* Right margin */}
              <div
                style={{
                  position: 'absolute',
                  top: `${marginTop + headerHeight}px`,
                  right: 0,
                  width: `${marginRight}px`,
                  height: `${contentHeight}px`,
                  pointerEvents: 'auto',
                  zIndex: 15,
                  cursor: 'default',
                }}
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                }}
              />
              
              {/* Bottom margin */}
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  width: '100%',
                  height: `${marginBottom + footerHeight}px`,
                  pointerEvents: 'auto',
                  zIndex: 15,
                  cursor: 'default',
                }}
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                }}
              />
            </div>
          ))}
          
          {/* Single continuous editable content overlay */}
          <div
            className="content-continuous"
            style={{
              position: 'absolute',
              top: '40px',
              left: '50%',
              transform: 'translateX(-50%)',
              width: `${width}px`,
              zIndex: 10,
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                position: 'relative',
                width: '100%',
              }}
            >
              {/* Content wrapper */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: `${width}px`,
                  boxSizing: 'border-box',
                  pointerEvents: 'auto',
                }}
              >
                <div
                  ref={contentRef}
                  style={{
                    width: '100%',
                    maxWidth: '100%',
                    boxSizing: 'border-box',
                    overflow: 'hidden', // Remove scrollbar
                    wordWrap: 'break-word',
                    overflowWrap: 'break-word',
                    position: 'relative',
                  } as React.CSSProperties}
                >
                  {/* Editable content with padding for positioning */}
                  <div
                    style={{
                      paddingTop: `${marginTop + headerHeight}px`,
                      paddingLeft: `${marginLeft}px`,
                      paddingRight: `${marginRight}px`,
                      paddingBottom: `${marginBottom + footerHeight}px`,
                      position: 'relative',
                      zIndex: 50,
                    }}
                  >
                  <Editable
                    renderElement={renderElement}
                    renderLeaf={renderLeaf}
                    placeholder="Start typing..."
                    spellCheck
                    autoFocus
                    onKeyDown={handleKeyDown}
                    style={{
                      outline: 'none',
                      fontSize: '16px',
                      lineHeight: '1.6',
                      color: '#374151',
                      padding: '0',
                      margin: '0',
                      background: 'transparent',
                      cursor: 'text',
                      // Enforce boundaries
                      maxWidth: '100%',
                      wordWrap: 'break-word',
                      overflowWrap: 'break-word',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
        
        <div className="page-info" style={{
          marginTop: '24px',
          textAlign: 'center',
          color: '#6b7280',
          fontSize: '14px',
          fontWeight: '500',
          padding: '12px 16px',
          background: '#f9fafb',
          borderRadius: '8px',
          border: '1px solid #e5e7eb',
          maxWidth: `${width}px`,
        }}>
          {numPages > 1 
            ? `Document has ${numPages} page${numPages !== 1 ? 's' : ''} | Use Page Up/Down to navigate`
            : 'Single page document'
          }
        </div>
      </div>
    </Slate>
  )
}

export default PagedEditor