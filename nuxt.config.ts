// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  modules: ['@sentry/nuxt/module', 'nuxt-maplibre', '@nuxtjs/tailwindcss', '@nuxt/test-utils/module'],

  runtimeConfig: {
    tequilaApiKey: '', // set via NUXT_TEQUILA_API_KEY env var
    tequilaMultiApiKey: '', // set via NUXT_TEQUILA_MULTI_API_KEY env var
    public: {
      n8nApi: '', // set via NUXT_PUBLIC_N8N_API env var
      sentryEnvironment: process.env.CONTEXT === 'production'
        ? 'production'
        : process.env.CONTEXT === 'deploy-preview'
          ? `preview-${process.env.REVIEW_ID ?? process.env.BRANCH}`
          : process.env.CONTEXT || 'development',
    },
  },
  $development: {
    runtimeConfig: {
      public: {
        n8nApi: 'https://omnichronous.app.n8n.cloud/webhook',
      },
    },
  },

  nitro: {
    preset: 'netlify',
  },
  sourcemap: {
    client: 'hidden',
    server: true,
  },
  vite: {
    optimizeDeps: {
      include: [
        'nuxt-maplibre > @indoorequal/vue-maplibre-gl',
        'nuxt-maplibre > @indoorequal/vue-maplibre-gl > maplibre-gl',
        'date-fns',
        '@sentry/nuxt',
      ],
    },
  },

  tailwindcss: {
    // Keep Tailwind config inline; the generated ESM config is loaded through Tailwind's CJS loader.
    quiet: true,
    config: {
      plugins: [() => { }],
    },
  },
  sentry: {
    org: "frame-shift-development",
    project: "frame-shifter",
    authToken: process.env.SENTRY_AUTH_TOKEN,
  },

})