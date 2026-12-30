// Tricky merges for the nav test page (Leah 12/26: "get on and then cross 5-6 lanes to get to a common exit").
// Data: /maptest/tricky-merges-wa.json (WSDOT lane counts + ramp lines, every flag is an estimate).
// What it does: finds flagged weaves on the chosen route, shows a calm heads-up, again 1 mile before the ramp and at the merge,
// and adds an opt-in "Avoid tricky merges" route option (router penalty on the entry ramp). It never says which lane the car is in.
// The page exposes window.__navBridge (getters for the route, graph and nav state), calls window.__mgRoute after a route is chosen
// and adds window.__mgPen() to the router penalties. Nothing else in the page is touched.
(function(){
if(window.MCMerges)return;
var N=window.__navBridge;if(!N)return;
var KEY='mc-avoid-merges',W=[],loaded=null;
var $=function(i){return document.getElementById(i)};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
function avoidOn(){try{var q=new URLSearchParams(location.search).get('avoidmerges');if(q==='1')return true;if(q==='0')return false;return localStorage.getItem(KEY)==='1'}catch(e){return false}}
function setAvoid(v){try{localStorage.setItem(KEY,v?'1':'0')}catch(e){}}
function load(){if(loaded)return loaded;loaded=fetch('/maptest/tricky-merges-wa.json').then(function(r){return r.json()}).then(function(d){
  W=d.features.filter(function(f){return !f.properties.zone&&f.properties.exit_pt}).map(function(f){var p=f.properties;return Object.assign({},p,{pt:f.geometry.coordinates,ex:p.exit_pt})});return W}).catch(function(){return W});return loaded}
function hv(a,b,c,d){var r=Math.PI/180,x=(d-b)*r,y=(c-a)*r*Math.cos((b+d)/2*r);return 6371008.8*Math.hypot(x,y)}
function segD(p,a,b){var k=Math.cos(p[1]*Math.PI/180)*111320,M=111320,ax=(a[0]-p[0])*k,ay=(a[1]-p[1])*M,bx=(b[0]-p[0])*k,by=(b[1]-p[1])*M,dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy,u=L?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/L)):0;return Math.hypot(ax+u*dx,ay+u*dy)}
function cumOf(L){var c=[0];for(var i=1;i<L.length;i++)c.push(c[i-1]+hv(L[i-1][0],L[i-1][1],L[i][0],L[i][1]));return c}
function nearestSeg(L,p,from,to,maxd){var bi=-1,bd=1e9;for(var i=Math.max(1,from);i<Math.min(L.length,to);i++){var d=segD(p,L[i-1],L[i]);if(d<bd){bd=d;bi=i}}return bd<=maxd?{i:bi,d:bd}:null}
// find flagged weaves on a route line. cl = per-vertex road class (0 limited access, 2 ramp) when the router gave it.
function find(L,cl){if(!L||L.length<3||!W.length)return[];var cum=cumOf(L),out=[];
 W.forEach(function(w){
  var a=nearestSeg(L,w.pt,1,L.length,75);if(!a)return;
  // must be entering: a ramp piece in the 700 m before the merge, mainline after it
  if(cl){var ramp=false,j=a.i;while(j>0&&cum[a.i]-cum[j]<700){if(cl[j]===2){ramp=true;break}j--}var main=false;for(j=a.i;j<L.length&&cum[j]-cum[a.i]<500;j++){if(cl[j]===0){main=true;break}}if(!ramp||!main)return}
  var b=nearestSeg(L,w.ex,a.i,L.length,110);if(!b)return;
  var dd=cum[b.i]-cum[a.i],want=w.mi*1609;if(dd<want*.4||dd>want*1.9+250)return;
  out.push({w:w,at:cum[a.i],to:cum[b.i],i:a.i})});
 return out.sort(function(x,y){return x.at-y.at})}
function miTxt(m){return m<160?'a few hundred feet':m<1609*.95?(m/1609).toFixed(1)+' mi':(m/1609).toFixed(1)+' mi'}
function line1(w){return 'after entering '+w.route+' you cross '+w.cross+' lanes in '+(w.mi).toFixed(1)+' mi to take '+w.off}
// lane strip: lanes after the merge. The lane we merge into is marked, the target lane at the exit side is yellow, in between are the lanes to cross.
// We never mark where the car is. Lanes are drawn left to right as the driver sees them.
function strip(w){var n=Math.max(2,Math.min(7,w.lanes)),h='';var startIdx=w.on_side==='right'?n-1:0,tgt=w.off_side==='left'?0:n-1,dir=tgt<startIdx?-1:1;
 for(var i=0;i<n;i++){var cls='mgl';if(i===tgt)cls+=' tgt';else if((i-startIdx)*(i-tgt)<0||i===startIdx&&i!==tgt)cls+=' cross';
  var arrow=(i!==tgt&&(i===startIdx||(i-startIdx)*(i-tgt)<0))?'<svg viewBox="0 0 24 40" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(dir<0?'M17 20H6m6-7-7 7 7 7':'M7 20h11m-6-7 7 7-7 7')+'"/></svg>':i===tgt?'<svg viewBox="0 0 24 40" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(w.off_side==='left'?'M16 30V14m-6 6 6-6 6 6':'M8 30V14m-6 6 6-6 6 6')+'"/></svg>':'';
  h+='<div class="'+cls+'">'+arrow+'</div>'}
 return h}
