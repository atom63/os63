/**
 * Lazy-loads app widget adapters into desktop, catalog, dashboard, and agent surfaces.
 *
 * Styling lives in `@atom63/ui-react/widgets` (content, runtime fallback, host chrome).
 * This module owns only host runtime wiring.
 */

import { WidgetHostLoadingShell } from '@atom63/ui-react/widgets/runtime'
import { type ReactNode, Suspense } from 'react'
import type { WidgetDefinition } from '../../../../widgets/types'
import { ErrorBoundary } from '../../../error-boundary'
import type { WidgetSize } from '../../items/types'
import { WidgetComponentLoader } from './component-loader'

/** Error-isolated, lazily loaded widget adapter. */
export function WidgetHostPreview({
  fallback,
  size,
  widgetDef,
  widgetId,
}: {
  fallback?: ReactNode
  size: WidgetSize
  widgetDef: WidgetDefinition | undefined
  widgetId: string
}) {
  if (!widgetDef) {
    return null
  }
  return (
    <div className="size-full min-h-0">
      <ErrorBoundary level="widget" widgetSize={size}>
        <Suspense fallback={fallback ?? <WidgetHostLoadingShell size={size} />}>
          <WidgetComponentLoader size={size} widgetDef={widgetDef} widgetId={widgetId} />
        </Suspense>
      </ErrorBoundary>
    </div>
  )
}
