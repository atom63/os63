import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const apps = [
  {
    name: '@os63/app',
    packageJson: 'apps/web/package.json',
    css: 'apps/web/src/styles/index.css',
    requires: {
      deps: [
        '@atom63/agent-chat',
        '@atom63/os63',
        '@os63/widgets',
        '@atom63/styles',
        '@atom63/ui-react',
      ],
      cssImports: [
        '@import "@atom63/styles"',
        '@import "@atom63/styles/tailwind"',
        '@import "@atom63/styles/compat/shadcn"',
        '@import "@atom63/styles/utils/debug"',
        '@import "@atom63/ui-react/widgets.css"',
      ],
      sources: [
        'packages/agent/src',
        'packages/os63/src',
        'node_modules/@atom63/ui-react/dist',
        'packages/widgets/src',
      ],
    },
  },
  {
    name: '@atom63/storybook',
    packageJson: 'apps/storybook/package.json',
    css: 'apps/storybook/.storybook/storybook.css',
    requires: {
      deps: [
        '@atom63/agent-chat',
        '@atom63/mdx',
        '@atom63/os63',
        '@os63/widgets',
        '@atom63/styles',
        '@atom63/ui-react',
        '@atom63/ui-foundation',
        '@atom63/icons',
      ],
      cssImports: [
        '@import "@atom63/styles"',
        '@import "@atom63/mdx/styles/index.css"',
        '@import "@atom63/ui-react/widgets.css"',
      ],
      sources: [
        'packages/agent/src',
        'packages/icons/src',
        'packages/os63/src',
        'node_modules/@atom63/ui-react/dist',
        'packages/widgets/src',
        'apps/web/src',
        '../stories',
      ],
    },
  },
]

function hasDependency(pkg, dependencyName) {
  return Boolean(pkg.dependencies?.[dependencyName] ?? pkg.devDependencies?.[dependencyName])
}

/**
 * Match `@import "spec"` regardless of quote style — the formatter owns quotes,
 * this guardrail owns whether the import is there at all.
 *
 * @param {string} css Stylesheet contents.
 * @param {string} cssImport An expected import, e.g. `@import "@atom63/styles"`.
 */
function hasCssImport(css, cssImport) {
  const spec = cssImport.match(/@import\s+["'](.+)["']/)?.[1]
  if (!spec) return css.includes(cssImport)
  const escaped = spec.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`@import\\s+["']${escaped}["']`).test(css)
}

async function readJson(relativePath) {
  return JSON.parse(await readFile(path.join(workspaceRoot, relativePath), 'utf8'))
}

const findings = []

for (const app of apps) {
  const pkg = await readJson(app.packageJson)
  const css = await readFile(path.join(workspaceRoot, app.css), 'utf8')

  for (const dependencyName of app.requires.deps) {
    if (!hasDependency(pkg, dependencyName)) {
      findings.push(`${app.packageJson}: missing dependency ${dependencyName}`)
    }
  }

  for (const cssImport of app.requires.cssImports) {
    // Quote-agnostic. The specifiers above are written with double quotes, but
    // the formatter owns quote style — matching it literally made this guardrail
    // fail on a reformat instead of on a real missing import.
    if (!hasCssImport(css, cssImport)) {
      findings.push(`${app.css}: missing ${cssImport}`)
    }
  }

  // Atom63 apps are DS-native: --a63-* is source, shadcn derives via compat/shadcn.
  // Loading a63-from-shadcn as well creates a circular alias loop.
  if (hasCssImport(css, '@import "@atom63/styles/compat/a63-from-shadcn"')) {
    findings.push(
      `${app.css}: must not import @atom63/styles/compat/a63-from-shadcn (Atom63 apps use compat/shadcn only)`
    )
  }

  for (const sourcePath of app.requires.sources) {
    if (!css.includes(sourcePath)) {
      findings.push(`${app.css}: missing Tailwind source for ${sourcePath}`)
    }
  }
}

if (findings.length > 0) {
  console.error('\nApp consumption check failed')
  console.error('----------------------------')
  for (const finding of findings) {
    console.error(`- ${finding}`)
  }
  process.exit(1)
}

console.log('App consumption check passed')
