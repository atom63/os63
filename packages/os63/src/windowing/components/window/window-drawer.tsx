import { Icons } from '@atom63/icons/icons'
import { Button, ScrollArea } from '@atom63/ui-react'
import { AnimatePresence, motion } from 'motion/react'
import { type CSSProperties, type ReactNode, useId } from 'react'
import { useOs63 } from '../../../provider'
import { cn } from '../../core/cn'
import { getWindowBehaviorInsets } from '../../core/constants/layout'

export type WindowDrawerSide = 'left' | 'right' | 'bottom'
type WindowDrawerScopeType = 'desktop' | 'window'
type WindowDrawerVariant = 'floating' | 'inset'

interface WindowDrawerProps {
  children: ReactNode
  className?: string
  description?: string
  onOpenChange: (open: boolean) => void
  open: boolean
  side?: WindowDrawerSide
  scope?: WindowDrawerScopeType
  title?: string
  variant?: WindowDrawerVariant
}

function getDesktopDrawerStyle(
  side: WindowDrawerSide,
  scope: WindowDrawerScopeType
): CSSProperties {
  if (scope === 'window' || typeof document === 'undefined') {
    return {}
  }

  const insets = getWindowBehaviorInsets()

  if (side === 'bottom') {
    return {
      right: 8,
      bottom: insets.bottomInset + 8,
      left: 8,
    }
  }

  return {
    top: insets.topInset + 8,
    bottom: insets.bottomInset + 8,
  }
}

function getPanelClasses(side: WindowDrawerSide, scope: WindowDrawerScopeType): string {
  if (side === 'bottom') {
    return cn(
      'right-2 bottom-2 left-2 max-h-[min(26rem,calc(100%-1rem))] rounded-2xl',
      scope === 'desktop' && 'bottom-auto left-auto right-auto'
    )
  }

  if (side === 'left') {
    return 'top-2 bottom-2 left-2 w-[min(24rem,calc(100%-1rem))] rounded-2xl'
  }

  return 'top-2 right-2 bottom-2 w-[min(24rem,calc(100%-1rem))] rounded-2xl'
}

function getVariantClasses(variant: WindowDrawerVariant): string {
  if (variant === 'floating') {
    return cn(
      '[background:linear-gradient(to_bottom,color-mix(in_oklch,var(--a63-surface-muted)_82%,transparent),color-mix(in_oklch,var(--a63-surface-overlay)_94%,transparent),var(--a63-surface-overlay))] [border-color:color-mix(in_oklch,var(--a63-border-subtle)_80%,transparent)] [box-shadow:var(--a63-elevation-3)] ring-1 [--tw-ring-color:color-mix(in_oklch,var(--a63-text-primary)_10%,transparent)]'
    )
  }

  return cn(
    '[background:linear-gradient(to_bottom,color-mix(in_oklch,var(--a63-surface-muted)_56%,transparent),var(--a63-surface-overlay))] [border-color:var(--a63-border-subtle)] [box-shadow:var(--a63-elevation-3)]'
  )
}

function getPanelMotion(side: WindowDrawerSide) {
  if (side === 'bottom') {
    return {
      initial: { opacity: 0, y: 24, scale: 0.98 },
      animate: { opacity: 1, y: 0, scale: 1 },
      exit: { opacity: 0, y: 24, scale: 0.98 },
    }
  }

  const x = side === 'left' ? -24 : 24
  return {
    initial: { opacity: 0, x, scale: 0.98 },
    animate: { opacity: 1, x: 0, scale: 1 },
    exit: { opacity: 0, x, scale: 0.98 },
  }
}

export function WindowDrawer({
  open,
  onOpenChange,
  title,
  description,
  side = 'right',
  scope = 'window',
  className,
  children,
  variant,
}: WindowDrawerProps) {
  const { themeBehavior } = useOs63()
  const resolvedVariant = variant ?? themeBehavior.drawerVariant
  const titleId = useId()
  const descriptionId = useId()
  const panelMotion = getPanelMotion(side)

  return (
    <AnimatePresence>
      {open && (
        <div
          className={cn(
            'pointer-events-none z-[var(--z-layer-drawer)]',
            scope === 'desktop' ? 'fixed inset-0' : 'absolute inset-0'
          )}
          data-side={side}
          data-slot="window-drawer"
          data-scope={scope}
          data-variant={resolvedVariant}
        >
          <motion.button
            aria-label="Close drawer"
            animate={{ opacity: 1 }}
            className="pointer-events-auto absolute inset-0 cursor-default bg-(--a63-scrim) backdrop-blur-[2px]"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            onClick={() => onOpenChange(false)}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            type="button"
          />
          <motion.aside
            aria-describedby={description ? descriptionId : undefined}
            aria-labelledby={title ? titleId : undefined}
            animate={panelMotion.animate}
            className={cn(
              'text-popover-foreground pointer-events-auto absolute flex min-h-0 flex-col overflow-hidden border backdrop-blur-2xl',
              getVariantClasses(resolvedVariant),
              getPanelClasses(side, scope),
              className
            )}
            data-slot="window-drawer-panel"
            exit={panelMotion.exit}
            initial={panelMotion.initial}
            role="complementary"
            style={getDesktopDrawerStyle(side, scope)}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {(title || description) && (
              <WindowDrawerHeader>
                <div className="min-w-0 flex-1">
                  {title && <WindowDrawerTitle id={titleId}>{title}</WindowDrawerTitle>}
                  {description && (
                    <WindowDrawerDescription id={descriptionId}>
                      {description}
                    </WindowDrawerDescription>
                  )}
                </div>
                <Button
                  aria-label="Close drawer"
                  className="shrink-0"
                  onClick={() => onOpenChange(false)}
                  size="icon-sm"
                  type="button"
                  tone="muted"
                  variant="ghost"
                >
                  <Icons.close className="size-4" />
                </Button>
              </WindowDrawerHeader>
            )}
            {children}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  )
}

interface WindowDrawerSlotProps {
  children: ReactNode
  className?: string
}

function WindowDrawerHeader({ className, children }: WindowDrawerSlotProps) {
  return (
    <div
      className={cn(
        'flex items-start gap-3 [border-bottom-width:1px] [border-bottom-style:solid] [border-color:var(--a63-border-subtle)] px-4 py-3.5',
        className
      )}
      data-slot="window-drawer-header"
    >
      {children}
    </div>
  )
}

function WindowDrawerTitle({ className, children, id }: WindowDrawerSlotProps & { id?: string }) {
  return (
    <h2
      className={cn('truncate text-base font-semibold', className)}
      data-slot="window-drawer-title"
      id={id}
    >
      {children}
    </h2>
  )
}

function WindowDrawerDescription({
  className,
  children,
  id,
}: WindowDrawerSlotProps & { id?: string }) {
  return (
    <p
      className={cn('text-muted-foreground mt-0.5 text-sm', className)}
      data-slot="window-drawer-description"
      id={id}
    >
      {children}
    </p>
  )
}

export function WindowDrawerContent({ className, children }: WindowDrawerSlotProps) {
  return (
    <ScrollArea className="h-0 flex-1" data-slot="window-drawer-content">
      <div className={cn('p-4', className)}>{children}</div>
    </ScrollArea>
  )
}

export function WindowDrawerFooter({ className, children }: WindowDrawerSlotProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-end gap-2 [border-top-width:1px] [border-top-style:solid] [border-color:var(--a63-border-subtle)] p-3',
        className
      )}
      data-slot="window-drawer-footer"
    >
      {children}
    </div>
  )
}
