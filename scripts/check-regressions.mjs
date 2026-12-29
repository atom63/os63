import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Bugs this repository has already fixed, kept fixed.
 *
 * Each entry below states the invariant a past fix restored, names the pull
 * request, and checks it across the whole repository rather than at the one
 * place the bug showed up. A fix that only edits the lines that broke leaves the
 * same bug free to come back anywhere else; this is the test it never got.
 *
 * The pull request numbers up to #722 are from the repository OS63 lived in until December 2026.
 *
 * Add an entry when a fix restores a property that can be read from the source
 * tree. Behaviour that needs a running app belongs in that package's tests.
 */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = relativePath => readFileSync(path.join(root, relativePath), 'utf8')
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' })
  .split('\0')
  .filter(Boolean)

const failures = []
const fail = (invariant, detail) => failures.push(`${invariant}\n    ${detail}`)

// #503: the X account moved from @yz_atom63 to @atom63_. The old handle hid in
// meta tags, OS63 socials, a widget fixture and the knowledge base at once.
{
  const invariant = 'The retired X handle @yz_atom63 does not come back (#503)'
  const textFile = /\.(?:[cm]?[jt]sx?|html|json|md|mdx|css|ya?ml)$/
  for (const file of tracked) {
    if (file.startsWith('docs/') || file.endsWith('CHANGELOG.md') || !textFile.test(file)) continue
    if (file === 'scripts/check-regressions.mjs') continue
    if (read(file).includes('yz_atom63')) fail(invariant, `${file} mentions @yz_atom63`)
  }
}

// OS63 is an operating system for anyone and its repository is public: personal content and links to
// private project threads stay out of the whole tree.
{
  const invariant = 'OS63 carries no personal content and no private links'
  const textFile = /\.(?:[cm]?[jt]sx?|html|json|webmanifest|md|mdx|css|svg)$/
  const personal =
    /you zhang|youzhang|session_0\w{10}|cmsg_\w{10}|claude\.ai\/code\/|@atom63\/(?:portfolio-content|timeline|resume|seo)\b/i
  for (const file of tracked) {
    if (file === 'scripts/check-regressions.mjs' || !textFile.test(file)) continue
    if (!existsSync(path.join(root, file))) continue
    const match = read(file).match(personal)
    if (match) fail(invariant, `${file} mentions "${match[0]}"`)
  }
}

// #38: a box that scrolls with the browser's own scrollbar shows a grey track with arrows on Windows. The design system's
// ScrollArea draws only a thumb. A box may scroll by itself where it hides its scrollbar. The agent's chat is put away.
{
  const invariant = 'What scrolls uses ScrollArea, not the scrollbar of the browser (#38)'
  const nativeScroll = /(?<![\w-])overflow-(?:[xy]-)?(?:auto|scroll)(?![\w-])/
  for (const file of tracked) {
    if (!/^(?:apps\/web|packages)\/.*\.tsx?$/.test(file) || file.startsWith('packages/agent/'))
      continue
    if (/\.(?:test|stories)\./.test(file) || !existsSync(path.join(root, file))) continue
    for (const [index, line] of read(file).split('\n').entries()) {
      if (nativeScroll.test(line) && !line.includes('[scrollbar-width:none]')) {
        fail(invariant, `${file}:${index + 1} scrolls with the browser's scrollbar`)
      }
    }
  }
}

// The move to this repository renamed the root scripts while vercel.json still built with `build:os63`, which only a
// production deploy would have found.
{
  const invariant = 'The scripts and files vercel.json runs exist'
  const vercel = JSON.parse(read('apps/web/vercel.json'))
  const { scripts } = JSON.parse(read('package.json'))
  const script = vercel.buildCommand.match(/pnpm -w run (\S+)/)?.[1]
  if (!script || !scripts[script]) {
    fail(invariant, `apps/web/vercel.json builds with "${vercel.buildCommand}"`)
  }
  const ignore = vercel.ignoreCommand.match(/node (\S+)/)?.[1]
  if (!ignore || !existsSync(path.join(root, 'apps/web', ignore))) {
    fail(invariant, `apps/web/vercel.json ignores with "${vercel.ignoreCommand}"`)
  }
}

// The menu row scrolls itself and is taller than the bar by its room for focus rings. A scrolling container around it
// overflowed downwards, and Windows, which always draws scrollbars, showed a tiny one beside the status icons.
{
  const invariant = 'Nothing in the menu bar scrolls around the menu row, which scrolls itself'
  const scrolls = /\boverflow-(?:[xy]-)?(?:auto|scroll)\b/
  for (const file of tracked) {
    if (!/^packages\/os63\/src\/components\/title-bar\/.*\.tsx$/.test(file)) continue
    const match = read(file).match(scrolls)
    if (match) fail(invariant, `${file} uses ${match[0]}`)
  }
}

