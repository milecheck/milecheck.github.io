// Premium price + trial line under the app card on camera and pass pages (site audit 11/29).
// The app is a paid subscription, so the pages that send people to the stores say so, small, after the content.
// Idempotent. Covers cameras/*, passes/*, and maps/mile-markers. Generators carry the same line for fresh output.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
const LINE = 'Mile marker lookup works without a subscription. Premium is $19.99/yr or $4.99/mo, with a 2-week trial.';
const P = `<p class="co-price" style="font-size:13px;line-height:1.5;color:#5b6670;margin:12px auto 0;max-width:560px">${LINE}</p>`;
const STRIP = /\s*<p class="co-price"[^>]*>[\s\S]*?<\/p>/g;
const files = [];
for (const d of ['cameras', 'passes']) for (const s of readdirSync(d)) if (existsSync(`${d}/${s}/index.html`)) files.push(`${d}/${s}/index.html`);
let n = 0;
for (const f of files) {
  const o = readFileSync(f, 'utf8');
  let s = o.replace(STRIP, '');
  // the plain (non co-vis) co-cta: add after its buttons row
  const re = /(<div (?:data-card-moved="1" )?class="co-cta">[\s\S]*?<div class="btns">[\s\S]*?<\/div>)(\s*<\/div>)/g;
  s = s.replace(re, (_, a, b) => `${a}\n    ${P}${b}`);
  if (s !== o) { writeFileSync(f, s); n++; }
}
{
  const f = 'maps/mile-markers/index.html';
  const o = readFileSync(f, 'utf8');
  let s = o.replace(STRIP, '');
  s = s.replace('<!-- app-block:end -->', `${P.replace('margin:12px auto 0', 'margin:-6px 0 16px')}<!-- app-block:end -->`);
  if (s !== o) { writeFileSync(f, s); n++; }
}
console.log(`add-premium-line: ${n} pages changed`);

// Translated camera pages (es, pt): same line in the page's language. Idempotent.
{
  const L = {
    es: 'El marcador de millas funciona sin suscripción. Premium cuesta $19.99/año o $4.99/mes, con prueba de 2 semanas.',
    pt: 'O marcador de milhas funciona sem assinatura. O Premium custa $19.99/ano ou $4.99/mês, com teste de 2 semanas.',
  };
  const re = /(<div class="co-cta">[\s\S]*?<div class="btns">[\s\S]*?<\/div>)(\s*<\/div>)/;
  let m = 0;
  for (const [lang, t] of Object.entries(L)) {
    if (!existsSync(`${lang}/cameras`)) continue;
    for (const s of readdirSync(`${lang}/cameras`)) {
      const f = `${lang}/cameras/${s}/index.html`;
      if (!existsSync(f)) continue;
      const o = readFileSync(f, 'utf8');
      if (!o.includes('class="co-cta"') || o.includes('class="co-price"')) continue;
      const p = `<p class="co-price" style="font-size:13px;line-height:1.5;color:#5b6670;margin:12px auto 0;max-width:560px">${t}</p>`;
      const s2 = o.replace(re, (_, a, b) => `${a}\n    ${p}${b}`);
      if (s2 !== o) { writeFileSync(f, s2); m++; }
    }
  }
  console.log(`add-premium-line (translated): ${m} pages changed`);
}
