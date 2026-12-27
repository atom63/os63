import react from '@vitejs/plugin-react'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

import { sharedTestOptions } from '../../config/vite/vitest-defaults'

const currentDir = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      {
        find: '@atom63/agent-chat/react',
        replacement: resolve(currentDir, '../agent/src/react/index.ts'),
      },
      { find: '@atom63/agent-chat', replacement: resolve(currentDir, '../agent/src/index.ts') },
      { find: '@atom63/brand', replacement: resolve(currentDir, '../brand/src/index.ts') },
      {
        find: '@os63/widgets/host',
        replacement: resolve(currentDir, '../widgets/src/foundation/host/index.ts'),
      },
      {
        find: '@os63/widgets/weather',
        replacement: resolve(currentDir, '../widgets/src/weather/index.ts'),
      },
      {
        find: '@os63/widgets',
        replacement: resolve(currentDir, '../widgets/src/index.ts'),
      },
    ],
  },
  test: {
    ...sharedTestOptions,
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
})
