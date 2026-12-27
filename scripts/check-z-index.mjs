import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// Guardrail for issue #159: z-index is a single source of truth.
// Component code must use the --z-layer-* tokens (via `z-[var(--z-layer-*)]`
// Tailwind classes or `zIndex: 'var(--z-layer-*)'` / `Z_LAYERS.*` in JS), never
// raw magic numbers. The canonical scale lives in @atom63/styles/z-layers
// (primitives.css + z-layers.ts); that package is the only place numeric layer
// values are allowed, so it is not scanned here.

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const targetRoots = ['packages/widgets/src', 'packages/os63/src']
const targetExtensions = new Set(['.css', '.ts', '.tsx'])

// Test files legitimately use raw numbers as fixture data (e.g. window
// compaction inputs), not as layout layers.
const isTestFile = file => /\.(test|spec|stories)\.[tj]sx?$/.test(file)

const forbiddenPatterns = [
  {
    id: 'tailwind-arbitrary-z',
    // z-[9999], z-[1], z-[-1] — but NOT z-[var(...)] / z-[calc(...)]
    pattern: /z-\[-?\d/g,
    message: 'Use z-[var(--z-layer-*)] instead of an arbitrary numeric z-index.',
  },
  {
    id: 'tailwind-scale-z',
    // z-20, z-50, -z-1 … (Tailwind scale classes). Does not match z-[ … ].
    // z-0 … z-10 pass: per the design system's 2026-12-11 decision (DS #702),
    // a plain z-index of 10 or less orders siblings inside one component; the
    // --z-layer-* order is only for stacking across components.
    pattern: /(?<![\w-])(?:-z-\d+|z-(?!(?:\d|10)(?![\w-]))\d+)/g,
    message:
      'Use z-[var(--z-layer-*)] instead of a Tailwind z-index scale class (z-0 … z-10 are fine inside one component).',
  },
  {
    id: 'inline-numeric-zindex',
    // zIndex: 900  — but NOT zIndex: 'var(…)' / win.zIndex / Z_LAYERS.x
    pattern: /zIndex:\s*-?\d/g,
    message: "Use zIndex: 'var(--z-layer-*)' or Z_LAYERS.* instead of a numeric literal.",
  },
  {
    id: 'css-numeric-zindex',
    // z-index: 900;  in CSS — but NOT z-index: var(…)
    pattern: /z-index:\s*-?\d/g,
    message: 'Use z-index: var(--z-layer-*) instead of a numeric literal.',
  },
]

const files = []
for (const root of targetRoots) {
  files.push(...(await collectFiles(path.join(workspaceRoot, root))))
}

const findings = []

for (const absoluteFile of files) {
  const file = path.relative(workspaceRoot, absoluteFile)
  if (isTestFile(file) || !targetExtensions.has(path.extname(file))) {
    continue
  }

  const source = await readFile(absoluteFile, 'utf8')
  for (const rule of forbiddenPatterns) {
    for (const match of source.matchAll(rule.pattern)) {
      const line = source.slice(0, match.index).split('\n').length
      const snippet = source.split('\n')[line - 1]?.trim().slice(0, 100) ?? ''
      findings.push({ file, line, message: rule.message, rule: rule.id, snippet })
    }
  }
}

if (findings.length > 0) {
  console.error('\nz-index guardrail failed (#159)')
  console.error('-------------------------------')
  for (const finding of findings.slice(0, 80)) {
    console.error(`${finding.file}:${finding.line} [${finding.rule}]`)
    console.error(`  ${finding.snippet}`)
    console.error(`  → ${finding.message}`)
  }
  if (findings.length > 80) {
    console.error(`… and ${findings.length - 80} more`)
  }
  process.exit(1)
}

console.log('z-index guardrail passed')

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const collected = []

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      collected.push(...(await collectFiles(entryPath)))
    } else {
      collected.push(entryPath)
    }
  }

  return collected
}
