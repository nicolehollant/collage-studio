import { onBeforeUnmount, onMounted } from 'vue'
import { useEditorStore } from '~/stores/editor'
import { buildLayerPayload, insertLayerPayload, parseLayerPayload } from '~/utils/layerClipboard'

/**
 * Copy / cut / paste for canvas layers, through the system clipboard.
 *
 * Uses the native copy/cut/paste events instead of navigator.clipboard, so there is no
 * permission prompt and it works from the keyboard and the browser's Edit menu. Anything
 * that is a text field or a contenteditable (including the rich text editor) keeps its own
 * normal copy/paste.
 */
export function useLayerClipboard(options: {
  /** snapshot for undo; called right before the document changes */
  checkpoint: () => void
  /** called when image files (e.g. a screenshot) are pasted instead of layers */
  addImages?: (files: File[]) => void
}) {
  const store = useEditorStore()
  const toast = useToast()

  // pasting the same thing repeatedly staggers each copy a little further
  let lastText = ''
  let pasteCount = 0

  function ignore(e: ClipboardEvent, needsNoTextSelection: boolean) {
    const t = e.target as HTMLElement | null
    if (t && (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable))
      return true
    if (document.querySelector('[role="dialog"]')) return true
    return needsNoTextSelection && !!window.getSelection()?.toString()
  }

  function onCopy(e: ClipboardEvent, cut = false) {
    if (ignore(e, true)) return
    const payload = buildLayerPayload(store)
    if (!payload || !e.clipboardData) return
    e.clipboardData.setData('text/plain', JSON.stringify(payload))
    e.preventDefault()
    lastText = ''
    pasteCount = 0
    const n = payload.sourceIds.length
    if (cut) {
      options.checkpoint()
      payload.sourceIds.forEach((id) => store.removeElement(id))
    } else {
      toast.add({
        title: `Copied ${n} layer${n === 1 ? '' : 's'}`,
        icon: 'i-pixelarticons-copy',
      })
    }
  }

  function onPaste(e: ClipboardEvent) {
    if (ignore(e, false)) return
    const text = e.clipboardData?.getData('text/plain') ?? ''
    const payload = parseLayerPayload(text)
    if (payload) {
      e.preventDefault()
      if (text !== lastText) {
        lastText = text
        pasteCount = 0
      }
      pasteCount++
      // the first paste stays put when the originals are gone (cut, or another page/project)
      const originalsHere = payload.sourceIds.some((id) => store.elements.some((x) => x.id === id))
      options.checkpoint()
      insertLayerPayload(store, payload, originalsHere ? pasteCount : pasteCount - 1)
      return
    }
    const images = Array.from(e.clipboardData?.files ?? []).filter((f) =>
      f.type.startsWith('image/'),
    )
    if (images.length && options.addImages) {
      e.preventDefault()
      options.addImages(images)
    }
  }

  const copyListener = (e: ClipboardEvent) => onCopy(e)
  const cutListener = (e: ClipboardEvent) => onCopy(e, true)

  onMounted(() => {
    document.addEventListener('copy', copyListener)
    document.addEventListener('cut', cutListener)
    document.addEventListener('paste', onPaste)
  })
  onBeforeUnmount(() => {
    document.removeEventListener('copy', copyListener)
    document.removeEventListener('cut', cutListener)
    document.removeEventListener('paste', onPaste)
  })
}
