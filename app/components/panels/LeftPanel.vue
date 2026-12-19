<script setup lang="ts">
import { computed, ref } from 'vue'
import { useEditorStore } from '~/stores/editor'
import type { EditorElement } from '~/types/project'

const store = useEditorStore()
const emit = defineEmits<{
  upload: []
  addPage: []
  save: []
  openProject: [file: File | undefined]
  exportZip: []
  newProject: []
}>()
// layers as a tree: page roots with their children nested underneath,
// reversed at each level so the topmost layer is listed first.
// Each breakpoint keeps an independent layer set (presence is per-breakpoint).
// Hidden layers stay listed (dimmed) so visibility can be toggled back on.
const layers = computed(() => {
  const rows: { el: EditorElement; depth: number }[] = []
  const walk = (parentId: string | null, depth: number) => {
    ;[...store.elements.filter((e) => (e.parentId || null) === parentId && store.isPresent(e))]
      .reverse()
      .forEach((el) => {
        rows.push({ el, depth })
        walk(el.id, depth + 1)
      })
  }
  walk(null, 0)
  return rows
})
// click: exact layer · shift+click: range · cmd+click: add/remove
let anchorId: string | null = null
function onLayerClick(e: MouseEvent, id: string) {
  const mod = e.metaKey || e.ctrlKey
  if (e.shiftKey && anchorId && anchorId !== id) {
    const ids = layers.value.map((r) => r.el.id)
    const a = ids.indexOf(anchorId)
    const b = ids.indexOf(id)
    if (a >= 0 && b >= 0) store.selectMany(ids.slice(Math.min(a, b), Math.max(a, b) + 1))
    else store.selectSingle(id)
  } else if (mod) {
    store.toggleInSelection(id)
  } else {
    store.selectSingle(id)
  }
  anchorId = id
}
// drag rows to reorder among siblings, or drop into/out of frames
const dragLayerId = ref<string | null>(null)
const dropZone = ref<{
  id: string
  zone: 'above' | 'below' | 'into'
} | null>(null)
function onLayerDragStart(e: DragEvent, id: string) {
  dragLayerId.value = id
  e.dataTransfer?.setData('text/plain', id)
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
}
function zoneFor(e: DragEvent, el: EditorElement): 'above' | 'below' | 'into' {
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  const y = e.clientY - r.top
  let zone: 'above' | 'below' | 'into' =
    y < r.height * 0.3 ? 'above' : y > r.height * 0.7 ? 'below' : 'into'
  const canNest =
    el.type === 'frame' &&
    dragLayerId.value !== el.id &&
    !!dragLayerId.value &&
    !store.isDescendantOf(el.id, dragLayerId.value)
  if (zone === 'into' && !canNest) zone = y < r.height / 2 ? 'above' : 'below'
  return zone
}
function onLayerDragOver(e: DragEvent, el: EditorElement) {
  if (!dragLayerId.value) return
  e.preventDefault()
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'
  dropZone.value = { id: el.id, zone: zoneFor(e, el) }
}
function onLayerDragLeave(el: EditorElement) {
  if (dropZone.value?.id === el.id) dropZone.value = null
}
function onLayerDrop(e: DragEvent, el: EditorElement) {
  e.preventDefault()
  e.stopPropagation()
  const id = dragLayerId.value
  const zone = dropZone.value?.id === el.id ? dropZone.value.zone : null
  dragLayerId.value = null
  dropZone.value = null
  if (!id || id === el.id || !zone) return
  const dragged = store.elements.find((x) => x.id === id)
  if (!dragged) return
  if (zone === 'into') {
    if (el.type === 'frame' && !store.isDescendantOf(el.id, id)) {
      store.reparent(id, el.id)
      store.reorderLayer(id, el.id, null, 'into')
    }
    return
  }
  const parentId = el.parentId || null
  if (dragged.parentId !== parentId) store.reparent(id, parentId)
  store.reorderLayer(id, parentId, el.id, zone)
}
// dropped on the empty space below the rows: release to the page, topmost
function onPanelDrop() {
  const id = dragLayerId.value
  dragLayerId.value = null
  dropZone.value = null
  if (id) {
    store.reparent(id, null)
    store.reorderLayer(id, null, null, 'into')
  }
}
function onDragEnd() {
  dragLayerId.value = null
  dropZone.value = null
}
const projectInput = ref<HTMLInputElement | null>(null)
</script>

