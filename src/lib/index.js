import { readdirSync } from 'node:fs';

// Node treats an explicit directory argument as a script entry point.
// Discover TypeScript tests for `node --test src/lib/`, including future tests.
for (const name of readdirSync(new URL('.', import.meta.url)).sort()) {
  if (name.endsWith('.test.ts')) {
    await import(new URL(name, import.meta.url).href);
  }
}
