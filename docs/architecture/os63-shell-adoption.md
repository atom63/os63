# OS63 Shell Adoption Notes

External desktop implementations are useful references for mature shell
behavior, but OS63 should keep its package-first shape. We adopt portable shell
policies and primitives, not a monolithic app shell.

## Direction

OS63 is the shared OS package. `apps/web`
should consume OS behavior through package exports, while app-specific content,
settings, and data fetching stay in the app layer.

Adopt external shell patterns when they make OS63 more coherent as an
operating-system surface:

- Behavior policies over scattered component checks.
- Primitive chrome over app-specific one-offs.
- Typed shell events over ad hoc cross-component calls.
- Persisted user intent over purely in-memory desktop state.
- Motion policies over per-component timing guesses.

Avoid adopting patterns when they would collapse package boundaries, couple app
data to the shell, or replace existing Atom63 theme and icon systems.

## Adopted

### App Registry Split

App definitions are split into lightweight metadata and component bindings.

- `apps/web/src/config/apps.metadata.ts`
- `apps/web/src/config/app-components.tsx`
- `apps/web/src/config/apps.ts`

This keeps app metadata cheap to scan and lets app components lazy-load behind a
stable registry shape. Intent points such as dock hover/focus and Spotlight
focus can prefetch app chunks without pulling the whole app tree into the shell.

The metadata layer also exposes app identity helpers:

- `appIds`
- `appNames`
- `isAppId()`
- `resolveAppId()`
- `getAppMetadata()`

String launch points should resolve app IDs through this layer before touching
component bindings. This keeps OS63's app metadata colocated with its
window/session defaults while preserving a lightweight registry surface.

### Route Launch Registry

Direct app routes now resolve through the app registry before launching windows.

- `apps/web/src/config/app-route-launch.ts`
- `apps/web/src/routes/$appId.tsx`
- `apps/web/src/components/os63-desktop-shell.tsx`

The resolver accepts single-segment app URLs such as `/settings`, `/finder`, and
`/notes`. Unknown or nested paths do not launch anything. The desktop shell
waits for OS63 app registration before launching, then focuses an existing
window for the requested app instead of opening duplicates during React Strict
Mode remounts.

Route launches can also carry allowlisted serializable props for restore-safe
content apps:

- `/preview?src=/documents/manual.pdf&title=Manual`
- `/preview?images=/wallpaper/a.webp&images=/wallpaper/b.webp&initialIndex=1`
- `/mdx-viewer?markdownUrl=/finder/documents/hello-world.md&title=Hello%20World`

Unknown params are ignored. Required content identifiers such as `src`,
`images`, and `markdownUrl` must be present before the resolver returns a launch
request.

Friendly content aliases share the same resolver:

- `/docs/hello-world` launches `mdx-viewer` with
  `/finder/documents/hello-world.md`
- `/work/case-study` launches `mdx-viewer` with
  `/content/work/case-study.mdx`

Alias slugs are intentionally restricted to lowercase alphanumeric, `_`, and
`-` so routes cannot smuggle arbitrary paths into app launch props.

### Window Behavior Policy

Window and desktop metrics are centralized instead of hardcoded inside each
interaction.

- `packages/os63/src/windowing/core/constants/layout.ts`
- `packages/os63/src/windowing/core/window-behavior.ts`
- `packages/os63/src/windowing/core/mount-policy.ts`

`getWindowBehaviorInsets()` provides OS-aware insets for title bar, dock,
taskbar, and safe-area bottom. Drag, resize, overview, and drawer code can clamp
or position against this policy instead of raw viewport edges.

`shouldMountWindow()` makes mount behavior explicit. Normal desktop rendering and
overview rendering can now make different decisions without hiding that behavior
inside `WindowFrame`.

### Launch Origin

Launchers now pass source rectangles into the window model.

- `packages/os63/src/windowing/core/launch-origin.ts`
- `packages/os63/src/windowing/core/types.ts`
- desktop items and dock launchers
- `packages/os63/src/windowing/components/window/window-frame.tsx`

