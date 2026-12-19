<script setup lang="ts">
const { hand } = useCanvas()
const store = useEditorStore()
const { checkpoint, restoring } = useHistory(
  () => store.project,
  (project) => {
    restoring.value = true
    store.setProject(project)
    setTimeout(() => {
      restoring.value = false
    }, 0)
  },
)

function addText() {
  checkpoint()
  const el = store.makeElement('text', { text: 'Your text here', name: 'Text' })
  const l = el.layouts[store.project.activeBreakpointId]
  if (l) l.w = 42
}
function addRichText() {
  checkpoint()
  const el = store.makeElement('richtext', {
    name: 'Rich Text',
    content:
      '<h2>Rich text</h2><p>Double-click to edit. Use the toolbar for formatting, links, and images.</p>',
  })
  const l = el.layouts[store.project.activeBreakpointId]
  if (l) {
    l.w = 42
    l.h = 28
  }
}
function addShape(shape: 'rect' | 'ellipse') {
  checkpoint()
  store.makeElement('shape', {
    name: shape === 'rect' ? 'Rectangle' : 'Ellipse',
    shape,
  })
}
function addFrame() {
  checkpoint()
  store.makeElement('frame', { name: 'Frame', fill: 'transparent' })
}
</script>

<template>
  <UCard
    :ui="{ body: 'px-3 py-2.5 sm:px-3 sm:py-2.5 grid auto-cols-auto grid-flow-col gap-2' }"
    class="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-20 backdrop-blur-sm shadow-xl"
    variant="soft"
    aria-label="Insert tools"
  >
    <UButton
      icon="i-pixelarticons-hand"
      :color="hand ? 'primary' : 'neutral'"
      :variant="hand ? 'soft' : 'ghost'"
      size="sm"
      title="Hand tool: drag to pan (or hold Space, or middle-click drag)"
      aria-label="Hand tool"
      :ui="{ label: 'hidden @min-[500px]:inline-block' }"
      @click="hand = !hand"
    />

    <USeparator orientation="vertical" class="h-full mx-1" />

    <UButton
      icon="i-pixelarticons-frame"
      label="Frame"
      :ui="{ label: 'hidden @min-[500px]:inline-block' }"
      color="neutral"
      variant="ghost"
      size="sm"
      @click="addFrame"
    />
    <UButton
      icon="i-pixelarticons-checkbox"
      label="Rect"
      :ui="{ label: 'hidden @min-[500px]:inline-block' }"
      color="neutral"
      variant="ghost"
      size="sm"
      @click="addShape('rect')"
    />
    <UButton
      icon="i-pixelarticons-circle"
      label="Ellipse"
      :ui="{ label: 'hidden @min-[500px]:inline-block' }"
      color="neutral"
      variant="ghost"
      size="sm"
      @click="addShape('ellipse')"
    />
    <UButton
      icon="i-pixelarticons-art-text"
      label="Text"
      :ui="{ label: 'hidden @min-[500px]:inline-block' }"
      color="neutral"
      variant="ghost"
      size="sm"
      @click="addText"
    />
    <UButton
      icon="i-pixelarticons-notes"
      label="Rich Text"
      :ui="{ label: 'hidden @min-[500px]:inline-block' }"
      color="neutral"
      variant="ghost"
      size="sm"
      @click="addRichText"
    />
  </UCard>
</template>
