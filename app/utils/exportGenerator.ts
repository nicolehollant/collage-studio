import type { EditorElement, EditorPage, Project } from '~/types/project'
import { cssForLayout } from './layout'
import { assetFileName, pageFileName } from './pageFiles'
import richTextCss from '~/assets/css/richtext.css?inline'
import { richTextStyleVarsCss } from './richTextStyles'

const esc = (v: string) =>
  v.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  )
// matches the archived editor's motion styles
const SPRING =
  'linear(0,.009,.035 2.1%,.141,.281 6.7%,.723 12.9%,.938 16.7%,1.017,1.077,1.121,1.149 24.3%,1.159,1.163,1.161,1.154 29.9%,1.129 32.8%,1.051 39.6%,1.017 43.1%,.991,.977 51%,.974 53.8%,.975 57.1%,.997 69.8%,1.003 76.9%,1.004 83.8%,1)'
const ANIM = `.a-spring{transition:transform .7s ${SPRING}}.a-spring:hover{transform:scale(1.2)}
.a-lift{transition:transform .25s ease}.a-lift:hover{transform:translateY(-6%)}
.a-float{animation:fl 3s ease-in-out infinite}@keyframes fl{50%{transform:translateY(-5%)}}
.a-wiggle:hover{animation:wg .4s}@keyframes wg{25%{transform:rotate(-6deg)}75%{transform:rotate(6deg)}}
.a-fade{animation:fi 1.2s both}@keyframes fi{from{opacity:0}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`

function hoverCss(el: EditorElement): string {
  const h = el.hover || {}
  const t: string[] = []
  if (h.s) t.push(`scale(${h.s})`)
  if (h.r) t.push(`rotate(${h.r}deg)`)
  if (!t.length && !h.o) return ''
  return `.${el.id}{transition:transform .6s ${h.e === 'spring' ? SPRING : 'ease'},opacity .3s}.${el.id}:hover{${t.length ? `transform:${t.join(' ')};` : ''}${h.o ? `opacity:${h.o};` : ''}}`
}

function pageHeight(page: EditorPage, bp: { height: number }) {
  return page.pageType === 'scroll' ? Math.max(1, page.height || bp.height) : bp.height
}

export function generatePageHtml(
  project: Project,
  page: EditorPage,
  useFiles = true,
  preview = false,
) {
  const bps = [...project.breakpoints].sort((a, b) => a.min - b.min)
  const roots = page.elements.filter((e) => !e.parentId)
  const parentOf = (el: EditorElement) =>
    el.parentId ? page.elements.find((p) => p.id === el.parentId) || null : null

  // All element styles live inside per-breakpoint media rules and elements
  // carry no inline styles — an inline style would beat every media query,
  // so layouts edited at larger breakpoints would never apply.
  const fit = page.pageType !== 'scroll'
  const bodyCss = fit
    ? `body{margin:0;min-height:100vh;overflow-x:hidden;overflow-y:auto;background:${page.background}}`
    : 'body{margin:0;min-height:100vh;overflow-x:hidden;overflow-y:auto}'
  let css = `*{box-sizing:border-box}${bodyCss}main{position:relative;overflow:${fit ? 'hidden' : 'visible'};container-type:inline-size;width:100%;margin:0 auto;background:${page.background}}main img{display:block;width:100%}a{display:block;text-decoration:none}\n${ANIM}\n${richTextCss}\n`
  bps.forEach((bp) => {
    const h = pageHeight(page, bp)
    // width drives the layout; height is derived from the design aspect ratio so
    // elements (positioned/sized in %) keep their proportions on tall viewports
    const size = fit ? `aspect-ratio:${bp.width}/${h}` : `min-height:${h}px`
    css += `@media(min-width:${bp.min}px){main{${size}}\n`
    css += page.elements
      .map((el) => {
        const l = el.layouts[bp.id]

        // Elements without a layout aren't present at this breakpoint.
        if (!l) return `.${el.id}{display:none;}`
        // children of an auto-layout frame flow (static) and use z as order,
        // like the archive's cssFor()
        const parent = parentOf(el)
        const parentAuto =
          !!parent && parent.type === 'frame' && !!parent.layouts[bp.id]?.autoLayout
        return `.${el.id}{${cssForLayout(l, el.type, el, false, parentAuto)}${l.hidden || l.removed ? 'display:none;' : 'display:unset;'}${el.customCss || ''}${el.type === 'frame' && el.clip ? 'overflow:hidden;' : ''}}`
      })
      .join('\n')
    css += '}\n'
  })
  page.elements.forEach((el) => {
    if (el.type === 'richtext') {
      css += richTextStyleVarsCss(el.id, el.richTextStyles)
    }
  })
  page.elements.forEach((el) => (css += hoverCss(el)))

  const render = (el: EditorElement): string => {
    const children = page.elements
      .filter((child) => child.parentId === el.id)
      .map(render)
      .join('')
    const content =
      el.type === 'image'
        ? `<img src="${useFiles ? `./assets/${esc(assetFileName(el))}` : el.src}" alt="${esc(el.alt || '')}">`
        : el.type === 'frame'
          ? children
          : el.type === 'shape'
            ? ''
            : el.type === 'richtext'
              ? `<div class="rt">${el.content || ''}</div>`
              : esc(el.text || '').replace(/\n/g, '<br>')
    const target = el.pageLink ? project.pages.find((p) => p.id === el.pageLink) || null : null
    const href = target ? (preview ? '#' : `./${pageFileName(project, target)}`) : el.href
    const tag = href ? 'a' : 'div'
    const link = href
      ? ` href="${esc(href)}"${target && preview ? ` data-p="${target.id}"` : ''}`
      : ''
    const cls = `${el.id}${el.animation ? ` a-${esc(el.animation)}` : ''}`
    return `<${tag} class="${cls}"${link}>${content}</${tag}>`
  }

  // preview pages navigate via postMessage so the preview stays in-app
  const nav = preview
    ? '<script>document.addEventListener("click",e=>{const a=e.target.closest("[data-p]");if(a){e.preventDefault();parent.postMessage({p:a.dataset.p},"*")}})</script>'
    : ''
  return `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(page.name)}</title><link href="https://fonts.googleapis.com/css2?family=Bubblegum+Sans&family=Caveat&family=Geist+Pixel:ELSH@1..80&family=Inter&family=Pacifico&family=Playfair+Display&family=Press+Start+2P&family=VT323&display=swap" rel="stylesheet">\n<style>\n${css}</style></head>\n<body>\n<main>\n  ${roots.map(render).join('\n')}\n</main>${nav}</body></html>`
}
