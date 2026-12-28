import { cn } from '../utils'
import { type ClockTime, isNight } from './clock-time'

const DIAL = 200
const CENTER = DIAL / 2

function polar(angle: number, radius: number) {
  const radians = ((angle - 90) * Math.PI) / 180
  return { x: CENTER + radius * Math.cos(radians), y: CENTER + radius * Math.sin(radians) }
}

/** A hand with a thin neck at the pin and a thick blade. */
function Hand({ angle, length, slot }: { angle: number; length: number; slot: string }) {
  return (
    <g
      className="stroke-current"
      data-slot={slot}
      strokeLinecap="round"
      transform={`rotate(${angle} ${CENTER} ${CENTER})`}
    >
      <line strokeWidth={3.5} x1={CENTER} x2={CENTER} y1={CENTER} y2={CENTER - 18} />
      <line strokeWidth={8} x1={CENTER} x2={CENTER} y1={CENTER - 20} y2={CENTER - length} />
    </g>
  )
}

interface AnalogClockProps {
  className?: string
  /** What the clock is called, for people who cannot see it. */
  label: string
  /** Written on the dial, under the 12. */
  name?: string
  /** Minute marks around the edge. Too fine for a dial that shares its tile with others. */
  ticks?: boolean
  time: ClockTime
}

/** A clock face, white by day and black by night. It fills the width it is given, unless its class sets one. */
export function AnalogClock({ className, label, name, ticks = false, time }: AnalogClockProps) {
  const { hours, minutes, seconds } = time
  const night = isNight(time)
  const numeralRadius = ticks ? 74 : 79

  return (
    <svg
      aria-label={`${label}, ${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`}
      className={cn(
        'block aspect-square',
        night ? 'text-[color:var(--a63-on-media-foreground)]' : 'text-paper-foreground',
        className ?? 'w-full'
      )}
      data-night={night ? '' : undefined}
      data-slot="analog-clock"
      role="img"
      viewBox={`0 0 ${DIAL} ${DIAL}`}
    >
      <circle
        className={night ? 'fill-[color:var(--a63-media-stage)]' : 'fill-paper'}
        cx={CENTER}
        cy={CENTER}
        data-slot="analog-clock-face"
        r={CENTER}
      />

      {ticks &&
        Array.from({ length: 60 }, (_, minute) => {
          const from = polar(minute * 6, 96)
          const to = polar(minute * 6, 90)
          return (
            <line
              className="stroke-current"
              data-slot="analog-clock-marker"
              key={minute}
              opacity={minute % 5 === 0 ? 0.9 : 0.3}
              strokeLinecap="round"
              strokeWidth={1.5}
              x1={from.x}
              x2={to.x}
              y1={from.y}
              y2={to.y}
            />
          )
        })}

      {Array.from({ length: 12 }, (_, index) => {
        const hour = index + 1
        const { x, y } = polar(hour * 30, numeralRadius)
        return (
          <text
            className="fill-current font-medium"
            data-slot="analog-clock-numeral"
            dominantBaseline="central"
            fontSize={ticks ? 20 : 25}
            key={hour}
            textAnchor="middle"
            x={x}
            y={y}
          >
            {hour}
          </text>
        )
      })}

      {name && (
        <text
          className="fill-current"
          data-slot="analog-clock-name"
          fontSize={11}
          opacity={0.6}
          textAnchor="middle"
          x={CENTER}
          y={64}
        >
          {name}
        </text>
      )}

      <Hand angle={(hours % 12) * 30 + minutes / 2} length={50} slot="analog-clock-hour-hand" />
      <Hand angle={minutes * 6 + seconds / 10} length={78} slot="analog-clock-minute-hand" />
      <circle className="fill-current" cx={CENTER} cy={CENTER} r={6} />
      <line
        className="stroke-category-orange"
        data-slot="analog-clock-second-hand"
        strokeLinecap="round"
        strokeWidth={2}
        transform={`rotate(${seconds * 6} ${CENTER} ${CENTER})`}
        x1={CENTER}
        x2={CENTER}
        y1={CENTER + 18}
        y2={CENTER - 86}
      />
      <circle
        className="fill-category-orange"
        cx={CENTER}
        cy={CENTER}
        data-slot="analog-clock-pin"
        r={3.5}
      />
    </svg>
  )
}
