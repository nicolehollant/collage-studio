import type { Breakpoint, EditorElement, Layout } from '~/types/project'
import { createId } from '~/utils/ids'
import { createLayout } from '~/utils/layout'
import type { useEditorStore } from '~/stores/editor'

type EditorStore = ReturnType<typeof useEditorStore>

export const LAYER_CLIPBOARD_FORMAT = 'collage-studio/layers'

/**
 * What goes on the clipboard (as JSON in text/plain, so it also survives other tabs,
 * other projects and being pasted into a chat or a file). `format` must stay the first key:
 * `parseLayerPayload` uses it as a cheap prefix check before parsing.
 */
export interface LayerClipboardPayload {
  format: typeof LAYER_CLIPBOARD_FORMAT
  version: 1
  /** Breakpoints of the source project, so layouts can be mapped onto the target's. */
  breakpoints: Pick<Breakpoint, 'id' | 'name' | 'min'>[]
  /** The layers that were actually selected (their descendants are included in `elements`). */
  sourceIds: string[]
  /** Selected layers + descendants, in z-order (page array order). */
  elements: EditorElement[]
  /** Metadata for referenced assets; the image data itself stays on each element's `src`. */
  assets: { id: string; name: string; width: number; height: number }[]
}

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T
const round = (n: number) => +n.toFixed(2)

export function buildLayerPayload(store: EditorStore): LayerClipboardPayload | null {
  const page = store.activePage
  const sourceIds = store.selectedIds.filter((id) => page.elements.some((e) => e.id === id))
  if (!sourceIds.length) return null

  // a copied frame brings all of its descendants along
  const ids = new Set(sourceIds)
  let grew = true
  while (grew) {
    grew = false
    for (const e of page.elements) {
      if (e.parentId && ids.has(e.parentId) && !ids.has(e.id)) {
        ids.add(e.id)
        grew = true
      }
    }
  }

  const elements = page.elements
    .filter((e) => ids.has(e.id))
    .map((original) => {
      const copy = clone(original)
      // A layer copied out of a frame that isn't part of the copy is stored in page coordinates,
      // so it lands in the right place wherever it's pasted (same conversion as reparent()).
      if (original.parentId && !ids.has(original.parentId)) {
        for (const bp of store.project.breakpoints) {
          const l = copy.layouts[bp.id]
          if (!l) continue
          const abs = store.absRect(original, bp.id)
          Object.assign(l, {
            x: round(abs.x),
            y: round(abs.y),
            w: round(abs.w),
            h: round(abs.h),
            ux: '%',
            uy: '%',
            uw: '%',
            uh: '%',
            position: 'absolute',
          })
        }
        copy.parentId = null
      }
      return copy
    })

  const assets = [...new Set(elements.map((e) => e.assetId).filter((id): id is string => !!id))]
    .map((id) => store.project.assets.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => !!a)
    .map(({ id, name, width, height }) => ({ id, name, width, height }))

  return {
    format: LAYER_CLIPBOARD_FORMAT,
    version: 1,
    breakpoints: store.project.breakpoints.map(({ id, name, min }) => ({ id, name, min })),
    sourceIds,
    elements,
    assets,
  }
}

export function parseLayerPayload(text: string): LayerClipboardPayload | null {
  // cheap check first so ordinary pasted text never gets JSON-parsed
  if (!text.trimStart().startsWith(`{"format":"${LAYER_CLIPBOARD_FORMAT}"`)) return null
  try {
    const value = JSON.parse(text) as LayerClipboardPayload
    return value.format === LAYER_CLIPBOARD_FORMAT &&
      Array.isArray(value.elements) &&
      value.elements.length
      ? value
      : null
  } catch {
    return null
  }
}

// same id → same name → closest minimum width
function matchBreakpoint(target: Breakpoint, source: LayerClipboardPayload['breakpoints']) {
  return (
    source.find((b) => b.id === target.id) ??
    source.find((b) => b.name.toLowerCase() === target.name.toLowerCase()) ??
    [...source].sort((a, b) => Math.abs(a.min - target.min) - Math.abs(b.min - target.min))[0]
  )
}

/**
 * Adds the copied layers to the active page and selects them.
 * `offsetSteps` nudges the pasted layers diagonally so a copy doesn't sit exactly on its original.
 * Returns the ids of the new top-level layers.
 */
export function insertLayerPayload(
  store: EditorStore,
  payload: LayerClipboardPayload,
  offsetSteps = 0,
): string[] {
  const project = store.project
  const page = store.activePage
  const activeBpId = project.activeBreakpointId
  const idMap = new Map(payload.elements.map((e) => [e.id, createId()]))

  // like Figma: a selected frame receives the paste, otherwise it lands next to the selection.
  // (A frame that was itself just copied counts as "next to", not "into".)
  const sel = store.selected
  const targetParentId = sel
    ? sel.type === 'frame' && !payload.sourceIds.includes(sel.id)
      ? sel.id
      : sel.parentId
    : null

  const created = payload.elements.map((src) => {
    const el = clone(src)
    el.id = idMap.get(src.id)!
    el.parentId = src.parentId ? (idMap.get(src.parentId) ?? null) : null
    el.hover ??= {}
    el.shadow ??= 'none'

    const layouts: Record<string, Layout> = {}

    // Only paste into the currently active breakpoint.
    // Use the closest matching source breakpoint for the initial layout.
    const activeBp = project.breakpoints.find((bp) => bp.id === activeBpId)
    const from = activeBp ? matchBreakpoint(activeBp, payload.breakpoints) : undefined

    const l = clone(
      (from && src.layouts[from.id]) || Object.values(src.layouts)[0] || createLayout(),
    )

    if (!el.parentId && offsetSteps) {
      l.x = round(l.x + (l.ux === '%' ? 2 : 20) * offsetSteps)
      l.y = round(l.y + (l.uy === '%' ? 2 : 20) * offsetSteps)
    }

    // Ensure the pasted layer is visible at the active breakpoint.
    l.removed = false
    l.hidden = false

    layouts[activeBpId] = l
    el.layouts = layouts
    return el
  })

  // images pasted from another project bring their asset along
  for (const el of created) {
    if (!el.assetId || project.assets.some((a) => a.id === el.assetId)) continue
    const meta = payload.assets.find((a) => a.id === el.assetId)
    project.assets.push({
      id: el.assetId,
      name: meta?.name ?? el.name,
      src: el.src ?? '',
      width: meta?.width ?? 300,
      height: meta?.height ?? 300,
    })
  }

  page.elements.push(...created)

  const rootIds = created.filter((e) => !e.parentId).map((e) => e.id)
  if (targetParentId) rootIds.forEach((id) => store.reparent(id, targetParentId))
  store.selectMany(rootIds)
  return rootIds
}
