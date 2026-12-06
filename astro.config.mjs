// @ts-check
import { defineConfig } from 'astro/config';

import mdx from '@astrojs/mdx';

// https://astro.build/config
export default defineConfig({
  // GitHub Pages project URL. When the custom domain is live, set `site` to it and remove `base`.
  site: 'https://bookichoi.github.io',
  // Keep the trailing slash: BASE_URL is then '/Booki/' now and '/' later, so `${BASE_URL}file` always works.
  base: '/Booki/',
  integrations: [mdx()]
});
