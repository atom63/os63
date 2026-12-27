import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { basename, extname, join, resolve } from 'node:path'
import sharp from 'sharp'

const ROOT = resolve(import.meta.dirname, '..')
const SOURCE_DIR = join(ROOT, 'packages/os63/src/theme-assets/wallpaper/assets')
const OUTPUT_DIR = join(ROOT, 'apps/web/public/wallpaper')

const MAX_WIDTH = 2440
const MAX_HEIGHT = 1440
const WEBP_QUALITY = 100
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.tiff'])

const categories = readdirSync(SOURCE_DIR).filter(entry => {
  const fullPath = join(SOURCE_DIR, entry)
  return statSync(fullPath).isDirectory() && entry !== '.gitkeep'
})

let processed = 0
let skipped = 0
let errors = 0

for (const category of categories) {
  const categorySource = join(SOURCE_DIR, category)
  const categoryOutput = join(OUTPUT_DIR, category)

  const files = readdirSync(categorySource).filter(f =>
    IMAGE_EXTENSIONS.has(extname(f).toLowerCase())
  )

  if (files.length === 0) continue

  mkdirSync(categoryOutput, { recursive: true })

  for (const file of files) {
    const inputPath = join(categorySource, file)
    const outputName = `${basename(file, extname(file))}.webp`
    const outputPath = join(categoryOutput, outputName)

    if (existsSync(outputPath)) {
      const inputStat = statSync(inputPath)
      const outputStat = statSync(outputPath)
      if (outputStat.mtimeMs >= inputStat.mtimeMs) {
        skipped++
        continue
      }
    }

    try {
      await sharp(inputPath)
        .resize(MAX_WIDTH, MAX_HEIGHT, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: WEBP_QUALITY })
        .toFile(outputPath)

      const inputSize = statSync(inputPath).size
      const outputSize = statSync(outputPath).size
      const ratio = ((1 - outputSize / inputSize) * 100).toFixed(1)

      console.log(
        `  ${category}/${file} → ${outputName}  (${formatSize(inputSize)} → ${formatSize(outputSize)}, ${ratio}% smaller)`
      )
      processed++
    } catch (err) {
      console.error(`  ✗ ${category}/${file}: ${err.message}`)
      errors++
    }
  }
}

console.log(`\nDone: ${processed} optimized, ${skipped} unchanged, ${errors} errors`)

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
