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
  viewportClassName,
  ...props
}: WindowScrollAreaProps) {
  return (
    <ScrollArea
      className={cn('min-h-0 flex-1', className)}
      data-window-slot="window-scroll-area"
      scrollFade={scrollFade}
      scrollbarGutter={scrollbarGutter}
      showScrollbarOnHover={showScrollbarOnHover}
      viewportClassName={cn(
        // On a phone the content runs on under the Dock, and its end comes out above it. The scrollbar lies over it
        // there, so a page that scrolls is as wide as one that does not.
        'in-data-window-phone:scroll-pb-(--os63-window-end) in-data-window-phone:pe-0! in-data-window-phone:pb-(--os63-window-end)!',
        viewportClassName
      )}
      {...props}
    />
  )
}