This gives open, restore, minimize, and overview animations a stable spatial
source. It also keeps the source of the launch explicit: desktop, dock, command,
or system.

### Recents

The window manager tracks recent apps and recent documents.

- `packages/os63/src/windowing/components/window/stores/window-manager.tsx`
- `packages/os63/src/windowing/components/window/stores/window-manager-recents.ts`
- `packages/os63/src/windowing/core/recent-documents.ts`

Recent apps are reconstructed from registered app metadata. Recent documents keep
only document launch data, not app-local data objects. Spotlight and dock
menus consume these entries through package helpers.

Recents now persist through `localStorage`, with dates restored as `Date`
instances at load time.

### Dock Pinning

Dock pin state is now user-editable and persisted.

- `packages/os63/src/components/desktop/dock/dock.tsx`
- `packages/os63/src/components/desktop/dock/context-menu/`
- `packages/os63/src/windowing/components/window/stores/window-manager-recents.ts`

Registered app defaults still provide the initial dock, but the user can keep an
unpinned running app in the dock or remove a pinned app. The window manager owns
the persisted pin state so dock UI stays declarative.

### Session Restore

Window session restore is opt-in at the app registry level.

- `packages/os63/src/windowing/core/types.ts`
- `apps/web/src/config/apps.metadata.ts`
- `packages/os63/src/windowing/components/window/stores/window-session-persistence.ts`
- `packages/os63/src/windowing/components/window/stores/window-manager.tsx`
- `packages/os63/src/windowing/components/window/stores/window-drawer-store.ts`

Apps declare `session.restore` and optionally `session.getLaunchProps`. The
window manager only persists windows whose app opts in and can provide
serializable launch props. Restored windows rebuild their React content from the
registered app component plus those props, never from persisted component state.

The session snapshot currently stores:

- window id, app id, title, position, size, z-index, and state
- minimized state
- focused window id
- restore/snap metadata used by window geometry
- desktop-scoped drawer state

Fullscreen is treated as transient and restores as `normal`.

### Window Overview And Switcher

OS63 now has package-level primitives for window overview and keyboard switching.

- `packages/os63/src/windowing/components/window/window-overview.tsx`
- `packages/os63/src/windowing/components/window/window-switcher.tsx`
- `packages/os63/src/windowing/components/window/hooks/use-window-keyboard.ts`

Overview is Mission Control on a Mac and Task View on Windows. It is reachable through F3,
Spotlight, the system menu or the taskbar, and package window APIs. `core/window-overview-layout.ts`
spreads the windows without overlap at one scale. `openOverview(appId)` shows the windows of one app.
The switcher supports Cmd/Ctrl+Tab and same-app cycling with Cmd/Ctrl+Backquote.

### Window Drawer

`WindowDrawer` is now a package primitive for panels attached to a host window or
the desktop.

- `packages/os63/src/windowing/components/window/window-drawer.tsx`
- `packages/os63/src/windowing/components/window/stores/window-drawer-store.ts`
- `stories/os63/window-drawer.stories.tsx`
- `apps/web/src/os/apps/finder/finder-app.tsx`

The primitive supports `window` and `desktop` scope, side placement, backdrop
dismissal, header/content/footer slots, and one-open-drawer-per-scope state.

Finder uses it for an Inspector drawer. Finder selection was made optionally
controlled so the app can drive the inspector while grid/list views still work on
their own.

### Theme Behavior Metadata

OS theme behavior is now explicit metadata.

- `packages/os63/src/windowing/core/theme-behavior.ts`
- `packages/os63/src/provider.tsx`
- `packages/os63/src/components/desktop/desktop.tsx`

The current policy covers:

- control side
- title bar density
- dock presence
- drawer variant
- window radius family

The provider accepts the active UI theme from app personalization and exposes
`themeBehavior` to package consumers. Desktop also reflects this with data
attributes so CSS and future primitives can key off OS theme behavior without
duplicating app-store lookups.

### Typed Window Events

