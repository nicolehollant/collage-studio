import { onMounted, onBeforeUnmount } from 'vue'
import type { Ref } from 'vue'
import type { useEditorStore } from '~/stores/editor'

type EditorStore = ReturnType<typeof useEditorStore>

interface Options {
  store: EditorStore
  space: Ref<boolean>
  zoomBy: (factor: number) => void
  fit: () => void
  undo: () => void
  redo: () => void
  checkpoint: () => void
}

export function useEditorKeyboard({ store, space, zoomBy, fit, undo, redo, checkpoint }: Options) {
  function deleteSelection() {
    if (!store.selectedIds.length) return

    checkpoint()
    ;[...store.selectedIds].forEach((id) => store.removeElement(id))
  }

  defineShortcuts({
    enter: () => store.selectChild(),
    shift_enter: () => store.selectParent(),

    tab: () => store.selectSibling(1),
    shift_tab: () => store.selectSibling(-1),

    escape: () => store.clearSelection(),

    meta_a: () => store.selectAll(),

    meta_z: undo,
    meta_shift_z: redo,
    meta_y: redo,

    meta_0: fit,
    'meta_=': () => zoomBy(1.25),

    delete: deleteSelection,
    backspace: deleteSelection,
  })

  function onKeyDown(event: KeyboardEvent) {
    if (event.code !== 'Space') return

    const target = event.target as HTMLElement
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable) return

    event.preventDefault()
    space.value = true
  }

  function onKeyUp(event: KeyboardEvent) {
    if (event.code === 'Space') space.value = false
  }

  function onBlur() {
    space.value = false
  }

  onMounted(() => {
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    window.removeEventListener('blur', onBlur)
  })
}
