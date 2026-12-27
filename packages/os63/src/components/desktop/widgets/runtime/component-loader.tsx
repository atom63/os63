import { type ComponentType, use } from 'react'
import type { WidgetDefinition, WidgetProps } from '../../../../widgets/types'
import type { WidgetSize } from '../../items/types'

const widgetPromiseCache = new Map<string, Promise<ComponentType<WidgetProps>>>()
const widgetResolvedCache = new Map<string, ComponentType<WidgetProps>>()

export function WidgetComponentLoader({
  size,
  widgetDef,
  widgetId,
}: {
  size: WidgetSize
  widgetDef: WidgetDefinition
  widgetId: string
}) {
  const cached = widgetResolvedCache.get(widgetId)
  if (cached) {
    const Comp = cached
    return <Comp size={size} />
  }

  const existing = widgetPromiseCache.get(widgetId)
  const promise =
    existing ??
    (() => {
      const p = widgetDef.component().then((Comp: ComponentType<WidgetProps>) => {
        widgetResolvedCache.set(widgetId, Comp)
        return Comp
      })
      widgetPromiseCache.set(widgetId, p)
      return p
    })()

  const Comp = use(promise)
  return <Comp size={size} />
}
