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
  var data = null, rows = [], filled = '';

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
    if (yr.value && mk.value && !md.value && md.disabled) say('We do not have your car in our table. Read the size off the side of your tire or the sticker inside the driver\u2019s door, then type it below.');
  }
  function pick() {
    setSize('');
    if (tr.value === '') { say(''); return; }
    if (tr.value === 'x') { say('Read the size off the side of your tire or the sticker inside the driver\u2019s door, then type it below.'); return; }
    var r = rows[+tr.value];
    if (r[4]) { say('This car came with ' + r[3] + ' front tires and ' + r[4] + ' rear tires. Your owner\u2019s manual says which wheels take chains. Type that size below.'); return; }
    setSize(r[3]);
    say('Factory tire size for this car: ' + r[3] + '. Yours may have been changed. Before you buy, check the side of your tire, and check that your owner\u2019s manual allows chains on that size.', true);
  }
  yr.addEventListener('change', models);
  mk.addEventListener('change', function () { md.value = ''; models(); });
  md.addEventListener('change', trims);
  tr.addEventListener('change', pick);
  input.addEventListener('input', function () { if (filled && input.value !== filled) { filled = ''; tr.value = ''; say(''); } });

  if (box.closest('form')) box.closest('form').addEventListener('reset', function () { setTimeout(function () { filled = ''; yr.value = ''; mk.value = ''; models(); }); });

  // A decoded VIN fills in the car. It cannot give the size.
  var flat = function (s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); };
  var pending = null;
  function fromVin(v) {
    if (!data) { pending = v; return; }
    var k = Object.keys(data).find(function (x) { return flat(x) === flat(v.make); });
    var y = [].some.call(yr.options, function (o) { return o.value === String(v.year); });
    if (!k || !y) return;
    yr.value = String(v.year); mk.value = k; md.value = ''; models();
    var o = [].find.call(md.options, function (x) { return x.value && flat(x.value) === flat(v.model); });
    if (o) { md.value = o.value; trims(); }
  }
  document.addEventListener('mc:vehicle', function (e) { fromVin(e.detail || {}); });

  box.hidden = true;
  fetch('/data/tire-sizes.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
    data = j.sizes;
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
