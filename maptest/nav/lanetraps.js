// Lane-choice guidance, prototype (Leah 12/27). Loaded only with ?lanetraps=1. WA only.
// Data: lane-traps-wa.json, built by tools/tricky-merges/lane-traps.py from WSDOT lane counts, ramp lines and Turn Lanes points.
// Every row is an estimate and unverified until a field drive. It never says which lane the car is in and is not a safety verdict.
// window.__laneHits(rows,near,L,cum,cl) returns "Coming up" hits for the chosen route, same shape as the other list items.
(function(){
var st=document.createElement('style');st.textContent='#ron .lte{font-size:11px;color:#6b7280;margin:2px 0 0;line-height:1.3}#ron .lte b{font-weight:600;color:#9a6700}';document.head.appendChild(st);
var COL='#0f766e';
function brg(a,b){var k=Math.cos(a[1]*Math.PI/180),y=(b[1]-a[1]),x=(b[0]-a[0])*k;return (Math.atan2(x,y)*180/Math.PI+360)%360}
function dd(a,b){var d=Math.abs(a-b)%360;return d>180?360-d:d}
function segAt(cum,at){var lo=1,hi=cum.length-1;if(hi<1)return 1;while(lo<hi){var m=(lo+hi)>>1;if(cum[m]<at)lo=m+1;else hi=m}return lo}
function hdgAt(L,cum,at){var i=segAt(cum,at);return brg(L[i-1],L[i])}
function away(s){return s==='right'?'left':'right'}
function ft(mi){return Math.max(50,Math.round(mi*5280/50)*50)}
function adv(r,warn){var s=r.side,w=warn;
 if(r.t==='turn_only')return 'Left lane may become left-turn only in '+w+' mi. Plan to move right.';
 if(r.t==='exit_early')return 'The '+s+' lane exits at '+r.nm+' before your exit. Stay one lane '+away(s)+' until after it.';
 if(r.sub==='two')return 'Exit '+s+' in '+w+' mi. The exit uses the '+s+' 2 lanes.';
 return 'Exit '+s+' in '+w+' mi. '+((r.ln||3)>=3?'Stay in the center lane until the exit lane opens.':'Stay in the '+away(s)+' lane until the exit lane opens.')}
function chip(r){return r.t==='turn_only'?'Left-turn lane':r.t==='exit_early'?'Exit lane before yours':r.sub==='two'?'Two-lane exit':'Exit lane'}
window.__laneHits=function(rows,near,L,cum,cl){
 if(!rows||!L||L.length<3)return [];
 var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;L.forEach(function(p){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1]});
 var out=[],seen={};
 function onRamp(at){if(!cl)return false;var i=segAt(cum,at);return cl[i]===2||cl[i-1]===2}
 rows.forEach(function(r){var p=r.pt;if(p[0]<x0-.003||p[0]>x1+.003||p[1]<y0-.003||p[1]>y1+.003)return;
  var n=near(p),d=n[0],at=n[1];var lim=r.t==='turn_only'?35:55;if(d>lim)return;
  if(dd(hdgAt(L,cum,at),r.hd)>35)return;
  var show=at,warn,detail,title;
  if(r.t==='turn_only'){
   // the route must go straight through: no turn within 80 m either side
   var h1=hdgAt(L,cum,Math.max(1,at-90)),h2=hdgAt(L,cum,at+90);if(dd(h1,h2)>25)return;
   show=Math.max(0,at-r.len*1609);warn=r.len>=.1?'0.25':'0.1';
   title=r.rt+' · mile '+r.mp.toFixed(1);
   detail='WSDOT shows a left-turn lane of about '+ft(r.len)+' ft at this intersection. The data does not say that a through lane becomes the turn lane, so treat this as a place to check the signs.'}
  else{
   if(r.t==='exit_lane'){var rq=near(r.rp);if(rq[0]>35||rq[1]<at-20||rq[1]>at+450||!onRamp(rq[1]))return}
   if(r.t==='exit_early'){
    // the route must keep going past this exit and take a later exit B on the same side
    var q=near(r.bt);if(q[0]>70)return;var gap=q[1]-at,want=r.bmi*1609;if(gap<want*.4||gap>want*1.9+250)return;
    if(dd(hdgAt(L,cum,q[1]),r.hd)>60)return;var bq=near(r.brp);if(bq[0]>35||bq[1]<q[1]-20||bq[1]>q[1]+450||!onRamp(bq[1]))return;
    title=r.rt+' · '+r.nm;detail='This exit lane leaves the '+r.side+' side about '+r.bmi.toFixed(1)+' mi before the exit your route takes ('+r.bn+'). If you get over early, the '+r.side+' lane may exit first.'}
   else{title=r.rt+' · '+(r.ex?'Exit '+r.ex+' ':'')+r.nm;
    detail=r.sub==='two'?'WSDOT shows the ramp starting with 2 lanes, so the exit uses the '+r.side+' 2 lanes of the road.':'WSDOT shows the road losing a lane at this exit, which usually means an exit-only lane. The data has no exit-only field, so this is inferred.'}
   warn='1'}
  var key=r.t==='exit_early'?r.t+r.rt+r.nm:r.t+Math.round(show/250);if(seen[key])return;seen[key]=1;
  var a=adv(r,warn);
  out.push({f:{type:'Feature',properties:{t:chip(r),r:title,hd:a,d:detail,lt:1,adv:a,conf:r.c,st:'',en:'',up:'',c:0},geometry:{type:'Point',coordinates:p}},kind:'lane',col:COL,at:show})});
 return out};
})();
