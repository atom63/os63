// Prints guide.html to the PDF that comes with Documents. It takes the Geist variable font file:
// node scripts/guide/print.mjs <GeistVF.woff2>
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const fontPath = process.argv[2]
if (!fontPath) throw new Error('Name the font file')

const [html, wallpaper, font] = await Promise.all([
  readFile(new URL('./guide.html', import.meta.url), 'utf8'),
  readFile(
    new URL('../../apps/web/public/wallpaper/abstract/atom63-daybreak-light.webp', import.meta.url)
  ),
  readFile(fontPath),
])

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM })
const page = await browser.newPage({ viewport: { height: 792, width: 612 } })
// The cover at the size it prints, so the file stays small.
const cover = await page.evaluate(
  async source => {
    const image = new Image()
    image.src = source
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 1224
    canvas.height = 1584
    const width = (image.width * canvas.height) / image.height
    canvas.getContext('2d').drawImage(image, (canvas.width - width) / 2, 0, width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.85)
  },
  `data:image/webp;base64,${wallpaper.toString('base64')}`
)
await page.setContent(
  html
    .replace('__COVER__', cover)
    .replace('__FONT__', `data:font/woff2;base64,${font.toString('base64')}`)
)
await page.evaluate(() => document.fonts.ready)
const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true })
await writeFile(
  new URL('../../apps/web/public/finder/documents/os63-short-tour.pdf', import.meta.url),
  pdf
)
await browser.close()
