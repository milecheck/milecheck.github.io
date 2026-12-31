/* Text size control. One button cycles Normal > Larger > Largest. The choice is kept in
   localStorage ('mc-ts') and applied by the head snippet before paint on the next page.
   data-ts-place on <html> picks where the control goes: header (default), footer, support. */
(function () {
  'use strict';
  var NAMES = ['Normal', 'Larger', 'Largest'];
  var doc = document, html = doc.documentElement;
  function get() { var v = +(html.getAttribute('data-ts') || 0); return v > 0 && v < 3 ? v : 0; }
  function set(v) {
    if (v) html.setAttribute('data-ts', String(v)); else html.removeAttribute('data-ts');
    try { if (v) localStorage.setItem('mc-ts', String(v)); else localStorage.removeItem('mc-ts'); } catch (e) {}
    sync();
    try { if (window.MCMapInvalidate) window.MCMapInvalidate(); window.dispatchEvent(new Event('resize')); } catch (e) {}
  }
  var buttons = [];
  function sync() {
    var v = get();
    buttons.forEach(function (b) {
      if (b.hasAttribute('data-step')) {
        var s = +b.getAttribute('data-step');
        b.setAttribute('aria-pressed', s === v ? 'true' : 'false');
      } else {
        b.setAttribute('aria-pressed', v ? 'true' : 'false');
        b.setAttribute('aria-label', 'Text size: ' + NAMES[v] + '. Tap for ' + NAMES[(v + 1) % 3]);
      }
    });
  }
  function cycler() {
    var b = doc.createElement('button');
    b.type = 'button'; b.className = 'mc-ts'; b.innerHTML = '<small>A</small>A';
    b.addEventListener('click', function () { set((get() + 1) % 3); });
    buttons.push(b); return b;
  }
  function pair() {
    var g = doc.createElement('div'); g.className = 'mc-ts-group'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Text size');
    g.innerHTML = '<span>Text size</span>';
    [['A', 'Normal text', 0], ['A+', 'Larger text', 1], ['A++', 'Largest text', 2]].forEach(function (d) {
      var b = doc.createElement('button'); b.type = 'button'; b.className = 'mc-ts'; b.textContent = d[0];
      b.setAttribute('aria-label', d[1]); b.setAttribute('data-step', d[2]);
      b.addEventListener('click', function () { set(d[2]); });
      buttons.push(b); g.appendChild(b);
    });
    return g;
  }
  window.MCTextSizeRow = pair;
  function mount() {
    var place = html.getAttribute('data-ts-place') || 'header';
    if (place === 'footer') {
      var f = doc.querySelector('.site-footer .footer-col-brand, .site-footer .container, .site-footer');
      if (f) f.appendChild(pair());
    } else if (place === 'support') {
      window.MCTextSizeRow = function () { return pair(); };
    } else {
      var inner = doc.querySelector('.mc-site-header .mc-header-inner, .site-header .header-inner');
      if (inner) {
        var w = doc.createElement('span'); w.className = 'mc-ts-wrap'; w.appendChild(cycler());
        var t = inner.querySelector('.mc-nav-toggle, .nav-toggle');
        inner.insertBefore(w, t || null);
        // Older header (passes, corridors, some articles): the same search icon site-nav.js adds to the main header.
        if (t && t.classList.contains('nav-toggle') && !inner.querySelector('.mc-find-old')) {
          var f2 = doc.createElement('a');
          f2.className = 'mc-find-old'; f2.href = '/search/'; f2.setAttribute('aria-label', 'Search cameras, roads and passes');
          f2.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4.5 4.5"/></svg>';
          inner.insertBefore(f2, t);
        }
      }
    }
    sync();
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', mount); else mount();
})();
