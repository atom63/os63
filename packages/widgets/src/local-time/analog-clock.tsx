import { memo, useEffect, useState } from 'react'
import { wu } from '@atom63/ui-react/widgets'
import { cn } from '../utils'

interface AnalogClockProps {
  className?: string
  /**
   * Diameter in DESIGN px, against the 256 authoring canvas — not CSS px.
   *
   * This is an authoring-convention choice, not a scaling fix. `WidgetViewport`
   * wraps the widget in a transform-scaled canvas, so the previous raw CSS px
   * on the SVG's `width` / `height` scaled with the host exactly as design px
   * does; 164 and 204 were picked to render the same 120px and 150px face at
   * the canonical cell. The reason to prefer design px is that every other
   * length in this widget is authored on the 256 canvas, so the dial now moves
   * with them instead of having to be converted by hand.
   *
   * Geometry is all derived from `size` in viewBox units, so sizing the box in
   * design px and letting the viewBox do the scaling keeps every stroke
   * proportional.
   */
  size?: number
}

export const AnalogClock = memo(({ size = 110, className }: AnalogClockProps) => {
  const [time, setTime] = useState<Date | null>(null)

  useEffect(() => {
    setTime(new Date())
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  if (!time) {
    return (
      <div
        className={cn('bg-muted rounded-full', className)}
        style={{ width: wu(size), height: wu(size) }}
      />
    )
  }

  const hours = time.getHours() % 12
  const minutes = time.getMinutes()
  const seconds = time.getSeconds()

  const hourAngle = (hours + minutes / 60) * 30
  const minuteAngle = (minutes + seconds / 60) * 6
  const secondAngle = seconds * 6

  const center = size / 2
  const hourLength = size * 0.25
  const minuteLength = size * 0.35
  const secondLength = size * 0.38

  return (
    <svg
      aria-label="Analog Clock"
      className={cn('text-foreground', className)}
      data-slot="analog-clock"
      role="img"
      style={{ width: wu(size), height: wu(size) }}
      viewBox={`0 0 ${size} ${size}`}
    >
      <title>Analog clock</title>
      <circle
        className="fill-muted stroke-border"
        cx={center}
        data-slot="analog-clock-face"
        cy={center}
        r={center - 2}
        strokeWidth={1.5}
      />

      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i * 30 - 90) * (Math.PI / 180)
        const innerRadius = size * 0.38
        const outerRadius = size * 0.42
        const x1 = center + innerRadius * Math.cos(angle)
        const y1 = center + innerRadius * Math.sin(angle)
        const x2 = center + outerRadius * Math.cos(angle)
        const y2 = center + outerRadius * Math.sin(angle)
        return (
          <line
            className="stroke-muted-foreground"
            data-slot="analog-clock-marker"
            // Static clock markers
            key={i}
            strokeLinecap="round"
            strokeWidth={i % 3 === 0 ? 2 : 1}
            x1={x1}
            x2={x2}
            y1={y1}
            y2={y2}
          />
        )
      })}

      <line
        className="stroke-foreground"
        data-slot="analog-clock-hour-hand"
        strokeLinecap="round"
        strokeWidth={3}
        transform={`rotate(${hourAngle}, ${center}, ${center})`}
        x1={center}
        x2={center}
        y1={center}
        y2={center - hourLength}
      />
      <line
        className="stroke-foreground"
        data-slot="analog-clock-minute-hand"
        strokeLinecap="round"
        strokeWidth={2}
        transform={`rotate(${minuteAngle}, ${center}, ${center})`}
        x1={center}
        x2={center}
        y1={center}
        y2={center - minuteLength}
      />
      <line
        className="stroke-primary"
        data-slot="analog-clock-second-hand"
        strokeLinecap="round"
        strokeWidth={1}
        transform={`rotate(${secondAngle}, ${center}, ${center})`}
        x1={center}
        x2={center}
        y1={center + size * 0.08}
        y2={center - secondLength}
      />
      <circle className="fill-primary" cx={center} cy={center} data-slot="analog-clock-pin" r={3} />
    </svg>
  )
})

AnalogClock.displayName = 'AnalogClock'
