import { create } from 'zustand'

interface WindowAlertState {
  /** The windows that wait for an answer to a question. */
  windowIds: readonly string[]
}

/** While a window waits for an answer, its keys and the shortcuts of its menus are off. */
export const useWindowAlerts = create<WindowAlertState>()(() => ({ windowIds: [] }))

/** Marks a window as waiting. Returns what takes the mark off again. */
export function holdWindow(windowId: string): () => void {
  useWindowAlerts.setState(({ windowIds }) => ({ windowIds: [...windowIds, windowId] }))
  return () =>
    useWindowAlerts.setState(({ windowIds }) => {
      const index = windowIds.indexOf(windowId)
      return { windowIds: windowIds.filter((_, position) => position !== index) }
    })
}
