import { create } from 'zustand'
import { createOs63Storage } from '../core/storage'

export interface TaskbarSettings {
  /** The taskbar slides away until the pointer reaches the edge of the screen. */
  autoHides: boolean
  showsSearch: boolean
  showsTaskView: boolean
  showsWidgets: boolean
}

const DEFAULT_SETTINGS: TaskbarSettings = {
  autoHides: false,
  showsSearch: true,
  showsTaskView: true,
  showsWidgets: true,
}

const storage = createOs63Storage<Partial<TaskbarSettings>>('taskbar', { version: 1 })

/** What is saved may be from another version, or damaged. */
function readSettings(): TaskbarSettings {
  const saved: Partial<TaskbarSettings> = storage.read() ?? {}
  const pick = (key: keyof TaskbarSettings) =>
    typeof saved[key] === 'boolean' ? saved[key] : DEFAULT_SETTINGS[key]
  return {
    autoHides: pick('autoHides'),
    showsSearch: pick('showsSearch'),
    showsTaskView: pick('showsTaskView'),
    showsWidgets: pick('showsWidgets'),
  }
}

/** What is on the taskbar of a Windows desktop and how it behaves. The Dock has settings of its own. */
export const useTaskbarSettings = create<TaskbarSettings>()(readSettings)

export function changeTaskbarSettings(change: Partial<TaskbarSettings>): void {
  useTaskbarSettings.setState(change)
  storage.write(useTaskbarSettings.getState())
}

export const clearTaskbarSettings = () => storage.remove()
