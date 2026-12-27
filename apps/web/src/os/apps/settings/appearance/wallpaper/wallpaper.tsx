import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { usePersonalizationStore, WALLPAPER_FILTERS } from '@/stores/personalization-store'
import { isImageCached, preloadImage } from '@atom63/os63'
import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { WallpaperTintOverlay } from './wallpaper-tint-overlay'

export function Wallpaper() {
  const getCurrentWallpaperSrc = usePersonalizationStore(state => state.getCurrentWallpaperSrc)
  const wallpaper = usePersonalizationStore(state => state.wallpaper)
  const wallpaperFilter = usePersonalizationStore(state => state.wallpaperFilter)
  const reducedMotion = useReducedMotion()

  const filterCss = WALLPAPER_FILTERS.find(f => f.id === wallpaperFilter)?.css ?? 'none'

  const wallpaperSrc = getCurrentWallpaperSrc()
  const shouldShowWallpaper = !reducedMotion

  // Only show after the image is loaded to avoid flash of empty space. When the
  // image is already in the shared session cache (warmed at boot, or shown on a
  // sibling surface like the lock screen), initialize synchronously so a remount
  // is an instant cache hit with no fade — that fade is the visible flash.
  const [readySrc, setReadySrc] = useState<string | null>(() =>
    wallpaperSrc && isImageCached(wallpaperSrc) ? wallpaperSrc : null
  )
  const pendingRef = useRef<string | null>(null)
  // Skip the entrance fade when the image was already cached at mount/swap time.
  const skipEnterRef = useRef<boolean>(Boolean(wallpaperSrc && isImageCached(wallpaperSrc)))

  const handleLoad = useCallback((src: string, wasCached: boolean) => {
    if (pendingRef.current === src) {
      skipEnterRef.current = wasCached
      setReadySrc(src)
    }
  }, [])

  useEffect(() => {
    if (!wallpaperSrc) {
      pendingRef.current = null
      setReadySrc(null)
      return
    }
    pendingRef.current = wallpaperSrc
    const wasCached = isImageCached(wallpaperSrc)
    // preloadImage resolves on both load and error — it never rejects.
    void preloadImage(wallpaperSrc).then(() => handleLoad(wallpaperSrc, wasCached))
  }, [wallpaperSrc, handleLoad])

  if (wallpaper === 'none' || !shouldShowWallpaper || !readySrc) {
    return null
  }

  return (
    <div className="pointer-events-none absolute inset-0 size-full">
      <AnimatePresence mode="wait">
        <motion.div
          animate={{ opacity: 1 }}
          className="absolute inset-0 size-full"
          data-slot="desktop-wallpaper"
          exit={{ opacity: 0 }}
          initial={skipEnterRef.current ? false : { opacity: 0 }}
          key={readySrc}
          transition={{
            duration: 0.5,
            ease: [0.25, 0.1, 0.25, 1.0],
          }}
        >
          <img
            alt="Wallpaper background"
            className="duration-slow h-full w-full object-cover transition-[filter]"
            decoding="async"
            fetchPriority="high"
            src={readySrc}
            style={filterCss !== 'none' ? { filter: filterCss } : undefined}
          />
          <WallpaperTintOverlay />
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
