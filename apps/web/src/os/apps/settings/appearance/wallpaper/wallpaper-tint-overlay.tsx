import { cn } from '@/lib/utils'

interface WallpaperTintOverlayProps {
  className?: string
}

export function WallpaperTintOverlay({ className }: WallpaperTintOverlayProps) {
  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0', className)}
      data-slot="wallpaper-tint-overlay"
    />
  )
}
