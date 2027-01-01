// The GA4 tag goes right after <title>. Above it, Google can record the view before the page has a
// title and the view shows as "(not set)" (Leah, 12/22/2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { placeGa4Tag, ga4TagProblem, checkGa4 } from '../ga4-check.mjs';

const TAG = '<!-- ga4 --><script>gtag("config")</script><!-- /ga4 -->';
const page = (head) => `<!DOCTYPE html>\n<html lang="en">\n<head>\n${head}\n</head>\n<body><svg><title>icon</title></svg></body></html>`;

test('moves a tag that sits above the title to right after it, and changes nothing else', () => {
  const before = page(`<link rel="stylesheet" href="/a.css">\n${TAG}\n  <meta charset="UTF-8">\n  <title>Pass</title>\n  <meta name="x">`);
  const after = placeGa4Tag(before, TAG);
  assert.equal(after, page(`<link rel="stylesheet" href="/a.css">\n  <meta charset="UTF-8">\n  <title>Pass</title>\n${TAG}\n  <meta name="x">`));
  assert.equal(placeGa4Tag(after, TAG), after, 'second run is a no-op');
});

test('leaves exactly one tag when a page has two', () => {
  const after = placeGa4Tag(page(`${TAG}\n<meta name="x">\n${TAG}\n<title>About</title>`), TAG);
  assert.equal(after.split('<!-- ga4 -->').length - 1, 1);
  assert.equal(ga4TagProblem(after), null);
});

test('stays stable when the title shares its line with other markup', () => {
  const once = placeGa4Tag(page('<title>A</title><meta name="x">'), TAG);
  assert.equal(placeGa4Tag(once, TAG), once);
});

test('ignores titles outside <head>, and skips pages with no <head>', () => {
  assert.match(placeGa4Tag(page('<meta name="x">'), TAG), /<head>\n<!-- ga4 -->/);
  assert.equal(placeGa4Tag('<header></header>', TAG), null);
});

test('reports a tag above the title and a doubled tag', () => {
  assert.equal(ga4TagProblem(page(`${TAG}\n<title>A</title>`)), 'early');
  assert.equal(ga4TagProblem(page(`<title>A</title>\n${TAG}\n${TAG}`)), 'double');
  assert.equal(ga4TagProblem(page(`<title>A</title>\n${TAG}`)), null);
});

test('reports a second Google loader without the marker as doubled', () => {
  const loader = '<script async src="https://www.googletagmanager.com/gtag/js?id=G-CDMSB5630W"></script>';
  assert.equal(ga4TagProblem(page(`<title>A</title>\n<!-- ga4 -->${loader}<!-- /ga4 -->\n${loader}`)), 'double');
  assert.equal(ga4TagProblem(page(`<title>A</title>\n<!-- ga4 -->${loader}<!-- /ga4 -->`)), null);
});

test('every public page has one tag, after its title', () => {
  const { misplaced } = checkGa4();
  assert.deepEqual(misplaced.slice(0, 5), []);
});
