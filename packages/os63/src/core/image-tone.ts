export interface StripTone {
  /** Whether text in the tone's colour has 4.5:1 contrast everywhere along the strip. */
  isEven: boolean
  tone: 'dark' | 'light'
}

// Black and white text have equal contrast on this relative luminance (WCAG).
const EQUAL_CONTRAST_LUMINANCE = 0.179

function toLinear(channel: number) {
  const value = channel / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

function getContrast(a: number, b: number) {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

/**
 * The tone of a strip of RGBA pixels, `width` to a row: `light` where dark text reads better on
 * the whole of it, `dark` where light text does.
 */
export function getStripTone(pixels: ArrayLike<number>, width: number): StripTone {
  const rows = pixels.length / 4 / width
  const columns = Array.from({ length: width }, (_, column) => {
    let luminance = 0
    for (let row = 0; row < rows; row++) {
      const i = (row * width + column) * 4
      luminance +=
        0.2126 * toLinear(pixels[i]) +
        0.7152 * toLinear(pixels[i + 1]) +
        0.0722 * toLinear(pixels[i + 2])
    }
    return luminance / rows
  })
  const average = columns.reduce((sum, luminance) => sum + luminance, 0) / width
  const tone = average > EQUAL_CONTRAST_LUMINANCE ? 'light' : 'dark'
  const text = tone === 'light' ? 0 : 1
  return { isEven: columns.every(luminance => getContrast(luminance, text) >= 4.5), tone }
}

/**
 * The strip a menu bar covers on an image drawn with `object-fit: cover`, in image pixels.
 */
export function getTopStrip(
  image: { height: number; width: number },
  view: { height: number; width: number },
  stripHeight: number
) {
  const scale = Math.max(view.width / image.width, view.height / image.height)
  const width = view.width / scale
  return {
    height: stripHeight / scale,
    width,
    x: (image.width - width) / 2,
    y: (image.height - view.height / scale) / 2,
  }
}
