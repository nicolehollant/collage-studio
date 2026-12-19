import { computed, ref } from 'vue'

// Shared singleton view state so the toolbar and canvas stay in sync.
// view = {x, y, zoom} camera; the world layer is translated + scaled.
const zoom = ref(1)
const pan = ref({ x: 0, y: 0 })
const hand = ref(false)
const space = ref(false)
const viewportSize = ref({ w: 0, h: 0 })
const canvasSize = ref({ w: 0, h: 0 })
const handMode = computed(() => hand.value || space.value)

const MIN_ZOOM = 0.05
const MAX_ZOOM = 8

function setViewport(w: number, h: number) {
  viewportSize.value = { w, h }
}

function setCanvasSize(w: number, h: number) {
  canvasSize.value = { w, h }
}

function fit() {
  const { w: vw, h: vh } = viewportSize.value
  const { w, h } = canvasSize.value
  if (!vw || !vh || !w || !h) return
  const z = Math.min((vw - 96) / w, (vh - 120) / h, 1)
  zoom.value = z > 0 ? z : 1
  pan.value = {
    x: (vw - w * zoom.value) / 2,
    y: (vh - h * zoom.value) / 2 + 12,
  }
}
// zoom around a viewport point (default: center)

function zoomAt(next: number, cx?: number, cy?: number) {
  const { w: vw, h: vh } = viewportSize.value
  const px = cx ?? vw / 2
  const py = cy ?? vh / 2
  const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next))
  const k = z / zoom.value
  pan.value = {
    x: px - (px - pan.value.x) * k,
    y: py - (py - pan.value.y) * k,
  }
  zoom.value = z
}

function zoomBy(factor: number, cx?: number, cy?: number) {
  zoomAt(zoom.value * factor, cx, cy)
}

export function useCanvas() {
  return {
    zoom,
    pan,
    hand,
    space,
    handMode,
    setViewport,
    setCanvasSize,
    fit,
    zoomAt,
    zoomBy,
  }
}
