import { readImage } from '~/composables/useAssets'
import { useEditorStore } from '~/stores/editor'
import { clearProjectFromDb, saveProjectToDb } from '~/composables/useProjectStorage'
import type { Project } from '~/types/project'

export function useProjectFiles(checkpoint: () => void, resetHistory: () => void) {
  const store = useEditorStore()
  const toast = useToast()

  async function uploadFiles(files: FileList | File[] | null) {
    if (!files?.length) return

    checkpoint()

    for (const file of Array.from(files)) {
      const asset = await readImage(file)
      if (asset) store.addAsset(asset)
    }

    toast.add({
      title: 'Images added',
      icon: 'i-pixelarticons-image',
    })
  }

  function saveFile() {
    const blob = new Blob([JSON.stringify(store.project, null, 2)], { type: 'application/json' })

    download('collage-project.json', blob)

    toast.add({
      title: 'Project saved',
      icon: 'i-pixelarticons-save',
    })
  }

  async function openFile(file?: File) {
    if (!file) return

    try {
      const project = JSON.parse(await file.text()) as Project

      if (!project.pages || !project.breakpoints) {
        throw new Error('Invalid project')
      }

      store.setProject(project)
      resetHistory()
      await saveProjectToDb(store.project)

      toast.add({
        title: 'Project opened',
        icon: 'i-pixelarticons-file',
      })
    } catch {
      toast.add({
        title: 'Could not open that project file',
        icon: 'i-pixelarticons-square-alert',
      })
    }
  }

  async function newProject() {
    if (
      !window.confirm(
        'Start a new project? Your current project will be cleared from this browser.',
      )
    )
      return

    store.newProject()
    resetHistory()

    await clearProjectFromDb()
    await saveProjectToDb(store.project)

    toast.add({
      title: 'New project started',
      icon: 'i-pixelarticons-file-plus',
    })
  }

  return {
    uploadFiles,
    saveFile,
    openFile,
    newProject,
  }
}

export function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = name
  link.click()

  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
