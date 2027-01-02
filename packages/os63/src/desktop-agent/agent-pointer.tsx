import { AnimatePresence, motion, useReducedMotion, useTransform } from 'motion/react'
import { ROUND } from '../core/round'
import { cn } from '../core/cn'
import { agentPointer } from './pointer'
import { selectAgentStepLabel, selectIsAgentBusy, useDesktopAgent } from './store'

/** The agent's own pointer, over everything, with what it is doing beside it. It takes no press from anyone. */
export function AgentPointer() {
  const isShown = useDesktopAgent(selectIsAgentBusy)
  const isHeld = useDesktopAgent(state => state.status !== 'working')
  const label = useDesktopAgent(selectAgentStepLabel)
  const isStill = useReducedMotion()
  const scale = useTransform(agentPointer.isPressed, isPressed => (isPressed ? 0.86 : 1))
  // Near the end of the screen the label goes to the other side.
  const isNearEnd = useTransform(agentPointer.x, x => x > globalThis.innerWidth - 240)
  const labelX = useTransform(isNearEnd, isNear => (isNear ? 'calc(-100% - 28px)' : '0%'))
  const isNearBottom = useTransform(agentPointer.y, y => y > globalThis.innerHeight - 56)
  const labelY = useTransform(isNearBottom, isNear => (isNear ? 'calc(-100% - 28px)' : '0%'))

  return (
    <AnimatePresence>
      {isShown && (
        <motion.div
          animate={{ opacity: isHeld ? 0.5 : 1 }}
          aria-hidden
          className="pointer-events-none fixed top-0 left-0 z-[var(--a63-layer-tooltip)]"
          data-agent-hidden
          data-slot="agent-pointer"
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
          // eslint-disable-next-line atom63/no-inline-style -- where the pointer is, set each frame
          style={{ x: agentPointer.x, y: agentPointer.y }}
          transition={{ duration: isStill ? 0 : 0.2 }}
        >
          <motion.svg
            className="absolute -top-0.5 -left-0.5 size-6 origin-top-left overflow-visible"
            // eslint-disable-next-line atom63/no-inline-style -- how far it is pressed, set each frame
            style={{ scale }}
            viewBox="0 0 24 24"
          >
            <path
              className="stroke-background fill-primary"
              d="M2 2 L8.6 20.2 L11.6 12.4 L19.6 9.6 Z"
              strokeLinejoin="round"
              strokeWidth="1.75"
            />
          </motion.svg>
          <AnimatePresence initial={false} mode="wait">
            {label && !isHeld && (
              <motion.span
                animate={{ opacity: 1 }}
                className={cn(
                  'bg-primary text-primary-foreground shadow-elevation-2 absolute top-5 left-4 px-2 py-0.5 text-xs font-medium whitespace-nowrap',
                  ROUND
                )}
                exit={{ opacity: 0 }}
                initial={{ opacity: 0 }}
                key={label}
                // eslint-disable-next-line atom63/no-inline-style -- the side it goes to, read from where the pointer is
                style={{ x: labelX, y: labelY }}
                transition={{ duration: isStill ? 0 : 0.1 }}
              >
                {label}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
