import { measureOptical } from '@atom63/cli/optical'
import { chromium } from 'playwright'

// Opens the shell's surfaces in every theme, on a desktop and on a phone, and measures the corners the
// browser draws. Two valid tokens can still draw one role with two corners, or a part rounder than the box
// around it, and neither shows in a stylesheet. Corners do not depend on light or dark, so it runs in light.
// On a phone it also measures the margin at both sides of the window in front.
// On each surface it runs the design system's `atom63 optical` too: the small misses a person sees at once, such as
// content off the shared edge, a label off centre or buttons too close. `pnpm exec atom63 optical` measures one page.
const targetUrl = process.env.OS63_URL ?? 'http://localhost:6300/'
const LOOKS = [
  { system: 'macos', theme: 'macos' },
  { system: 'windows', theme: 'windows' },
  { system: 'windows', theme: 'modern' },
  { system: 'macos', theme: 'aqua' },
  { system: 'macos', theme: 'terminal' },
  { system: 'windows', theme: 'terminal' },
  { system: 'windows', theme: 'retro' },
]
const SIZES = {
  desktop: { viewport: { height: 900, width: 1440 } },
  phone: { hasTouch: true, isMobile: true, viewport: { height: 844, width: 390 } },
}
/** Parts that play one role and take one corner in a theme. */
const ROLES = {
  'settings group': ['card', 'visual-choice-control', 'swatch-token-control'],
  window: ['window', 'quick-look'],
}
/** What waits for the design system. An entry that no longer happens fails, so it can't outlive its fix. */
const WAITING = new Set([
  // The `window` rule takes the track of a classic scrollbar for a pane. Fixed in the design system after cli beta.53.
  'aqua on a phone: window, scroll-area-scrollbar lies on a ground that is not the content’s or the sidebar’s',
  'retro on a phone: window, scroll-area-scrollbar lies on a ground that is not the content’s or the sidebar’s',
])

/** Runs in the page. */
function measure(roles) {
  const NEAR = 24
  const TOLERANCE = 0.6
  const corners = [
    ['top', 'left'],
    ['top', 'right'],
    ['bottom', 'right'],
    ['bottom', 'left'],
  ]
  const known = new Map()
  const isClear = color => color === 'transparent' || /[,/]\s*0(\.0+)?%?\)$/.test(color)
  const read = element => {
    if (known.has(element)) return known.get(element)
    const style = getComputedStyle(element)
    const box = element.getBoundingClientRect()
    const width = element.offsetWidth || box.width
    const height = element.offsetHeight || box.height
    const short = Math.min(width, height)
    const radii = corners.map(([y, x]) => {
      const value = style.getPropertyValue(`border-${y}-${x}-radius`).split(' ')[0]
      return (Number.parseFloat(value) || 0) * (value.endsWith('%') ? short / 100 : 1)
    })
    const hasEdge = ['top', 'right', 'bottom', 'left'].some(
      side =>
        Number.parseFloat(style.getPropertyValue(`border-${side}-width`)) > 0 &&
        style.getPropertyValue(`border-${side}-style`) !== 'none' &&
        !isClear(style.getPropertyValue(`border-${side}-color`))
    )
    const measured = {
      box,
      draws:
        hasEdge ||
        !isClear(style.backgroundColor) ||
        style.backgroundImage !== 'none' ||
        style.boxShadow !== 'none',
      isLong: Math.max(width, height) > short * 1.2,
      isPill: Math.max(...radii) >= short / 2 - TOLERANCE,
      radii,
      scale: box.width / (width || 1) || 1,
    }
    known.set(element, measured)
    return measured
  }
  const nameOf = element =>
    element.dataset.slot ??
    [...element.classList].find(name => name.startsWith('a63-')) ??
    `${element.localName} "${(element.getAttribute('aria-label') ?? element.textContent).trim().slice(0, 24)}"`

  const found = new Set()
  const drawn = {}
  const frame = document.querySelector('[data-slot="window"]')
  const isSquareTheme = frame !== null && Math.max(...read(frame).radii) === 0 && innerWidth > 768
  for (const part of document.body.querySelectorAll('*')) {
    if (
      part.closest('svg') ||
      !part.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    )
      continue
    const inner = read(part)
    if (!inner.draws || inner.box.width < 6 || inner.box.height < 6) continue
    for (const [role, slots] of Object.entries(roles)) {
      // One that fills the screen is square on purpose.
      if (!slots.includes(part.dataset.slot) || inner.box.width >= innerWidth - 1) continue
      if (role === 'settings group' && !part.closest('[data-window-frame]')) continue
      drawn[role] ??= {}
      drawn[role][part.dataset.slot] = Math.round(inner.radii[0] * 10) / 10
    }
    // A circle can be a picture (a clock, a face); a pill is a control that missed the theme.
    if (isSquareTheme && inner.isPill && inner.isLong)
      found.add(`${nameOf(part)} is a pill in a square theme`)
    if (inner.isPill) continue
    let around = part.parentElement
    while (around && !read(around).draws) around = around.parentElement
    if (!around) continue
    const outer = read(around)
    corners.forEach(([y, x], index) => {
      const across =
        (x === 'left' ? inner.box.left - outer.box.left : outer.box.right - inner.box.right) /
        outer.scale
      const down =
        (y === 'top' ? inner.box.top - outer.box.top : outer.box.bottom - inner.box.bottom) /
        outer.scale
      const isNear = Math.min(across, down) > -TOLERANCE && Math.max(across, down) <= NEAR
      if (isNear && outer.radii[index] >= 1 && inner.radii[index] > outer.radii[index] + TOLERANCE)
        found.add(
          `${nameOf(part)} ${inner.radii[index].toFixed(1)}px is rounder than ${nameOf(around)} ${outer.radii[index].toFixed(1)}px around it`
        )
    })
  }
  return { drawn, found: [...found] }
}

