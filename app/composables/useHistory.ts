import { ref } from 'vue'
import type { Project } from '~/types/project'

const restoring = ref(false)
const historyTimer = ref(undefined as number | undefined)

export function useHistory(getProject: () => Project, restore: (p: Project) => void) {
  const past = ref<string[]>([]),
    future = ref<string[]>([]),
    last = ref('')

  function checkpoint() {
    const now = JSON.stringify(getProject())
    if (now !== last.value) {
      past.value.push(last.value || now)
      if (past.value.length > 80) past.value.shift()
      last.value = now
      future.value = []
    }
  }

  function undo() {
    const current = JSON.stringify(getProject())
    const prev = past.value.pop()
    if (!prev) return
    future.value.push(current)
    restore(JSON.parse(prev))
    last.value = prev
  }

  function redo() {
    const current = JSON.stringify(getProject())
    const next = future.value.pop()
    if (!next) return
    past.value.push(current)
    restore(JSON.parse(next))
    last.value = next
  }

  function reset() {
    last.value = JSON.stringify(getProject())
    past.value = []
    future.value = []
  }
  return {
    undo,
    redo,
    checkpoint,
    reset,
    canUndo: () => past.value.length > 0,
    canRedo: () => future.value.length > 0,
    restoring,
    historyTimer,
  }
}
