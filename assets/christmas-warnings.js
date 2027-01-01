/* Christmas corridor pages: National Weather Service winter warning areas along the highway.
   Reads /data/christmas-corridor-lines.json (highway line from MileCheck mile marker data)
   and /data/holiday-winter-alerts.json (built by scripts/build-winter-alerts.mjs). No radar, no pins. */
(function(){
var COL={warning:'#c0392b',advisory:'#7d3c98',watch:'#2471a3'},rank={warning:3,watch:2,advisory:1};
var SRC='<a href="https://www.weather.gov/" target="_blank" rel="noopener">National Weather Service</a>';
function stamp(i){return new Date(i).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'})}
function plural(n,one,many){return n+' '+(n>1?many:one)}
function run(){if(!window.L)return;document.querySelectorAll('.xw').forEach(function(box){
  var c=box.dataset.corridor,name=box.dataset.name,el=box.querySelector('.xw-map'),st=box.querySelector('.xw-st');
  var m=L.map(el,{scrollWheelZoom:false});L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',{attribution:'Esri'}).addTo(m);
  fetch('/data/christmas-corridor-lines.json').then(function(r){return r.json()}).then(function(L5){
    var pl=L.polyline(L5[c],{color:'#0f7a4f',weight:4,opacity:.9}).addTo(m);var v=(box.dataset.view||'').split(',').map(Number);m.fitBounds(v.length===4?[[v[0],v[1]],[v[2],v[3]]]:pl.getBounds(),{padding:[16,16]});
    return fetch('/data/holiday-winter-alerts.json',{cache:'no-cache'})}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
    if(Date.now()-new Date(j.updated)>6*3600e3){st.innerHTML='<b>Winter alerts are not up to date right now.</b> Check '+SRC+' before you leave.<br><small>Last read '+stamp(j.updated)+'.</small>';return}
    var A=j.alerts.filter(function(a){return a.corridors.indexOf(c)>-1});
    if(!A.length){st.innerHTML='<b>No winter warnings on '+name+' right now.</b><br><small>Read '+stamp(j.updated)+'. Source: '+SRC+'.</small>';return}
    var best={};A.forEach(function(a){a.zones.forEach(function(z){if(!best[z]||rank[a.level]>rank[best[z].level])best[z]=a})});
    Object.keys(best).sort(function(x,y){return rank[best[x].level]-rank[best[y].level]}).forEach(function(z){var a=best[z];(j.zones[z]||[]).forEach(function(r){
      L.polygon(r.map(function(p){return[p[1],p[0]]}),{color:COL[a.level],weight:1,fillOpacity:.25}).bindPopup('<b>'+a.event+'</b><br><small>'+a.area+'</small>').addTo(m)})});
    var n={warning:0,watch:0,advisory:0};A.forEach(function(a){n[a.level]++});
    var parts=[];if(n.warning)parts.push(plural(n.warning,'warning','warnings'));if(n.watch)parts.push(plural(n.watch,'watch','watches'));if(n.advisory)parts.push(plural(n.advisory,'advisory','advisories'));
    st.innerHTML='<b>'+parts.join(', ')+' along '+name+'.</b> Tap a shaded area for details.<br><small>Read '+stamp(j.updated)+'. Source: '+SRC+'.</small>';
  }).catch(function(){st.innerHTML='<b>Winter alerts did not load.</b> Check '+SRC+' before you leave.'});
});}
if(document.readyState==='complete')run();else window.addEventListener('load',run);
})();