<template>
  <UDashboardSidebar
    :min-size="8"
    :default-size="20"
    :max-size="30"
    resizable
    :ui="{
      footer: 'border-t border-default px-2',
      header: 'px-2',
      body: 'px-2',
      root: 'flex @container',
    }"
  >
    <template #resize-handle="{ onMouseDown, onTouchStart, onDoubleClick }">
      <UDashboardResizeHandle
        :ui="{ base: 'block' }"
        class="after:absolute after:inset-y-0 after:right-0 after:w-px hover:after:bg-(--ui-border-accented) after:transition"
        @mousedown="onMouseDown"
        @touchstart="onTouchStart"
        @dblclick="onDoubleClick"
      />
    </template>
    <template #header>
      <UFieldGroup class="w-full">
        <UInput v-model="store.project.title" size="sm" class="w-full" variant="soft" />
        <UDropdownMenu
          size="sm"
          :items="[
            [
              {
                label: 'New project',
                icon: 'i-pixelarticons-file-plus',
                onSelect: () => emit('newProject'),
              },
            ],
            [
              {
                label: 'Save',
                icon: 'i-pixelarticons-download',
                onSelect: () => emit('save'),
              },
            ],
            [
              {
                label: 'Open',
                icon: 'i-pixelarticons-folder',
                onSelect: () => projectInput?.click(),
              },
            ],
            [
              {
                label: 'Export ZIP',
                icon: 'i-pixelarticons-archive',
                onSelect: () => emit('exportZip'),
              },
            ],
          ]"
          :content="{ align: 'end' }"
        >
          <UButton
            color="neutral"
            variant="soft"
            size="sm"
            trailing-icon="i-pixelarticons-chevron-down"
          />
        </UDropdownMenu>
      </UFieldGroup>
      <input
        ref="projectInput"
        type="file"
        accept=".json,application/json"
        hidden
        @change="
          (e: Event) => {
            const input = e.target as HTMLInputElement
            emit('openProject', input.files?.[0])
            input.value = ''
          }
        "
      />
    </template>

    <template #default="{ collapsed }">
      <PanelsPagesPanel @addPage="emit('addPage')"></PanelsPagesPanel>
      <USeparator />
      <section class="w-full flex flex-col gap-2">
        <div class="flex items-center gap-2 justify-between">
          <span class="px-2.5 py-1.5 text-xs">Assets</span>
          <UButton
            class="group flex"
            color="neutral"
            variant="ghost"
            icon="i-pixelarticons-plus"
            aria-label="Upload image"
            size="xs"
            @click="emit('upload')"
          />
        </div>
        <div class="grid @min-[10rem]:grid-cols-2 gap-2 px-2.5">
          <button
            v-for="asset in store.project.assets"
            :key="asset.id"
            class="h-18 p-1 border border-muted rounded-lg bg-elevated cursor-pointer"
            :title="asset.name"
            @click="store.placeAsset(asset)"
          >
            <img class="w-full h-full object-contain" :src="asset.src" :alt="asset.name" />
          </button>
        </div>
        <p class="text-[10px] leading-normal text-muted mt-2 px-2.5">
          Click an image to add it to the canvas.
        </p>
      </section>
      <USeparator />

      <section @dragover.prevent @drop.prevent="onPanelDrop" class="w-full flex flex-col gap-2">
        <div class="flex items-center gap-2 justify-between">
          <span class="px-2.5 py-1.5 text-xs">Layers</span>
          <UBadge color="neutral" variant="soft" size="sm">{{ layers.length }}</UBadge>
        </div>
        <UButton
          v-for="{ el, depth } in layers"
          :key="el.id"
          :class="{
            'layer-hidden': store.layout(el).hidden,
            'drop-above': dropZone?.id === el.id && dropZone.zone === 'above',
            'drop-below': dropZone?.id === el.id && dropZone.zone === 'below',
            'drop-into': dropZone?.id === el.id && dropZone.zone === 'into',
          }"
          :variant="store.selectedIds.includes(el.id) ? 'subtle' : 'ghost'"
          :style="{ paddingLeft: 8 + depth * 14 + 'px' }"
          :ui="{
            base: 'pr-1 py-1 gap-1 @min-[10rem]:pr-2.5 @min-[10rem]:py-1.5 @min-[10rem]:gap-1.5 group',
          }"
          size="sm"
          draggable="true"
          @click="onLayerClick($event, el.id)"
          @dragstart="onLayerDragStart($event, el.id)"
          @dragover="onLayerDragOver($event, el)"
          @dragleave="onLayerDragLeave(el)"
          @drop="onLayerDrop($event, el)"
          @dragend="onDragEnd"
        >
          <UIcon
            class="mr-1 opacity-60 @min-[10rem]:size-2.5 shrink-0"
            :name="
              el.type === 'image'
                ? 'i-pixelarticons-image'
                : el.type === 'text'
                  ? 'i-pixelarticons-art-text'
                  : el.type === 'frame'
                    ? 'i-pixelarticons-frame'
                    : 'i-pixelarticons-shapes'
            "
          />
          <span class="truncate">{{ el.name || el.text || el.type }}</span>
          <small v-if="depth" class="ml-1 opacity-40">in frame</small>
          <span
            class="ml-auto hidden gap-1 group-hover:flex group-focus-within:flex group-focus-visible:flex"
          >
            <UButton
              size="xs"
              variant="ghost"
              :ui="{ base: 'py-0.5 px-1' }"
              :title="store.layout(el).hidden ? 'Show layer' : 'Hide layer'"
              :aria-label="store.layout(el).hidden ? 'Show layer' : 'Hide layer'"
              @click.stop="store.layout(el).hidden = !store.layout(el).hidden"
            >
              <UIcon
                :name="store.layout(el).hidden ? 'i-pixelarticons-eye-off' : 'i-pixelarticons-eye'"
                class="size-3"
              />
            </UButton>
            <UButton
              size="xs"
              variant="ghost"
              :ui="{ base: 'py-0.5 px-1' }"
              title="Delete layer"
              aria-label="Delete layer"
              @click.stop="store.removeElement(el.id)"
            >
              <UIcon name="i-pixelarticons-trash" class="size-3" />
            </UButton>
          </span>
        </UButton>
        <p v-if="!layers.length" class="text-[10px] leading-normal text-muted mt-2 px-2.5">
          Nothing on this page yet.
        </p>
        <p v-else class="text-[10px] leading-normal text-muted mt-2 px-2.5">
          Drag elements into frames on the canvas to nest them.
        </p>
      </section>
    </template>

    <template #footer>
      <AppLogo responsive-factor="container"></AppLogo>
    </template>
  </UDashboardSidebar>
</template>
