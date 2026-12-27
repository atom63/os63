# OS63 Widget Adapters

This folder contains OS63 host adapters for shared widget views.

Reusable visual UI belongs in `@os63/widgets` (on the `@atom63/ui-react/widgets` foundation). The OS63 app should keep only host-specific concerns here:

- API fetching and query keys
- localStorage or app state
- icon selection and host actions
- desktop sizing defaults in the registry
- OS-only wrapper behavior

## Runtime Contract

Widget registry types come from `@atom63/os63/widgets`:

```ts
import type { WidgetDefinition } from "@atom63/os63/widgets";
```

Do not redefine `WidgetDefinition` in app code. Lazy components should resolve to `React.ComponentType<{ size?: WidgetSize }>`.

## Shared View Pattern

Use package views and primitives:

```tsx
import { WeatherView, normalizeOpenMeteoWeather } from "@os63/widgets/weather";
import { WidgetCard, WidgetCardContent } from "@atom63/ui-react/widgets/primitives";
```

Put a pure API-to-view mapper in `packages/widgets/src/<widget>/data.ts` and keep the fetch hook here.

## Verification

Run these after changing widgets:

```bash
pnpm --filter @os63/widgets test
pnpm --filter @atom63/os63 test
pnpm check:guards
```
