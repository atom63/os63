# Widget implementation guide

Use this guide when you add or change a widget. `src/sticky-note/` is the smallest example, `src/weather/` one that loads
data.

## 1. Files

```text
packages/widgets/src/example/
├── types.ts               data passed to the view, whatever its source
├── example-view.tsx       presentation, sizes and async states
├── example-view.test.tsx
└── index.ts
```

Add its metadata to `src/widget-catalog.ts`, its loading shape to `src/skeleton/layouts.ts`, and its exports to
`src/index.ts`, `package.json` and `tsup.config.ts`. Fetching, storage and desktop placement stay in the app.

## 2. Separate content from the hosted view

Build two layers:

```tsx
export function ExampleContent({ data }: { data: ExampleData }) {
  return <div>{/* composition only; no WidgetCard */}</div>
}

export function ExampleView({
  data,
  size,
}: {
  data: ExampleData
  size: WidgetSize
}) {
  return (
    <WidgetHostedShell contentKey={size} data-widget-kind="example" size={size}>
      <ExampleContent data={data} />
    </WidgetHostedShell>
  )
}
```

`*Content` is chrome-less and reads the active footprint from
`useWidgetSurfaceSize()` when its composition depends on size. `*View` owns the
widget surface, header, responsive composition, and full-widget states.

The host renders `*View`; it must not wrap `*Content` in local look-alike chrome.
One shared view prevents OS63, Storybook, and agent surfaces from
drifting.

`WidgetHostedShell` does not add body padding unless it is rendering a footer.
Children must provide their own inset with `WidgetCardContent`, `WidgetBlock`, or
widget-unit styles. Add `flex-1` when content pins an item to the bottom.

## 3. Design all three footprints

Every widget supports:

| Size | Grid footprint | Purpose |
| --- | --- | --- |
| `small` | 1x1 | Complete, smallest legible composition |
| `medium` | 2x1 | Wider composition or additional context |
| `large` | 2x2 | Full composition and richer detail |

The 1x1 view is not a placeholder, icon-only fallback, or clipped large view. It
must communicate the widget's primary value and expose its primary recovery or
interaction path.

Choose a default size based on the composition that best represents the widget,
not the smallest size it can technically render.

Use the widget size, never the page viewport, to change composition:

```tsx
const size = useWidgetSurfaceSize() ?? 'small'

if (size === 'small') return <ExampleSmall data={data} />
if (size === 'medium') return <ExampleMedium data={data} />
return <ExampleLarge data={data} />
```

Never use `sm:`, `md:`, or other page breakpoints inside a widget. OS63 can show
a small widget inside a desktop-width viewport, so page breakpoints produce the
wrong control and type scale.

## 4. Follow the canonical scaling contract

Widget geometry has two coordinates:

- `256px` is the internal authoring coordinate.
- `188px` is the canonical OS63 presentation cell (100%).

`WidgetViewport` scales the complete canonical canvas for fluid hosts. Scaling
includes spacing, type, badges, media, and controls; it is not a reflow
breakpoint.

```tsx
<WidgetViewport className="size-full" size={size}>
  <ExampleView data={data} size={size} />
</WidgetViewport>
```

Use `WidgetViewport` once at a fluid host boundary, such as the OS63
widget gallery. Do not nest it inside a shared view. The OS63 desktop host already
publishes widget units and does not need another viewport.

Author widget geometry with the widget-unit utilities from
`@atom63/ui-react/widgets/tailwind.css`: `gap-wu-6`, `size-wu-20`, `text-wu-14/12` (the
modifier is a floor in CSS px). A value picked at runtime comes from a map of
whole class names, so Tailwind can see each one. Author content type with
`widgetTypeClass` from the shared type ramp (`WIDGET_TYPE_RAMP`) — pick a
role, not a raw Tailwind `text-*` size. Author face / body padding with
`widgetInsetClass(size, 'face' | 'body')` from `WIDGET_BODY_INSET` — pick the
mode, not a local `p-wu-10` or `px-3`:

| Role | Use for |
| --- | --- |
| `chrome` | Header identity (also on `WidgetCardTitle`) |
| `label` | Smallest supporting copy (stat keys, legends, zone tags) |
| `body` | Default reading copy |
| `name` | Handles / short identity (stepped) |
| `title` | Content headings (stepped) |
| `headline` | Featured content name (stepped) |
| `stat` | Mid-weight figures (stepped) |
| `display` / `display-compact` | Hero digits (unfloored) |

