import {
  type MotionValue,
  type SpringOptions,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react'
import { useRef } from 'react'

export interface UseLauncherItemMotionOptions {
  baseItemSize: number
  distance: number
  isFixedSize: boolean
  itemSize: number
  magnification: number
  mouseX: MotionValue<number>
  spring: SpringOptions
}

export function useLauncherItemMotion({
  baseItemSize,
  distance,
  isFixedSize,
  itemSize,
  magnification,
  mouseX,
  spring,
}: UseLauncherItemMotionOptions) {
  const ref = useRef<HTMLButtonElement>(null)
  const isHoveredMotion = useMotionValue(0)
  const disableMotion = isFixedSize
  const restingSize = disableMotion ? itemSize : baseItemSize

  const mouseDistance = useTransform(mouseX, val => {
    if (disableMotion) {
      return Number.POSITIVE_INFINITY
    }
    const rect = ref.current?.getBoundingClientRect() ?? {
      x: 0,
      width: restingSize,
    }
    return val - rect.x - restingSize / 2
  })

  const targetSize = useTransform(
    mouseDistance,
    [-distance, 0, distance],
    [restingSize, magnification, restingSize]
  )
  const size = useSpring(targetSize, spring)

  const resetMagnification = () => {
    if (disableMotion) {
      return
    }
    requestAnimationFrame(() => {
      mouseX.set(Number.POSITIVE_INFINITY)
      isHoveredMotion.set(0)
    })
  }

  const setHovered = (hovered: boolean) => {
    isHoveredMotion.set(hovered ? 1 : 0)
  }

  return {
    disableMotion,
    isHoveredMotion,
    ref,
    resetMagnification,
    restingSize,
    setHovered,
    size,
  }
}
