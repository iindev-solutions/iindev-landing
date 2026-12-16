import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://iindev.xyz',
  output: 'static',
  trailingSlash: 'ignore',
  devToolbar: {
    enabled: false,
  },
  build: {
    inlineStylesheets: 'auto',
  },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/legal/') && !page.includes('/brief/') && !page.includes('/works/lendos/'),
    }),
  ],
  vite: {
    build: {
      cssCodeSplit: true,
    },
    server: {
      watch: {
        ignored: ['**/shots/**', '**/dist/**', '**/.astro/**'],
      },
    },
  },
});
