import { APP_ICON_ASSETS, resolveIconSrc } from '../../../../theme-assets'
import { cn } from '../../../../core/cn'
import { useOs63 } from '../../../../provider'
import { inferOsSystemId } from '../../../../windowing/core/os-theme'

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
  const { iconStyle: style, system: systemId, uiTheme } = useOs63()
  const system = inferOsSystemId(systemId, uiTheme)
  const asset = APP_ICON_ASSETS[appId]
  if (!asset) return null

  const src = resolveIconSrc(asset, { size: 128, style, system })
  const srcSet = `${resolveIconSrc(asset, { size: 256, style, system })} 2x`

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
