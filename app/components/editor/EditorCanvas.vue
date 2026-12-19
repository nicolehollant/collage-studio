<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useEditorStore } from '~/stores/editor'
import { useCanvasInteractions } from '~/composables/useCanvasInteractions'
import { useElementDrag } from '~/composables/useElementDrag'
import { useElementSelection } from '~/composables/useElementSelection'
import CanvasElement from './CanvasElement.vue'

const emit = defineEmits<{ checkpoint: [] }>()

const store = useEditorStore()

const viewport = ref<HTMLElement | null>(null)
const stage = ref<HTMLElement | null>(null)

const roots = computed(() => store.elements.filter((el) => !el.parentId))

const artboardHeight = computed(() => store.pageHeight(store.activePage, store.activeBreakpoint))

const showFold = computed(
  () =>
    store.activePage.pageType === 'scroll' && artboardHeight.value > store.activeBreakpoint.height,
)

const worldStyle = computed(() => ({
  transform: `translate(${canvas.pan.value.x}px, ${canvas.pan.value.y}px) scale(${canvas.zoom.value})`,
}))

const editingId = ref<string | null>(null)

function startEditing(id: string) {
  const el = store.elements.find((el) => el.id === id)
  if (el?.type !== 'richtext' || editingId.value === id) return

  emit('checkpoint')
  store.selectSingle(id)
  editingId.value = id
}

function stopEditing() {
  editingId.value = null
}

function updateRichContent(id: string, content: string) {
  const el = store.elements.find((el) => el.id === id)
  if (el) el.content = content
}

watch(
  () => store.selectedId,
  (id) => {
    if (editingId.value && editingId.value !== id) stopEditing()
  },
)

const canvas = useCanvasInteractions({
  viewport,
  stage,
  artboardHeight,
  editingId,
  stopEditing,
})

const drag = useElementDrag({
  stage,
  handMode: canvas.handMode,
  panning: canvas.panning,
  editingId,
  artboardHeight,
  checkpoint: () => emit('checkpoint'),
})

const selection = useElementSelection({
  editingId,
  handMode: canvas.handMode,
  startEditing,
  consumeLastDrag: drag.consumeLastDrag,
})

function onPointerMove(e: PointerEvent) {
  canvas.onPointerMove(e)
  drag.onPointerMove(e)
}

function onPointerUp() {
  canvas.onPointerUp()
  drag.end()
}
</script>

<template>
  <div
    ref="viewport"
    class="canvas-viewport"
    :class="{ pan: canvas.handMode.value, panning: canvas.panning.value }"
    @wheel="canvas.onWheel"
    @pointerdown.capture="canvas.onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @pointerleave="canvas.onPointerLeave"
    @click.self="selection.selectBlank"
  >
    <div class="absolute top-3 left-4 text-muted text-[10px]">
      {{ store.activePage?.name }} · {{ store.activeBreakpoint?.name }} ·
      {{ store.activeBreakpoint?.width }} × {{ artboardHeight }}
      <span v-if="store.activePage?.pageType === 'scroll'" class="text-muted">· scroll</span>
    </div>
    <div class="absolute left-0 top-0 origin-top-left" :style="worldStyle">
      <div
        ref="stage"
        class="relative flex-none @container origin-[center_center] shadow-2xl overflow-hidden"
        :style="{
          width: (store.activeBreakpoint?.width ?? 0) + 'px',
          height: artboardHeight + 'px',
          background: store.activePage?.background ?? '#fff',
        }"
        @click.self="selection.selectBlank"
      >
        <div
          v-if="showFold"
          class="absolute left-0 right-0 h-0 border-t border-dashed border-primary/60 z-100000 pointer-events-none"
          :style="{ top: store.activeBreakpoint.height + 'px' }"
          title="Viewport fold"
        >
          <div
            class="absolute right-0.5 -top-5.5 text-[9px] text-primary bg-default px-1 py-0.5 rounded-sm"
          >
            fold
          </div>
        </div>
        <CanvasElement
          v-for="el in roots.filter((e) => store.isVisible(e))"
          :key="el.id"
          :element="el"
          :layout="store.layout(el)"
          :selected="store.selectedIds.includes(el.id)"
          :drop-target="drag.dropTargetId.value === el.id"
          :hovered="drag.hoverId.value === el.id"
          :hover-soft="drag.isHoverSoft(el.id)"
          :editing="editingId === el.id"
          @select="selection.onElementClick"
          @enter="selection.onElementDblClick"
          @start-drag="drag.startDrag"
          @stop-edit="stopEditing"
          @update:content="updateRichContent(el.id, $event)"
        >
          <CanvasElement
            v-for="child in store.elements.filter(
              (x) => x.parentId === el.id && store.isVisible(x),
            )"
            :key="child.id"
            :element="child"
            :layout="store.layout(child)"
            :selected="store.selectedIds.includes(child.id)"
            :drop-target="drag.dropTargetId.value === child.id"
            :hovered="drag.hoverId.value === child.id"
            :hover-soft="drag.isHoverSoft(child.id)"
            :parent-auto-layout="store.layout(el).autoLayout"
            :editing="editingId === child.id"
            @select="selection.onElementClick"
            @enter="selection.onElementDblClick"
            @start-drag="drag.startDrag"
            @stop-edit="stopEditing"
            @update:content="updateRichContent(child.id, $event)"
          />
        </CanvasElement>
        <div
          v-if="!store.elements.length"
          class="pointer-events-none absolute inset-0 grid place-items-center text-center text-[#a69aaa]"
        >
          <div>
            <div class="text-4xl">✿</div>
            <p class="mt-2 font-medium">Your canvas is ready</p>
            <p class="text-xs">Add text, shapes, frames or images to get started.</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
.canvas-viewport {
  position: absolute;
  inset: 0;
  overflow: hidden;
  touch-action: none;
}
.canvas-viewport.pan,
.canvas-viewport.pan * {
  cursor: grab !important;
}
.canvas-viewport.panning,
.canvas-viewport.panning * {
  cursor: grabbing !important;
}
</style>