var css=document.createElement('style');css.textContent='#mg{position:fixed;z-index:6;left:50%;transform:translateX(-50%);width:min(430px,calc(100% - 24px));background:#fff;color:#16201b;border-radius:14px;box-shadow:0 6px 22px rgba(0,0,0,.28);border-left:6px solid #f59e0b;padding:10px 12px;display:none;font:inherit}#mg.tough{border-left-color:#e2551b}#mg .mt{font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#b45309}#mg.tough .mt{color:#c2410c}#mg .mb{font-size:17px;font-weight:700;line-height:1.25;margin-top:2px}#mg .ms{display:flex;margin-top:8px}#mg .mgl{flex:1 1 0;max-width:56px;min-width:0;height:40px;display:flex;align-items:center;justify-content:center;background:#eef0ee;border-left:2px dashed #9aa79f;color:#7a8680}#mg .mgl:first-child{border-left:3px solid #16201b;border-radius:8px 0 0 8px}#mg .mgl:last-child{border-right:3px solid #16201b;border-radius:0 8px 8px 0}#mg .mgl.cross{background:#fde9c8;color:#92400e}#mg .mgl.tgt{background:#facc15;color:#16201b;box-shadow:0 0 0 2px #fff inset}#mg .mgl svg{width:20px;height:30px}#mg .mc{font-size:12px;color:#5b675f;margin-top:6px}#mgNote{margin:6px 0 2px;padding:8px 10px;border-left:5px solid #f59e0b;background:#fffbeb;border-radius:8px;font-size:14px;line-height:1.3;color:#16201b;display:none}#mgNote b{color:#92400e}#mgNote button{display:block;margin-top:6px;border:1.5px solid #d6b15a;background:#fff;border-radius:10px;min-height:44px;padding:0 12px;font:inherit;font-weight:700;font-size:14px;cursor:pointer;color:#16201b}#avm{display:flex;align-items:center;gap:8px;min-height:44px;font-size:15px;font-weight:600;cursor:pointer}#avm input{width:20px;height:20px}@media(min-width:1000px){body.split #mg{left:12px;transform:none;width:min(340px,calc(58% - 24px))}}@media(max-height:520px) and (orientation:landscape){#mg{left:12px;transform:none;width:min(360px,calc(52% - 24px))}#mg .mgl{height:30px}}';document.head.appendChild(css);
var card=document.createElement('div');card.id='mg';card.setAttribute('role','status');card.setAttribute('aria-live','polite');document.body.appendChild(card);
var noteEl=null,chk=null;
function ensureUI(){if(noteEl)return;var rt=$('rtoll');if(!rt)return;
 noteEl=document.createElement('div');noteEl.id='mgNote';rt.parentNode.insertBefore(noteEl,rt.nextSibling);
 var lab=document.createElement('label');lab.id='avm';lab.innerHTML='<input type="checkbox" id="avoidM"> Avoid tricky merges';var avt=$('avt');(avt?avt.parentNode:rt.parentNode).insertBefore(lab,avt?avt.nextSibling:noteEl);
 chk=$('avoidM');chk.checked=avoidOn();chk.onchange=function(){setAvoid(chk.checked);if(N.from&&N.dest)N.doRoute()}}
// router penalty: ramp pieces that enter at a flagged merge cost more, so the router picks another on-ramp or surface streets.
function penFor(ws){var P={};var G=N.G;if(!G||!G.e||!ws.length)return P;var k=Math.cos(47.5*Math.PI/180)*111320,M=111320;
 G.e.forEach(function(e,ei){if(e[3]!==2)return;for(var q=0;q<ws.length;q++){var w=ws[q],ends=[e[0],e[1]];var near=false;for(var t=0;t<2;t++){var ni=ends[t];if(hv(G.n[2*ni],G.n[2*ni+1],w.pt[0],w.pt[1])<420){near=true;break}}if(!near)continue;
   var p=G.p[e[5]];for(var i=2;i<p.length;i+=2){if(segD(w.pt,[p[i-2],p[i-1]],[p[i],p[i+1]])<230){P[ei]=Math.max(P[ei]||1,40);return}}}});return P}
