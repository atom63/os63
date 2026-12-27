/**
 * One shape of a skeleton, in widget design px: a small widget's canvas is
 * 256×256, a medium one 524×256 and a large one 524×524, the units the loaded
 * widgets lay out in, so each shape sits where the content it stands for lands.
 * Measured from the widget's outer edge.
 */
export interface SkeletonShape {
  h: number
  r: number
  /** `panel` stands for an opaque inset panel and is drawn as one; `on-panel`
   * shapes sit inside such a panel and take its colours. */
  surface?: 'on-panel' | 'panel'
  w: number
  x: number
  y: number
}

const FULL = 999

/** A run of text: `size` is the font size, the bar is about its x-height. */
export const text = (x: number, y: number, w: number, size = 12): SkeletonShape => ({
  h: Math.round(size * 0.75),
  r: FULL,
  w,
  x,
  y,
})

/** The small uppercase label most cards open with. */
export const eyebrow = (w: number, x = 21, y = 30): SkeletonShape => text(x, y, w, 10)

export const block = (x: number, y: number, w: number, h: number, r = 12): SkeletonShape => ({
  h,
  r,
  w,
  x,
  y,
})

export const circle = (x: number, y: number, d: number): SkeletonShape => block(x, y, d, d, FULL)

export const pill = (x: number, y: number, w: number, h = 38): SkeletonShape =>
  block(x, y, w, h, FULL)

/** An opaque inset panel, such as Location's clock, drawn in the panel's own colours. */
export const panel = (x: number, y: number, w: number, h: number, r = 12): SkeletonShape => ({
  ...block(x, y, w, h, r),
  surface: 'panel',
})

/** Shapes that sit inside a `panel`. List them after it. */
export const onPanel = (...shapes: SkeletonShape[]): SkeletonShape[] =>
  shapes.map(shape => ({ ...shape, surface: 'on-panel' }))
