/* Sponsor bar: one sponsor at the top of every page on milecheckapp.com (Leah, 2026-12-19).
   Reads data/sponsor-bar.json. With no sponsor, or outside the sponsor's dates, it shows nothing
   and changes nothing on the page. Switching a sponsor on or off is an edit to that one file:
   no page rebuild. The tag that loads this file is put on every page by scripts/add-sponsor-bar.mjs.
   On the sponsor sales pages, which already carry a house bar ("A local business can sponsor this
   slot"), an active sponsor replaces the house text. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.MCSponsorBar = factory(); root.MCSponsorBar.init(root.document, root); }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var DATA_URL = '/data/sponsor-bar.json';
  var DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

  // Only plain https links to another site. Anything else (javascript:, data:, a login in the
  // link, http) means no bar, so a typo can never put a bad link on 2,000 pages.
  function safeUrl(raw) {
    if (typeof raw !== 'string') return '';
    var s = raw.trim();
    if (!/^https:\/\//i.test(s) || /[\s"'<>]/.test(s)) return '';
    try {
      var u = new URL(s);
      if (u.protocol !== 'https:' || u.username || u.password || !u.hostname || u.hostname.indexOf('.') < 0) return '';
      return u.href;
    } catch (e) { return ''; }
  }

  // Today's date in Pacific time as YYYY-MM-DD, so a sponsor's month starts and ends on the
  // business's own calendar day on the West Coast.
  function todayPacific(now) {
    var d = now || new Date();
    try {
      return d.toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
    } catch (e) {
      return d.toISOString().slice(0, 10);
    }
  }

  function clean(s, max) {
    if (typeof s !== 'string') return '';
    s = s.replace(/\s+/g, ' ').trim();
    return s.length > max ? s.slice(0, max).trim() : s;
  }

  // The sponsor to show today, or null. Name, link, start and end are all required, so a
  // half-filled file shows nothing and a sponsor never runs past its end date by accident.
  function activeSponsor(data, today) {
    if (!data || typeof data !== 'object') return null;
    var name = clean(data.name, 60), url = safeUrl(data.url);
    if (!name || !url) return null;
    if (!DATE_RE.test(data.start || '') || !DATE_RE.test(data.end || '')) return null;
    if (data.start > data.end) return null;
    if (today < data.start || today > data.end) return null;
    return { name: name, url: url, line: clean(data.line, 90), cta: clean(data.cta, 24) || 'Visit' };
  }

  var CSS = '.mc-sponsor-bar{background:#0f172a;color:#fff;padding:9px 16px;font-size:14px;line-height:1.4;text-align:center;font-family:Inter,-apple-system,"Segoe UI",sans-serif;}' +
    '.mc-sponsor-bar a{color:#93c5fd;font-weight:600;display:inline-block;padding:6px 2px;}' +
    '.mc-sponsor-bar b{font-weight:700;}';

  // Fills the bar with text nodes only (no innerHTML), so nothing in the file can add markup.
  function fill(doc, bar, sp) {
    while (bar.firstChild) bar.removeChild(bar.firstChild);
    bar.appendChild(doc.createTextNode('Sponsored by '));
    var b = doc.createElement('b');
    b.textContent = sp.name;
    bar.appendChild(b);
    bar.appendChild(doc.createTextNode('. ' + (sp.line ? sp.line + ' ' : '')));
    var a = doc.createElement('a');
    a.href = sp.url;
    a.target = '_blank';
    a.rel = 'sponsored noopener';
    a.textContent = sp.cta;
    a.setAttribute('data-sponsor-link', '');
    bar.appendChild(a);
    bar.setAttribute('data-sponsor', sp.name);
  }

  function show(doc, win, sp) {
    var bar = doc.querySelector('.mc-sponsor-bar');
    if (!bar) {
      if (!doc.getElementById('mc-sponsor-bar-css')) {
        var st = doc.createElement('style');
        st.id = 'mc-sponsor-bar-css';
        st.textContent = CSS;
        (doc.head || doc.documentElement).appendChild(st);
      }
      bar = doc.createElement('div');
      bar.className = 'mc-sponsor-bar';
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', 'Sponsor');
      // Above the shared site header when the page has one, otherwise first thing in the page.
      var header = doc.querySelector('[data-site-nav]') || doc.querySelector('body > header');
      if (header && header.parentNode) header.parentNode.insertBefore(bar, header);
      else doc.body.insertBefore(bar, doc.body.firstChild);
    }
    fill(doc, bar, sp);
    bar.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[data-sponsor-link]') : null;
      if (a && typeof win.gtag === 'function') {
        win.gtag('event', 'sponsor_click', { sponsor: sp.name, page_path: win.location.pathname });
      }
    });
  }

  function init(doc, win) {
    if (!doc || !win || !win.fetch || !doc.body) {
      if (doc && win && win.fetch && !doc.body) doc.addEventListener('DOMContentLoaded', function () { init(doc, win); });
      return;
    }
    if (doc.documentElement.getAttribute('data-sponsor-bar') === 'done') return;
    doc.documentElement.setAttribute('data-sponsor-bar', 'done');
    win.fetch(DATA_URL, { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        var sp = activeSponsor(data, todayPacific());
        if (sp) show(doc, win, sp);
      })
      .catch(function () { /* no file, no bar */ });
  }

  return { init: init, activeSponsor: activeSponsor, safeUrl: safeUrl, todayPacific: todayPacific, fill: fill };
});
