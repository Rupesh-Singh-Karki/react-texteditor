import type { ReactNode } from 'react'
import type { PageSettings } from '../types/slate'


interface PageContainerProps {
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

const PageContainer = ({ children, pageSettings }: PageContainerProps) => {
  const pageSize = PAGE_SIZES[pageSettings.pageSize] || PAGE_SIZES['A4']
  const width = pageSettings.pageSize === 'Custom' && pageSettings.customWidth
    ? pageSettings.customWidth
    : pageSize.width
  const height = pageSettings.pageSize === 'Custom' && pageSettings.customHeight
    ? pageSettings.customHeight
    : pageSize.height

  const marginStyle = {
    paddingTop: `${pageSettings.margin.top}${pageSettings.margin.unit}`,
    paddingRight: `${pageSettings.margin.right}${pageSettings.margin.unit}`,
    paddingBottom: `${pageSettings.margin.bottom}${pageSettings.margin.unit}`,
    paddingLeft: `${pageSettings.margin.left}${pageSettings.margin.unit}`,
  }

  const borderStyle = {
    borderWidth: `${pageSettings.border.width}px`,
    borderStyle: pageSettings.border.style,
    borderColor: pageSettings.border.color,
  }

  const backgroundStyle = pageSettings.backgroundImage
    ? {
        backgroundImage: `url(${pageSettings.backgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }
    : {
        backgroundColor: pageSettings.backgroundColor,
      }

  return (
    <div className="page-container-wrapper">
      <div
        className="page-container"
        style={{
          width: `${width}px`,
          minHeight: `${height}px`,
          ...backgroundStyle,
          ...borderStyle,
          ...marginStyle,
        }}
      >
        {/* Header */}
        {pageSettings.header.enabled && (
          <div
            className="page-header"
            style={{
              height: `${pageSettings.header.height}px`,
              marginBottom: '20px',
            }}
          >
            <div className="header-content">
              {pageSettings.header.content || 'Header'}
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="page-content">{children}</div>

        {/* Footer */}
        {pageSettings.footer.enabled && (
          <div
            className="page-footer"
            style={{
              height: `${pageSettings.footer.height}px`,
              marginTop: '20px',
            }}
          >
            <div className="footer-content">
              {pageSettings.footer.content || 'Footer'}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default PageContainer
export { PAGE_SIZES }
