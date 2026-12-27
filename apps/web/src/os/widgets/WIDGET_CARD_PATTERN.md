# Widget Card Pattern

Widget card primitives live in `@atom63/ui-react/widgets/primitives`.

Use them inside reusable package views when the card is part of the visual widget itself. App adapters should import package views, prepare data, and return the view.

```tsx
import { WidgetCard, WidgetCardContent, WidgetCardHeader, WidgetCardTitle } from "@atom63/ui-react/widgets/primitives";

export function ExampleView() {
	return (
		<WidgetCard>
			<WidgetCardHeader>
				<WidgetCardTitle>Example</WidgetCardTitle>
			</WidgetCardHeader>
			<WidgetCardContent>Content</WidgetCardContent>
		</WidgetCard>
	);
}
```

Keep these rules:

- Use `@os63/widgets` for shared visual UI, view types, fixtures, and pure mappers.
- Use `@atom63/os63/widgets` for desktop widget runtime and registry types.
- Keep API fetching, localStorage, and OS-only behavior in `apps/web/src/os/widgets`.
- Add or update Storybook coverage under `stories/os63` for every shared widget view.
- Run `pnpm check:guards` after changing the boundary.
