import type { CSSProperties } from 'vue'
import type { RichTextBlockStyle, RichTextBlockType, RichTextStyles } from '~/types/project'

export const DEFAULT_RICH_TEXT_STYLES: RichTextStyles = {
  paragraph: {
    fontSize: 1,
    fontSizeUnit: 'em',
    lineHeight: 1.1,
    fontFamily: 'Inter',
  },
  h1: {
    fontSize: 1.8,
    fontSizeUnit: 'em',
    fontWeight: 700,
    lineHeight: 1.1,
    fontFamily: 'Inter',
  },
  h2: {
    fontSize: 1.45,
    fontSizeUnit: 'em',
    fontWeight: 700,
    lineHeight: 1.1,
    fontFamily: 'Inter',
  },
  h3: {
    fontSize: 1.2,
    fontSizeUnit: 'em',
    fontWeight: 700,
    lineHeight: 1.1,
    fontFamily: 'Inter',
  },
  h4: {
    fontSize: 1.05,
    fontSizeUnit: 'em',
    fontWeight: 700,
    lineHeight: 1.1,
    fontFamily: 'Inter',
  },
  blockquote: {
    fontSize: 1,
    fontSizeUnit: 'em',
  },
  list: {
    fontSize: 1,
    fontSizeUnit: 'em',
  },
}

const BLOCKS: RichTextBlockType[] = ['paragraph', 'h1', 'h2', 'h3', 'h4', 'blockquote', 'list']

/** Return a fresh copy so editing one element can't mutate the defaults. */
export function createDefaultRichTextStyles(): RichTextStyles {
  return Object.fromEntries(
    BLOCKS.map((block) => [block, { ...DEFAULT_RICH_TEXT_STYLES[block] }]),
  ) as RichTextStyles
}

/** Merge saved styles over defaults, including partially configured blocks. */
export function withDefaultRichTextStyles(styles?: RichTextStyles): RichTextStyles {
  const defaults = createDefaultRichTextStyles()

  for (const block of BLOCKS) {
    defaults[block] = {
      ...defaults[block],
      ...styles?.[block],
    }
  }

  return defaults
}

function cssValue(
  property: keyof RichTextBlockStyle,
  value: string | number,
  style: RichTextBlockStyle,
): string {
  if (property === 'fontFamily') {
    return `"${String(value).replace(/["\\]/g, '')}"`
  }

  if (property === 'fontSize') {
    return `${value}${style.fontSizeUnit || 'px'}`
  }

  if (typeof value === 'number') {
    if (property === 'marginTop' || property === 'marginBottom') {
      return `${value}px`
    }

    return String(value)
  }

  return value
}

/** CSS custom properties applied to the .rt wrapper in the editor. */
export function richTextStyleVars(styles?: RichTextStyles): CSSProperties {
  const resolved = withDefaultRichTextStyles(styles)
  const result: Record<string, string> = {}

  for (const block of BLOCKS) {
    const blockStyle = resolved[block]
    if (!blockStyle) continue

    for (const [key, value] of Object.entries(blockStyle)) {
      // fontSizeUnit controls the font-size value; it isn't a CSS property.
      if (key === 'fontSizeUnit') continue
      if (value === undefined || value === null || value === '') continue

      const property = key as keyof RichTextBlockStyle
      const cssKey = property.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`)

      result[`--rt-${block}-${cssKey}`] = cssValue(property, value, blockStyle)
    }
  }

  return result as CSSProperties
}

/** Same variables emitted as CSS for standalone exports. */
export function richTextStyleVarsCss(elementId: string, styles?: RichTextStyles): string {
  const vars = richTextStyleVars(styles)
  const declarations = Object.entries(vars)
    .map(([key, value]) => `${key}:${value}`)
    .join(';')

  return declarations ? `.${elementId} .rt{${declarations}}` : ''
}
