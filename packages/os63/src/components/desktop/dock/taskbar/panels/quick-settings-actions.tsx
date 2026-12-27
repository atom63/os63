import { Icons } from '@atom63/icons/icons'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  PanelSettingButton,
} from '@atom63/ui-react'
import { memo, useCallback, useState } from 'react'
import { useOs63 } from '../../../../../provider'
import { clearOs63ShellStorage } from '../../../../../stores/shell-reset'
import type { OsSystemId } from '../../../../../windowing/core/theme-behavior'

export const QUICK_SETTINGS_SECTION_CLASS =
  'grid grid-cols-1 gap-3 rounded-lg border border-border/60 bg-card/75 p-3'

function QuickSettingsThemeToggleComponent() {
  const { theme } = useOs63()
  const isDark = theme?.theme === 'dark'

  const toggleTheme = useCallback(() => {
    if (!theme) return
    theme.setTheme(isDark ? 'light' : 'dark')
  }, [isDark, theme])

  if (!theme) return null

  return (
    <PanelSettingButton
      active={isDark}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      data-slot="os-quick-settings-theme-toggle"
      icon={
        isDark ? (
          <Icons.moon aria-hidden className="size-5" />
        ) : (
          <Icons.sun aria-hidden className="size-5" />
        )
      }
      label={isDark ? 'Dark mode' : 'Light mode'}
      onClick={toggleTheme}
    />
  )
}

export const QuickSettingsThemeToggle = memo(QuickSettingsThemeToggleComponent)

function QuickSettingsResetDesktopComponent() {
  const [showRefreshDialog, setShowRefreshDialog] = useState(false)

  const handleConfirmRefresh = useCallback(() => {
    clearOs63ShellStorage()
    globalThis.location.reload()
  }, [])

  return (
    <>
      <Button
        aria-label="Reset desktop"
        className="text-muted-foreground/70 hover:text-foreground h-auto gap-1.5 px-0 py-1"
        data-slot="os-quick-settings-reset-desktop"
        size="sm"
        variant="link"
        onClick={() => setShowRefreshDialog(true)}
      >
        <Icons.refresh aria-hidden className="size-3.5" />
        <span className="text-xs">Reset desktop</span>
      </Button>

      <AlertDialog onOpenChange={setShowRefreshDialog} open={showRefreshDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset Desktop</AlertDialogTitle>
            <AlertDialogDescription>
              This will reset OS63 desktop layout, window state, dock pins, and recent items. Host
              app data and personalization settings are left untouched.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmRefresh}>Reset</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

export const QuickSettingsResetDesktop = memo(QuickSettingsResetDesktopComponent)

function QuickSettingsSystemToggleComponent() {
  const { system, setSystem } = useOs63()
  const isMac = system !== 'windows'

  const toggle = useCallback(() => {
    const next: OsSystemId = isMac ? 'windows' : 'macos'
    setSystem?.(next)
  }, [isMac, setSystem])

  if (!setSystem) return null

  return (
    <PanelSettingButton
      active={isMac}
      aria-label={isMac ? 'Switch to Windows' : 'Switch to macOS'}
      data-slot="os-quick-settings-system-toggle"
      icon={
        isMac ? (
          <Icons.apple aria-hidden className="size-5" />
        ) : (
          <Icons.monitor aria-hidden className="size-5" />
        )
      }
      label={isMac ? 'macOS' : 'Windows'}
      onClick={toggle}
    />
  )
}

export const QuickSettingsSystemToggle = memo(QuickSettingsSystemToggleComponent)
