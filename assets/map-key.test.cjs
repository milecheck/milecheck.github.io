// The map key must only list symbols the maps really draw (Leah, 2026-12-31).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const js = fs.readFileSync(path.join(__dirname, 'map-kit.js'), 'utf8'), css = fs.readFileSync(path.join(__dirname, 'map-kit.css'), 'utf8');
const key = js.slice(js.indexOf('---- Map key')), rows = key.slice(key.indexOf('var ROWS'), key.indexOf('var at ='));
const kinds = [...rows.matchAll(/\['([a-z]+|#[0-9A-Fa-f]+)', '/g)].map(m => m[1]);
test('every symbol in the key is a map icon with a style', () => {
  const named = kinds.filter(k => k[0] !== '#');
  assert.strictEqual(kinds.length, 13); assert.strictEqual(named.length, 11);
  const icons = js.slice(js.indexOf('var ICONS = {'), js.indexOf('/* map-icons:end */'));
  for (const k of named) { assert.match(icons, new RegExp('\\n    ' + k + ': \\{')); assert.ok(css.includes('.mi-' + k), k); }
});
test('the key has no switches and sits under the layers button', () => {
  assert.ok(!/type="checkbox"|<input/.test(key)); assert.ok(key.includes("closest('.leaflet-control')"));
});
