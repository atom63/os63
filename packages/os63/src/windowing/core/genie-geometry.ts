export interface GenieRect {
  height: number
  width: number
  x: number
  y: number
}

/** One row of the window: where its two ends are. */
export interface GenieRow {
  end: number
  start: number
  y: number
}

const clamp = (value: number) => Math.min(1, Math.max(0, value))
const between = (time: number, start: number, end: number) => clamp((time - start) / (end - start))
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount
const easeInOutSine = (value: number) => (1 - Math.cos(Math.PI * value)) / 2
const easeInOutCubic = (value: number) =>
  value < 0.5 ? 4 * value ** 3 : 1 - (2 - 2 * value) ** 3 / 2

/** The least way down that still bends. A window lower than this has no room for a neck. */
const MIN_DROP = 80

/** Whether the window stands far enough above its place to be poured into it. */
export const canPour = (from: GenieRect, to: GenieRect) => to.y - from.y >= MIN_DROP

/**
 * Where the row at `along` (0 is the top of the window, 1 the bottom) is at `time` (0 is the window in
 * its place, 1 the picture in the Dock).
 *
 * Two curves run from the sides of the window to the sides of its place. First they close in and the
 * bottom reaches down, then the whole window slides along them. It lands as the exact shape of its place.
 */
export function getGenieRow(from: GenieRect, to: GenieRect, time: number, along: number): GenieRow {
  const narrowing = easeInOutSine(between(time, 0, 0.45))
  const top = mix(from.y, to.y, easeInOutSine(between(time, 0.3, 1)))
  const bottom = mix(from.y + from.height, to.y + to.height, easeInOutCubic(between(time, 0, 0.62)))
  const y = mix(top, bottom, along)
  const depth = narrowing * easeInOutSine(between(y, from.y, to.y))
  return {
    end: mix(from.x + from.width, to.x + to.width, depth),
    start: mix(from.x, to.x, depth),
    y,
  }
}

/**
 * The matrix that draws a flat strip between two rows. A plain scale would leave steps at the sides;
 * this one slants them, so neighbouring strips meet in one line.
 */
export function getStripMatrix(
  strip: { height: number; width: number },
  top: GenieRow,
  bottom: GenieRow
): string {
  const topWidth = Math.max(top.end - top.start, 0.01)
  const bottomWidth = Math.max(bottom.end - bottom.start, 0.01)
  const ratio = topWidth / bottomWidth
  const tilt = (ratio - 1) / strip.height
  const values = [
    [topWidth / strip.width, 0, 0, 0],
    [
      (bottom.start * ratio - top.start) / strip.height,
      (Math.max(bottom.y - top.y, 0.01) * ratio) / strip.height + tilt * top.y,
      0,
      tilt,
    ],
    [0, 0, 1, 0],
    [top.start, top.y, 0, 1],
  ]
  return `matrix3d(${values.flat().join(',')})`
}
