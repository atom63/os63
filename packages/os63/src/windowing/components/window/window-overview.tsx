import { type IconName, Icons } from '@atom63/icons/icons'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { memo, type ReactNode, useMemo } from 'react'
import { cn } from '../../core/cn'
import { useWindowConstraintArea } from '../../core/hooks/use-window-constraint-area'
import { OVERVIEW_Z_INDEX } from '../../core/overview-stack'
import type { AppPreviewMetadata } from '../../core/types'
import {
  getWindowOverviewCellCenter,
  getWindowOverviewScale,
} from '../../core/window-overview-layout'
import { resolveWindowPreview } from '../../core/window-preview'
import { WINDOW_TRANSITION } from '../../core/window-transitions'
import { useWindowOverviewLayout } from './hooks/use-window-overview-layout'
import { useWindowManager } from './stores/window-manager'
import { useOverviewWindows } from './stores/window-manager-selectors'

function isIconName(value: unknown): value is IconName {
  return typeof value === 'string' && value in Icons
}

function renderPreviewIcon(preview: AppPreviewMetadata): ReactNode {
  if (isIconName(preview.icon)) {
    const Icon = Icons[preview.icon]
    return <Icon className="size-5" />
  }

  if (preview.icon && typeof preview.icon !== 'string') {
    return preview.icon
  }

  return <Icons.appWindow className="size-5" />
}

interface OverviewLabelProps {
  index: number
  left: number
  preview: AppPreviewMetadata
  top: number
}

const OverviewLabel = memo(function OverviewLabel({
  index,
  left,
  preview,
  top,
}: OverviewLabelProps) {
  const prefersReducedMotion = useReducedMotion()

  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="pointer-events-none absolute flex -translate-x-1/2 items-center gap-2"
      initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
      style={{ left, top }}
      transition={{
        type: 'tween',
        ...(prefersReducedMotion ? WINDOW_TRANSITION.fast : WINDOW_TRANSITION.medium),
        delay: prefersReducedMotion ? 0 : 0.08 + index * 0.04,
      }}
    >
      <span className="text-on-media-foreground drop-shadow-on-media-strong flex size-6 shrink-0 items-center justify-center">
        {renderPreviewIcon(preview)}
      </span>
      <span
        className={cn(
          'text-on-media-foreground max-w-52 truncate text-sm font-semibold',
          'text-shadow-on-media'
        )}
      >
        {preview.title}
      </span>
    </motion.div>
  )
})

export function WindowOverview() {
  const isOpen = useWindowManager(state => state.isOverviewOpen)
  const closeOverview = useWindowManager(state => state.closeOverview)
  const apps = useWindowManager(state => state.apps)
  const windows = useOverviewWindows()
  const overviewLayout = useWindowOverviewLayout(windows.length, isOpen)
  const constraintArea = useWindowConstraintArea()
  const prefersReducedMotion = useReducedMotion()

  const overviewLabels = useMemo(() => {
    if (!overviewLayout) {
      return []
    }

    const { grid, isMobile, viewportSize } = overviewLayout

    return windows.map((window, index) => {
      const center = getWindowOverviewCellCenter(
        index,
        grid,
        viewportSize.width,
        viewportSize.height,
        isMobile
      )
      const scale = getWindowOverviewScale(
        window.size.width,
        window.size.height,
        grid.cellWidth,
        grid.cellHeight
      )

      return {
        id: window.id,
        index,
        left: center.x,
        preview: resolveWindowPreview(apps.get(window.appId), window),
        top: center.y + (window.size.height * scale) / 2 + 10,
      }
    })
  }, [apps, overviewLayout, windows])

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          animate={{ opacity: 1 }}
          aria-label="Window overview"
          aria-modal="true"
          className="pointer-events-none fixed inset-0"
          data-slot="window-overview"
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
          role="dialog"
          style={{ zIndex: OVERVIEW_Z_INDEX.backdrop }}
          transition={{ type: 'tween', ...WINDOW_TRANSITION.overview }}
        >
          {/* Scrim covers the full viewport (including the dock/taskbar). */}
          <button
            aria-label="Close window overview"
            className="pointer-events-auto absolute inset-0 cursor-default bg-(--a63-scrim)"
            onClick={closeOverview}
            type="button"
          />

          <motion.div
            animate={{ opacity: 1 }}
            className="pointer-events-none absolute inset-x-0"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            style={{
              // Labels live in the window-stage region (between menu bar and
              // dock/taskbar) so they line up with the scaled window thumbnails.
              top: constraintArea.insets.topInset,
              bottom: constraintArea.insets.bottomInset,
              zIndex: OVERVIEW_Z_INDEX.label,
            }}
            transition={{
              type: 'tween',
              ...(prefersReducedMotion ? WINDOW_TRANSITION.fast : WINDOW_TRANSITION.overview),
              delay: prefersReducedMotion ? 0 : 0.06,
            }}
          >
            {overviewLabels.length > 0 ? (
              overviewLabels.map(label => (
                <OverviewLabel
                  index={label.index}
                  key={label.id}
                  left={label.left}
                  preview={label.preview}
                  top={label.top}
                />
              ))
            ) : (
              <motion.p
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
                  'text-on-media-foreground text-shadow-on-media text-sm font-semibold'
                )}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                transition={{ type: 'tween', ...WINDOW_TRANSITION.medium }}
              >
                No open windows
              </motion.p>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
