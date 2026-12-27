import { Icons } from '@/lib/icons'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { useDebugReset } from '@atom63/dev'
import { Button } from '@atom63/ui-react'

/** The toolbar's Reset while the Debug page is open. Loaded with the page. */
export default function DebugPageReset() {
  const outlines = usePersonalizationStore(state => state.debugMode)
  const onOutlinesChange = usePersonalizationStore(state => state.setDebugMode)
  const { canReset, reset } = useDebugReset({ onOutlinesChange, outlines })

  return (
    <Button
      disabled={!canReset}
      onClick={reset}
      size="sm"
      type="button"
      tone="muted"
      variant="ghost"
    >
      <Icons.reset aria-hidden />
      Reset
    </Button>
  )
}
