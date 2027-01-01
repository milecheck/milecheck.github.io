#!/usr/bin/env node
// save-server.mjs: receives the map pictures that scripts/report-maps/render.html draws and writes them under
// blog/highway-report-maps/<month>/. Local only (127.0.0.1). Run next to `python3 -m http.server 8765` from the repo root.
//   node scripts/report-maps/save-server.mjs 8766
import { createServer } from 'node:http';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const OK = /^blog\/highway-report-maps\/[a-z]+-\d{4}\/(states\/)?[A-Za-z0-9-]+\.webp$/;
createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Methods', 'PUT,OPTIONS'); res.setHeader('Access-Control-Allow-Headers', '*');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname.slice(1));
  if (req.method !== 'PUT' || !OK.test(rel)) { res.writeHead(400); return res.end('bad path'); }
  const chunks = []; req.on('data', (c) => chunks.push(c)); req.on('end', () => {
    const f = resolve(ROOT, rel); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, Buffer.concat(chunks)); res.writeHead(200); res.end('ok ' + rel);
  });
}).listen(+process.argv[2] || 8766, '127.0.0.1');
