import { describe, expect, it } from 'vitest'
import { getPixelsTone, getTopStrip } from './image-tone'

const pixels = (...colors: number[][]) => colors.flatMap(color => [...color, 255])

describe('getPixelsTone', () => {
  it('asks for the text with more contrast', () => {
    expect(getPixelsTone(pixels([95, 159, 232]))).toBe('light')
    expect(getPixelsTone(pixels([4, 6, 14]))).toBe('dark')
    expect(getPixelsTone(pixels([200, 0, 0]))).toBe('dark')
  })

  it('goes by the whole strip', () => {
    expect(getPixelsTone(pixels([255, 255, 255], [0, 0, 0], [0, 0, 0]))).toBe('light')
    expect(getPixelsTone(pixels([90, 90, 90], [0, 0, 0], [0, 0, 0]))).toBe('dark')
  })
})

describe('getTopStrip', () => {
  const image = { height: 2400, width: 3840 }

  it('reads the middle of the picture on a phone, which crops its sides', () => {
    expect(getTopStrip(image, { height: 800, width: 400 }, 30)).toEqual({
      height: 90,
      width: 1200,
      x: 1320,
      y: 0,
    })
  })

  it('starts below what a wide screen crops off the top', () => {
    expect(getTopStrip(image, { height: 960, width: 1920 }, 30)).toEqual({
      height: 60,
      width: 3840,
      x: 0,
      y: 240,
    })
  })
})
