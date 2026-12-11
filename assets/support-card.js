/* MileCheck reader-support card. Self-contained, no libraries. */
(function () {
  var LINKS = { 1: 'https://buy.stripe.com/9B69AVfEMdmc5XU0aiaAw07', 3: 'https://buy.stripe.com/aFabJ39gobe40DAe18aAw08', 5: 'https://buy.stripe.com/dRm28tbow1Ducmi6yGaAw09', 10: 'https://buy.stripe.com/9B6aEZeAI2Hy9a63muaAw0a', other: 'https://buy.stripe.com/aFaeVf9goeqg9a6aOWaAw06' };
  var ENABLED = true;
  if (!ENABLED) return;
  var ASK = 'https://api.milecheckapp.com/assistant';
  // Support goal (Leah 12/10: $1,500 by 12/31/26). Count of drivers first, dollars once enough have chipped in.
  // showCountAt and dollarsAt are OPEN QUESTIONS for Leah (see PR). Until the progress Worker is live, only the goal shows.
  var GOAL = {
    amount: 1500,
    end: '2026-12-31T23:59:59-08:00',
    endLabel: 'Dec 31',
    showCountAt: 5,   // Leah 12/11: 5 is fine
    dollarsAt: Infinity, // Leah 12/11: no dollar bar yet
    url: 'https://api.milecheckapp.com/support/progress'
  };
  var D = document, W = window, DAY = 864e5, WAIT = 15, NOW = Date.now();
  var GOAL_ON = NOW < Date.parse(GOAL.end);
  var IMG = GOAL_ON ? '/assets/roy-santa.webp' : '/assets/roy-support.webp';
  var storageOk = true;
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { storageOk = false; } return null; }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { storageOk = false; } return null; }
  try { localStorage.setItem('mc_t', '1'); localStorage.removeItem('mc_t'); sessionStorage.setItem('mc_t', '1'); sessionStorage.removeItem('mc_t'); } catch (e) { storageOk = false; }
  function age(k) { var v = +ls(k); return v ? Date.now() - v : Infinity; }
  function track(n, p) { try { if (W.gtag) W.gtag('event', n, p || {}); } catch (e) {} }
  function safePath(p) { return typeof p === 'string' && p.charAt(0) === '/' && p.charAt(1) !== '/' ? p : ''; }
  var reduce = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Return from checkout
  var url, thanks = false;
  try { url = new URL(location.href); thanks = url.searchParams.get('thanks') === '1'; } catch (e) {}
  var showThanks = location.hash === '#mc-thanks';
  if (thanks) {
    ls('mc_support_paid', String(Date.now()));
    track('support_thanks');
    var ret = safePath(ss('mc_support_return')) || safePath(ls('mc_support_return'));
    url.searchParams.delete('thanks');
    var clean = url.pathname + (url.search || '');
    ss('mc_support_return', null);
    try { localStorage.removeItem('mc_support_return'); } catch (e) {}
    if (ret && ret.split(/[?#]/)[0] !== url.pathname) { location.replace(ret + '#mc-thanks'); return; }
    try { history.replaceState(null, '', clean + '#mc-thanks'); } catch (e) {}
    showThanks = true;
  }

  function ready(f) { if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', f); else f(); }
  function el(h) { var d = D.createElement('div'); d.innerHTML = h; return d.firstChild; }
  function money(n) { return '$' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function daysLeft() { var d = Math.ceil((Date.parse(GOAL.end) - Date.now()) / DAY); return d <= 1 ? 'Last day' : d + ' days left'; }
  function drivers(n) { return n === 1 ? '1 driver has chipped in' : n + ' drivers have chipped in'; }
  // Progress from the Worker, cached for the visit. Calls back with null when it isn't there yet.
  function progress(cb) {
    var c = ss('mc_goal_progress');
    if (c) { try { var j = JSON.parse(c); if (Date.now() - j.t < 10 * 60e3) return cb(j.p); } catch (e) {} }
    if (!W.fetch) return cb(null);
    fetch(GOAL.url, { credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (p) {
      p = p && typeof p.supporters === 'number' ? { n: p.supporters, c: +p.amount_cents || 0 } : null;
      if (p) ss('mc_goal_progress', JSON.stringify({ t: Date.now(), p: p }));
      cb(p);
    }).catch(function () { cb(null); });
  }
  function stage(p) { return !p || p.n < GOAL.showCountAt ? 'early' : p.n < GOAL.dollarsAt ? 'count' : 'dollars'; }
  // Inline goal lines on pass, closure, drawbridge and map pages: <p data-mc-goal hidden></p>
  function fillInline() {
    var slots = D.querySelectorAll('[data-mc-goal]');
    if (!slots.length || !GOAL_ON) return;
    progress(function (p) {
      var st = stage(p), t = 'Goal: ' + money(GOAL.amount) + ' by ' + GOAL.endLabel + ' \u00b7 ' + daysLeft();
      if (st === 'count') t = 'Goal: ' + money(GOAL.amount) + ' by ' + GOAL.endLabel + ' \u00b7 ' + drivers(p.n) + ' so far';
      if (st === 'dollars') t = money(p.c / 100) + ' of ' + money(GOAL.amount) + ' by ' + GOAL.endLabel + ' \u00b7 ' + drivers(p.n);
      for (var i = 0; i < slots.length; i++) { slots[i].textContent = t; slots[i].hidden = false; }
    });
  }

  var CSS = '.mcs-card{position:fixed;z-index:99990;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));background:#fff;color:#15171c;border:2px solid #0f7a4f;outline:4px solid rgba(15,122,79,.15);border-radius:14px;box-shadow:0 10px 32px rgba(0,0,0,.3);padding:12px 12px 10px 10px;display:flex;gap:10px;font:14px/1.35 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-sizing:border-box}' +
    '.mcs-card *{box-sizing:border-box}.mcs-card img{width:56px;height:84px;object-fit:contain;flex:none;align-self:flex-start}.mcs-b{flex:1;min-width:0}' +
    '.mcs-h{font-weight:700;font-size:15px;margin:0 22px 2px 0}.mcs-s{font-size:13px;color:#4a505c;margin:0 0 8px}' +
    '.mcs-a{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.mcs-a a{display:flex;align-items:center;justify-content:center;min-height:44px;border:1.5px solid #0f7a4f;border-radius:8px;background:#fff;color:#0f7a4f;font:700 15px system-ui,sans-serif;text-decoration:none}.mcs-a a.hot{background:#0f7a4f;color:#fff}' +
    '.mcs-f{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:10px;font-size:13px}.mcs-f button{background:none;border:0;color:#5d6370;text-decoration:underline;font:inherit;padding:10px 4px;min-height:44px;cursor:pointer}.mcs-f a{color:#0f7a4f;font-weight:600;text-decoration:none;padding:10px 0}' +
    '.mcs-x{position:absolute;top:0;right:0;width:44px;height:44px;border:0;background:none;font-size:22px;color:#5d6370;cursor:pointer}' +
    '.mcs-app{display:block;margin-top:10px;font-size:13px;font-weight:600;color:#0f7a4f;text-decoration:underline}.mcs-app a{display:inline-block;margin:6px 8px 0 0;padding:11px 14px;min-height:44px;background:#15171c;color:#fff;border-radius:8px;text-decoration:none;font-weight:600}' +
    '.mcs-row{display:flex;align-items:center;gap:6px;width:100%;min-height:48px;margin:8px 0 0;padding:10px 12px;border:1px solid #dfe6e2;border-radius:10px;background:#fff;font:inherit;color:#15171c;text-align:left;cursor:pointer;text-decoration:none}.mcs-row:hover{border-color:#0f7a4f}.mcs-ic{width:22px;font-size:16px;color:#0f7a4f}' +
    '.mcs-beta{font-size:11px;font-weight:700;color:#0f7a4f;border:1px solid #0f7a4f;border-radius:4px;padding:0 4px;margin-left:4px}' +
    '.mcs-ask p.mcs-d{margin:0 0 6px;font-size:13px;color:#5d6370}.mcs-back{min-height:44px;border:0;background:none;color:#0f7a4f;font:inherit;cursor:pointer;padding:0}' +
    '.mcs-ask form{display:flex;flex-direction:column;gap:8px}.mcs-ask textarea{width:100%;min-height:84px;resize:vertical;font:inherit;font-size:16px;padding:10px 12px;border:1px solid #c9ced6;border-radius:10px}' +
    '.mcs-go{min-height:44px;border:0;border-radius:10px;background:#0f7a4f;color:#fff;font:700 15px system-ui,sans-serif;cursor:pointer}.mcs-go:disabled{opacity:.6}' +
    '.mcs-ans{margin-top:10px;padding:10px 12px;background:#f1f7f4;border-radius:10px;font-size:14px}.mcs-ans a{display:inline-flex;align-items:center;min-height:44px;color:#0f7a4f;font-weight:600}.mcs-qc{color:#5d6370;font-size:13px;margin:6px 0 0}' +
    '.mcs-fab{position:fixed;z-index:99980;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));width:60px;height:60px;border-radius:50%;background:#fff;border:2px solid #0f7a4f;box-shadow:0 4px 12px rgba(0,0,0,.25);padding:0;overflow:hidden;cursor:pointer}.mcs-fab img{width:100%;height:100%;object-fit:cover;object-position:top}.mcs-fab.map{bottom:calc(96px + env(safe-area-inset-bottom,0px))}' +
    '.mcs-fab.mcs-away{transform:translateY(calc(100% + 24px));opacity:0;pointer-events:none}@media(prefers-reduced-motion:no-preference){.mcs-fab{transition:transform .2s ease-out,opacity .2s ease-out}}' +
    '.mcs-lab{position:fixed;z-index:99981;right:80px;background:#0f7a4f;color:#fff;font:700 12px system-ui,sans-serif;padding:5px 9px;border-radius:6px;white-space:nowrap;pointer-events:none}' +
    '.mcs-g{margin:0 0 8px;padding:8px 10px;background:#f1f7f4;border:1px solid #cfe5d9;border-radius:10px;font-size:13px}.mcs-gt{display:flex;justify-content:space-between;gap:8px}.mcs-gt b{color:#15171c}.mcs-gt span{color:#5d6370;white-space:nowrap}.mcs-gb{height:8px;margin:7px 0 2px;background:#dfe6e2;border-radius:4px;overflow:hidden}.mcs-gb i{display:block;height:100%;background:#0f7a4f;border-radius:4px}.mcs-gc{margin:4px 0 0;color:#0f7a4f;font-weight:600}' +
    '.mcs-th{position:fixed;z-index:99995;top:10px;left:10px;right:10px;max-width:480px;margin:0 auto;background:#e8f5ee;border:1px solid #0f7a4f;border-radius:10px;padding:8px 40px 8px 10px;display:flex;gap:10px;align-items:center;font:600 15px system-ui,sans-serif;color:#15171c;transition:opacity .6s}.mcs-th img{width:32px;height:48px;object-fit:contain}.mcs-th button{position:absolute;top:0;right:0;width:44px;height:44px;border:0;background:none;font-size:20px;cursor:pointer}' +
    '@media(min-width:600px){.mcs-card{left:auto;right:84px;width:400px;bottom:20px}.mcs-lab{right:80px}}' +
    '@media(min-width:600px) and (prefers-reduced-motion:no-preference){.mcs-card{animation:mcsup .35s ease-out}@keyframes mcsup{from{transform:translateY(20px);opacity:0}to{transform:none;opacity:1}}}';
  function style() { if (D.getElementById('mcs-css')) return; var s = D.createElement('style'); s.id = 'mcs-css'; s.textContent = CSS; D.head.appendChild(s); }

  function banner() {
    style();
    var b = el('<div class="mcs-th" role="status"><img src="' + IMG + '" alt=""><span>Thank you! Safe travels.</span><button type="button" aria-label="Close">×</button></div>');
    D.body.appendChild(b);
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    function gone() { if (b.parentNode) b.parentNode.removeChild(b); }
    b.querySelector('button').addEventListener('click', gone);
    setTimeout(function () { b.style.opacity = '0'; setTimeout(gone, reduce ? 0 : 700); }, 5000);
  }

  var DRIVE = /^\/(passes|closures|road-closures-today|road-conditions|corridors|cameras)\//.test(location.pathname);
  var SUB = DRIVE ? 'MileCheck stays free with no ads. If this page helped your drive, chip in to keep the live data coming.' : 'MileCheck stays free with no ads. If it helped, chip in to keep the live data coming.';
  var FINDER = false;
  function init() {
    style();
    var variant = ls('mc_support_variant');
    if (variant !== 'A' && variant !== 'B') { variant = Math.random() < 0.5 ? 'A' : 'B'; ls('mc_support_variant', variant); }
    var card = null, fab = null, lab = null, labShown = false, fromCorner = false;
    var dismissed = age('mc_support_dismissed') < 30 * DAY;
    var abandoned = !!ss('mc_support_return');
    var autoOk = storageOk && !dismissed && !ss('mc_support_shown') && !abandoned;

    function blocked() { return !!(D.fullscreenElement || D.querySelector('.lightbox.open, [data-fullscreen="true"]')); }
    function mapPage() { return !!D.querySelector('.leaflet-container, #map'); }
    // Drive pages (passes, closures, road conditions) have a map partway down. The card waits while any of it is on
    // screen, so it never covers the map or its Map layers panel (Leah's Snoqualmie screenshots, 12/10).
    function mapInView() {
      if (!DRIVE) return false;
      var m = D.querySelectorAll('.leaflet-container, #map'), h = W.innerHeight || D.documentElement.clientHeight;
      for (var i = 0; i < m.length; i++) { var r = m[i].getBoundingClientRect(); if (r.height > 0 && r.bottom > 0 && r.top < h) return true; }
      return false;
    }
    function ua() { var u = navigator.userAgent || ''; return /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(u) ? 'android' : 'desk'; }

    function addFab() {
      if (fab || card) return;
      fab = el('<button type="button" class="mcs-fab' + (mapPage() ? ' map' : '') + '" aria-label="Support MileCheck"><img src="' + IMG + '" alt="" width="60" height="90"></button>');
      function showLab() {
        if (labShown) return; labShown = true;
        lab = el('<span class="mcs-lab">Support MileCheck</span>');
        lab.style.bottom = (parseInt(getComputedStyle(fab).bottom, 10) + 18) + 'px';
        D.body.appendChild(lab);
        setTimeout(function () { if (lab && lab.parentNode) lab.parentNode.removeChild(lab); }, 3000);
      }
      fab.addEventListener('mouseenter', showLab);
      fab.addEventListener('focus', showLab);
      fab.addEventListener('focus', function () { fab.classList.remove('mcs-away'); });
      fab.addEventListener('click', function () { track('support_corner_open', { variant: variant }); openCard(true); });
      D.body.appendChild(fab);
      watchScroll();
    }
    // Roy steps aside while the reader scrolls down, so he never sits on top of the text they're reading,
    // and comes back when they scroll up or reach the end of the page (Leah 12-08, Live maps on a phone).
    var lastY = 0, scrollOn = false;
    function watchScroll() {
      lastY = W.pageYOffset || 0;
      if (scrollOn) return; scrollOn = true;
      W.addEventListener('scroll', function () {
        if (!fab) return;
        var y = W.pageYOffset || 0;
        if (Math.abs(y - lastY) < 8) return;
        var end = y + W.innerHeight >= D.documentElement.scrollHeight - 120;
        var away = y > lastY && y > 160 && !end && D.activeElement !== fab;
        fab.classList.toggle('mcs-away', away);
        lastY = y;
      }, { passive: true });
    }
    function removeFab() { if (fab && fab.parentNode) fab.parentNode.removeChild(fab); fab = null; if (lab && lab.parentNode) lab.parentNode.removeChild(lab); lab = null; }

    function openCard(corner) {
      if (card) return;
      fromCorner = !!corner; removeFab();
      var head = (FINDER ? 'You found your mile marker.' : 'Help cover our data and server costs');
      var amts = [[1, '$1'], [3, '$3'], [5, '$5'], [10, '$10']].map(function (a) {
        return '<a href="' + LINKS[a[0]] + '" data-amt="' + a[0] + '"' + (a[0] === 3 ? ' class="hot"' : '') + '>' + a[1] + '</a>';
      }).join('');
      var p = ua(), appUrl = p === 'android' ? 'https://play.google.com/store/apps/details?id=app.milecheck.mobile' : p === 'ios' ? 'https://apps.apple.com/app/id6759212851' : '/get/';
      var appLabel = p === 'android' ? 'Get MileCheck on Google Play' : p === 'ios' ? 'Get MileCheck on the App Store' : 'Get the MileCheck app';
      var rows = '<button type="button" class="mcs-row mcs-askbtn"><span class="mcs-ic">?</span>Ask Roy a road question <span class="mcs-beta">BETA</span></button>' +
        '<a class="mcs-row mcs-getapp" href="' + appUrl + '" target="_blank" rel="noopener"><span class="mcs-ic">&#8595;</span>' + appLabel + '</a>';
      var ask = '<div class="mcs-ask" hidden><p class="mcs-d">Ask Roy is in beta. Answers come from live DOT feeds and can be wrong or out of date. Check the linked page and posted signs before you drive.</p>' +
        '<button type="button" class="mcs-back">&larr; Back</button><form><textarea rows="3" maxlength="300" placeholder="Is there ice on Snoqualmie Pass?" aria-label="Your question"></textarea><button class="mcs-go" type="submit">Ask</button></form>' +
        '<div class="mcs-ans" hidden></div><p class="mcs-qc">5 questions a day. Ask a follow-up any time.</p></div>';
      card = el('<div class="mcs-card" role="dialog" aria-label="Support MileCheck"><button type="button" class="mcs-x" aria-label="Close">×</button><img src="' + IMG + '" alt="" width="56" height="84"><div class="mcs-b"><div class="mcs-menu"><p class="mcs-h">' + head + '</p><p class="mcs-s">' + (FINDER ? 'MileCheck is the only site that finds your mile marker from your live location, anywhere in the US. Chip in to keep it free for everyone, or get the app for $19.99 a year.' : SUB) + '</p>' + (GOAL_ON ? '<div class="mcs-g"><div class="mcs-gt"><b>Goal: ' + money(GOAL.amount) + ' by ' + GOAL.endLabel + '</b><span>' + daysLeft() + '</span></div><div class="mcs-gp"></div></div>' : '') + '<div class="mcs-a">' + amts + '</div>' + rows + '<div class="mcs-f"><button type="button" class="mcs-no">Not now</button><a href="/sponsor/">Business? Sponsor MileCheck →</a></div></div>' + ask + '</div></div>');
      D.body.appendChild(card);
      var gp = card.querySelector('.mcs-gp');
      if (gp) progress(function (p) {
        var st = stage(p);
        if (st === 'count') gp.innerHTML = '<p class="mcs-gc">' + drivers(p.n) + ' so far</p>';
        if (st === 'dollars') gp.innerHTML = '<div class="mcs-gb"><i style="width:' + Math.min(100, Math.round(p.c / GOAL.amount)) + '%"></i></div><p class="mcs-gc">' + money(p.c / 100) + ' of ' + money(GOAL.amount) + ' \u00b7 ' + drivers(p.n) + '</p>';
      });
      track('support_view', { variant: variant, goal: GOAL_ON ? 1 : 0 });
      wireAsk(card);
      card.querySelector('.mcs-x').addEventListener('click', close);
      card.querySelector('.mcs-no').addEventListener('click', close);
      var links = card.querySelectorAll('.mcs-a a');
      for (var i = 0; i < links.length; i++) links[i].addEventListener('click', function () {
        var ret = location.pathname + location.search;
        ss('mc_support_return', ret); ls('mc_support_return', ret);
        track('support_click', { amount: this.getAttribute('data-amt'), variant: variant });
      });
    }
    function wireAsk(c) {
      var menu = c.querySelector('.mcs-menu'), pane = c.querySelector('.mcs-ask'), form = pane.querySelector('form'), ta = pane.querySelector('textarea'), go = pane.querySelector('.mcs-go'), out = pane.querySelector('.mcs-ans'), qc = pane.querySelector('.mcs-qc');
      function show(a) { menu.hidden = a; pane.hidden = !a; if (a) ta.focus(); }
      c.querySelector('.mcs-askbtn').addEventListener('click', function () { track('ask_roy_open', { variant: variant }); show(true); });
      pane.querySelector('.mcs-back').addEventListener('click', function () { show(false); });
      c.querySelector('.mcs-getapp').addEventListener('click', function () { track('support_app_click', { platform: ua() }); });
      ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (form.requestSubmit) form.requestSubmit(); else go.click(); } });
      function count(j) {
        if (j && typeof j.remainingToday === 'number') {
          var n = Math.max(1, Math.min(5, 5 - j.remainingToday));
          qc.textContent = j.remainingToday <= 0 ? 'That was question 5 of 5 today. Roy is back tomorrow.' : 'Question ' + n + ' of 5 today. Ask a follow-up any time.';
        }
      }
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var q = ta.value.trim();
        if (!q || go.disabled) return;
        go.disabled = true; out.hidden = false; out.textContent = 'Checking the DOT feeds...';
        track('ask_roy_question', { variant: variant });
        fetch(ASK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'web', question: q }) })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            out.textContent = j.summary || j.error || 'Roy could not answer right now.';
            if (j.page && j.page.url) { var a = D.createElement('a'); a.href = j.page.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'See ' + j.page.title + ' \u2192'; out.appendChild(D.createElement('br')); out.appendChild(a); }
            if (j.code === 'daily_limit') qc.textContent = 'That was question 5 of 5 today. Roy is back tomorrow.'; else count(j);
          })
          .catch(function () { out.textContent = 'Roy could not answer right now.'; })
          .then(function () { go.disabled = false; });
      });
    }
    function close() {
      if (!card) return;
      card.parentNode.removeChild(card); card = null;
      track('support_dismiss', { variant: variant, corner: fromCorner });
      if (!(age('mc_support_dismissed') < 30 * DAY)) ls('mc_support_dismissed', String(Date.now()));
      addFab();
    }
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && card) close(); });

    if (!storageOk || dismissed || abandoned) { addFab(); return; }
    if (!autoOk) return;
    D.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('[data-mc-support]') : null;
      if (!a) return;
      e.preventDefault();
      track('support_inline_click', { where: a.getAttribute('data-mc-support') });
      if (card) return; openCard(false);
    });
    W.addEventListener('mc:found', function () {
      if (card || W.__mcFound) return; W.__mcFound = 1;
      setTimeout(function () {
        if (card || blocked()) return;
        FINDER = true; track('support_finder_open'); ss('mc_support_shown', '1'); openCard(true);
      }, 3000);
    });
    var seen = 0;
    var iv = setInterval(function () {
      if (D.hidden) return;
      if (++seen < WAIT) return;
      if (blocked() || mapInView()) return;
      clearInterval(iv);
      ss('mc_support_shown', '1');
      openCard(false);
    }, 1000);
  }
  if (showThanks) ready(banner);
  ready(fillInline);
  if (age('mc_support_paid') < 90 * DAY) return;
  ready(init);
})();
