import { useMadeWidgetsStore } from '@/stores/made-widgets-store'
import { ComposedWidgetView } from '@os63/widgets'
import type { WidgetProps } from './types'

/** The component of one widget that was made on this desktop. */
export function createMadeWidget(id: string) {
  return function MadeWidget({ size }: WidgetProps) {
    const spec = useMadeWidgetsStore(state => state.specs[id])
    const drawnCount = useMadeWidgetsStore(state => state.drawn[id])
    const toggleItem = useMadeWidgetsStore(state => state.toggleItem)
    return spec ? (
      <ComposedWidgetView
        drawnCount={drawnCount}
        onToggle={item => toggleItem(id, item)}
        size={size}
        spec={spec}
      />
    ) : null
  }
}
