import { type ReactNode, useEffect } from 'react'
import { preloadImages } from '../core/image-cache'

/**
 * Warm the session image cache with `srcs`. Idempotent — already-cached images
 * resolve immediately. Safe to call from an always-mounted host at boot.
 */
function useImagePreload(srcs: readonly string[]): void {
  // Join into a stable key so the effect only re-runs when the set changes,
  // not on every render that produces a new array identity.
  const key = srcs.join('|')
  // `key` captures the contents of `srcs`
  useEffect(() => {
    if (srcs.length > 0) {
      // `preloadImages` never rejects (failed loads resolve + evict), so fire-and-forget.
      void preloadImages(srcs)
    }
  }, [key])
}

interface AssetPreloaderProps {
  /** Image URLs to fetch + decode into the session cache (wallpapers, HD icons). */
  srcs?: readonly string[]
  /**
   * Optional nodes to render hidden so the browser parses/rasterizes them ahead
   * of first visible use (e.g. inline SVG glyph icons). Generalizes the former
   * one-off `QuickSettingsIconPreload`.
   */
  children?: ReactNode
}

/**
 * Single reusable preloader for theme assets. Warms image URLs into the
 * session-persistent {@link preloadImages} cache and, optionally, renders hidden
 * nodes to warm non-image assets. Replaces ad-hoc, per-feature preload
 * components.
 */
export function AssetPreloader({ srcs = [], children }: AssetPreloaderProps) {
  useImagePreload(srcs)

  if (!children) {
    return null
  }

  return (
    <div aria-hidden className="pointer-events-none fixed size-0 overflow-hidden opacity-0">
      {children}
    </div>
  )
}
