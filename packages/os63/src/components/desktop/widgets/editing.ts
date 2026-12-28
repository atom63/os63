import { createContext, useContext } from 'react'

export interface WidgetEditing {
  /** The gallery is up, the windows are out of the way and each widget can be taken off. */
  isEditing: boolean
  start: () => void
  stop: () => void
}

const noop = () => {}

export const WidgetEditingContext = createContext<WidgetEditing>({
  isEditing: false,
  start: noop,
  stop: noop,
})

export function useWidgetEditing(): WidgetEditing {
  return useContext(WidgetEditingContext)
}
