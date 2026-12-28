import { useEffect, useState } from 'react'
import { TITLE_BAR_HEIGHT } from '../../windowing/core/constants/layout'
import { getPixelsTone, getTopStrip, type ImageTone } from '../image-tone'

const SAMPLE_WIDTH = 64
const SAMPLE_HEIGHT = 4

async function readTopTone(src: string): Promise<ImageTone | null> {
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
    return getPixelsTone(context.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT).data)
  } catch {
    // The image did not load, or its pixels may not be read.
    return null
  }
}

/** How bright the strip under the menu bar is, for an image that fills the screen; null while unknown. */
export function useImageTopTone(src: string | null): ImageTone | null {
  const [measured, setMeasured] = useState<{ src: string; tone: ImageTone | null } | null>(null)

  useEffect(() => {
    if (!src) return
    let isCurrent = true
    void readTopTone(src).then(tone => {
      if (isCurrent) setMeasured({ src, tone })
    })
    return () => {
      isCurrent = false
    }
  }, [src])

  return measured && measured.src === src ? measured.tone : null
}