| Inset mode | Use for |
| --- | --- |
| `face` | Chrome-less full-face body (Weather, …) |
| `body` | Under `WidgetCardHeader` (Local Time, …) |

```tsx
<div className={cn(widgetInsetClass(size, 'face'), 'gap-wu-12')}>
  <p className={widgetTypeClass('body')}>...</p>
  <h3 className={widgetTypeClass('title', size)}>...</h3>
</div>
```

`WidgetCardContent` and footer-bearing `WidgetHostedShell` already apply
`widgetInsetClass(size, 'body')`. Do not stack a second `px-*` / `p-*` on top:
the inset sits in the `components` layer, so the utility wins and the body falls
out of line with its neighbours.

`'body'` mode sets the inline and bottom padding and deliberately **not** the
top. A body that needs a top inset adds it as `pt-wu-*`, so it scales with the
canvas like the rest.

Pass `size` from `useWidgetSurfaceSize() ?? 'small'` (or the view prop) when the
role is stepped. Override one property with a utility only for one-offs
(`leading-none`, `font-medium`, or `text-wu-64` for the GitHub total). Pair the
class with Tailwind for color, truncation, and layout — not for `text-*` /
`font-semibold` / `uppercase` when the ramp already sets them. Keep `text-wu-*`
out of a `cn()` call that also sets a text color: `tailwind-merge` takes it for
a color and drops the other one.

A tight `leading` override plus `line-clamp-*` shaves glyphs. `line-clamp`
implies `overflow: hidden` and clips at exactly `line-height × lines`, so any
leading below the font's own box cuts the last line's descenders — silently, at
every width, whether or not the clamp truncates anything. The open-source
headline lost 1.95px of every `@`, `/` and `y` this way. Keep the leading and
add `widgetClampReliefClass()`, which pads the clip box by the font's full
descent and hands the same space back to layout, so nothing moves:

```tsx
<span className={cn('line-clamp-4', widgetClampReliefClass())}>
  {project.name}
</span>
```

Use Tailwind for semantic layout and token-based colors. Use widget units for
geometry that must scale with the canvas. Do not hardcode a second scale with
CSS transforms, percentages, or host-specific pixel overrides.

## 5. Use shared surface and header primitives

Use `WidgetHostedShell`, `WidgetCard`, `WidgetCardHeader`,
`WidgetCardContent`, `WidgetBlock`, and `WidgetStateFeedback` instead of
recreating their layout.

Rules:

- The shared `*View` owns widget chrome.
- What the host draws over a widget, such as the button that removes it, stays outside the presentation canvas.
- Use semantic tokens such as `text-foreground`, `text-muted-foreground`,
  `border-border`, and the `--a63-widget-*` contract.
- Never hardcode theme colors or pixel border radii.
- Use the radius token scale (`rounded-md`, `rounded-lg`, and so on).
- Keep decorative layers `pointer-events-none`.
- A gallery tile must not clip widget elevation. Clip the widget face inside the
  surface primitive, not the host tile.

Headers use the shared footprint-aware padding and quiet uppercase label
treatment. Do not add local padding or type overrides to make one widget header
look right.

## 6. Implement every async state

Use the shared resolver and feedback surface:

```tsx
const STATE_COPY = widgetStateCopy({
  empty: 'No items yet',
  error: 'Unable to load items',
  loading: 'Loading items',
})

const feedbackState = resolveWidgetFeedbackState({
  error,
  isEmpty: data.items.length === 0,
  isLoading,
})

if (feedbackState) {
  return (
    <WidgetStateFeedback
      copy={STATE_COPY(feedbackState, error)}
      onRetry={onRetry}
      size={size}
      state={feedbackState}
    />
  )
}
```

Build the copy with `widgetStateCopy`, not a hand-rolled map. It is the single
shape, and it attaches the error's own message to the error state for you.

Resolver-backed feedback states:

- loading
- error
- empty, when the data shape can be empty

