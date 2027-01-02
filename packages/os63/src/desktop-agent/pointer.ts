import { motionValue } from 'motion/react'
import type { ScreenPoint } from './types'

/** Where the agent's pointer is. Motion values, so that moving it renders nothing. */
export const agentPointer = {
  isPressed: motionValue(false),
  x: motionValue(0),
  y: motionValue(0),
}

export function placeAgentPointer({ x, y }: ScreenPoint): void {
  agentPointer.x.set(x)
  agentPointer.y.set(y)
}
