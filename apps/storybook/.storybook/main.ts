import type { StorybookConfig } from '@storybook/react-vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { mergeConfig } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const brandSrc = path.resolve(__dirname, '../../../packages/brand/src')
const agentSrc = path.resolve(__dirname, '../../../packages/agent/src')
const iconsSrc = path.resolve(__dirname, '../../../packages/icons/src')
const os63Src = path.resolve(__dirname, '../../../packages/os63/src')
const widgetsSrc = path.resolve(__dirname, '../../../packages/widgets/src')
const os63AppSrc = path.resolve(__dirname, '../../../apps/web/src')

const config: StorybookConfig = {
  stories: ['../stories/**/*.stories.@(ts|tsx)', '../../../packages/icons/src/**/*.stories.@(tsx)'],

  addons: ['@storybook/addon-docs', '@storybook/addon-mcp'],

  framework: {
    name: '@storybook/react-vite',
    options: {},
  },

  core: {
    disableTelemetry: true,
  },

  async viteFinal(config) {
    return mergeConfig(config, {
      plugins: [react(), tailwindcss()],
      resolve: {
        // Array + exact-root regex so a bare package does not swallow its subpaths.
        alias: [
          { find: '@atom63/brand', replacement: path.join(brandSrc, 'index.ts') },
          { find: '@atom63/agent-chat/react', replacement: path.join(agentSrc, 'react/index.ts') },
          { find: /^@atom63\/agent-chat$/, replacement: path.join(agentSrc, 'index.ts') },
          {
            find: '@atom63/icons/icons',
            replacement: path.join(iconsSrc, 'icons/index.tsx'),
          },
          { find: /^@atom63\/icons$/, replacement: path.join(iconsSrc, 'index.ts') },
          {
            find: '@/os/components/window',
            replacement: path.join(os63Src, 'components/window/index.tsx'),
          },
          { find: '@', replacement: os63AppSrc },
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
          {
            find: '@atom63/os63/widgets',
            replacement: path.join(os63Src, 'widgets/index.ts'),
          },
          { find: /^@atom63\/os63$/, replacement: path.join(os63Src, 'index.ts') },
          {
            find: '@os63/widgets/location',
            replacement: path.join(widgetsSrc, 'location/index.ts'),
          },
          {
            find: '@os63/widgets/sticky-note',
            replacement: path.join(widgetsSrc, 'sticky-note/index.ts'),
          },
          {
            find: '@os63/widgets/weather',
            replacement: path.join(widgetsSrc, 'weather/index.ts'),
          },
          {
            find: '@os63/widgets/local-time',
            replacement: path.join(widgetsSrc, 'local-time/index.ts'),
          },
          {
            find: '@os63/widgets/host',
            replacement: path.join(widgetsSrc, 'foundation/host/index.ts'),
          },
          { find: /^@os63\/widgets$/, replacement: path.join(widgetsSrc, 'index.ts') },
        ],
      },
      optimizeDeps: {
        // Exclude actively-edited workspace packages from Vite's dep pre-bundle so
        // their src hot-reloads live instead of serving a stale pre-bundle until the
        // cache is cleared. These are all aliased to src above. The design system
        // comes from npm and is pre-bundled like any other dependency.
        exclude: ['@atom63/icons', '@atom63/icons/icons'],
      },
    })
  },
  storySorts: [
    {
      method: 'alphabetical',
      order: [
        'Icons',
        'OS63 Windowing',
        'OS63 Widgets',
        ['Foundation', 'Chrome', 'LocalTime', 'Location', 'StickyNote', 'Weather', 'Visual Audit'],
        'OS63 Apps',
      ],
    },
  ],
}

export default config
