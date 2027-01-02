import { useTheme } from '@/contexts/theme-context'
import { pickSettings, usePersonalizationStore } from '@/stores/personalization-store'
import { useMadeWidgetsStore } from '@/stores/made-widgets-store'
import {
  getVfsItemById,
  getVfsPlacements,
  restoreVfsPlacements,
  type VfsItem,
  type VfsPlacement,
} from '@/services/vfs'
import type { AgentLedgerSource, DesktopAgentConfig } from '@atom63/os63'
import type { OsSystemId } from '@atom63/os63/windowing'
import { useEffect, useMemo, useRef } from 'react'
import { think } from './model'
import { loadModelStatus, useModelStatus } from './model-status'
import { getAgentSuggestions } from './suggestions'
import { createWidgetTool } from './widget-tool'

const settingsLedger: AgentLedgerSource = {
  read: () => new Map(Object.entries(pickSettings(usePersonalizationStore.getState()))),
  write: values => usePersonalizationStore.setState(Object.fromEntries(values)),
}

/** Tells a widget the person used from one they did not. What it held goes at the next start, once it is off the desktop. */
const madeWidgetsLedger: AgentLedgerSource = {
  read: () => new Map(Object.entries(useMadeWidgetsStore.getState().specs)),
  write: () => {},
}

const listIds = ({ children = [] }: VfsItem): string[] =>
  children.flatMap(item => [item.id, ...listIds(item)])

/** Files and folders by where they are and what they are called. What is in them stays as it is. */
export const filesLedger: AgentLedgerSource = {
  // A new folder stays once the person has put something in it.
  getLinks: value => {
    const { folderId, name } = value as VfsPlacement
    const folder = getVfsItemById(folderId)?.children?.find(item => item.name === name)
    return folder ? listIds(folder) : []
  },
  isSame: (a, b) => {
    const [place, other] = [a, b] as (VfsPlacement | undefined)[]
    return place?.folderId === other?.folderId && place?.name === other?.name
  },
  read: getVfsPlacements,
  write: values => restoreVfsPlacements(values as Map<string, VfsPlacement | undefined>),
}

const THINK_NOTES = {
  off: undefined,
  on: 'For this, Claude reads what is on this desktop.',
  'used-up': 'Free requests are used up for today. The tasks above always work.',
}

/** What OS63 gives its agent. A model only thinks where the server turns it on, as it costs money. */
export function useAgentConfig(system: OsSystemId): DesktopAgentConfig {
  const mode = useTheme()
  const status = useModelStatus(state => state.status)
  useEffect(() => {
    void loadModelStatus()
    // The next day may have begun in a tab that stayed open.
    const reload = () => {
      if (!document.hidden && useModelStatus.getState().status === 'used-up') void loadModelStatus()
    }
    document.addEventListener('visibilitychange', reload)
    return () => document.removeEventListener('visibilitychange', reload)
  }, [])
  // A task outlives a change of mode, and the setter of an old render ignores the mode it was made in.
  const modeRef = useRef(mode)
  useEffect(() => {
    modeRef.current = mode
  }, [mode])

  return useMemo(() => {
    const modeLedger: AgentLedgerSource = {
      read: () => new Map([['mode', modeRef.current.theme]]),
      write: values =>
        modeRef.current.setTheme(values.get('mode') as ReturnType<typeof useTheme>['theme']),
    }
    return {
      ledger: [settingsLedger, modeLedger, madeWidgetsLedger, filesLedger],
      suggestions: getAgentSuggestions(system),
      think: status === 'on' ? think : undefined,
      thinkNote: THINK_NOTES[status],
      tools: hands => [createWidgetTool(hands)],
    }
  }, [status, system])
}