// The Retro theme's pixel font is unreadable at weight 400, so the design system's font axis sets
// `--font-weight-normal` per font. Text that inherits its weight only follows it from the body.
{
  const invariant =
    'The body takes its weight from the font axis, so pixel-font text stays readable'
  for (const file of ['apps/web/src/styles/index.css']) {
    if (!/\bbody \{[^}]*font-weight: var\(--font-weight-normal\)/.test(read(file))) {
      fail(invariant, `${file}: body has no font-weight: var(--font-weight-normal)`)
    }
  }
}

// #563: on a phone, Storybook painted an empty #storybook-root mid-screen in
// the centered layout, then jumped it to the top when the story mounted (CLS
// 0.48 on every widget gallery taller than the screen).
{
  const invariant = 'Storybook hides the empty centered root before a story mounts (#563)'
  if (
    !/\.sb-main-centered #storybook-root:empty\s*\{\s*display:\s*none/u.test(
      read('apps/storybook/.storybook/storybook.css')
    )
  ) {
    fail(invariant, 'apps/storybook/.storybook/storybook.css lost the #storybook-root:empty rule')
  }
}

// AGENTS.md (UI Conventions): radii come from the token scale, so they follow
// `--corner-radius` and `--radius-multiplier`. Six hard-coded `rounded-[Npx]`
// classes had crept in and ignored the theme's corner scale.
{
  const invariant = 'Border radii use the radius token scale, not pixels'
  const pixelRadius = /\brounded(?:-[a-z]{1,2})?-\[\d+(?:\.\d+)?px\]/
  for (const file of tracked) {
    if (!/^(?:apps|packages)\/.*\.(?:tsx?|css)$/.test(file)) continue
    const lines = read(file).split('\n')
    lines.forEach((line, index) => {
      const match = line.match(pixelRadius)
      if (match)
        fail(
          invariant,
          `${file}:${index + 1} uses ${match[0]}; use rounded-{xs..4xl} or calc(var(--radius-*) ...)`
        )
    })
  }
}

// #406: apps/web type-checked with `tsc --noEmit` against a solution-style
// tsconfig.json (`"files": []` plus references), so it checked no file at all
// and hid real errors. Such a package must build its references with `tsc -b`.
{
  const invariant = 'A solution-style tsconfig is type-checked with tsc -b, not tsc --noEmit (#406)'
  for (const file of tracked.filter(f => f.endsWith('tsconfig.json'))) {
    if (!/"files"\s*:\s*\[\s*\]/.test(read(file))) continue
    const manifest = path.join(path.dirname(file), 'package.json')
    if (!tracked.includes(manifest)) continue
    for (const [name, script] of Object.entries(JSON.parse(read(manifest)).scripts ?? {})) {
      if (/\btsc --noEmit\b(?! -p)/.test(script)) {
        fail(invariant, `${manifest} "${name}": "${script}" checks no files; use tsc -b`)
      }
    }
  }
}

