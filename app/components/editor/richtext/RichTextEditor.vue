<script setup lang="ts">
import type { EditorCustomHandlers, EditorToolbarItem, EditorSuggestionMenuItem } from '@nuxt/ui'
import type { Editor } from '@tiptap/vue-3'
import {
  ImageFiles,
  pickImageFile,
  insertImageFile,
  replaceSelectedImage,
} from './EditorImageFiles'
import EditorLinkPopover from './EditorLinkPopover.vue'

// minimal structural type for the bubble menu's shouldShow args (avoids importing tiptap internals)
type ShouldShowArgs = {
  editor: Editor
  view: { hasFocus: () => boolean }
  state: { selection: { empty: boolean } }
}

const props = defineProps<{
  modelValue?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

// Hoisted so they keep a stable identity across renders. Fresh arrays/functions
// every render make the bubble menus re-register their plugin (flicker).
const extensions = [ImageFiles]
// Images are stored in the HTML as data: URLs. tiptap's Image extension refuses to parse those
// unless allowBase64 is on, so re-opening an element for editing silently dropped every image.
const imageOptions = { allowBase64: true }
const editorUi = { base: 'p-0 px-0 sm:px-0!', content: 'px-0 sm:px-0' }
// The bubble toolbars are teleported to <body>. By default tiptap appends them to the
// editor's parent, which here is inside the scaled canvas and an `overflow-auto` box,
// so the toolbar gets scaled with zoom and clipped, and focus moving into the portaled
// link popover can hide it.
const appendToBody = () => document.body
const toolbarUi = { root: 'z-50' }

const showTextToolbar = ({ editor, view, state }: ShouldShowArgs) => {
  if (editor.isActive('image')) return false
  return view.hasFocus() && !state.selection.empty
}
const showImageToolbar = ({ editor, view }: ShouldShowArgs) =>
  editor.isActive('image') && view.hasFocus()

const value = computed({
  get: () => props.modelValue || '',
  set: (v: string) => emit('update:modelValue', v),
})

const customHandlers = {
  // `imageUpload` opens the file picker immediately and inserts the chosen image.
  // (The picker has to open synchronously inside the click, so it is started here and the
  // insert happens when a file is picked; the returned chain is just an empty no-op.)
  imageUpload: {
    canExecute: (editor: Editor) => editor.isEditable,
    execute: (editor: Editor) => {
      void pickImageFile().then((file) => file && insertImageFile(editor, file))
      return editor.chain()
    },
    isActive: (editor: Editor) => editor.isActive('image'),
    isDisabled: undefined,
  },
} satisfies EditorCustomHandlers

const fixedToolbarItems = [
  [
    {
      kind: 'undo',
      icon: 'i-lucide-undo',
      tooltip: { text: 'Undo' },
    },
    {
      kind: 'redo',
      icon: 'i-lucide-redo',
      tooltip: { text: 'Redo' },
    },
  ],
  [
    {
      icon: 'i-lucide-heading',
      tooltip: { text: 'Headings' },
      content: { align: 'start' },
      items: [
        { kind: 'paragraph', icon: 'i-lucide-type', label: 'Paragraph' },
        { kind: 'heading', level: 1, icon: 'i-lucide-heading-1', label: 'Heading 1' },
        { kind: 'heading', level: 2, icon: 'i-lucide-heading-2', label: 'Heading 2' },
        { kind: 'heading', level: 3, icon: 'i-lucide-heading-3', label: 'Heading 3' },
      ],
    },
    {
      icon: 'i-lucide-list',
      tooltip: { text: 'Lists' },
      content: { align: 'start' },
      items: [
        { kind: 'bulletList', icon: 'i-lucide-list', label: 'Bullet List' },
        { kind: 'orderedList', icon: 'i-lucide-list-ordered', label: 'Ordered List' },
      ],
    },
    {
      kind: 'blockquote',
      icon: 'i-lucide-text-quote',
      tooltip: { text: 'Blockquote' },
    },
  ],
  [
    {
      kind: 'mark',
      mark: 'bold',
      icon: 'i-lucide-bold',
      tooltip: { text: 'Bold' },
    },
    {
      kind: 'mark',
      mark: 'italic',
      icon: 'i-lucide-italic',
      tooltip: { text: 'Italic' },
    },
    {
      kind: 'mark',
      mark: 'underline',
      icon: 'i-lucide-underline',
      tooltip: { text: 'Underline' },
    },
    {
      kind: 'mark',
      mark: 'strike',
      icon: 'i-lucide-strikethrough',
      tooltip: { text: 'Strikethrough' },
    },
    {
      kind: 'mark',
      mark: 'code',
      icon: 'i-lucide-code',
      tooltip: { text: 'Code' },
    },
  ],
  [
    {
      slot: 'link' as const,
      icon: 'i-lucide-link',
    },
    {
      kind: 'imageUpload',
      icon: 'i-lucide-image',
      tooltip: { text: 'Image' },
    },
  ],
] satisfies EditorToolbarItem<typeof customHandlers>[][]

const bubbleToolbarItems = [
  [
    {
      kind: 'mark',
      mark: 'bold',
      icon: 'i-lucide-bold',
      tooltip: { text: 'Bold' },
    },
    {
      kind: 'mark',
      mark: 'italic',
      icon: 'i-lucide-italic',
      tooltip: { text: 'Italic' },
    },
    {
      kind: 'mark',
      mark: 'underline',
      icon: 'i-lucide-underline',
      tooltip: { text: 'Underline' },
    },
    {
      kind: 'mark',
      mark: 'strike',
      icon: 'i-lucide-strikethrough',
      tooltip: { text: 'Strikethrough' },
    },
  ],
  [
    {
      slot: 'link' as const,
      icon: 'i-lucide-link',
    },
  ],
] satisfies EditorToolbarItem<typeof customHandlers>[][]

const imageToolbarItems = (editor: Editor): EditorToolbarItem[][] => [
  [
    {
      icon: 'i-lucide-download',
      to: editor.getAttributes('image').src,
      download: true,
      tooltip: { text: 'Download' },
    },
    {
      icon: 'i-lucide-refresh-cw',
      tooltip: { text: 'Replace' },
      // non-destructive: the current image stays until a new file is actually picked
      onClick: () => {
        void pickImageFile().then((file) => file && replaceSelectedImage(editor, file))
      },
    },
  ],
  [
    {
      icon: 'i-lucide-trash',
      tooltip: { text: 'Delete' },
      onClick: () => {
        editor.chain().focus().deleteSelection().run()
      },
    },
  ],
]

const suggestionItems = [
  [
    {
      type: 'label',
      label: 'Style',
    },
    { kind: 'paragraph', label: 'Paragraph', icon: 'i-lucide-type' },
    { kind: 'heading', level: 1, label: 'Heading 1', icon: 'i-lucide-heading-1' },
    { kind: 'heading', level: 2, label: 'Heading 2', icon: 'i-lucide-heading-2' },
    { kind: 'heading', level: 3, label: 'Heading 3', icon: 'i-lucide-heading-3' },
    { kind: 'bulletList', label: 'Bullet List', icon: 'i-lucide-list' },
    { kind: 'orderedList', label: 'Numbered List', icon: 'i-lucide-list-ordered' },
    { kind: 'blockquote', label: 'Blockquote', icon: 'i-lucide-text-quote' },
  ],
  [
    {
      type: 'label',
      label: 'Insert',
    },
    { kind: 'imageUpload', label: 'Image', icon: 'i-lucide-image' },
    { kind: 'horizontalRule', label: 'Horizontal Rule', icon: 'i-lucide-separator-horizontal' },
  ],
] satisfies EditorSuggestionMenuItem<typeof customHandlers>[][]
</script>

<template>
  <UEditor
    v-slot="{ editor }"
    v-model="value"
    content-type="html"
    autofocus="end"
    :extensions="extensions"
    :image="imageOptions"
    :handlers="customHandlers"
    placeholder="Write, type '/' for commands..."
    :ui="editorUi"
    class="rich-text-editor cursor-text w-full min-h-0"
  >
    <!-- fixed toolbar: docked under the app header (see #rich-text-toolbar-dock in pages/index.vue)
         instead of floating inside the scaled, clipped canvas element -->
    <Teleport to="#rich-text-toolbar-dock">
      <UEditorToolbar
        :editor="editor"
        :items="fixedToolbarItems"
        layout="fixed"
        :ui="{
          base: 'pointer-events-auto max-w-full overflow-x-auto bg-default border border-default rounded-lg shadow-md p-1',
        }"
      >
        <template #link>
          <EditorLinkPopover :editor="editor" />
        </template>
      </UEditorToolbar>
    </Teleport>
    <UEditorToolbar
      :editor="editor"
      :items="bubbleToolbarItems"
      layout="bubble"
      :should-show="showTextToolbar"
      :append-to="appendToBody"
      :ui="toolbarUi"
    >
      <template #link>
        <EditorLinkPopover :editor="editor" />
      </template>
    </UEditorToolbar>

    <UEditorToolbar
      :editor="editor"
      :items="imageToolbarItems(editor)"
      layout="bubble"
      :should-show="showImageToolbar"
      :append-to="appendToBody"
      :ui="toolbarUi"
    />

    <UEditorSuggestionMenu :editor="editor" :items="suggestionItems" />
  </UEditor>
</template>
