import { ref } from 'vue'
import JSZip from 'jszip'
import { useEditorStore } from '~/stores/editor'
import { generatePageHtml } from '~/utils/exportGenerator'
import { assetFileName, pageFileName } from '~/utils/pageFiles'

export function useProjectExport() {
  const store = useEditorStore()
  const toast = useToast()

  const code = ref('')
  const showCode = ref(false)

  function openCode() {
    const page = store.activePage
    if (!page) return

    code.value = generatePageHtml(store.project, page, true)
    showCode.value = true
  }

  async function copyCode() {
    await navigator.clipboard.writeText(code.value)
    toast.add({ title: 'Code copied', icon: 'i-pixelarticons-copy' })
  }

  async function exportZip() {
    const project = store.project
    const zip = new JSZip()
    const used = new Set<string>()

    for (const page of project.pages) {
      zip.file(pageFileName(project, page), generatePageHtml(project, page, true))

      for (const element of page.elements) {
        if (element.type !== 'image' || !element.src) continue

        const key = element.assetId || element.id
        if (used.has(key)) continue

        const asset = project.assets.find((a) => a.id === element.assetId)
        const src = asset?.src || element.src

        if (!src.startsWith('data:')) continue

        zip.file(`assets/${assetFileName(element)}`, src.split(',')[1], { base64: true })

        used.add(key)
      }
    }

    zip.file(
      'README.txt',
      'Unzip and upload the contents to your static hosting provider (Netlify, Vercel, or GitHub Pages).',
    )

    const blob = await zip.generateAsync({ type: 'blob' })
    download(`${slugify(project.title)}.zip`, blob)

    toast.add({ title: 'Export ready', icon: 'i-pixelarticons-upload' })
  }

  return {
    code,
    showCode,
    openCode,
    copyCode,
    exportZip,
  }
}
