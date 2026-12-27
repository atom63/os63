import type { Plugin } from 'vite'
import { SYMBOL_SVG } from '../../../packages/brand/src/logo/primitives.generated'

/** The same boxes as `BootScreen` in @atom63/os63, which takes over from them in place. */
const SPLASH = `<div class="bg-background fixed inset-0 flex items-center justify-center"><div class="text-foreground flex flex-col items-center gap-8" id="boot-splash" hidden><svg aria-hidden="true" class="overflow-visible" width="64" height="64" viewBox="${SYMBOL_SVG.viewBox}"><path d="${SYMBOL_SVG.path}" fill="currentColor" fill-rule="evenodd"/></svg><div class="bg-current/15 h-1 w-48 rounded-full"></div><div class="h-4"></div></div></div>`

/**
 * Runs before the app has loaded, on what earlier visits stored: the color mode (`theme-context.tsx`),
 * then the theme and surface, which the page's background comes from (`personalization-store.ts`). The
 * logo shows only when `shell-session-store.ts` in @atom63/os63 is about to boot.
 */
const SCRIPT = `(function(){var root=document.documentElement,look={};
try{var mode=localStorage.getItem('theme')||'dark';if(mode==='system')mode=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';root.classList.add(mode);look=JSON.parse(localStorage.getItem('personalization-settings')).state}catch(e){}
root.dataset.a63Theme=look.uiTheme||'modern';root.dataset.a63Surface=look.surface||'gray';
try{if(sessionStorage.getItem('os63-boot-flag')==='reboot'||!sessionStorage.getItem('os63-lock-session'))document.getElementById('boot-splash').hidden=false}catch(e){}})()`

/** Puts the boot logo in the page itself, so it is on screen while the app downloads. */
export function bootSplash() {
  return {
    name: 'boot-splash',
    apply: 'build',
    transformIndexHtml: (html: string) =>
      html.replace(
        '<div id="root"></div>',
        `<div id="root">${SPLASH}</div>\n    <script>${SCRIPT}</script>`
      ),
  } satisfies Plugin
}
