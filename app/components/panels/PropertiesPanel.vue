<!-- this is so yuck... soon soon soon we shall fix :') -->
<script setup lang="ts">
import { useKeyModifier } from '@vueuse/core'

import { useEditorStore } from '~/stores/editor'
import { useCanvas } from '~/composables/useCanvas'

const isShiftPressed = useKeyModifier('Shift')
const currentStep = computed(() => (isShiftPressed.value ? 10 : 1))

const store = useEditorStore()
const { zoom, zoomBy, fit } = useCanvas()
// must be a computed: reading store.selected once would snapshot the value
// at setup time and the panel would never react to selection changes
const el = computed(() => store.selected)
const page = computed(() => store.activePage)
const bp = computed(() => store.activeBreakpoint)
</script>

<template>
  <UDashboardSidebar
    side="right"
    resizable
    :min-size="12"
    :default-size="15"
    :max-size="20"
    :ui="{
      footer: 'border-t border-default px-2',
      header: 'px-2',
      body: 'px-2 gap-6',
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
    <template #header="{ collapsed }">
      <div class="flex gap-1 items-center">
        <UButton
          icon="i-pixelarticons-zoom-out"
          color="neutral"
          variant="soft"
          size="sm"
          title="Zoom out (Ctrl/Cmd −)"
          aria-label="Zoom out"
          @click="zoomBy(1 / 1.25)"
        />
        <span class="min-w-10 text-center text-xs text-muted">{{ Math.round(zoom * 100) }}%</span>
        <UButton
          icon="i-pixelarticons-zoom-in"
          color="neutral"
          variant="soft"
          size="sm"
          title="Zoom in (Ctrl/Cmd +)"
          aria-label="Zoom in"
          @click="zoomBy(1.25)"
        />
        <UButton
          icon="i-pixelarticons-expand"
          color="neutral"
          variant="soft"
          size="sm"
          title="Fit to screen (Ctrl/Cmd 0)"
          aria-label="Fit to screen"
          @click="fit"
        />
        <UColorModeButton size="sm" variant="soft" />
      </div>
    </template>

    <template #default="{ collapsed }">
      <template v-if="!el">
        <section class="flex flex-col gap-2">
          <div
            class="flex items-center justify-between text-xs font-bold uppercase text-neutral-500 tracking-wide"
          >
            Page settings
          </div>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Page name">
            <UInput v-model="page.name" size="sm" class="w-full" />
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Background">
            <ColorPicker v-model="page.background"></ColorPicker>
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Page behavior">
            <USelect
              v-model="page.pageType"
              :items="[
                { label: 'Fits screen', value: 'fit' },
                { label: 'Scrolling', value: 'scroll' },
              ]"
              value-key="value"
              label-key="label"
              size="sm"
              class="w-full"
            />
          </UFormField>
          <UFormField
            :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }"
            v-if="page.pageType === 'scroll'"
            label="Page height (px)"
          >
            <UInput
              v-model.number="page.height"
              type="number"
              min="1"
              size="sm"
              class="w-full"
              :step="currentStep"
              :step-snapping="false"
            />
          </UFormField>
          <p class="text-[10px] leading-normal text-muted mt-2">
            <template v-if="page.pageType === 'scroll'">
              Scrolling pages use this height in the editor and export; a fold line marks the
              {{ bp.height }}px viewport.
            </template>
            <template v-else>
              Fits screen locks the page to the breakpoint viewport height.
            </template>
          </p>
          <UButton
            color="error"
            variant="soft"
            block
            label="Delete page"
            icon="i-pixelarticons-trash"
            :disabled="store.project.pages.length <= 1"
            @click="store.removePage(page.id)"
          />
        </section>
        <section class="flex flex-col gap-2">
          <div
            class="flex items-center justify-between text-xs font-bold uppercase text-neutral-500 tracking-wide"
          >
            Breakpoint
          </div>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Name">
            <UInput v-model="bp.name" size="sm" class="w-full" />
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Minimum width">
            <UInput
              v-model.number="bp.min"
              type="number"
              :step="currentStep"
              :step-snapping="false"
              size="sm"
              class="w-full"
            />
          </UFormField>
          <div class="grid grid-cols-2 gap-2">
            <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Width">
              <UInput
                v-model.number="bp.width"
                type="number"
                :step="currentStep"
                :step-snapping="false"
                size="sm"
                class="w-full"
              />
            </UFormField>
            <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Height">
              <UInput
                v-model.number="bp.height"
                type="number"
                :step="currentStep"
                :step-snapping="false"
                size="sm"
                class="w-full"
              />
            </UFormField>
          </div>
          <p class="text-[10px] leading-normal text-muted mt-2">
            Layouts are edited independently at each breakpoint. Measurements are percentages of the
            page.
          </p>
          <UButton
            color="error"
            variant="soft"
            block
            label="Delete breakpoint"
            icon="i-pixelarticons-trash"
            :disabled="store.project.breakpoints.length <= 1"
            @click="store.removeBreakpoint(bp.id)"
          />
        </section>
      </template>
      <template v-else>
        <section class="flex flex-col gap-2">
          <div
            class="flex items-center justify-between text-xs font-bold uppercase text-neutral-500 tracking-wide"
          >
            {{ el.type }} properties
          </div>
          <p v-if="store.selectedIds.length > 1" class="text-[10px] leading-normal text-muted mt-2">
            {{ store.selectedIds.length }} elements selected — editing the last one.
          </p>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Name">
            <UInput v-model="el.name" size="sm" class="w-full" />
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Parent frame">
            <USelect
              :model-value="el.parentId || null"
              :items="[
                { label: 'Page', value: null },
                ...store.elements
                  .filter(
                    (x) =>
                      x.type === 'frame' &&
                      x.id !== store.selectedId &&
                      !store.isDescendantOf(x.id, store.selectedId || ''),
                  )
                  .map((f) => ({ label: f.name, value: f.id })),
              ]"
              value-key="value"
              label-key="label"
              size="sm"
              class="w-full"
              @update:model-value="
                (v: string | null) => {
                  if (el) store.reparent(el.id, v || null)
                }
              "
            />
          </UFormField>
        </section>
        <section class="flex flex-col gap-2">
          <div
            class="flex items-center justify-between text-xs font-bold uppercase text-neutral-500 tracking-wide"
          >
            Layout
            <span class="text-muted">{{ bp.name }}</span>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <UFormField
              :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }"
              v-for="axis in el.type === 'shape' || el.type === 'frame'
                ? ['x', 'y', 'w', 'h']
                : ['x', 'y', 'w']"
              :key="axis"
              :label="axis.toUpperCase()"
            >
              <UFieldGroup>
                <UInput
                  v-model.number="store.layout(el)[axis as 'x' | 'y' | 'w' | 'h']"
                  type="number"
                  :step="currentStep"
                  :step-snapping="false"
                  size="xs"
                  class="flex-1"
                  :disabled="
                    (axis === 'x' || axis === 'y') && store.layout(el).position === 'static'
                  "
                />
                <USelect
                  v-model="store.layout(el)[('u' + axis) as 'ux' | 'uy' | 'uw' | 'uh']"
                  :items="['%', 'px']"
                  size="xs"
                  :ui="{
                    trailingIcon: 'size-2.5',
                    itemTrailingIcon: 'size-2.5',
                    item: 'items-center',
                    base: 'gap-0 pe-3 dark:text-neutral-500',
                  }"
                  class="w-12"
                />
              </UFieldGroup>
            </UFormField>
          </div>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Position">
            <USelect
              v-model="store.layout(el).position"
              :items="['absolute', 'relative', 'static', 'fixed']"
              size="sm"
              class="w-full"
            />
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Layer order">
            <UInput
              v-model.number="store.layout(el).z"
              type="number"
              :step="currentStep"
              :step-snapping="false"
              size="sm"
              class="w-full"
            />
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" class="flex items-center">
            <UCheckbox v-model="store.layout(el).hidden" label="Hide at this breakpoint" />
          </UFormField>
        </section>
        <section v-if="el.type === 'text'" class="flex flex-col gap-2">
          <div
            class="flex items-center justify-between text-xs font-bold uppercase text-neutral-500 tracking-wide"
          >
            Typography
          </div>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Text">
            <UTextarea v-model="el.text" :rows="4" size="sm" class="w-full" />
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Font">
            <FontPicker v-model="el.font" />
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Size">
            <UFieldGroup class="w-full">
              <UInput
                v-model.number="store.layout(el).fontSize"
                type="number"
                step=".1"
                size="sm"
                class="w-full"
              />
              <USelect
                class="w-20"
                v-model="store.layout(el).fontSizeUnit"
                :items="['cqw', 'px']"
                size="sm"
              />
            </UFieldGroup>
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Color">
            <ColorPicker v-model="el.color"></ColorPicker>
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Alignment">
            <USelect
              v-model="el.align"
              :items="['left', 'center', 'right']"
              size="sm"
              class="w-full"
            />
          </UFormField>
        </section>
        <section v-if="el.type === 'richtext'" class="flex flex-col gap-2">
          <div
            class="flex items-center justify-between text-xs font-bold uppercase text-neutral-500 tracking-wide"
          >
            Base Typography
            <span class="text-muted">{{ bp.name }}</span>
          </div>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Base size">
            <UFieldGroup class="w-full">
              <UInput
                v-model.number="store.layout(el).fontSize"
                type="number"
                step=".1"
                min=".1"
                size="sm"
                class="w-full"
              />
              <USelect
                class="w-20"
                v-model="store.layout(el).fontSizeUnit"
                :items="['cqw', 'px']"
                size="sm"
              />
            </UFieldGroup>
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Color">
            <ColorPicker v-model="el.color"></ColorPicker>
          </UFormField>
          <p class="text-[10px] leading-normal text-muted mt-2">
            Body text uses this size; headings scale from it. Set separately for each breakpoint.
          </p>
          <PanelsRichTextStylesEditor v-model="el.richTextStyles" />
        </section>
        <section v-if="el.type === 'shape' || el.type === 'frame'" class="flex flex-col gap-2">
          <div
            class="flex items-center justify-between text-xs font-bold uppercase text-neutral-500 tracking-wide"
          >
            Appearance
          </div>
          <UFormField
            :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }"
            v-if="el.type === 'shape'"
            label="Shape"
          >
            <USelect
              v-model="el.shape"
              :items="[
                { label: 'Rectangle', value: 'rect' },
                { label: 'Ellipse', value: 'ellipse' },
              ]"
              value-key="value"
              label-key="label"
              size="sm"
              class="w-full"
            />
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Fill">
            <ColorPicker v-model="el.fill"></ColorPicker>
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Stroke">
            <ColorPicker v-model="el.stroke"></ColorPicker>
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Stroke width">
            <UInput
              v-model.number="el.strokeWidth"
              type="number"
              :step="currentStep"
              :step-snapping="false"
              size="sm"
              class="w-full"
            />
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Corner radius">
            <UInput
              v-model.number="el.radius"
              type="number"
              :step="currentStep"
              :step-snapping="false"
              size="sm"
              class="w-full"
            />
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Opacity">
            <input
              v-model.number="el.opacity"
              type="range"
              min="0"
              max="1"
              step=".05"
              class="w-full accent-pink-500"
            />
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Shadow">
            <USelect
              v-model="el.shadow"
              :items="[
                { label: 'None', value: 'none' },
                { label: 'Soft', value: 'soft' },
                { label: 'Hard', value: 'hard' },
              ]"
              value-key="value"
              label-key="label"
              size="sm"
              class="w-full"
            />
          </UFormField>
          <template v-if="el.type === 'frame'">
            <UFormField
              :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }"
              class="flex items-center"
            >
              <UCheckbox v-model="el.clip" label="Clip children" />
            </UFormField>
            <UFormField
              :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }"
              class="flex items-center"
            >
              <UCheckbox v-model="store.layout(el).autoLayout" label="Auto layout" />
            </UFormField>
            <template v-if="store.layout(el).autoLayout">
              <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Direction">
                <USelect
                  v-model="store.layout(el).direction"
                  :items="['row', 'column']"
                  size="sm"
                  class="w-full"
                />
              </UFormField>
              <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Gap (%)">
                <UInput
                  v-model.number="store.layout(el).gap"
                  type="number"
                  :step="currentStep"
                  :step-snapping="false"
                  size="sm"
                  class="w-full"
                />
              </UFormField>
              <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Padding (%)">
                <UInput
                  v-model.number="store.layout(el).padding"
                  type="number"
                  :step="currentStep"
                  :step-snapping="false"
                  size="sm"
                  class="w-full"
                />
              </UFormField>
              <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Align">
                <USelect
                  v-model="store.layout(el).align"
                  :items="[
                    { label: 'Start', value: 'flex-start' },
                    { label: 'Center', value: 'center' },
                    { label: 'End', value: 'flex-end' },
                    { label: 'Stretch', value: 'stretch' },
                  ]"
                  value-key="value"
                  label-key="label"
                  size="sm"
                  class="w-full"
                />
              </UFormField>
              <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Justify">
                <USelect
                  v-model="store.layout(el).justify"
                  :items="[
                    { label: 'Start', value: 'flex-start' },
                    { label: 'Center', value: 'center' },
                    { label: 'End', value: 'flex-end' },
                    { label: 'Space between', value: 'space-between' },
                    { label: 'Space around', value: 'space-around' },
                  ]"
                  value-key="value"
                  label-key="label"
                  size="sm"
                  class="w-full"
                />
              </UFormField>
            </template>
          </template>
        </section>
        <section v-if="el.type === 'image'" class="flex flex-col gap-2">
          <div
            class="flex items-center justify-between text-xs font-bold uppercase text-neutral-500 tracking-wide"
          >
            Image accessibility
          </div>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Alt text">
            <UInput v-model="el.alt" placeholder="Describe this image" size="sm" class="w-full" />
          </UFormField>
        </section>
        <section class="flex flex-col gap-2">
          <div
            class="flex items-center justify-between text-xs font-bold uppercase text-neutral-500 tracking-wide"
          >
            Links & motion
          </div>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="URL">
            <UInput v-model="el.href" placeholder="https://..." size="sm" class="w-full" />
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Link to page">
            <USelect
              v-model="el.pageLink"
              :items="[
                { label: 'None', value: null },
                ...store.project.pages.map((pg) => ({ label: pg.name, value: pg.id })),
              ]"
              value-key="value"
              label-key="label"
              size="sm"
              class="w-full"
            />
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Animation">
            <USelect
              v-model="el.animation"
              :items="[
                { label: 'None', value: null },
                { label: 'Spring', value: 'spring' },
                { label: 'Lift', value: 'lift' },
                { label: 'Float', value: 'float' },
                { label: 'Wiggle', value: 'wiggle' },
                { label: 'Fade in', value: 'fade' },
              ]"
              value-key="value"
              label-key="label"
              size="sm"
              class="w-full"
            />
          </UFormField>
          <p class="text-[10px] leading-normal text-muted mt-2">
            Animations play in Preview and exported sites.
          </p>
        </section>
        <section class="flex flex-col gap-2">
          <div
            class="flex items-center justify-between text-xs font-bold uppercase text-neutral-500 tracking-wide"
          >
            Hover
          </div>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Scale">
            <UInput
              v-model.number="el.hover.s"
              type="number"
              :step="currentStep"
              :step-snapping="false"
              placeholder="1.2"
              size="sm"
              class="w-full"
            />
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Rotate °">
            <UInput
              v-model.number="el.hover.r"
              type="number"
              :step="currentStep"
              :step-snapping="false"
              placeholder="6"
              size="sm"
              class="w-full"
            />
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Opacity">
            <UInput
              v-model.number="el.hover.o"
              type="number"
              :step="currentStep"
              :step-snapping="false"
              min="0"
              max="1"
              placeholder="0.7"
              size="sm"
              class="w-full"
            />
          </UFormField>
          <UFormField :ui="{ label: 'text-xs', labelWrapper: 'gap-0.5' }" label="Easing">
            <USelect
              v-model="el.hover.e"
              :items="[
                { label: 'Ease', value: 'ease' },
                { label: 'Spring', value: 'spring' },
              ]"
              value-key="value"
              label-key="label"
              size="sm"
              class="w-full"
            />
          </UFormField>
          <p class="text-[10px] leading-normal text-muted mt-2">
            Applied on hover in Preview and exported sites.
          </p>
        </section>
        <section class="flex flex-col gap-2">
          <div
            class="flex items-center justify-between text-xs font-bold uppercase text-neutral-500 tracking-wide"
          >
            Custom CSS
          </div>
          <UTextarea
            v-model="el.customCss"
            :rows="4"
            size="sm"
            class="w-full font-mono"
            placeholder="filter: drop-shadow(...); transform: rotate(3deg);"
          />
          <p class="text-[10px] leading-normal text-muted mt-2">Applied at every breakpoint.</p>
        </section>
        <UButton
          color="error"
          variant="soft"
          block
          label="Delete element"
          icon="i-pixelarticons-trash"
          @click="store.removeElement(el.id)"
        />
      </template>
    </template>
  </UDashboardSidebar>
</template>
