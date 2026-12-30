// Configuration for your app
// https://v2.quasar.dev/quasar-cli-vite/quasar-config-file
import { defineConfig } from "#q-app";

export default defineConfig(() => {
  return {
    boot: ["gbh", "fonts", "i18n", "econ"],
    css: ["app.scss"],
    extras: ["material-icons", "material-icons-round"],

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
        cfg.navigateFallback = "index.html";
        // пропускът от хъба (?gbh_token / ?gbh_api) трябва да стигне до сървъра (пазача), не до кеша –
        // иначе бисквитката за достъп не се подновява и новите версии не могат да се свалят
        cfg.navigateFallbackDenylist = [...(cfg.navigateFallbackDenylist || []), /[?&]gbh_(token|api)=/];
        // Stockfish (~7 MB) не е в първоначалния кеш – кешира се при първото ползване
        cfg.globIgnores = [...(cfg.globIgnores || []), "engine/**"];
        cfg.runtimeCaching = [
          {
            urlPattern: ({ url }) => url.pathname.includes("/engine/"),
            handler: "CacheFirst",
            options: { cacheName: "cf-engine", expiration: { maxEntries: 12 } },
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
