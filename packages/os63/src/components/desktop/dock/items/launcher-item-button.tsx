import {
  type HTMLMotionProps,
  type MotionValue,
  motion,
  useSpring,
  useTransform,
} from 'motion/react'
import { type ReactNode, type Ref, useCallback, useRef } from 'react'
import { cn } from '../../../../core/cn'
import { DOCK_CONFIG } from '../config'
import { useLauncher } from '../launcher-context'

interface LauncherItemButtonProps extends Omit<HTMLMotionProps<'button'>, 'children' | 'style'> {
  /** What fills the button, which may follow its size. */
  children: ReactNode | ((size: MotionValue<number>) => ReactNode)
  ref?: Ref<HTMLButtonElement>
}

/** The button of one launcher item. In a Dock it grows as the pointer comes near. */
export function LauncherItemButton({
  children,
  className,
  ref,
  ...props
}: LauncherItemButtonProps) {
  const { behavior, itemSize, magnifiedSize, mouseX } = useLauncher()
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const setRef = useCallback(
    (element: HTMLButtonElement | null) => {
      buttonRef.current = element
      if (typeof ref === 'function') ref(element)
      else if (ref) ref.current = element
    },
    [ref]
  )
  const target = useTransform(mouseX, x => {
    const rect = buttonRef.current?.getBoundingClientRect()
    if (!rect || !Number.isFinite(x)) return itemSize
    const distance = Math.abs(x - rect.x - rect.width / 2)
    // A wave: flat over the pointer, and flat again where it ends.
    const nearness =
      (1 + Math.cos(Math.PI * Math.min(1, distance / (itemSize * DOCK_CONFIG.reach)))) / 2
    return itemSize + (magnifiedSize - itemSize) * nearness
  })
  const size = useSpring(target, DOCK_CONFIG.spring)

  return (
    <motion.button
      data-launcher-variant={behavior.variant}
      type="button"
      {...props}
      className={cn(
        // Block-level `flex`: an inline-level button sits on the text baseline of its wrapper, which
        // then keeps a few px of descender space below it.
        'group/launcher focus-visible:outline-ring relative flex min-h-0 min-w-0 shrink-0 items-center justify-center rounded-xl outline-offset-1 focus-visible:outline-2',
        className
      )}
      ref={setRef}
      style={{ height: size, width: size }}
    >
      {typeof children === 'function' ? children(size) : children}
    </motion.button>
  )
}
