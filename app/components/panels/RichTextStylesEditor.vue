<script setup lang="ts">
import type { RichTextBlockStyle, RichTextBlockType, RichTextStyles } from '~/types/project'

import { DEFAULT_RICH_TEXT_STYLES } from '~/utils/richTextStyles'

const styles = defineModel<RichTextStyles>({ default: () => ({}) })

const blocks: { label: string; value: RichTextBlockType }[] = [
  { label: 'Paragraph', value: 'paragraph' },
  { label: 'Heading 1', value: 'h1' },
  { label: 'Heading 2', value: 'h2' },
  { label: 'Heading 3', value: 'h3' },
  { label: 'Heading 4', value: 'h4' },
  { label: 'Blockquote', value: 'blockquote' },
  { label: 'Lists', value: 'list' },
]

const activeBlock = ref<RichTextBlockType>('paragraph')

const activeStyle = computed<RichTextBlockStyle>(() => ({
  ...DEFAULT_RICH_TEXT_STYLES[activeBlock.value],
  ...styles.value[activeBlock.value],
}))

function update<K extends keyof RichTextBlockStyle>(
  key: K,
  value: RichTextBlockStyle[K] | undefined,
) {
  const next = { ...styles.value }
  const blockStyle = { ...(next[activeBlock.value] || {}) }

  if (value === undefined || value === '') {
    delete blockStyle[key]
  } else {
    blockStyle[key] = value
  }

  next[activeBlock.value] = blockStyle
  styles.value = next
}

function resetBlock() {
  const next = { ...styles.value }
  delete next[activeBlock.value]
  styles.value = next
}
</script>

<template>
  <section class="flex flex-col gap-2">
    <div class="text-xs font-bold uppercase text-neutral-500 tracking-wide">Rich Text styles</div>

    <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Block type">
      <USelect
        v-model="activeBlock"
        :items="blocks"
        value-key="value"
        label-key="label"
        size="sm"
        class="w-full"
      />
    </UFormField>

    <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Font">
      <FontPicker
        :model-value="activeStyle.fontFamily || ''"
        @update:model-value="update('fontFamily', $event || undefined)"
      ></FontPicker>
    </UFormField>

    <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" class="w-full" label="Size">
      <UFieldGroup class="w-full">
        <UInput
          :model-value="activeStyle.fontSize ?? 1"
          type="number"
          min="1"
          size="sm"
          class="w-full"
          @update:model-value="update('fontSize', !$event ? undefined : Number($event))"
        />
        <USelect
          :model-value="activeStyle.fontSizeUnit || 'em'"
          :items="[
            { label: 'px', value: 'px' },
            { label: 'em', value: 'em' },
            { label: 'cqw', value: 'cqw' },
          ]"
          value-key="value"
          label-key="label"
          size="sm"
          class="w-24"
          @update:model-value="update('fontSizeUnit', $event as 'px' | 'em' | 'cqw')"
        />
      </UFieldGroup>
    </UFormField>
    <div class="grid grid-cols-2 gap-2">
      <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Weight">
        <USelect
          :model-value="activeStyle.fontWeight ?? null"
          :items="[
            { label: 'Inherit', value: null },
            { label: 'Normal', value: 400 },
            { label: 'Medium', value: 500 },
            { label: 'Semibold', value: 600 },
            { label: 'Bold', value: 700 },
          ]"
          value-key="value"
          label-key="label"
          size="sm"
          class="w-full"
          @update:model-value="update('fontWeight', !$event ? undefined : Number($event))"
        />
      </UFormField>
      <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Line height">
        <UInput
          :model-value="activeStyle.lineHeight ?? 1"
          type="number"
          min="0.5"
          step="0.1"
          placeholder="Inherit"
          size="sm"
          class="w-full"
          @update:model-value="update('lineHeight', !$event ? 0 : Number($event))"
        />
      </UFormField>
    </div>

    <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Color">
      <ColorPicker
        :model-value="activeStyle.color || '#000000'"
        @update:model-value="update('color', $event)"
      />
    </UFormField>

    <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Alignment">
      <USelect
        :model-value="activeStyle.textAlign || null"
        :items="[
          { label: 'Inherit', value: null },
          { label: 'Left', value: 'left' },
          { label: 'Center', value: 'center' },
          { label: 'Right', value: 'right' },
          { label: 'Justify', value: 'justify' },
        ]"
        value-key="value"
        label-key="label"
        size="sm"
        class="w-full"
        @update:model-value="
          update('textAlign', ($event as 'left' | 'center' | 'right' | 'justify') || 'left')
        "
      />
    </UFormField>

    <div class="flex items-end">
      <UButton
        color="neutral"
        variant="soft"
        size="sm"
        block
        label="Reset block"
        @click="resetBlock"
      />
    </div>

    <p class="text-[10px] leading-normal text-muted mt-2">
      Changes apply to every matching block in this Rich Text element. Leave a field blank to
      inherit its normal style.
    </p>
  </section>
</template>