window.__mgPen=function(){return avoidOn()&&W.length?penFor(W):null};
var shown={};function say(t){try{if(window.speechSynthesis){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(t))}}catch(e){}}
function place(){var t=8,b=$('banner'),v=$('vtog');[b,v].forEach(function(el){if(el&&el.offsetHeight&&getComputedStyle(el).display!=='none'&&!el.hidden){var r=el.getBoundingClientRect();if(r.bottom+8>t)t=r.bottom+8}});if(!b||!b.offsetHeight)t=Math.max(t,70);card.style.top=Math.round(t)+'px'}
function show(f,title,body,cap){card.className=f.w.cls==='tough'?'tough':'';card.innerHTML='<div class="mt">'+esc(title)+'</div><div class="mb">'+esc(body)+'</div><div class="ms" role="img" aria-label="'+f.w.lanes+' lanes after the merge, cross '+f.w.cross+' to the '+f.w.off_side+'">'+strip(f.w)+'</div><div class="mc">'+esc(cap||'Estimated. We can\'t tell which lane you are in.')+'</div>';card.style.display='block';place()}
function hide(){card.style.display='none';card.innerHTML=''}
var cur=null,tm=0,hideAt=0;
function tick(){var nav=N.nav,R=N.R;if(!nav||!R||!R.mg||!R.mg.length){if(card.style.display==='block')hide();cur=null;return}
 var d=nav.d,now=performance.now();if(cur!==R){cur=R;shown={};hideAt=0}
 var f=null;for(var i=0;i<R.mg.length;i++){if(d<R.mg[i].to+60){f=R.mg[i];break}}
 if(!f){if(card.style.display==='block')hide();return}
 var id=f.w.id,ahead=f.at-d;
 if(ahead<=420&&ahead>-120){show(f,'Tricky merge now','Start moving over now, '+f.w.cross+' lanes to go.');hideAt=0;if(!shown[id+'c']){shown[id+'c']=1;say('Start moving over now. '+f.w.cross+' lanes to go.')}return}
 if(d>f.at-120&&d<f.to+60){show(f,'Tricky merge now','Keep moving over. '+f.w.cross+' lanes to the '+f.w.off_side+', then exit '+(f.w.off_exit?f.w.off_exit+' ':'')+f.w.off+'.');return}
 if(ahead<=1700){show(f,'Tricky merge in 1 mile','After you enter '+f.w.route+', you cross '+f.w.cross+' lanes in '+(f.w.mi).toFixed(1)+' mi to take '+f.w.off+'. Plan to get over early.');if(!shown[id+'m']){shown[id+'m']=1;say('Tricky merge in one mile. After you enter, you cross '+f.w.cross+' lanes in '+(f.w.mi).toFixed(1)+' miles.')}return}
 if(!shown[id+'e']){shown[id+'e']=1;hideAt=now+9000;show(f,'Tricky merge ahead','Tricky merge ahead: '+line1(f.w)+'.')}
 if(hideAt&&now>hideAt){hide();hideAt=0}}
function startTimer(){if(!tm)tm=setInterval(tick,300)}
// analyse the chosen route and write the note in the route card
var altBusy=0;
function analyse(){ensureUI();load().then(function(){var R=N.R;if(!R||!R.line)return;R.mg=find(R.line,R.cl);if(!noteEl)return;
  if(!R.mg.length){noteEl.style.display=avoidOn()&&chk&&chk.checked?'block':'none';noteEl.innerHTML=avoidOn()?'No tricky merges on this route.':'';return}
  var f=R.mg[0],w=f.w;noteEl.style.display='block';
  noteEl.innerHTML='<b>Tricky merge ahead:</b> '+esc(line1(w))+'. Estimated from state lane counts.<span id="mgAlt"></span>';
  if(avoidOn()){$('mgAlt').innerHTML='<br>No way around it found on this trip.';return}
  clearTimeout(altBusy);altBusy=setTimeout(function(){try{alt(f)}catch(e){}},60)})}
function alt(f){var G=N.G,A=N.A,B=N.B;if(!G||!A||!B)return;var base=Object.assign({},N.closPen(),N.tollPen()),sa=N.near3(A),sb=N.near3(B),route=N.route;
 var r0=route(sa,sb,B,base);var pen=Object.assign({},base),Q=penFor(W);for(var k in Q)pen[k]=Math.max(pen[k]||1,Q[k]);var r1=route(sa,sb,B,pen);var el=$('mgAlt');if(!el)return;
 if(!r0||!r1){el.innerHTML='';return}var x=N.build(r1);var ln=[A].concat(x.line,[B]),cl=[3].concat(x.cl,[3]);var still=find(ln,cl).some(function(g){return g.w.id===f.w.id});
 if(still){el.innerHTML='<br>No way around it found on this trip.';return}
 var ds=r1.secs-r0.secs,dm=Math.round(ds/60);el.innerHTML='<button type="button" id="mgAvoid">Avoid it: '+(ds<30?'about the same time':dm<1?'under 1 min extra':'+'+dm+' min')+', no weave</button>';
 $('mgAvoid').onclick=function(){setAvoid(true);if(chk)chk.checked=true;N.doRoute()}}
window.__mgRoute=analyse;
startTimer();load();
window.MCMerges={find:find,load:load,penFor:penFor,avoidOn:avoidOn,get W(){return W},strip:strip,analyse:analyse,card:card};
})();
