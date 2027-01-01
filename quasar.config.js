// Configuration for your app
// https://v2.quasar.dev/quasar-cli-vite/quasar-config-file
import { defineConfig } from "#q-app";

export default defineConfig(() => {
  return {
    boot: ["gbh", "fonts", "i18n", "econ"],
    css: ["app.scss"],
    extras: ["material-icons-round"], // само заоблените икони (виж iconMapFn в App.vue)

    build: {
      target: {},
      vueRouterMode: "hash",
      publicPath: "/chessfighter/",
      // gchessboard е Web Component -> казваме на Vue да не го третира като Vue компонент
      viteVuePluginOptions: {
        template: {
          compilerOptions: {
            isCustomElement: (tag) => tag.startsWith("g-") || tag.startsWith("gbh-"), // + <gbh-hub-link> от gamebookhub.com/embed/hub-link.js
          },
        },
      },
      extendViteConf(viteConf) {
        viteConf.worker = { ...(viteConf.worker || {}), format: "es" };
      },
    },

    devServer: {
      open: true,
    },

    framework: {
      config: {
        dark: true,
        brand: {},
        notify: { position: "top", timeout: 2200 },
      },
      lang: "bg",
      iconSet: "material-icons-round",
      plugins: ["Notify", "Dialog", "LocalStorage"],
    },

    // PWA: офлайн игра и инсталиране като приложение (npm run build -> dist/pwa)
    pwa: {
      workboxMode: "GenerateSW",
      injectPwaMetaTags: true,
      extendPWAGenerateSWOptions(cfg) {
        cfg.skipWaiting = true;
        cfg.clientsClaim = true;
        cfg.cleanupOutdatedCaches = true;
        // Stockfish (~7 MB) – кешира се при първото ползване. Правилото е ПЪРВО в списъка:
        // Workbox взима първото съвпадение, а общото "gbh-files" (StaleWhileRevalidate) иначе
        // би го хващало и би сваляло двигателя наново във фонов режим при всяко ползване.
        const engineRule = {
          urlPattern: ({ url }) => url.pathname.includes("/engine/"),
          handler: "CacheFirst",
          options: { cacheName: "cf-engine", expiration: { maxEntries: 12 }, cacheableResponse: { statuses: [200] } },
        };
        // Game Book Hub: страниците винаги минават през мрежата, за да стигнат до пазача (middleware.js) –
        // той приема ?gbh_token от хъба и подновява бисквитката за вход; без мрежа – последната запазена страница.
        // Без предварително кеширане: инсталирането на нов service worker не бива да зависи от бисквитката
        // (иначе при изтекла бисквитка старият остава и файловете получават 401 „Unauthorized“).
        // Файловете се пазят, докато се ползват – после работят и без мрежа. Кешовете са с името на книгата:
        // всички книги са на gamebookhub.com и кешовете са общи за домейна.
        cfg.navigateFallback = null;
        cfg.globPatterns = [];
        cfg.runtimeCaching = [
          engineRule,
          {
            urlPattern: ({ request }) => request.mode === "navigate",
            handler: "NetworkFirst",
            options: { cacheName: "chess-fighter-pages", networkTimeoutSeconds: 6, cacheableResponse: { statuses: [200] } }
          },
          {
            // файловете с хеш в името не се променят
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.includes("/assets/"),
            handler: "CacheFirst",
            options: { cacheName: "chess-fighter-assets", cacheableResponse: { statuses: [200] }, expiration: { maxEntries: 400 } }
          },
          {
            urlPattern: ({ url, sameOrigin, request }) =>
              sameOrigin && request.method === "GET" && !/\/(sw\.js|workbox-[^/]*\.js)$/.test(url.pathname),
            handler: "StaleWhileRevalidate",
            options: { cacheName: "chess-fighter-files", cacheableResponse: { statuses: [200] }, expiration: { maxEntries: 300 } }
          },
        ];
      },
      extendPWAManifestJson(json) {
        Object.assign(json, {
          name: "CHESS FIGHTER",
          short_name: "Chess Fighter",
          description: "Шах, в който всеки ход е удар.",
          start_url: ".",
          background_color: "#0f1026",
          theme_color: "#0f1026",
          orientation: "any",
        });
      },
    },

    animations: [
      "fadeIn",
      "fadeOut",
      "zoomIn",
      "zoomOut",
      "slideInUp",
      "bounceIn",
    ],
  };
});
