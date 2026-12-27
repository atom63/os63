import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import sharp from 'sharp'

/**
 * Screenshots a short list of Storybook stories in two static Storybook builds
 * (the PR's base and its head), diffs each pair, and writes the images plus a
 * Markdown comment body for the PR.
 *
 * It is the capture half of .github/workflows/pr-screenshots.yml. The workflow
 * builds both Storybooks; this script never builds anything, so it can also be
 * run by hand against two `storybook-static` folders:
 *
 *   BASE_STORYBOOK=/tmp/base HEAD_STORYBOOK=apps/storybook/storybook-static \
 *   OUT_DIR=/tmp/shots node scripts/pr-screenshots/capture.mjs
 *
 * Report-only by design: it exits 0 whenever it managed to write a comment,
 * even if stories failed to render. A failure becomes a line in the comment.
 *
 * Inputs (environment):
 *   HEAD_STORYBOOK    static Storybook built from the PR head (required)
 *   BASE_STORYBOOK    static Storybook built from the base; missing or empty
 *                     means the base build failed, and only PR shots are shown
 *   OUT_DIR           where images, comment.md and summary.json go (required)
 *   IMAGE_URL_PREFIX  URL the images will be served from once published; the
 *                     comment links images as `${IMAGE_URL_PREFIX}/<file>`
 *   PR_HEAD_SHA, PR_BASE_SHA, RUN_URL   shown in the comment
 */

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url))
const config = JSON.parse(readFileSync(path.join(scriptDirectory, 'stories.json'), 'utf8'))

const COMMENT_MARKER = '<!-- pr-screenshots -->'
/** A channel must move further than this before a pixel counts as changed (anti-aliasing noise). */
const CHANNEL_TOLERANCE = 24

const headDirectory = requiredEnv('HEAD_STORYBOOK')
const outDirectory = requiredEnv('OUT_DIR')
const baseDirectory = process.env.BASE_STORYBOOK ?? ''
const hasBase = baseDirectory !== '' && existsSync(path.join(baseDirectory, 'iframe.html'))
const imageUrlPrefix = (process.env.IMAGE_URL_PREFIX ?? '.').replace(/\/$/, '')
const headSha = (process.env.PR_HEAD_SHA ?? '').slice(0, 7)
const baseSha = (process.env.PR_BASE_SHA ?? '').slice(0, 7)
const runUrl = process.env.RUN_URL ?? ''

function requiredEnv(name) {
  const value = process.env[name]
  if (value === undefined || value === '') {
    console.error(`${name} is required`)
    process.exit(1)
  }
  return value
}

const CONTENT_TYPES = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.mjs': 'text/javascript',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

/** A static file server for one storybook-static folder, on a free port. */
function serve(root) {
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://localhost')
    const relative = path.normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '')
    let file = path.join(root, relative)
    if (!file.startsWith(root)) {
      response.writeHead(403).end()
      return
    }
    if (existsSync(file) && statSync(file).isDirectory()) {
      file = path.join(file, 'index.html')
    }
    if (!existsSync(file)) {
      response.writeHead(404).end()
      return
    }
    response.writeHead(200, {
      'Content-Type': CONTENT_TYPES[path.extname(file)] ?? 'application/octet-stream',
    })
    createReadStream(file).pipe(response)
  })
  return new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address !== null ? address.port : 0
      resolve({ close: () => server.close(), origin: `http://127.0.0.1:${port}` })
    })
  })
}

function readIndex(root) {
  try {
    return JSON.parse(readFileSync(path.join(root, 'index.json'), 'utf8')).entries ?? {}
  } catch {
    return {}
  }
}

