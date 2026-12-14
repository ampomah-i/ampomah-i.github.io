import { defineConfig } from 'astro/config';
import { copyFile } from 'node:fs/promises';

// Test-only routes and assets never enter the production build.
export default defineConfig({
  site: 'http://127.0.0.1:4322',
  outDir: './tests/fixtures/dist',
  cacheDir: './tests/fixtures/.astro',
  trailingSlash: 'always',
  integrations: [{
    name: 'test-fixtures',
    hooks: {
      'astro:config:setup': ({ injectRoute }) => {
        injectRoute({ pattern: '/__fixtures/media/', entrypoint: './tests/fixtures/media.astro' });
        injectRoute({ pattern: '/__fixtures/graph-80/', entrypoint: './tests/fixtures/graph-80.astro' });
      },
      'astro:build:done': async ({ dir }) => {
        for (const name of ['tiny.mp4', 'poster.svg']) {
          await copyFile(new URL(name, import.meta.url), new URL(name, dir));
        }
      },
    },
  }],
});
