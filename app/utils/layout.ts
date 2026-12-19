import type { Layout } from '~/types/project'

// matches the archived editor's shadow styles
const SHADOWS: Record<string, string> = {
  none: 'none',
  soft: '0 6px 18px rgba(0,0,0,.25)',
  hard: '4px 4px 0 rgba(0,0,0,.85)',
}

export function createLayout(z = 1): Layout {
  return {
    x: 10,
    y: 10,
    w: 25,
    h: 18,
    ux: '%',
    uy: '%',
    uw: '%',
    uh: '%',
    z,
    fontSize: 4,
    fontSizeUnit: 'cqw',
    hidden: false,
    removed: false,
    position: 'absolute',
    autoLayout: false,
    direction: 'row',
    gap: 2,
    padding: 2,
    align: 'center',
    justify: 'flex-start',
  }
}

export function cssForLayout(
  layout: Layout,
  type: string,
  el: {
    fill: string
    stroke: string
    strokeWidth: number
    radius: number
    opacity: number
    shadow?: string
    color: string
    font: string
    align: string
    shape?: string
  },
  editing = false,
  parentAutoLayout = false,
) {
  const position = editing && layout.position === 'fixed' ? 'absolute' : layout.position
  // children of an auto-layout frame flow and use z-index as flex order
  const flow = parentAutoLayout || layout.position === 'static'
  const fontSize = `${layout.fontSize}${layout.fontSizeUnit || 'cqw'}`
  let css = `position:${flow ? 'static' : position};width:${layout.w}${layout.uw};z-index:${layout.z};${parentAutoLayout ? `order:${layout.z};` : ''}`
  if (!flow) css += `left:${layout.x}${layout.ux};top:${layout.y}${layout.uy};`
  if (type === 'text')
    css += `font-size:${fontSize};line-height:1.15;color:${el.color};text-align:${el.align};font-family:${el.font ? `'${el.font}',sans-serif` : 'inherit'};white-space:pre-wrap;`
  if (type === 'richtext')
    css += `font-size:${fontSize};line-height:1.4;color:${el.color};font-family:${el.font ? `'${el.font}',sans-serif` : 'inherit'};`
  if (type === 'shape' || type === 'frame')
    css += `height:${layout.h}${layout.uh};background:${el.fill};border:${el.strokeWidth}px solid ${el.stroke};border-radius:${el.shape === 'ellipse' ? '50%' : el.radius + 'px'};opacity:${el.opacity};box-shadow:${SHADOWS[el.shadow || 'none'] || 'none'};`
  if (type === 'frame' && layout.autoLayout)
    css += `display:flex;flex-direction:${layout.direction};gap:${layout.gap}%;padding:${layout.padding}%;align-items:${layout.align};justify-content:${layout.justify};`
  if (type === 'frame' && el.fill === 'transparent') css += 'background:transparent;'
  return css
}
