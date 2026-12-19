import type { Ref } from 'vue'
import { useEditorStore } from '~/stores/editor'
import type { EditorElement } from '~/types/project'

type Options = {
  editingId: Ref<string | null>
  startEditing: (id: string) => void
  consumeLastDrag: (id: string) => boolean
  handMode: MaybeRefOrGetter<boolean>
}

export function useElementSelection({
  editingId,
  startEditing,
  consumeLastDrag,
  handMode,
}: Options) {
  const store = useEditorStore()

  function getElement(id: string) {
    return store.elements.find((el) => el.id === id)
  }

  // Click: top-level parent
  // Cmd/Ctrl + click: exact element
  // Shift + click: add/remove
  function onElementClick(e: MouseEvent, id: string) {
    const hit = getElement(id)
    if (!hit) return

    if (consumeLastDrag(id)) {
      store.selectSingle(id)
      return
    }

    const mod = e.metaKey || e.ctrlKey
    const target = mod ? id : store.topLevelAncestor(id)?.id || id

    if (e.shiftKey) {
      store.toggleInSelection(target)
    } else {
      store.selectSingle(target)
    }
  }

  // Double-click: enter one nesting level or edit rich text.
  function onElementDblClick(e: MouseEvent, id: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return

    const hit = getElement(id)
    if (!hit) return

    if (hit.type === 'richtext') {
      startEditing(id)
      return
    }

    const current = store.selected ? getElement(store.selected.id) : null

    // Double-clicking the selected frame enters its last visible child.
    if (current?.id === hit.id) {
      const children = store.elements.filter((el) => el.parentId === hit.id && store.isVisible(el))

      const last = children[children.length - 1]
      if (last) store.selectSingle(last.id)
      return
    }

    // Find the direct child of the current selection on the path to the hit.
    let node: EditorElement | null = hit
    const seen = new Set<string>()

    while (node && !seen.has(node.id)) {
      seen.add(node.id)

      if (node.parentId === current?.id) {
        store.selectSingle(node.id)
        return
      }

      node = node.parentId ? getElement(node.parentId) || null : null
    }

    store.selectSingle(store.topLevelAncestor(id)?.id || id)
  }

  function selectBlank() {
    if (!editingId.value && !handMode) {
      store.clearSelection()
    }
  }

  return {
    onElementClick,
    onElementDblClick,
    selectBlank,
  }
}
