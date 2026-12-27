import { DEBUG_PANEL_SELECTOR } from './debug-settings'
import { HoverInspector } from './hover-inspector/hover-inspector'
import { PageOverlay } from './page-overlay/page-overlay'
import { useDebugTool } from './use-debug-tool'

/** Draws the debug tools that are on. Mount it while `useDevToolsOn` is true. */
export function DevTools() {
  const layout = useDebugTool('layout')
  const structure = useDebugTool('structure')
  const spacing = useDebugTool('spacing')
  const info = useDebugTool('info')

  return (
    <>
      {layout || structure ? (
        <PageOverlay ignore={DEBUG_PANEL_SELECTOR} layout={layout} structure={structure} />
      ) : null}
      {spacing || info ? (
        <HoverInspector ignore={DEBUG_PANEL_SELECTOR} info={info} spacing={spacing} />
      ) : null}
    </>
  )
}
