import { cn } from '../../../../core/cn'

export const appCenterListItemClass = cn(
  'flex min-h-12 min-w-0 items-center gap-3 rounded-lg px-2.5 py-2 text-start text-sm',
  'transition-[background,transform] duration-fast motion-reduce:transition-none',
  'hover:bg-muted/70 active:scale-[0.99]',
  ' focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary/35'
)

export const appCenterIconButtonClass = cn(
  'flex items-center justify-center rounded-md transition-[background,transform] duration-fast motion-reduce:transition-none',
  'hover:bg-foreground/5 active:scale-95',
  ' focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-primary/35'
)
