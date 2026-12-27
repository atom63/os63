import { defineConfig } from 'tsup'

export default defineConfig({
  entry: { icons: 'src/icons/index.tsx' },
  format: ['esm'],
  dts: true,
  clean: true,
  sourcemap: true,
  external: ['react', 'react-dom'],
  treeshake: true,
})
