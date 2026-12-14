// Syntax-check every app source file with the Babel parser (JSX aware).
// Falls back to plain node --check for non-JSX files when deps are absent.
import { readdirSync, statSync, readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
let parse = null;
try { parse = (await import('@babel/parser')).parse; } catch { /* deps not installed yet */ }
const files = [];
const walk = (p) => {
  if (!existsSync(p)) return;
  const s = statSync(p);
  if (s.isDirectory()) readdirSync(p).forEach((f) => walk(join(p, f)));
  else if (/\.(js|mjs)$/.test(p)) files.push(p);
};
['index.js', 'App.js', 'src', 'scripts', 'babel.config.js', 'metro.config.js'].forEach(walk);
for (const f of files) {
  if (parse) parse(readFileSync(f, 'utf8'), { sourceType: 'module', plugins: ['jsx'] });
  else if (!readFileSync(f, 'utf8').includes('<View')) execFileSync(process.execPath, ['--check', f], { stdio: 'inherit' });
}
console.log(`syntax ok: ${files.length} files${parse ? ' (babel)' : ' (partial, run npm install for full check)'}`);
