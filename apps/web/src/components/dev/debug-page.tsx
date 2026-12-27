import { usePersonalizationStore } from '@/stores/personalization-store'
import { DebugSettings } from '@atom63/dev'
import '@atom63/dev/styles.css'

/** The preferences panel's Debug page. Loaded when the panel opens. */
export default function DebugPage() {
  const debugMode = usePersonalizationStore(state => state.debugMode)
  const setDebugMode = usePersonalizationStore(state => state.setDebugMode)

  return <DebugSettings onOutlinesChange={setDebugMode} outlines={debugMode} />
}
