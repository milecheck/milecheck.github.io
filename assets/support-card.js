/* MileCheck reader-support card. Self-contained, no libraries. */
(function () {
  var LINKS = { 1: 'https://buy.stripe.com/9B69AVfEMdmc5XU0aiaAw07', 3: 'https://buy.stripe.com/aFabJ39gobe40DAe18aAw08', 5: 'https://buy.stripe.com/dRm28tbow1Ducmi6yGaAw09', 10: 'https://buy.stripe.com/9B6aEZeAI2Hy9a63muaAw0a', other: 'https://buy.stripe.com/aFaeVf9goeqg9a6aOWaAw06' };
  var ENABLED = true;
  if (!ENABLED) return;
  var ASK = 'https://api.milecheckapp.com/assistant';
  var D = document, W = window, DAY = 864e5, WAIT = 15, NOW = Date.now();
  var IMG = '/assets/roy-winter.webp';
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
    '.mcs-dots i{display:inline-block;font-style:normal;animation:mcsDot 1.2s infinite}.mcs-dots i:nth-child(2){animation-delay:.2s}.mcs-dots i:nth-child(3){animation-delay:.4s}@keyframes mcsDot{0%,60%,100%{opacity:.2}30%{opacity:1}}@media (prefers-reduced-motion:reduce){.mcs-dots i{animation:none;opacity:1}}' +
    '.mcs-go{min-height:44px;border:0;border-radius:10px;background:#0f7a4f;color:#fff;font:700 15px system-ui,sans-serif;cursor:pointer}.mcs-go:disabled{opacity:.6}' +
    '.mcs-ans{margin-top:10px;padding:10px 12px;background:#f1f7f4;border-radius:10px;font-size:14px}.mcs-ans a{display:inline-flex;align-items:center;min-height:44px;color:#0f7a4f;font-weight:600}.mcs-qc{color:#5d6370;font-size:13px;margin:6px 0 0}' +
    '.mcs-fab{position:fixed;z-index:99980;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));width:60px;height:60px;border-radius:50%;background:#fff;border:2px solid #0f7a4f;box-shadow:0 4px 12px rgba(0,0,0,.25);padding:0;overflow:hidden;cursor:pointer}.mcs-fab img{width:100%;height:100%;object-fit:cover;object-position:top}.mcs-fab.map{bottom:calc(96px + env(safe-area-inset-bottom,0px))}' +
    '.mcs-fab.mcs-away{transform:translateY(calc(100% + 24px));opacity:0;pointer-events:none}@media(prefers-reduced-motion:no-preference){.mcs-fab{transition:transform .2s ease-out,opacity .2s ease-out}}' +
    '.mcs-lab{position:fixed;z-index:99981;right:80px;background:#0f7a4f;color:#fff;font:700 12px system-ui,sans-serif;padding:5px 9px;border-radius:6px;white-space:nowrap;pointer-events:none}' +
    '.mcs-th{position:fixed;z-index:99995;top:10px;left:10px;right:10px;max-width:480px;margin:0 auto;background:#e8f5ee;border:1px solid #0f7a4f;border-radius:10px;padding:8px 40px 8px 10px;display:flex;gap:10px;align-items:center;font:600 15px system-ui,sans-serif;color:#15171c;transition:opacity .6s}.mcs-th img{width:32px;height:48px;object-fit:contain}.mcs-th button{position:absolute;top:0;right:0;width:44px;height:44px;border:0;background:none;font-size:20px;cursor:pointer}' +
    '@media(min-width:600px){.mcs-card{left:auto;right:84px;width:400px;bottom:20px}.mcs-lab{right:80px}}' +
    '@media(min-width:600px) and (prefers-reduced-motion:no-preference){.mcs-card{animation:mcsup .35s ease-out}@keyframes mcsup{from{transform:translateY(20px);opacity:0}to{transform:none;opacity:1}}}';

  // 12/19 (Leah, Crystal Mountain on a phone): the corners sat on the map legend and the app row.
  // They now step aside while a map sheet or camera card is open (map-kit.js sets mc-sheet-open on <html>)
  // and while a legend or app row is in the bottom 170px of the screen.
  CSS += 'html.mc-sheet-open .mcs-tab,html.mc-sheet-open .mcs-fab,.mcs-tab.mcs-clear,.mcs-fab.mcs-clear{opacity:0;pointer-events:none}html.mc-sheet-open .mcs-tab,.mcs-tab.mcs-clear{transform:translateX(-110%)}html.mc-sheet-open .mcs-fab,.mcs-fab.mcs-clear{transform:translateY(calc(100% + 24px))}';
  // 12/18 layout (Leah): support note opens from a small tab on the LEFT, Ask Roy from Roy on the RIGHT.
  // Nothing opens on its own; only one panel is open at a time.
  CSS += '.mcs-tab{position:fixed;z-index:99980;left:0;bottom:calc(14px + env(safe-area-inset-bottom,0px));min-height:44px;padding:0 14px 0 10px;border:2px solid #0f7a4f;border-left:0;border-radius:0 22px 22px 0;background:#fff;color:#0f7a4f;font:700 14px system-ui,-apple-system,sans-serif;box-shadow:0 3px 10px rgba(0,0,0,.2);cursor:pointer}' +
    '.mcs-tab.map,.mcs-fab.map{bottom:calc(96px + env(safe-area-inset-bottom,0px))}.mcs-tab.mcs-away{transform:translateX(-110%);opacity:0;pointer-events:none}@media(prefers-reduced-motion:no-preference){.mcs-tab{transition:transform .2s ease-out,opacity .2s ease-out}}' +
    '.mcs-fab{overflow:visible}.mcs-fab img{border-radius:50%}.mcs-bub{position:absolute;top:-10px;left:-14px;min-width:26px;height:24px;padding:0 6px;border-radius:12px 12px 2px 12px;background:#0f7a4f;color:#fff;font:700 14px/24px system-ui,sans-serif;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.25)}' +
    '.mcs-card.mcs-r{left:10px;right:10px}.mcs-fb textarea{min-height:64px}.mcs-fb .mcs-row2{display:flex;gap:8px}.mcs-fb .mcs-row2 button{flex:1}.mcs-skip{min-height:44px;border:1px solid #c9ced6;border-radius:10px;background:#fff;color:#4a505c;font:600 15px system-ui,sans-serif;cursor:pointer}' +
    '@media(min-width:600px){.mcs-card{right:auto;left:16px;width:400px}.mcs-card.mcs-r{left:auto;right:84px}}' +
    // 12/27 (Leah picked option B): on phones the support note is a small vertical "Chip in" tab on the LEFT edge
    // and Ask Roy is a 52px round bubble bottom-RIGHT. 12/27: the tab is 17px wide so it sits in the page margin (page text starts at 20px or more) and never hides letters. The tab never opens on its own. The ::after is an invisible 44px-wide hit area.
    '@media(max-width:599px),(max-height:500px) and (max-width:950px){.mcs-tab{left:env(safe-area-inset-left,0px);bottom:calc(14px + env(safe-area-inset-bottom,0px));width:17px;height:90px;min-height:0;padding:0;border:0;border-radius:0 8px 8px 0;background:#14502B;color:#fff;box-shadow:none;font:700 11px/1 system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center}' +
    '.mcs-tab span{writing-mode:vertical-rl;transform:rotate(180deg);white-space:nowrap;letter-spacing:.02em}.mcs-tab::after{content:"";position:absolute;top:0;bottom:0;left:0;width:29px}' +
    '.mcs-tab.mcs-away,html.mc-sheet-open .mcs-tab,.mcs-tab.mcs-clear{transform:translateX(-110%)}' +
    '.mcs-fab{width:52px;height:52px;right:calc(12px + env(safe-area-inset-right,0px))}.mcs-fab::after{content:"";position:absolute;inset:-4px}' +
    '.mcs-card:not(.mcs-r){left:calc(44px + env(safe-area-inset-left,0px));right:auto;width:min(340px,calc(100vw - 56px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px)));max-height:calc(100vh - 24px);overflow:auto}}';
  // 12/27 (Leah, iPhone): the keyboard covered the Ask Roy box. On phones the open panel follows the visual viewport:
  // JS sets --mcs-kb (keyboard height) and --mcs-vh (visible height), the panel lifts above the keyboard and scrolls inside.
  CSS += '@media(max-width:599px),(max-height:500px) and (max-width:950px){.mcs-card{bottom:calc(10px + var(--mcs-kb,0px) + env(safe-area-inset-bottom,0px));max-height:calc(var(--mcs-vh,100dvh) - 20px);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}.mcs-card:not(.mcs-r){max-height:calc(var(--mcs-vh,100dvh) - 20px)}.mcs-card textarea{font-size:16px}.mcs-card.mcs-kb{bottom:calc(10px + var(--mcs-kb,0px))}}';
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

  var DRIVE = /^\/(passes|ski|closures|road-closures-today|road-conditions|corridors|cameras)\//.test(location.pathname);
  var FINDER = false;
  function supportNote() {
    var section = location.pathname.split('/')[1];
    var why;
    if (FINDER || section === 'what-mile-marker-am-i-at' || section === 'what-highway-am-i-on') {
      why = 'If you ever have to call for help, I want you to be able to tell someone exactly where you are.';
    } else if (section === 'passes' || section === 'ski') {
      why = 'My stepdad drove a snowplow in Oregon. I wanted anyone heading over a pass to be able to check the road before leaving home.';
    } else if (section === 'closures' || section === 'road-closures-today') {
      why = 'I’d much rather you find out a road is closed while you’re still in your driveway than halfway there.';
    } else if (section === 'cameras') {
      why = 'I put these cameras in one place so you can see the stretch of road you’ll be driving, even across state lines.';
    }
    if (!why) return 'I run MileCheck on my own. When a storm rolls in, I want everyone to be able to check the roads for free. If you can chip in, it helps me keep the maps and cameras online. Thank you!';
    return 'I run MileCheck on my own. ' + why + ' If you can chip in, it helps me keep this site free for everyone. Thank you!';
  }
  function init() {
    style();
    var variant = ls('mc_support_variant');
    if (variant !== 'A' && variant !== 'B') { variant = Math.random() < 0.5 ? 'A' : 'B'; ls('mc_support_variant', variant); }
    var card = null, tab = null, fab = null, kind = '';
    function mapPage() { return !!D.querySelector('.leaflet-container, #map'); }

    // Left tab: the founder note. Right: Roy with a chat bubble, for Ask Roy.
    function addCorners() {
      if (card) return;
      var m = mapPage() ? ' map' : '';
      if (!tab) {
        tab = el('<button type="button" class="mcs-tab' + m + '" aria-label="Chip in to support MileCheck"><span>Chip in</span></button>');
        tab.addEventListener('click', function () { track('support_tab_open', { variant: variant }); openSupport(true); });
        D.body.appendChild(tab);
      }
      if (!fab) {
        fab = el('<button type="button" class="mcs-fab' + m + '" aria-label="Ask Roy a road question"><img src="/assets/roy-cta.webp" alt="" width="60" height="90"><span class="mcs-bub" aria-hidden="true">?</span></button>');
        fab.addEventListener('click', function () { track('ask_roy_open', { variant: variant, from: 'corner' }); openAsk(); });
        D.body.appendChild(fab);
      }
      watchScroll();
      watchClear();
    }
    var clearOn = false, clearSet = [];
    function watchClear() {
      if (clearOn || !W.IntersectionObserver) return; clearOn = true;
      // 12/29: from 600px wide the tab is a 74px pill that sat on the map's left edge, so it also steps aside while a map is in the bottom strip.
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { var i = clearSet.indexOf(e.target); if (e.isIntersecting && i < 0) clearSet.push(e.target); if (!e.isIntersecting && i >= 0) clearSet.splice(i, 1); });
        [tab, fab].forEach(function (x) { if (x) x.classList.toggle('mcs-clear', clearSet.length > 0); });
      }, { rootMargin: '-' + Math.max(0, W.innerHeight - 170) + 'px 0px 0px 0px' });
      Array.prototype.forEach.call(D.querySelectorAll('.sk-legend,.co-legend,.rc-legend,.co-app,.leaflet-control-attribution' + (W.innerWidth >= 600 ? ',.leaflet-container' : '')), function (n) {
        // A map narrower than the page leaves room beside it, so the corners stay.
        var r = n.getBoundingClientRect();
        if (W.innerWidth >= 600 && n.classList.contains('leaflet-container') && r.left >= 80 && W.innerWidth - r.right >= 80) return;
        io.observe(n);
      });
    }
    function hideCorners() { [tab, fab].forEach(function (x) { if (x && x.parentNode) x.parentNode.removeChild(x); }); tab = fab = null; }
    // Both step aside while the reader scrolls down, so they never sit on the text being read.
    var lastY = 0, scrollOn = false;
    function watchScroll() {
      lastY = W.pageYOffset || 0;
      if (scrollOn) return; scrollOn = true;
      W.addEventListener('scroll', function () {
        var y = W.pageYOffset || 0;
        if (Math.abs(y - lastY) < 8) return;
        var end = y + W.innerHeight >= D.documentElement.scrollHeight - 120;
        var away = y > lastY && y > 160 && !end;
        if (fab && D.activeElement !== fab) fab.classList.toggle('mcs-away', away);
        if (tab && D.activeElement !== tab) tab.classList.toggle('mcs-away', away);
        lastY = y;
      }, { passive: true });
    }

    function shell(cls, label, body) {
      closeQuiet();
      hideCorners();
      card = el('<div class="mcs-card' + cls + '" role="dialog" aria-label="' + label + '"><button type="button" class="mcs-x" aria-label="Close">×</button><img src="' + IMG + '" alt="" width="56" height="84"><div class="mcs-b">' + body + '</div></div>');
      D.body.appendChild(card);
      vvWatch(); vvFit();
      card.querySelector('.mcs-x').addEventListener('click', close);
      return card;
    }
    function openSupport(corner) {
      if (card && kind === 'support') return;
      var amts = [[1, '$1'], [3, '$3'], [5, '$5'], [10, '$10']].map(function (a) {
        return '<a href="' + LINKS[a[0]] + '" data-amt="' + a[0] + '"' + (a[0] === 3 ? ' class="hot"' : '') + '>' + a[1] + '</a>';
      }).join('');
      var c = shell('', 'Support MileCheck', '<p class="mcs-h">A note from MileCheck’s founder</p><p class="mcs-s">' + supportNote() + '</p><div class="mcs-a">' + amts + '</div><div class="mcs-f"><button type="button" class="mcs-no">Not now</button><a href="/sponsor/">Business? Sponsor MileCheck →</a></div>');
      kind = 'support';
      track('support_view', { variant: variant, goal: 0, corner: !!corner });
      c.querySelector('.mcs-no').addEventListener('click', close);
      var links = c.querySelectorAll('.mcs-a a');
      for (var i = 0; i < links.length; i++) links[i].addEventListener('click', function () {
        var ret = location.pathname + location.search;
        ss('mc_support_return', ret); ls('mc_support_return', ret);
        track('support_click', { amount: this.getAttribute('data-amt'), variant: variant });
      });
    }
    var FB = 'That’s your questions for today. We have one for you: tell us what you think of the website, the good and the bad. We want to make it better.';
    function openAsk() {
      if (card && kind === 'ask') return;
      var c = shell(' mcs-r', 'Ask Roy a road question', '<div class="mcs-ask"><p class="mcs-h">Ask Roy a road question <span class="mcs-beta">BETA</span></p><p class="mcs-d">Answers come from live DOT feeds and can be wrong or out of date. Check the linked page and posted signs before you drive.</p>' +
        '<form><textarea rows="3" maxlength="300" placeholder="Is there ice on Snoqualmie Pass?" aria-label="Your question"></textarea><button class="mcs-go" type="submit">Ask</button></form>' +
        '<div class="mcs-ans" hidden></div><p class="mcs-qc">5 questions a day.</p></div>');
      kind = 'ask';
      var pane = c.querySelector('.mcs-ask'), form = pane.querySelector('form'), ta = pane.querySelector('textarea'), go = pane.querySelector('.mcs-go'), out = pane.querySelector('.mcs-ans'), qc = pane.querySelector('.mcs-qc');
      try { ta.focus({ preventScroll: true }); } catch (e) {}
      ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (form.requestSubmit) form.requestSubmit(); else go.click(); } });
      function limit() {
        qc.textContent = 'That was question 5 of 5 today. Roy is back tomorrow.';
        form.hidden = true;
        if (pane.querySelector('.mcs-fb')) return;
        var fb = el('<form class="mcs-fb"><p class="mcs-s" style="margin:10px 0 6px">' + FB + '</p><textarea rows="3" maxlength="1000" aria-label="Your feedback on the website"></textarea><div class="mcs-row2"><button class="mcs-go" type="submit">Send</button><button class="mcs-skip" type="button">Skip</button></div></form>');
        pane.appendChild(fb);
        var t = fb.querySelector('textarea');
        fb.querySelector('.mcs-skip').addEventListener('click', close);
        fb.addEventListener('submit', function (e) {
          e.preventDefault();
          var v = t.value.trim();
          if (!v) { t.focus(); return; }
          // No feedback endpoint on the Worker, so it opens the reader's mail app with only what they typed.
          track('roy_feedback_sent');
          location.href = 'mailto:feedback@milecheckapp.com?subject=' + encodeURIComponent('Website feedback') + '&body=' + encodeURIComponent(v);
          fb.innerHTML = '<p class="mcs-s" style="margin:10px 0 0">Thank you. Your mail app should open with your note.</p>';
        });
      }
      if (ls('mc_roy_limit') === new Date().toDateString()) limit();
      function count(j) {
        if (j && typeof j.remainingToday === 'number') {
          var n = Math.max(1, Math.min(5, 5 - j.remainingToday));
          if (j.remainingToday <= 0) { ls('mc_roy_limit', new Date().toDateString()); limit(); }
          else qc.textContent = 'Question ' + n + ' of 5 today. Ask a follow-up any time.';
        }
      }
      var lastQ = '';
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var q = ta.value.trim();
        if (!q || go.disabled) return;
        // The question before this one goes along, so "what about Stevens?" makes sense. Kept on this page only.
        var before = lastQ; lastQ = q;
        go.disabled = true; out.hidden = false; out.innerHTML = 'Checking the DOT feeds<span class="mcs-dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span>';
        track('ask_roy_question', { variant: variant });
        fetch(ASK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'web', question: q, previous: before }) })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            // 12/29: the Worker sends a list of links and may send no sentence (j.text === ''). Older Workers send page only.
            var list = Array.isArray(j.links) ? j.links : (j.page ? [j.page] : []);
            var hasList = Array.isArray(j.links);
            out.textContent = j.code === 'daily_limit' ? '' : (hasList ? (j.text || '') : (j.summary || j.error || 'Roy could not answer right now.'));
            if (j.code === 'daily_limit') out.hidden = true;
            for (var li = 0; li < list.length; li++) {
              var l = list[li];
              if (!l || !l.url || !/^(https:\/\/milecheckapp\.com\/|\/(?!\/))/.test(l.url)) continue;
              var a = D.createElement('a'); a.href = l.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = (hasList ? '' : 'See ') + l.title + ' \u2192';
              if (out.firstChild || li > 0) out.appendChild(D.createElement('br'));
              out.appendChild(a);
            }
            if (j.code === 'daily_limit') { ls('mc_roy_limit', new Date().toDateString()); limit(); } else count(j);
          })
          .catch(function () { out.textContent = 'Roy could not answer right now.'; })
          .then(function () { go.disabled = false; });
      });
    }
    // Keep the open panel above the on-screen keyboard (iOS Safari does not resize the layout viewport).
    var vv = W.visualViewport, vvOn = false;
    function vvFit() {
      var r = D.documentElement.style;
      if (!card || !vv) { r.removeProperty('--mcs-kb'); r.removeProperty('--mcs-vh'); return; }
      var kb = Math.max(0, Math.round(W.innerHeight - vv.height - vv.offsetTop));
      r.setProperty('--mcs-kb', kb + 'px'); r.setProperty('--mcs-vh', Math.round(vv.height) + 'px');
      card.classList.toggle('mcs-kb', kb > 80);
      var f = D.activeElement;
      if (kb > 80 && f && card.contains(f) && f.getBoundingClientRect) {
        var q = f.getBoundingClientRect(), top = vv.offsetTop + 8, bot = vv.offsetTop + vv.height - 8;
        if (q.top < top || q.bottom > bot) { try { f.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
      }
    }
    function vvWatch() {
      if (!vv || vvOn) return; vvOn = true;
      vv.addEventListener('resize', vvFit); vv.addEventListener('scroll', vvFit);
      D.addEventListener('focusin', function () { if (card) setTimeout(vvFit, 250); });
    }
    function closeQuiet() { if (card && card.parentNode) card.parentNode.removeChild(card); card = null; kind = ''; vvFit(); }
    function close() {
      if (!card) return;
      var k = kind; closeQuiet();
      if (k === 'support') { track('support_dismiss', { variant: variant }); if (!(age('mc_support_dismissed') < 30 * DAY)) ls('mc_support_dismissed', String(Date.now())); }
      addCorners();
    }
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && card) close(); });
    D.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('[data-mc-support]') : null;
      if (!a) return;
      e.preventDefault();
      track('support_inline_click', { where: a.getAttribute('data-mc-support') });
      openSupport(false);
    });
    // Finder pages: after a result, one quiet line under the answer. It used to open the note over the answer by itself
    // (757 opens in 28 days, no taps on an amount since 12/18), and nothing opens on its own (Leah 12/18).
    W.addEventListener('mc:found', function () {
      var box = D.querySelector('.mk-box');
      if (!box || D.querySelector('.mcs-line') || age('mc_support_paid') < 30 * DAY) return;
      FINDER = true;
      box.parentNode.insertBefore(el('<p class="mcs-line" style="margin:12px 4px;font-size:15px;line-height:1.5">I run MileCheck on my own. <a href="' + LINKS[3] + '" data-mc-support="finder" style="display:inline-flex;align-items:center;min-height:44px;font-weight:700;text-decoration:underline">Chip in to keep it online</a></p>'), box.nextSibling);
      track('support_line_view', { variant: variant });
    });
    addCorners();
  }
  if (showThanks) ready(banner);
  ready(init);
})();
