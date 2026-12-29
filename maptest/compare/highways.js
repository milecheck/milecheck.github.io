/* Highway identity for Map A (our own base map).
   1. Route shields repeat along each interstate, US and state route at every zoom.
   2. A "You are looking at" chip names the highway under the map centre.
   3. Mile markers read "MP 63", and the first marker on the screen carries the route shield.
   Map B (Esri base) only gets the "MP 63" labels, because that layer is ours. Remove this file and its script tag to remove the feature. */
(function(){
var CLS={interstate:'i',us:'u',state:'s'},RANK={interstate:0,us:1,state:2};
var css=document.createElement('style');
css.textContent='.hw-chip{position:absolute;z-index:3;top:8px;left:228px;max-width:calc(100% - 238px);display:none;align-items:center;gap:8px;min-height:44px;padding:5px 12px 5px 7px;border:1px solid rgba(0,0,0,.25);border-radius:22px;background:rgba(255,255,255,.96);color:#1b2620;font:600 14px/1.25 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;text-align:left;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.3)}'+
'.hw-chip.on{display:flex}.hw-chip small{display:block;font-weight:500;font-size:12px;color:#4a5a52}.hw-chip .hw-t{min-width:0;overflow:hidden}.hw-chip .hw-t>*{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
'.hw-chip:focus-visible{outline:3px solid #1d4ed8;outline-offset:2px}'+
'.hw-sh{display:inline-flex;flex:none;align-items:center;justify-content:center;min-width:34px;height:30px;padding:0 6px;box-sizing:border-box;font:800 13px/1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;white-space:nowrap}'+
'.hw-sh.i{background:#2f5fa8;color:#fff;border:2px solid #fff;border-radius:8px 8px 12px 12px;box-shadow:0 0 0 1.5px #1b1b16}'+
'.hw-sh.u{background:#fff;color:#1b1b16;border:2px solid #1b1b16;border-radius:4px}'+
'.hw-sh.s{background:#fff6d6;color:#1b1b16;border:2px solid #1b1b16;border-radius:15px}'+
'.hw-mkr{pointer-events:none}.hw-mkr .hw-sh{height:22px;min-width:28px;font-size:11px;box-shadow:0 0 0 2px rgba(255,255,255,.9)}'+
'.hw-mkr .hw-sh.i{box-shadow:0 0 0 1.5px #1b1b16,0 0 0 3.5px rgba(255,255,255,.9)}'+
'@media(max-width:760px){.hw-chip{font-size:13px;min-height:44px;left:184px;max-width:calc(100% - 192px);padding-right:9px}}';
document.head.appendChild(css);

function num(s){var m=/(\d+)/.exec(s||'');return m?m[1]:''}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function shield(ref,c){return '<span class="hw-sh '+(CLS[c]||'s')+'">'+esc(ref)+'</span>'}
function rad(d){return d*Math.PI/180}
// Local flat-earth distance in metres from point p to segment a-b (all [lng,lat]). Returns [metres, nearest point].
function seg(p,a,b){var k=Math.cos(rad(p[1])),X=function(q){return[(q[0]-p[0])*111320*k,(q[1]-p[1])*110540]},A=X(a),B=X(b),dx=B[0]-A[0],dy=B[1]-A[1],L=dx*dx+dy*dy,t=L?Math.max(0,Math.min(1,-(A[0]*dx+A[1]*dy)/L)):0,x=A[0]+t*dx,y=A[1]+t*dy;return[Math.sqrt(x*x+y*y),[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]]}
function nearestOnLines(p,g){var best=[1e12,null],ls=g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[];ls.forEach(function(l){for(var i=1;i<l.length;i++){var r=seg(p,l[i-1],l[i]);if(r[0]<best[0])best=r}});return best}
var FMP=['FM ','RM ','RR '],FMRE=/^(FM|RM|RR) \d+$/;
var GENERIC=/^(\d+ Highway|State Rte|US Hwy|US Highway|State (Route|Rte|Rt|Hwy|Highway)|Interstate|I-\s*\d|SR[ -]\d|Hwy \d|Highway \d|Route \d|[A-Z]{2}[ -]\d|[A-Z]{2} (Rte|Route|Rt|Hwy|Highway) \d|(State )?(Loop|Spur) \d)/i;


// Tiles carry a real name for some roads. A few well known ones are added by area where the tile only has the generic name.
var KNOWN=[['US 2',-122.2,-120.6,47.5,48.1,'Stevens Pass Highway'],['AB 1',-116.3,-115.0,51.0,51.4,'Trans-Canada Highway'],['SR 20',-121.6,-120.0,48.3,48.9,'North Cascades Highway']];
function roadName(hw){if(hw.n&&!GENERIC.test(hw.n))return hw.n;var p=hw.pt;for(var i=0;i<KNOWN.length;i++){var k=KNOWN[i];if(k[0]===hw.ref&&p[0]>=k[1]&&p[0]<=k[2]&&p[1]>=k[3]&&p[1]<=k[4])return k[5]}return ''}
function longName(hw){var n=hw.n||'';if(/^US Hwy/i.test(n))return n.replace(/^US Hwy/i,'US Highway');if(/^I-\s*\d/.test(n))return n.replace(/^I-\s*/,'Interstate ');if(/^State (Route|Rte|Rt|Hwy)/i.test(n))return n.replace(/^State (Rte|Rt|Hwy)/i,'State Route');return hw.c==='interstate'?'Interstate '+num(hw.ref):n&&n!==hw.ref?n:hw.ref}
function pick(m){
  var c=m.getCenter(),z=m.getZoom(),mpp=156543.03*Math.cos(rad(c.lat))/Math.pow(2,z),R=Math.max(200,26*mpp),p=[c.lng,c.lat],best=null,fs;
  try{fs=m.querySourceFeatures('b',{sourceLayer:'roads',filter:['any',['!=',['get','ref'],''],['in',['slice',['get','n'],0,3],['literal',FMP]]]})}catch(e){return null}
  fs.forEach(function(f){var cl=f.properties.c;if(!f.properties.ref&&FMRE.test(f.properties.n||'')){f=Object.assign({},f,{properties:{c:'state',n:'',ref:f.properties.n},geometry:f.geometry});cl='state'}if(!(cl in RANK))return;var r=nearestOnLines(p,f.geometry);if(!r[1])return;var score=r[0]-(cl==='interstate'?40:cl==='us'?20:0);if(r[0]<=R&&(!best||score<best.score))best={score:score,d:r[0],pt:r[1],ref:f.properties.ref,n:f.properties.n||'',c:cl}});
  return best}
function mileInfo(m,hw,p){
  var rn=num(hw.ref),fs;if(!rn)return{};try{fs=m.querySourceFeatures('m',{sourceLayer:'mp'})}catch(e){return{}}
  var seen={},c=[];fs.forEach(function(f){var q=f.properties;if(num(q.r)!==rn)return;var key=q.mp+'@'+f.geometry.coordinates[0].toFixed(5);if(seen[key])return;seen[key]=1;var k=Math.cos(rad(p[1])),dx=(f.geometry.coordinates[0]-p[0])*111320*k,dy=(f.geometry.coordinates[1]-p[1])*110540;c.push({mp:q.mp,d:Math.sqrt(dx*dx+dy*dy)})});
  c.sort(function(a,b){return a.d-b.d});if(!c.length||c[0].d>8000)return{};
  var a=c[0],b=c.filter(function(x){return x.mp!==a.mp&&Math.abs(x.mp-a.mp)<=1.0001})[0];
  return b?{lo:Math.min(a.mp,b.mp),hi:Math.max(a.mp,b.mp)}:{near:a.mp}}

// County names come from the boundaries layer (county label points). Names seen while panning are remembered.
var COUNTIES={};
function countyAt(m,p){
  try{m.querySourceFeatures('q',{sourceLayer:'countypt'}).forEach(function(f){if(f.properties.n)COUNTIES[f.properties.n]=f.geometry.coordinates})}catch(e){}
  var best=null,bd=1e12;Object.keys(COUNTIES).forEach(function(n){var q=COUNTIES[n],k=Math.cos(rad(p[1])),dx=(q[0]-p[0])*111320*k,dy=(q[1]-p[1])*110540,d=Math.sqrt(dx*dx+dy*dy);if(d<bd){bd=d;best=n}});
  return bd<32000?best:''}

function attach(m){
  if(m._hw)return;m._hw=1;var box=m.getContainer(),chip=document.createElement('button');chip.type='button';chip.className='hw-chip';chip.setAttribute('aria-live','polite');box.appendChild(chip);
  var cur=null,mk=null,tmr=0;
  function tune(){
    if(!m.getLayer('ref'))return;
    // Shields repeat every ~300 px at every zoom and sit above lane-count labels, below camera, closure and clearance icons.
    m.setLayerZoomRange('ref',7.5,24);
    m.setLayoutProperty('ref','symbol-spacing',['interpolate',['linear'],['zoom'],7,300,12,300,17,260]);
    m.setLayoutProperty('ref','text-padding',2);m.setLayoutProperty('ref','icon-padding',3);
    m.setLayoutProperty('ref','symbol-sort-key',['match',['get','c'],'interstate',0,'us',1,2]);
    if(!m.getLayer('ref-fm')){var ly=m.getLayer('ref'),lay=m.getStyle().layers.find(function(l){return l.id==='ref'});
      m.addLayer({id:'ref-fm',type:'symbol',source:'b','source-layer':'roads',minzoom:9.5,filter:['all',['==',['get','c'],'minor'],['==',['get','ref'],''],['in',['slice',['get','n'],0,3],['literal',FMP]]],layout:Object.assign({},lay.layout,{'symbol-spacing':300,'icon-image':'shS','text-field':['get','n']}),paint:lay.paint},'ref')}
    var L=m.getStyle().layers,last=-1;L.forEach(function(l,i){if(/-tick$/.test(l.id))last=i});
    var before=last>=0&&L[last+1]?L[last+1].id:(m.getLayer('place')?'place':undefined),idx=L.findIndex(function(l){return l.id==='ref'});
    if(before&&L.findIndex(function(l){return l.id===before})!==idx+1&&L.findIndex(function(l){return l.id===before})>idx){m.moveLayer('ref',before);if(m.getLayer('ref-fm'))m.moveLayer('ref-fm',before)}}
  function update(){
    clearTimeout(tmr);tmr=setTimeout(run,120)}
  function run(){
    if(!m.getLayer('ref')){chip.classList.remove('on');return}
    var hw=pick(m);
    if(!hw){chip.classList.remove('on');cur=null;if(mk){mk.remove();mk=null}return}
    var mi=mileInfo(m,hw,hw.pt),county=countyAt(m,hw.pt),name=roadName(hw),
      mile=mi.lo!=null?'mile '+mi.lo+' to '+mi.hi:mi.near!=null?'near mile '+mi.near:'',
      l1=name?hw.ref+' ('+name+')':longName(hw),l2=[county,mile].filter(Boolean).join(', ');
    cur=hw;chip.innerHTML=shield(hw.ref,hw.c)+'<span class="hw-t"><span>'+esc(l1)+'</span>'+(l2?'<small>'+esc(l2)+'</small>':'')+'</span>';
    chip.setAttribute('aria-label','You are looking at '+l1+(l2?', '+l2:'')+'. Tap to centre on the route.');chip.title='You are looking at '+l1;
    chip.classList.add('on');chip.dataset.ref=hw.ref;
    firstMarker(hw)}
  function firstMarker(hw){
    if(mk){mk.remove();mk=null}if(m.getZoom()<11.5||!m.getLayer('mp'))return;
    var rn=num(hw.ref),b=m.getBounds(),best=null;
    try{m.querySourceFeatures('m',{sourceLayer:'mp'}).forEach(function(f){var q=f.properties,g=f.geometry.coordinates;if(num(q.r)!==rn||!b.contains(g))return;if(!best||q.mp<best.mp)best={mp:q.mp,g:g}})}catch(e){}
    if(!best)return;var el=document.createElement('div');el.className='hw-mkr';el.innerHTML=shield(hw.ref,hw.c);
    mk=new maplibregl.Marker({element:el,anchor:'right',offset:[-8,0]}).setLngLat(best.g).addTo(m)}
  chip.addEventListener('click',function(){if(cur)m.easeTo({center:cur.pt,duration:500})});
  m.on('moveend',update);m.on('idle',function(){if(!m._hwTuned&&m.getLayer('ref')){m._hwTuned=1;try{tune()}catch(e){console.warn('hw tune',e)}}update()});
  update()}

// Mile markers read "MP 63" on both maps.
function mpLabels(m){
  if(m._hwMp||!m.getLayer('mpl'))return;m._hwMp=1;
  m.setLayoutProperty('mpl','text-field',['concat','MP ',['to-string',['get','mp']]]);
  m.setLayoutProperty('mpl','text-size',['interpolate',['linear'],['zoom'],11,9.5,15,11.5]);
  m.setLayoutProperty('mpl','text-offset',[0,1.05]);m.setLayoutProperty('mpl','text-padding',3)}

var tries=0,iv=setInterval(function(){
  var ms=window.__cmpMaps;if(++tries>240){clearInterval(iv);return}if(!ms||!ms.length)return;
  ms.forEach(function(m){
    if(m._hwSeen)return;m._hwSeen=1;
    m.on('idle',function(){mpLabels(m);if(m.getLayer('ref'))attach(m)});
  })},500);
})();
