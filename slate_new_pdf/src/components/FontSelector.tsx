import { useState, useRef, useEffect } from 'react'
import { useSlate } from 'slate-react'
import { setMarkValue } from '../utils/SlateHelpers'
import { fontManager, PREDEFINED_FONTS, GOOGLE_FONTS, loadGoogleFont } from '../utils/FontManager'
import './FontSelector.css'


const FontSelector = () => {
  const editor = useSlate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [customFonts, setCustomFonts] = useState<Array<{ name: string; family: string }>>([])
  const [showFontMenu, setShowFontMenu] = useState(false)
  const [selectedFont, setSelectedFont] = useState('Default')

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowFontMenu(false)
      }
    }

    if (showFontMenu) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showFontMenu])

  const handleFontChange = (fontFamily: string, fontName: string) => {
    setMarkValue(editor, 'fontFamily', fontFamily)
    setSelectedFont(fontName)
    setShowFontMenu(false)
  }

  const handleGoogleFontClick = (font: typeof GOOGLE_FONTS[0]) => {
    loadGoogleFont(font.url)
    handleFontChange(font.family, font.name)
  }

  const handleCustomFontUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const fontFamily = await fontManager.loadCustomFont(file)
      const loadedFonts = fontManager.getLoadedFonts()
      setCustomFonts(loadedFonts)
      
      // Apply the newly uploaded font
      const uploadedFont = loadedFonts.find(f => f.family === fontFamily)
      if (uploadedFont) {
        handleFontChange(uploadedFont.family, uploadedFont.name)
      }

      alert(`Font "${file.name}" loaded successfully!`)
    } catch (error) {
      alert(`Error loading font: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleUploadClick = () => {
    fileInputRef.current?.click()
  }

  return (
    <div className="relative inline-block" ref={containerRef}>
      <button
        className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-md bg-white cursor-pointer text-sm font-medium min-w-[120px] justify-between text-gray-700 transition-all duration-200 h-9 box-border hover:border-gray-400 hover:bg-gray-50 hover:-translate-y-px hover:shadow-md"
        onClick={() => setShowFontMenu(!showFontMenu)}
        onMouseDown={(e) => e.preventDefault()}
        title="Select Font"
      >
        <span className="font-icon">Aa</span>
        <span className="font-name">{selectedFont}</span>
        <span className="dropdown-arrow">▾</span>
      </button>

      {showFontMenu && (
        <div className="absolute top-[calc(100%+8px)] left-0 min-w-[240px] bg-white/95 backdrop-blur-[10px] border border-gray-300 rounded-lg shadow-[0_10px_25px_rgba(0,0,0,0.15)] max-h-[320px] overflow-y-auto z-[1000]">
          <div className="py-2">
            <div className="px-4 pt-2 pb-1 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Standard Fonts</div>
            {PREDEFINED_FONTS.map((font) => (
              <button
                key={font.family}
                className={`block w-full px-4 py-2.5 border-none bg-none text-left cursor-pointer text-sm text-gray-700 transition-all duration-200 hover:bg-gray-50 ${selectedFont === font.name ? 'bg-blue-50 text-blue-500 font-semibold' : ''}`}
                onClick={() => handleFontChange(font.family, font.name)}
                style={{ fontFamily: font.family }}
              >
                {font.name}
              </button>
            ))}
          </div>

          <div className="h-px bg-gray-200 my-2" />

          <div className="py-2">
            <div className="px-4 pt-2 pb-1 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Google Fonts</div>
            {GOOGLE_FONTS.map((font) => (
              <button
                key={font.family}
                className={`block w-full px-4 py-2.5 border-none bg-none text-left cursor-pointer text-sm text-gray-700 transition-all duration-200 hover:bg-gray-50 ${selectedFont === font.name ? 'bg-blue-50 text-blue-500 font-semibold' : ''}`}
                onClick={() => handleGoogleFontClick(font)}
                style={{ fontFamily: font.family }}
              >
                {font.name}
              </button>
            ))}
          </div>

          {customFonts.length > 0 && (
            <>
              <div className="h-px bg-gray-200 my-2" />
              <div className="py-2">
                <div className="px-4 pt-2 pb-1 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Custom Fonts</div>
                {customFonts.map((font) => (
                  <button
                    key={font.family}
                    className={`block w-full px-4 py-2.5 border-none bg-none text-left cursor-pointer text-sm text-gray-700 transition-all duration-200 hover:bg-gray-50 ${selectedFont === font.name ? 'bg-blue-50 text-blue-500 font-semibold' : ''}`}
                    onClick={() => handleFontChange(font.family, font.name)}
                    style={{ fontFamily: font.family }}
                  >
                    {font.name} ⭐
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="h-px bg-gray-200 my-2" />

          <div className="py-2">
            <button className="block w-full px-3 py-2 border border-dashed border-gray-300 bg-gray-50 text-gray-600 cursor-pointer text-sm rounded transition-all duration-200 mx-3 hover:border-gray-400 hover:bg-gray-100" onClick={handleUploadClick}>
              📁 Upload Custom Font
            </button>
            <div className="text-xs text-gray-400 text-center mt-1 px-3">
              Supports: .ttf, .otf, .woff, .woff2
            </div>
          </div>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept=".ttf,.otf,.woff,.woff2"
        onChange={handleCustomFontUpload}
        style={{ display: 'none' }}
      />
    </div>
  )
}

export default FontSelector
