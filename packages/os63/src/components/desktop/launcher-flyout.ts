export type LauncherFlyoutId = 'quick-settings' | 'start-menu' | 'widgets'

export function toggleLauncherFlyout(
  current: LauncherFlyoutId | null,
  next: LauncherFlyoutId
): LauncherFlyoutId | null {
  return current === next ? null : next
}
