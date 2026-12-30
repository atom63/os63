// Photographs OS63 (dist/) in the installed Edge, with the fonts of the machine.
const { chromium } = require('playwright-core')
const http = require('node:http'),
  fs = require('node:fs'),
  path = require('node:path')
const types = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
}
http
  .createServer((q, r) => {
    let f = path.join('dist', decodeURIComponent(q.url.split('?')[0]))
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = 'dist/index.html'
    r.setHeader('content-type', types[path.extname(f)] || 'application/octet-stream')
    fs.createReadStream(f).pipe(r)
  })
  .listen(6300)
;(async () => {
  setTimeout(() => process.exit(2), 300000)
  const b = await chromium.launch({
    channel: 'msedge',
    headless: false,
    ignoreDefaultArgs: ['--hide-scrollbars'],
  })
  console.log('Edge', b.version())
  for (const mode of ['light', 'dark']) {
    const c = await b.newContext({
      viewport: { width: 1280, height: 720 },
      deviceScaleFactor: 2,
      colorScheme: mode,
      reducedMotion: 'reduce',
    })
    await c.addInitScript(m => {
      localStorage.setItem('theme', m)
      localStorage.setItem(
        'personalization-settings',
        JSON.stringify({ state: { osSystem: 'windows', uiTheme: 'windows' }, version: 14 })
      )
    }, mode)
    const p = await c.newPage()
    p.setDefaultTimeout(8000)
    const shot = n => p.screenshot({ path: `out/os63-${n}-${mode}.png` })
    const step = async (n, f) => {
      try {
        await f()
        await p.waitForTimeout(1200)
        await shot(n)
      } catch (e) {
        console.log(n, mode, e.message.slice(0, 300))
      }
    }
    await p.goto('http://127.0.0.1:6300/')
    await p.waitForTimeout(6000)
    await step('desktop', async () => {
      await p.mouse.click(190, 400)
      await p.waitForTimeout(1500)
    })
    console.log(
      await p.evaluate(() => {
        const x = document.createElement('canvas').getContext('2d')
        const w = f => {
          x.font = `40px ${f}`
          return x.measureText('Personalization Windows 0123').width
        }
        return JSON.stringify({
          variable: w('"Segoe UI Variable Text", monospace'),
          segoe: w('"Segoe UI", monospace'),
          mono: w('monospace'),
          body: getComputedStyle(document.body).fontFamily,
        })
      })
    )
    await step('start', () =>
      p
        .getByRole('button', { name: /Start menu/ })
        .first()
        .click()
    )
    await p.keyboard.press('Escape')
    await p.waitForTimeout(500)
    await step('quick', () => p.getByRole('button', { name: /^Quick settings/ }).click())
    await p.keyboard.press('Escape')
    await p.waitForTimeout(500)
    await step('explorer', () =>
      p.locator('[data-slot=os-launcher] img[src*="/finder-"]').first().click()
    )
    await step('settings', () =>
      p.locator('[data-slot=os-launcher] img[src*="/settings-"]').first().click()
    )
    await c.close()
  }
  await b.close()
  process.exit(0)
})()