/** On a phone everything in a window keeps to one margin at both sides. Runs in the page. */
function measureMargins() {
  const MARGIN = 16
  // The icons come from the network, so the place of one is read from its button: 18px, in the middle. Its drawing
  // starts 2 to 3px inside that, so the box may stand as far out.
  const ICON = 18
  const ICON_INSET = 3
  const TOLERANCE = 1
  const frame = [...document.querySelectorAll('[data-window-phone]')]
    .filter(element => element.checkVisibility({ visibilityProperty: true }))
    .at(-1)
  if (!frame) return []
  const found = []
  const tools = [
    ...frame.querySelectorAll('[data-slot="window-title-bar"] [data-slot="toolbar-group"] button'),
  ].filter(button => button.checkVisibility())
  const report = (name, tool, getDistance) => {
    const icon = getDistance(tool) + (tool.offsetWidth - ICON) / 2
    const plate = getDistance(tool.closest('[data-slot="toolbar-group"]'))
    const isIconOn = icon >= MARGIN - ICON_INSET - TOLERANCE && icon <= MARGIN + TOLERANCE
    if (isIconOn || Math.abs(plate - MARGIN) <= TOLERANCE) return
    found.push(`the ${name} tool is off the margin of the phone (plate ${plate}px, icon ${icon}px)`)
  }
  const [first] = tools
  const last = tools.at(-1)
  if (first && first.getBoundingClientRect().left < innerWidth / 2)
    report('first', first, element => element.getBoundingClientRect().left)
  if (last && last.getBoundingClientRect().left > innerWidth / 2)
    report('last', last, element => innerWidth - element.getBoundingClientRect().right)
  for (const viewport of frame.querySelectorAll('[data-slot="scroll-area-viewport"]')) {
    if (Number.parseFloat(getComputedStyle(viewport).paddingInlineEnd) > 0)
      found.push('a page that scrolls is narrower than one that does not')
  }
  for (const sidebar of frame.querySelectorAll('[data-slot="window-sidebar"]')) {
    if (sidebar.offsetWidth === 0 && getComputedStyle(sidebar).visibility !== 'hidden')
      found.push('a closed sidebar still draws its shadow')
  }
  return found
}

