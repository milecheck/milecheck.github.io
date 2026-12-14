import assert from 'node:assert/strict';
import test from 'node:test';
import { addTapTargets, TAP_TARGETS_LINK } from '../add-tap-targets.mjs';

const page = (head = '') =>
  `<html><head><meta name="viewport" content="width=device-width">${head}</head><body><p>Keep this copy.</p></body></html>`;

test('standalone generated pages receive the stylesheet once', () => {
  const original = page();
  const updated = addTapTargets(original);
  assert.equal(updated, original.replace('</head>', `  ${TAP_TARGETS_LINK}\n</head>`));
  assert.equal(addTapTargets(updated), updated);
});

test('shared site styles already load the tap-target stylesheet', () => {
  for (const href of ['/style.css', '/style.css?v=1', '/assets/site-nav.css?v=1', '/assets/map-sheet.css', '../../style.css']) {
    const original = page(`<link rel="stylesheet" href="${href}">`);
    assert.equal(addTapTargets(original), original);
    assert.equal(addTapTargets(original.replace('</head>', `  ${TAP_TARGETS_LINK}\n</head>`)), original);
  }
});

test('verification files are preserved', () => {
  const verification = 'google-site-verification: google123.html';
  assert.equal(addTapTargets(verification), verification);
});
