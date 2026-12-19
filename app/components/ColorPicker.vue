<script setup lang="ts">
import { useKeyModifier } from '@vueuse/core'
const color = defineModel<string>({ default: '#000000' })

const isShiftPressed = useKeyModifier('Shift')
const currentStep = computed(() => (isShiftPressed.value ? 10 : 1))

function normalizeHex(v: unknown) {
  const raw = String(v ?? '#000000').trim()
  let hex = raw.startsWith('#') ? raw.slice(1) : raw
  if (/^[0-9a-f]{3}$/i.test(hex))
    hex =
      hex
        .split('')
        .map((v) => v + v)
        .join('') + 'ff'
  else if (/^[0-9a-f]{4}$/i.test(hex))
    hex = hex
      .split('')
      .map((v) => v + v)
      .join('')
  else if (/^[0-9a-f]{6}$/i.test(hex)) hex = hex + 'ff'
  else if (/^[0-9a-f]{8}$/i.test(hex)) {
  } else hex = '000000ff'
  return '#' + hex.toLowerCase()
}

const full = computed(() => normalizeHex(color.value))
const base = computed(() => full.value.slice(0, 7))
const alphaPercent = computed(() => Math.round((parseInt(full.value.slice(7, 9), 16) / 255) * 100))

const hexInput = ref(base.value)
watch(base, (value) => {
  if (hexInput.value.trim().toLowerCase() !== value) hexInput.value = value
})

function commitHex() {
  const match = hexInput.value.trim().match(/^#?([0-9a-f]{6})$/i)
  if (match?.[1]) {
    color.value = '#' + match[1].toLowerCase() + full.value.slice(7, 9)
  } else {
    hexInput.value = base.value
  }
}

function onPicker(v: unknown) {
  if (typeof v !== 'string') return
  const next = normalizeHex(v)
  const pickerHasAlpha = /^#?[0-9a-f]{8}$/i.test(v.trim()) || /^#?[0-9a-f]{4}$/i.test(v.trim())
  color.value = pickerHasAlpha ? next : next.slice(0, 7) + full.value.slice(7, 9)
}

function setAlpha(value: unknown) {
  const asNumber = Math.max(0, Math.min(100, Math.round(Number(value))))
  if (!Number.isFinite(asNumber)) return
  color.value =
    full.value.slice(0, 7) +
    Math.round((asNumber / 100) * 255)
      .toString(16)
      .padStart(2, '0')
}

const chip = computed(() => ({ backgroundColor: full.value }))
</script>

<template>
  <UFieldGroup size="sm" color="neutral" variant="outline">
    <UPopover>
      <UButton color="neutral" variant="outline">
        <template #leading>
          <span :style="chip" class="size-4 rounded border border-default" />
        </template>
      </UButton>
      <template #content>
        <UColorPicker :model-value="full" class="p-2" @update:model-value="onPicker" />
      </template>
    </UPopover>
    <UInput
      v-model="hexInput"
      class="font-mono"
      maxlength="7"
      @blur="commitHex"
      @keydown.enter="commitHex"
    />
    <UInput
      class="w-32 text-center"
      :ui="{ trailingIcon: 'size-3' }"
      trailing-icon="i-pixelarticons-percent"
      :model-value="alphaPercent"
      type="number"
      :min="0"
      :max="100"
      @update:model-value="setAlpha"
      :step="currentStep"
      :step-snapping="false"
    />
  </UFieldGroup>
</template>
