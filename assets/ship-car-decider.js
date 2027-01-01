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
    rent: 68, turo: 50, protect: 10, turoFee: 15, turoOff: 45,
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
  root.McShipCar = { calc: calc, route: route, usFare: usFare, MPG: MPG, DEFAULTS: DEFAULTS };

  var doc = root.document, box = doc && doc.getElementById('decider');
  if (!box) return;
  var $ = function (id) { return doc.getElementById(id); };
  var usd = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
  var NAMES = { ship: 'Ship your car', rent: 'Fly and rent a car', turo: 'Fly and use Turo', drive: 'Drive your car', buy: 'Fly and buy a used car' };
  var NUM = ['days', 'people', 'pay', 'quote', 'rent', 'turo', 'protect', 'turoFee', 'turoOff', 'buy', 'buyFees', 'buyLoss', 'buyIns', 'mpg', 'gas', 'wear', 'hotel', 'food', 'tolls', 'mph', 'hours', 'local', 'fly', 'air'];
  var typed = {}; // prices the reader changed stay put when the cities change

  (root.McShipCarData ? root.McShipCarData.cities : []).forEach(function (c, i) {
    ['d-from', 'd-to'].forEach(function (id) { var o = doc.createElement('option'); o.value = i; o.textContent = c[0]; $(id).appendChild(o); });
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
      list = [[k === 'rent' ? 'Rental car, ' + plural(i.days, 'day') + ' at ' + usd(i.rent) : 'Turo car, ' + plural(i.days, 'day') + ' at ' + usd(i.turo) + (i.days >= MONTH ? (i.turoOff > 0 ? ' less ' + i.turoOff + '%' : '') : ' plus a ' + i.turoFee + '% fee') + ', plus protection', x.car], flights];
      time = k === 'rent' && r.in.days >= MONTH ? 'Ask about a monthly price. It can be lower than this.' : '';
    }
    if (k === 'turo' && i.days >= MONTH && i.turoOff > 0) time = 'This counts ' + i.turoOff + '% off for a month or more, which Turo suggests to owners. The owner decides.';
    if (k !== 'drive') list.push(['Gas to and from airports, ' + n0(i.air * r.ways) + ' miles', x.air], ['Gas while you’re there', x.gas]);
    list.push(['Your car payment', x.pay]);
    return '<li class="' + (k === r.best ? 'is-best' : '') + '"><details' + (k === r.best ? ' open' : '') + '><summary><strong>' + NAMES[k] + '</strong><b>' + usd(x.cost) + '</b></summary>' + bill(list) + (time ? '<p>' + time + '</p>' : '') + '</details></li>';
  }
  function fill(w) { // local prices for the two cities go in the boxes, where they can be changed
    [['fly', w.fly], ['rent', w.rent], ['turo', w.turo]].forEach(function (p) { if (!typed[p[0]]) $('d-' + p[0]).value = p[1] || (p[0] === 'fly' ? usFare($('d-trip').value) : DEFAULTS[p[0]]); });
    if (!typed.mpg) $('d-mpg').value = MPG[$('d-size').value];
  }
  function show() {
    var w = route(parseInt($('d-from').value, 10), parseInt($('d-to').value, 10)), two = $('d-trip').value === 'round', road = parseFloat($('d-road').value);
    if (w && road >= 1) w.miles = Math.min(Math.round(road), 6000); // the reader's own miles, for a town that isn't listed
    ['d-days', 'd-pay'].forEach(function (id) { $(id).parentNode.hidden = !two; });
    $('dc-out').hidden = !w;
    var same = $('d-from').value !== '' && $('d-from').value === $('d-to').value;
    $('dc-miles').textContent = same ? 'Pick two different cities.' : !w ? 'Pick both cities to see the costs.' : 'About ' + w.miles.toLocaleString('en-US') + ' miles ' + (two ? 'each way, ' + (w.miles * 2).toLocaleString('en-US') + ' round trip.' : 'one way.');
    if (!w) return;
    fill(w);
    var r = calc(read(w)), best = r.options[r.best].cost, li = [], t = r.tips, to = w.to.split(/[,/]/)[0];
    $('dc-best').textContent = NAMES[r.best] + ' is the lowest at about ' + usd(best) + '.';
    $('dc-rows').innerHTML = r.order.map(function (k) { return row(r, k); }).join('');
    if (t && t.shipRent > 1) li.push('Shipping costs less than renting once you stay ' + plural(t.shipRent, 'day') + '.');
    if (t && t.driveRent > 1) li.push('Driving costs less than renting once you stay ' + plural(t.driveRent, 'day') + '.');
    li.push(r.extra > 0 ? 'Shipping costs about ' + usd(r.extra) + ' more than driving, and saves you about ' + plural(Math.round(r.drive.hours), 'hour') + ' of driving.' : 'Shipping costs about ' + usd(-r.extra) + ' less than driving.');
    $('dc-tips').innerHTML = li.map(function (x) { return '<li>' + x + '</li>'; }).join('');
    var yours = function (k, local, us) { return typed[k] ? 'your number' : local || us; };
    $('dc-from').innerHTML = '<li>Flight, ' + usd(r.in.fly) + ' one way, ' + yours('fly', w.fly && 'the average for these two cities', 'the US average, since none is listed for these two cities') + '.</li>' + (two
      ? '<li>Rental, ' + usd(r.in.rent) + ' a day, ' + yours('rent', w.rent && 'the average for ' + to, 'the US average, since we have none for ' + to) + '.</li>' +
        '<li>Turo, ' + usd(r.in.turo) + ' a day, ' + yours('turo', w.turo && 'the middle price in ' + to, 'a US middle price, since we have none for ' + to) + '.</li>' : '') +
      '<li>Shipping, ' + usd(r.each) + ' each way, ' + (r.in.quote > 0 ? 'your quote' : 'our estimate for this distance') + '.</li>';
  }
  var told = false;
  function changed(e) {
    var k = e && e.target && e.target.id ? e.target.id.slice(2) : '';
    if (k === 'fly' || k === 'rent' || k === 'turo' || k === 'mpg') typed[k] = e.target.value !== '';
    show();
    if (!told && root.gtag && !$('dc-out').hidden) { told = true; root.gtag('event', 'ship_car_decider', { page_path: root.location.pathname }); }
  }
  box.addEventListener('input', changed);
  $('d-reset').addEventListener('click', function () {
    typed = {};
    box.querySelectorAll('input,select').forEach(function (el) {
      if (el.type === 'checkbox') el.checked = el.defaultChecked;
      else if (el.tagName === 'SELECT') { el.selectedIndex = 0; } else el.value = el.defaultValue;
    });
    show();
  });
  show();
})(typeof window !== 'undefined' ? window : globalThis);
