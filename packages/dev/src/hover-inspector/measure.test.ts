import { afterEach, describe, expect, it, vi } from 'vitest'

import { findGapBands, formatPx, measureElement } from './measure'

function rectOf(left: number, top: number, width: number, height: number) {
  return new DOMRect(left, top, width, height)
}

function mount(css: string, rect: DOMRect, className = '') {
  const element = document.createElement('div')
  element.className = className
  element.style.cssText = css
  element.getBoundingClientRect = () => rect
  document.body.append(element)
  return element
}

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

describe('formatPx', () => {
  it('rounds to one decimal and drops a trailing .0', () => {
    expect([12, 12.04, 7.46, 0.25].map(formatPx)).toEqual(['12', '12', '7.5', '0.3'])
  })
})

describe('measureElement', () => {
  it('measures the margin box and centres a chip in every non-zero band', () => {
    const element = mount(
      'margin: 10px 0 20px 30px; border: 2px solid; padding: 8px 16px;',
      rectOf(100, 200, 300, 100),
      'card wide'
    )
    const measured = measureElement(element)

    expect(measured.outer).toEqual({ height: 130, left: 70, top: 190, width: 330 })
    expect(measured.border).toEqual({ bottom: 2, left: 2, right: 2, top: 2 })
    expect(measured.chips).toEqual([
      { id: 'margin-top', label: '10', x: 250, y: 195 },
      { id: 'margin-bottom', label: '20', x: 250, y: 310 },
      { id: 'margin-left', label: '30', x: 85, y: 250 },
      { id: 'padding-top', label: '8', x: 250, y: 206 },
      { id: 'padding-right', label: '16', x: 390, y: 250 },
      { id: 'padding-bottom', label: '8', x: 250, y: 294 },
      { id: 'padding-left', label: '16', x: 110, y: 250 },
    ])
    expect(measured.info.label).toBe('div.card · 300 × 100')
  })

  it('counts a negative margin as none', () => {
    const measured = measureElement(mount('margin: -12px;', rectOf(50, 50, 100, 40)))

    expect(measured.outer).toEqual({ height: 40, left: 50, top: 50, width: 100 })
    expect(measured.chips).toEqual([])
  })

  it.each([
    ['above when there is room', rectOf(100, 200, 100, 40), 'above', 196],
    ['below when there is too little above', rectOf(100, 20, 100, 40), 'below', 64],
    ['inside when the element fills the viewport', rectOf(0, -50, 100, 5000), 'below', 4],
  ])('puts the info card %s', (_, rect, alignY, y) => {
    expect(measureElement(mount('', rect)).info).toMatchObject({ alignY, y })
  })

  it('describes layout, type and radius, and leaves out what the element does not have', () => {
    const text = mount(
      'display: flex; font: 500 14px/20px "Geist", sans-serif; border-radius: 12px;',
      rectOf(0, 100, 100, 20)
    )
    text.textContent = 'Label'

    expect(measureElement(text).info.rows).toEqual([
      { label: 'Layout', value: 'flex' },
      { label: 'Type', value: 'Geist 14/20 · 500' },
      { label: 'Radius', value: '12' },
    ])
    expect(measureElement(mount('', rectOf(0, 100, 100, 20))).info.rows).toEqual([
      { label: 'Layout', value: 'block' },
    ])
  })

  it('draws gaps for a flex row and none for a block', () => {
    const row = mount('display: flex; column-gap: 12px;', rectOf(0, 100, 212, 40))
    for (const left of [0, 112]) {
      const child = document.createElement('div')
      child.getBoundingClientRect = () => rectOf(left, 100, 100, 40)
      row.append(child)
    }

    expect(measureElement(row).gaps).toEqual([
      { height: 40, label: '12', left: 100, top: 100, width: 12 },
    ])
    row.style.display = 'block'
    expect(measureElement(row).gaps).toEqual([])
  })
})

describe('findGapBands', () => {
  const grid = [
    { height: 40, left: 0, top: 0, width: 50 },
    { height: 40, left: 60, top: 0, width: 50 },
    { height: 40, left: 0, top: 60, width: 50 },
    { height: 40, left: 60, top: 60, width: 50 },
  ]

  it('finds both axes of a grid, between neighbours only', () => {
    const bands = findGapBands(grid, 10, 20)

    expect(bands.filter(band => band.label === '10')).toHaveLength(2)
    expect(bands.filter(band => band.label === '20')).toHaveLength(2)
  })

  it('skips empty children and space the gap did not make', () => {
    expect(
      findGapBands(
        [
          { height: 40, left: 0, top: 0, width: 50 },
          { height: 0, left: 60, top: 0, width: 50 },
          { height: 40, left: 200, top: 0, width: 50 },
        ],
        10,
        0
      )
    ).toEqual([])
  })

  it('stops at 120 bands', () => {
    const cells = Array.from({ length: 100 }, (_, index) => ({
      height: 10,
      left: (index % 10) * 20,
      top: Math.floor(index / 10) * 20,
      width: 10,
    }))

    expect(findGapBands(cells, 10, 10)).toHaveLength(120)
  })
})
