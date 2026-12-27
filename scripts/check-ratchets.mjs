import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * The budgets AGENTS.md says can only go down, held to it.
 *
 * - each package's `lint` script: `eslint --max-warnings <n>`
 * - each `atom63-baseline.json`: per rule, per file counts of design-system findings
 * - `scripts/media/large-files-baseline.json`: files over 1 MB that predate the check
 *
 * Each is a number a change can raise as easily as lower, and the check that
 * reads it passes either way. So this compares them with the branch's fork point
 * on origin/main and fails when one grew. A rule that is new to a baseline (a
 * plugin upgrade adding a rule) may arrive with findings; an existing rule may
 * not gain any, though they may move between files, as a rename does.
 *
 * Raising a budget on purpose needs the owner's approval. Record it as a
 * `Ratchet-Raise: <reason>` trailer in a commit on the branch and this passes.
 */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const git = (...args) =>
  execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'ignore'],
  })

function forkPoint() {
  const target = process.env.GITHUB_BASE_REF
    ? `origin/${process.env.GITHUB_BASE_REF}`
    : 'origin/main'
  try {
    const base = git('merge-base', 'HEAD', target).trim()
    // On main itself the fork point is HEAD: compare with the previous commit.
    return base === git('rev-parse', 'HEAD').trim() ? git('rev-parse', 'HEAD^').trim() : base
  } catch {
    return undefined
  }
}

const base = forkPoint()
if (!base) {
  console.log('Ratchet check skipped: no origin/main to compare with (fetch it to run this check)')
  process.exit(0)
}

const atBase = file => {
  try {
    return git('show', `${base}:${file}`)
  } catch {
    return undefined // new since the fork point
  }
}
const now = file => readFileSync(path.join(root, file), 'utf8')
const tracked = git('ls-files', '-z').split('\0').filter(Boolean)

const raises = []

// Lint warning budgets.
for (const file of tracked.filter(f => f.endsWith('package.json'))) {
  const before = atBase(file)
  if (!before) continue
  const budget = source => {
    const lint = JSON.parse(source).scripts?.lint ?? ''
    const match = lint.match(/--max-warnings[ =](\d+)/)
    return match ? Number(match[1]) : undefined
  }
  const [was, is] = [budget(before), budget(now(file))]
  if (was !== undefined && (is === undefined || is > was)) {
    raises.push(`${file}: lint --max-warnings ${was} -> ${is ?? 'removed'}`)
  }
}

// Design-system lint baselines.
for (const file of tracked.filter(f => f.endsWith('atom63-baseline.json'))) {
  const before = atBase(file)
  if (!before) continue
  const [was, is] = [JSON.parse(before), JSON.parse(now(file))]
  const total = counts => Object.values(counts ?? {}).reduce((sum, n) => sum + n, 0)
  for (const rule of Object.keys(is)) {
    if (!(rule in was)) continue
    if (total(is[rule]) > total(was[rule])) {
      raises.push(`${file}: ${rule} ${total(was[rule])} -> ${total(is[rule])} findings`)
    }
  }
}

// Large files kept in Git.
{
  const file = 'scripts/media/large-files-baseline.json'
  const before = atBase(file)
  if (before) {
    const was = new Set(JSON.parse(before).files)
    for (const added of JSON.parse(now(file)).files.filter(f => !was.has(f))) {
      raises.push(`${file}: added ${added}`)
    }
  }
}

if (raises.length === 0) {
  console.log('Ratchet check passed')
  process.exit(0)
}

const messages = git('log', '--format=%B', `${base}..HEAD`)
const approval = messages.match(/^Ratchet-Raise:\s*(.+)$/m)
if (approval) {
  console.log(`Ratchet check: budgets raised with approval (${approval[1].trim()})`)
  for (const raise of raises) console.log(`  - ${raise}`)
  process.exit(0)
}

console.error('\nRatchet check failed: a budget that only goes down went up')
console.error('-----------------------------------------------------------')
for (const raise of raises) console.error(`- ${raise}`)
console.error(
  '\nFix the new findings instead. If the owner approved the raise, add a\n' +
    '`Ratchet-Raise: <reason>` trailer to a commit on this branch.'
)
process.exit(1)
