import type { ReactNode } from 'react'

/** The desktop's ground when no wallpaper is set: the brand colour over the page. */
export function DesktopWallpaperFallback({ children }: { children?: ReactNode }) {
  return (
    <div
      className="from-primary/15 to-primary/35 absolute inset-0 bg-gradient-to-br"
      data-slot="desktop-wallpaper"
    >
      {children}
    </div>
  )
}