/** A field or a plate under a title bar that a theme fills keeps clear of the fill. Runs in the page. */
function measureTitleBars() {
  const ROOM = 4
  const isClear = color => color === 'transparent' || /[,/]\s*0(\.0+)?%?\)$/.test(color)
  const groundOf = element => {
    for (let at = element; at; at = at.parentElement) {
      const { backgroundColor, backgroundImage } = getComputedStyle(at)
      if (backgroundImage !== 'none' || !isClear(backgroundColor))
        return `${backgroundColor} ${backgroundImage}`
    }
    return ''
  }
  const found = []
  for (const bar of document.querySelectorAll('[data-slot="window-title-bar"]')) {
    const row = bar.nextElementSibling
    if (!row || !bar.checkVisibility({ visibilityProperty: true })) continue
    if (groundOf(bar) === groundOf(row)) continue
    const { bottom, height } = bar.getBoundingClientRect()
    // A window in the Dock is small, and so are its distances.
    const scale = height / (bar.offsetHeight || height) || 1
    for (const part of row.querySelectorAll('[data-slot="input-group"], [data-slot="input"]')) {
      const room = (part.getBoundingClientRect().top - bottom) / scale
      if (part.checkVisibility() && room < ROOM)
        found.push(`a field stands ${Math.round(room)}px under a filled title bar`)
    }
  }
  return found
}

/** Marks what is in front, so what lies behind it is not measured with it. Runs in the page. */
function markFront() {
  for (const element of document.querySelectorAll('[data-optical-front]'))
    delete element.dataset.opticalFront
  const inSight = selector =>
    [...document.querySelectorAll(selector)].filter(element =>
      element.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    )
  const depth = element => Number(getComputedStyle(element).zIndex) || 0
  const front =
    inSight(
      '[data-slot="command-dialog-popup"], [data-slot="quick-look"], [data-slot="os-flyout-panel-content"], [data-slot="popover-content"]:has([data-slot="agent-panel"])'
    ).at(-1) ??
    inSight('[data-window-frame]').sort((a, b) => depth(b) - depth(a))[0] ??
    inSight('[data-slot="composed-widget"]')[0]
  if (front) front.dataset.opticalFront = ''
  return front?.hasAttribute('data-window-frame') ? 'window' : front?.dataset.slot
}

/** Icons come from the network. A square stands in for each, so the place it takes is measured. */
function drawIcons(route) {
  const url = new URL(route.request().url())
  const names = url.searchParams.get('icons')?.split(',')
  if (!names) return route.abort()
  const icon = { body: '<path fill="currentColor" d="M3 3h18v18H3z"/>' }
  return route.fulfill({
    headers: { 'access-control-allow-origin': '*' },
    json: {
      height: 24,
      icons: Object.fromEntries(names.map(name => [name, icon])),
      prefix: url.pathname.slice(1).replace('.json', ''),
      width: 24,
    },
  })
}

// PW_CHROMIUM: a Chromium to use where Playwright's own is not installed.
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM, headless: true })
const found = new Set()
const seen = new Set()

