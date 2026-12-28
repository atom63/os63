import { useTheme } from '@/contexts/theme-context'
import { cn } from '@/lib/utils'
import {
  SHUFFLE_INTERVAL_OPTIONS,
  usePersonalizationStore,
  WALLPAPER_FILTERS,
  type ShuffleIntervalId,
  type WallpaperFilter,
} from '@/stores/personalization-store'
import {
  resolveWallpaperSrc,
  WALLPAPER_CATALOG,
  WALLPAPER_CATEGORIES,
  type WallpaperCategory,
  type WallpaperConfig,
} from '@atom63/os63/theme-assets'
import {
  Button,
  DestinationLink,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@atom63/ui-react'
import { Check, ChevronDown, Shuffle } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useMemo, useState } from 'react'
import { WallpaperTintOverlay } from './wallpaper-tint-overlay'

const ANIMATION_STYLE = {
  transition: 'all 200ms cubic-bezier(0.55, 0.55, 0, 1)',
} as const

function WallpaperThumbnail({ config }: { config: WallpaperConfig }) {
  const { isDark } = useTheme()
  const src = resolveWallpaperSrc(config, isDark ? 'dark' : 'light')

  return (
    <>
      <img
        alt={config.name}
        className="duration-normal absolute inset-0 h-full w-full object-cover transition-all hover:scale-105"
        decoding="async"
        loading="lazy"
        src={src}
      />
      <WallpaperTintOverlay />
    </>
  )
}

function NoneThumbnail() {
  return (
    <div className="bg-muted/50 flex h-full w-full items-center justify-center">
      <span className="text-muted-foreground/60 text-[10px] font-medium tracking-wider uppercase">
        None
      </span>
    </div>
  )
}

const CATEGORY_OPTIONS = WALLPAPER_CATEGORIES.filter(cat =>
  WALLPAPER_CATALOG.some(w => w.category === cat.id)
)

