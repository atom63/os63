// Generates self-hosted abstract-gradient placeholder images for the slides
// template deck (replacing flaky external picsum.photos URLs). Each unique
// `/slide-media/<name>.svg` referenced by the template gets one deterministic
// SVG, themed by name prefix. Re-run: `node apps/web/scripts/generate-slide-placeholders.mjs`.

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const APP_ROOT = path.resolve(__dirname, '..')
const TEMPLATE = path.join(APP_ROOT, 'src/content/slides/slides-template.mdx')
const OUT_DIR = path.join(APP_ROOT, 'public/slide-media')

const WIDTH = 1920
const HEIGHT = 1080

// Deterministic string hash -> 32-bit seed (cyrb53-lite).
function hashSeed(str) {
  let h = 1779033703 ^ str.length
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353)
    h = (h << 13) | (h >>> 19)
  }
  return h >>> 0
}

// mulberry32 PRNG — reproducible per seed.
function prng(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Base hue + spread per name prefix, so a family of slides reads coherently.
function paletteFor(name) {
  if (name.startsWith('sys63')) return { base: 210, spread: 40, sat: 62, light: 52 } // cool blue/cyan
  if (name.startsWith('nexa')) return { base: 285, spread: 55, sat: 64, light: 54 } // violet/magenta
  if (name.startsWith('holo')) return { base: 0, spread: 360, sat: 70, light: 56 } // iridescent
  return { base: 220, spread: 16, sat: 10, light: 50 } // neutral (placeholder)
}

function hsl(h, s, l) {
  return `hsl(${((h % 360) + 360) % 360} ${s}% ${l}%)`
}

function buildSvg(name) {
  const rnd = prng(hashSeed(name))
  const { base, spread, sat, light } = paletteFor(name)
  const hueAt = t => base + (t - 0.5) * spread

  const baseFill = hsl(hueAt(rnd()), sat - 24, light - 34)

  const blobs = Array.from({ length: 3 }, (_, i) => {
    const cx = Math.round(rnd() * WIDTH)
    const cy = Math.round(rnd() * HEIGHT)
    const r = Math.round((0.45 + rnd() * 0.4) * WIDTH)
    const color = hsl(hueAt(rnd()), sat + (i === 0 ? 8 : 0), light + (rnd() * 18 - 6))
    return { id: `g${i}`, cx, cy, r, color }
  })

  const defs = blobs
    .map(
      b =>
        `<radialGradient id="${b.id}" cx="${b.cx}" cy="${b.cy}" r="${b.r}" gradientUnits="userSpaceOnUse">` +
        `<stop offset="0" stop-color="${b.color}" stop-opacity="0.95"/>` +
        `<stop offset="1" stop-color="${b.color}" stop-opacity="0"/>` +
        `</radialGradient>`
    )
    .join('')

  const layers = blobs
    .map(b => `<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#${b.id})"/>`)
    .join('')

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="Abstract placeholder ${name}">`,
    `<defs>${defs}`,
    `<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope="0.06"/></feComponentTransfer></filter>`,
    `<linearGradient id="vignette" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.28"/></linearGradient>`,
    `</defs>`,
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="${baseFill}"/>`,
    layers,
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#vignette)"/>`,
    `<rect width="${WIDTH}" height="${HEIGHT}" filter="url(#grain)"/>`,
    `<text x="${WIDTH - 28}" y="${HEIGHT - 24}" text-anchor="end" font-family="ui-monospace, monospace" font-size="22" fill="#fff" fill-opacity="0.5" letter-spacing="2">${name.toUpperCase()}</text>`,
    `</svg>`,
  ].join('')
}

async function main() {
  const mdx = await readFile(TEMPLATE, 'utf-8')
  const names = [
    ...new Set([...mdx.matchAll(/\/slide-media\/([a-z0-9-]+)\.svg/g)].map(m => m[1])),
  ].sort()
  if (names.length === 0) {
    console.error('No /slide-media/*.svg references found in the template.')
    process.exit(1)
  }
  await mkdir(OUT_DIR, { recursive: true })
  for (const name of names) {
    await writeFile(path.join(OUT_DIR, `${name}.svg`), buildSvg(name), 'utf-8')
  }
  console.log(`Generated ${names.length} placeholders in apps/web/public/slide-media/`)
  console.log(names.join(', '))
}

main()
