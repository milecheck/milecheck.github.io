// node assets/sponsor-bar.test.cjs — checks the sponsor bar's rules (dates, links, empty file).
const assert = require('node:assert/strict');
const S = require('./sponsor-bar.js');
const base = { name: 'Acme Towing', url: 'https://acme.example.com/?utm_source=milecheck', start: '2026-12-20', end: '2027-01-18' };

// Empty file shows nothing.
assert.equal(S.activeSponsor(require('../data/sponsor-bar.json'), '2026-12-25'), null);
assert.equal(S.activeSponsor(null, '2026-12-25'), null);
// Dates are inclusive.
assert.equal(S.activeSponsor(base, '2026-12-19'), null);
assert.equal(S.activeSponsor(base, '2026-12-20').name, 'Acme Towing');
assert.equal(S.activeSponsor(base, '2027-01-18').cta, 'Visit');
assert.equal(S.activeSponsor(base, '2027-01-19'), null);
// Missing or backwards dates show nothing.
assert.equal(S.activeSponsor({ ...base, end: '' }, '2026-12-25'), null);
assert.equal(S.activeSponsor({ ...base, start: '2027-02-01' }, '2027-01-01'), null);
assert.equal(S.activeSponsor({ ...base, start: '12/20/2026' }, '2026-12-25'), null);
// Links: https only, no logins, no markup.
for (const bad of ['javascript:alert(1)', 'http://acme.example.com', 'https://user:pw@acme.example.com', 'https://acme.example.com/"><script>', 'data:text/html,x', '//acme.example.com', 'https://localhost', '']) {
  assert.equal(S.safeUrl(bad), '', 'should refuse ' + bad);
  assert.equal(S.activeSponsor({ ...base, url: bad }, '2026-12-25'), null);
}
assert.equal(S.safeUrl(' https://acme.example.com '), 'https://acme.example.com/');
// Long text is cut, not dropped.
assert.equal(S.activeSponsor({ ...base, name: 'x'.repeat(80) }, '2026-12-25').name.length, 60);
assert.equal(S.activeSponsor({ ...base, line: 'Open 24/7 along I-5.', cta: 'Call now' }, '2026-12-25').cta, 'Call now');
// Pacific date: 2026-12-20 07:30 UTC is still Dec 19 in Seattle.
assert.equal(S.todayPacific(new Date('2026-12-20T07:30:00Z')), '2026-12-19');
assert.equal(S.todayPacific(new Date('2026-12-20T08:30:00Z')), '2026-12-20');
console.log('ok');
