import { useEffect, useState } from 'react'
import { TITLE_BAR_HEIGHT } from '../../windowing/core/constants/layout'
import { getStripTone, getTopStrip, type StripTone } from '../image-tone'

const SAMPLE_WIDTH = 64
const SAMPLE_HEIGHT = 4

async function readTopTone(src: string): Promise<StripTone | null> {
  try {
    const image = new Image()
    image.src = src
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = SAMPLE_WIDTH
    canvas.height = SAMPLE_HEIGHT
    const context = canvas.getContext('2d')
    if (!context) return null
    const { height, width, x, y } = getTopStrip(
      { height: image.naturalHeight, width: image.naturalWidth },
      { height: window.innerHeight, width: window.innerWidth },
      TITLE_BAR_HEIGHT
    )
    context.drawImage(image, x, y, width, height, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT)
    return getStripTone(context.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT).data, SAMPLE_WIDTH)
  } catch {
    // The image did not load, or its pixels may not be read.
    return null
  }
}

/**
 * How bright the strip under the menu bar is, for an image that fills the screen; null while
 * unknown. The last answer stands until the next image is read, as the last image does.
 */
export function useImageTopTone(src: string | null): StripTone | null {
  const [stripTone, setStripTone] = useState<StripTone | null>(null)

  useEffect(() => {
    if (!src) {
      setStripTone(null)
      return
    }
    let latest = 0
    const measure = () => {
      const current = ++latest
      void readTopTone(src).then(next => {
        if (current === latest) setStripTone(next)
      })
    }
    measure()
    // Another window shape shows another part of the image.
    window.addEventListener('resize', measure)
    return () => {
      latest = -1
      window.removeEventListener('resize', measure)
    }
  }, [src])

  return stripTone
}
