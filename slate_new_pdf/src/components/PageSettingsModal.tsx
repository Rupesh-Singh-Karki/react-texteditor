import React, { useState, useEffect, useRef } from 'react'
import type { PageSettings } from '../types/slate'
import './PageSettingsModal.css'


interface PageSettingsModalProps {
  isOpen: boolean
  onClose: () => void
  currentSettings: PageSettings
  onSave: (settings: PageSettings) => void
}

const DEFAULT_SETTINGS: PageSettings = {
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
}

const PageSettingsModal: React.FC<PageSettingsModalProps> = ({
  isOpen,
  onClose,
  currentSettings,
  onSave
}) => {
  const [settings, setSettings] = useState<PageSettings>(currentSettings)
  const backgroundImageInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setSettings(currentSettings)
    if (isOpen) {
      console.log('PageSettingsModal opened with settings:', currentSettings)
    }
  }, [currentSettings, isOpen])

  if (!isOpen) return null

  const handleSave = () => {
    onSave(settings)
    onClose()
  }

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS)
  }

  const updateBackgroundColor = (color: string) => {
    setSettings(prev => ({ ...prev, backgroundColor: color }))
  }

  const updateMargin = (side: 'top' | 'right' | 'bottom' | 'left', value: number) => {
    setSettings(prev => ({
      ...prev,
      margin: { ...prev.margin, [side]: value }
    }))
  }

  const updateBorder = (key: keyof PageSettings['border'], value: any) => {
    setSettings(prev => ({
      ...prev,
      border: { ...prev.border, [key]: value }
    }))
  }

  const handleBackgroundImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = (e) => {
        const imageUrl = e.target?.result as string
        setSettings(prev => ({ ...prev, backgroundImage: imageUrl }))
      }
      reader.readAsDataURL(file)
    }
  }

  // Convert margin values when changing units
  const convertMarginUnit = (newUnit: 'px' | 'cm' | 'in') => {
    const oldUnit = settings.margin.unit
    if (oldUnit === newUnit) return

    const conversionRates = {
      'px-cm': 0.0264583333,
      'px-in': 0.0104166667,
      'cm-px': 37.7952755906,
      'cm-in': 0.393700787,
      'in-px': 96,
      'in-cm': 2.54
    }

    const rate = conversionRates[`${oldUnit}-${newUnit}` as keyof typeof conversionRates] || 1

    setSettings(prev => ({
      ...prev,
      margin: {
        top: Math.round(prev.margin.top * rate),
        right: Math.round(prev.margin.right * rate),
        bottom: Math.round(prev.margin.bottom * rate),
        left: Math.round(prev.margin.left * rate),
        unit: newUnit
      }
    }))
  }

  return (
    <div className="page-settings-overlay" onClick={onClose}>
      <div className="page-settings-modal" onClick={e => e.stopPropagation()}>
        <div className="page-settings-header">
          <h2>Page Settings</h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        <div className="page-settings-content" style={{ maxHeight: '60vh' }}>
          {/* Page Size Section */}
          <div className="settings-section">
            <h3>Page Size</h3>
            <div className="page-size-selector">
              <label>Size:</label>
              <select
                value={settings.pageSize}
                onChange={e => setSettings(prev => ({ ...prev, pageSize: e.target.value as any }))}
                className="page-size-select"
              >
                <option value="A4">A4 (210 × 297 mm)</option>
                <option value="Letter">Letter (8.5 × 11 in)</option>
                <option value="Legal">Legal (8.5 × 14 in)</option>
                <option value="A3">A3 (297 × 420 mm)</option>
                <option value="A5">A5 (148 × 210 mm)</option>
                <option value="Custom">Custom</option>
              </select>
            </div>
            {settings.pageSize === 'Custom' && (
              <div className="custom-size-inputs">
                <div className="custom-size-group">
                  <label>Width (px):</label>
                  <input
                    type="number"
                    min="200"
                    max="2000"
                    value={settings.customWidth || 800}
                    onChange={e => setSettings(prev => ({ ...prev, customWidth: Number(e.target.value) }))}
                    className="custom-size-input"
                  />
                </div>
                <div className="custom-size-group">
                  <label>Height (px):</label>
                  <input
                    type="number"
                    min="200"
                    max="3000"
                    value={settings.customHeight || 1000}
                    onChange={e => setSettings(prev => ({ ...prev, customHeight: Number(e.target.value) }))}
                    className="custom-size-input"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Background Color Section */}
          <div className="settings-section">
            <h3>Page Color</h3>
            <div className="color-picker-group">
              <label>Background Color:</label>
              <div className="color-input-wrapper">
                <input
                  type="color"
                  value={settings.backgroundColor}
                  onChange={e => updateBackgroundColor(e.target.value)}
                  className="color-picker-input"
                />
                <input
                  type="text"
                  value={settings.backgroundColor}
                  onChange={e => updateBackgroundColor(e.target.value)}
                  className="color-text-input"
                  placeholder="#ffffff"
                />
              </div>
            </div>
            <div className="color-presets">
              <span>Presets:</span>
              <button
                className="color-preset"
                style={{ backgroundColor: '#ffffff' }}
                onClick={() => updateBackgroundColor('#ffffff')}
                title="White"
              />
              <button
                className="color-preset"
                style={{ backgroundColor: '#f0f0f0' }}
                onClick={() => updateBackgroundColor('#f0f0f0')}
                title="Light Gray"
              />
              <button
                className="color-preset"
                style={{ backgroundColor: '#fffacd' }}
                onClick={() => updateBackgroundColor('#fffacd')}
                title="Light Yellow"
              />
              <button
                className="color-preset"
                style={{ backgroundColor: '#e6f3ff' }}
                onClick={() => updateBackgroundColor('#e6f3ff')}
                title="Light Blue"
              />
              <button
                className="color-preset"
                style={{ backgroundColor: '#f0fff0' }}
                onClick={() => updateBackgroundColor('#f0fff0')}
                title="Light Green"
              />
              <button
                className="color-preset"
                style={{ backgroundColor: '#fff0f5' }}
                onClick={() => updateBackgroundColor('#fff0f5')}
                title="Light Pink"
              />
            </div>
          </div>

          {/* Background Image Section */}
          <div className="settings-section">
            <h3>Background Image</h3>
            <div className="bg-image-controls">
              <input
                ref={backgroundImageInputRef}
                type="file"
                accept="image/*"
                onChange={handleBackgroundImageUpload}
                style={{ display: 'none' }}
              />
              <button
                onClick={() => backgroundImageInputRef.current?.click()}
                className="upload-bg-button"
              >
                📁 Upload Background Image
              </button>
              {settings.backgroundImage && (
                <>
                  <button
                    onClick={() => setSettings(prev => ({ ...prev, backgroundImage: undefined }))}
                    className="remove-bg-button"
                  >
                    ✕ Remove Background
                  </button>
                  <div className="bg-preview">
                    <img src={settings.backgroundImage} alt="Background preview" />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Header Section */}
          <div className="settings-section">
            <h3>Header</h3>
            <div className="header-footer-controls">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={settings.header.enabled}
                  onChange={e => setSettings(prev => ({
                    ...prev,
                    header: { ...prev.header, enabled: e.target.checked }
                  }))}
                />
                Enable Header
              </label>
              {settings.header.enabled && (
                <>
                  <div className="content-input-group">
                    <label>Header Text:</label>
                    <input
                      type="text"
                      value={settings.header.content}
                      onChange={e => setSettings(prev => ({
                        ...prev,
                        header: { ...prev.header, content: e.target.value }
                      }))}
                      placeholder="Enter header text"
                      className="content-input"
                    />
                  </div>
                  <div className="checkbox-group">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={!!settings.header.showPageNumber}
                        onChange={e => setSettings(prev => ({
                          ...prev,
                          header: { ...prev.header, showPageNumber: e.target.checked }
                        }))}
                      />
                      Show page number
                    </label>
                  </div>
                  <div className="height-input-group">
                    <label>Header Height:</label>
                    <input
                      type="number"
                      min="20"
                      max="200"
                      value={settings.header.height}
                      onChange={e => setSettings(prev => ({
                        ...prev,
                        header: { ...prev.header, height: Number(e.target.value) }
                      }))}
                      className="height-input"
                    />
                    <span className="unit-label">px</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Footer Section */}
          <div className="settings-section">
            <h3>Footer</h3>
            <div className="header-footer-controls">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={settings.footer.enabled}
                  onChange={e => setSettings(prev => ({
                    ...prev,
                    footer: { ...prev.footer, enabled: e.target.checked }
                  }))}
                />
                Enable Footer
              </label>
              {settings.footer.enabled && (
                <>
                  <div className="content-input-group">
                    <label>Footer Text:</label>
                    <input
                      type="text"
                      value={settings.footer.content}
                      onChange={e => setSettings(prev => ({
                        ...prev,
                        footer: { ...prev.footer, content: e.target.value }
                      }))}
                      placeholder="Enter footer text"
                      className="content-input"
                    />
                  </div>
                  <div className="checkbox-group">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={!!settings.footer.showPageNumber}
                        onChange={e => setSettings(prev => ({
                          ...prev,
                          footer: { ...prev.footer, showPageNumber: e.target.checked }
                        }))}
                      />
                      Show page number
                    </label>
                  </div>
                  <div className="height-input-group">
                    <label>Footer Height:</label>
                    <input
                      type="number"
                      min="20"
                      max="200"
                      value={settings.footer.height}
                      onChange={e => setSettings(prev => ({
                        ...prev,
                        footer: { ...prev.footer, height: Number(e.target.value) }
                      }))}
                      className="height-input"
                    />
                    <span className="unit-label">px</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Margins Section */}
          <div className="settings-section">
            <h3>Page Margins</h3>
            <div className="margin-unit-selector">
              <label>Unit:</label>
              <select
                value={settings.margin.unit}
                onChange={e => convertMarginUnit(e.target.value as 'px' | 'cm' | 'in')}
                className="unit-select"
              >
                <option value="px">Pixels (px)</option>
                <option value="cm">Centimeters (cm)</option>
                <option value="in">Inches (in)</option>
              </select>
            </div>
            <div className="margin-inputs">
              <div className="margin-input-group">
                <label>Top:</label>
                <input
                  type="number"
                  min="0"
                  max="500"
                  value={settings.margin.top}
                  onChange={e => updateMargin('top', Number(e.target.value))}
                  className="margin-input"
                />
                <span className="unit-label">{settings.margin.unit}</span>
              </div>
              <div className="margin-input-group">
                <label>Right:</label>
                <input
                  type="number"
                  min="0"
                  max="500"
                  value={settings.margin.right}
                  onChange={e => updateMargin('right', Number(e.target.value))}
                  className="margin-input"
                />
                <span className="unit-label">{settings.margin.unit}</span>
              </div>
              <div className="margin-input-group">
                <label>Bottom:</label>
                <input
                  type="number"
                  min="0"
                  max="500"
                  value={settings.margin.bottom}
                  onChange={e => updateMargin('bottom', Number(e.target.value))}
                  className="margin-input"
                />
                <span className="unit-label">{settings.margin.unit}</span>
              </div>
              <div className="margin-input-group">
                <label>Left:</label>
                <input
                  type="number"
                  min="0"
                  max="500"
                  value={settings.margin.left}
                  onChange={e => updateMargin('left', Number(e.target.value))}
                  className="margin-input"
                />
                <span className="unit-label">{settings.margin.unit}</span>
              </div>
            </div>
            <div className="margin-presets">
              <span>Presets:</span>
              <button
                onClick={() => setSettings(prev => ({
                  ...prev,
                  margin: { top: 72, right: 72, bottom: 72, left: 72, unit: prev.margin.unit }
                }))}
                className="preset-button"
              >
                Normal
              </button>
              <button
                onClick={() => setSettings(prev => ({
                  ...prev,
                  margin: { top: 36, right: 36, bottom: 36, left: 36, unit: prev.margin.unit }
                }))}
                className="preset-button"
              >
                Narrow
              </button>
              <button
                onClick={() => setSettings(prev => ({
                  ...prev,
                  margin: { top: 96, right: 96, bottom: 96, left: 96, unit: prev.margin.unit }
                }))}
                className="preset-button"
              >
                Wide
              </button>
            </div>
          </div>

          {/* Border Section */}
          <div className="settings-section">
            <h3>Page Border</h3>
            <div className="border-inputs">
              <div className="border-input-group">
                <label>Border Style:</label>
                <select
                  value={settings.border.style}
                  onChange={e => updateBorder('style', e.target.value)}
                  className="border-select"
                >
                  <option value="none">None</option>
                  <option value="solid">Solid</option>
                  <option value="dashed">Dashed</option>
                  <option value="dotted">Dotted</option>
                </select>
              </div>
              {settings.border.style !== 'none' && (
                <>
                  <div className="border-input-group">
                    <label>Border Width:</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={settings.border.width}
                      onChange={e => updateBorder('width', Number(e.target.value))}
                      className="border-input"
                    />
                    <span className="unit-label">px</span>
                  </div>
                  <div className="border-input-group">
                    <label>Border Color:</label>
                    <div className="color-input-wrapper">
                      <input
                        type="color"
                        value={settings.border.color}
                        onChange={e => updateBorder('color', e.target.value)}
                        className="color-picker-input"
                      />
                      <input
                        type="text"
                        value={settings.border.color}
                        onChange={e => updateBorder('color', e.target.value)}
                        className="color-text-input"
                        placeholder="#000000"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="page-settings-footer">
          <button onClick={handleReset} className="reset-button">
            Reset to Default
          </button>
          <div className="action-buttons">
            <button onClick={onClose} className="cancel-button">
              Cancel
            </button>
            <button onClick={handleSave} className="save-button">
              Apply
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PageSettingsModal
