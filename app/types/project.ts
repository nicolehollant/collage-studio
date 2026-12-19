export type Unit = '%' | 'px'
export type FontSizeUnit = 'cqw' | 'px'
export type RichTextFontSizeUnit = 'px' | 'em' | 'cqw'
export type ElementType = 'image' | 'text' | 'shape' | 'frame' | 'richtext'
export type ShadowStyle = 'none' | 'soft' | 'hard'

export interface HoverEffect {
  s?: number
  r?: number
  o?: number
  e?: 'ease' | 'spring'
}

export interface Breakpoint {
  id: string
  name: string
  min: number
  width: number
  height: number
}

export interface Layout {
  x: number
  y: number
  w: number
  h: number
  ux: Unit
  uy: Unit
  uw: Unit
  uh: Unit
  z: number
  fontSize: number
  fontSizeUnit: FontSizeUnit
  hidden: boolean
  /** When true, the element is removed from this breakpoint's layer stack (independent per breakpoint). */
  removed: boolean
  position: 'absolute' | 'relative' | 'static' | 'fixed'
  autoLayout: boolean
  direction: 'row' | 'column'
  gap: number
  padding: number
  align: 'flex-start' | 'center' | 'flex-end' | 'stretch'
  justify: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around'
}

export type RichTextBlockType = 'paragraph' | 'h1' | 'h2' | 'h3' | 'h4' | 'blockquote' | 'list'

export interface RichTextBlockStyle {
  fontFamily?: string
  fontSize?: number
  fontSizeUnit?: RichTextFontSizeUnit
  fontWeight?: number
  color?: string
  textAlign?: 'left' | 'center' | 'right' | 'justify'
  lineHeight?: number
  marginTop?: number
  marginBottom?: number
}

export type RichTextStyles = Partial<Record<RichTextBlockType, RichTextBlockStyle>>

export interface EditorElement {
  id: string
  type: ElementType
  name: string
  parentId: string | null
  src?: string
  assetId?: string
  alt?: string
  text?: string
  /** Rich text HTML content (used when type === 'richtext'). */
  content?: string
  fill: string
  stroke: string
  strokeWidth: number
  radius: number
  opacity: number
  shadow: ShadowStyle
  hover: HoverEffect
  shape?: 'rect' | 'ellipse'
  color: string
  font: string
  align: 'left' | 'center' | 'right'
  href: string
  pageLink: string
  animation: string
  customCss: string
  clip: boolean
  layouts: Record<string, Layout>
  /** Global formatting defaults for matching Rich Text blocks.
   *  Future: support per-node overrides in the Rich Text document.
   */
  richTextStyles?: RichTextStyles
}

export interface Asset {
  id: string
  name: string
  src: string
  width: number
  height: number
}

export interface EditorPage {
  id: string
  name: string
  background: string
  pageType: 'fit' | 'scroll'
  height: number
  elements: EditorElement[]
}

export interface Project {
  version: number
  title: string
  breakpoints: Breakpoint[]
  pages: EditorPage[]
  assets: Asset[]
  activePageId: string
  activeBreakpointId: string
}
