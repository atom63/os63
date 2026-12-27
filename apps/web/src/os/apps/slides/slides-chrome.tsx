import type { SlidesChromeComponents } from '@atom63/slides'
import {
  Button,
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
  Kbd,
  Label,
  PortalContainerProvider,
  SegmentedControl,
  type SegmentedControlItem,
  Separator,
  Spinner,
  Switch,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@atom63/ui-react'
import type { ComponentProps } from 'react'

/**
 * Maps slide chrome slots onto `@atom63/ui-react` so the player inherits OS63
 * skins (aqua / retro / terminal) without baking ui-react into `@atom63/slides`.
 */
function SegmentControl({
  animateBackplate,
  className,
  items,
  onValueChange,
  size = 'default',
  tabClassName,
  value,
}: {
  activeVariant?: 'neutral' | 'primary'
  animateBackplate?: boolean
  className?: string
  items: SegmentedControlItem[]
  onValueChange: (value: string) => void
  size?: 'default' | 'sm' | 'lg'
  tabClassName?: string
  value: string
  variant?: 'icon' | 'label'
}) {
  const mappedSize = size === 'sm' ? 'sm' : size === 'lg' ? 'lg' : 'md'
  return (
    <SegmentedControl
      animateBackplate={animateBackplate}
      className={className}
      fullWidth
      items={items}
      onValueChange={onValueChange}
      size={mappedSize}
      tabClassName={tabClassName}
      value={value}
    />
  )
}

function SlidesButton(
  props: ComponentProps<typeof Button> & { motionProps?: unknown; withMotion?: boolean }
) {
  const { withMotion: _withMotion, motionProps: _motionProps, ...rest } = props
  return <Button {...rest} />
}

export const os63SlidesChrome = {
  Button: SlidesButton,
  ButtonGroup,
  ButtonGroupSeparator,
  ButtonGroupText,
  Kbd,
  Label,
  PortalContainerProvider,
  SegmentControl,
  Separator,
  Spinner,
  Switch,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} satisfies Partial<SlidesChromeComponents>
