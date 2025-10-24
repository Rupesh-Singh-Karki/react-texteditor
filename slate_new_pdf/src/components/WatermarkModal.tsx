import { useState, useEffect, useRef } from 'react'
import './WatermarkModal.css'


export interface WatermarkConfig {
  enabled: boolean
  type: 'text' | 'image'
  text?: string
  imageUrl?: string
  opacity: number
  position: 'center' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'diagonal'
  rotation: number
  fontSize: number
  color: string
}

interface WatermarkModalProps {
  isOpen: boolean
  onClose: () => void
  config: WatermarkConfig
  onSave: (config: WatermarkConfig) => void
}

const PREDEFINED_TEXTS = [
  'CONFIDENTIAL',
  'DRAFT',
  'SAMPLE',
  'COPY',
  'INTERNAL USE ONLY',
  'DO NOT COPY',
  'PROPRIETARY',
  'FOR REVIEW ONLY',
  'PREVIEW',
  'WATERMARK',
]

const WatermarkModal = ({ isOpen, onClose, config, onSave }: WatermarkModalProps) => {
  const [localConfig, setLocalConfig] = useState<WatermarkConfig>(config)
  const [customText, setCustomText] = useState(config.text || '')
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Sync local state when modal opens with new config
  useEffect(() => {
    if (isOpen) {
      setLocalConfig(config)
      setCustomText(config.text || '')
    }
  }, [isOpen, config])

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = (e) => {
        const imageUrl = e.target?.result as string
        updateConfig({ imageUrl })
      }
      reader.readAsDataURL(file)
    }
  }

  const triggerFileUpload = () => {
    fileInputRef.current?.click()
  }

  if (!isOpen) return null

  const handleSave = () => {
    onSave({ ...localConfig, enabled: true })
    onClose()
  }

  const handleRemove = () => {
    onSave({ ...localConfig, enabled: false })
    onClose()
  }

  const updateConfig = (updates: Partial<WatermarkConfig>) => {
    setLocalConfig({ ...localConfig, ...updates })
  }

  return (
    <div className="watermark-modal-overlay" onClick={onClose}>
      <div className="watermark-modal" onClick={(e) => e.stopPropagation()}>
        <div className="watermark-modal-header">
          <h2>Watermark Settings</h2>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>

        <div className="watermark-modal-content">
          {/* Type Selection */}
          <div className="form-group">
            <label>Watermark Type</label>
            <div className="radio-group">
              <label>
                <input
                  type="radio"
                  checked={localConfig.type === 'text'}
                  onChange={() => updateConfig({ type: 'text' })}
                />
                Text
              </label>
              <label>
                <input
                  type="radio"
                  checked={localConfig.type === 'image'}
                  onChange={() => updateConfig({ type: 'image' })}
                />
                Image
              </label>
            </div>
          </div>

          {/* Text Options */}
          {localConfig.type === 'text' && (
            <>
              <div className="form-group">
                <label>Custom Text</label>
                <input
                  type="text"
                  value={customText}
                  onChange={(e) => {
                    setCustomText(e.target.value)
                    updateConfig({ text: e.target.value })
                  }}
                  placeholder="Enter custom watermark text"
                />
              </div>

              <div className="form-group">
                <label>Or Select Predefined Text</label>
                <div className="predefined-texts">
                  {PREDEFINED_TEXTS.map((text) => (
                    <button
                      key={text}
                      className={`predefined-btn ${localConfig.text === text ? 'active' : ''}`}
                      onClick={() => {
                        setCustomText(text)
                        updateConfig({ text })
                      }}
                    >
                      {text}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Font Size: {localConfig.fontSize}px</label>
                <input
                  type="range"
                  min="20"
                  max="200"
                  value={localConfig.fontSize}
                  onChange={(e) => updateConfig({ fontSize: Number(e.target.value) })}
                />
              </div>

              <div className="form-group">
                <label>Text Color</label>
                <input
                  type="color"
                  value={localConfig.color}
                  onChange={(e) => updateConfig({ color: e.target.value })}
                />
              </div>
            </>
          )}

          {/* Image Options */}
          {localConfig.type === 'image' && (
            <>
              <div className="form-group">
                <label>Image URL</label>
                <input
                  type="text"
                  value={localConfig.imageUrl || ''}
                  onChange={(e) => updateConfig({ imageUrl: e.target.value })}
                  placeholder="Enter image URL"
                />
              </div>

              <div className="form-group">
                <label>Or Upload Local Image</label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={triggerFileUpload}
                  style={{ width: '100%', marginTop: '8px' }}
                >
                  📁 Choose Image File
                </button>
                {localConfig.imageUrl && localConfig.imageUrl.startsWith('data:') && (
                  <small style={{ color: '#4CAF50', marginTop: '8px', display: 'block', fontWeight: 'bold' }}>
                    ✓ Local image uploaded successfully
                  </small>
                )}
              </div>
            </>
          )}

          {/* Common Options */}
          <div className="form-group">
            <label>Position</label>
            <select
              value={localConfig.position}
              onChange={(e) => updateConfig({ position: e.target.value as any })}
            >
              <option value="center">Center</option>
              <option value="top-left">Top Left</option>
              <option value="top-right">Top Right</option>
              <option value="bottom-left">Bottom Left</option>
              <option value="bottom-right">Bottom Right</option>
              <option value="diagonal">Diagonal (Repeating)</option>
            </select>
          </div>

          <div className="form-group">
            <label>Opacity: {Math.round(localConfig.opacity * 100)}%</label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={localConfig.opacity}
              onChange={(e) => updateConfig({ opacity: Number(e.target.value) })}
            />
          </div>

          <div className="form-group">
            <label>Rotation: {localConfig.rotation}°</label>
            <input
              type="range"
              min="-180"
              max="180"
              value={localConfig.rotation}
              onChange={(e) => updateConfig({ rotation: Number(e.target.value) })}
            />
          </div>

          {/* Preview */}
          <div className="form-group">
            <label>Preview</label>
            <div className="watermark-preview">
              {localConfig.type === 'text' ? (
                <div
                  className="preview-text"
                  style={{
                    // Scale the configured font size down for the small preview box
                    fontSize: `${Math.max(12, Math.round(localConfig.fontSize * 0.4))}px`,
                    color: localConfig.color,
                    opacity: localConfig.opacity,
                    transform: `rotate(${localConfig.rotation}deg)`,
                  }}
                >
                  {localConfig.text || 'WATERMARK'}
                </div>
              ) : (
                localConfig.imageUrl && (
                  <img
                    className="preview-image"
                    src={localConfig.imageUrl}
                    alt="Watermark preview"
                    style={{
                      opacity: localConfig.opacity,
                      transform: `rotate(${localConfig.rotation}deg)`,
                    }}
                  />
                )
              )}
            </div>
          </div>
        </div>

        <div className="watermark-modal-footer">
          <button className="btn btn-secondary" onClick={handleRemove}>
            Remove Watermark
          </button>
          <button className="btn btn-primary" onClick={handleSave}>
            Apply Watermark
          </button>
        </div>
      </div>
    </div>
  )
}

export default WatermarkModal