/** Renders one story and returns a PNG of its root, or throws with a reason. */
async function shoot(page, origin, id, waitFor) {
  await page.goto(`${origin}/iframe.html?id=${encodeURIComponent(id)}&viewMode=story`, {
    waitUntil: 'load',
  })
  // Storybook sets one of these on <body> once the story has rendered or thrown.
  await page.waitForFunction(
    () =>
      document.body.classList.contains('sb-show-main') ||
      document.body.classList.contains('sb-show-errordisplay') ||
      document.body.classList.contains('sb-show-nopreview')
  )
  const failed = await page.evaluate(() =>
    document.body.classList.contains('sb-show-main')
      ? ''
      : (document.querySelector('#error-message')?.textContent ?? 'story did not render')
  )
  if (failed !== '') {
    throw new Error(failed.trim().slice(0, 200))
  }
  // A story that reaches its state after render (an overlay it opens) names the
  // element that marks it, and the shot waits for that element to settle.
  if (waitFor) {
    await page.waitForSelector(waitFor, { state: 'visible', timeout: 10000 })
  }
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {})
  await page.evaluate(async () => {
    await document.fonts.ready
    const pending = [...document.images].filter(image => !image.complete)
    await Promise.race([
      Promise.all(pending.map(image => image.decode().catch(() => {}))),
      new Promise(resolve => {
        setTimeout(resolve, 8000)
      }),
    ])
  })
  await page.waitForTimeout(400)
  // Freeze what `animations: 'disabled'` leaves running: SMIL in animated SVG
  // icons (the Meteocons weather set spins and drifts) and Web Animations.
  // Both are rewound to their start so base and PR land on the same frame.
  await page.evaluate(() => {
    for (const svg of document.querySelectorAll('svg')) {
      svg.pauseAnimations()
      svg.setCurrentTime(0)
    }
    for (const animation of document.getAnimations()) {
      animation.pause()
      animation.currentTime = 0
    }
  })

  const root = page.locator('#storybook-root')
  const box = await root.boundingBox()
  if (box === null || box.width < 2 || box.height < 2) {
    return page.screenshot({ animations: 'disabled', caret: 'hide', fullPage: true })
  }
  return root.screenshot({ animations: 'disabled', caret: 'hide' })
}

/** Pixel diff of two PNGs. Returns the changed share and a diff PNG over the head image. */
async function diff(basePng, headPng) {
  const [base, head] = await Promise.all(
    [basePng, headPng].map(png =>
      sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    )
  )
  const width = Math.max(base.info.width, head.info.width)
  const height = Math.max(base.info.height, head.info.height)
  const out = Buffer.alloc(width * height * 4)
  let changed = 0

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const o = (y * width + x) * 4
      const inBase = x < base.info.width && y < base.info.height
      const inHead = x < head.info.width && y < head.info.height
      const b = inBase ? (y * base.info.width + x) * 4 : -1
      const h = inHead ? (y * head.info.width + x) * 4 : -1
      let different = !inBase || !inHead
      if (!different) {
        for (let channel = 0; channel < 4; channel += 1) {
          if (Math.abs(base.data[b + channel] - head.data[h + channel]) > CHANNEL_TOLERANCE) {
            different = true
            break
          }
        }
      }
      if (different) {
        changed += 1
        out[o] = 255
        out[o + 1] = 0
        out[o + 2] = 80
        out[o + 3] = 255
      } else {
        // Unchanged pixels: the head image, washed out so the changes stand out.
        const grey = 0.299 * head.data[h] + 0.587 * head.data[h + 1] + 0.114 * head.data[h + 2]
        const washed = Math.round(160 + grey * 0.35)
        out[o] = washed
        out[o + 1] = washed
        out[o + 2] = washed
        out[o + 3] = 255
      }
    }
  }

  const png = await sharp(out, { raw: { channels: 4, height, width } })
    .png({ compressionLevel: 9 })
    .toBuffer()
  return {
    baseSize: `${base.info.width}×${base.info.height}`,
    changedShare: changed / (width * height),
    headSize: `${head.info.width}×${head.info.height}`,
    png,
  }
}

