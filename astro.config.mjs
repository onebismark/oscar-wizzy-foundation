// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import preact from '@astrojs/preact';
import sitemap from '@astrojs/sitemap';

const site = process.env.SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'https://oscar-wizzy-foundation.vercel.app');

const supabaseHost = (() => {
  try { return new URL(process.env.PUBLIC_SUPABASE_URL || '').hostname; } catch { return 'fgyqpyduviolarbyjnsf.supabase.co'; }
})();

export default defineConfig({
  site,
  output: 'server',
  adapter: vercel({
    // Pages are rendered on the server and cached at the edge for 60s,
    // so admin edits appear within a minute with no redeploy.
    isr: { expiration: 60, exclude: [/^\/api\/.+/, '/donate/thanks'] },
    imageService: true,
    imagesConfig: { sizes: [480, 768, 1080, 1600], domains: [supabaseHost], formats: ['image/avif', 'image/webp'] },
    webAnalytics: { enabled: true },
  }),
  integrations: [preact(), sitemap({ filter: (p) => !p.includes('/admin') && !p.includes('/donate/thanks') })],
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
