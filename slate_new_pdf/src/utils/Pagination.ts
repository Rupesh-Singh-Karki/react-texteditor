export interface PageContent {
  pageNumber: number
  startNodeIndex: number
  endNodeIndex: number
  height: number
}

export interface PaginationConfig {
  pageHeight: number // Total page height
  marginTop: number
  marginBottom: number
  marginLeft: number
  marginRight: number
  headerHeight: number
  footerHeight: number
}

/**
 * Calculate available content height per page
 */
export function getAvailableContentHeight(config: PaginationConfig): number {
  return Math.max(0, 
    config.pageHeight - 
    config.marginTop - 
    config.marginBottom - 
    config.headerHeight - 
    config.footerHeight
  )
}

/**
 * Calculate number of pages needed based on content height
 */
export function calculatePageCount(
  contentHeight: number,
  config: PaginationConfig
): number {
  const availableHeight = getAvailableContentHeight(config)
  
  if (availableHeight <= 0) {
    return 1
  }
  
  if (contentHeight <= 0) {
    return 1
  }
  
  return Math.max(1, Math.ceil(contentHeight / availableHeight))
}

/**
 * Get the page number for a given vertical position
 */
export function getPageNumberAtPosition(
  yPosition: number,
  config: PaginationConfig,
  pageGap: number = 0
): number {
  const availableHeight = getAvailableContentHeight(config)
  const pageWithGap = config.pageHeight + pageGap
  
  // Account for the page gap in calculations
  const pageIndex = Math.floor(yPosition / pageWithGap)
  
  // Determine if we're in the content area or gap area
  const positionInPage = yPosition % pageWithGap
  const contentStartInPage = config.marginTop + config.headerHeight
  const contentEndInPage = contentStartInPage + availableHeight
  
  // If in gap or margin, return the previous page
  if (positionInPage < contentStartInPage || positionInPage > contentEndInPage) {
    return Math.max(1, pageIndex)
  }
  
  return pageIndex + 1
}

/**
 * Check if a vertical position is within a valid content area (not in margins or gaps)
 */
export function isPositionInValidArea(
  yPosition: number,
  config: PaginationConfig,
  pageGap: number = 0
): boolean {
  const pageWithGap = config.pageHeight + pageGap
  const positionInPage = yPosition % pageWithGap
  
  const contentStartInPage = config.marginTop + config.headerHeight
  const contentEndInPage = contentStartInPage + getAvailableContentHeight(config)
  
  return positionInPage >= contentStartInPage && positionInPage <= contentEndInPage
}

/**
 * Get the Y offset for the start of a specific page's content area
 */
export function getPageContentStartY(
  pageNumber: number,
  config: PaginationConfig,
  pageGap: number = 0
): number {
  const pageWithGap = config.pageHeight + pageGap
  const pageStartY = (pageNumber - 1) * pageWithGap
  return pageStartY + config.marginTop + config.headerHeight
}

/**
 * Get the Y offset for the end of a specific page's content area
 */
export function getPageContentEndY(
  pageNumber: number,
  config: PaginationConfig,
  pageGap: number = 0
): number {
  const contentStartY = getPageContentStartY(pageNumber, config, pageGap)
  const availableHeight = getAvailableContentHeight(config)
  return contentStartY + availableHeight
}
