/* Live feeds for the own-map test pages: load, try again when a load fails, and say so on the map.
   Before 12/29/2026 a failed feed was remembered as empty for the life of the page, so a map with no
   closures on it could mean "none reported" or "did not load", with no way to tell.
   MCFeed.feed(opts) makes one feed. MCFeed.bar(map, feeds, isOn) shows the "Could not load" line.
   Tests: node --test maptest/compare/layers.test.cjs */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MCFeed = factory();
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';
  var WAITS = [2000, 8000, 30000]; // then it stops and waits for a tap, or for the next refresh

  // opts: { label (as it reads mid-sentence), get() -> Promise, onData(data), onFail(err), refreshMs, active(), waits }
  // A refresh waits while the tab is in the background. If active() says nobody has the layer on, it stops until start().
  // state: idle, loading, waiting (failed, will try again by itself), failed, ok
  function feed(opts) {
    var waits = opts.waits || WAITS, tries = 0, timer = null, gone = false, run = 0;
    var f = { label: opts.label, keys: opts.keys || [], state: 'idle', loadedAt: 0, failed: false, onChange: null };
    var set = function (s) { f.state = s; if (f.onChange) f.onChange(f); };
    var refresh = function () {
      if (gone) return;
      if (opts.active && !opts.active()) { set('idle'); return; }
      if (typeof document !== 'undefined' && document.hidden) {
        document.addEventListener('visibilitychange', function back() { if (document.hidden) return; document.removeEventListener('visibilitychange', back); refresh(); });
        return;
      }
      attempt();
    };
    var attempt = function () {
      var my = ++run; clearTimeout(timer); set('loading');
      Promise.resolve().then(opts.get).then(function (d) {
        if (gone || my !== run) return;
        opts.onData(d); tries = 0; f.failed = false; f.loadedAt = Date.now(); set('ok');
        if (opts.refreshMs) timer = setTimeout(refresh, opts.refreshMs);
      }).catch(function (e) {
        if (gone || my !== run) return;
        f.failed = true;
        try { console.warn('[feed] ' + f.label + ' did not load: ' + (e && e.message)); } catch (x) {}
        if (opts.onFail) opts.onFail(e);
        if (tries < waits.length) { timer = setTimeout(attempt, waits[tries++]); set('waiting'); }
        else { set('failed'); if (opts.refreshMs) timer = setTimeout(refresh, opts.refreshMs); }
      });
    };
    f.start = function () { if (f.state === 'idle') attempt(); };
    f.retry = function () { if (f.state === 'loading') return; tries = 0; attempt(); };
    f.stop = function () { gone = true; clearTimeout(timer); };
    return f;
  }

  // JSON over the network. Throws on a bad status, a stalled request, or a body that fails check(data).
  function json(url, check, ms) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var t = ctl && setTimeout(function () { ctl.abort(); }, ms || 20000);
    return fetch(url, { cache: 'no-store', signal: ctl ? ctl.signal : undefined }).then(function (r) {
      if (!r.ok) throw new Error(url + ' ' + r.status);
      return r.json();
    }).then(function (d) {
      clearTimeout(t);
      if (check && !check(d)) throw new Error(url + ' sent no usable data');
      return d;
    }, function (e) { clearTimeout(t); throw e; });
  }

  function words(a) { return a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  var clock = function (t) { return new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
  // What the line on the map says for the feeds that failed, or '' when there is nothing to say.
  function message(bad) {
    if (!bad.length) return '';
    var fresh = bad.filter(function (f) { return !f.loadedAt; }), old = bad.filter(function (f) { return f.loadedAt; }), out = [];
    var names = function (l) { return words(l.map(function (f) { return f.label; }).filter(function (x, i, a) { return a.indexOf(x) === i; })); };
    if (fresh.length) out.push('Could not load ' + names(fresh) + '.');
    if (old.length) out.push('Could not refresh ' + names(old) + '. Last loaded ' + clock(Math.min.apply(null, old.map(function (f) { return f.loadedAt; }))) + '.');
    return out.join(' ');
  }

  // One line per map, shared by every script that adds feeds to it.
  function bar(map, feeds, isOn) {
    var b = map._mcFeedBar;
    if (!b) {
      var el = document.createElement('button');
      el.type = 'button'; el.className = 'mc-feedbar'; el.hidden = true;
      el.style.cssText = 'position:absolute;left:10px;right:64px;bottom:34px;z-index:6;width:fit-content;max-width:calc(100% - 74px);min-height:44px;padding:8px 14px;border:2px solid #b45309;border-radius:10px;background:#fff;color:#1b2620;font:600 14px/1.35 system-ui,sans-serif;text-align:left;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.25)';
      var live = document.createElement('span'); live.setAttribute('role', 'status'); live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
      map.getContainer().appendChild(el); map.getContainer().appendChild(live);
      b = map._mcFeedBar = { sets: [], el: el, live: live, said: '' };
      b.bad = function () { var o = []; b.sets.forEach(function (s) { s.feeds.forEach(function (f) { if (f.failed && s.isOn(f)) o.push(f); }); }); return o; };
      b.draw = function () {
        var bad = b.bad(), msg = message(bad), busy = bad.length && bad.every(function (f) { return f.state === 'loading'; });
        el.hidden = !msg; el.style.display = msg ? '' : 'none';
        if (msg) el.textContent = msg + (busy ? ' Trying again…' : ' Tap to retry.');
        if (msg !== b.said) { b.said = msg; live.textContent = msg; }
      };
      el.addEventListener('click', function (e) { e.stopPropagation(); b.bad().forEach(function (f) { f.retry(); }); });
    }
    b.sets.push({ feeds: feeds, isOn: isOn });
    feeds.forEach(function (f) { var was = f.onChange; f.onChange = function (x) { if (was) was(x); b.draw(); }; });
    b.draw();
    return b;
  }

  return { feed: feed, json: json, message: message, bar: bar };
});
