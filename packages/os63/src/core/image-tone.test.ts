import { describe, expect, it } from 'vitest'
import { getStripTone, getTopStrip } from './image-tone'

const pixels = (...colors: number[][]) => colors.flatMap(color => [...color, 255])

describe('getStripTone', () => {
  it('asks for the text with more contrast', () => {
    expect(getStripTone(pixels([95, 159, 232]), 1)).toEqual({ isEven: true, tone: 'light' })
    expect(getStripTone(pixels([4, 6, 14]), 1)).toEqual({ isEven: true, tone: 'dark' })
    expect(getStripTone(pixels([200, 0, 0]), 1).tone).toBe('dark')
  })

  it('says when one text colour cannot be read along the whole strip', () => {
    const white = [255, 255, 255]
    const black = [0, 0, 0]
    expect(getStripTone(pixels(white, black, black), 3)).toEqual({ isEven: false, tone: 'light' })
    expect(getStripTone(pixels(white, white, white, white), 2).isEven).toBe(true)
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
