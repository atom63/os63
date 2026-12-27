import { defineConfig } from 'tsup'

export default defineConfig({
  entry: [
    'src/index.ts',
    'src/foundation/host/index.ts',
    'src/sticky-note/index.ts',
    'src/weather/index.ts',
    'src/local-time/index.ts',
    'src/location/index.ts',
  ],
  format: ['esm'],
  dts: true,
  clean: true,
  sourcemap: true,
  external: ['react', 'react-dom'],
  treeshake: true,
})
