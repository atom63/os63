import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const targetRoots = ['packages/widgets/src', 'packages/os63/src/windowing']
const targetExtensions = new Set(['.css', '.ts', '.tsx'])
const allowedFiles = new Set(['packages/widgets/src/fixtures.tsx'])

/*
 * A mask is a stencil, not a colour. `mask-image: linear-gradient(…, #000 …)`
 * uses opaque black to mean "keep this", and it has to stay opaque black in
 * every theme — swapping in a semantic token would tint or erase the masked
 * element depending on the palette. The hex rule is about colour, so it does
 * not apply inside a mask declaration.
 */
const maskDeclarationPattern = /(?:-webkit-)?mask(?:-image)?\s*:[^;]*;/g

function collectMaskRanges(source) {
  const ranges = []
  for (const match of source.matchAll(maskDeclarationPattern)) {
    ranges.push([match.index, match.index + match[0].length])
  }
  return ranges
}

function isInsideMask(ranges, index) {
  return ranges.some(([start, end]) => index >= start && index < end)
}

const allowedMatches = []

const forbiddenPatterns = [
  {
    id: 'hardcoded-hex-color',
    // Not after a letter, digit or slash: in `atom63/atom63-design-system#664`
    // the `#664` is an issue reference, not a colour. A colour follows a quote,
    // colon, space, bracket, comma or the `_` that Tailwind reads as a space.
    pattern: /(?<![A-Za-z0-9/])#[0-9a-fA-F]{3,8}\b/g,
    message: 'Use semantic tokens or package-level theme contract variables instead of raw hex.',
  },
  {
    id: 'theme-selector-in-primitive',
    pattern: /data-(?:ui|a63)-theme/g,
    message: 'Theme-specific selectors belong in token/theme CSS or harness, not primitives.',
  },
  {
    id: 'primitive-color-token-reference',
    pattern:
      /var\(--(?:surface-(?:light|dark)-\d+|color-(?:b[1-5]|n[1-9]|black|white|gray|danger|success|warning|info)-[-\w]+|b[1-5]-[-\w]+)\)/g,
    message: 'Use semantic/component contract tokens instead of primitive palette tokens.',
  },
]

// The hex rule reads issue references as colours if the pattern drifts:
// `atom63/atom63-design-system#664` in a comment reddened the Dec 10 and Dec 11
// nightlies. Check the pattern itself before the tree.
{
  const hex = forbiddenPatterns.find(rule => rule.id === 'hardcoded-hex-color').pattern
  const hits = sample => [...sample.matchAll(hex)].map(match => match[0])
  const mustMatch = [
    'color: #664;',
    "'#fff'",
    'bg-[#123456]',
    '(#abcdef80)',
    'shadow-[0_0_0_1px_#fff]',
  ]
  const mustSkip = ['atom63/atom63-design-system#664', 'see org/repo#123']
  for (const sample of mustMatch) {
    if (hits(sample).length !== 1) throw new Error(`hex rule misses the colour in: ${sample}`)
  }
  for (const sample of mustSkip) {
    if (hits(sample).length !== 0)
      throw new Error(`hex rule flags the issue reference in: ${sample}`)
  }
}

const files = []
for (const root of targetRoots) {
  files.push(...(await collectFiles(path.join(workspaceRoot, root))))
}

const findings = []

for (const absoluteFile of files) {
  const file = path.relative(workspaceRoot, absoluteFile)
  if (allowedFiles.has(file) || !targetExtensions.has(path.extname(file))) {
    continue
  }

  const source = await readFile(absoluteFile, 'utf8')
  const maskRanges = collectMaskRanges(source)
  for (const rule of forbiddenPatterns) {
    for (const match of source.matchAll(rule.pattern)) {
      const value = match[0]
      if (isAllowed({ file, rule: rule.id, value })) {
        continue
      }
      if (rule.id === 'hardcoded-hex-color' && isInsideMask(maskRanges, match.index)) {
        continue
      }

      const line = source.slice(0, match.index).split('\n').length
      findings.push({ file, line, message: rule.message, rule: rule.id, value })
    }
  }
}

if (findings.length > 0) {
  console.error('\nToken usage lint failed')
  console.error('-----------------------')
  for (const finding of findings.slice(0, 80)) {
    console.error(`${finding.file}:${finding.line} ${finding.rule} ${finding.value}`)
    console.error(`  ${finding.message}`)
  }
  process.exit(1)
}

console.log('Token usage lint passed')

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(entryPath)))
    } else {
      files.push(entryPath)
    }
  }

  return files
}

function isAllowed({ file, rule, value }) {
  return allowedMatches.some(
    allowed => allowed.file === file && allowed.rule === rule && allowed.value === value
  )
}
