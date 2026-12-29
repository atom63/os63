import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { basename, extname, join, resolve } from 'node:path'
import sharp from 'sharp'

const ROOT = resolve(import.meta.dirname, '..')
const SOURCE_DIR = join(ROOT, 'packages/os63/src/theme-assets/icons/assets')
const OUTPUT_DIR = join(ROOT, 'apps/web/public/icons')

const SIZES = [128, 256]
const WEBP_QUALITY = 95
const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.tiff'])

// Normalize every icon to a uniform "live area": trim the transparent border,
// then scale the content so its longest side fills TARGET_FILL of the canvas and
// re-center it on a transparent square. Source art has inconsistent internal
// padding (~73-84% fill), which made icons render at uneven sizes in the dock /
// taskbar. See #194. Re-run after editing masters: `node scripts/optimize-icons.mjs --force`.
const TARGET_FILL = 0.88
// The Windows set is drawn on one 48 grid with its own optical sizes (and the two bins share a
// frame), so it is only resized: trimming would also count its shadows as content.
const DRAWN_ON_GRID = /^windows/
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 }
const FORCE = process.argv.includes('--force')

const platforms = readdirSync(SOURCE_DIR).filter(entry => {
  const fullPath = join(SOURCE_DIR, entry)
  return statSync(fullPath).isDirectory() && entry !== '.gitkeep'
})

let processed = 0
let skipped = 0
let errors = 0

for (const platform of platforms) {
  const platformSource = join(SOURCE_DIR, platform)
  const platformOutput = join(OUTPUT_DIR, platform)

  const files = readdirSync(platformSource).filter(f =>
    IMAGE_EXTENSIONS.has(extname(f).toLowerCase())
  )

  if (files.length === 0) continue

  mkdirSync(platformOutput, { recursive: true })

  for (const file of files) {
    const inputPath = join(platformSource, file)
    const baseName = basename(file, extname(file))

    for (const size of SIZES) {
      const outputName = `${baseName}-${size}.webp`
      const outputPath = join(platformOutput, outputName)

      if (!FORCE && existsSync(outputPath)) {
        const inputStat = statSync(inputPath)
        const outputStat = statSync(outputPath)
        if (outputStat.mtimeMs >= inputStat.mtimeMs) {
          skipped++
          continue
        }
      }

      try {
        if (DRAWN_ON_GRID.test(platform)) {
          await sharp(inputPath)
            .resize(size, size)
            .webp({ quality: WEBP_QUALITY })
            .toFile(outputPath)
          report(platform, file, outputName, inputPath, outputPath)
          continue
        }

        const inner = Math.round(size * TARGET_FILL)
        const pad = Math.round((size - inner) / 2)
        // Trim transparent border to the content's bounding box first, so the
        // re-pad below produces the same live area regardless of source padding.
        const content = await sharp(inputPath).trim({ threshold: 10 }).toBuffer()
        await sharp(content)
          .resize(inner, inner, { fit: 'inside', background: TRANSPARENT })
          .extend({ top: pad, bottom: pad, left: pad, right: pad, background: TRANSPARENT })
          .resize(size, size, { fit: 'contain', background: TRANSPARENT })
          .webp({ quality: WEBP_QUALITY })
          .toFile(outputPath)

        report(platform, file, outputName, inputPath, outputPath)
      } catch (err) {
        console.error(`  ✗ ${platform}/${file} @${size}: ${err.message}`)
        errors++
      }
    }
  }
}

console.log(`\nDone: ${processed} optimized, ${skipped} unchanged, ${errors} errors`)

function report(platform, file, outputName, inputPath, outputPath) {
  const inputSize = statSync(inputPath).size
  const outputSize = statSync(outputPath).size
  const ratio = ((1 - outputSize / inputSize) * 100).toFixed(1)

  console.log(
    `  ${platform}/${file} → ${outputName}  (${formatSize(inputSize)} → ${formatSize(outputSize)}, ${ratio}% smaller)`
  )
  processed++
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
