import { APP_ICON_ASSETS, resolveIconSrc } from '../../../../theme-assets'
import { cn } from '../../../../core/cn'
import { useOs63 } from '../../../../provider'

interface AppIconRealisticProps {
  appId: string
  className?: string
  objectPosition?: 'bottom' | 'center'
}

export function AppIconRealistic({
  appId,
  className,
  objectPosition = 'center',
}: AppIconRealisticProps) {
  const { iconStyle: style } = useOs63()
  const asset = APP_ICON_ASSETS[appId]
  if (!asset) return null

  const src = resolveIconSrc(asset, { size: 128, style })
  const srcSet = `${resolveIconSrc(asset, { size: 256, style })} 2x`

  return (
    <div className={cn('size-full min-h-0 min-w-0 overflow-hidden', className)}>
      <img
        alt=""
        className={cn(
          'block h-full max-h-full min-h-0 w-full max-w-full object-contain',
          objectPosition === 'bottom' && 'object-bottom'
        )}
        draggable={false}
        src={src}
        srcSet={srcSet}
      />
    </div>
  )
}
