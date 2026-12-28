import { type IconName, Icons } from '@atom63/icons/icons'
import { Slider } from '@atom63/ui-react'
import { motion } from 'motion/react'
import { type KeyboardEvent, type ReactNode, useEffect, useRef } from 'react'
import { cn } from '../../../core/cn'
import { useBattery } from '../../../core/hooks/use-battery'
import { useIsOnline } from '../../../core/hooks/use-connection'
import { useFullScreen } from '../../../core/hooks/use-full-screen'
import { useOs63 } from '../../../provider'
import {
  QUICK_SETTINGS_MIN_BRIGHTNESS,
  useQuickSettingsStore,
} from '../../../stores/quick-settings-store'
import { FlyoutPanel } from '../flyout-panel/flyout-panel'

/** Each control is a piece of glass of its own, over whatever is behind it. */
const GLASS =
  'border-foreground/10 bg-popover/75 shadow-elevation-2 text-popover-foreground border [backdrop-filter:var(--a63-glass-backdrop)]'
const PRESSABLE =
  'cursor-default transition-transform duration-fast outline-offset-2 outline-ring focus-visible:outline-2 active:scale-95 motion-reduce:transition-none'

/** Each piece fades by itself: a fading parent would take the blur from its glass. */
const FADE = {
  hidden: { opacity: 0, transition: { duration: 0.15 } },
  shown: { opacity: 1, transition: { duration: 0.15 } },
}

/** Filled while what it stands for is on. */
function Badge({ icon, isOn }: { icon: IconName; isOn: boolean }) {
  const Icon = Icons[icon]
  return (
    <span
      className={cn(
        'duration-fast flex size-9 shrink-0 items-center justify-center rounded-full transition-colors',
        isOn ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'
      )}
    >
      <Icon aria-hidden className="size-5" />
    </span>
  )
}

interface TileProps {
  className?: string
  detail: string
  icon: IconName
  isOn: boolean
  label: string
}

const TILE = 'gap-item flex h-17 min-w-0 items-center rounded-full ps-3 pe-4 text-start'

function TileText({ detail, icon, isOn, label }: TileProps) {
  return (
    <>
      <Badge icon={icon} isOn={isOn} />
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-semibold">{label}</span>
        <span className="truncate text-xs opacity-80">{detail}</span>
      </span>
    </>
  )
}

function StatusTile({ className, ...tile }: TileProps) {
  return (
    <motion.div className={cn(GLASS, TILE, className)} variants={FADE}>
      <TileText {...tile} />
    </motion.div>
  )
}

function ToggleTile({ className, onToggle, ...tile }: TileProps & { onToggle: () => void }) {
  return (
    <motion.button
      aria-label={tile.label}
      aria-pressed={tile.isOn}
      className={cn(GLASS, PRESSABLE, TILE, className)}
      onClick={onToggle}
      type="button"
      variants={FADE}
    >
      <TileText {...tile} />
    </motion.button>
  )
}

interface RoundToggleProps {
  icon: IconName
  isOn: boolean
  label: string
  onToggle: () => void
}

function RoundToggle({ icon, isOn, label, onToggle }: RoundToggleProps) {
  const Icon = Icons[icon]
  return (
    <motion.button
      aria-label={label}
      aria-pressed={isOn}
      className={cn(
        GLASS,
        PRESSABLE,
        'flex aspect-square w-full items-center justify-center self-center rounded-full',
        isOn && 'bg-primary text-primary-foreground'
      )}
      onClick={onToggle}
      title={label}
      type="button"
      variants={FADE}
    >
      <Icon aria-hidden className="size-6" />
    </motion.button>
  )
}

function SliderTile({ children, label }: { children: ReactNode; label: string }) {
  return (
    <motion.div
      className={cn(GLASS, 'gap-item col-span-4 flex flex-col rounded-3xl px-4 py-3')}
      variants={FADE}
    >
      <span className="text-sm font-semibold">{label}</span>
      <div className="flex items-center gap-3">{children}</div>
    </motion.div>
  )
}

