import { useState, useEffect } from 'react'
import './ColorPickerModal.css'


interface ColorPickerModalProps {
  isOpen: boolean
  onClose: () => void
  onSelectColor: (color: string) => void
  currentColor?: string
  title: string
}

const PRESET_COLORS = [
  '#000000', '#434343', '#666666', '#999999', '#b7b7b7', '#cccccc', '#d9d9d9', '#efefef', '#f3f3f3', '#ffffff',
  '#e6b8af', '#f4cccc', '#fce5cd', '#fff2cc', '#d9ead3', '#d0e0e3', '#c9daf8', '#cfe2f3', '#d9d2e9', '#ead1dc',
  '#dd7e6b', '#ea9999', '#f9cb9c', '#ffe599', '#b6d7a8', '#a2c4c9', '#a4c2f4', '#9fc5e8', '#b4a7d6', '#d5a6bd',
  '#cc4125', '#e06666', '#f6b26b', '#ffd966', '#93c47d', '#76a5af', '#6d9eeb', '#6fa8dc', '#8e7cc3', '#c27ba0',
  '#a61c00', '#cc0000', '#e69138', '#f1c232', '#6aa84f', '#45818e', '#3c78d8', '#3d85c6', '#674ea7', '#a64d79',
  '#85200c', '#990000', '#b45f06', '#bf9000', '#38761d', '#134f5c', '#1155cc', '#0b5394', '#351c75', '#741b47',
  '#5b0f00', '#660000', '#783f04', '#7f6000', '#274e13', '#0c343d', '#1c4587', '#073763', '#20124d', '#4c1130',
]

const ColorPickerModal = ({ isOpen, onClose, onSelectColor, currentColor, title }: ColorPickerModalProps) => {
  const [hexInput, setHexInput] = useState(currentColor || '#000000')

  useEffect(() => {
    if (isOpen && currentColor) {
      setHexInput(currentColor)
    }
  }, [isOpen, currentColor])

  if (!isOpen) return null

  const handleHexInputChange = (value: string) => {
    setHexInput(value)
    // Validate hex color
    if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
      onSelectColor(value)
    }
  }

  const handlePresetClick = (color: string) => {
    setHexInput(color)
    onSelectColor(color)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[1000] p-5" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_10px_10px_-5px_rgba(0,0,0,0.04)] max-w-[520px] w-[90%] max-h-[85vh] overflow-y-auto m-auto relative" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-pink-200 via-pink-100 to-pink-50">
          <h3 className="m-0 text-xl font-bold text-white">{ title}</h3>
          <button className="bg-none border-none text-xl cursor-pointer text-gray-600 p-0 w-8 h-8 flex items-center justify-center rounded-md transition-all duration-200 hover:bg-gray-100 hover:text-gray-700" onClick={onClose}>×</button>
        </div>
        
        <div className="p-6">
          {/* Hex Input */}
          <div className="flex items-center gap-2 mb-4">
            <label className="min-w-[90px] font-semibold text-gray-700">Hex Color:</label>
            <input
              type="text"
              value={hexInput}
              onChange={(e) => handleHexInputChange(e.target.value)}
              placeholder="#000000"
              maxLength={7}
              className="flex-1 px-3 py-2 border border-gray-300 rounded text-sm font-mono"
            />
            <div 
              className="w-[30px] h-[30px] border border-gray-300 rounded" 
              style={{ backgroundColor: hexInput }}
            />
          </div>

          {/* Native Color Picker */}
          <div className="mb-4">
            <label className="font-semibold text-gray-700 block mb-2">Or pick a color:</label>
            <input
              type="color"
              value={hexInput}
              onChange={(e) => {
                const color = e.target.value
                setHexInput(color)
                onSelectColor(color)
              }}
              className="w-[50px] h-10 border border-gray-300 rounded cursor-pointer"
            />
          </div>

          {/* Preset Colors */}
          <div className="mt-4">
            <label className="font-semibold text-gray-700 block mb-2">Preset Colors:</label>
            <div className="grid grid-cols-10 gap-1 mt-2">
              {PRESET_COLORS.map((color) => (
                <button
                  key={color}
                  className={`w-[30px] h-[30px] border-2 border-transparent rounded cursor-pointer transition-all duration-200 hover:border-gray-800 ${hexInput === color ? 'border-blue-500 shadow-[0_0_0_2px_rgba(33,150,243,0.3)]' : ''}`}
                  style={{ backgroundColor: color }}
                  onClick={() => handlePresetClick(color)}
                  title={color}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 px-5 py-4 border-t border-gray-200 bg-gray-50">
          <button className="px-5 py-2.5 border border-gray-300 rounded-md cursor-pointer text-sm font-medium transition-all duration-200 bg-white text-gray-600 hover:bg-gray-50" onClick={onClose}>
            Cancel
          </button>
          <button 
            className="px-5 py-2.5 border border-blue-500 rounded-md cursor-pointer text-sm font-medium transition-all duration-200 bg-blue-500 text-white hover:bg-blue-600" 
            onClick={() => {
              onSelectColor(hexInput)
              onClose()
            }}
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  )
}

export default ColorPickerModal
