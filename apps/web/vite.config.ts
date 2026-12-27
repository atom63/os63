import { mdxManifestPlugin, mdxRawPlugin } from '@atom63/slides/vite'
import {
  createWorkspaceAliases,
  createWorkspaceAppPaths,
  createWorkspaceFsAllow,
  mergeNonEmptyEnv,
  workspaceOptimizeDepsExclude,
} from '@atom63/vite-config'
import atom63Styles from '@atom63/styles/vite'
import mdx from '@mdx-js/rollup'
import tailwindcss from '@tailwindcss/vite'
import { TanStackRouterVite } from '@tanstack/router-vite-plugin'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import remarkFrontmatter from 'remark-frontmatter'
import remarkGfm from 'remark-gfm'
import remarkMdxFrontmatter from 'remark-mdx-frontmatter'
import { defineConfig, loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { bootSplash } from './vite-plugins/boot-splash'
import { buildManifestPlugin } from './vite-plugins/build-manifest-plugin'
import { precacheUsedCss } from './vite-plugins/precache-used-css'

// API proxy rewrites

const OPENAI_PROXY_REGEX = /^\/api\/chat/
const openaiProxyRewrite = (pathname: string) => pathname.replace(OPENAI_PROXY_REGEX, '/v1/chat')

const appRoot = path.dirname(fileURLToPath(import.meta.url))
const workspacePaths = createWorkspaceAppPaths(appRoot)

function loadMergedDevEnv(mode: string) {
  return mergeNonEmptyEnv(
    loadEnv(mode, workspacePaths.workspaceRoot, ''),
    loadEnv(mode, appRoot, ''),
    process.env
  )
}
const os63Src = path.join(workspacePaths.workspaceRoot, 'packages/os63/src')
const widgetsSrc = path.join(workspacePaths.workspaceRoot, 'packages/widgets/src')

export default defineConfig(({ mode }) => {
  const env = loadMergedDevEnv(mode)

  return {
    plugins: [
      mdxManifestPlugin(),
      mdxRawPlugin(),
      mdx({
        remarkPlugins: [remarkFrontmatter, remarkMdxFrontmatter, remarkGfm],
        providerImportSource: '@mdx-js/react',
      }),
      TanStackRouterVite({ quoteStyle: 'single' }),
      react(),
      tailwindcss(),
      // Leaves out the CSS of components OS63 never renders. No `themes`: people can pick all four.
      atom63Styles(),
      bootSplash(),
      buildManifestPlugin(),
      VitePWA({
        registerType: 'autoUpdate',
        manifest: {
          name: 'OS63',
          short_name: 'OS63',
          description: 'A web-based desktop environment by ATOM63',
          theme_color: '#000000',
          background_color: '#000000',
          display: 'standalone',
          start_url: '/',
          icons: [
            {
              src: '/favicons/web-app-manifest-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: '/favicons/web-app-manifest-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: '/favicons/web-app-manifest-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
          ],
        },
        workbox: {
          navigateFallback: null,
          directoryIndex: null,
          // Images are cached on demand by the runtime rule below, so precaching stays
          // bounded to the app shell.
          globPatterns: ['**/*.{js,css,html,ico,woff2}'],
          globIgnores: ['**/node_modules/**', 'wallpaper/source/**'],
          manifestTransforms: [precacheUsedCss(path.join(appRoot, 'dist'))],
          maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: ({ request }: { request: Request }) => request.mode === 'navigate',
              handler: 'NetworkFirst',
              options: {
                cacheName: 'html-pages',
                precacheFallback: { fallbackURL: '/index.html' },
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24,
                },
                networkTimeoutSeconds: 3,
              },
            },
            {
              urlPattern: /\/build-manifest\.json(?:\?.*)?$/i,
              handler: 'NetworkFirst',
              options: {
                cacheName: 'build-manifest',
                expiration: {
                  maxEntries: 2,
                  maxAgeSeconds: 60 * 5,
                },
                networkTimeoutSeconds: 3,
              },
            },
            {
              urlPattern: /\/assets\/.+\.js(?:\?.*)?$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'js-chunks',
                expiration: {
                  maxEntries: 200,
                  maxAgeSeconds: 60 * 60 * 24,
                },
              },
            },
            {
              urlPattern: /\/assets\/.+\.css(?:\?.*)?$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'css-chunks',
                expiration: {
                  maxEntries: 50,
                  maxAgeSeconds: 60 * 60 * 24 * 7,
                },
              },
            },
            {
              urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|avif|ico)(?:\?.*)?$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'images',
                expiration: {
                  maxEntries: 100,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
              },
            },
            {
              urlPattern: /\.(?:woff2?|ttf|otf)(?:\?.*)?$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'fonts',
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
              },
            },
          ],
          // New SW activates + claims clients immediately, but WITHOUT a
          // client-side reload listener (we don't call registerSW). The
          // page keeps running until the user clicks "Reboot" in the
          // update toast (utils/app-update.ts). Matches ryos.
          cleanupOutdatedCaches: true,
          skipWaiting: true,
          clientsClaim: true,
        },
      }),
    ],
    resolve: {
      conditions: ['typescript'],
      alias: {
        '@/os/types': path.join(os63Src, 'core/types.ts'),
        '@/os/components/desktop/items/types': path.join(os63Src, 'core/desktop-item-types.ts'),
        '@/os/components/window': path.join(os63Src, 'components/window/index.tsx'),
        '@/os/constants/layout': path.join(os63Src, 'core/constants/layout.ts'),
        '@/os/stores': path.join(os63Src, 'stores'),
        '@/os/apps': path.resolve(__dirname, 'src/os/apps'),
        '@/os/widgets': path.resolve(__dirname, 'src/os/widgets'),
        '@': path.resolve(__dirname, './src'),
        ...createWorkspaceAliases(workspacePaths),
        '@atom63/os63/agent': path.join(os63Src, 'agent/index.ts'),
        '@atom63/os63/theme-assets': path.join(os63Src, 'theme-assets.ts'),
        '@atom63/os63/about': path.join(os63Src, 'about.ts'),
        '@atom63/os63/boot-screen': path.join(os63Src, 'boot-screen.ts'),
        '@atom63/os63/desktop': path.join(os63Src, 'desktop.ts'),
        '@atom63/os63/desktop/types': path.join(os63Src, 'desktop-types.ts'),
        '@atom63/os63/lock-screen': path.join(os63Src, 'lock-screen.ts'),
        '@atom63/os63/provider': path.join(os63Src, 'provider-entry.ts'),
        '@atom63/os63/widgets': path.join(os63Src, 'widgets/index.ts'),
        '@atom63/os63/windowing/components': path.join(
          os63Src,
          'windowing/components/window/index.tsx'
        ),
        '@atom63/os63/windowing/constants': path.join(os63Src, 'windowing/core/constants/index.ts'),
        '@atom63/os63/windowing/types': path.join(os63Src, 'windowing/core/types.ts'),
        '@atom63/os63/windowing': path.join(os63Src, 'windowing/index.ts'),
        '@os63/widgets/sticky-note': path.join(widgetsSrc, 'sticky-note/index.ts'),
        '@os63/widgets/weather': path.join(widgetsSrc, 'weather/index.ts'),
        '@os63/widgets/local-time': path.join(widgetsSrc, 'local-time/index.ts'),
        '@os63/widgets/host': path.join(widgetsSrc, 'foundation/host/index.ts'),
        '@os63/widgets/location': path.join(widgetsSrc, 'location/index.ts'),
        '@os63/widgets': path.join(widgetsSrc, 'index.ts'),
        '@atom63/os63': path.join(os63Src, 'index.ts'),
      },
    },
    optimizeDeps: {
      exclude: [
        ...workspaceOptimizeDepsExclude,
        '@atom63/os63',
        '@atom63/os63/agent',
        '@atom63/os63/theme-assets',
        '@atom63/os63/about',
        '@atom63/os63/boot-screen',
        '@atom63/os63/desktop',
        '@atom63/os63/desktop/types',
        '@atom63/os63/windowing',
        '@atom63/os63/windowing/components',
        '@atom63/os63/windowing/constants',
        '@atom63/os63/windowing/types',
        '@atom63/os63/lock-screen',
        '@atom63/os63/provider',
        '@atom63/os63/widgets',
        '@os63/widgets/host',
      ],
    },
    server: {
      port: 6300,
      fs: {
        allow: createWorkspaceFsAllow(workspacePaths),
      },
      proxy: {
        '/api/chat': {
          target: 'https://api.openai.com',
          changeOrigin: true,
          rewrite: openaiProxyRewrite,
          configure: (proxy: any) => {
            proxy.on('proxyReq', (proxyReq: any) => {
              const apiKey = env.OPENAI_API_KEY
              if (apiKey) {
                proxyReq.setHeader('Authorization', `Bearer ${apiKey}`)
              }
            })
          },
        },
      },
    },
    build: {
      target: 'es2022',
      rolldownOptions: {
        output: {
          // Only the packages the first screen needs get a chunk by name. An app's own chunk
          // group would take its dependencies along, and the first screen would load them all.
          codeSplitting: {
            groups: [{ name: 'vendor-initial', test: /\/node_modules\//, tags: ['$initial'] }],
          },
        },
      },
    },
  }
})
