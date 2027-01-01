// Road weather pins on every map: nothing to report means no pin, and roadwork is not weather (Leah, 2026-12-31).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../../assets/map-kit.js'), 'utf8');
const block = src.slice(src.indexOf('// wx:start'), src.indexOf('// wx:end'));
const { surfaceText, known } = new Function("var clean=function(t){return String(t==null?'':t).replace(/\\s+/g,' ').trim()};" + block + ';return {surfaceText:surfaceText,known:known};')();
test('a station with nothing to report gets no pin', () => {
  for (const x of ['Unknown', 'unknown', 'N/A', '', null, 'Bare/Dry', 'Normal', 'Dry']) assert.equal(surfaceText(x, 'Unknown'), '', String(x));
  assert.equal(known('Unknown'), ''); assert.equal(known('Overcast'), 'Overcast');
});
test('roadwork filed as road weather gets no pin', () => {
  for (const x of ['constructionWork', 'exitrestricted', 'rightlane', 'Road Work', 'Road Maintenance', 'Roadwork / Maintenance']) assert.equal(surfaceText(x, ''), '', x);
});
test('real conditions stay, including dry with ice', () => {
  for (const x of ['Packed snow', 'Black ice', 'Wet', 'Icy', 'Bare and wet', 'Bare and dry, wet in places', '35 mph winds', 'Snowy — Surface 29°F']) assert.equal(surfaceText(x, ''), x);
  assert.equal(surfaceText('forecast text included, 3 - dry, 9 - icy spots', ''), 'dry, icy spots');
  assert.equal(surfaceText('9-11 icy spots, snow packed spots, forecast text included', ''), 'icy spots, snow packed spots');
});
test('no road report but snow or fog reported: the pin says that', () => {
  assert.equal(surfaceText('Unknown', 'Ground fog'), 'Ground fog'); assert.equal(surfaceText('Unknown', 'Overcast'), '');
});
