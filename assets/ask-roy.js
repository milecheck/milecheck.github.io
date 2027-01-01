// ask-roy.js: the question box on /ask-roy/ (Leah, 2026-12-31: "when i google ask roy i wanna see milecheck").
// Same Worker endpoint, answer shape and daily limit as the Ask Roy pop-up in support-card.js.
(function () {
  var D = document, f = D.getElementById('roy-form'); if (!f) return;
  var q = f.querySelector('textarea'), go = f.querySelector('button'), out = D.getElementById('roy-out'), count = D.getElementById('roy-count'), DAY = new Date().toDateString();
  function saved(v) { try { if (v) localStorage.setItem('mc_roy_limit', v); return localStorage.getItem('mc_roy_limit'); } catch (e) { return null; } }
  function limit() { saved(DAY); go.disabled = true; count.textContent = 'You have asked 5 questions today. Roy is back tomorrow.'; }
  if (saved() === DAY) limit();
  D.querySelectorAll('[data-q]').forEach(function (b) { b.addEventListener('click', function () { q.value = b.getAttribute('data-q'); q.focus(); }); });
  q.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); f.requestSubmit ? f.requestSubmit() : go.click(); } });
  var lastQ = '';
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = q.value.trim(); if (!text || go.disabled) return;
    var before = lastQ; lastQ = text; // so "what about Stevens?" makes sense; kept on this page only
    var done = false; go.disabled = true; out.hidden = false; out.textContent = 'Checking the DOT feeds…';
    try { if (window.gtag) window.gtag('event', 'ask_roy_question', { where: f.getAttribute('data-where') || 'ask_roy_page' }); } catch (x) {}
    fetch('https://api.milecheckapp.com/assistant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'web', question: text, previous: before }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j.code === 'daily_limit') { done = true; out.hidden = true; limit(); return; }
        var many = Array.isArray(j.links), list = many ? j.links : (j.page ? [j.page] : []);
        out.textContent = many ? (j.text || '') : (j.summary || j.error || 'Roy could not answer right now.');
        list.forEach(function (l) {
          if (!l || !l.url || !/^(https:\/\/milecheckapp\.com\/|\/(?!\/))/.test(l.url)) return;
          var a = D.createElement('a'); a.href = l.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = (l.title || 'See the page') + ' →'; out.appendChild(a);
        });
        if (!out.firstChild) out.textContent = 'Roy could not answer right now.';
        if (typeof j.remainingToday === 'number') {
          if (j.remainingToday <= 0) { done = true; limit(); }
          else count.textContent = 'Question ' + Math.max(1, Math.min(5, 5 - j.remainingToday)) + ' of 5 today.';
        }
      })
      .catch(function () { out.textContent = 'Roy could not answer right now.'; })
      .then(function () { if (!done) go.disabled = false; });
  });
})();
