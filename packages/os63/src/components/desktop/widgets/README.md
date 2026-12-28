# Desktop widget host

How OS63 holds widgets: the desktop, the gallery that adds them, the panel that shows them all, and the lazy loading and
drag and drop between them. How a widget looks lives in `@os63/widgets` and the `@atom63/ui-react/widgets` foundation.

## Layout

```
widgets/
  editing.ts        Whether the widgets are being edited: the gallery is up and the windows stand aside
  gallery/          Every widget at each size: a click adds it, a drag puts it where it is dropped
  column/           Every widget at its default size, for the menu bar clock, the taskbar and phones
  runtime/          Lazy loading, error isolation and the size of a widget on the desktop
  dnd/              The drag context the gallery and the desktop grid share
```

`items/widgets/desktop-widget.tsx` is one widget on the desktop. The whole tile drags, its context menu sizes and
removes it, and while editing a button removes it too.

Widgets registered by the app come from `@atom63/os63/widgets`, and are listed in the order they were registered.
