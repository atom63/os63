import { mdxRawPlugin } from '@atom63/slides/vite'
import mdx from '@mdx-js/rollup'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import remarkFrontmatter from 'remark-frontmatter'
import remarkGfm from 'remark-gfm'
import remarkMdxFrontmatter from 'remark-mdx-frontmatter'
import { defineConfig } from 'vitest/config'

import { sharedTestOptions } from '../../config/vite/vitest-defaults'

const appRoot = path.dirname(fileURLToPath(import.meta.url))
const workspaceRoot = path.resolve(appRoot, '../..')
const agentSrc = path.join(workspaceRoot, 'packages/agent/src')
const brandSrc = path.join(workspaceRoot, 'packages/brand/src')
const devSrc = path.join(workspaceRoot, 'packages/dev/src')
const os63Src = path.join(workspaceRoot, 'packages/os63/src')
const widgetsSrc = path.join(workspaceRoot, 'packages/widgets/src')

export default defineConfig({
  plugins: [
    mdxRawPlugin(),
    mdx({
      remarkPlugins: [remarkFrontmatter, remarkMdxFrontmatter, remarkGfm],
      providerImportSource: '@mdx-js/react',
    }),
    react(),
  ],
  resolve: {
    alias: [
      { find: '@', replacement: path.join(appRoot, 'src') },
      // Only packages/icons depends on it, so a mock in the setup file would not reach it.
      { find: '@iconify/react', replacement: path.join(appRoot, 'src/test/iconify.tsx') },
      { find: '@atom63/agent-chat/react', replacement: path.join(agentSrc, 'react/index.ts') },
      { find: '@atom63/agent-chat', replacement: path.join(agentSrc, 'index.ts') },
      { find: '@atom63/brand', replacement: path.join(brandSrc, 'index.ts') },
      { find: '@atom63/dev/styles.css', replacement: path.join(devSrc, 'styles.css') },
      { find: '@atom63/dev', replacement: path.join(devSrc, 'index.ts') },
      { find: '@atom63/os63/agent', replacement: path.join(os63Src, 'agent/index.ts') },
      { find: '@atom63/os63/theme-assets', replacement: path.join(os63Src, 'theme-assets.ts') },
      { find: '@atom63/os63/about', replacement: path.join(os63Src, 'about.ts') },
      {
        find: '@atom63/os63/boot-screen',
        replacement: path.join(os63Src, 'boot-screen.ts'),
      },
      { find: '@atom63/os63/desktop', replacement: path.join(os63Src, 'desktop.ts') },
      {
        find: '@atom63/os63/desktop/types',
        replacement: path.join(os63Src, 'desktop-types.ts'),
      },
      {
        find: '@atom63/os63/lock-screen',
        replacement: path.join(os63Src, 'lock-screen.ts'),
      },
      {
        find: '@atom63/os63/provider',
        replacement: path.join(os63Src, 'provider-entry.ts'),
      },
      {
        find: '@atom63/os63/widgets',
        replacement: path.join(os63Src, 'widgets/index.ts'),
      },
      {
        find: '@atom63/os63/windowing/components',
        replacement: path.join(os63Src, 'windowing/components/window/index.tsx'),
      },
      {
        find: '@atom63/os63/windowing/constants',
        replacement: path.join(os63Src, 'windowing/core/constants/index.ts'),
      },
      {
        find: '@atom63/os63/windowing/types',
        replacement: path.join(os63Src, 'windowing/core/types.ts'),
      },
      {
        find: '@atom63/os63/windowing',
        replacement: path.join(os63Src, 'windowing/index.ts'),
      },
      { find: '@atom63/os63', replacement: path.join(os63Src, 'index.ts') },
      {
        find: '@os63/widgets/host',
        replacement: path.join(widgetsSrc, 'foundation/host/index.ts'),
      },
      {
        find: '@os63/widgets/weather',
        replacement: path.join(widgetsSrc, 'weather/index.ts'),
      },
      { find: '@os63/widgets', replacement: path.join(widgetsSrc, 'index.ts') },
    ],
  },
  test: {
    ...sharedTestOptions,
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
})
