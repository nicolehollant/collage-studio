<script setup lang="ts">
const font = defineModel<string>({ default: 'Inter' })
const activeFont = computed(() => FONT_OPTIONS.find((a) => a.value === font.value))
</script>

<template>
  <UPopover
    arrow
    :ui="{ content: 'max-h-(--reka-popover-content-available-height) overflow-auto p-2' }"
  >
    <UButton
      class="w-full justify-between"
      color="neutral"
      variant="outline"
      trailing-icon="i-pixelarticons-chevron-down"
      :ui="{ trailingIcon: 'text-dimmed size-4' }"
    >
      <span :style="`font-family: ${font};`">{{ activeFont?.label }}</span>
    </UButton>
    <template #content>
      <div class="grid gap-2">
        <UButton
          v-for="option of FONT_OPTIONS"
          :key="option.value"
          :label="option.label"
          :hint="option.category"
          @click="font = option.value"
          color="neutral"
          :variant="font === option.value ? 'soft' : 'ghost'"
          block
          class="w-64"
          size="xs"
          :ui="{ base: 'flex flex-col items-start w-full gap-1' }"
        >
          <div class="flex w-full items-center justify-between text-[10px]">
            <span>{{ option.label }}</span>
            <span class="text-muted">{{ option.category }}</span>
          </div>
          <div class="flex w-full items-center justify-between">
            <div class="text-sm" :style="`font-family: ${option.value};`">Aa Bb Cc 123</div>
            <UIcon v-if="font === option.value" name="i-pixelarticons-check"></UIcon>
          </div>
        </UButton>
      </div>
    </template>
  </UPopover>
</template>
