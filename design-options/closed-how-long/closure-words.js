// MOCKUP ONLY. No live page loads this file. It turns one record of the shared closure
// history (shape in NOTES.md) into the words for the website, the TV boards and the app,
// so all three say the same thing. Copy the rules, or this file, once Leah approves them.
(function (root) {
  var MIN = 6e4, HR = 36e5, DAY = 864e5;
  function ms(v) { var t = v ? Date.parse(v) : NaN; return isFinite(t) ? t : NaN; }
  function fmt(t, tz, o) { o.timeZone = tz; return new Date(t).toLocaleString('en-US', o).replace(/[\u202f ](?=[AP]M)/g, '\u00a0'); }
  function clock(t, tz) { return fmt(t, tz, { hour: 'numeric', minute: '2-digit' }); }
  function date(t, tz, now) {
    var o = { month: 'short', day: 'numeric' };
    if (now - t > 300 * DAY) o.year = 'numeric';
    return fmt(t, tz, o);
  }
  // Under 12 hours the clock time is enough. After that the day goes in front, because "10:15 PM" could be last night or the night before.
  function when(t, tz, now) { return now - t < 12 * HR ? clock(t, tz) : now - t < 7 * DAY ? fmt(t, tz, { weekday: 'short' }) + ' ' + clock(t, tz) : date(t, tz, now); }
  // The \u00a0 are spaces that don't break, so a phone never splits "8 hr 25 min" over two lines.
  function span(d) {
    var m = Math.max(1, Math.round(d / MIN));
    if (m < 60) return m + '\u00a0min';
    if (m < 48 * 60) return Math.floor(m / 60) + '\u00a0hr' + (m % 60 ? '\u00a0' + (m % 60) + '\u00a0min' : '');
    return Math.round(m / 1440) + '\u00a0days';
  }
  // Which closing time can we stand behind? "dot" = count from it. "seen" = say "at least". null = say no time.
  function start(r, now) {
    var d = ms(r.dotClosedAt), s = ms(r.firstSeenClosedAt), u = ms(r.dotUpdatedAt);
    var bad = !isFinite(d) || d > now || d === u || r.dotTimeKind !== 'actual' || (isFinite(s) && (d > s + 5 * MIN || s - d > 6 * HR));
    if (!bad) return { t: d, from: 'dot' };
    // A planned start or a bare date can still name the day of a long closure.
    if (isFinite(d) && d < now && d !== u && now - d > 2 * DAY && isFinite(s) && Math.abs(s - d) < 2 * DAY) return { t: d, from: 'day' };
    return isFinite(s) ? { t: s, from: 'seen' } : { t: NaN, from: null };
  }
  // -> { tone: closed | trucks | held | reopened | unknown, main, note }. null = no line at all.
  function words(r, now, o) {
    var tz = o.tz, dot = o.dot, st = start(r, now), t = st.t, main, note = '';
    var who = r.who === 'trucks' ? 'Closed to trucks' : 'Closed';
    if (r.status === 'reopened' || r.status === 'off_list') {
      var e = ms(r.endedAt);
      if (!isFinite(e) || now - e > DAY) return null;
      if (r.status === 'off_list') return { tone: 'reopened', main: 'No longer listed as closed, as of ' + when(e, tz, now), note: dot + ' took it off its list and didn’t say it reopened. Check the signs.' };
      return { tone: 'reopened', main: 'Reopened ' + when(e, tz, now) + (st.from === 'dot' ? ', was closed ' + span(e - t) : ''), note: 'Reopened doesn’t mean clear. Check chains and signs.' };
    }
    if (r.status === 'unknown') return { tone: 'unknown', main: who.replace('Closed', 'Was closed') + ' at our last good check, ' + when(ms(r.lastGoodCheckAt), tz, now), note: dot + ' isn’t answering, so we can’t say if it’s still closed.' };
    if (r.kind === 'held') return { tone: 'held', main: st.from === 'dot' ? 'Traffic held ' + span(now - t) + ', since ' + when(t, tz, now) : 'Traffic held', note: st.from === 'dot' ? '' : dot + ' sign, read ' + clock(ms(r.lastGoodCheckAt), tz) + '. Signs don’t say when it started.' };
    if (r.kind === 'seasonal') return { tone: 'closed', main: 'Closed for the season' + (st.from ? ' since ' + date(t, tz, now) : ''), note: '' };
    if (!st.from) return { tone: r.who === 'trucks' ? 'trucks' : 'closed', main: who, note: dot + ' hasn’t given a clear closing time.' };
    if (now - t > 2 * DAY) main = who + ' since ' + (st.from === 'seen' ? 'at least ' : '') + date(t, tz, now);
    else if (st.from === 'seen') { main = who + ' since at least ' + when(t, tz, now); note = 'That’s when we first saw it. ' + dot + ' hasn’t given a clear closing time.'; }
    else { main = who + ' ' + span(now - t) + ', since ' + when(t, tz, now); note = 'Closing time from ' + dot + '.'; }
    var p = r.previous && ms(r.previous.reopenedAt);
    if (p && t - p < DAY) note = 'Closed again. It had reopened at ' + when(p, tz, now) + '.';
    if (r.who === 'trucks') note = 'Trucks only. ' + note;
    return { tone: r.who === 'trucks' ? 'trucks' : 'closed', main: main, note: note };
  }
  var api = { words: words, start: start, span: span };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ClosureWords = api;
})(typeof window !== 'undefined' ? window : this);
