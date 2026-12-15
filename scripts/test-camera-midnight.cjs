const assert = require('node:assert/strict');
const source = require('node:fs').readFileSync(require.resolve('../assets/camera-pilot.js'),'utf8');
const {day,nextMidnight}=new Function(source.slice(source.indexOf('  const eastern ='),source.indexOf('  let start ='))+'return {day,nextMidnight};')();
for(const [start,end] of [
 ['2026-12-15T05:00Z','2026-12-16T05:00Z'],
 ['2026-07-15T04:00Z','2026-07-16T04:00Z'],
 ['2026-03-08T05:00Z','2026-03-09T04:00Z'],
 ['2026-11-01T04:00Z','2026-11-02T05:00Z']
]){
 const a=Date.parse(start),b=Date.parse(end);
 assert.equal(nextMidnight(a),b);
 assert.equal(day(a),day(b-1));
 assert.notEqual(day(a),day(b));
}
