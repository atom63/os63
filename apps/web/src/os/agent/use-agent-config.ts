import { useTheme } from '@/contexts/theme-context'
import { pickSettings, usePersonalizationStore } from '@/stores/personalization-store'
import { useMadeWidgetsStore } from '@/stores/made-widgets-store'
import type { AgentLedgerSource, DesktopAgentConfig } from '@atom63/os63'
import type { OsSystemId } from '@atom63/os63/windowing'
import { useEffect, useMemo, useRef } from 'react'
import { think } from './model'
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

/** What OS63 gives its agent. A model only thinks where the build turns it on, as it costs money. */
export function useAgentConfig(system: OsSystemId): DesktopAgentConfig {
  const mode = useTheme()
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
      ledger: [settingsLedger, modeLedger, madeWidgetsLedger],
      suggestions: getAgentSuggestions(system),
      think: import.meta.env.VITE_OS63_AGENT_MODEL === 'true' ? think : undefined,
      tools: hands => [createWidgetTool(hands)],
    }
  }, [system])
}
