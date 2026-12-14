import { readFileSync, writeFileSync } from 'node:fs';
const src = new URL('../../shared/data.js', import.meta.url);
const out = new URL('../src/seed.js', import.meta.url);
writeFileSync(out, '// Offline seed catalog copied from ../shared/data.js by scripts/sync-seed.mjs.\n// Used when the API is unreachable so tours still browse offline.\n' + readFileSync(src, 'utf8'));
console.log('seed synced');
