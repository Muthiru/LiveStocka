// https://nuxt.com/docs/api/configuration/nuxt-config
import { config as loadEnv } from 'dotenv'
import { fileURLToPath } from 'node:url'

// Nuxt loads `.env` automatically, but this project keeps local credentials in
// `.env.local`. Load both app and repo-level files before resolving module
// options so Clerk receives its publishable key during initialization.
loadEnv({ path: fileURLToPath(new URL('.env.local', import.meta.url)) })
loadEnv({ path: fileURLToPath(new URL('../../.env.local', import.meta.url)) })

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  ssr: false,
  devtools: { enabled: true },
  app: {
    head: {
      link: [
        { rel: 'icon', type: 'image/png', href: '/favicon.png' },
        { rel: 'shortcut icon', type: 'image/png', href: '/favicon.png' },
        { rel: 'icon', href: '/favicon.ico' }
      ]
    }
  },
  typescript: {
    strict: false,
    typeCheck: false
  },
  modules: [
    '@nuxt/ui',
    '@nuxt/icon',
    '@nuxt/eslint',
    '@pinia/nuxt',
    '@clerk/nuxt'
  ],
  clerk: {
    publishableKey: process.env.NUXT_PUBLIC_CLERK_PUBLISHABLE_KEY || process.env.CLERK_PUBLISHABLE_KEY || '',
    skipServerMiddleware: true
  },
  css: ['~/assets/css/main.css'],
  runtimeConfig: {
    public: {
      appUrl: process.env.NUXT_PUBLIC_APP_URL || process.env.APP_URL || '',
      clerkPublishableKey: process.env.NUXT_PUBLIC_CLERK_PUBLISHABLE_KEY || process.env.CLERK_PUBLISHABLE_KEY || ''
    }
  },
  nitro: {
    preset: process.env.VERCEL ? 'vercel' : undefined,
    vercel: {
      functions: { maxDuration: 60 }
    },
    externals: {
      inline: [
        '@iconify/utils',
        'consola',
        'vue-bundle-renderer',
        '@vue/shared',
        '@vue/runtime-dom',
        '@vue/runtime-core',
        '@vue/reactivity',
        '@vue/compiler-dom',
        'devalue',
        'unhead',
        'vue',
        'entities',
        'estree-walker',
        'source-map-js'
      ]
    }
  },
  vite: {
    vue: {
      script: {
        defineModel: true,
        propsDestructure: true
      }
    }
  },
  ui: {
    colorMode: false
  }
})
