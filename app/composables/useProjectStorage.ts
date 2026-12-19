import { onBeforeUnmount, onMounted, watch } from 'vue'
import { useEditorStore } from '~/stores/editor'
import { useHistory } from '~/composables/useHistory'
import type { Project } from '~/types/project'

const DB_NAME = 'collage-studio'
const STORE = 'projects'
const AUTOSAVE_KEY = 'autosave'
const LS_KEY = 'collage-studio-project'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function saveProjectToDb(project: Project) {
  try {
    const db = await openDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).put(project, AUTOSAVE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  } catch {
    localStorage.setItem(LS_KEY, JSON.stringify(project))
  }
}

export async function loadProjectFromDb(): Promise<Project | null> {
  try {
    const db = await openDb()
    const value = await new Promise<Project | null>((resolve, reject) => {
      const req = db.transaction(STORE).objectStore(STORE).get(AUTOSAVE_KEY)
      req.onsuccess = () => resolve(req.result || null)
      req.onerror = () => reject(req.error)
    })
    db.close()
    if (value) return value
  } catch {
    // fall through to localStorage
  }
  try {
    const value = localStorage.getItem(LS_KEY)
    return value ? JSON.parse(value) : null
  } catch {
    return null
  }
}

export async function clearProjectFromDb() {
  try {
    const db = await openDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).delete(AUTOSAVE_KEY)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  } catch {
    // ignore and still clear localStorage below
  }
  try {
    localStorage.removeItem(LS_KEY)
  } catch {
    // ignore
  }
}

export function useProjectPersistence() {
  const store = useEditorStore()

  const {
    undo,
    redo,
    checkpoint,
    reset: resetHistory,
    restoring,
    historyTimer,
  } = useHistory(
    () => store.project,
    (project) => {
      restoring.value = true
      store.setProject(project)
      setTimeout(() => {
        restoring.value = false
      }, 0)
    },
  )

  let saveTimer: ReturnType<typeof setTimeout> | undefined

  function persistProject() {
    clearTimeout(saveTimer)
    void saveProjectToDb(store.project)
  }

  watch(
    () => store.project,
    () => {
      clearTimeout(saveTimer)
      saveTimer = setTimeout(() => {
        void saveProjectToDb(store.project)
      }, 300)
    },
    { deep: true },
  )

  watch(
    () => JSON.stringify(store.project),
    () => {
      if (restoring.value) return

      clearTimeout(historyTimer.value)
      historyTimer.value = setTimeout(checkpoint, 250)
    },
  )

  onMounted(async () => {
    const saved = await loadProjectFromDb()
    if (saved) store.setProject(saved)

    resetHistory()
  })

  onBeforeUnmount(() => {
    clearTimeout(saveTimer)
    clearTimeout(historyTimer.value)
    persistProject()
  })

  return {
    undo,
    redo,
    checkpoint,
    resetHistory,
    restoring,
  }
}
