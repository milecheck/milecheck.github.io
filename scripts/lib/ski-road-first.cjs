// Ski pages list the road to the ski area first (2026-12-31).
//
// A ski page lists reports on its own access roads, and on any road within 15 miles. Closures sorted first wherever they
// were, so June Mountain opened with "Closed" for Tioga Pass, and the storm closure on US-395 was fifth. Reports on a road
// that is not the way there now come after the ones that are. Nothing is taken off the list: a closure also stays when it
// falls past the 30 rows the list shows.
//
// WAY holds the road numbers on the way: the page's access roads, plus every road its own "how to get there" line names
// (Waterville Valley matches on I-93, but the line also says NH-49). In doubt a report counts as the way there and keeps
// its place: no road name, a name with no number in it, or a page with an access road that has no number (Alaska).
function wayOf(routes, line) {
  const nums = (x) => String(x || '').match(/\d+/g) || [];
  if (routes.some((r) => !nums(r).length)) return [];
  const text = String(line || '').replace(/<[^>]+>/g, ' ').replace(/\bexits? \d+/gi, ' ').replace(/\b\d+ (miles?|mi|km)\b/gi, ' ');
  return [...new Set([...routes.flatMap(nums), ...nums(text)])];
}
const wayJs = (routes, line) => `// Roads on the way to the ski area, for the order of the list (scripts/lib/ski-road-first.cjs). In doubt, offWay is 0.
var WAY=${JSON.stringify(wayOf(routes, line))};
function offWay(route){var n=String(route||'').match(/\\d+/g);return !WAY.length||!n||n.some(function(x){return WAY.indexOf(x)>=0;})?0:1;}`;
const SORT_OLD = 'return (a.future-b.future)||order[a.k]-order[b.k]||';
const SORT_NEW = 'return (a.future-b.future)||offWay(a.route)-offWay(b.route)||order[a.k]-order[b.k]||';
const ROWS_OLD = 'list.slice(0,30).map(function(a,i){var dates';
const ROWS_NEW = "list.map(function(a,i){if(i>29&&(a.k!=='closure'||a.future))return '';var dates";
module.exports = { wayOf, wayJs, SORT_OLD, SORT_NEW, ROWS_OLD, ROWS_NEW };
