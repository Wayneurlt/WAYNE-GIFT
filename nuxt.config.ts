// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: true },

  modules: ['@nuxtjs/tailwindcss'],

  css: ['~/assets/css/main.css'],

  // Private (server-only) settings for the /admin dashboard. Set them with
  // NUXT_ADMIN_EMAIL, NUXT_ADMIN_PASSWORD (or NUXT_ADMIN_PASSWORD_HASH), NUXT_ADMIN_SECRET and, for live
  // hosting, NUXT_GITHUB_TOKEN. See .env.example. Never hard-code the values.
  runtimeConfig: {
    adminEmail: '',
    adminPassword: '',
    adminPasswordHash: '',
    adminSecret: '',
    githubToken: '',
    githubRepo: 'Wayneurlt/WAYNE-GIFT',
    githubBranch: 'main'
  },

  app: {
    head: {
      title: 'Wayne Gift | Full-Stack Software Developer',
      meta: [
        {
          name: 'description',
          content:
            'Wayne Gift is a full-stack software developer building fast, reliable websites, web apps, and mobile apps. View my work and get in touch.'
        },
        { name: 'theme-color', content: '#0a192f' }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&display=swap'
        }
      ]
    }
  }
})
