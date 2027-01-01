// Ship, rent, Turo or drive: the decider on /blog/ship-your-car-or-rent-turo-or-drive.html
// calc() is plain maths with no page access, so scripts/tests/ship-car-decider.test.mjs can check it.
// Every default below is explained, with its source, in the article's "What the calculator assumes" list.
(function (root) {
  // Average open-trailer quote for a sedan by miles (KBB, 2026), with the lowest and highest quote.
  var SHIP = [[500, 751, 650, 890], [1000, 1020, 800, 1350], [2500, 1406, 1050, 1800]];
  // Days on the truck by miles (FreightWaves, 2026). Pickup adds 1 to 5 business days.
  var TRANSIT = [[500, 1, 2], [1000, 2, 4], [1500, 4, 6], [2000, 5, 7], [Infinity, 7, 10]];
  var PICKUP = [1, 5], SUV = 150, ENCLOSED = 1.5, MONTH = 30, MAX_DAYS = 365;
  var DEFAULTS = {
    miles: 2500, days: 30, trip: 'round', people: 1, size: 'sedan', trailer: 'open', quote: 0, gap: true,
    rent: 65, turo: 50, protect: 10, turoFee: 15, turoOff: 45,
    mpg: 27.2, gas: 3.32, wear: 11, hotel: 113, mph: 60, hours: 9, local: 30, flyRound: 549, flyOne: 312
  };

  var LOW = { miles: 1, days: 1, people: 1, mpg: 1, mph: 1, hours: 1 }; // everything else can be 0

  function shipOne(o, col) {
    var m = o.miles, a = SHIP[0], b = SHIP[1], price;
    if (m > SHIP[1][0]) { a = SHIP[1]; b = SHIP[2]; }
    price = m <= SHIP[0][0] ? SHIP[0][col] : a[col] + (b[col] - a[col]) * (m - a[0]) / (b[0] - a[0]);
    if (o.size === 'suv') price += SUV;
    return o.trailer === 'enclosed' ? price * ENCLOSED : price;
  }
  function transit(m) { for (var i = 0; i < TRANSIT.length; i++) if (m <= TRANSIT[i][0]) return TRANSIT[i]; }

  function rentCost(o, n) { return o.rent * n; }
  function turoCost(o, n) {
    var long = n >= MONTH; // Turo drops the trip fee in most places and halves protection on monthly trips
    var car = o.turo * n * (long ? 1 - o.turoOff / 100 : 1);
    return car + (long ? 0 : car * o.turoFee / 100) + o.protect * n * (long ? 0.5 : 1);
  }
  // First stay length from which `fixed` stays at or below the daily option, or 0 if that never happens in a year.
  function tip(fixed, daily) {
    var n = 0;
    for (var d = 1; d <= MAX_DAYS; d++) { if (fixed(d) <= daily(d)) { if (!n) n = d; } else n = 0; }
    return n;
  }

  function calc(input) {
    var o = {}, k;
    for (k in DEFAULTS) {
      o[k] = input && input[k] !== undefined && input[k] !== null ? input[k] : DEFAULTS[k];
      // A number that makes no sense (blank, negative, zero MPG) falls back to the default.
      if (typeof DEFAULTS[k] === 'number' && !(isFinite(o[k]) && +o[k] >= (LOW[k] || 0))) o[k] = DEFAULTS[k];
    }
    var ways = o.trip === 'round' ? 2 : 1, t = transit(o.miles);
    var each = o.quote > 0 ? o.quote : shipOne(o, 1);
    var fly = (ways === 2 ? o.flyRound : o.flyOne) * o.people;
    var perMile = o.gas / o.mpg, localGas = o.local * o.days * perMile;
    var gapDays = (t[1] + t[2]) / 2;
    function gap(n) { return o.gap ? Math.min(gapDays, ways === 2 ? n : gapDays) * o.rent : 0; }
    var hoursOne = o.miles / o.mph, daysOne = Math.max(1, Math.ceil(hoursOne / o.hours - 0.001));
    var roadGas = o.miles * perMile * ways, wear = o.miles * o.wear / 100 * ways;
    var hotel = (daysOne - 1) * o.hotel * ways * Math.ceil(o.people / 4);
    var driveFixed = roadGas + wear + hotel;
    function shipFixed(n) { return each * ways + gap(n) + fly; }
    var opt = {
      ship: { cost: shipFixed(o.days) + localGas, truck: each * ways, gap: gap(o.days), fly: fly, gas: localGas },
      drive: { cost: driveFixed + localGas, gas: roadGas + localGas, wear: wear, hotel: hotel }
    };
    if (ways === 2) {
      opt.rent = { cost: rentCost(o, o.days) + fly + localGas, car: rentCost(o, o.days), fly: fly, gas: localGas };
      opt.turo = { cost: turoCost(o, o.days) + fly + localGas, car: turoCost(o, o.days), fly: fly, gas: localGas };
    }
    var order = Object.keys(opt).sort(function (a, b) { return opt[a].cost - opt[b].cost; });
    var extra = opt.ship.cost - opt.drive.cost, hours = hoursOne * ways;
    return {
      in: o, ways: ways, each: each, options: opt, order: order, best: order[0],
      shipRange: [shipOne(o, 2), shipOne(o, 3)],
      truckDays: [t[1], t[2]], arriveDays: [t[1] + PICKUP[0], t[2] + PICKUP[1]], gapDays: gapDays,
      drive: { hours: hours, hoursOne: hoursOne, daysOne: daysOne, days: daysOne * ways },
      extra: extra, perHour: extra > 0 ? extra / hours : 0,
      tips: ways === 2 ? {
        shipRent: tip(shipFixed, function (n) { return rentCost(o, n) + fly; }),
        shipTuro: tip(shipFixed, function (n) { return turoCost(o, n) + fly; }),
        driveRent: tip(function () { return driveFixed; }, function (n) { return rentCost(o, n) + fly; }),
        driveTuro: tip(function () { return driveFixed; }, function (n) { return turoCost(o, n) + fly; })
      } : null
    };
  }
  root.McShipCar = { calc: calc, DEFAULTS: DEFAULTS };

  var doc = root.document, box = doc && doc.getElementById('decider');
  if (!box) return;
  var $ = function (id) { return doc.getElementById(id); };
  var usd = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
  var NAMES = { ship: 'Ship your car', rent: 'Fly and rent', turo: 'Fly and use Turo', drive: 'Drive it yourself' };
  var NUM = ['miles', 'days', 'people', 'quote', 'rent', 'turo', 'protect', 'turoFee', 'turoOff', 'mpg', 'gas', 'wear', 'hotel', 'mph', 'hours', 'local', 'flyRound', 'flyOne'];

  function read() {
    var o = {};
    NUM.forEach(function (k) {
      var el = $('d-' + k), v = parseFloat(el.value), bad = el.value !== '' && !(v >= (LOW[k] || 0));
      if (el.max && v > +el.max) v = +el.max;
      if (bad) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
      o[k] = el.value === '' || bad ? DEFAULTS[k] : v;
    });
    o.days = Math.max(1, Math.round(o.days)); o.people = Math.max(1, Math.round(o.people));
    ['trip', 'size', 'trailer'].forEach(function (k) { o[k] = $('d-' + k).value; });
    o.gap = $('d-gap').checked;
    return o;
  }
  function parts(list) {
    return list.filter(function (p) { return p[1] >= 0.5; }).map(function (p) { return p[0] + ' ' + usd(p[1]); }).join(', ');
  }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function after(n, yes, never) { return n ? yes.replace('{n}', plural(n, 'day')) : never; }

  function row(r, k) {
    var x = r.options[k], made, time, both = r.ways === 2 ? ' both ways' : '';
    if (k === 'ship') {
      made = parts([['truck' + both, x.truck], ['flights', x.fly], ['rental while you wait', x.gap], ['gas there', x.gas]]);
      time = 'Your car shows up ' + r.arriveDays[0] + ' to ' + r.arriveDays[1] + ' days after your pickup window opens. ' + plural(0, 'hour') + ' at the wheel.';
    } else if (k === 'drive') {
      made = parts([['gas', x.gas], ['hotels', x.hotel], ['tires and upkeep', x.wear]]);
      time = 'About ' + plural(Math.round(r.drive.hoursOne), 'hour') + ' at the wheel, or ' + plural(r.drive.daysOne, 'day') + ' on the road' + (r.ways === 2 ? ', each way.' : '.');
    } else {
      made = parts([[k === 'rent' ? 'rental' : 'Turo', x.car], ['flights', x.fly], ['gas there', x.gas]]);
      time = 'You have a car the day you land.';
    }
    var top = r.options[r.order[r.order.length - 1]].cost;
    return '<li class="' + (k === r.best ? 'is-best' : '') + '"><div class="dc-line"><strong>' + NAMES[k] + '</strong><b>' + usd(x.cost) + '</b></div>' +
      '<div class="dc-bar" aria-hidden="true"><i style="width:' + Math.max(3, Math.round(x.cost / top * 100)) + '%"></i></div>' +
      '<p>' + made + '.</p><p class="dc-time">' + time + '</p></li>';
  }

  function show() {
    var r = calc(read()), second = r.options[r.order[1]].cost - r.options[r.best].cost, t = r.tips, li = [];
    $('dc-best').textContent = NAMES[r.best] + ' is cheapest here, by about ' + usd(second) + '.';
    $('dc-rows').innerHTML = r.order.map(function (k) { return row(r, k); }).join('');
    if (t) {
      li.push('<strong>Shipping vs. a rental:</strong> ' + after(t.shipRent, 'shipping costs less once you stay {n} or more.', 'the rental stays cheaper for a whole year.'));
      li.push('<strong>Shipping vs. Turo:</strong> ' + after(t.shipTuro, 'shipping costs less once you stay {n} or more.', 'Turo stays cheaper for a whole year.'));
      li.push('<strong>Driving vs. a rental:</strong> ' + after(t.driveRent, 'driving costs less once you stay {n} or more.', 'the rental stays cheaper for a whole year.'));
      li.push('<strong>Driving vs. Turo:</strong> ' + after(t.driveTuro, 'driving costs less once you stay {n} or more.', 'Turo stays cheaper for a whole year.'));
    } else {
      li.push('<strong>Moving for good:</strong> a rental or Turo only fills in until your own car arrives, so this is shipping against driving.');
    }
    li.push('<strong>Shipping vs. driving:</strong> ' + (r.extra > 0
      ? 'shipping costs about ' + usd(r.extra) + ' more and saves about ' + plural(Math.round(r.drive.hours), 'hour') + ' at the wheel. That works out to ' + usd(r.perHour) + ' an hour not to drive.'
      : 'shipping costs about ' + usd(-r.extra) + ' less, and you skip the drive.'));
    $('dc-tips').innerHTML = li.map(function (s) { return '<li>' + s + '</li>'; }).join('');
    $('dc-ship').textContent = r.in.quote > 0
      ? 'Using your quote of ' + usd(r.in.quote) + ' each way.'
      : 'Shipping is estimated at ' + usd(r.each) + ' each way. Published quotes for this kind of trip run about ' + usd(r.shipRange[0]) + ' to ' + usd(r.shipRange[1]) + '. Put in your own quote for a real answer.';
  }
  var told = false;
  function changed() {
    show();
    if (!told && root.gtag) { told = true; root.gtag('event', 'ship_car_decider', { page_path: root.location.pathname }); }
  }
  box.addEventListener('input', changed);
  box.addEventListener('change', changed);
  $('d-reset').addEventListener('click', function () {
    box.querySelectorAll('input,select').forEach(function (el) {
      if (el.type === 'checkbox') el.checked = el.defaultChecked;
      else if (el.tagName === 'SELECT') { el.selectedIndex = 0; } else el.value = el.defaultValue;
    });
    changed();
  });
  show();
})(typeof window !== 'undefined' ? window : globalThis);