Shell lifecycle events now have a typed event bus.

- `packages/os63/src/windowing/components/window/stores/window-manager.tsx`
- `packages/os63/src/windowing/components/window/stores/window-drawer-store.ts`

Covered events:

- `window:open`
- `window:close`
- `window:focus`
- `window:minimize`
- `window:state`
- `overview:open`
- `overview:close`
- `drawer:open`
- `drawer:close`

This is intentionally small. It is for shell coordination and instrumentation,
not for app data flow.

### Storage Policy

OS63 package persistence now goes through a shared storage policy.

- `packages/os63/src/core/storage.ts`
- `packages/os63/src/provider.tsx`
- desktop item persistence
- window position persistence
- recent app/document persistence
- dock pin persistence
- window session persistence

The policy creates namespaced, versioned keys such as `os63:window-session:v1`
and honors `Os63Provider`'s `storageKeyPrefix` for host apps that need isolated
storage. Loaders still read legacy keys such as `os63-window-session-v1`,
`os63-window-recents-v1`, `os63-dock-pins-v1`, `os63-desktop-items`, and
`atom63-os-window-positions` so existing desktop state migrates forward on the
next save.

Refresh/reset controls now clear only OS63-owned shell buckets through
`clearOs63ShellStorage()`:

- desktop layout and widget/icon placement
- window positions and saved window session
- recent apps, recent documents, and dock pins

They do not call `localStorage.clear()`. Host app personalization, auth, content
caches, analytics, and unrelated browser storage stay intact.

### App And Window Preview Metadata

Apps can now describe how their launch props should appear across OS surfaces.

- `packages/os63/src/windowing/core/types.ts`
- `packages/os63/src/windowing/core/window-preview.ts`
- `apps/web/src/config/apps.metadata.ts`
- window manager launch and restore
- window overview, switcher, dock window menus, and Spotlight recents

The app registry accepts a `preview` contract with optional title, subtitle,
icon, and thumbnail resolvers. `resolveAppPreview()` and
`resolveWindowPreview()` centralize the fallback order so OS surfaces do not
need to know whether a window came from `/preview`, `/docs/:slug`,
or a plain app launch.

Document, markdown, and image windows now derive their visible title from
restore-safe launch props. Preview windows can also expose a thumbnail for
overview cards. The persisted session still stores serializable props; labels
are recomputed from registry metadata on launch and restore.

### Transition Policy

Window transition timing now has a shared policy.

- `packages/os63/src/windowing/core/window-transitions.ts`
- `packages/os63/src/windowing/components/window/window-frame.tsx`
- `packages/os63/src/windowing/components/window/window-overview.tsx`

The policy provides the shared OS easing curve, fast/medium timings, and layout
spring. The goal is consistent spatial behavior across window surfaces without
hardcoding the same timing in every primitive.

## Boundaries

Keep in OS63:

- shell primitives
- desktop/window policies
- window lifecycle state
- app registry shape
- launch/focus/minimize/overview/drawer events
- theme behavior metadata
- generic recents and dock pinning
- serializable window session restore
- storage key policy and migrations

Keep in apps:

- app content and fetching
- user-facing settings screens
- wallpaper assets and personalization store
- document-specific data models

Avoid:

- copying an all-in-one `WindowFrame`
- mixing sounds, vibration, app data, sync, and shell primitives
- replacing Atom63 icons with image-based theme icon resolution
- pulling app-specific API, realtime, or AI stacks into the OS package

## Next Candidates

1. Drawer system polish
   - Use `themeBehavior.drawerVariant` as the default visual treatment.
   - Add size presets and a focus-management story.

2. Window event consumers
   - Add optional analytics/debug subscribers.
   - Add Storybook examples showing shell events without coupling to the app.

4. Overview preview quality
   - Replace placeholder preview cards with richer app-provided preview metadata.
   - Keep the fallback generic and cheap.

5. Session controls
   - Add Settings or debug actions for restoring the previous session, clearing
     saved sessions, and showing restore-safe apps.
