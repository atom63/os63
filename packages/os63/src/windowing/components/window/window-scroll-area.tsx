import { ScrollArea } from '@atom63/ui-react'
import type * as React from 'react'
import { cn } from '../../core/cn'

type WindowScrollAreaProps = React.ComponentProps<typeof ScrollArea> & {
  viewportRef?: React.Ref<HTMLDivElement>
}

export function WindowScrollArea({
  className,
  scrollFade = true,
  scrollbarGutter = true,
  showScrollbarOnHover = true,
  ...props
}: WindowScrollAreaProps) {
  return (
    <ScrollArea
      className={cn('min-h-0 flex-1', className)}
      data-window-slot="window-scroll-area"
      scrollFade={scrollFade}
      scrollbarGutter={scrollbarGutter}
      showScrollbarOnHover={showScrollbarOnHover}
      {...props}
    />
  )
}