async function main() {
  mkdirSync(outDirectory, { recursive: true })
  const headIndex = readIndex(headDirectory)
  const baseIndex = hasBase ? readIndex(baseDirectory) : {}

  const headServer = await serve(path.resolve(headDirectory))
  const baseServer = hasBase ? await serve(path.resolve(baseDirectory)) : null
  // New headless (full Chromium) rather than the headless shell.
  const browser = await chromium.launch({ channel: 'chromium' })
  const context = await browser.newContext({
    deviceScaleFactor: config.deviceScaleFactor ?? 1,
    reducedMotion: 'reduce',
    viewport: config.viewport,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(20_000)

  const results = []
  try {
    for (const story of config.stories) {
      const entry = headIndex[story.id]
      const label = entry ? `${entry.title.replaceAll('/', ' / ')} · ${entry.name}` : story.id
      const result = { id: story.id, label, note: story.note ?? '' }
      results.push(result)
      process.stdout.write(`${story.id}  `)

      if (!entry) {
        result.status = 'missing'
        console.log('not in the PR Storybook')
        continue
      }
      try {
        const headPng = await shoot(page, headServer.origin, story.id, story.waitFor)
        const save = (kind, png) => {
          writeFileSync(path.join(outDirectory, `${story.id}-${kind}.png`), png)
        }
        if (!baseServer) {
          save('head', headPng)
          result.status = 'head-only'
          console.log('PR only (no base build)')
          continue
        }
        if (!baseIndex[story.id]) {
          save('head', headPng)
          result.status = 'new'
          console.log('new in this PR')
          continue
        }
        const basePng = await shoot(page, baseServer.origin, story.id, story.waitFor)
        const compared = await diff(basePng, headPng)
        Object.assign(result, {
          baseSize: compared.baseSize,
          changedShare: compared.changedShare,
          headSize: compared.headSize,
        })
        if (compared.changedShare === 0) {
          result.status = 'unchanged'
          console.log('unchanged')
        } else {
          // Images only for changed stories: an unchanged one is a line in the comment.
          save('base', basePng)
          save('head', headPng)
          save('diff', compared.png)
          result.status = 'changed'
          console.log(`changed ${(compared.changedShare * 100).toFixed(2)}%`)
        }
      } catch (error) {
        result.status = 'error'
        result.error = error instanceof Error ? error.message.split('\n')[0] : String(error)
        console.log(`error: ${result.error}`)
      }
    }
  } finally {
    await browser.close()
    headServer.close()
    baseServer?.close()
  }

  writeFileSync(path.join(outDirectory, 'summary.json'), `${JSON.stringify(results, null, 2)}\n`)
  writeFileSync(path.join(outDirectory, 'comment.md'), renderComment(results))
}

function image(file, alt) {
  return `<img src="${imageUrlPrefix}/${file}" alt="${alt}">`
}

function percent(share) {
  const value = share * 100
  return value < 0.01 ? '<0.01%' : `${value.toFixed(2)}%`
}

function renderComment(results) {
  const changed = results.filter(result => result.status === 'changed')
  const unchanged = results.filter(result => result.status === 'unchanged')
  const headOnly = results.filter(
    result => result.status === 'head-only' || result.status === 'new'
  )
  const problems = results.filter(
    result => result.status === 'error' || result.status === 'missing'
  )

  const lines = [COMMENT_MARKER, '### Storybook screenshots', '']
  if (hasBase) {
    lines.push(
      `Base \`${baseSha}\` (where this PR branched from main) vs PR \`${headSha}\`: ` +
        `**${changed.length} of ${results.length}** stories changed.`
    )
  } else {
    lines.push(
      `The base Storybook did not build, so these are PR \`${headSha}\` shots without a comparison.`
    )
  }
  lines.push('')

  for (const result of changed) {
    const size =
      result.baseSize === result.headSize
        ? result.headSize
        : `${result.baseSize} → ${result.headSize}`
    lines.push(
      `#### ${result.label}`,
      `\`${result.id}\` · ${percent(result.changedShare)} of pixels changed · ${size}` +
        (result.note ? ` · ${result.note}` : ''),
      '',
      '**Base**',
      '',
      image(`${result.id}-base.png`, `${result.label}, base`),
      '',
      '**PR**',
      '',
      image(`${result.id}-head.png`, `${result.label}, PR`),
      '',
      '<details><summary>Diff (changed pixels in red)</summary>',
      '',
      image(`${result.id}-diff.png`, `${result.label}, diff`),
      '',
      '</details>',
      ''
    )
  }

  for (const result of headOnly) {
    lines.push(
      `#### ${result.label}${result.status === 'new' ? ' (new in this PR)' : ''}`,
      '',
      image(`${result.id}-head.png`, `${result.label}, PR`),
      ''
    )
  }

  if (unchanged.length > 0) {
    lines.push(
      `<details><summary>${unchanged.length} unchanged</summary>`,
      '',
      ...unchanged.map(result => `- ${result.label} (\`${result.id}\`)`),
      '',
      '</details>',
      ''
    )
  }

  if (problems.length > 0) {
    lines.push(
      '**Could not capture**',
      '',
      ...problems.map(result =>
        result.status === 'missing'
          ? `- \`${result.id}\`: not in the PR Storybook (renamed or removed? update \`scripts/pr-screenshots/stories.json\`)`
          : `- \`${result.id}\`: ${result.error}`
      ),
      ''
    )
  }

  lines.push(
    `<sub>Report-only, never fails the PR. Stories: \`scripts/pr-screenshots/stories.json\`.` +
      (runUrl ? ` [Run log](${runUrl})` : '') +
      '</sub>',
    ''
  )
  return lines.join('\n')
}

await main()