/** Takes the keyboard while it is open, and gives it back to where it was. */
function useFocusWhileOpen() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const before = document.activeElement
    ref.current?.focus({ preventScroll: true })
    return () => {
      // The focus went with the panel. If it is somewhere else, the person moved it.
      const isLost = document.activeElement === document.body
      if (isLost && before instanceof HTMLElement) before.focus({ preventScroll: true })
    }
  }, [])
  return ref
}

function Controls({ onClose }: { onClose: () => void }) {
  const ref = useFocusWhileOpen()
  const { theme } = useOs63()
  const isOnline = useIsOnline()
  const battery = useBattery()
  const fullScreen = useFullScreen()
  const { brightness, isNightShift, setBrightness, setNightShift } = useQuickSettingsStore()
  const isDark = theme?.theme === 'dark'
  const roundCount = Number(theme !== undefined) + Number(fullScreen.isSupported)

  const closeOnEscape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    onClose()
  }

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- Escape from any control inside
    <div
      className="grid grid-cols-4 gap-3 outline-none"
      onKeyDown={closeOnEscape}
      ref={ref}
      tabIndex={-1}
    >
      <StatusTile
        className={['col-span-4', 'col-span-3', 'col-span-2'][roundCount]}
        detail={isOnline ? 'Connected' : 'Offline'}
        icon={isOnline ? 'wifiFull' : 'wifiOff'}
        isOn={isOnline}
        label="Network"
      />
      {theme && (
        <RoundToggle
          icon="appearance"
          isOn={isDark}
          label="Dark Mode"
          onToggle={() => theme.setTheme(isDark ? 'light' : 'dark')}
        />
      )}
      {fullScreen.isSupported && (
        <RoundToggle
          icon="maximize"
          isOn={fullScreen.isFullScreen}
          label="Full Screen"
          onToggle={fullScreen.toggle}
        />
      )}
      <SliderTile label="Display">
        <span className="text-muted-foreground flex shrink-0">
          <Icons.wbSunny aria-hidden className="size-4" />
        </span>
        <Slider
          aria-label="Display brightness"
          aria-valuetext={`${brightness}%`}
          max={100}
          min={QUICK_SETTINGS_MIN_BRIGHTNESS}
          onValueChange={value => setBrightness(typeof value === 'number' ? value : brightness)}
          step={1}
          value={brightness}
        />
        <span className="text-muted-foreground flex shrink-0">
          <Icons.sunny aria-hidden className="size-5" />
        </span>
      </SliderTile>
      <ToggleTile
        className={battery.level === null ? 'col-span-4' : 'col-span-2'}
        detail={isNightShift ? 'On' : 'Off'}
        icon="nightlight"
        isOn={isNightShift}
        label="Night Shift"
        onToggle={() => setNightShift(!isNightShift)}
      />
      {battery.level !== null && (
        <StatusTile
          className="col-span-2"
          detail={
            battery.charging && battery.level < 100
              ? `${battery.level}%, charging`
              : `${battery.level}%`
          }
          icon={battery.charging ? 'batteryCharging' : 'battery'}
          isOn={battery.charging === true}
          label="Battery"
        />
      )}
    </div>
  )
}

interface ControlCenterProps {
  onClose: () => void
  open: boolean
}

/** The controls under the menu bar's switches icon. */
export function ControlCenter({ onClose, open }: ControlCenterProps) {
  return (
    <FlyoutPanel
      animation="fade"
      ariaLabel="Control Center"
      backdropLabel="Close Control Center"
      chromeInset="menu-bar-top"
      contentClassName="mt-[var(--os-menu-bar-height,30px)] w-83 max-w-full"
      contentSlot="os-control-center"
      direction="right"
      floating
      layerClassName="items-start justify-end"
      onClose={onClose}
      open={open}
    >
      <Controls onClose={onClose} />
    </FlyoutPanel>
  )
}
