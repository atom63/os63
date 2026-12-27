import path from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

import { sharedTestOptions } from '../../config/vite/vitest-defaults'

const root = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Real Iconify schedules async loads that setState after jsdom teardown
      // (ReferenceError: window is not defined under turbo load).
      '@iconify/react': path.resolve(root, 'src/test/iconify-react-stub.tsx'),
    },
  },
  test: {
    ...sharedTestOptions,
    environment: 'jsdom',
    globals: true,
    // Share one module graph per worker instead of rebuilding it for every
    // file. Most of this package's test time was importing the
    // @atom63/ui-react root (about 1s per file, mostly react-day-picker);
    // isolated, that cost repeats for each of the 33 files.
    isolate: false,
    setupFiles: ['./src/test/setup.ts'],
  },
})
