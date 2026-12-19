import { Extension } from '@tiptap/core'
import type { Editor } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { readImage } from '~/composables/useAssets'

// Images live inline in the element's HTML as data URLs, and the whole project is
// JSON.stringify'd on every change (undo history, autosave). Cap the size so one
// phone photo doesn't turn every keystroke into megabytes of work.
const MAX_DIMENSION = 1600
// animated / vector formats would be ruined by re-encoding through a canvas
const KEEP_AS_IS = ['image/gif', 'image/svg+xml']

function downscale(src: string, w: number, h: number, type: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      const scale = MAX_DIMENSION / Math.max(w, h)
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(w * scale)
      canvas.height = Math.round(h * scale)
      const ctx = canvas.getContext('2d')
      if (!ctx) return resolve(null)
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      // keep jpeg as jpeg and png as png (transparency); anything else becomes webp
      const out = type === 'image/jpeg' || type === 'image/png' ? type : 'image/webp'
      resolve(canvas.toDataURL(out, 0.85))
    }
    img.onerror = () => resolve(null)
    img.src = src
  })
}

async function toImageAttrs(file: File) {
  const asset = await readImage(file)
  if (!asset) return null
  let src = asset.src
  if (Math.max(asset.width, asset.height) > MAX_DIMENSION && !KEEP_AS_IS.includes(file.type)) {
    const smaller = await downscale(asset.src, asset.width, asset.height, file.type)
    if (smaller && smaller.length < src.length) src = smaller
  }
  return { src, alt: asset.name }
}

/** Opens the native file picker right away (must be called from a user gesture). */
export function pickImageFile(): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.addEventListener('change', () => resolve(input.files?.[0] ?? null), { once: true })
    input.addEventListener('cancel', () => resolve(null), { once: true })
    input.click()
  })
}

/** Inserts an image at `pos`, or at the current selection when `pos` is omitted. */
export async function insertImageFile(editor: Editor, file: File, pos?: number) {
  const attrs = await toImageAttrs(file)
  if (!attrs || editor.isDestroyed) return false
  const chain = editor.chain().focus()
  const node = { type: 'image', attrs }
  return (pos === undefined ? chain.insertContent(node) : chain.insertContentAt(pos, node)).run()
}

/** Swaps the selected image's file in place; nothing changes if the picker is cancelled. */
export async function replaceSelectedImage(editor: Editor, file: File) {
  const attrs = await toImageAttrs(file)
  if (!attrs || editor.isDestroyed) return false
  return editor.chain().focus().updateAttributes('image', attrs).run()
}

const imageFiles = (list?: FileList | null) =>
  Array.from(list ?? []).filter((f) => f.type.startsWith('image/'))

async function insertAll(editor: Editor, files: File[], pos?: number) {
  for (const [i, file] of files.entries()) {
    await insertImageFile(editor, file, i === 0 ? pos : undefined)
  }
}

/** Lets images be pasted or dropped straight into the text, instead of the browser opening them. */
export const ImageFiles = Extension.create({
  name: 'imageFiles',
  addProseMirrorPlugins() {
    const editor = this.editor
    return [
      new Plugin({
        key: new PluginKey('imageFiles'),
        props: {
          handlePaste(_view, event) {
            const files = imageFiles(event.clipboardData?.files)
            // text copied together with an image (Word, web pages) keeps its normal paste
            if (!files.length || event.clipboardData?.getData('text/plain')) return false
            void insertAll(editor, files)
            return true
          },
          handleDrop(view, event, _slice, moved) {
            if (moved) return false
            const files = imageFiles(event.dataTransfer?.files)
            if (!files.length) return false
            event.preventDefault()
            const pos = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos
            void insertAll(editor, files, pos)
            return true
          },
        },
      }),
    ]
  },
})

export default ImageFiles
