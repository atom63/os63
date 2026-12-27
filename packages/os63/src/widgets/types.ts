import type { ComponentType } from 'react'
import type { WidgetSize } from '../core/desktop-item-types'

export interface WidgetProps {
  size: WidgetSize
}

type WidgetComponent = ComponentType<WidgetProps>
type WidgetComponentLoader = () => Promise<WidgetComponent>

/** Distinguishes a self-fetching component widget from a data-driven content card. */
type WidgetKind = 'component' | 'content'

export interface WidgetDefinition {
  component: WidgetComponentLoader
  defaultSize: WidgetSize
  /** Whether this widget is available from OS63 desktop add/catalog surfaces. */
  desktopWidget?: boolean
  /** For content-kind widgets: which ContentView layout to render. */
  defaultVariant?: string
  description: string
  id: string
  keywords: string[]
  /** Defaults to 'component' when omitted. */
  kind?: WidgetKind
  name: string
  supportedSizes: readonly WidgetSize[]
}
