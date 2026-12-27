/**
 * Session-persistent image cache for theme assets (wallpapers + HD app icons).
 *
 * The browser HTTP-caches the files, but a component that mounts a fresh `<img>`
 * (or resets its "loaded" state on mount) still re-decodes and flashes. Keeping a
 * single `HTMLImageElement` reference alive for the page session holds the decoded
 * bitmap in memory, so any later `<img>` with the same `src` is an instant memory
 * cache hit — no refetch, no re-decode, no flash on mount/unmount.
 *
 * This is the single shared primitive behind {@link AssetPreloader}; consumers
 * should not construct `new Image()` ad-hoc.
 */

const cache = new Map<string, HTMLImageElement>()

function isLoaded(img: HTMLImageElement): boolean {
  return img.complete && img.naturalWidth > 0
}

/** True if `src` has already been fetched and decoded into the session cache. */
export function isImageCached(src: string): boolean {
  if (!src) {
    return false
  }
  const img = cache.get(src)
  return !!img && isLoaded(img)
}

/**
 * Fetch + decode `src` once and retain it for the session. Resolves when the
 * image is ready (or immediately if already cached). Never rejects — a failed
 * load resolves and is evicted so a later attempt can retry.
 */
export function preloadImage(src: string): Promise<void> {
  if (typeof window === 'undefined' || !src) {
    return Promise.resolve()
  }

  const existing = cache.get(src)
  if (existing) {
    if (isLoaded(existing)) {
      return Promise.resolve()
    }
    return new Promise(resolve => {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => resolve(), { once: true })
    })
  }

  const img = new Image()
  // Retain the reference immediately so concurrent callers share one fetch and
  // the decoded bitmap is never garbage-collected for the session.
  cache.set(src, img)
  img.decoding = 'async'

  return new Promise(resolve => {
    img.onload = () => resolve()
    img.onerror = () => {
      cache.delete(src)
      resolve()
    }
    img.src = src
  })
}

/** Preload many images concurrently; resolves when all settle. */
export function preloadImages(srcs: Iterable<string>): Promise<void> {
  return Promise.all(Array.from(srcs, preloadImage)).then(() => undefined)
}
