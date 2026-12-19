<script setup lang="ts">
import { useEditorStore } from '~/stores/editor'
import { generatePageHtml } from '~/utils/exportGenerator'

const store = useEditorStore()
const emit = defineEmits<{ close: [] }>()
const width = ref('100%')
const pageId = ref(store.project.activePageId)
const activePage = computed(
  () => store.project.pages.find((p) => p.id === pageId.value) || store.project.pages[0]!,
)
const html = computed(() => generatePageHtml(store.project, activePage.value, false, true))

// page links inside the preview switch the previewed page (archive's data-p)
function onMessage(e: MessageEvent) {
  if (e.data && typeof e.data.p === 'string' && store.project.pages.some((p) => p.id === e.data.p))
    pageId.value = e.data.p
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close')
}
onMounted(() => {
  window.addEventListener('message', onMessage)
  window.addEventListener('keydown', onKey)
})
onBeforeUnmount(() => {
  window.removeEventListener('message', onMessage)
  window.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div class="fixed inset-0 z-50 flex flex-col bg-muted">
    <header class="flex gap-2 items-center px-4 py-2 bg-default border-b-muted">
      <strong>Preview</strong>
      <div class="flex gap-2">
        <UButton
          v-for="p in store.project.pages"
          :key="p.id"
          :label="p.name"
          :color="p.id === pageId ? 'primary' : 'neutral'"
          :variant="p.id === pageId ? 'soft' : 'ghost'"
          size="sm"
          @click="pageId = p.id"
        />
      </div>
      <div class="flex gap-2">
        <UButton
          v-for="w in ['390px', '768px', '100%']"
          :key="w"
          :label="w === '100%' ? 'Desktop' : w === '390px' ? 'Phone' : 'Tablet'"
          :color="width === w ? 'primary' : 'neutral'"
          :variant="width === w ? 'soft' : 'ghost'"
          size="sm"
          @click="width = w"
        />
      </div>
      <span class="flex-1" />
      <UButton
        label="Close"
        icon="i-pixelarticons-close"
        color="neutral"
        variant="outline"
        size="sm"
        @click="emit('close')"
      />
    </header>
    <div
      class="bg-muted bg-[radial-gradient(var(--ui-color-neutral-300)_1px,transparent_1px)] dark:bg-[radial-gradient(var(--ui-color-neutral-800)_1px,transparent_1px)] bg-size-[18px_18px] dark:bg-neutral-950 flex flex-1 min-h-0 justify-center overflow-auto"
    >
      <iframe
        class="flex-none max-w-full h-full border-0 bg-default shadow-xl"
        :srcdoc="html"
        :style="{ width }"
        title="Site preview"
      />
    </div>
  </div>
</template>
