import { cn } from '../../../../core/cn'

export const appCenterListItemClass = cn(
  'flex min-h-12 min-w-0 cursor-default items-center gap-3 rounded-md p-2 text-start',
  'transition-colors duration-fast motion-reduce:transition-none',
  'hover:bg-secondary/60 active:bg-secondary',
  'focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring'
)