function CategoryDropdown({
  selected,
  onSelect,
}: {
  selected: WallpaperCategory
  onSelect: (category: WallpaperCategory) => void
}) {
  const label = CATEGORY_OPTIONS.find(c => c.id === selected)?.name ?? selected

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="secondary" size="sm" />}>
        {label}
        <ChevronDown className="h-3.5 w-3.5 opacity-50" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuRadioGroup
          onValueChange={val => onSelect(val as WallpaperCategory)}
          value={selected}
        >
          {CATEGORY_OPTIONS.map(opt => (
            <DropdownMenuRadioItem key={opt.id} value={opt.id}>
              {opt.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function WallpaperSelector() {
  const wallpaper = usePersonalizationStore(state => state.wallpaper)
  const setWallpaper = usePersonalizationStore(state => state.setWallpaper)
  const shuffleEnabled = usePersonalizationStore(state => state.wallpaperShuffle.enabled)
  const shuffleMode = usePersonalizationStore(state => state.wallpaperShuffle.mode)
  const shuffleInterval = usePersonalizationStore(state => state.wallpaperShuffle.intervalMinutes)
  const setWallpaperShuffle = usePersonalizationStore(state => state.setWallpaperShuffle)
  const shuffleNow = usePersonalizationStore(state => state.shuffleWallpaperNow)
  const wallpaperFilterId = usePersonalizationStore(state => state.wallpaperFilter)
  const setWallpaperFilter = usePersonalizationStore(state => state.setWallpaperFilter)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [categoryFilter, setCategoryFilter] = useState<WallpaperCategory>(
    CATEGORY_OPTIONS[0]?.id ?? 'abstract'
  )

  const filteredWallpapers = useMemo(
    () => WALLPAPER_CATALOG.filter(w => w.category === categoryFilter),
    [categoryFilter]
  )

  const shufflePreviewWallpapers = useMemo(() => {
    const step = Math.max(1, Math.floor(WALLPAPER_CATALOG.length / 4))
    return Array.from(
      { length: 4 },
      (_, i) => WALLPAPER_CATALOG[(i * step) % WALLPAPER_CATALOG.length]
    )
  }, [])

  const handleWallpaperChange = useCallback(
    (wallpaperId: string, event?: React.MouseEvent) => {
      if (isTransitioning) return

      if (event) {
        event.stopPropagation()
        event.preventDefault()
      }

      setIsTransitioning(true)
      setWallpaper(wallpaperId)
      if (shuffleEnabled) {
        setWallpaperShuffle({ enabled: false })
      }

      setTimeout(() => {
        setIsTransitioning(false)
      }, 150)
    },
    [isTransitioning, setWallpaper, shuffleEnabled, setWallpaperShuffle]
  )

  const handleShuffleSelect = useCallback(() => {
    setWallpaperShuffle({ enabled: true })
    shuffleNow()
  }, [setWallpaperShuffle, shuffleNow])

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <CategoryDropdown onSelect={setCategoryFilter} selected={categoryFilter} />
        <FilterDropdown selected={wallpaperFilterId} onSelect={setWallpaperFilter} />
        {shuffleEnabled && (
          <>
            <ShuffleModeDropdown
              selected={shuffleMode}
              onSelect={mode => setWallpaperShuffle({ mode })}
            />
            {shuffleMode === 'interval' && (
              <ShuffleIntervalDropdown
                selected={String(shuffleInterval) as ShuffleIntervalId}
                onSelect={id => {
                  const opt = SHUFFLE_INTERVAL_OPTIONS.find(o => o.id === id)
                  if (opt) setWallpaperShuffle({ intervalMinutes: opt.minutes })
                }}
              />
            )}
          </>
        )}
      </div>

      <div className="grid grid-cols-4 gap-2">
        {/* None option */}
        <Tooltip>
          <TooltipTrigger>
            <motion.div
              className={cn(
                'hover:border-border hover:shadow-elevation-1 relative aspect-[4/3] w-full overflow-hidden rounded-sm border border-dashed transition-all',
                wallpaper === 'none' &&
                  !shuffleEnabled &&
                  'border-border ring-primary ring-offset-background ring-1 ring-offset-2'
              )}
              onClick={event => handleWallpaperChange('none', event)}
              style={ANIMATION_STYLE}
              transition={{ duration: 0.15, ease: [0, 0, 0, 1] }}
              whileHover={{ y: -1 }}
              whileTap={{ y: 0 }}
            >
              <div className="relative isolate h-full w-full">
                <NoneThumbnail />
              </div>
              <AnimatePresence>
                {wallpaper === 'none' && !shuffleEnabled && <SelectionIndicator />}
              </AnimatePresence>
            </motion.div>
          </TooltipTrigger>
          <TooltipContent>
            <div className="text-xs">None</div>
          </TooltipContent>
        </Tooltip>

        {/* Shuffle option */}
        <Tooltip>
          <TooltipTrigger>
            <motion.div
              className={cn(
                'hover:border-border hover:shadow-elevation-1 relative aspect-[4/3] w-full overflow-hidden rounded-sm border transition-all',
                shuffleEnabled
                  ? 'border-border ring-primary ring-offset-background ring-1 ring-offset-2'
                  : 'border-primary/20'
              )}
              onClick={handleShuffleSelect}
              style={ANIMATION_STYLE}
              transition={{ duration: 0.15, ease: [0, 0, 0, 1] }}
              whileHover={{ y: -1 }}
              whileTap={{ y: 0 }}
            >
              <div className="relative h-full w-full overflow-hidden">
                <svg
                  className="absolute inset-0 h-full w-full"
                  viewBox="0 0 100 75"
                  preserveAspectRatio="none"
                >
                  <defs>
                    {shufflePreviewWallpapers.map((config, i) => (
                      <pattern
                        key={config.id}
                        id={`shuffle-wp-${i}`}
                        patternUnits="objectBoundingBox"
                        width="1"
                        height="1"
                      >
                        <image
                          href={resolveWallpaperSrc(config)}
                          x="0"
                          y="0"
                          width="100"
                          height="75"
                          preserveAspectRatio="xMidYMid slice"
                        />
                      </pattern>
                    ))}
                  </defs>
                  <polygon points="0,0 32,0 20,75 0,75" fill={`url(#shuffle-wp-0)`} />
                  <polygon points="32,0 57,0 45,75 20,75" fill={`url(#shuffle-wp-1)`} />
                  <polygon points="57,0 82,0 70,75 45,75" fill={`url(#shuffle-wp-2)`} />
                  <polygon points="82,0 100,0 100,75 70,75" fill={`url(#shuffle-wp-3)`} />
                </svg>
                {!shuffleEnabled && (
                  <div className="bg-media-stage/20 absolute inset-0 flex items-center justify-center">
                    <Shuffle className="text-on-media-foreground drop-shadow-on-media h-4 w-4" />
                  </div>
                )}
              </div>
              <AnimatePresence>{shuffleEnabled && <SelectionIndicator />}</AnimatePresence>
            </motion.div>
          </TooltipTrigger>
          <TooltipContent>
            <div className="text-xs">Shuffle wallpapers</div>
          </TooltipContent>
        </Tooltip>

        {filteredWallpapers.map(config => {
          const isSelected = wallpaper === config.id && !shuffleEnabled

          return (
            <Tooltip key={config.id}>
              <TooltipTrigger>
                <motion.div
                  className={cn(
                    'bg-muted hover:border-border hover:shadow-elevation-1 relative aspect-[4/3] w-full overflow-hidden rounded-sm border transition-all',
                    isSelected &&
                      'border-border ring-primary ring-offset-background ring-1 ring-offset-2',
                    isTransitioning && isSelected && 'opacity-75'
                  )}
                  onClick={event => handleWallpaperChange(config.id, event)}
                  style={ANIMATION_STYLE}
                  transition={{ duration: 0.15, ease: [0, 0, 0, 1] }}
                  whileHover={{ y: -1 }}
                  whileTap={{ y: 0 }}
                >
                  <div className="relative isolate h-full w-full" data-slot="wallpaper-thumbnail">
                    <WallpaperThumbnail config={config} />
                  </div>

                  <AnimatePresence>{isSelected && <SelectionIndicator />}</AnimatePresence>
                </motion.div>
              </TooltipTrigger>
              <TooltipContent>
                <div className="text-xs">{config.name}</div>
              </TooltipContent>
            </Tooltip>
          )
        })}
      </div>

      <p className="text-muted-foreground/50 text-[10px]">
        Daybreak is our own drawing. Photos from{' '}
        <DestinationLink href="https://unsplash.com" kind="external" tone="muted" variant="inline">
          Unsplash
        </DestinationLink>
        . Thanks to the creators.
      </p>
    </div>
  )
}

function FilterDropdown({
  selected,
  onSelect,
}: {
  selected: WallpaperFilter
  onSelect: (filter: WallpaperFilter) => void
}) {
  const label = WALLPAPER_FILTERS.find(f => f.id === selected)?.name ?? 'None'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="secondary" size="sm" />}>
        {label}
        <ChevronDown className="h-3.5 w-3.5 opacity-50" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuRadioGroup
          onValueChange={val => onSelect(val as WallpaperFilter)}
          value={selected}
        >
          {WALLPAPER_FILTERS.map(filter => (
            <DropdownMenuRadioItem key={filter.id} value={filter.id}>
              {filter.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ShuffleModeDropdown({
  selected,
  onSelect,
}: {
  selected: string
  onSelect: (mode: 'on-load' | 'interval') => void
}) {
  const label = selected === 'on-load' ? 'On load' : 'Interval'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="secondary" size="sm" />}>
        {label}
        <ChevronDown className="h-3.5 w-3.5 opacity-50" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuRadioGroup
          onValueChange={val => onSelect(val as 'on-load' | 'interval')}
          value={selected}
        >
          <DropdownMenuRadioItem value="on-load">On load</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="interval">Interval</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ShuffleIntervalDropdown({
  selected,
  onSelect,
}: {
  selected: ShuffleIntervalId
  onSelect: (id: ShuffleIntervalId) => void
}) {
  const label =
    SHUFFLE_INTERVAL_OPTIONS.find(o => o.id === selected)?.name ?? SHUFFLE_INTERVAL_OPTIONS[0].name

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="secondary" size="sm" />}>
        {label}
        <ChevronDown className="h-3.5 w-3.5 opacity-50" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuRadioGroup
          onValueChange={val => onSelect(val as ShuffleIntervalId)}
          value={selected}
        >
          {SHUFFLE_INTERVAL_OPTIONS.map(opt => (
            <DropdownMenuRadioItem key={opt.id} value={opt.id}>
              {opt.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function SelectionIndicator() {
  return (
    <motion.div
      animate={{ opacity: 1 }}
      className="bg-media-stage/20 absolute inset-0 flex items-center justify-center"
      exit={{ opacity: 0 }}
      initial={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: [0.55, 0.55, 0, 1] }}
    >
      <motion.div
        animate={{ scale: 1 }}
        className="bg-on-media-foreground/90 rounded-full p-1"
        exit={{ scale: 0 }}
        initial={{ scale: 0 }}
        transition={{ duration: 0.3, ease: [0.13, 1.62, 0.0, 0.92] }}
      >
        <Check className="text-media-stage h-4 w-4" />
      </motion.div>
    </motion.div>
  )
}
