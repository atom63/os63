import { execFileSync } from 'node:child_process'
import { readFile, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Keeps large files out of Git. A committed file stays in the history forever,
 * even after it is deleted, so every clone pays for it.
 *
 * Fails when a tracked file over the limit is not in the baseline. The baseline
 * lists the large files that were already in Git when this check landed; it can
 * only shrink. `--write` rewrites it after you remove or shrink one of them.
 * Never add a path to it by hand: compress the file.
 */

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const limitBytes = 1024 * 1024
const baselinePath = path.join(repoRoot, 'scripts/media/large-files-baseline.json')
const write = process.argv.includes('--write')

const tracked = execFileSync('git', ['ls-files', '-z'], {
  cwd: repoRoot,
  encoding: 'utf8',
  maxBuffer: 64 * 1024 * 1024,
})
  .split('\0')
  .filter(Boolean)

const large = []
for (const file of tracked) {
  let size
  try {
    ;({ size } = await stat(path.join(repoRoot, file)))
  } catch (error) {
    if (error?.code === 'ENOENT') continue // deleted in the working tree
    throw error
  }
  if (size > limitBytes) large.push({ file, size })
}
large.sort((a, b) => (a.file < b.file ? -1 : 1))

const baseline = new Set(JSON.parse(await readFile(baselinePath, 'utf8')).files)
const added = large.filter(({ file }) => !baseline.has(file))
const gone = [...baseline].filter(file => !large.some(entry => entry.file === file))

const mb = bytes => `${(bytes / 1024 / 1024).toFixed(1)} MB`

if (write) {
  if (added.length > 0) {
    process.stderr.write(
      `check:large-files --write only removes entries. These are new and must shrink instead:\n  ${added.map(({ file, size }) => `${file} (${mb(size)})`).join('\n  ')}\n`
    )
    process.exit(1)
  }
  const files = [...baseline].filter(file => !gone.includes(file)).sort()
  await writeFile(baselinePath, `${JSON.stringify({ limitBytes, files }, null, 2)}\n`)
  process.stdout.write(`check:large-files: baseline now lists ${files.length} file(s)\n`)
  process.exit(0)
}

if (added.length > 0) {
  process.stderr.write(
    `${added.length} file(s) over ${mb(limitBytes)} are tracked by Git:\n  ${added.map(({ file, size }) => `${file} (${mb(size)})`).join('\n  ')}\n\n` +
      'Compress it below the limit if it must ship from the repository.\n'
  )
  process.exit(1)
}

if (gone.length > 0) {
  process.stderr.write(
    `These baseline entries are no longer large files in Git. Run \`pnpm check:large-files --write\` to drop them:\n  ${gone.join('\n  ')}\n`
  )
  process.exit(1)
}

process.stdout.write(
  `check:large-files: no new tracked file over ${mb(limitBytes)} (${baseline.size} grandfathered in the baseline)\n`
)
