import { useTheme } from '@/contexts/theme-context'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { usePersonalizationStore, WALLPAPER_FILTERS } from '@/stores/personalization-store'
import { isImageCached, preloadImage } from '@atom63/os63'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { WallpaperTintOverlay } from './wallpaper-tint-overlay'

export function Wallpaper() {
  const getCurrentWallpaperSrc = usePersonalizationStore(state => state.getCurrentWallpaperSrc)
  const wallpaper = usePersonalizationStore(state => state.wallpaper)
  const wallpaperFilter = usePersonalizationStore(state => state.wallpaperFilter)
  const reducedMotion = useReducedMotion()

  const filterCss = WALLPAPER_FILTERS.find(f => f.id === wallpaperFilter)?.css ?? 'none'

  const { isDark } = useTheme()
  const wallpaperSrc = getCurrentWallpaperSrc(isDark ? 'dark' : 'light')

  // Only show after the image is loaded to avoid flash of empty space. When the
  // image is already in the shared session cache (warmed at boot, or shown on a
  // sibling surface like the lock screen), initialize synchronously so a remount
  // is an instant cache hit with no fade — that fade is the visible flash.
  const [readySrc, setReadySrc] = useState<string | null>(() =>
    wallpaperSrc && isImageCached(wallpaperSrc) ? wallpaperSrc : null
  )
  const [fadeInFirst] = useState(readySrc === null)

  useEffect(() => {
    if (!wallpaperSrc) {
      setReadySrc(null)
      return
    }
    let isCurrent = true
    // preloadImage resolves on both load and error — it never rejects.
    void preloadImage(wallpaperSrc).then(() => {
      if (isCurrent) setReadySrc(wallpaperSrc)
    })
    return () => {
      isCurrent = false
    }
  }, [wallpaperSrc])

  if (wallpaper === 'none' || !readySrc) {
    return null
  }

  // A still picture is not motion, so reduced motion only takes the fade away.
  const fadeDuration = reducedMotion ? 0 : 0.5

  return (
    <div className="pointer-events-none absolute inset-0 size-full">
      {/* The old picture stays under the new one until that has faded in. */}
      <AnimatePresence initial={fadeInFirst}>
        <motion.div
          animate={{ opacity: 1 }}
          className="absolute inset-0 size-full"
          data-slot="desktop-wallpaper"
          exit={{ opacity: 0, transition: { delay: fadeDuration, duration: 0 } }}
          initial={{ opacity: 0 }}
          key={readySrc}
          transition={{
            duration: fadeDuration,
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
