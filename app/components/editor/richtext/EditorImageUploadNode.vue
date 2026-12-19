<script setup lang="ts">
import type { NodeViewProps } from '@tiptap/vue-3'
import { NodeViewWrapper } from '@tiptap/vue-3'
import { readImage } from '~/composables/useAssets'

const props = defineProps<NodeViewProps>()

async function onFile(file?: File) {
  if (!file) return
  const asset = await readImage(file)
  if (!asset) return
  const pos = props.getPos()
  if (typeof pos !== 'number') return
  props.editor
    .chain()
    .focus()
    .deleteRange({ from: pos, to: pos + props.node.nodeSize })
    .insertContentAt(pos, {
      type: 'image',
      attrs: { src: asset.src, alt: asset.name },
    })
    .run()
}

function onChange(e: Event) {
  const input = e.target as HTMLInputElement
  void onFile(input.files?.[0] || undefined)
  input.value = ''
}

function onDrop(e: DragEvent) {
  e.preventDefault()
  void onFile(e.dataTransfer?.files?.[0] || undefined)
}
</script>

<template>
  <NodeViewWrapper
    class="rt-image-upload"
    contenteditable="false"
    @dragover.prevent
    @drop="onDrop"
  >
    <label class="rt-image-upload-inner">
      <UIcon name="i-lucide-image-plus" class="size-5 opacity-70" />
      <span class="text-sm">Upload an image</span>
      <span class="text-xs opacity-60">Click or drop</span>
      <input type="file" accept="image/*" class="hidden" @change="onChange" />
    </label>
  </NodeViewWrapper>
</template>
