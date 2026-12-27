# Widget host chrome

Shared drag handles, options buttons, and catalog source placeholders for OS63 widget hosts.

## Contract

| Export | Use in |
|--------|--------|
| `WidgetCatalogGrid` | Catalog panel grid layout |
| `WidgetCatalogTile` | Catalog tile shell (preview slot + drag handle + options slot) |
| `WidgetHostDragHandle` | Catalog + desktop live tiles |
| `WidgetHostOptionsButton` | Catalog + desktop context menus |
| `WidgetHostDragPlaceholder` | Catalog source tile while its live preview is being dragged |
| `shouldShowWidgetHostDesktopDragHandle` | Desktop runtime — mount handle (hidden during overlay clone) |
| `shouldShowWidgetHostDesktopOptions` | Desktop + catalog — hide menu while dragging |
| `getWidgetHostDesktopDragHandleVisible` | Desktop runtime — hover/focus/drag visibility |
| `getWidgetHostCatalogDragHandleVisible` | Catalog — hide handle while dragging |

## Geometry (do not fork)

- Drag handle hit target: `h-7 w-12`, bar pill `h-1 w-8`, positioned `absolute -top-2 left-1/2`
- Options button: `size-5` pill using `WIDGET_HOST_OPTIONS_PLACEMENT_CLASS` (`top-1.5 right-1.5`)
- Ghost handle bar: `WidgetHostDragHandleBar` from `widget-host-drag-handle-bar.tsx`

## Drift prevention

- Import host UI from `@os63/widgets/host` only — never duplicate handle/button markup in `packages/os63`.
- Desktop repositioning moves the mounted widget instance; do not restore placeholder or overlay clones there.
- Catalog source placeholders reuse `WIDGET_CARD_SURFACE_CLASS` from `@atom63/ui-react/widgets/primitives` — do not fork border/background tokens.
