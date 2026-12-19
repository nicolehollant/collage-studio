<script setup lang="ts">
import { richTextStyleVars } from '~/utils/richTextStyles'
import type { EditorElement, Layout } from '~/types/project'
import { cssForLayout } from '~/utils/layout'
import RichTextEditor from './richtext/RichTextEditor.vue'

const props = defineProps<{
  element: EditorElement
  layout: Layout
  selected: boolean
  dropTarget?: boolean
  hovered?: boolean
  hoverSoft?: boolean
  parentAutoLayout?: boolean
  editing?: boolean
}>()

const elementStyle = () =>
  props.element.type === 'frame' && props.element.clip ? { overflow: 'hidden' } : {}
// the hover ring is drawn by the ::after pseudo-element (see style.css).
// static elements (auto-layout children) aren't positioned, so the ring
// needs an anchor: switching to relative (with no offsets) doesn't shift
// them visually but makes them a containing block
const hoverStyle = () => {
  if (!props.hovered) return {}
  const isStatic = props.parentAutoLayout || props.layout.position === 'static'
  return isStatic ? { position: 'relative' as const } : {}
}
const emit = defineEmits<{
  select: [event: MouseEvent, id: string]
  enter: [event: MouseEvent, id: string]
  startDrag: [event: PointerEvent, id: string, mode: 'move' | 'resize']
  stopEdit: []
  'update:content': [value: string]
}>()

function onPointerDown(event: PointerEvent) {
  if (props.editing) {
    // let the editor handle selection / caret placement instead of dragging the element
    event.stopPropagation()
    return
  }
  emit(
    'startDrag',
    event,
    props.element.id,
    (event.target as HTMLElement).dataset.handle === 'resize' ? 'resize' : 'move',
  )
}

// While editing, clicks and double-clicks belong to the editor (caret placement,
// double-click-to-select-word). Re-emitting them would re-select the element or
// re-enter edit mode, which remounted the editor and dropped focus.
function onClick(event: MouseEvent) {
  if (props.editing) return
  emit('select', event, props.element.id)
}
function onDblClick(event: MouseEvent) {
  if (props.editing) return
  emit('enter', event, props.element.id)
}
</script>

<template>
  <div
    class="canvas-element"
    :class="{
      selected,
      'drop-target': dropTarget,
      hovered,
      'hover-soft': hoverSoft,
      editing,
      'is-richtext': element.type === 'richtext',
    }"
    :data-id="element.id"
    :style="[
      cssForLayout(layout, element.type, element, true, parentAutoLayout),
      elementStyle(),
      hoverStyle(),
    ]"
    @pointerdown.stop="onPointerDown"
    @click.stop="onClick"
    @dblclick.stop="onDblClick"
    @keydown.esc="editing && emit('stopEdit')"
  >
    <img
      v-if="element.type === 'image'"
      :src="element.src"
      :alt="element.alt || ''"
      draggable="false"
      class="pointer-events-none block h-full w-full object-cover"
    />
    <span v-else-if="element.type === 'text'" class="block h-full w-full">
      {{ element.text || 'Add your text' }}
    </span>
    <div
      v-else-if="element.type === 'richtext'"
      class="rt richtext-content block w-full"
      :style="richTextStyleVars(element.richTextStyles)"
    >
      <RichTextEditor
        v-if="editing"
        :model-value="element.content || ''"
        @update:model-value="emit('update:content', $event)"
      />
      <!-- pointer-events-none: links/images inside the rendered HTML must not steal
           clicks or start native drags; the element itself handles select/move -->
      <div
        v-else
        class="richtext-render pointer-events-none"
        v-html="element.content || '<p>Double-click to edit rich text</p>'"
      ></div>
    </div>
    <template v-else-if="element.type === 'frame'">
      <slot />
    </template>
    <div v-else class="h-full w-full" />
    <button
      v-if="selected && !editing"
      data-handle="resize"
      class="absolute -right-1.5 -bottom-1.5 w-3 h-3 border-2 border-default rounded bg-primary ring-1 cursor-nwse-resize"
      aria-label="Resize element"
    />
  </div>
</template>

<style>
@import '~/assets/css/richtext.css';

.canvas-element {
  box-sizing: border-box;
  cursor: move;
  user-select: none;
  touch-action: none;
}
.canvas-element.hover-soft {
  outline: 1px dotted #a78bfa;
  outline-offset: -1px;
}
/* hover ring drawn by a pseudo-element so it never overrides the
   element's own box-shadow; inset:0 keeps it visible inside
   overflow:hidden clip frames */
.canvas-element.hovered::after {
  content: '';
  position: absolute;
  inset: 0;
  border: 2px solid #7c5cff;
  border-radius: inherit;
  pointer-events: none;
}
.canvas-element.selected {
  outline: 2px solid #d946a8;
  outline-offset: 1px;
}
.canvas-element.drop-target {
  outline: 2px dashed #a72e83;
  outline-offset: 2px;
}
</style>
