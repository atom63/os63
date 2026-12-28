export type ImageTone = 'dark' | 'light'

// Black and white text have equal contrast on this relative luminance (WCAG).
const EQUAL_CONTRAST_LUMINANCE = 0.179

function toLinear(channel: number) {
  const value = channel / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

/** `light` where dark text reads better on these RGBA pixels, `dark` where light text does. */
export function getPixelsTone(pixels: ArrayLike<number>): ImageTone {
  let luminance = 0
  for (let i = 0; i < pixels.length; i += 4) {
    luminance +=
      0.2126 * toLinear(pixels[i]) +
      0.7152 * toLinear(pixels[i + 1]) +
      0.0722 * toLinear(pixels[i + 2])
  }
  return luminance / (pixels.length / 4) > EQUAL_CONTRAST_LUMINANCE ? 'light' : 'dark'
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