// #565 (motion 15): pathSpacing defaults to 1 - pathLength instead of 1. With
// round line caps that dash pattern paints a dot at the far end of a path drawn
// part-way (Chrome), so every pathLength target pins pathSpacing: 1 as a key of
// the same object. The default applies on mount too (initial pathLength 0.5
// renders dasharray "0.5 0.5"); only an initial of exactly 0 matches motion 13,
// since 1 - 0 is the old spacing of 1.
{
  const invariant = 'A motion pathLength target sets pathSpacing: 1 alongside it (#565)'
  const key = name =>
    new RegExp(`(?:\\b${name}|(['"])${name}\\1)\\s*(\\?)?\\s*(:|(?=[,}\\s]|$))`, 'g')
  // Index of the `{` that opens the object around `at`, and of its closing `}`.
  const enclosing = (source, at) => {
    let open = at
    for (let depth = 0; open > 0; open--) {
      const char = source[open - 1]
      if (char === '}') depth++
      else if (char === '{' && depth-- === 0) break
    }
    let close = at
    for (let depth = 0; close < source.length; close++) {
      const char = source[close]
      if (char === '{') depth++
      else if (char === '}' && depth-- === 0) break
    }
    return [open - 1, close]
  }
  // The object's own keys only: blank out everything nested inside it.
  const ownText = text => {
    let depth = 0
    let out = ''
    for (const char of text) {
      if ('{[('.includes(char)) depth++
      out += depth === 0 ? char : ' '
      if ('}])'.includes(char)) depth--
    }
    return out
  }
  for (const file of tracked) {
    if (!/^(?:apps|packages)\/.*\.(?:[jt]sx?|mdx)$/.test(file)) continue
    const source = read(file)
    if (!source.includes('pathLength')) continue
    for (const match of source.matchAll(key('pathLength'))) {
      const at = match.index
      const lineStart = source.lastIndexOf('\n', at) + 1
      const lineBefore = source.slice(lineStart, at)
      // Comment lines and trailing comments.
      if (/^\s*(?:\/\/|\/?\*)/.test(lineBefore) || lineBefore.includes('//')) continue
      const isShorthand = match[3] !== ':'
      const after = source.slice(at + match[0].length)
      // A JSX attribute (`pathLength="1"`) or anything that is not an object key.
      if (isShorthand && !/^\s*[,}]/.test(after)) continue
      if (isShorthand && !/[{,]\s*$/.test(source.slice(Math.max(0, at - 200), at))) continue
      if (!isShorthand && /^\s*\{/.test(after)) continue // a transition entry
      // A type member: optional key, a type as the value, or a type/interface body.
      if (match[2] === '?') continue
      if (!isShorthand && /^\s*(?:number|string|boolean|undefined|MotionValue\b)/.test(after))
        continue
      const [open, close] = enclosing(source, at)
      if (open < 0 || source[open] !== '{') continue
      const before = source.slice(Math.max(0, open - 80), open)
      if (
        /(?:\binterface\s+[\w$<>, ]+(?:\s+extends\s+[^{]+)?|\btype\s+[\w$<>, ]+=)\s*$/.test(before)
      )
        continue
      if (/(?:<|:\s*)$/.test(before.trimEnd()) && /^\s*(?:number|string)/.test(after)) continue
      // A destructuring pattern, not an object literal.
      if (isShorthand && /^\s*(?:=(?!>)|\)\s*=>|:)/.test(source.slice(close + 1))) continue
      // initial at exactly 0 renders the same dash pattern as motion 13.
      if (
        /\binitial(?:=\{|\s*:)\s*$/.test(before) &&
        !isShorthand &&
        /^\s*0(?:\.0*)?\s*[,}\n]/.test(after)
      )
        continue
      const own = ownText(source.slice(open + 1, close))
      if (key('pathSpacing').test(own)) continue
      const line = source.slice(0, at).split('\n').length
      fail(invariant, `${file}:${line} sets pathLength without pathSpacing: 1 in the same object`)
    }
  }
}

// #521: a router `viewTransition.types` resolver skipped search-only changes
// with `[]`, but TanStack Router only skips on `false`; `[]` still ran a
// whole-page view transition each time the detail sheet opened or closed.
{
  const invariant = 'View transition types resolvers skip with false, not [] (#521)'
  for (const file of tracked) {
    if (!/\.[cm]?[jt]sx?$/.test(file) || file === 'scripts/check-regressions.mjs') continue
    const source = read(file)
    if (!source.includes('pathChanged')) continue
    const match = source.match(/!pathChanged\)\s*return\s*\[\s*\]/)
    if (match) {
      const line = source.slice(0, match.index).split('\n').length
      fail(invariant, `${file}:${line} returns [] for a search-only change; return false to skip`)
    }
  }
}

// #621: after a deploy, an open tab asked for a lazy chunk the new deploy no
// longer had; the SPA rewrite answered with index.html, the module failed with
// a MIME error and the whole page fell into the route error screen.
{
  const invariant = 'Missing /assets/ files 404 instead of serving index.html (#621)'
  for (const app of ['apps/web']) {
    const config = JSON.parse(read(`${app}/vercel.json`))
    for (const rewrite of config.rewrites ?? []) {
      if (!rewrite.destination.endsWith('.html')) continue
      const pattern = new RegExp(`^${rewrite.source}$`)
      if (pattern.test('/assets/missing-chunk.js')) {
        fail(invariant, `${app}/vercel.json rewrites /assets/ to index.html`)
      }
    }
  }
}

