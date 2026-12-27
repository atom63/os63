/**
 * Writes `atom63-baseline.json` for every package on the React ESLint preset
 * (or the packages named on the command line): the per-file counts of
 * `@atom63/eslint-plugin` findings the preset lets each file keep. Run it
 * after paying findings down, so the baseline only shrinks.
 *
 *   pnpm lint:atom63-baseline                 # every package
 *   pnpm lint:atom63-baseline apps/web        # one package
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pluginEntry = createRequire(path.join(root, 'config/eslint-config/package.json')).resolve(
  '@atom63/eslint-plugin'
)
const writeBaseline = path.resolve(path.dirname(pluginEntry), '../bin/atom63-lint-baseline.mjs')

const usesReactPreset = dir => {
  const config = path.join(root, dir, 'eslint.config.js')
  return existsSync(config) && readFileSync(config, 'utf8').includes('@atom63/eslint-config/react')
}

const dirs =
  process.argv.length > 2
    ? process.argv.slice(2)
    : ['apps', 'packages'].flatMap(group =>
        readdirSync(path.join(root, group)).map(name => `${group}/${name}`)
      )

for (const dir of dirs.filter(usesReactPreset)) {
  const cwd = path.join(root, dir)
  let report
  try {
    report = execFileSync('pnpm', ['exec', 'eslint', '.', '-f', 'json'], {
      cwd,
      env: { ...process.env, ATOM63_BASELINE: 'off' },
      maxBuffer: 1024 * 1024 * 512,
      stdio: ['ignore', 'pipe', 'inherit'],
    })
  } catch (error) {
    // ESLint exits 1 when a hard error remains; the report is still complete.
    if (!error.stdout?.length) throw error
    report = error.stdout
  }
  const baseline = execFileSync(process.execPath, [writeBaseline], { cwd, input: report })
  const file = path.join(cwd, 'atom63-baseline.json')
  const counts = JSON.parse(baseline.toString())
  if (Object.keys(counts).length === 0) {
    rmSync(file, { force: true })
    process.stdout.write(`${dir}: no findings\n`)
    continue
  }
  writeFileSync(file, baseline)
  const total = Object.values(counts)
    .flatMap(files => Object.values(files))
    .reduce((sum, count) => sum + count, 0)
  process.stdout.write(`${dir}: ${total} findings across ${Object.keys(counts).length} rules\n`)
}
