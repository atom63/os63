import { describe, expect, it } from 'vitest'
import { canPour, getGenieRow, getStripMatrix } from './genie-geometry'

const from = { height: 600, width: 900, x: 60, y: 80 }
const to = { height: 29, width: 44, x: 820, y: 842 }

/** Where a matrix takes a point, as the browser works it out. */
const project = (matrix: string, x: number, y: number) => {
  const m = matrix.slice('matrix3d('.length, -1).split(',').map(Number)
  const at = (row: number) => (m[row] ?? 0) * x + (m[4 + row] ?? 0) * y + (m[12 + row] ?? 0)
  return { x: at(0) / at(3), y: at(1) / at(3) }
}

describe('a window poured into the Dock', () => {
  it('starts as the window and lands as its picture', () => {
    for (const [time, rect] of [
      [0, from],
      [1, to],
    ] as const) {
      const top = getGenieRow(from, to, time, 0)
      const bottom = getGenieRow(from, to, time, 1)
      expect(top.start).toBeCloseTo(rect.x)
      expect(top.end).toBeCloseTo(rect.x + rect.width)
      expect(top.y).toBeCloseTo(rect.y)
      expect(bottom.start).toBeCloseTo(rect.x)
      expect(bottom.y).toBeCloseTo(rect.y + rect.height)
    }
  })

  it('only ever goes down, and never folds over itself', () => {
    for (let along = 0; along <= 1; along += 0.1) {
      let last = Number.NEGATIVE_INFINITY
      for (let time = 0; time <= 1; time += 0.02) {
        const row = getGenieRow(from, to, time, along)
        expect(row.y).toBeGreaterThanOrEqual(last - 1e-6)
        expect(row.end).toBeGreaterThan(row.start)
        last = row.y
      }
    }
  })

  it('draws neighbouring strips to one line', () => {
    const rows = [0.3, 0.35, 0.4].map(along => getGenieRow(from, to, 0.5, along))
    const [a, b, c] = rows
    if (!a || !b || !c) throw new Error('No rows')
    const strip = { height: 30, width: 900 }
    const upper = getStripMatrix(strip, a, b)
    const lower = getStripMatrix(strip, b, c)
    for (const x of [0, 450, 900]) {
      const end = project(upper, x, strip.height)
      const start = project(lower, x, 0)
      expect(end.x).toBeCloseTo(start.x, 3)
      expect(end.y).toBeCloseTo(start.y, 3)
    }
    expect(project(upper, 0, 0).x).toBeCloseTo(a.start, 3)
    expect(project(upper, 900, 0).x).toBeCloseTo(a.end, 3)
  })

  it('needs room for a neck', () => {
    expect(canPour(from, to)).toBe(true)
    expect(canPour({ ...from, y: 800 }, to)).toBe(false)
  })
})
