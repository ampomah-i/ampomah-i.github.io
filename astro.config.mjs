import { defineConfig } from 'astro/config';
import redirects from './src/data/redirects.json' with { type: 'json' };

export default defineConfig({
  site: 'https://ampomah-i.github.io',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  redirects,
});
