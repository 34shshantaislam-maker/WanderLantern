// Download a full JSON backup from the running API and save it timestamped.
// Usage: ADMIN_TOKEN=... node scripts/backup.mjs [--url https://api.example.com] [--out ./backups]
// The admin token is read from the environment only — never hard-code it.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : fallback; };
const base = (opt('--url', process.env.BACKUP_API_URL || 'http://localhost:4000')).replace(/\/$/, '');
const outDir = opt('--out', process.env.BACKUP_DIR || './backups');
const token = process.env.ADMIN_TOKEN;
if (!token) { console.error('ADMIN_TOKEN env is required (same value as the server ADMIN_TOKEN).'); process.exit(1); }

const r = await fetch(`${base}/api/admin/backup`, { headers: { 'x-admin-token': token } });
if (!r.ok) { console.error(`Backup failed: HTTP ${r.status} ${await r.text().catch(() => '')}`); process.exit(1); }
const snapshot = await r.json();
mkdirSync(outDir, { recursive: true });
const name = `wanderlantern-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
writeFileSync(join(outDir, name), JSON.stringify(snapshot, null, 2));
console.log(`Saved ${join(outDir, name)}`);
console.log('Counts:', JSON.stringify(snapshot.counts));
