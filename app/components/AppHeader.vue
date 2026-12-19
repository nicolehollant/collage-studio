<script setup lang="ts">
import { computed, ref } from 'vue'
import { useEditorStore } from '~/stores/editor'

const emit = defineEmits<{
  undo: []
  redo: []
  code: []
  preview: []
  ui: []
  addBreakpoint: []
}>()

const store = useEditorStore()
const breakpoints = computed(() => [...store.project.breakpoints].sort((a, b) => a.min - b.min))
</script>

<template>
  <header
    class="flex w-full justify-between p-4 border-b border-neutral-300 dark:border-neutral-800 h-(--ui-header-height)"
  >
    <div class="flex items-center gap-1">
      <UFieldGroup>
        <UButton
          v-for="bp in breakpoints"
          :key="bp.id"
          :variant="bp.id === store.project.activeBreakpointId ? 'solid' : 'soft'"
          size="sm"
          @click="
            () => {
              store.project.activeBreakpointId = bp.id
              store.clearSelection()
            }
          "
        >
          {{ bp.name }}
          <small>{{ bp.min }}+</small>
        </UButton>
      </UFieldGroup>
      <UButton
        trailing-icon="i-pixelarticons-plus"
        variant="ghost"
        size="sm"
        aria-label="Add breakpoint"
        title="Add breakpoint"
        @click="emit('addBreakpoint')"
      />
    </div>

    <div class="flex items-center gap-1">
      <UButton
        icon="i-pixelarticons-undo"
        color="neutral"
        variant="ghost"
        size="sm"
        title="Undo"
        aria-label="Undo"
        @click="emit('undo')"
      />
      <UButton
        icon="i-pixelarticons-redo"
        color="neutral"
        variant="ghost"
        size="sm"
        title="Redo"
        aria-label="Redo"
        @click="emit('redo')"
      />
    </div>
    <div class="flex gap-2">
      <UButton
        to="/usage"
        title="Help"
        aria-label="Help"
        color="neutral"
        variant="outline"
        icon="i-pixelarticons-circle-question"
        size="sm"
      />
      <UButton
        title="Toggle UI"
        aria-label="Toggle UI"
        color="neutral"
        variant="outline"
        icon="i-pixelarticons-layout"
        size="sm"
        @click="emit('ui')"
      />
      <UFieldGroup>
        <UButton label="Code" color="neutral" variant="outline" size="sm" @click="emit('code')" />
        <UButton
          label="Preview"
          color="primary"
          size="sm"
          trailing-icon="i-pixelarticons-chevron-right"
          @click="emit('preview')"
        />
      </UFieldGroup>
    </div>
  </header>
</template>
