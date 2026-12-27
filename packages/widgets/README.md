# @os63/widgets

Headless OS63 widget views: weather, location, local time and sticky note, with the widget host chrome.

The foundation (units and scale, the card, the loading, empty and error states, the hosted shell) is
[`@atom63/ui-react/widgets`](https://github.com/atom63/atom63-design-system/tree/main/packages/ui-react/src/widgets).
An app that renders these views imports `@atom63/ui-react/widgets.css` after the ui-react recipes.

This package renders. It does not fetch, store, place widgets on the desktop or draw window chrome; the app does.

| Path | Contents |
| --- | --- |
| `src/<widget>/` | One widget: its `*View`, types and pure normalizers, exported as `@os63/widgets/<widget>` |
| `src/foundation/host` | Drag handles, the catalog grid and tiles, exported as `@os63/widgets/host` |
| `src/skeleton` | Each widget's loading shape at every size |
| `src/widget-catalog.ts` | Each widget's name, description, keywords and sizes |
| `src/fixtures.tsx` | Fixed data for tests and Storybook |

Adding or changing a widget: [IMPLEMENTATION.md](./IMPLEMENTATION.md).
