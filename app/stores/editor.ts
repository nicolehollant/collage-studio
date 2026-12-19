import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Asset, Breakpoint, EditorElement, EditorPage, Project } from '~/types/project'
import { createId } from '~/utils/ids'
import { createLayout } from '~/utils/layout'
import { createDefaultRichTextStyles, withDefaultRichTextStyles } from '~/utils/richTextStyles'

function initiateProject(): Project {
  const mobile: Breakpoint = {
    id: 'bp_mobile',
    name: 'Mobile',
    min: 0,
    width: 390,
    height: 832,
  }

  const desktop: Breakpoint = {
    id: 'bp_desktop',
    name: 'Desktop',
    min: 640,
    width: 1297,
    height: 736,
  }

  const page: EditorPage = {
    id: 'page_home',
    name: 'Home',
    background: '#45162a',
    pageType: 'fit',
    height: 736,
    elements: [],
  }

  return {
    version: 1,
    title: 'Untitled',
    breakpoints: [mobile, desktop],
    pages: [page],
    assets: [],
    activePageId: page.id,
    activeBreakpointId: mobile.id,
  }
}

export const useEditorStore = defineStore('editor', () => {
  const project = ref<Project>(initiateProject())

  // multi-select: the last id is the primary selection
  const selectedIds = ref<string[]>([])

  // writable so legacy `store.selectedId = x` assignment sites keep working
  const selectedId = computed<string | null>({
    get: (): string | null =>
      selectedIds.value.length ? (selectedIds.value[selectedIds.value.length - 1] ?? null) : null,
    set: (v: string | null | undefined) => {
      selectedIds.value = v ? [v] : []
    },
  })

  const activePage = computed(() => {
    const page =
      project.value.pages.find((p) => p.id === project.value.activePageId) || project.value.pages[0]
    if (!page) throw new Error('Project has no pages')
    return page
  })

  const activeBreakpoint = computed(() => {
    const bp =
      project.value.breakpoints.find((b) => b.id === project.value.activeBreakpointId) ||
      project.value.breakpoints[0]
    if (!bp) throw new Error('Project has no breakpoints')
    return bp
  })

  const elements = computed(() => activePage.value?.elements || [])
  const selected = computed(() => elements.value.find((e) => e.id === selectedId.value) || null)

  // ---- selection helpers (figma-style interactions) ----
  function selectSingle(id: string | null) {
    selectedIds.value = id ? [id] : []
  }

  function selectMany(ids: string[]) {
    selectedIds.value = [...new Set(ids)]
  }

  function toggleInSelection(id: string) {
    const i = selectedIds.value.indexOf(id)
    if (i >= 0) selectedIds.value.splice(i, 1)
    else selectedIds.value.push(id)
  }

  function clearSelection() {
    selectedIds.value = []
  }

  function isRemoved(el: EditorElement, bpId = project.value.activeBreakpointId) {
    return !!el.layouts[bpId]?.removed
  }

  function pageHeight(page = activePage.value, bp = activeBreakpoint.value) {
    if (!page || !bp) return 0
    return page.pageType === 'scroll' ? Math.max(1, page.height || bp.height) : bp.height
  }

  // present in this breakpoint's layer stack (not removed for this breakpoint)
  function isPresent(el: EditorElement, bpId = project.value.activeBreakpointId) {
    const l = el.layouts[bpId]
    return !!l && !l.removed
  }

  function isVisible(el: EditorElement) {
    const l = el.layouts[project.value.activeBreakpointId]
    return !!l && !l.hidden && !l.removed
  }

  function selectAll() {
    selectMany(elements.value.filter((e) => !e.parentId && isVisible(e)).map((e) => e.id))
  }

  // topmost ancestor of an element (plain click selects this)
  function topLevelAncestor(id: string): EditorElement | null {
    let el = elements.value.find((e) => e.id === id)
    if (!el) return null
    const seen = new Set<string>([el.id])
    while (el.parentId && !seen.has(el.parentId)) {
      const parent = elements.value.find((e) => e.id === el!.parentId)
      if (!parent) break
      seen.add(parent.id)
      el = parent
    }
    return el
  }

  // Enter: drill into the selected element's children
  function selectChild() {
    const cur = selected.value
    if (!cur) return
    const kids = elements.value.filter((e) => e.parentId === cur.id && isVisible(e))
    const last = kids[kids.length - 1]
    if (last) selectSingle(last.id) // topmost child
  }

  // Shift+Enter: climb one level out
  function selectParent() {
    const cur = selected.value
    if (cur?.parentId) selectSingle(cur.parentId)
  }

  // Tab / Shift+Tab: walk the sibling stack (array order = z order)
  function selectSibling(dir: number) {
    const cur = selected.value
    if (!cur) return
    const siblings = elements.value.filter(
      (e) => (e.parentId || null) === (cur.parentId || null) && isVisible(e),
    )
    const i = siblings.findIndex((s) => s.id === cur.id)
    if (i < 0) return
    const next = siblings[i + dir]
    if (next) selectSingle(next.id)
  }

  const layout = (el: EditorElement) => el.layouts[project.value.activeBreakpointId]!

  // element rect in % of the page, resolved through its parent chain
  function absRect(
    el: EditorElement,
    bpId = project.value.activeBreakpointId,
    page = activePage.value,
  ): { x: number; y: number; w: number; h: number } {
    const bp = project.value.breakpoints.find((b) => b.id === bpId)!
    const l = el.layouts[bpId]!
    const ph = pageHeight(page, bp)
    const toPct = (v: number, unit: string, pageSize: number) =>
      unit === '%' ? v : (v / pageSize) * 100
    const self = {
      x: toPct(l.x, l.ux, bp.width),
      y: toPct(l.y, l.uy, ph),
      w: toPct(l.w, l.uw, bp.width),
      h: toPct(l.h, l.uh, ph),
    }
    const parent = el.parentId ? elements.value.find((e) => e.id === el.parentId) : null

    if (!parent) return self
    const pp = absRect(parent, bpId, page)

    return {
      x: pp.x + (self.x / 100) * pp.w,
      y: pp.y + (self.y / 100) * pp.h,
      w: (self.w / 100) * pp.w,
      h: (self.h / 100) * pp.h,
    }
  }

  function isDescendantOf(id: string, ancestorId: string, seen = new Set<string>()): boolean {
    const el = elements.value.find((e) => e.id === id)
    if (!el || !el.parentId || seen.has(id)) return false
    seen.add(id)
    return el.parentId === ancestorId || isDescendantOf(el.parentId, ancestorId, seen)
  }

  // move an element into a frame (or the page when parentId is null),
  // converting its coordinates for every breakpoint
  function reparent(id: string, parentId: string | null) {
    const el = elements.value.find((e) => e.id === id)
    if (!el || parentId === el.parentId) return
    if (parentId === id || (parentId && isDescendantOf(parentId, id))) return // no cycles
    const parent = parentId ? elements.value.find((e) => e.id === parentId) : null
    if (parentId && !parent) return
    project.value.breakpoints.forEach((bp) => {
      const l = el.layouts[bp.id]
      if (!l) return
      const abs = absRect(el, bp.id) // uses the old parent chain
      const np = parent ? absRect(parent, bp.id) : { x: 0, y: 0, w: 100, h: 100 }
      l.ux = l.uy = l.uw = l.uh = '%'
      l.x = +(((abs.x - np.x) / np.w) * 100).toFixed(2)
      l.y = +(((abs.y - np.y) / np.h) * 100).toFixed(2)
      l.w = +((abs.w / np.w) * 100).toFixed(2)
      l.h = +((abs.h / np.h) * 100).toFixed(2)
      // children of an auto-layout frame flow instead of using coordinates
      l.position =
        parent && parent.type === 'frame' && parent.layouts[bp.id]?.autoLayout
          ? 'static'
          : 'absolute'
    })
    el.parentId = parentId
  }

  // layer-panel drag & drop: reorder among siblings or (de)nest into a frame.
  // `zone` is relative to the row the pointer is on; "above"/"below" match the
  // panel's visual order (top of panel = topmost layer)
  function reorderLayer(
    id: string,
    parentId: string | null,
    relativeId: string | null,
    zone: 'above' | 'below' | 'into',
  ) {
    const page = activePage.value
    if (!page) return
    const idx = page.elements.findIndex((e) => e.id === id)
    if (idx < 0) return
    const [el] = page.elements.splice(idx, 1)
    if (!el) return
    const siblings = page.elements.filter((e) => (e.parentId || null) === parentId)
    const n = siblings.length
    const relIdx = relativeId ? siblings.findIndex((s) => s.id === relativeId) : -1
    // target display index among the parent's children (0 = topmost)
    let d: number
    if (zone === 'into' || relIdx < 0) d = 0
    else {
      const dOfRel = n - 1 - relIdx
      d = zone === 'above' ? dOfRel : dOfRel + 1
    }
    d = Math.max(0, Math.min(d, n))
    let insertIndex: number
    if (n === 0) insertIndex = page.elements.length
    else if (d === n) {
      const first = siblings[0]
      insertIndex = first ? page.elements.indexOf(first) : page.elements.length
    } else {
      const anchor = siblings[n - 1 - d]
      insertIndex = anchor ? page.elements.indexOf(anchor) + 1 : page.elements.length
    }
    page.elements.splice(Math.max(0, insertIndex), 0, el)
  }

  function makeElement(type: EditorElement['type'], overrides: Partial<EditorElement> = {}) {
    const id = createId()
    const activeBpId = project.value.activeBreakpointId
    const layouts: EditorElement['layouts'] = {}
    project.value.breakpoints.forEach((bp) => {
      const l = createLayout(elements.value.length + 1)
      // new elements only appear at the breakpoint they were created on
      l.removed = bp.id !== activeBpId
      layouts[bp.id] = l
    })
    const el: EditorElement = {
      id,
      type,
      name:
        type === 'text'
          ? 'Text'
          : type === 'frame'
            ? 'Frame'
            : type === 'shape'
              ? 'Shape'
              : type === 'richtext'
                ? 'Rich Text'
                : 'Image',
      parentId: null,
      fill: type === 'frame' ? 'transparent' : '#f9a8d4',
      stroke: '#24202a',
      strokeWidth: 0,
      radius: 0,
      opacity: 1,
      shadow: 'none',
      hover: {},
      color: '#35283b',
      font: 'Inter',
      align: 'left',
      href: '',
      pageLink: '',
      animation: '',
      customCss: '',
      clip: false,
      richTextStyles: type === 'richtext' ? createDefaultRichTextStyles() : undefined,
      layouts,
      ...overrides,
    }
    const page = activePage.value
    if (!page) return el
    page.elements.push(el)
    selectedIds.value = [id]
    return el
  }

  function addPage() {
    const page: EditorPage = {
      id: createId('page'),
      name: `Page ${project.value.pages.length + 1}`,
      background: '#fbcfe8',
      pageType: 'fit',
      height: 800,
      elements: [],
    }
    project.value.pages.push(page)
    project.value.activePageId = page.id
    selectedIds.value = []
  }

  function removePage(id: string = project.value.activePageId) {
    if (project.value.pages.length <= 1) return
    const idx = project.value.pages.findIndex((p) => p.id === id)
    if (idx < 0) return
    project.value.pages.forEach((p) =>
      p.elements.forEach((e) => {
        if (e.pageLink === id) e.pageLink = ''
      }),
    )
    project.value.pages.splice(idx, 1)
    if (project.value.activePageId === id) {
      const next = project.value.pages[Math.max(0, idx - 1)] || project.value.pages[0]
      if (next) project.value.activePageId = next.id
    }
    selectedIds.value = []
  }

  function addBreakpoint() {
    const source = activeBreakpoint.value
    if (!source) return
    const bp: Breakpoint = {
      id: createId('bp'),
      name: 'New breakpoint',
      min: Math.max(...project.value.breakpoints.map((x) => x.min)) + 200,
      width: 1024,
      height: 768,
    }
    project.value.breakpoints.push(bp)
    project.value.pages.forEach((p) =>
      p.elements.forEach((e) => {
        const srcLayout = e.layouts[source.id]
        if (srcLayout) e.layouts[bp.id] = structuredClone(srcLayout)
      }),
    )
    project.value.activeBreakpointId = bp.id
  }

  function removeBreakpoint(id: string = project.value.activeBreakpointId) {
    if (project.value.breakpoints.length <= 1) return
    const idx = project.value.breakpoints.findIndex((b) => b.id === id)
    if (idx < 0) return
    project.value.breakpoints.splice(idx, 1)
    project.value.pages.forEach((p) =>
      p.elements.forEach((e) => {
        delete e.layouts[id]
      }),
    )
    if (project.value.activeBreakpointId === id) {
      const next = project.value.breakpoints[Math.max(0, idx - 1)] || project.value.breakpoints[0]
      if (next) project.value.activeBreakpointId = next.id
    }
  }

  function addAsset(asset: Asset) {
    project.value.assets.push(asset)
    placeAsset(asset)
  }

  function placeAsset(asset: Asset) {
    const el = makeElement('image', {
      name: asset.name,
      src: asset.src,
      assetId: asset.id,
      alt: asset.name,
    })
    const l = el.layouts[project.value.activeBreakpointId]
    const bp = activeBreakpoint.value
    if (l && bp) {
      l.w = Math.min(35, (asset.width / bp.width) * 100)
    }
  }

  // Remove from the ACTIVE breakpoint's layer stack only. The element (and its
  // layout/position) remains on other breakpoints. If it's no longer present on
  // any breakpoint, drop the element record entirely.
  function removeElement(id: string) {
    const el = elements.value.find((e) => e.id === id)
    if (!el) return
    const ids = new Set<string>([id])
    let changed = true
    while (changed) {
      changed = false
      elements.value.forEach((e) => {
        if (e.parentId && ids.has(e.parentId) && !ids.has(e.id)) {
          ids.add(e.id)
          changed = true
        }
      })
    }
    const bpId = project.value.activeBreakpointId
    ids.forEach((hid) => {
      const target = elements.value.find((e) => e.id === hid)
      const l = target?.layouts[bpId]
      if (l) l.removed = true
    })
    // prune elements that are removed from every breakpoint
    activePage.value.elements = activePage.value.elements.filter((e) =>
      project.value.breakpoints.some((bp) => !e.layouts[bp.id]?.removed),
    )
    selectedIds.value = selectedIds.value.filter((sid) => !ids.has(sid))
  }

  function setProject(value: Project) {
    // normalize projects saved before shadow/hover/removed/pageType existed
    value.pages.forEach((p) => {
      if (!p.pageType) p.pageType = 'fit'
      if (!Number.isFinite(p.height) || p.height <= 0) p.height = p.elements.length ? 800 : 736
      p.elements.forEach((e) => {
        if (!e.shadow) e.shadow = 'none'
        if (!e.hover) e.hover = {}
        if (e.type === 'richtext') {
          e.richTextStyles = withDefaultRichTextStyles(e.richTextStyles)
        }
        for (const bp of value.breakpoints) {
          const l = e.layouts[bp.id]
          if (l && l.removed === undefined) l.removed = false
        }
      })
    })
    project.value = value
    selectedIds.value = []
  }

  function newProject() {
    project.value = initiateProject()
    selectedIds.value = []
  }

  return {
    project,
    selectedIds,
    selectedId,
    activePage,
    activeBreakpoint,
    elements,
    selected,
    layout,
    absRect,
    pageHeight,
    isDescendantOf,
    isVisible,
    isPresent,
    isRemoved,
    reparent,
    reorderLayer,
    selectSingle,
    selectMany,
    toggleInSelection,
    clearSelection,
    selectAll,
    topLevelAncestor,
    selectChild,
    selectParent,
    selectSibling,
    makeElement,
    addPage,
    removePage,
    addBreakpoint,
    removeBreakpoint,
    addAsset,
    placeAsset,
    removeElement,
    setProject,
    newProject,
  }
})
