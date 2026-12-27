import path from 'node:path'

export type WorkspaceAppPaths = {
  appRoot: string
  brandPackageRoot: string
  devPackageRoot: string
  iconsPackageRoot: string
  workspaceRoot: string
}

type EnvironmentSource = Record<string, string | undefined>

/**
 * Merge environment sources from lowest to highest priority.
 *
 * Empty values are skipped so a generated app-local `.env.local` does not
 * accidentally mask a configured workspace-level fallback.
 */
export function mergeNonEmptyEnv(...sources: EnvironmentSource[]): Record<string, string> {
  const merged: Record<string, string> = {}

  for (const source of sources) {
    for (const [key, value] of Object.entries(source)) {
      if (value !== undefined && value.trim() !== '') {
        merged[key] = value
      }
    }
  }

  return merged
}

export function createWorkspaceAppPaths(appRoot: string): WorkspaceAppPaths {
  const workspaceRoot = path.resolve(appRoot, '../..')

  return {
    appRoot,
    brandPackageRoot: path.resolve(workspaceRoot, 'packages/brand'),
    devPackageRoot: path.resolve(workspaceRoot, 'packages/dev'),
    iconsPackageRoot: path.resolve(workspaceRoot, 'packages/icons'),
    workspaceRoot,
  }
}

/**
 * Source aliases for workspace packages. The design system (@atom63/styles,
 * ui-foundation, ui-react) is not aliased: apps consume it from npm.
 */
export function createWorkspaceAliases(paths: WorkspaceAppPaths) {
  const brandSrc = path.join(paths.brandPackageRoot, 'src')
  const devSrc = path.join(paths.devPackageRoot, 'src')
  const iconsSrc = path.join(paths.iconsPackageRoot, 'src')

  const aliases = {
    '@atom63/brand': path.join(brandSrc, 'index.ts'),
    // The stylesheet before the package root, which would swallow the subpath.
    '@atom63/dev/styles.css': path.join(devSrc, 'styles.css'),
    '@atom63/dev': path.join(devSrc, 'index.ts'),
    '@atom63/icons/icons': path.join(iconsSrc, 'icons/index.tsx'),
    '@atom63/icons': path.join(iconsSrc, 'index.ts'),
  }

  return aliases
}

export const workspaceOptimizeDepsExclude = [
  '@atom63/brand',
  '@atom63/dev',
  '@atom63/dev/styles.css',
  '@atom63/icons',
  '@atom63/icons/icons',
] as const

export function createWorkspaceFsAllow(paths: WorkspaceAppPaths) {
  return [
    paths.appRoot,
    paths.brandPackageRoot,
    paths.iconsPackageRoot,
    paths.devPackageRoot,
    paths.workspaceRoot,
  ]
}
