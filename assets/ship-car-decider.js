// Ship, rent, Turo or drive: the decider on /blog/ship-your-car-or-rent-turo-or-drive.html
// calc() is plain maths with no page access, so scripts/tests/ship-car-decider.test.mjs can check it.
// Every default below is explained, with its source, in the article's "What the calculator assumes" list.
(function (root) {
  // Open trailer, a sedan, door to door, by miles (FreightWaves, December 22, 2026): middle, low and high of its range.
  var SHIP = [[500, 720, 540, 900], [1000, 1100, 700, 1500], [2500, 2025, 1050, 3000]];
  // Miles, days on the truck, then days from booking to delivery (FreightWaves route table, December 10, 2026).
  var TRANSIT = [[500, 1, 4, 2, 7], [1000, 2, 7, 3, 10], [1500, 2, 8, 5, 13], [2000, 3, 11, 6, 16], [Infinity, 7, 15, 10, 20]];
  var SUV = 150, ENCLOSED = 1.5, MONTH = 30, MAX_DAYS = 365;
  var DEFAULTS = {
    miles: 2500, days: 30, trip: 'round', people: 1, size: 'sedan', trailer: 'open', quote: 0, gap: true, pay: 0,
    buy: 10000, buyFees: 8, buyLoss: 10, buyIns: 100,
    rent: 68, turo: 50, protect: 10, turoFee: 15, turoOff: 45, turoQ: 0,
    mpg: 25.6, gas: 3.33, wear: 11, hotel: 113, food: 34, tolls: 0, mph: 60, hours: 9, local: 30, fly: 312, air: 0
  };
  var MPG = { sedan: 25.6, suv: 18.5 }; // US averages on the road, not new cars (FHWA 2024, from the Energy Department)
  // US average fare each way when none is listed for two cities: $312 one way, or half of a $549 round trip (BTS, April to June 2026).
  function usFare(trip) { return trip === 'one' ? 312 : 275; }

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
    if (o.turoQ > 0) return o.turoQ * n / o.days; // a price the reader found for the whole stay
    var long = n >= MONTH; // Turo drops the trip fee in most places and halves protection on monthly trips
    var car = o.turo * n * (long ? 1 - o.turoOff / 100 : 1);
    return car + (long ? 0 : car * o.turoFee / 100) + o.protect * n * (long ? 0.5 : 1);
  }
  // Buy a used car there and sell it after: what you lose on the sale, plus tax and title, plus insurance.
  function buyCost(o, n) { return o.buy * (o.buyFees + o.buyLoss) / 100 + o.buyIns * n / MONTH; }
  // The two cities decide the miles, the fare and the local prices. 0 means we have no number for that one.
  function route(from, to) {
    var d = root.McShipCarData, a = Math.max(from, to), b = Math.min(from, to);
    if (!d || !(b >= 0) || a === b || !d.cities[a]) return null;
    return { from: d.cities[from][0], to: d.cities[to][0], miles: d.miles[a][b], fly: d.fares[a][b], rent: d.cities[to][1], turo: d.cities[to][2] };
  }
  // Any US town: [name, longitude, latitude]. Its airport is the closest listed city, and its miles are scaled from that city's.
  function crow(a, b) { // straight line, miles
    var r = Math.PI / 180, x = Math.sin((b[1] - a[1]) * r / 2), y = Math.sin((b[0] - a[0]) * r / 2);
    return 7918 * Math.asin(Math.sqrt(x * x + Math.cos(a[1] * r) * Math.cos(b[1] * r) * y * y));
  }
  function place(name, x, y) {
    var d = root.McShipCarData, best = d.cities.findIndex(function (c) { return c[0] === name; }), off = Infinity, i, m;
    if (best >= 0) return { name: name, hub: best, off: 0, at: d.at[best] };
    for (i = 0; i < d.at.length; i++) { m = crow([x, y], d.at[i]); if (m < off) { off = m; best = i; } }
    return { name: name, hub: best, off: Math.round(off * 1.22), at: [x, y] };
  }
  function between(a, b) {
    if (!a || !b || a.name === b.name) return null;
    var d = root.McShipCarData, w = route(a.hub, b.hub), line = crow(a.at, b.at), hubs = w ? crow(d.at[a.hub], d.at[b.hub]) : 0, k = 1.22;
    if (hubs > 150) k = Math.min(1.5, Math.max(1.1, w.miles / hubs));
    return { from: a.name, to: b.name, fromHub: d.cities[a.hub][0], toHub: d.cities[b.hub][0], town: !!(a.off || b.off), miles: w && !a.off && !b.off ? w.miles : Math.max(1, Math.round(line * k)),
      fly: w ? w.fly : 0, rent: d.cities[b.hub][1], turo: d.cities[b.hub][2], air: a.off + b.off };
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
    var fly = o.fly * ways * o.people; // the fare is one way, per person
    var perMile = o.gas / o.mpg, air = o.air * ways * perMile; // air: gas to and from airports, for every choice but driving
    var localGas = ways === 2 ? o.local * o.days * perMile : 0;
    var pay = ways === 2 ? o.pay * o.days / MONTH : 0; // owed whichever you pick, so it is in every total
    var gapDays = (t[1] + t[2]) / 2;
    function gap(n) { return o.gap ? Math.min(gapDays, ways === 2 ? n : gapDays) * o.rent : 0; }
    var hoursOne = o.miles / o.mph, daysOne = Math.max(1, Math.ceil(hoursOne / o.hours - 0.001));
    var roadGas = o.miles * perMile * ways, wear = o.miles * o.wear / 100 * ways;
    var hotel = (daysOne - 1) * o.hotel * ways * Math.ceil(o.people / 4);
    var food = daysOne * ways * o.food * o.people, tolls = o.tolls * ways;
    var driveFixed = roadGas + wear + hotel + food + tolls;
    function shipFixed(n) { return each * ways + gap(n) + fly + air; }
    var opt = {
      ship: { cost: shipFixed(o.days) + localGas + pay, pay: pay, truck: each * ways, gap: gap(o.days), fly: fly, air: air, gas: localGas },
      drive: { cost: driveFixed + localGas + pay, pay: pay, gas: roadGas, local: localGas, wear: wear, hotel: hotel, food: food, tolls: tolls }
    };
    if (ways === 2) {
      opt.rent = { cost: rentCost(o, o.days) + fly + air + localGas + pay, pay: pay, car: rentCost(o, o.days), fly: fly, air: air, gas: localGas };
      opt.turo = { cost: turoCost(o, o.days) + fly + air + localGas + pay, pay: pay, car: turoCost(o, o.days), fly: fly, air: air, gas: localGas };
      opt.buy = { cost: buyCost(o, o.days) + fly + air + localGas + pay, pay: pay, lose: o.buy * o.buyLoss / 100, fees: o.buy * o.buyFees / 100, ins: o.buyIns * o.days / MONTH, fly: fly, air: air, gas: localGas };
    }
    var order = Object.keys(opt).sort(function (a, b) { return opt[a].cost - opt[b].cost; });
    var extra = opt.ship.cost - opt.drive.cost, hours = hoursOne * ways;
    return {
      in: o, ways: ways, each: each, options: opt, order: order, best: order[0],
      shipRange: [shipOne(o, 2), shipOne(o, 3)],
      truckDays: [t[1], t[2]], arriveDays: [t[3], t[4]], nights: (daysOne - 1) * ways * Math.ceil(o.people / 4), gapDays: gapDays,
      drive: { hours: hours, hoursOne: hoursOne, daysOne: daysOne, days: daysOne * ways },
      extra: extra, perHour: extra > 0 ? extra / hours : 0,
      tips: ways === 2 ? {
        shipRent: tip(shipFixed, function (n) { return rentCost(o, n) + fly + air; }),
        shipTuro: tip(shipFixed, function (n) { return turoCost(o, n) + fly + air; }),
        driveRent: tip(function () { return driveFixed; }, function (n) { return rentCost(o, n) + fly + air; }),
        driveTuro: tip(function () { return driveFixed; }, function (n) { return turoCost(o, n) + fly + air; })
      } : null
    };
  }
  root.McShipCar = { calc: calc, route: route, place: place, between: between, usFare: usFare, MPG: MPG, DEFAULTS: DEFAULTS };

  var doc = root.document, box = doc && doc.getElementById('decider');
  if (!box) return;
  var $ = function (id) { return doc.getElementById(id); };
  var usd = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
  var NAMES = { ship: 'Ship your car', rent: 'Fly and rent a car', turo: 'Fly and use Turo', drive: 'Drive your car', buy: 'Fly and buy a used car' };
  var NUM = ['days', 'people', 'pay', 'quote', 'rent', 'turo', 'protect', 'turoFee', 'turoOff', 'buy', 'buyFees', 'buyLoss', 'buyIns', 'mpg', 'gas', 'wear', 'hotel', 'food', 'tolls', 'mph', 'hours', 'local', 'fly', 'air', 'turoQ'];
  var typed = {}; // prices the reader changed stay put when the cities change

  // Type a town, pick it from the list. Names load by first letter, so nobody downloads the whole country.
  var picked = {}, towns = {};
  function plain(s) { return s.toLowerCase().replace(/[.'’]/g, '').replace(/\bsaint\b/g, 'st').replace(/\bfort\b/g, 'ft').replace(/[\s,/-]+/g, ' ').trim(); }
  function load(l) {
    return towns[l] || (towns[l] = fetch('/assets/towns/' + l + '.txt?v=20270101-1').then(function (r) { if (!r.ok) throw r.status; return r.text(); }).then(function (t) {
      return t.trim().split('\n').map(function (x) { x = x.split('|'); var n = x[0] + ', ' + x[1]; return { n: n, k: plain(n), t: plain(x[0]), x: +x[2], y: +x[3] }; });
    }).catch(function () { delete towns[l]; return []; }));
  }
  function find(q) {
    var k = plain(q), l = /^[a-z]/.test(k) ? k[0] : 'z', big = root.McShipCarData.cities.map(function (c) { return { n: c[0], k: plain(c[0]) }; }).filter(function (c) { return (' ' + c.k).indexOf(' ' + k) >= 0; });
    return load(l).then(function (all) {
      var seen = {}, exact = [], rest = [];
      big.forEach(function (c) { seen[c.k] = 1; });
      all.forEach(function (c) { if (c.k.indexOf(k) === 0 && !seen[c.k]) (c.t === k || c.k === k ? exact : rest).push(c); });
      return big.concat(exact, rest).slice(0, 8);
    });
  }
  ['from', 'to'].forEach(function (side) {
    var el = $('d-' + side), list = $('d-' + side + '-list'), opts = [], at = -1, turn = 0;
    function close() { list.hidden = true; el.setAttribute('aria-expanded', 'false'); el.removeAttribute('aria-activedescendant'); at = -1; }
    function choose(c) { turn++; picked[side] = place(c.n, c.x, c.y); el.value = c.n; close(); show(); }
    function mark(i) {
      at = i; [].forEach.call(list.children, function (li, j) { li.setAttribute('aria-selected', j === i ? 'true' : 'false'); });
      if (i >= 0) { el.setAttribute('aria-activedescendant', list.children[i].id); list.children[i].scrollIntoView({ block: 'nearest' }); }
    }
    el.addEventListener('input', function () {
      var q = el.value, mine = ++turn;
      if (picked[side]) { picked[side] = null; show(); }
      if (plain(q).length < 2) { opts = []; return close(); }
      find(q).then(function (r) {
        if (mine !== turn) return;
        opts = r; list.innerHTML = '';
        r.forEach(function (c, i) { var li = doc.createElement('li'); li.id = list.id + '-' + i; li.setAttribute('role', 'option'); li.textContent = c.n; list.appendChild(li); });
        if (!r.length) { var none = doc.createElement('li'); none.className = 'dc-none'; none.textContent = 'No match. Try the closest bigger town.'; list.appendChild(none); }
        list.hidden = false; el.setAttribute('aria-expanded', 'true'); at = -1;
      });
    });
    el.addEventListener('keydown', function (e) {
      if (list.hidden) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (opts.length) mark((at + (e.key === 'ArrowDown' ? 1 : at < 0 ? 0 : -1) + opts.length) % opts.length); }
      else if (e.key === 'Enter' && opts.length) { e.preventDefault(); choose(opts[Math.max(0, at)]); }
      else if (e.key === 'Escape') close();
    });
    list.addEventListener('mousedown', function (e) { e.preventDefault(); });
    list.addEventListener('click', function (e) { var i = [].indexOf.call(list.children, e.target); if (opts[i]) choose(opts[i]); });
    el.addEventListener('blur', function () { // typed a full name and moved on
      var k = plain(el.value), hit = !picked[side] && opts.filter(function (c) { return c.k === k; })[0];
      if (hit) choose(hit); else close();
    });
  });

  function read(w) {
    var o = { miles: w.miles };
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
  function plural(n, w) { return n.toLocaleString('en-US') + ' ' + w + (n === 1 ? '' : 's'); }
  function bill(list) {
    return '<ul class="dc-bill">' + list.filter(function (p) { return p[1] >= 0.5; }).map(function (p) { return '<li><span>' + p[0] + '</span><span>' + usd(p[1]) + '</span></li>'; }).join('') + '</ul>';
  }
  function row(r, k) {
    var x = r.options[k], two = r.ways === 2, list, time, i = r.in, rides = r.ways * i.people;
    var c2 = function (n) { return '$' + n.toFixed(2); }, n0 = function (n) { return Math.round(n).toLocaleString('en-US'); };
    var flights = ['Flights, ' + plural(rides, 'ticket') + ' at ' + usd(i.fly), x.fly];
    if (k === 'ship') {
      list = [[two ? 'Truck, 2 trips at ' + usd(r.each) : 'Truck', x.truck], flights, ['Rental until your car arrives', x.gap]];
      time = (i.quote > 0 ? '' : 'Quotes run about ' + usd(r.shipRange[0]) + ' to ' + usd(r.shipRange[1]) + ' each way at this distance. We used the middle. ') + 'Your car usually arrives ' + r.arriveDays[0] + ' to ' + r.arriveDays[1] + ' days after you book.';
    } else if (k === 'drive') {
      list = [['Gas for the drive, ' + n0(i.miles * r.ways) + ' miles at ' + i.mpg + ' mpg and ' + c2(i.gas), x.gas], ['Hotels, ' + plural(r.nights, 'night') + ' at ' + usd(i.hotel), x.hotel],
        ['Food, ' + plural(r.drive.days, 'day') + ' at ' + usd(i.food * i.people), x.food], ['Tires and upkeep, ' + i.wear + '¢ a mile', x.wear], ['Tolls', x.tolls], ['Gas while you’re there', x.local]];
      time = 'About ' + plural(Math.round(r.drive.hoursOne), 'hour') + ' on the road' + (two ? ' each way' : '') + ' with stops, over ' + plural(r.drive.daysOne, 'day') + '.';
    } else if (k === 'buy') {
      list = [['Lost when you sell it', x.lose], ['Tax, title and registration', x.fees], ['Insurance', x.ins], flights];
      time = 'You need ' + usd(r.in.buy) + ' up front. You get most of it back if the car sells for what we guessed.';
    } else {
      list = [[k === 'turo' && i.turoQ > 0 ? 'Turo car, the price you found' : k === 'rent' ? 'Rental car, ' + plural(i.days, 'day') + ' at ' + usd(i.rent) : 'Turo car, ' + plural(i.days, 'day') + ' at ' + usd(i.turo) + (i.days >= MONTH ? (i.turoOff > 0 ? ' less ' + i.turoOff + '%' : '') : ' plus a ' + i.turoFee + '% fee') + ', plus protection', x.car], flights];
      time = k === 'rent' && r.in.days >= MONTH ? 'Ask about a monthly price. It can be lower than this.' : '';
    }
    if (k === 'turo' && !(i.turoQ > 0) && i.days >= MONTH && i.turoOff > 0) time = 'This counts ' + i.turoOff + '% off for a month or more, which Turo suggests to owners. The owner decides.';
    if (k !== 'drive') list.push(['Gas to and from airports, ' + n0(i.air * r.ways) + ' miles', x.air], ['Gas while you’re there', x.gas]);
    list.push(['Your car payment', x.pay]);
    return '<li class="' + (k === r.best ? 'is-best' : '') + '"><details' + (k === r.best ? ' open' : '') + '><summary><strong>' + NAMES[k] + '</strong><b>' + usd(x.cost) + '</b></summary>' + bill(list) + (time ? '<p>' + time + '</p>' : '') + '</details></li>';
  }
  function fill(w) { // local prices for the two cities go in the boxes, where they can be changed
    [['fly', w.fly], ['rent', w.rent], ['turo', w.turo]].forEach(function (p) { if (!typed[p[0]]) $('d-' + p[0]).value = p[1] || (p[0] === 'fly' ? usFare($('d-trip').value) : DEFAULTS[p[0]]); });
    if (!typed.air) $('d-air').value = w.air;
    if (!typed.mpg) $('d-mpg').value = MPG[$('d-size').value];
  }
  function show() {
    var w = between(picked.from, picked.to), two = $('d-trip').value === 'round', road = parseFloat($('d-road').value);
    if (w && road >= 1) w.miles = Math.min(Math.round(road), 6000); // the reader's own miles, for a town that isn't listed
    ['d-days', 'd-pay', 'd-turoQ'].forEach(function (id) { $(id).parentNode.hidden = !two; });
    $('dc-out').hidden = !w;
    var same = picked.from && picked.to && picked.from.name === picked.to.name;
    $('dc-miles').textContent = same ? 'Pick two different places.' : !w ? 'Pick both places to see the costs.' : 'About ' + w.miles.toLocaleString('en-US') + ' miles ' + (two ? 'each way, ' + (w.miles * 2).toLocaleString('en-US') + ' round trip.' : 'one way.');
    if (!w) return;
    fill(w);
    var r = calc(read(w)), best = r.options[r.best].cost, li = [], t = r.tips, to = w.toHub.split(/[,/]/)[0];
    $('dc-best').textContent = NAMES[r.best] + ' is the lowest at about ' + usd(best) + '.';
    $('dc-rows').innerHTML = r.order.map(function (k) { return row(r, k); }).join('');
    if (t && t.shipRent > 1) li.push('Shipping costs less than renting once you stay ' + plural(t.shipRent, 'day') + '.');
    if (t && t.driveRent > 1) li.push('Driving costs less than renting once you stay ' + plural(t.driveRent, 'day') + '.');
    li.push(r.extra > 0 ? 'Shipping costs about ' + usd(r.extra) + ' more than driving, and saves you about ' + plural(Math.round(r.drive.hours), 'hour') + ' of driving.' : 'Shipping costs about ' + usd(-r.extra) + ' less than driving.');
    $('dc-tips').innerHTML = li.map(function (x) { return '<li>' + x + '</li>'; }).join('');
    var yours = function (k, local, us) { return typed[k] ? 'your number' : local || us; };
    $('dc-from').innerHTML = '<li>Flight, ' + usd(r.in.fly) + ' one way, ' + yours('fly', w.fly && 'the average from ' + w.fromHub + ' to ' + w.toHub, 'the US average, since we have no fare from ' + w.fromHub + ' to ' + w.toHub) + '.</li>' + (two
      ? '<li>Rental, ' + usd(r.in.rent) + ' a day, ' + yours('rent', w.rent && 'the average for ' + to, 'the US average, since we have none for ' + to) + '.</li>' +
        (r.in.turoQ > 0 ? '<li>Turo, ' + usd(r.in.turoQ) + ' for your stay, your number' : '<li>Turo, ' + usd(r.in.turo) + ' a day, ' + yours('turo', w.turo && 'the middle price in ' + to, 'a US middle price, since we have none for ' + to)) + '.</li>' : '') +
      '<li>Shipping, ' + usd(r.each) + ' each way, ' + (r.in.quote > 0 ? 'your quote' : 'our estimate for this distance') + '.</li>';
  }
  var told = false;
  function changed(e) {
    var k = e && e.target && e.target.id ? e.target.id.slice(2) : '';
    if (k === 'fly' || k === 'rent' || k === 'turo' || k === 'mpg' || k === 'air') typed[k] = e.target.value !== '';
    show();
    if (!told && root.gtag && !$('dc-out').hidden) { told = true; root.gtag('event', 'ship_car_decider', { page_path: root.location.pathname }); }
  }
  box.addEventListener('input', changed);
  $('d-reset').addEventListener('click', function () {
    typed = {}; picked = {};
    box.querySelectorAll('input,select').forEach(function (el) {
      if (el.type === 'checkbox') el.checked = el.defaultChecked;
      else if (el.tagName === 'SELECT') { el.selectedIndex = 0; } else el.value = el.defaultValue;
    });
    show();
  });
  show();
})(typeof window !== 'undefined' ? window : globalThis);
