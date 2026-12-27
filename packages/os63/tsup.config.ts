import { defineConfig } from 'tsup'

export default defineConfig({
  entry: [
    'src/index.ts',
    'src/agent/index.ts',
    'src/about.ts',
    'src/boot-screen.ts',
    'src/desktop.ts',
    'src/desktop-types.ts',
    'src/lock-screen.ts',
    'src/provider-entry.ts',
    'src/theme-assets.ts',
    'src/widgets/index.ts',
    'src/windowing/index.ts',
    'src/windowing/components/window/index.tsx',
    'src/windowing/core/constants/index.ts',
    'src/windowing/core/types.ts',
  ],
  format: ['esm'],
  dts: true,
  clean: true,
  sourcemap: true,
  external: ['react', 'react-dom', 'motion', 'motion/react'],
  treeshake: true,
})
