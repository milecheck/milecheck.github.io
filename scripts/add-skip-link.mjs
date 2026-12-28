#!/usr/bin/env node
// Skip link (compliance audit 2026-12-01, WCAG 2.4.1): a "Skip to content" link right after <body> on every
// public page that loads style.css (the link is hidden until it gets keyboard focus; styles in style.css).
// Target: the page's <main>, else its first <article>, else the first block after the site header, else its first <h1>. The target gets an id (if it has
// none) and tabindex="-1" so focus really moves there in Safari.
//   node scripts/add-skip-link.mjs          # write
//   node scripts/add-skip-link.mjs --check  # count only
// Idempotent (class skip-link). Skips private, preview and verification paths (add-site-nav.mjs exclusion).
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exclusion } from './add-site-nav.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const CHECK = process.argv.includes('--check');
const SKIP_REASONS = new Set(['private or support path', 'preview or verification']);
const LABEL = { es: 'Saltar al contenido', fr: 'Aller au contenu', pt: 'Pular para o conteúdo' };

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || name === 'node_modules') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out); else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

export function patch(html) {
  if (/class="skip-link"/.test(html)) return html;
  if (!/<link[^>]+href="[^"]*style\.css[^"]*"/.test(html)) return html;
  const body = /<body\b[^>]*>/i.exec(html);
  if (!body) return html;
  const after = body.index + body[0].length;
  const rest = html.slice(after);
  let m = /<main\b[^>]*>/i.exec(rest) || /<article\b[^>]*>/i.exec(rest);
  if (!m) {
    // No <main> or <article>: the first block after the site header, else the first <h1>.
    const h = rest.search(/<\/header>/i);
    if (h >= 0) {
      // Never the Mediavine blocklist div (ad markup is off limits; check-mediavine.mjs guards it).
      const after = rest.slice(h).replace(/<!-- mvb:start -->[\s\S]*?<!-- mvb:end -->/g, (s) => ' '.repeat(s.length));
      // Never a block that starts hidden (the Snoqualmie closure banner): focus cannot move there.
      const b = /<(?:div|section|h1)\b(?![^>]*ad-management-config-settings)(?![^>]*display:\s*none)(?![^>]*\shidden[\s>=])[^>]*>/i.exec(after);
      if (b) m = { index: h + b.index, 0: rest.slice(h + b.index, h + b.index + b[0].length) };
    }
    m = m || /<h1\b[^>]*>/i.exec(rest);
  }
  if (!m) return html;
  let tag = m[0];
  let id = (/\sid="([^"]+)"/.exec(tag) || [])[1];
  if (!id) { id = 'main-content'; tag = tag.replace(/^(<\w+)/, `$1 id="${id}"`); }
  if (!/\stabindex=/.test(tag)) tag = tag.replace(/>$/, ' tabindex="-1">');
  const lang = (/<html[^>]*\blang="([a-z]{2})/i.exec(html) || [, 'en'])[1].toLowerCase();
  const link = `\n<a class="skip-link" href="#${id}">${LABEL[lang] || 'Skip to content'}</a>`;
  const newRest = rest.slice(0, m.index) + tag + rest.slice(m.index + m[0].length);
  return html.slice(0, after) + link + newRest;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  let changed = 0, seen = 0;
  for (const p of walk(ROOT)) {
    const rel = relative(ROOT, p).split(sep).join('/');
    if (SKIP_REASONS.has(exclusion(rel, ''))) continue;
    const html = readFileSync(p, 'utf8');
    if (/http-equiv="refresh"/i.test(html)) continue;
    seen++;
    const out = patch(html);
    if (out !== html) { changed++; if (!CHECK) writeFileSync(p, out); }
  }
  console.log(`add-skip-link: ${seen} pages, ${changed} ${CHECK ? 'need' : 'got'} a skip link`);
}
