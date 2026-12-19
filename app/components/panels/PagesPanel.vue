<script setup lang="ts">
import { useEditorStore } from '~/stores/editor'

const store = useEditorStore()
const open = ref(true)

const emit = defineEmits<{ upload: []; addPage: [] }>()
</script>

<template>
  <section class="w-full flex flex-col gap-1">
    <div class="flex items-center gap-1">
      <UButton
        class="group flex"
        label="Pages"
        color="neutral"
        variant="ghost"
        size="sm"
        trailing-icon="i-pixelarticons-chevron-right"
        :ui="{
          trailingIcon:
            'transition-transform duration-200 text-dimmed size-4 ' + (open ? 'rotate-90' : ''),
        }"
        block
        @click="open = !open"
      />
      <UButton
        class="group flex @max-[10rem]:hidden"
        color="neutral"
        variant="ghost"
        icon="i-pixelarticons-plus"
        aria-label="Add page"
        size="xs"
        @click="emit('addPage')"
      />
    </div>
    <UCollapsible v-model:open="open" class="flex flex-col">
      <template #content>
        <UButton
          v-for="(page, index) in store.project.pages"
          :key="page.id"
          :variant="page.id === store.project.activePageId ? 'soft' : 'ghost'"
          size="sm"
          block
          color="neutral"
          @click="
            () => {
              store.project.activePageId = page.id
              store.clearSelection()
            }
          "
        >
          <span>{{ page.name }}</span>
          <small class="ml-auto">{{ index === 0 ? 'index' : '' }}</small>
        </UButton>
      </template>
    </UCollapsible>
    <UButton
      class="group hidden @max-[10rem]:flex"
      color="neutral"
      variant="subtle"
      label="Add page"
      trailing-icon="i-pixelarticons-plus"
      aria-label="Add page"
      size="xs"
      @click="emit('addPage')"
    />
  </section>
</template>