async function check({ system, theme }, size) {
  const context = await browser.newContext({
    ...SIZES[size],
    colorScheme: 'light',
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
  // Weather and fonts change from one run to the next, so the page gets only its own files and the squares.
  const { host } = new URL(targetUrl)
  await page.route(url => url.host !== host, drawIcons)
  // Requests in the person's own words are used up at first. No model is called.
  let agentStatus = 'used-up'
  await page.route('**/api/agent', route => route.fulfill({ json: { status: agentStatus } }))
  await page.addInitScript(
    state => {
      localStorage.setItem('theme', 'light')
      localStorage.setItem('personalization-settings', JSON.stringify({ state, version: 14 }))
    },
    { osSystem: system, uiTheme: theme }
  )
  await page.goto(targetUrl)

  const drawn = {}
  const look = async () => {
    await page.waitForTimeout(400)
    const measured = await page.evaluate(measure, ROLES)
    for (const line of measured.found) found.add(`${theme}: ${line}`)
    if (size === 'phone')
      for (const line of await page.evaluate(measureMargins)) found.add(`${theme}: ${line}`)
    for (const line of await page.evaluate(measureTitleBars))
      found.add(`${theme} on a ${size}: ${line}`)
    const front = await page.evaluate(markFront)
    const misses = await page.evaluate(measureOptical, {
      margin: size === 'phone' && front === 'window' ? 16 : undefined,
      scope: front && '[data-optical-front]',
    })
    for (const { detail, rule, where } of misses)
      found.add(`${theme} on a ${size}: ${rule}, ${where} ${detail}`)
    for (const [role, parts] of Object.entries(measured.drawn))
      Object.assign((drawn[role] ??= {}), parts)
  }
  const dismiss = async () => {
    await page.keyboard.press('Escape')
    await page.waitForTimeout(250)
  }

  const apps = page.getByRole('button', { name: /^Open (Apps|Start menu)$/ })
  const tile = name =>
    page
      .locator('[data-slot="os-app-center-app"], [data-slot="os-launcher-item"]')
      .filter({ has: page.getByText(name, { exact: true }) })
      .first()

  // The lock screen opens on a tap.
  await page.waitForTimeout(1500)
  await page.mouse.click(195, 400)
  await apps.waitFor()
  await look()

  const files = system === 'windows' ? 'File Explorer' : 'Finder'
  for (const name of [files, 'Settings', 'Notes', 'Preview']) {
    await apps.click()
    await tile(name).waitFor()
    if (name === files) await look()
    await tile(name).click()
    await page.locator('[data-window-frame]').filter({ visible: true }).first().waitFor()
    await look()
    // Settings opens on Appearance; the rest of the design system's options have a page of their own.
    if (name === 'Settings') {
      await page.locator('[data-section]').filter({ hasText: 'Atom63' }).first().click()
      await page.getByRole('combobox', { name: 'Theme' }).waitFor()
      await look()
    }
    // Quick Look belongs to the Mac.
    if (name === files && size === 'desktop' && system === 'macos') {
      await page.locator('[data-window-frame] [role=option]').first().click()
      await page.keyboard.press('Space')
      await page.locator('[data-slot="quick-look"]').waitFor()
      await look()
      await dismiss()
    }
  }

  await page.keyboard.press(system === 'macos' ? 'Meta+k' : 'Control+k')
  await page.locator('[data-slot="command-dialog-popup"]').waitFor()
  await look()
  await dismiss()
  await page
    .getByRole('button', { name: /^(Control Center|Quick settings)/ })
    .first()
    .click()
  await look()
  await dismiss()
  // The agent is not on a phone. Its panel is measured with what to ask, with and without the field, and with a
  // result and its steps.
  if (size === 'desktop') {
    const agent = page.locator('[data-agent-status]')
    await agent.click()
    await page.getByRole('button', { name: 'Plan a trip to Kyoto' }).click({ trial: true })
    await look()
    agentStatus = 'on'
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await page.getByRole('textbox', { name: 'Ask OS63' }).waitFor()
    await look()
    await page.getByRole('button', { name: 'Plan a trip to Kyoto' }).click()
    await page.locator('[data-agent-status="done"]').waitFor({ timeout: 30_000 })
    await page.getByRole('button', { name: '4 steps' }).click()
    await look()
    // Keeping it closes the panel, and leaves the widget it made in sight.
    await page.getByRole('button', { name: 'Keep it' }).click()
    await look()
  }
  await context.close()

  for (const [role, parts] of Object.entries(drawn)) {
    for (const part of Object.keys(parts)) seen.add(part)
    if (new Set(Object.values(parts)).size > 1)
      found.add(
        `${theme}: one ${role}, several corners: ${Object.entries(parts)
          .map(([part, radius]) => `${part} ${radius}px`)
          .sort()
          .join(', ')}`
      )
  }
}

try {
  const runs = LOOKS.flatMap(look => Object.keys(SIZES).map(size => [look, size]))
  const work = async () => {
    for (let run = runs.shift(); run; run = runs.shift()) await check(...run)
  }
  await Promise.all([work(), work(), work()])
} finally {
  await browser.close()
}

const problems = [...found].filter(line => !WAITING.has(line)).sort()
for (const line of WAITING)
  if (!found.has(line)) problems.push(`Fixed, so remove it from WAITING: ${line}`)
// A part that is renamed or leaves the shell would drop out of the check without a word.
for (const part of Object.values(ROLES).flat())
  if (!seen.has(part)) problems.push(`No "${part}" was drawn, so its corner was not checked.`)

if (problems.length > 0) {
  console.error(`What is off by a little:\n${problems.map(line => `- ${line}`).join('\n')}`)
  process.exitCode = 1
} else {
  console.log(
    `Corners, margins and the optical pass hold in ${LOOKS.length} looks, on a desktop and a phone.`
  )
}
