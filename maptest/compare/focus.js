/* Focus state (Leah 12/27). ?focus=OR | ?focus=corridor:I-90 | ?focus=area:lat,lon,miles
   Draws a soft gray wash over US states that are not in focus. Panning and zooming stay free. Tapping a grayed state offers its page.
   US only for now (Census cartographic boundaries 2024, tiles/states-all.json). Canada is not washed. Remove this file and its script tag to remove the feature. */
(function(){
var Q=new URLSearchParams(location.search),RAW=(Q.get('focus')||'').trim();
var CORR={'I-5':'WA OR CA','I-10':'CA AZ NM TX LA MS AL FL','I-15':'CA NV AZ UT ID MT','I-20':'TX LA MS AL GA SC','I-25':'NM CO WY','I-35':'TX OK KS MO IA MN','I-40':'CA AZ NM TX OK AR TN NC','I-65':'AL TN KY IN','I-70':'UT CO KS MO IL IN OH WV PA MD','I-75':'FL GA TN KY OH MI','I-80':'CA NV UT WY NE IA IL IN OH PA NJ','I-84':'OR ID UT','I-90':'WA ID MT WY SD MN WI IL IN OH PA NY MA','I-94':'MT ND MN WI IL IN MI','I-95':'FL GA SC NC VA MD DE PA NJ NY CT RI MA NH ME'};
var SLUG={AL:'alabama',AK:'alaska',AZ:'arizona',AR:'arkansas',CA:'california',CO:'colorado',CT:'connecticut',DE:'delaware',FL:'florida',GA:'georgia',HI:'hawaii',ID:'idaho',IL:'illinois',IN:'indiana',IA:'iowa',KS:'kansas',KY:'kentucky',LA:'louisiana',ME:'maine',MD:'maryland',MA:'massachusetts',MI:'michigan',MN:'minnesota',MS:'mississippi',MO:'missouri',MT:'montana',NE:'nebraska',NV:'nevada',NH:'new-hampshire',NJ:'new-jersey',NM:'new-mexico',NY:'new-york',NC:'north-carolina',ND:'north-dakota',OH:'ohio',OK:'oklahoma',OR:'oregon',PA:'pennsylvania',RI:'rhode-island',SC:'south-carolina',SD:'south-dakota',TN:'tennessee',TX:'texas',UT:'utah',VT:'vermont',VA:'virginia',WA:'washington',WV:'west-virginia',WI:'wisconsin',WY:'wyoming'};
var DATA=null,pop=null,PM=null;
/* The compare page routes every maplibregl.Popup into a side card (side-cards.js), so popup.remove() does nothing there. Close the card through its own clear(). */
function closePop(){if(PM&&PM._mcSide&&PM._mcSide.panel.querySelector('.fc-pop'))PM._mcSide.clear();if(pop){try{pop.remove()}catch(x){}}pop=null}
function load(){return DATA?Promise.resolve(DATA):fetch('/maptest/tiles/states-all.json').then(function(r){return r.json()}).then(function(d){DATA=d;return d})}
function rings(g){return g.type==='Polygon'?[g.coordinates]:g.coordinates}
function near(g,lat,lon,mi){var dl=mi/69,dn=mi/(69*Math.cos(lat*Math.PI/180));return rings(g).some(function(p){return p[0].some(function(c){var x=(c[0]-lon)/dn,y=(c[1]-lat)/dl;return x*x+y*y<=1})})}
function inside(g,lat,lon){return rings(g).some(function(p){var r=p[0],c=false;for(var i=0,j=r.length-1;i<r.length;j=i++){if((r[i][1]>lat)!==(r[j][1]>lat)&&lon<(r[j][0]-r[i][0])*(lat-r[i][1])/(r[j][1]-r[i][1])+r[i][0])c=!c}return c})}
function keep(d,code){
 var m=/^corridor:(.+)$/i.exec(RAW),a=/^area:(-?[\d.]+),(-?[\d.]+),?([\d.]*)$/i.exec(RAW);
 if(m){var k=m[1].toUpperCase().replace(/^I(\d)/,'I-$1');return (CORR[k]||'').split(' ').filter(Boolean)}
 if(a){var la=+a[1],lo=+a[2],r=+a[3]||40;return d.features.filter(function(f){return inside(f.geometry,la,lo)||near(f.geometry,la,lo,r)}).map(function(f){return f.properties.STUSPS})}
 return [RAW.toUpperCase()||code]}
function attach(m,code){
 if(!RAW)return;
 load().then(function(d){
  var K=K0=keep(d,code),add=function(){
   if(m.getSource('focus-us'))return;
   m.addSource('focus-us',{type:'geojson',data:d});
   var before;(m.getStyle().layers||[]).some(function(l){if(l.type==='symbol'){before=l.id;return true}});
   m.addLayer({id:'focus-wash',type:'fill',source:'focus-us',filter:['!',['in',['get','STUSPS'],['literal',K]]],paint:{'fill-color':'#8d9591','fill-opacity':.5}},before)};
  var tr=function(){try{add()}catch(x){}};tr();m.on('idle',tr);
  });
 var K0=null;PM=m;
 m.on('click',function(e){
   var hit=null;
   if(m.getLayer('focus-wash')){var f=m.queryRenderedFeatures(e.point,{layers:['focus-wash']})[0];if(f)hit=f.properties}
   if(!hit&&DATA&&K0){var ft=DATA.features.filter(function(x){return K0.indexOf(x.properties.STUSPS)<0&&inside(x.geometry,e.lngLat.lat,e.lngLat.lng)})[0];if(ft)hit=ft.properties}
   if(!hit)return;
   var o=hit,u=SLUG[o.STUSPS]?'/road-conditions/'+SLUG[o.STUSPS]+'/':'/maptest/compare/?focus='+o.STUSPS;
   closePop();
   var h=document.createElement('div');h.className='fc-pop';h.innerHTML='<p>Look at the '+o.NAME+' page?</p><a class="fc-go" href="'+u+'">Go to '+o.NAME+'</a><button type="button" class="fc-no">Not now</button>';
   h.querySelector('.fc-no').onclick=closePop;
   pop=new maplibregl.Popup({closeButton:false,focusAfterOpen:false,maxWidth:'260px'}).setLngLat(e.lngLat).setDOMContent(h).addTo(m);
   try{var go=h.querySelector('.fc-go');go.focus({preventScroll:true});var r=go.getBoundingClientRect();if(r.bottom>innerHeight||r.top<0)h.scrollIntoView({block:'nearest'})}catch(x){}})}
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&document.querySelector('.fc-pop'))closePop()});
var st=document.createElement('style');st.textContent='.fc-pop p{margin:0 0 8px;font-weight:700;font-size:15px}.fc-pop a,.fc-pop button{display:flex;align-items:center;justify-content:center;min-height:44px;width:100%;border-radius:10px;font:inherit;font-size:15px;font-weight:700;cursor:pointer;text-decoration:none;margin:0 0 6px}.fc-go{background:#14532d;color:#fff;border:0}.fc-no{background:rgba(255,255,255,.7);color:#14532d;border:1px solid #14532d}';document.head.appendChild(st);
window.MCFocus={attach:attach,on:!!RAW};
})();
