import { readFile } from 'node:fs/promises'
import path from 'node:path'

interface PrecacheEntry {
  url: string
}

/**
 * Keeps a stylesheet out of the service worker's precache unless a page or a chunk names it.
 * `atom63Styles` leaves the whole stylesheet in the build beside the smaller one that pages load,
 * and the precache would otherwise download both on a first visit.
 */
export function precacheUsedCss(outDir: string) {
  return async <Entry extends PrecacheEntry>(entries: Entry[]) => {
    const sources = await Promise.all(
      entries
        .filter(({ url }) => /\.(?:html|js)$/.test(url))
        .map(({ url }) => readFile(path.join(outDir, url), 'utf8'))
    )
    const isUsed = (url: string) =>
      sources.some(source => source.includes(path.posix.basename(url)))
    return { manifest: entries.filter(({ url }) => !url.endsWith('.css') || isUsed(url)) }
  }
}
