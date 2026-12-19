import { ref, type Ref } from 'vue'
import { useEditorStore } from '~/stores/editor'

type DragMode = 'move' | 'resize'

type DragState = {
  id: string
  mode: DragMode
  x: number
  y: number
  startX: number
  startY: number
  w: number
  h: number
  moved: boolean
}

type Options = {
  stage: Ref<HTMLElement | null>
  handMode: Ref<boolean>
  panning: Ref<boolean>
  editingId: Ref<string | null>
  artboardHeight: Ref<number>
  checkpoint: () => void
}

export function useElementDrag({
  stage,
  handMode,
  panning,
  editingId,
  artboardHeight,
  checkpoint,
}: Options) {
  const store = useEditorStore()

  const hoverId = ref<string | null>(null)
  const dropTargetId = ref<string | null>(null)

  let drag: DragState | null = null
  let lastDrag: { id: string; moved: boolean } | null = null

  function getElement(id: string) {
    return store.elements.find((el) => el.id === id)
  }

  // ---- Hover ----

  function updateHover(target: EventTarget | null) {
    if (panning.value || drag || handMode.value) {
      hoverId.value = null
      return
    }

    const node = (target as HTMLElement | null)?.closest?.('.canvas-element')
    hoverId.value = node?.getAttribute('data-id') || null
  }

  function isHoverSoft(id: string) {
    const hovered = hoverId.value ? getElement(hoverId.value) : null
    const el = getElement(id)

    if (!hovered || !el || hovered.id === id) return false

    return el.id === hovered.parentId || (hovered.type === 'frame' && el.parentId === hovered.id)
  }

  // ---- Dragging and resizing ----

  function startDrag(e: PointerEvent, id: string, mode: DragMode) {
    if (editingId.value === id || e.button === 1 || handMode.value) return

    const el = getElement(id)
    if (!el) return

    const layout = store.layout(el)

    drag = {
      id,
      mode,
      x: e.clientX,
      y: e.clientY,
      startX: layout.x,
      startY: layout.y,
      w: layout.w,
      h: layout.h,
      moved: false,
    }

    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    checkpoint()
  }

  function toLayoutDelta(delta: number, pageSize: number, parentSize: number, unit: string) {
    return unit === '%' ? ((delta / pageSize) * 10000) / parentSize : delta
  }

  function move(e: PointerEvent) {
    if (!drag) return

    if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 2) {
      drag.moved = true
    }

    const el = getElement(drag.id)
    if (!el) return

    const layout = store.layout(el)
    const bp = store.activeBreakpoint
    const rect = stage.value?.getBoundingClientRect()

    const scale = (rect?.width || bp.width) / bp.width
    const dx = (e.clientX - drag.x) / scale
    const dy = (e.clientY - drag.y) / scale

    const parent = el.parentId ? getElement(el.parentId) : null
    const parentRect = parent ? store.absRect(parent) : { x: 0, y: 0, w: 100, h: 100 }

    const x = toLayoutDelta(dx, bp.width, parentRect.w, layout.ux)
    const y = toLayoutDelta(dy, artboardHeight.value, parentRect.h, layout.uy)

    if (drag.mode === 'move' && layout.position !== 'static') {
      layout.x = +(drag.startX + x).toFixed(2)
      layout.y = +(drag.startY + y).toFixed(2)
    }

    if (drag.mode === 'resize') {
      layout.w = Math.max(
        1,
        +(drag.w + toLayoutDelta(dx, bp.width, parentRect.w, layout.uw)).toFixed(2),
      )

      if (el.type === 'shape' || el.type === 'frame') {
        layout.h = Math.max(
          1,
          +(drag.h + toLayoutDelta(dy, artboardHeight.value, parentRect.h, layout.uh)).toFixed(2),
        )
      }
    }

    updateDropTarget(e)
  }

  // ---- Drop targets ----

  function updateDropTarget(e: PointerEvent) {
    if (!drag || drag.mode !== 'move') {
      dropTargetId.value = null
      return
    }

    const rect = stage.value?.getBoundingClientRect()
    if (!rect?.width) {
      dropTargetId.value = null
      return
    }

    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100

    let best: string | null = null
    let bestDepth = -1

    for (const frame of store.elements) {
      if (frame.type !== 'frame') continue
      if (frame.id === drag.id || store.isDescendantOf(frame.id, drag.id)) continue

      const r = store.absRect(frame)

      if (x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h) continue

      let depth = 0
      let ancestor = frame.parentId

      while (ancestor) {
        depth++
        ancestor = getElement(ancestor)?.parentId || null
      }

      if (depth > bestDepth) {
        best = frame.id
        bestDepth = depth
      }
    }

    dropTargetId.value = best
  }

  function end() {
    if (drag) lastDrag = { id: drag.id, moved: drag.moved }

    if (drag && dropTargetId.value) {
      store.reparent(drag.id, dropTargetId.value)
      checkpoint()
    }

    dropTargetId.value = null
    drag = null
  }

  function onPointerMove(e: PointerEvent) {
    updateHover(e.target)
    move(e)
  }

  function onPointerLeave() {
    if (!drag) hoverId.value = null
  }

  function consumeLastDrag(id: string) {
    const wasDragged = lastDrag?.id === id && lastDrag.moved
    lastDrag = null
    return wasDragged
  }

  return {
    hoverId,
    dropTargetId,
    updateHover,
    isHoverSoft,
    startDrag,
    move,
    end,
    onPointerMove,
    onPointerLeave,
    consumeLastDrag,
  }
}
