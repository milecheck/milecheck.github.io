// "Tricky merges" layer for Map A. Off by default. ?merges=1 turns it on, the checkbox remembers the choice.
// A flagged on-ramp is one where you merge on one side and the next exit is on the other side, close by.
// Data: maptest/tricky-merges-wa.json, built from WSDOT lane counts and ramp lines. Every flag is an estimate.
(function(){
var KEY='mcMerges',URL='/maptest/tricky-merges-wa.json',DATA=null,P=null;
function wanted(){var q=new URLSearchParams(location.search);if(q.get('merges')==='0')return false;if(q.get('merges')==='1'||q.get('layers')==='all')return true;if(q.get('layers')==='none')return false;try{return localStorage.getItem(KEY)==='1'}catch(e){return false}}
function setWanted(on){try{localStorage.setItem(KEY,on?'1':'0')}catch(e){}}
function load(){if(P)return P;P=fetch(URL).then(function(r){return r.json()}).then(function(d){DATA=d;return d}).catch(function(){return null});return P}
// glyph: small round badge with two crossing paths. amber = tight, red-amber = tough
function glyph(col){var s=40,c=document.createElement('canvas');c.width=c.height=s;var x=c.getContext('2d');
 x.beginPath();x.arc(20,20,17,0,6.2832);x.fillStyle=col;x.fill();x.lineWidth=3;x.strokeStyle='#fff';x.stroke();
 x.lineCap='round';x.lineJoin='round';x.strokeStyle='#fff';x.lineWidth=3.2;
 x.beginPath();x.moveTo(12,29);x.bezierCurveTo(12,20,28,22,28,11);x.stroke();
 x.beginPath();x.moveTo(28,29);x.bezierCurveTo(28,20,12,22,12,11);x.stroke();
 return x.getImageData(0,0,s,s)}
// arc from the merge point to the exit point, bowed to the side of the exit so the crossing reads as a curve
function arc(a,b,side){var dx=b[0]-a[0],dy=b[1]-a[1],k=side==='left'?1:-1,n=14,out=[];
 for(var i=0;i<=n;i++){var t=i/n,bow=Math.sin(Math.PI*t)*0.14*k;out.push([a[0]+dx*t-dy*bow,a[1]+dy*t+dx*bow])}return out}
function build(d){var fs=[];d.features.forEach(function(f){var p=f.properties;if(p.zone){fs.push({type:'Feature',properties:{k:'zone',cls:p.cls},geometry:f.geometry});return}
  fs.push({type:'Feature',properties:Object.assign({k:'pt'},p),geometry:f.geometry});
  if(p.exit_pt)fs.push({type:'Feature',properties:{k:'arc',cls:p.cls},geometry:{type:'LineString',coordinates:arc(f.geometry.coordinates,p.exit_pt,p.off_side==='left'?'left':'right')}})});
 return {type:'FeatureCollection',features:fs}}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function plain(p){var mi=p.mi<0.95?(p.mi.toFixed(1)+' mile'):(p.mi.toFixed(1)+' miles');
 var s='On at '+p.on+', '+p.cross+' lanes to cross in '+mi+' to reach '+(p.off_exit?'exit '+p.off_exit+', ':'')+p.off+'.';
 var tip=p.alt?'Get over early, or get on '+p.alt_mi+' miles sooner at '+p.alt+'.':'Get over early.';return{s:s,tip:tip}}
function add(m){load().then(function(d){if(!d||m.getSource('tm'))return;
 var dark=m.getPaintProperty&&m.getPaintProperty('bg','background-color')==='#141b17';
 if(!m.hasImage('tm-tight'))m.addImage('tm-tight',glyph('#f59e0b'),{pixelRatio:2});if(!m.hasImage('tm-tough'))m.addImage('tm-tough',glyph('#e2551b'),{pixelRatio:2});
 m.addSource('tm',{type:'geojson',data:build(d)});var V={visibility:'none'};
 var col=['match',['get','cls'],'tough','#e2551b','#f59e0b'];
 m.addLayer({id:'tm-zone',type:'line',source:'tm',minzoom:10,filter:['==',['get','k'],'zone'],layout:Object.assign({'line-cap':'round'},V),paint:{'line-color':col,'line-opacity':.55,'line-width':['interpolate',['linear'],['zoom'],10,2,15,6,18,12]}});
 m.addLayer({id:'tm-arc',type:'line',source:'tm',minzoom:12,filter:['==',['get','k'],'arc'],layout:Object.assign({'line-cap':'round'},V),paint:{'line-color':col,'line-width':['interpolate',['linear'],['zoom'],12,1.2,16,2.4],'line-dasharray':[2,1.5],'line-opacity':.95}});
 m.addLayer({id:'tm-pt',type:'symbol',source:'tm',minzoom:9,filter:['==',['get','k'],'pt'],layout:Object.assign({'icon-image':['match',['get','cls'],'tough','tm-tough','tm-tight'],'icon-size':['interpolate',['linear'],['zoom'],9,.38,14,.5,18,.65],'icon-allow-overlap':true,'icon-ignore-placement':true},V)});
 m.on('click','tm-pt',function(e){var f=e.features&&e.features[0];if(!f)return;var p=f.properties,t=plain(p),h;
  var chip=p.cls==='tough'?'Tough merge':'Tight merge',color=p.cls==='tough'?'#c2410c':'#b45309';
  if(window.MCPop)h=MCPop.html({chip:chip,color:color,title:'Tricky merge on '+p.car,detail:t.s+' '+t.tip,source:'Estimated from WSDOT lane counts and ramp lines. Check the signs.'});
  else h='<b>'+esc(chip)+'</b><br>'+esc(t.s+' '+t.tip);
  new maplibregl.Popup({maxWidth:'290px',focusAfterOpen:false}).setLngLat(f.geometry.coordinates).setHTML(h).addTo(m)});
 m.on('mouseenter','tm-pt',function(){m.getCanvas().style.cursor='pointer'});m.on('mouseleave','tm-pt',function(){m.getCanvas().style.cursor=''});
 apply(m)})}
function apply(m){var on=wanted();['tm-zone','tm-arc','tm-pt'].forEach(function(id){if(m.getLayer(id))m.setLayoutProperty(id,'visibility',on?'visible':'none')})}
function ui(maps){var box=document.getElementById('layers');if(!box||document.getElementById('tmbox'))return;
 var l=document.createElement('label');l.innerHTML='<input type="checkbox" id="tmbox"> Tricky merges (Seattle area)';box.appendChild(l);var c=l.firstChild;c.checked=wanted();
 c.onchange=function(){setWanted(c.checked);var q=new URLSearchParams(location.search);if(q.has('merges')){q.delete('merges');history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash)}
  maps.forEach(function(m){try{if(c.checked)add(m);apply(m)}catch(e){}})}}
window.MCMergesLayer={add:function(m){if(wanted())add(m)},apply:apply,ui:ui,wanted:wanted,plain:plain};
})();
