import { readdirSync } from 'node:fs';

// Node treats an explicit directory argument as a script entry point.
for (const name of readdirSync(new URL('.', import.meta.url)).sort()) {
  if (name.endsWith('.test.mjs')) await import(new URL(name, import.meta.url).href);
}
