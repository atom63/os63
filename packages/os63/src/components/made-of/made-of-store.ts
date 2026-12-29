import { create } from 'zustand'

interface MadeOfState {
  close: () => void
  /** Shows what this window is made of. */
  open: (windowId: string) => void
  windowId: string | null
}

export const useMadeOf = create<MadeOfState>()(set => ({
  close: () => set({ windowId: null }),
  open: windowId => set({ windowId }),
  windowId: null,
}))
