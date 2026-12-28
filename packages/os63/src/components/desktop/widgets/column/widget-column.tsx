import { Button } from '@atom63/ui-react'
import { WidgetViewport } from '@atom63/ui-react/widgets'
import { useIsMobile } from '../../../../core/hooks/use-mobile'
import { getAllWidgets, isDesktopWidget } from '../../../../widgets/registry'
import { WIDGET_COLUMN_CLASS } from '../sizes'
import { useWidgetEditing } from '../editing'
import { WidgetHostPreview } from '../runtime/host-preview'

/** Every widget at its own size, small ones in pairs, ready to use. */
export function WidgetColumn() {
  const { start } = useWidgetEditing()
  const isMobile = useIsMobile()

  return (
    <div className="flex flex-wrap gap-2" data-slot="os-widget-column">
      {getAllWidgets()
        .filter(isDesktopWidget)
        .map(definition => (
          <div className={WIDGET_COLUMN_CLASS[definition.defaultSize]} key={definition.id}>
            <WidgetViewport className="size-full" size={definition.defaultSize}>
              <WidgetHostPreview
                size={definition.defaultSize}
                widgetDef={definition}
                widgetId={definition.id}
              />
            </WidgetViewport>
          </div>
        ))}
      {/* A phone has no desktop to put them on. */}
      {!isMobile && (
        <Button
          className="mt-item mx-auto"
          onClick={start}
          shape="round"
          size="sm"
          variant="raised"
        >
          Edit Widgets…
        </Button>
      )}
    </div>
  )
}
