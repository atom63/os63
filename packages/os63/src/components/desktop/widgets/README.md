# Desktop widget host

OS63 desktop widget **hosting** — catalog, lazy runtime, and drag-and-drop. Widget **appearance** lives in `@os63/widgets` and the `@atom63/ui-react/widgets` foundation.

## Layout

```
widgets/
  index.ts          Public barrel for desktop consumers
  catalog/          Taskbar widget picker (grid, reorder, add-to-desktop)
  runtime/          Lazy adapter loading (WidgetHostPreview)
  dnd/              Shared DnD context between catalog and desktop grid
```

## Boundaries

| Module | Owns |
|--------|------|
| `catalog/` | Registry filtering, catalog order, placement actions |
| `runtime/` | Suspense, error isolation, component loader cache |
| `dnd/` | Drag payload types, shared `DndContext` |
| `@atom63/ui-react/widgets/primitives` | Widget content card shell |
| `@atom63/ui-react/widgets/runtime` | Module-load fallback UI |
| `@os63/widgets/host` | Drag handles, options buttons, drag ghosts, catalog grid/tile |
| `items/widgets/desktop-widget.tsx` | Grid placement chrome, resize menu, motion |

## Imports

Prefer the public barrel:

```tsx
import { WidgetCatalog, WidgetDndProvider, WidgetHostPreview } from '../widgets'
```

Registry types and re-exports for app consumers: `@atom63/os63/widgets`.