// #628: the widget style helpers write inline values, which silently beat a class on
// the same element: Behance (#624) lost its leading-* class and its rows overflowed.
// The class helpers (`widgetTypeClass`, `widgetInsetClass`) and the `*-wu-*` utilities
// give way to a class, so no widget goes back to the style helpers.
{
  const invariant = 'No inline widget style helper (#628)'
  const dir = 'packages/widgets/src'
  const walk = rel =>
    readdirSync(path.join(root, rel), { withFileTypes: true }).flatMap(entry =>
      entry.isDirectory() ? walk(`${rel}/${entry.name}`) : [`${rel}/${entry.name}`]
    )
  for (const file of walk(dir).filter(name => /\.tsx?$/.test(name))) {
    const helper =
      /\b(?:widgetTypeStyle|widgetInsetStyle|widgetClampRelief|wuMerge)\(|\bwuStyle\./.exec(
        read(file)
      )
    if (helper) fail(invariant, `${file} uses ${helper[0]}; use the class helpers`)
  }
}

// #657, #658: atom63.io's first page downloaded what it never shows. Its icon
// link pointed at the 1024px favicon source (276 KB), and a chunk group for the
// workspace timeline package captured its dependencies too (rolldown's
// default), so React and Base UI rode in a 420 kB chunk every page preloaded.
{
  const invariant =
    'An app page links small icons, and a chunk group for workspace sources leaves their dependencies alone (#657, #658)'
  for (const file of tracked.filter(f => /^apps\/[^/]+\/index\.html$/.test(f))) {
    const app = path.dirname(file)
    for (const [tag] of read(file).matchAll(/<link[^>]*rel="(?:shortcut )?icon"[^>]*>/g)) {
      const href = /href="([^"]+)"/.exec(tag)?.[1]
      if (!href?.startsWith('/')) continue
      const icon = path.join(app, 'public', href)
      if (tracked.includes(icon) && readFileSync(path.join(root, icon)).length > 64 * 1024) {
        fail(invariant, `${file} links the ${href} icon, which is over 64 KB`)
      }
    }
  }
  for (const file of tracked.filter(f => /^apps\/[^/]+\/vite\.config\.ts$/.test(f))) {
    const source = read(file)
    if (/manualChunks\s*:/.test(source)) {
      fail(
        invariant,
        `${file} uses manualChunks, which captures dependencies; use codeSplitting groups`
      )
    }
    for (const [group] of source.matchAll(/\{[^{}]*\btest:[^{}]*\}/g)) {
      if (/packages\\?\//.test(group) && !/includeDependenciesRecursively:\s*false/.test(group)) {
        fail(
          invariant,
          `${file}: a chunk group for workspace sources also captures their dependencies`
        )
      }
    }
  }
}

// The 2026-12-23 design-system bump: WidgetCardContent used to write its inset and
// gap inline, which hid the `px-3 pb-2.5`, `pb-0` and `gap-5` some views also
// passed. Its inset is a class now, so a local utility wins and moves the widget
// off the shared inset ramp. `p-0` stays: a full-bleed body opts out of the ramp.
{
  const invariant =
    'WidgetCardContent takes its inline and bottom inset and its gap from the widget ramp, not from local utilities (design-system bump, 2026-12-23)'
  const override =
    /(?:^|[\s'"`])(?:p|px|ps|pe|pb|gap|gap-y)-(?!0(?=[\s'"`]))[\w.[\]-]+|(?:^|[\s'"`])pb-0(?=[\s'"`])/
  for (const file of tracked.filter(f => f.endsWith('.tsx'))) {
    for (const [, className] of read(file).matchAll(
      /<WidgetCardContent\s+className=("[^"]*"|\{[^}]*\})/g
    )) {
      if (override.test(className)) fail(invariant, `${file}: ${className}`)
    }
  }
}

// Finder, the calculator and the viewers each listened for keys on the whole page, so Ctrl+A in
// Settings selected every file in the Finder window behind it. `useWindowKeydown` hears keys only
// while the app's own window is focused.
{
  const invariant =
    'An OS63 app takes keys through useWindowKeydown, never its own page-wide keydown listener (2026-12-26)'
  for (const file of tracked) {
    if (!/^apps\/web\/src\/os\/apps\/.*\.tsx?$/.test(file) || file.includes('.test.')) continue
    if (/\b(?:window|globalThis|document)\.addEventListener\(\s*['"]keydown/.test(read(file))) {
      fail(invariant, `${file} listens for keydown on the whole page`)
    }
  }
}

if (failures.length > 0) {
  console.error('\nRegression check failed: a bug this repository already fixed is back')
  console.error('-------------------------------------------------------------------')
  for (const failure of failures) console.error(`- ${failure}`)
  process.exit(1)
}

console.log('Regression check passed')