Render the state at the footprint it is actually in. A view whose settled
composition differs per size must not fall through to its largest branch for
loading, error and empty: the state would not fit a 1×1 tile. Likewise a
split composition should hand the whole canvas to the state rather than strand
it in one column beside an empty one.

Also implement and review these non-feedback cases:

- refreshing: use the separate `isRefreshing` prop; keep settled content mounted
  and show activity in the relevant control
- long content: exercise real wrapping, clamping, and truncation in the normal
  composition

`resolveWidgetFeedbackState` returns only `loading`, `error`, or `empty`.
Do not add `refreshing` or `long-content` keys to `WidgetStateCopy`.

Keep error titles short and actionable. Raw technical details belong in the
shared details popover, where they are selectable and copyable; do not render
long exception text in the widget body.

Keep the widget identity visible during loading and errors when the normal view
has a header. Do not swap the entire widget for unrelated fallback chrome.

## 7. Preserve physical interaction targets

Visible controls scale with the widget canvas. Their physical hit targets must
not shrink with it.

**The floor is 24x24 CSS px** — WCAG 2.2 SC 2.5.8 Target Size (Minimum), Level
AA, which is the bar this repo commits to. Every genuinely interactive control
must clear it at the smallest cell it can appear in, which is the OS63 `188px`
footprint, not the desktop reference.

**44x44 is the aim, not the floor.** That figure is SC 2.5.5 Target Size
(Enhanced), Level AAA. Reach for it on a widget's primary or standalone control
— a single retry, a lone shuffle, a profile link — using
`--widget-interaction-target`, which resolves to 44 physical px through the
host's presentation scale:

```tsx
<button className="relative size-8 before:absolute before:top-1/2 before:left-1/2 before:size-[var(--widget-interaction-target,44px)] before:-translate-x-1/2 before:-translate-y-1/2">
  ...
</button>
```

**Hit area, never rendered geometry.** `@atom63/styles` raises the shared
`--a63-control-min-target` from 24px to 44px on coarse pointers, and every
control recipe floors its rendered box with it
(`--button-height: max(control-height, min-target)`). That is right for page
chrome and wrong here: a tile is a fixed-proportion canvas, so an inflated
control does not gain room — it takes it from the composition, and one button
claims a quarter of a 188px cell on any phone. Every widget root
(`widgetSizeStyle`, `widgetUnitStyle`, `widgetPresentationStyle`) therefore pins
that floor back to 24 physical px, so a `@atom63/ui-react` control inside a
widget keeps its designed proportions on touch devices. Reach 44 through the hit
area above instead.

**Do not apply it blindly to a compact cluster.** Two expanded hit targets must
never overlap, and inside a 1x1 cell those two rules collide: the shared
collection controls sit 28px centre to centre in an 84px row, so three 44px
targets would need 132px and would overlap long before they fit. When a cluster
cannot take the enhanced target, keep each control at or above the 24px floor,
space them, and make sure the same action has a larger or equivalent path —
that is the SC 2.5.8 "equivalent" and "spacing" exception, used deliberately
rather than by omission.

Two things that are *not* controls, and must not be padded as if they were:

- Decorative badges: `aria-hidden`, `pointer-events-none` and not focusable.
- Links inside a sentence. Both target-size criteria exempt text whose size is
  limited by its line height.

Add `touch-manipulation`, preserve a visible neutral focus ring, and use
`active:scale-[0.96]` for press feedback.

Do not use margin utilities to space icons inside `Button`; its gap contract
owns icon-label spacing.

## 8. Wire the app

Create `apps/web/src/os/widgets/example-widget.tsx`. It binds the app's data to the shared view and passes `size`. Register
it in `apps/web/src/config/widget-registry.ts`:

```tsx
{
  ...widgetCatalog.example,
  component: () =>
    import('@/os/widgets/example-widget').then(module => module.ExampleWidget),
  desktopWidget: true,
}
```

## 9. Stories, tests and checks

Create `apps/storybook/stories/os63/example.stories.tsx` with `Sizes` (`WidgetSizes`), `ResizeTransition`
(`WidgetResizePlayground`) and a story for each state it has, on fixed data. Add it to `widget-visual-audit.stories.tsx`.

Test the value shown at each size, the loading, error, empty and retry states, long content, and that every control clears
the 24px floor at the 188px cell. Then run `pnpm check` and look at the widget in light and dark mode.
