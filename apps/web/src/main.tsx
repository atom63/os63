import { isInReloadLoop, isStaleReloadOnCooldown, markStaleReload } from '@/utils/reload-guard'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { router } from './router'
import './styles/index.css'

// NOTE: We intentionally do NOT call registerSW() from virtual:pwa-register.
// In `autoUpdate` mode that wires up workbox-window's `controlling` -> reload
// listener, which auto-refreshes the page the moment a new SW activates and
// fights our custom manifest-hash update flow (see utils/app-update.ts, which
// shows a toast with a user-clicked "Reboot" action). Instead we let
// vite-plugin-pwa's default `injectRegister: "auto"` emit a plain registration
// script (no auto-reload); the new SW activates silently via skipWaiting/
// clientsClaim and the user controls when to reboot. Matches ryos.

// Body extracted so the listener itself stays sync — an async listener returns a
// promise nothing can await (no-misused-promises). Every await below is guarded.
async function recoverFromStalePreload(): Promise<void> {
  if (isStaleReloadOnCooldown() || isInReloadLoop()) return
  markStaleReload()

  try {
    if (typeof caches !== 'undefined') {
      const keys = await caches.keys()
      await Promise.all(keys.map(key => caches.delete(key)))
    }
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration()
      await registration?.unregister()
    }
  } catch {
    // best-effort cleanup
  }

  const url = new URL(window.location.href)
  url.searchParams.set('_cb', Date.now().toString())
  window.location.href = url.toString()
}

window.addEventListener('vite:preloadError', () => {
  void recoverFromStalePreload()
})

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('Root element not found')
}

createRoot(rootElement).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
)
