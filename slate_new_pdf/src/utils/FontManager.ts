// Font Manager - handles loading and managing custom fonts

interface CustomFont {
  name: string
  family: string
  dataUrl: string
  format: string
}

class FontManager {
  private loadedFonts: Map<string, CustomFont> = new Map()
  private fontStyleElement: HTMLStyleElement | null = null

  constructor() {
    this.initStyleElement()
  }

  private initStyleElement() {
    // Create a style element for custom fonts
    this.fontStyleElement = document.createElement('style')
    this.fontStyleElement.id = 'custom-fonts-style'
    document.head.appendChild(this.fontStyleElement)
  }

  async loadCustomFont(file: File): Promise<string> {
    try {
      // Validate file type
      const validExtensions = ['.ttf', '.otf', '.woff', '.woff2']
      const extension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase()
      
      if (!validExtensions.includes(extension)) {
        throw new Error('Invalid font file. Please upload .ttf, .otf, .woff, or .woff2 files.')
      }

      // Read file as data URL
      const dataUrl = await this.readFileAsDataURL(file)
      
      // Determine font format
      const format = this.getFontFormat(extension)
      
      // Generate font family name from file name
      const fontName = file.name.replace(/\.[^/.]+$/, '') // Remove extension
      const fontFamily = `CustomFont_${fontName.replace(/[^a-zA-Z0-9]/g, '_')}`

      // Create font object
      const customFont: CustomFont = {
        name: fontName,
        family: fontFamily,
        dataUrl,
        format,
      }

      // Load the font
      this.loadedFonts.set(fontFamily, customFont)
      this.updateStylesheet()

      return fontFamily
    } catch (error) {
      console.error('Error loading custom font:', error)
      throw error
    }
  }

  private readFileAsDataURL(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => resolve(e.target?.result as string)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
  }

  private getFontFormat(extension: string): string {
    const formatMap: { [key: string]: string } = {
      '.ttf': 'truetype',
      '.otf': 'opentype',
      '.woff': 'woff',
      '.woff2': 'woff2',
    }
    return formatMap[extension] || 'truetype'
  }

  private updateStylesheet() {
    if (!this.fontStyleElement) return

    let css = ''
    this.loadedFonts.forEach((font) => {
      css += `
        @font-face {
          font-family: '${font.family}';
          src: url('${font.dataUrl}') format('${font.format}');
          font-weight: normal;
          font-style: normal;
        }
      `
    })

    this.fontStyleElement.textContent = css
  }

  getLoadedFonts(): Array<{ name: string; family: string }> {
    return Array.from(this.loadedFonts.values()).map((font) => ({
      name: font.name,
      family: font.family,
    }))
  }

  getFontFamily(family: string): CustomFont | undefined {
    return this.loadedFonts.get(family)
  }

  removeFont(family: string) {
    this.loadedFonts.delete(family)
    this.updateStylesheet()
  }

  clearAllFonts() {
    this.loadedFonts.clear()
    this.updateStylesheet()
  }
}

// Create singleton instance
export const fontManager = new FontManager()

// Predefined font families
export const PREDEFINED_FONTS = [
  { name: 'Default', family: 'inherit' },
  { name: 'Arial', family: 'Arial, sans-serif' },
  { name: 'Helvetica', family: 'Helvetica, Arial, sans-serif' },
  { name: 'Times New Roman', family: '"Times New Roman", Times, serif' },
  { name: 'Georgia', family: 'Georgia, serif' },
  { name: 'Courier New', family: '"Courier New", Courier, monospace' },
  { name: 'Monaco', family: 'Monaco, "Lucida Console", monospace' },
  { name: 'Comic Sans', family: '"Comic Sans MS", cursive' },
  { name: 'Impact', family: 'Impact, fantasy' },
  { name: 'Verdana', family: 'Verdana, Geneva, sans-serif' },
  { name: 'Trebuchet MS', family: '"Trebuchet MS", sans-serif' },
  { name: 'Palatino', family: '"Palatino Linotype", "Book Antiqua", Palatino, serif' },
  { name: 'Garamond', family: 'Garamond, serif' },
  { name: 'Brush Script', family: '"Brush Script MT", cursive' },
]

// Google Fonts (popular ones)
export const GOOGLE_FONTS = [
  { name: 'Roboto', family: 'Roboto, sans-serif', url: 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;700&display=swap' },
  { name: 'Open Sans', family: '"Open Sans", sans-serif', url: 'https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;700&display=swap' },
  { name: 'Lato', family: 'Lato, sans-serif', url: 'https://fonts.googleapis.com/css2?family=Lato:wght@400;700&display=swap' },
  { name: 'Montserrat', family: 'Montserrat, sans-serif', url: 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;700&display=swap' },
  { name: 'Playfair Display', family: '"Playfair Display", serif', url: 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&display=swap' },
  { name: 'Merriweather', family: 'Merriweather, serif', url: 'https://fonts.googleapis.com/css2?family=Merriweather:wght@400;700&display=swap' },
  { name: 'PT Sans', family: '"PT Sans", sans-serif', url: 'https://fonts.googleapis.com/css2?family=PT+Sans:wght@400;700&display=swap' },
  { name: 'Nunito', family: 'Nunito, sans-serif', url: 'https://fonts.googleapis.com/css2?family=Nunito:wght@400;700&display=swap' },
]

// Load Google Fonts
export const loadGoogleFont = (fontUrl: string) => {
  const linkId = `google-font-${fontUrl.split('family=')[1]?.split('&')[0]}`
  
  // Check if already loaded
  if (document.getElementById(linkId)) return

  const link = document.createElement('link')
  link.id = linkId
  link.rel = 'stylesheet'
  link.href = fontUrl
  document.head.appendChild(link)
}
