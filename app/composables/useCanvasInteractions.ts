import { onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import { useCanvas } from '~/composables/useCanvas'
import { useEditorStore } from '~/stores/editor'

type Options = {
  viewport: Ref<HTMLElement | null>
  stage: Ref<HTMLElement | null>
  artboardHeight: Ref<number>
  stopEditing: () => void
  editingId: MaybeRefOrGetter<string | null>
}

export function useCanvasInteractions({ viewport, stage, artboardHeight, stopEditing }: Options) {
  const store = useEditorStore()
  const { zoom, pan, handMode, setViewport, setCanvasSize, fit, zoomAt } = useCanvas()

  const panning = ref(false)

  let panStart: {
    x: number
    y: number
    px: number
    py: number
  } | null = null

  let observer: ResizeObserver | null = null

  function syncViewport() {
    setViewport(viewport.value?.clientWidth || 0, viewport.value?.clientHeight || 0)
  }

  function fitCanvas() {
    const bp = store.activeBreakpoint
    setCanvasSize(bp.width, artboardHeight.value)
    fit()
  }

  onMounted(() => {
    syncViewport()

    observer = new ResizeObserver(syncViewport)
    if (viewport.value) observer.observe(viewport.value)

    fitCanvas()
  })

  onBeforeUnmount(() => observer?.disconnect())

  watch(
    () => [
      store.activePage.id,
      store.activePage.pageType,
      store.activePage.height,
      store.activeBreakpoint.width,
      store.activeBreakpoint.height,
    ],
    fitCanvas,
  )

  function onWheel(e: WheelEvent) {
    // Let overflowing text boxes scroll normally while editing.
    if (editingCanScroll(e)) return

    e.preventDefault()

    if (!e.ctrlKey && !e.metaKey) {
      const horizontal = e.shiftKey && !e.deltaX

      pan.value = {
        x: pan.value.x - (horizontal ? e.deltaY : e.deltaX),
        y: pan.value.y - (horizontal ? 0 : e.deltaY),
      }
      return
    }

    // Ctrl/Cmd + wheel zooms around the cursor.
    const delta = Math.max(-50, Math.min(50, e.deltaY)) * (e.deltaMode ? 5 : 1)

    const rect = viewport.value?.getBoundingClientRect()

    zoomAt(
      zoom.value * Math.exp(-delta * 0.01),
      e.clientX - (rect?.left || 0),
      e.clientY - (rect?.top || 0),
    )
  }

  function editingCanScroll(e: WheelEvent) {
    if (!e.ctrlKey && !e.metaKey) {
      const box = (e.target as HTMLElement | null)?.closest(
        '.canvas-element.editing .rt',
      ) as HTMLElement | null

      return !!box && box.scrollHeight > box.clientHeight
    }

    return false
  }

  function onPointerDown(e: PointerEvent) {
    if (optionsEditingId() && !isInsideEditingElement(e.target)) {
      stopEditing()
    }

    const onArtboard = !!stage.value?.contains(e.target as Node)
    const wantsPan = e.button === 1 || (e.button === 0 && (handMode.value || !onArtboard))

    if (!wantsPan) return

    if (!onArtboard && !handMode.value && e.button === 0) {
      if (store.selectedIds.length) store.clearSelection()
    }

    e.preventDefault()
    e.stopPropagation()

    panning.value = true

    panStart = {
      x: e.clientX,
      y: e.clientY,
      px: pan.value.x,
      py: pan.value.y,
    }

    viewport.value?.setPointerCapture(e.pointerId)
  }

  function onPointerMove(e: PointerEvent) {
    if (!panStart) return

    pan.value = {
      x: panStart.px + e.clientX - panStart.x,
      y: panStart.py + e.clientY - panStart.y,
    }
  }

  function onPointerUp() {
    panning.value = false
    panStart = null
  }

  function onPointerLeave() {
    // Hover handling is owned by useElementDrag.
  }

  // These are passed in by the parent component.
  // Kept as functions so the composable doesn't own editing state.
  function optionsEditingId() {
    return getEditingId?.() ?? null
  }

  function isInsideEditingElement(target: EventTarget | null) {
    if (!optionsEditingId()) return true

    return !!(target as HTMLElement | null)?.closest?.(
      `.canvas-element[data-id="${optionsEditingId()}"]`,
    )
  }

  let getEditingId: (() => string | null) | undefined

  function setEditingIdGetter(getter: () => string | null) {
    getEditingId = getter
  }

  return {
    zoom,
    pan,
    handMode,
    panning,
    onWheel,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerLeave,
    setEditingIdGetter,
  }
}
