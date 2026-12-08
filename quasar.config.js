// Configuration for your app
// https://v2.quasar.dev/quasar-cli-vite/quasar-config-file
import { defineConfig } from '#q-app'

export default defineConfig(() => {
  return {
    boot: ['fonts', 'i18n'],
    css: ['app.scss'],
    extras: ['material-icons', 'material-icons-round'],

    build: {
      target: {},
      vueRouterMode: 'hash',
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

    animations: ['fadeIn', 'fadeOut', 'zoomIn', 'zoomOut', 'slideInUp', 'bounceIn'],
  }
})
