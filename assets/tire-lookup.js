// Year / make / model -> factory tire size. Fills the tire size box next to it.
// Markup: <div data-tire-lookup="#id-of-size-input"></div>. Data: /data/tire-sizes.json (built by scripts/build-tire-sizes.mjs).
(function () {
  var box = document.querySelector('[data-tire-lookup]');
  if (!box) return;
  var input = document.querySelector(box.getAttribute('data-tire-lookup'));
  if (!input) return;

  var css = document.createElement('style');
  css.textContent = '.tl{margin:0 0 14px}.tl-g{display:grid;grid-template-columns:1fr 1fr;gap:0 10px}.tl label{display:block;font-weight:700;font-size:14px;margin:10px 0 4px}' +
    '.tl select{width:100%;box-sizing:border-box;min-height:46px;font-size:16px;padding:0 10px;border:1px solid #c9d1d6;border-radius:10px;background:#fff;color:#1a1a1a;font-family:inherit}.tl select:disabled{color:#5b6670;background:#f4f4f2}' +
    '.tl-m{font-size:14.5px;border-radius:8px;padding:10px 12px;margin:10px 0 0;color:#1a1a1a}.tl-ok{background:#e8f7f1}.tl-no{background:#fff7e6}' +
    '@media(max-width:420px){.tl-g{grid-template-columns:1fr}}';
  document.head.appendChild(css);

  box.className = 'tl';
  box.innerHTML = '<div class="tl-g"><div><label for="tl-y">Year</label><select id="tl-y"></select></div>' +
    '<div><label for="tl-k">Make</label><select id="tl-k"></select></div></div>' +
    '<label for="tl-d">Model</label><select id="tl-d"></select>' +
    '<label for="tl-t">Trim or wheel size</label><select id="tl-t"></select><div id="tl-m" role="status"></div>';
  var $ = function (id) { return document.getElementById(id); };
  var yr = $('tl-y'), mk = $('tl-k'), md = $('tl-d'), tr = $('tl-t'), msg = $('tl-m');
  var data = null, only = {}, partial = {}, rows = [], filled = '';

  function fill(sel, first, list) {
    sel.options.length = 0;
    sel.add(new Option(first, ''));
    list.forEach(function (x) { sel.add(Array.isArray(x) ? new Option(x[0], x[1]) : new Option(x, x)); });
    sel.disabled = !list.length;
  }
  function say(text, ok) { msg.className = text ? 'tl-m ' + (ok ? 'tl-ok' : 'tl-no') : ''; msg.textContent = text; }
  // Only ever clears a size this script put there. A size the driver typed stays.
  function setSize(v) {
    if (!v && input.value !== filled) { filled = ''; return; }
    if (!v && !filled) return;
    input.value = v; filled = v;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  var READ = 'read the size off the side of your tire or the sticker inside the driver\u2019s door, then type it below.';
  var CHECK = 'Yours may have been changed. Before you buy, check the side of your tire, and check that your owner\u2019s manual allows chains on that size.';
  // The one factory size for this car, when the table is known to hold every size it came with. Otherwise ''.
  function oneSize() {
    var y = +yr.value, runs = ((only[mk.value] || {})[md.value] || []).filter(function (r) { return y >= r[0] && y <= r[1]; });
    return runs.length ? runs[0][2] : '';
  }
  // Fills a size nobody picked, so it never replaces one the driver typed.
  function fillOne() {
    var s = oneSize();
    if (!s) return false;
    if (!input.value.trim() || input.value === filled) setSize(s);
    say('This car came with one tire size from the factory: ' + s + '. ' + CHECK, true);
    return true;
  }
  function models() {
    var y = +yr.value, all = mk.value && data[mk.value];
    var keep = md.value;
    var names = all ? Object.keys(all).filter(function (m) { return !y || all[m].some(function (r) { return y >= r[0] && y <= r[1]; }); }).sort() : [];
    fill(md, mk.value ? (names.length ? 'Choose model' : 'Not in our table for that year') : 'Choose a make first', names);
    if (names.indexOf(keep) >= 0) md.value = keep;
    trims();
  }
  function trims() {
    setSize(''); say('');
    rows = [];
    if (yr.value && mk.value && md.value) {
      var y = +yr.value;
      rows = data[mk.value][md.value].filter(function (r) { return y >= r[0] && y <= r[1]; });
    }
    fill(tr, rows.length ? 'Choose trim or wheel size' : (md.value && !yr.value ? 'Choose a year first' : 'Choose a model first'),
      rows.map(function (r, i) { return [r[2] + ': ' + r[3] + (r[4] ? ' front, ' + r[4] + ' rear' : ''), String(i)]; }).concat(rows.length ? [['Mine is not listed, or I am not sure', 'x']] : []));
    // The chains guide has a second set of vehicle boxes for mats and covers. Share the pick with it.
    if (rows.length) document.dispatchEvent(new CustomEvent('mc:tire-car', { detail: { year: yr.value, make: mk.value, model: md.value } }));
    if (yr.value && mk.value && !md.value && md.disabled) say('We do not have your car in our table. R' + READ.slice(1));
    if (rows.length) fillOne();
  }
  function pick() {
    setSize('');
    if (tr.value === '') { say(''); fillOne(); return; }
    if (tr.value === 'x') { say('R' + READ.slice(1)); return; }
    var r = rows[+tr.value];
    if (r[4]) { say('This car came with ' + r[3] + ' front tires and ' + r[4] + ' rear tires. Your owner\u2019s manual says which wheels take chains. Type that size below.'); return; }
    setSize(r[3]);
    say('Factory tire size for this car: ' + r[3] + '. ' + CHECK, true);
  }
  yr.addEventListener('change', models);
  mk.addEventListener('change', function () { md.value = ''; models(); });
  md.addEventListener('change', trims);
  tr.addEventListener('change', pick);
  input.addEventListener('input', function () { if (filled && input.value !== filled) { filled = ''; tr.value = ''; say(''); } });

  if (box.closest('form')) box.closest('form').addEventListener('reset', function () { setTimeout(function () { filled = ''; yr.value = ''; mk.value = ''; models(); }); });

  // A decoded VIN fills in the car, then the trim and size where the table leaves no doubt. A VIN never holds the tire size.
  var flat = function (s) { return String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, ''); };
  var pending = null;
  // NHTSA files some cars under another name: "GLC-Class" for the GLC, "330i" for the 3 Series, "Silverado" + "1500".
  function modelNames(v) {
    var m = String(v.model || ''), list = [m, m.replace(/[- ]class$/i, ''), m + ' ' + (v.series || '')];
    var bmw = /^bmw$/i.test(v.make) && /^M?([2-8])\d\d[a-z]+$/i.exec(m);
    if (bmw) list.push(bmw[1] + ' Series');
    return list.map(flat).filter(Boolean);
  }
  // A label that also names a body style or drivetrain, like "Prestige (coupe; 18 in)", is not an exact match.
  // The row for this trim, only if the table names the trim exactly, in one row, and no other row mentions it.
  function trimRow(trim) {
    var t = flat(trim), hit = -1;
    if (!t) return -1;
    var word = new RegExp('(^|[^a-z0-9])' + String(trim).trim().toLowerCase().replace(/[^a-z0-9]+/g, '[^a-z0-9]+') + '($|[^a-z0-9])');
    var n = 0;
    rows.forEach(function (r, i) {
      var label = r[2].toLowerCase();
      if (!word.test(label)) return;
      n++;
      if (/option|package|standard|not (sourced|listed|stated)/.test(label)) return;
      if (label.replace(/\(\d+ in\)/, '').split(/[,;]/).some(function (x) { return flat(x) === t; })) hit = i;
    });
    return n === 1 ? hit : -1;
  }
  function fromVin(v) {
    if (!data) { pending = v; return; }
    var k = Object.keys(data).find(function (x) { return flat(x) === flat(v.make); });
    var y = [].some.call(yr.options, function (o) { return o.value === String(v.year); });
    yr.value = y ? String(v.year) : ''; mk.value = k || ''; md.value = ''; models();
    if (!k || !y) { say('We do not have this car in our table. R' + READ.slice(1)); return; }
    if (md.disabled) return; // models() has already said the car is not in the table
    var names = modelNames(v);
    var o = [].find.call(md.options, function (x) { return x.value && names.indexOf(flat(x.value)) >= 0; });
    if (!o) { say('We could not match your model. Choose it from the list. If it is not there, ' + READ); return; }
    // Ram sold two different 1500s side by side, and NHTSA calls both "1500". Only the driver can say which one it is.
    if ([].some.call(md.options, function (x) { return x.value === o.value + ' Classic'; })) {
      say('Two trucks were sold as the ' + o.value + ' that year, and they use different tires. Choose ' + o.value + ' or ' + o.value + ' Classic from the list, then your trim. Or ' + READ);
      return;
    }
    md.value = o.value; trims();
    var i = trimRow(v.trim);
    if (i >= 0) tr.value = String(i);
    if (oneSize()) return; // trims() filled it
    if (i >= 0) {
      var some = ((partial[k] || {})[md.value] || []).some(function (r) { return +yr.value >= r[0] && +yr.value <= r[1]; });
      if (some && !rows[i][4]) say('Our table has ' + rows[i][3] + ' for this trim, but it may have come with other sizes too. To be sure, ' + READ);
      else if (!input.value.trim() || input.value === filled) {
        pick();
        if (!rows[i][4]) say('Our table has one factory tire size for this trim: ' + rows[i][3] + '. It may have come with a different wheel, or been changed. Before you buy, check the side of your tire, and check that your owner\u2019s manual allows chains on that size.', true);
      }
      else say('Your trim is filled in. The tire size is still the one you typed. Before you buy, check it against the side of your tire.');
    } else say('This car came with more than one tire size, or we do not have them all. Choose your trim or wheel size, or ' + READ);
  }
  document.addEventListener('mc:vehicle', function (e) { fromVin(e.detail || {}); });

  box.hidden = true;
  fetch('/data/tire-sizes.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
    data = j.sizes; only = j.only || {}; partial = j.partial || {};
    var lo = 9999, hi = 0;
    Object.keys(data).forEach(function (k) { Object.keys(data[k]).forEach(function (m) { data[k][m].forEach(function (r) { lo = Math.min(lo, r[0]); hi = Math.max(hi, r[1]); }); }); });
    var years = []; for (var y = hi; y >= lo; y--) years.push(String(y));
    fill(yr, 'Choose year', years);
    fill(mk, 'Choose make', Object.keys(data).sort());
    models();
    box.hidden = false;
    if (pending) fromVin(pending);
  }).catch(function () { box.remove(); }); // no table: the type-it-in box still works
})();
