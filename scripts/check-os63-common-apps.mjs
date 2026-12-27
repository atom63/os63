import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const root = process.cwd()

function read(relativePath) {
  return readFileSync(path.join(root, relativePath), 'utf8')
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message)
  }
}

const metadata = read('apps/web/src/config/apps.metadata.ts')
const components = read('apps/web/src/config/app-components.tsx')

for (const appId of ['calculator', 'notes']) {
  assert(new RegExp(`id: ['"]${appId}['"]`).test(metadata), `${appId} metadata is missing.`)
  assert(
    existsSync(path.join(root, `apps/web/src/os/apps/${appId}`)),
    `${appId} app directory is missing.`
  )
  assert(
    existsSync(path.join(root, `apps/web/src/os/apps/${appId}/index.ts`)),
    `${appId} index.ts is missing.`
  )
  assert(
    // Quote-agnostic — the formatter owns quote style (single now), so match
    // both `import("…")` and `import('…')`.
    new RegExp(`import\\(['"]@/os/apps/${appId}['"]\\)`).test(components),
    `${appId} lazy component binding is missing.`
  )
}

assert(
  existsSync(path.join(root, 'apps/web/src/os/apps/calculator/calculator-engine.test.ts')),
  'Calculator engine test is missing.'
)
// `notes` is a placeholder app (index.ts + notes-app.tsx, no store), so it has no
// store test to require. It's still covered by the metadata/binding checks above.
assert(
  existsSync(path.join(root, 'apps/storybook/stories/os63/common-apps.stories.tsx')),
  'Common apps Storybook story is missing.'
)

console.log('OS63 common app checks passed.')
