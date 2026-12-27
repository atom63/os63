import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { precacheUsedCss } from './precache-used-css'

describe('precacheUsedCss', () => {
  let outDir: string

  beforeEach(async () => {
    outDir = await mkdtemp(path.join(tmpdir(), 'os63-precache-'))
  })
  afterEach(() => rm(outDir, { recursive: true }))

  it('drops only the stylesheet that no page or chunk loads', async () => {
    await writeFile(path.join(outDir, 'index.html'), '<link href="/assets/index-used.css">')
    await writeFile(path.join(outDir, 'app.js'), 'const deps = ["assets/lazy-used.css"]')
    const urls = [
      'index.html',
      'app.js',
      'favicon.ico',
      'assets/index-used.css',
      'assets/lazy-used.css',
      'assets/index-whole.css',
    ]

    const { manifest } = await precacheUsedCss(outDir)(urls.map(url => ({ url })))

    expect(manifest.map(({ url }) => url)).toEqual(urls.slice(0, -1))
  })
})
