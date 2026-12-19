<script setup lang="ts">
import { useEditorStore } from '~/stores/editor'
import { useCanvas } from '~/composables/useCanvas'
import { useLayerClipboard } from '~/composables/useLayerClipboard'
import { useEditorKeyboard } from '~/composables/useEditorKeyboard'
import { useProjectFiles } from '~/composables/useProjectFiles'
import { useProjectExport } from '~/composables/useProjectExport'

const store = useEditorStore()
const { zoom, pan, space, zoomBy, fit } = useCanvas()

const fileInput = ref<HTMLInputElement | null>(null)
const showPreview = ref(false)
const showSidebars = ref(true)

const { code, showCode, openCode, copyCode, exportZip } = useProjectExport()
const { undo, redo, checkpoint, resetHistory } = useProjectPersistence()
const { uploadFiles, saveFile, openFile, newProject } = useProjectFiles(checkpoint, resetHistory)

useLayerClipboard({
  checkpoint,
  addImages: uploadFiles,
})

useEditorKeyboard({
  store,
  space,
  zoomBy,
  fit,
  undo,
  redo,
  checkpoint,
})

defineShortcuts({
  'meta_\\': {
    usingInput: false,
    handler: () => {
      showSidebars.value = !showSidebars.value
    },
  },
})
</script>

<template>
  <UApp class="h-full editor-page">
    <UDashboardGroup unit="rem">
      <PanelsLeftPanel
        v-if="showSidebars"
        @save="saveFile"
        @open-project="openFile"
        @export-zip="exportZip"
        @new-project="newProject"
        @upload="fileInput?.click()"
        @add-page="
          () => {
            checkpoint()
            store.addPage()
          }
        "
      />
      <UDashboardPanel
        class="flex-1"
        :ui="{
          body: 'p-0 sm:p-0',
        }"
      >
        <template #header>
          <AppHeader
            @ui="showSidebars = !showSidebars"
            @undo="undo"
            @redo="redo"
            @code="openCode"
            @preview="showPreview = true"
            @add-breakpoint="
              () => {
                checkpoint()
                store.addBreakpoint()
              }
            "
          />

          <div
            id="rich-text-toolbar-dock"
            class="pointer-events-none absolute inset-x-0 top-(--ui-header-height) z-30 flex justify-center p-2 empty:hidden"
            @mousedown.prevent
          />
        </template>
        <template #body>
          <main
            class="h-full @container bg-muted bg-[radial-gradient(var(--ui-color-neutral-300)_1px,transparent_1px)] dark:bg-[radial-gradient(var(--ui-color-neutral-800)_1px,transparent_1px)] bg-size-[18px_18px] dark:bg-neutral-950 min-w-0 relative overflow-hidden"
            :style="{
              backgroundSize: `${Math.max(8, 18 * zoom)}px ${Math.max(8, 18 * zoom)}px`,
              backgroundPosition: `${pan.x}px ${pan.y}px`,
            }"
            @dragover.prevent
            @drop.prevent="uploadFiles($event.dataTransfer?.files || null)"
          >
            <EditorCanvas @checkpoint="checkpoint" />
            <PanelsToolPanel></PanelsToolPanel>
            <input
              ref="fileInput"
              type="file"
              accept="image/*"
              multiple
              hidden
              @change="
                uploadFiles(($event.target as HTMLInputElement).files)
                ;($event.target as HTMLInputElement).value = ''
              "
            />
          </main>
        </template>
      </UDashboardPanel>

      <PanelsPropertiesPanel v-if="showSidebars" />
    </UDashboardGroup>
    <div v-if="showPreview">
      <DialogsPreviewDialog @close="showPreview = false" />
    </div>
    <UModal v-model:open="showCode" title="Export HTML" :ui="{ content: 'max-w-5xl' }">
      <template #body>
        <div class="flex flex-col gap-3">
          <div class="flex justify-end">
            <UButton
              label="Copy code"
              icon="i-pixelarticons-copy"
              color="neutral"
              variant="outline"
              size="sm"
              @click="copyCode"
            />
          </div>
          <UTextarea
            v-model="code"
            readonly
            autoresize
            :rows="18"
            class="font-mono text-xs"
            :ui="{ base: 'font-mono text-xs' }"
          />
        </div>
      </template>
    </UModal>
  </UApp>
</template>
