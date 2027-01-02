import { Checkbox, Label, Progress } from '@atom63/ui-react'
import { widgetInsetClass, type WidgetSize, widgetTypeClass } from '@atom63/ui-react/widgets'
import { WidgetHostedShell } from '@atom63/ui-react/widgets/runtime'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useNow } from '../local-time/clock-time'
import { cn } from '../utils'
import { type ChecklistItem, type ComposedBlock, type ComposedSpec, getDaysUntil } from './spec'

interface BlockProps<Kind extends ComposedBlock['kind']> {
  block: Extract<ComposedBlock, { kind: Kind }>
  size: WidgetSize
}

function Figure({ label, size, value }: { label: string; size: WidgetSize; value: string }) {
  return (
    <div className="gap-wu-6 flex min-w-0 flex-col">
      <span
        className={cn(
          'leading-none font-light tracking-tighter whitespace-nowrap tabular-nums',
          widgetTypeClass('display', size)
        )}
      >
        {value}
      </span>
      <span className={cn('text-muted-foreground truncate', widgetTypeClass('body', size))}>
        {label}
      </span>
    </div>
  )
}

function Countdown({ block, size }: BlockProps<'countdown'>) {
  const days = getDaysUntil(block.date, useNow())
  const count = Math.abs(days)
  const unit = count === 1 ? 'day' : 'days'
  return (
    <Figure
      label={days === 0 ? block.label : `${unit} ${days > 0 ? 'to' : 'since'} ${block.label}`}
      size={size}
      value={days === 0 ? 'Today' : String(count)}
    />
  )
}

function Share({ block, size }: BlockProps<'progress'>) {
  return (
    <div className="gap-wu-11 flex min-w-0 flex-col">
      <div className="gap-wu-11 flex items-baseline justify-between">
        <span className={cn('truncate', widgetTypeClass('body', size))}>{block.label}</span>
        <span className={cn('text-muted-foreground tabular-nums', widgetTypeClass('label', size))}>
          {Math.round(block.value)}%
        </span>
      </div>
      <Progress aria-label={block.label} value={block.value} />
    </div>
  )
}

function Checklist({
  block,
  onToggle,
  size,
}: BlockProps<'checklist'> & { onToggle: (item: ChecklistItem) => void }) {
  return (
    <ul className="gap-wu-11 flex min-w-0 flex-col">
      {block.items.map(item => (
        <li key={item.text}>
          <Label className="gap-wu-11 flex min-w-0 cursor-pointer items-center">
            <Checkbox checked={item.isDone} onCheckedChange={() => onToggle(item)} />
            <span
              className={cn(
                'duration-fast truncate font-normal transition-colors',
                item.isDone && 'text-muted-foreground line-through',
                widgetTypeClass('body', size)
              )}
            >
              {item.text}
            </span>
          </Label>
        </li>
      ))}
    </ul>
  )
}

export interface ComposedWidgetViewProps {
  /** Checks an item of the list, or clears it. */
  onToggle: (item: ChecklistItem) => void
  size: WidgetSize
  spec: ComposedSpec
}

/** A widget drawn from a description: its first part at 1×1, the others beside it at 2×1 and under it at 2×2. */
export function ComposedWidgetView({ onToggle, size, spec }: ComposedWidgetViewProps) {
  const isStill = useReducedMotion()
  const [first, ...rest] = spec.blocks

  const draw = (block: ComposedBlock) => {
    if (block.kind === 'countdown') return <Countdown block={block} size={size} />
    if (block.kind === 'progress') return <Share block={block} size={size} />
    if (block.kind === 'figure') {
      return <Figure label={block.label} size={size} value={block.value} />
    }
    return <Checklist block={block} onToggle={onToggle} size={size} />
  }

  /** Parts that come while it is on the desktop rise into place. */
  const place = (block: ComposedBlock, index: number) => (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="min-w-0"
      exit={{ opacity: 0 }}
      initial={{ opacity: 0, y: isStill ? 0 : 8 }}
      key={`${index}-${block.kind}`}
      transition={{ duration: isStill ? 0 : 0.28, ease: 'easeOut' }}
    >
      {draw(block)}
    </motion.div>
  )

  return (
    <WidgetHostedShell
      contentClassName="min-h-0 flex-1 p-0"
      contentKey={size}
      data-widget-kind="composed"
      data-widget-size={size}
      size={size}
    >
      <div
        className={cn(
          'flex size-full min-h-0 flex-col justify-between',
          widgetInsetClass(size, 'face')
        )}
        data-slot="composed-widget"
      >
        <span className={cn('truncate font-medium', widgetTypeClass('title', size))}>
          {spec.title}
        </span>
        <div
          className={cn(
            'min-w-0',
            size === 'medium' && rest.length > 0
              ? 'gap-wu-22 grid grid-cols-2 items-end'
              : 'gap-wu-22 flex flex-col'
          )}
        >
          <AnimatePresence initial={false}>{first && place(first, 0)}</AnimatePresence>
          {size !== 'small' && (
            <div className="gap-wu-16 flex min-w-0 flex-col">
              <AnimatePresence initial={false}>
                {rest.map((block, index) => place(block, index + 1))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </WidgetHostedShell>
  )
}
