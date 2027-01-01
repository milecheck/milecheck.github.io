const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const S=require('./street-line.js'),core=require('./nearby-mile-marker.js');
const st=(n,...pts)=>({p:{k:'st',n},pts}),hw=(...pts)=>({p:{c:'us'},pts}),bl=(n,r,...pts)=>({p:{n,r},pts}),o={accuracy:10,post:null};
// Main St runs east-west 5 m north of the reader. 1st is 60 m west, 2nd 60 m east, 3rd 160 m east.
const grid=[st('Main St',[-300,5],[300,5]),st('1st St',[-60,-200],[-60,200]),st('2nd St',[60,-200],[60,200]),st('3rd St',[160,-200],[160,200])];
test('names the street, its block and the two closest cross streets',()=>{
  const r=S.pick(grid,[],[bl('Main St','300-398',[-60,5],[60,5])],o);
  assert.deepEqual(S.words(r),{road:'300 block of Main St',cross:'between 1st St and 2nd St'});
});
test('leaves out a block number it cannot be sure of',()=>{
  for(const b of [bl('Main St','10-98',[-60,5],[60,5]),bl('Main St','300-598',[-60,5],[60,5]),bl('Oak St','300-398',[-60,5],[60,5]),bl('Main St','300-398',[200,5],[300,5])])assert.equal(S.pick(grid,[],[b],o).block,null);
});
test('at a corner gives one cross street, and with no corner gives none',()=>{
  assert.equal(S.words(S.pick([st('Main St',[-300,5],[300,5]),st('1st St',[8,-200],[8,200])],[],[],o)).cross,'near 1st St');
  assert.equal(S.words(S.pick([grid[0]],[],[],o)).cross,'');
});
test('a highway corner is left out, never replaced by the corner past it',()=>{
  assert.equal(S.words(S.pick(grid,[hw([90,-200],[90,200])],[],o)).cross,'between 1st St and 2nd St');
  const noSecond=grid.filter(l=>l.p.n!=='2nd St');assert.equal(S.words(S.pick(noSecond,[hw([90,-200],[90,200])],[],o)).cross,'near 1st St');
});
test('on or beside a highway, near a post, on a ramp or with a loose fix there is no street answer',()=>{
  assert.equal(S.pick(grid,[hw([-300,30],[300,30])],[],o),null);
  assert.equal(S.pick(grid,[],[],{accuracy:10,post:50}),null);
  assert.equal(S.pick(grid.concat({p:{k:'ramp',n:''},pts:[[-50,1],[50,1]]}),[],[],o),null);
  assert.equal(S.pick(grid,[],[],{accuracy:100,post:null}),null);
  for(const n of ['State Hwy 7','US Hwy 30','I- 84'])assert.equal(S.pick([st(n,[-300,5],[300,5])],[],[],o),null);
  assert.equal(S.pick([st('Main St',[-300,90],[300,90])],[],[],o),null);
});
// Page behavior, with a stand-in street lookup.
function page(answer){
  const nodes={},calls=[],req=[];const cl=()=>{const s=new Set();return {add:c=>s.add(c),remove:c=>s.delete(c),contains:c=>s.has(c)};};
  const el=()=>({hidden:true,textContent:'',disabled:false,children:[],h:{},setAttribute(){},getAttribute(){},addEventListener(n,f){this.h[n]=f;},appendChild(c){this.children.push(c);},replaceChildren(){this.children=[];},classList:cl()});
  const document={body:{classList:cl()},getElementById:i=>nodes[i]||(nodes[i]=el()),createElement:el,addEventListener(){}};
  document.getElementById('marker-states').textContent=JSON.stringify([{code:'OR',name:'Oregon',slug:'oregon',cameras:true}]);
  let gps;const window={document,NearbyMileMarker:core,StreetLine:{words:S.words,lookup:(f,p,m)=>{calls.push(m);return answer();}},MCRoutes:{STATE_BOUNDS:{OR:{minLat:42,maxLat:46.29,minLon:-124.57,maxLon:-116.46}},formatRouteName:r=>r},navigator:{geolocation:{getCurrentPosition(s){gps=s;}}},fetch(u){req.push(u);return Promise.resolve({ok:true,json:async()=>[{route:'I-84',lat:44,lon:-120,milepost:10},{route:'I-84',lat:44.0145,lon:-120,milepost:11}]});}};
  vm.runInNewContext(fs.readFileSync(require.resolve('./where-am-i.js'),'utf8'),{window,URLSearchParams,setTimeout:()=>1,clearTimeout(){}});
  return {nodes,calls,req,async at(c){nodes.locate.h.click();gps({coords:{accuracy:10,...c}});for(let i=0;i<4;i++)await new Promise(r=>setImmediate(r));}};
}
const side={latitude:44.003,longitude:-120.006},street=async()=>({street:'Main St',block:300,cross:['1st St','2nd St']});
test('off the highway the page shows the street, and the button brings the mile marker back',async()=>{
  const p=page(street);await p.at(side);
  assert.equal(p.nodes['street-result'].hidden,false);assert.equal(p.nodes['marker-result'].hidden,true);assert.equal(p.nodes['street-road'].textContent,'300 block of Main St');assert.match(p.nodes['street-near'].textContent,/I-84, about/);
  p.nodes['street-marker'].h.click();assert.equal(p.nodes['street-result'].hidden,true);assert.equal(p.nodes['marker-result'].hidden,false);
  await p.at(side);assert.equal(p.nodes['marker-result'].hidden,true);
  assert.ok(p.req.every(u=>!/44\.0|120/.test(u)));
});
test('by a post, between two posts, or at road speed the page never asks for a street',async()=>{
  for(const c of [{latitude:44,longitude:-120},{latitude:44.007,longitude:-120},{...side,speed:28}]){const p=page(street);await p.at(c);assert.equal(p.calls.length,0);assert.equal(p.nodes['marker-result'].hidden,false);}
});
test('no street, or a failed lookup, leaves the mile marker answer',async()=>{
  for(const a of [async()=>null,async()=>{throw Error('tile');}]){const p=page(a);await p.at(side);assert.equal(p.nodes['marker-result'].hidden,false);assert.equal(p.nodes['street-result'].hidden,true);}
});
