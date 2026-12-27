# OS63 Application Architecture

What OS63 is for, and which apps come first, is in [INTENT.md](../INTENT.md). This page is about how apps fit the
shell. The catalog is first-party and curated; there is no community applet store.

The app architecture should borrow ryOS's mature desktop ideas while preserving
Atom63's package-first boundaries:

- `packages/os63` owns reusable shell primitives, windowing, desktop behavior,
  widgets, and app contracts.
- `apps/web` owns the first-party app catalog, app metadata, lazy component
  bindings, app-specific stores, content, and product decisions.
- `packages/ui`, `packages/tokens`, and `packages/theme` continue to own shared
  UI primitives and token contracts.

The theme system is already an Atom63 strength. Application architecture should
depend on the existing OS system, UI theme, icon theme, and token contracts
instead of importing ryOS's exact theme model.

## ryOS Reference

ryOS is useful as a reference because it treats apps as part of a full desktop
system rather than isolated panels. Its public docs describe a browser desktop
with 25 built-in apps, a virtual file system, Zustand state, IndexedDB and
localStorage persistence, API-backed AI/media/realtime features, and multiple OS
themes.

Relevant references:

- [ryOS overview](https://os.ryo.lu/docs/overview)
- [ryOS apps](https://os.ryo.lu/docs/apps)
- [ryOS application framework](https://os.ryo.lu/docs/application-framework)

The portable lessons for OS63 are app registry discipline, lazy app loading,
multi-window app lifecycle, launch props, window constraints, recent documents,
per-window command hooks, app readiness, and a richer local document substrate.

## Current OS63 Baseline

The OS63 app registry already has the right foundation:

- `apps/web/src/config/apps.metadata.ts` defines lightweight app metadata and
  serializable launch props.
- `apps/web/src/config/app-components.tsx` binds metadata to lazy app
  components and prefetch helpers.
- `apps/web/src/config/apps.ts` exports full `AppDefinition[]` values for the
  provider.
- `packages/os63/src/windowing/core/types.ts` defines the shared
  `AppDefinition` and `AppProps` contract.
- `packages/os63/src/windowing/components/window/stores/window-manager.tsx`
  owns registration, launch, focus, session restore, recents, and window state.
- `apps/web/src/config/app-route-launch.ts` resolves direct app routes and
  content aliases into app launches.

This should stay the center of the system. The next evolution is not a new app
manager. It is a stronger first-party catalog model layered onto the existing
contract.

## App Registry Contract

Every first-party OS63 app should have a lightweight metadata entry and a lazy
component binding.

The metadata entry is the app's system identity:

- `id`: stable app id used by routes, windows, recents, and storage.
- `name`: display name for dock, app center, command palette, and windows.
- `description`: one-line system description.
- `icon`: Atom63 icon token or React node.
- `category`: system, creative, media, tool, game, utility, or content.
- `defaultSize`, `minSize`, `maxSize`: window sizing policy.
- `defaultPosition`: center, cascade, or explicit desktop position.
- `isSingleton`: whether only one instance can run.
- `isPinned`: whether the app starts in the dock.
- `session`: whether windows restore and which launch props are serializable.
- `preview`: title, subtitle, thumbnail, and icon derivation for recents.
- `permissions`: app capability declarations, such as camera, microphone,
  audio-output, storage, network, ai, or files.
- `version` and `author`: optional metadata for About/App Center surfaces.

The component binding is the runtime implementation:

- It should lazy-load non-critical apps.
- It should expose a stable wrapper component per app id.
- It should register loaders for hover, command, and recent-app prefetch.
- It should avoid importing heavy media, editor, emulator, or AI dependencies
  into the initial desktop bundle.

## App Module Shape

New apps in `apps/web/src/os/apps/<app-name>/` should follow this shape:

```text
apps/web/src/os/apps/<app-name>/
├── <app-name>-app.tsx
├── index.ts
├── components/
├── hooks/
├── stores/
├── services/
├── types.ts
└── <app-name>.test.ts
```

Use only the folders the app needs. Small apps can stay as a single app file
plus `index.ts`; larger apps should split by feature, not by generic layer.

App components receive `AppProps` from `@atom63/os63`. App-specific launch props
should be validated inside the app or by helper functions in the app module.
Only serializable launch props may participate in session restore or direct
routes.

## Capability Model

App metadata should grow a small capability model before the catalog expands.
Capabilities are not security by themselves; they are a system contract for UI,
docs, settings, and future permission prompts.

Suggested first capabilities:

- `files.read`
- `files.write`
- `files.export`
- `media.audio`
- `media.video`
- `media.record`
- `camera`
- `microphone`
- `network`
- `ai`
- `commands`
- `storage.local`

Apps with camera, microphone, AI, or network behavior should declare those
capabilities in metadata. App Center and Settings can surface them later.

## Persistence And Files

OS63 should treat a two-layer virtual file system as a host-app service, not
as core windowing behavior.

Recommended direction:

- Metadata lives in a typed Zustand store or app service.
- File contents live in IndexedDB by content id.
- Virtual folders are derived from app registries or system state.
- Physical folders own user-created files: Desktop, Documents, Pictures,
  Audio, Projects, Downloads, Trash.
- Apps open documents by launch props, not by importing each other's stores.

The window manager should only know recent document metadata and serializable
launch props. Finder, creative apps, and media apps should own file data.

## Command Model

Creative and media apps need shared shell commands without coupling app internals
to the window manager.

Future contract:

- Apps register command handlers by `windowId`.
- The focused window receives global commands such as undo, redo, save, export,
  duplicate, play/pause, and stop.
- Command availability can flow into menu bars and command palette.
- App-specific undo stacks remain inside app modules.

This gives apps a predictable undo/redo contract while keeping OS63
package-level APIs app-agnostic.

## Routing And Launch Props

Direct app routes should stay allowlisted and serializable:

- `/paint`
- `/halftone`
- `/soundboard`
- `/preview?images=/Pictures/example.webp`
- `/document?src=/Documents/manual.pdf`

Routes should resolve through app metadata before launching. Unknown params
should be ignored. Required identifiers should be validated before launch.

## What To Avoid

Constraints OS63 holds regardless of what any reference desktop does:

- No app-shell coupling that collapses every app into one monolithic directory.
- No open community applet execution before sandbox and permission design.
- No reference-specific AI/chat/media APIs.
- XP/Win98 styling assumptions.
- Broad global CSS aimed at third-party retro libraries.
- Storage behavior inside `packages/os63` that belongs to `apps/web`.

## Success Criteria

The application architecture is working when:

- The app catalog is easy to scan without importing heavy app UI.
- Every app can be launched from App Center, Dock, route, and command palette.
- Creative/media apps lazy-load their heavy dependencies.
- User-created files can move between Finder, creative apps, and preview apps.
- Recents and session restore use serializable launch props.
- System-level commands reach the focused app through typed contracts.
- OS63 remains first-party and curated, but has room for future sandboxed app
  experiments.
