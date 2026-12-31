/* pass-answer.js: builds the "Is <pass> open today?" answer block (2026-12-18).
   Leah, 12/18: the old block was a wall of text. Instant answer first, one line of what and where, then
   "More details" (folded on phones), then one short caveat. Wording from a ChatGPT pass on 12/18.
   Used by scripts/bake-pass-status.mjs (Node, via require) and assets/passnow-live.js (browser). One source of truth. */
(function (root) {
  var DIRS = { NB: 'northbound', SB: 'southbound', EB: 'eastbound', WB: 'westbound' };
  var COLOR = { closed: '#b91c1c', open: '#15803d', unknown: '#6b7280' };
  var HEAD = {
    closed: 'Closure reported.',
    open: 'No closures listed.',
    unknown: 'Current road status unknown.'
  };
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mile(m) { var n = +m; return isFinite(n) && m !== '' && m != null ? (Math.round(n * 10) / 10).toString() : ''; }
  function ago(t, now) {
    if (!isFinite(t)) return '';
    var m = Math.max(0, Math.round(((now || Date.now()) - t) / 60000));
    if (m < 1) return 'just now';
    if (m < 60) return m + ' min ago';
    var h = Math.round(m / 60); if (h < 48) return h + (h === 1 ? ' hour ago' : ' hours ago');
    return Math.round(h / 24) + ' days ago';
  }
  function stamp(t) {
    try { return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(t)) + ' PT'; }
    catch (e) { return new Date(t).toISOString(); }
  }
  function link(href, text) { return '<a href="' + esc(href) + '"' + (/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : '') + ' style="color:#0f7a4f;font-weight:700">' + esc(text) + '</a>'; }
  var JUNK = /^(unknown|n\/a|no current information available\.?)$/i;
  function clean(x, n) { return String(x || '').replace(/&#0?39;|&apos;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 140); }
  function useful(x) { var t = clean(x, 80).replace(/\.$/, ''); return t && !JUNK.test(t) ? t : ''; }
  // ---- Is it closed now? (2026-12-23) ------------------------------------------------------------------
  // WSDOT's Stevens Pass line on Dec 23 ended "...an extended closure become necessary", part of a notice about a
  // 4 AM avalanche stop the next day. Any "closed" or "closure" used to count, so the page said "Closure reported."
  // over an open pass. Now each sentence is read alone: a planned or possible closure is a notice, not a closure.
  // A sentence that gives no sign of being a plan still counts as closed, so a real closure is never dropped.
  function sentences(x) {
    return String(x || '').replace(/<[^>]+>/g, ' ').replace(/([.!?])\s+/g, '$1\n').split(/\n+/)
      .map(function (y) { return y.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
  }
  var WORD = /\bclosed\b|\bclosure\b/i;
  var NOT = /\b(no|not)\s+(a\s+)?((road|full|current|active|known|reported)\s+)*(closures?|closed)\b|\breopened\b|\bnow open\b/i;
  var IF = /\b(if|when|whenever|unless|should|in case)\b[^,;]*\b(closed|closure)\b/i;
  var NOW = /\b(is|are|remains?|stays?|currently|now|has been|have been|temporarily)\s+(\w+\s+)?closed\b|^\W*closed\b|\b(road|roadway|highway|hwy|pass|route|summit|lanes|bound|directions|\d+)\s+closed\b|\bclosure\b[^.]{0,20}\bin effect\b/i;
  var PLAN = /\b(will|would|may|might|could|should|if|when|unless|plans?|planned|planning|schedul\w*|expect\w*|possible|possibly|potential\w*|anticipat\w*|tentative\w*|advance notice|upcoming)\b/i;
  function closedNow(x) {
    return sentences(x).some(function (y) {
      if (!WORD.test(y) || NOT.test(y)) return false;
      if (IF.test(y)) return false;
      return NOW.test(y) || !PLAN.test(y);
    });
  }
  // The planned stop or closure itself, whole sentences, for the answer block. '' when there is none.
  var NOTICE = /\badvance notice\b|\bwill be (closed|stopped|held)\b|\b(avalanche (control|mitigation)( work)?|closure) (is |are )?(planned|scheduled)\b|\b(planned|scheduled) (\w+ )?(closure|avalanche)/i;
  function notice(x, n) {
    var a = sentences(x), i = 0, out = '';
    while (i < a.length && !NOTICE.test(a[i])) i++;
    for (; i < a.length; i++) {
      var y = a[i].replace(/^advance notice:?\s*/i, ''); if (!y) continue;
      if (out && (out + ' ' + y).length > (n || 300)) break;
      out += (out ? ' ' : '') + y;
    }
    return out;
  }
  // The road surface wording without the notice behind it.
  function surfaceOnly(x) { return String(x || '').split(/advance notice/i)[0].trim(); }
  // ---- Is this alert on the pass's own road? -----------------------------------------------------------
  // P = { route, only, maxMile }, q = the pass name. Numbers must match (WA writes "090", we hold "I-90"). A local
  // road with a name and no number ("Thompson Pass Rd" by Lookout Pass) is another road, unless the alert names our highway
  // or the road carries the pass's name. A named highway ("BLUE MOUNTAIN HWY", which is how ODOT writes I-84) and an alert
  // with no road at all are kept. maxMile: only up to this mile counts (Crystal).
  function num(r) { var m = String(r || '').match(/(\d+)/); return m ? String(+m[1]) : ''; }
  var LOCAL = /\b(rd|road|st|street|ave|avenue|ln|lane|dr|drive|blvd|boulevard|way|loop|ct|court)\b\.?/i, HWY = /\b(hwy|highway|fwy|freeway|interstate|parkway|pkwy)\b/i;
  var PLAIN = /^(the|and|road|roads|pass|summit|highway|canyon|tunnel|mountain|mount|between|near|hill|lake|lakes)$/i;
  function onRoad(P, q, a) {
    var L = a.location || {}, theirs = L['route-id'], mine = num(P.route);
    if (P.only && P.only.length) return P.only.indexOf(theirs) >= 0;
    if (!mine) return true;
    if (num(theirs)) { if (num(theirs) !== mine) return false; }
    else if (LOCAL.test(theirs || '') && !HWY.test(theirs)) {
      var txt = (a.headline || '') + ' ' + (a.description || '');
      var named = String(q || '').split(/[^A-Za-z]+/).some(function (w) { return w.length > 3 && !PLAIN.test(w) && new RegExp('\\b' + w + '\\b', 'i').test(theirs); });
      if (!named && !new RegExp('\\b(I|US|SR|OR|ID|MT|CA|NV|UT|CO|WY|BC|Hwy|Highway|Interstate|Route)[- ]?0*' + mine + '\\b', 'i').test(txt)) return false;
    }
    if (P.maxMile) {
      var ms = [(L['start-location'] || {})['start-mile-marker'], (L['end-location'] || {})['end-mile-marker']].map(Number).filter(function (x) { return x > 0; });
      if (ms.length && Math.min.apply(null, ms) >= P.maxMile) return false;
    }
    return true;
  }
  // ---- Did the feed answer? ----------------------------------------------------------------------------
  // "unsupported" (California has no road report feed) means there is nothing to wait for, not that it failed. A "partial"
  // read that still sent rows is used, as the map and the Grapevine block already do.
  function usable(kind, j) {
    if (!j) return null;
    var key = kind === 'conditions' ? 'road-weather-reports' : 'incident-reports', st = j.source_status;
    if (kind === 'conditions' && (st === 'unsupported' || j.supported === false)) { var none = { none: true }; none[key] = []; return none; }
    if (!st || st === 'live') return j;
    if (st === 'partial' && Array.isArray(j[key]) && j[key].length) return j;
    return null;
  }

  // s = { reports:[{r,closedText}], closures:[incident], other } as read by the bake and by passnow-live.js.
  function model(s, q, dot, url, readAt) {
    var m = { q: q, dot: dot, url: url, readAt: readAt, other: s ? s.other : 0 };
    if (!s) { m.state = 'unknown'; return m; }
    var rep = null; s.reports.some(function (x) { if (useful(x.r['road-surface-condition']) || useful(x.r['weather-condition'])) { rep = x; return true; } return false; });
    if (rep) {
      m.surface = [useful(surfaceOnly(rep.r['road-surface-condition'])), useful(rep.r['weather-condition'])].filter(Boolean).join(', ').toLowerCase();
      var sl = rep.r.location && rep.r.location['start-location']; m.surfaceMile = sl && sl['start-mile-marker'];
    }
    var c = s.closures[0], cr = s.reports.filter(function (x) { return x.closedText; })[0];
    if (c) {
      m.state = 'closed'; m.route = c.location['route-id'] || ''; m.dir = String(c.location.direction || '').toUpperCase();
      m.mile = c.location['start-location'] && c.location['start-location']['start-mile-marker'];
      m.text = clean(c.description || c.headline || c['impact-desc'], 110);
      m.updAt = Date.parse(c['last-updated'] || '');
      if (s.closures.length > 1) m.text += '. ' + (s.closures.length - 1) + ' more closure alert' + (s.closures.length > 2 ? 's' : '') + ' nearby';
    } else if (cr) {
      m.state = 'closed'; m.route = cr.r['route-id'] || ''; m.text = clean(cr.r['road-surface-condition'] || cr.r['restriction-one'], 110);
      m.updAt = Date.parse(cr.r['date-updated'] || '');
    } else m.state = 'open';
    if (m.state === 'open') s.reports.some(function (x) { m.notice = x.notice || ''; return m.notice; });
    return m;
  }
  // m = { state, q, dot, url, route, dir, mile, text, other, surface, surfaceAt, surfaceMile, readAt, updAt }
  function html(m, now) {
    var st = HEAD[m.state] ? m.state : 'unknown', t = isFinite(m.updAt) ? m.updAt : m.readAt;
    var upd = '<span class="mc-pa-ago" data-t="' + (isFinite(t) ? new Date(t).toISOString() : '') + '">' + esc(isFinite(t) ? ago(t, now) : '') + '</span>';
    var sub, head = HEAD[st];
    if (st === 'closed') {
      var hm = mile(m.mile), on = [m.route ? 'on ' + m.route : '', DIRS[m.dir] || '', hm ? 'near mile ' + Math.round(+hm) : ''].filter(Boolean).join(' ');
      if (on) head = 'Closure reported ' + on + '.';
      var where = [m.route, DIRS[m.dir] || '', mile(m.mile) ? 'at mile marker ' + mile(m.mile) : ''].filter(Boolean).join(' ');
      var what = String(m.text || '').replace(/\.+\s*$/, '');
      sub = esc((where ? where + '. ' : '') + (what ? what + '. ' : '')) + 'Updated ' + upd + '.';
    } else if (st === 'open') sub = 'No closure alerts reported by ' + esc(m.dot) + '.' + (m.notice ? ' <strong>Planned:</strong> ' + esc(m.notice) : '') + ' Updated ' + upd + '.';
    else sub = esc(m.dot) + ' has not reported the current road status. Last checked ' + upd + '.';
    var more = [];
    if (m.other) more.push(m.other + ' other road alert' + (m.other > 1 ? 's' : '') + ' nearby. ' + link('#comap', 'View alerts'));
    else if (st !== 'unknown') more.push('No other road alerts nearby.');
    if (m.surface) more.push(esc('Road surface last reported as ' + m.surface + (mile(m.surfaceMile) ? ' at mile marker ' + mile(m.surfaceMile) : '') + '.'));
    else if (st !== 'unknown') more.push('No current road surface report.');
    more.push('Check ' + link(m.url, m.dot) + ' for current chain requirements.');
    more.push(link('#comap', 'View road cameras') + ' for a look at current conditions. Cameras do not confirm whether the pass is open.');
    if (isFinite(m.readAt)) more.push('Source ' + esc(m.dot) + '. Last checked ' + esc(stamp(m.readAt)) + '.');
    return '<h2 style="font-size:17px;margin:0 0 4px;color:#5b6670;font-weight:600">Is ' + esc(m.q) + ' open today?</h2>' +
      '<p class="mc-pa-head" data-state="' + st + '" style="margin:0;font-size:22px;line-height:1.3;font-weight:800;color:' + COLOR[st] + '">' +
      '<span aria-hidden="true" style="display:inline-block;width:12px;height:12px;border-radius:50%;background:' + COLOR[st] + ';margin-right:8px;vertical-align:2px"></span>' + esc(head) + '</p>' +
      '<p class="mc-pa-sub" style="margin:6px 0 0;font-size:15px">' + sub + '</p>' +
      '<details class="mc-pa-more" style="margin:10px 0 0"><summary style="cursor:pointer;font-weight:700;color:#0f7a4f;min-height:44px;line-height:44px">More details</summary>' +
      '<ul style="margin:0 0 0 18px;padding:0;font-size:15px">' + more.map(function (x) { return '<li style="margin:4px 0">' + x + '</li>'; }).join('') + '</ul></details>' +
      '<p class="mc-pa-caveat" style="margin:10px 0 0;font-size:14px;color:#5b6670">No closure listed doesn\'t guarantee the pass is open. Check ' + link(m.url, m.dot) + ' before you leave.</p>';
  }
  // Open "More details" on wide screens, keep it folded on phones. Keep "Updated X ago" ticking.
  function wire(sec) {
    var d = sec.querySelector('.mc-pa-more');
    if (d && root.matchMedia && root.matchMedia('(min-width: 768px)').matches) d.open = true;
    function tick() { Array.prototype.forEach.call(sec.querySelectorAll('.mc-pa-ago'), function (e) { var t = Date.parse(e.getAttribute('data-t')); if (isFinite(t)) e.textContent = ago(t); }); }
    tick(); if (!sec._mcTick) sec._mcTick = setInterval(tick, 60000);
  }
  var api = { closedNow: closedNow, notice: notice, onRoad: onRoad, usable: usable, model: model, html: html, wire: wire, ago: ago, HEAD: HEAD };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.MCPassAnswer = api;
})(typeof window !== 'undefined' ? window : globalThis);
