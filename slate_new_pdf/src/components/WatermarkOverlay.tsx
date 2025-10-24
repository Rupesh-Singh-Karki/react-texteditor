import type { WatermarkConfig } from './WatermarkModal'
import './WatermarkOverlay.css'


interface WatermarkOverlayProps {
  config: WatermarkConfig
}

const WatermarkOverlay = ({ config }: WatermarkOverlayProps) => {
  if (!config.enabled) return null

  const renderTextWatermark = () => {
    if (config.position === 'diagonal') {
      // Create repeating diagonal pattern
      const items = []
      for (let i = 0; i < 20; i++) {
        items.push(
          <div
            key={i}
            className="flex-none m-12 text-2xl opacity-10 text-gray-400"
            style={{
              fontSize: `${config.fontSize}px`,
              color: config.color,
              opacity: config.opacity,
              transform: `rotate(${config.rotation}deg)`,
            }}
          >
            {config.text || 'WATERMARK'}
          </div>
        )
      }
      return (
        <div className="absolute whitespace-nowrap font-bold select-none pointer-events-none flex flex-wrap w-[200%] h-[200%] -top-1/2 -left-1/2 rotate-[-45deg]">
          {items}
        </div>
      )
    }

    const positionClasses = {
      'center': 'top-1/2 left-1/2',
      'top-left': 'top-5 left-5',
      'top-right': 'top-5 right-5',
      'bottom-left': 'bottom-5 left-5',
      'bottom-right': 'bottom-5 right-5',
    }

    return (
      <div
        className={`absolute whitespace-nowrap font-bold select-none pointer-events-none ${positionClasses[config.position as keyof typeof positionClasses] || positionClasses.center}`}
        style={{
          fontSize: `${config.fontSize}px`,
          color: config.color,
          opacity: config.opacity,
          transform: config.position === 'center' 
            ? `translate(-50%, -50%) rotate(${config.rotation}deg)`
            : `rotate(${config.rotation}deg)`,
        }}
      >
        {config.text || 'WATERMARK'}
      </div>
    )
  }

  const renderImageWatermark = () => {
    if (!config.imageUrl) return null

    if (config.position === 'diagonal') {
      const items = []
      for (let i = 0; i < 12; i++) {
        items.push(
          <img
            key={i}
            src={config.imageUrl}
            alt="Watermark"
            className="flex-none m-12"
            style={{
              opacity: config.opacity,
              transform: `rotate(${config.rotation}deg)`,
              maxWidth: '150px',
              maxHeight: '150px',
            }}
          />
        )
      }
      return (
        <div className="absolute whitespace-nowrap font-bold select-none pointer-events-none flex flex-wrap w-[200%] h-[200%] -top-1/2 -left-1/2 rotate-[-45deg]">
          {items}
        </div>
      )
    }

    const positionClasses = {
      'center': 'top-1/2 left-1/2',
      'top-left': 'top-5 left-5',
      'top-right': 'top-5 right-5',
      'bottom-left': 'bottom-5 left-5',
      'bottom-right': 'bottom-5 right-5',
    }

    return (
      <div 
        className={`absolute whitespace-nowrap font-bold select-none pointer-events-none ${positionClasses[config.position as keyof typeof positionClasses] || positionClasses.center}`}
        style={{
          transform: config.position === 'center'
            ? `translate(-50%, -50%) rotate(${config.rotation}deg)`
            : `rotate(${config.rotation}deg)`,
        }}
      >
        <img
          src={config.imageUrl}
          alt="Watermark"
          style={{
            opacity: config.opacity,
            maxWidth: '300px',
            maxHeight: '300px',
          }}
        />
      </div>
    )
  }

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {config.type === 'text' ? renderTextWatermark() : renderImageWatermark()}
    </div>
  )
}

export default WatermarkOverlay
