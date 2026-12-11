// Configuration for your app
// https://v2.quasar.dev/quasar-cli-vite/quasar-config-file
import { defineConfig } from '#q-app'

export default defineConfig(() => {
  return {
    boot: ['fonts', 'i18n', 'econ'],
    css: ['app.scss'],
    extras: ['material-icons', 'material-icons-round'],

    build: {
      target: {},
      vueRouterMode: 'hash',
      // в хъба: gamebookhub.com/chessfighter/ (vercel.json пренасочва /chessfighter/… и на собствения адрес)
      publicPath: '/chessfighter/',
      // gchessboard е Web Component -> казваме на Vue да не го третира като Vue компонент
      viteVuePluginOptions: {
        template: {
          compilerOptions: {
            isCustomElement: (tag) => tag.startsWith('g-'),
          },
        },
      },
      extendViteConf(viteConf) {
        viteConf.worker = { ...(viteConf.worker || {}), format: 'es' }
      },
    },

    devServer: {
      open: true,
    },

    framework: {
      config: {
        dark: true,
        brand: {},
        notify: { position: 'top', timeout: 2200 },
      },
      lang: 'bg',
      iconSet: 'material-icons-round',
      plugins: ['Notify', 'Dialog', 'LocalStorage'],
    },

    // PWA: офлайн игра и инсталиране като приложение (npm run build -> dist/pwa)
    pwa: {
      workboxMode: 'GenerateSW',
      injectPwaMetaTags: true,
      extendGenerateSWOptions(cfg) {
        cfg.skipWaiting = true
        cfg.clientsClaim = true
        cfg.cleanupOutdatedCaches = true
        cfg.navigateFallback = 'index.html'
        // Stockfish (~7 MB) не е в първоначалния кеш – кешира се при първото ползване
        cfg.globIgnores = [...(cfg.globIgnores || []), 'engine/**']
        cfg.runtimeCaching = [
          {
            urlPattern: ({ url }) => url.pathname.includes('/engine/'),
            handler: 'CacheFirst',
            options: { cacheName: 'cf-engine', expiration: { maxEntries: 12 } },
          },
        ]
      },
      extendManifestJson(json) {
        Object.assign(json, {
          name: 'CHESS FIGHTER',
          short_name: 'Chess Fighter',
          description: 'Шах, в който всеки ход е удар.',
          start_url: '.',
          background_color: '#0f1026',
          theme_color: '#0f1026',
          orientation: 'any',
        })
      },
    },

    animations: ['fadeIn', 'fadeOut', 'zoomIn', 'zoomOut', 'slideInUp', 'bounceIn'],
  }
})
