// Add the shared stylesheet to pages without a shared site or map-sheet stylesheet.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKIP = /^(?:\.|node_modules$|scripts$|workers$|internal$)/;
const SHARED_STYLE = /<link\b[^>]*\bhref=["'](?:\/(?:assets\/(?:site-nav|map-sheet)|style)|(?:\.\.\/)+(?:(?:assets\/(?:site-nav|map-sheet))|style))\.css(?:[?"'#])/i;
export const TAP_TARGETS_LINK = '<link rel="stylesheet" href="/assets/tap-targets.css?v=20261214">';

export function addTapTargets(html) {
  if (!/<meta\b[^>]*\bname=["']viewport["']/i.test(html)) return html;
  const withoutStandaloneLink = html.replace(`  ${TAP_TARGETS_LINK}\n`, '');
  if (SHARED_STYLE.test(withoutStandaloneLink)) return withoutStandaloneLink;
  return withoutStandaloneLink.replace(/<\/head>/i, (end) => `  ${TAP_TARGETS_LINK}\n${end}`);
}

export function updatePages(root = ROOT, write = false) {
  let changed = 0;
  function visit(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (SKIP.test(entry.name)) continue;
      const file = join(dir, entry.name);
      if (entry.isDirectory()) visit(file);
      if (!entry.isFile() || !file.endsWith('.html')) continue;
      const html = readFileSync(file, 'utf8');
      const next = addTapTargets(html);
      if (next === html) continue;
      changed++;
      if (write) writeFileSync(file, next);
    }
  }
  visit(root);
  return changed;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const check = process.argv.includes('--check');
  const changed = updatePages(ROOT, !check);
  console.log(`Tap-target stylesheet: ${changed} pages ${check ? 'would change' : 'updated'}`);
  if (check && changed) process.exitCode = 1;
}
