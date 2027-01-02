import { Checkbox, Label, Progress, Skeleton } from '@atom63/ui-react'
import { widgetInsetClass, type WidgetSize, widgetTypeClass } from '@atom63/ui-react/widgets'
import { WidgetHostedShell } from '@atom63/ui-react/widgets/runtime'
import { motion, useReducedMotion } from 'motion/react'
import { useNow } from '../local-time/clock-time'
import { cn } from '../utils'
import { type ChecklistItem, type ComposedBlock, type ComposedSpec, getDaysUntil } from './spec'

interface BlockProps<Kind extends ComposedBlock['kind']> {
  block: Extract<ComposedBlock, { kind: Kind }>
  /** Its place is kept, and it is not drawn yet. */
  isPending: boolean
  size: WidgetSize
}

interface WordsProps {
  children: string
  className?: string
  isPending: boolean
}

/** A line of text, or a bar as long as it, on the same line of type. */
function Words({ children, className, isPending }: WordsProps) {
  return (
    <span className={className}>
      {isPending ? (
        <Skeleton
          animated={false}
          className="max-w-full"
          shape="line"
          // eslint-disable-next-line atom63/no-inline-style -- as long as the words it stands for
          style={{ width: `${Math.max(children.length * 0.75, 2)}ch` }}
          tone="ink"
        />
      ) : (
        children
      )}
    </span>
  )
}

interface FigureProps {
  isPending: boolean
  label: string
  size: WidgetSize
  value: string
}

function Figure({ isPending, label, size, value }: FigureProps) {
  return (
    <div className="gap-wu-6 flex min-w-0 flex-col">
      <Words
        className={cn(
          'leading-none font-light tracking-tighter whitespace-nowrap tabular-nums',
          widgetTypeClass('display', size)
        )}
        isPending={isPending}
      >
        {value}
      </Words>
      <Words
        className={cn('text-muted-foreground truncate', widgetTypeClass('body', size))}
        isPending={isPending}
      >
        {label}
      </Words>
    </div>
  )
}

function Countdown({ block, isPending, size }: BlockProps<'countdown'>) {
  const days = getDaysUntil(block.date, useNow())
  const count = Math.abs(days)
  const unit = count === 1 ? 'day' : 'days'
  return (
    <Figure
      isPending={isPending}
      label={days === 0 ? block.label : `${unit} ${days > 0 ? 'to' : 'since'} ${block.label}`}
      size={size}
      value={days === 0 ? 'Today' : String(count)}
    />
  )
}

function Share({ block, isPending, size }: BlockProps<'progress'>) {
  return (
    <div className="gap-wu-11 flex min-w-0 flex-col">
      <div className="gap-wu-11 flex items-baseline justify-between">
        <Words className={cn('truncate', widgetTypeClass('body', size))} isPending={isPending}>
          {block.label}
        </Words>
        <Words
          className={cn('text-muted-foreground tabular-nums', widgetTypeClass('label', size))}
          isPending={isPending}
        >
          {`${Math.round(block.value)}%`}
        </Words>
      </div>
      <Progress aria-label={block.label} value={isPending ? 0 : block.value} />
    </div>
  )
}

function Checklist({
  block,
  isPending,
  onToggle,
  size,
}: BlockProps<'checklist'> & { onToggle: (item: ChecklistItem) => void }) {
  return (
    <ul className="gap-wu-11 flex min-w-0 flex-col">
      {block.items.map(item => (
        <li key={item.text}>
          <Label className="gap-wu-11 flex min-w-0 cursor-pointer items-center">
            <Checkbox
              checked={!isPending && item.isDone}
              disabled={isPending}
              onCheckedChange={() => onToggle(item)}
            />
            <Words
              className={cn(
                'duration-fast truncate font-normal transition-colors',
                item.isDone && 'text-muted-foreground line-through',
                widgetTypeClass('body', size)
              )}
              isPending={isPending}
            >
              {item.text}
            </Words>
          </Label>
        </li>
      ))}
    </ul>
  )
}

export interface ComposedWidgetViewProps {
  /** How many of its parts are drawn while it is being made. The others have their place. */
  drawnCount?: number
  /** Checks an item of the list, or clears it. */
  onToggle: (item: ChecklistItem) => void
  size: WidgetSize
  spec: ComposedSpec
}

/** A widget drawn from a description: its first part at 1×1, the others beside it at 2×1 and under it at 2×2. */
export function ComposedWidgetView({ drawnCount, onToggle, size, spec }: ComposedWidgetViewProps) {
  const isStill = useReducedMotion()
  const [first, ...rest] = spec.blocks
  const isBeside = size === 'medium' && rest.length > 0

  const draw = (block: ComposedBlock, isPending: boolean) => {
    const shared = { isPending, size }
    if (block.kind === 'countdown') return <Countdown block={block} {...shared} />
    if (block.kind === 'progress') return <Share block={block} {...shared} />
    if (block.kind === 'figure') {
      return <Figure label={block.label} value={block.value} {...shared} />
    }
    return <Checklist block={block} onToggle={onToggle} {...shared} />
  }

  /** A part fades in over its placeholder, in the same place and at the same size. */
  const place = (block: ComposedBlock, index: number) => {
    const isPending = drawnCount !== undefined && index >= drawnCount
    return (
      <div className="min-w-0" data-composed-part={isPending ? 'pending' : 'drawn'} key={index}>
        <motion.div
          animate={{ opacity: 1 }}
          aria-hidden={isPending || undefined}
          inert={isPending}
          initial={drawnCount === undefined ? false : { opacity: 0 }}
          key={String(isPending)}
          transition={{ duration: isStill ? 0 : 0.28, ease: 'easeOut' }}
        >
          {draw(block, isPending)}
        </motion.div>
      </div>
    )
  }

  const title = (
    <span className={cn('truncate font-medium', widgetTypeClass('title', size))}>{spec.title}</span>
  )

  return (
    <WidgetHostedShell
      aria-busy={drawnCount !== undefined && drawnCount < spec.blocks.length}
      contentClassName="min-h-0 flex-1 p-0"
      contentKey={size}
      data-widget-kind="composed"
      data-widget-size={size}
      size={size}
    >
      <div
        className={cn(
          'size-full min-h-0',
          isBeside ? 'gap-wu-22 grid grid-cols-2' : 'flex flex-col justify-between',
          widgetInsetClass(size, 'face')
        )}
        data-slot="composed-widget"
      >
        {isBeside ? (
          <>
            <div className="flex min-w-0 flex-col justify-between">
              {title}
              {first && place(first, 0)}
            </div>
            <div className="gap-wu-16 flex min-w-0 flex-col justify-center">
              {rest.map((block, index) => place(block, index + 1))}
            </div>
          </>
        ) : (
          <>
            {title}
            <div className="gap-wu-22 flex min-w-0 flex-col">
              {first && place(first, 0)}
              {size !== 'small' && rest.length > 0 && (
                <div className="gap-wu-16 flex min-w-0 flex-col">
                  {rest.map((block, index) => place(block, index + 1))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </WidgetHostedShell>
  )
}
