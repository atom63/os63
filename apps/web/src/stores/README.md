# Zustand Store Architecture

This directory contains global state management using Zustand stores.

## Stores

### `personalization-store.ts`

Global state for UI personalization (colors, fonts, wallpapers)

**Features:**

- ✅ Color palette management
- ✅ Typography settings
- ✅ Wallpaper selection
- ✅ Undo/Redo history
- ✅ Persistent settings

## Benefits of Zustand

1. **Simple API** - Less boilerplate than Redux
2. **TypeScript First** - Excellent type inference
3. **Performance** - Selective re-renders
4. **Middleware** - Persist, DevTools, Immer
5. **No Context Provider** - Direct hook access
