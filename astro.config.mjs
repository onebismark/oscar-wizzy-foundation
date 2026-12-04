// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import sitemap from '@astrojs/sitemap';

// Set SITE_URL in Vercel to your custom domain once you have one.
const site =
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'https://oscar-wizzy-foundation.vercel.app');

export default defineConfig({
  site,
  // Pages are pre-rendered to static HTML; only /api/* and the CMS config run on the server.
  adapter: vercel(),
  integrations: [sitemap({ filter: (page) => !page.includes('/admin') })],
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  build: { inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
});
