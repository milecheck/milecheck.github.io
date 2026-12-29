// Elevation lines (topographic contours) for Map A. Off by default. ?contours=1 or ?elev=1 turns it on, the checkbox remembers the choice.
// Contours are drawn in the browser from USGS 3DEP based elevation tiles (AWS Terrain Tiles, terrarium) with maplibre-contour (BSD-3-Clause, vendored). Feet.
(function(){
var KEY='mcContours2',DEM='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',dem=null,url=null;
function wanted(){var q=new URLSearchParams(location.search);if(q.get('contours')==='0'||q.get('elev')==='0')return false;if(q.get('contours')==='1'||q.get('elev')==='1'||q.get('layers')==='all')return true;if(q.get('layers')==='none')return false;try{return localStorage.getItem(KEY)==='1'}catch(e){return false}}
function setWanted(on){try{localStorage.setItem(KEY,on?'1':'0')}catch(e){}}
function ensure(){if(url)return true;if(!window.mlcontour||!window.maplibregl)return false;
 dem=new mlcontour.DemSource({url:DEM,encoding:'terrarium',maxzoom:12,worker:true,cacheSize:100,timeoutMs:10000});dem.setupMaplibre(maplibregl);
 // [minor, major] contour spacing in feet by zoom. Every 5th line is the bold, labeled index line.
 var T={5:[2000,10000],7:[1000,5000],9:[500,2500],11:[200,1000],13:[100,500],15:[40,200]};
 url=dem.contourProtocolUrl({multiplier:3.28084,thresholds:T,contourLayer:'contours',elevationKey:'ele',levelKey:'level',extent:4096,buffer:1});return true}
function add(m){if(!ensure()||m.getSource('ctr'))return;
 var d=m.getPaintProperty('bg','background-color')==='#141b17',line=d?'#c9b79a':'#8a6a45',halo=d?'#141b17':'#f4f0e6';
 m.addSource('ctr',{type:'vector',tiles:[url],minzoom:0,maxzoom:15,attribution:'Elevation lines: USGS 3DEP via AWS Terrain Tiles'});
 var before=m.getLayer('localc')?'localc':undefined,lbl=m.getLayer('lnarr')?'lnarr':undefined,V={visibility:'none'};
 m.addLayer({id:'ctr-halo',type:'line',source:'ctr','source-layer':'contours',minzoom:5,layout:V,paint:{'line-color':halo,'line-opacity':.55,'line-width':['interpolate',['linear'],['zoom'],5,1.6,12,3,16,4.5]}},before);
 m.addLayer({id:'ctr-minor',type:'line',source:'ctr','source-layer':'contours',minzoom:5,layout:Object.assign({'line-join':'round'},V),paint:{'line-color':line,'line-opacity':['interpolate',['linear'],['zoom'],5,.35,10,.5],'line-width':['interpolate',['linear'],['zoom'],5,.4,12,.7,16,1]}},before);
 m.addLayer({id:'ctr-major',type:'line',source:'ctr','source-layer':'contours',minzoom:5,filter:['>',['get','level'],0],layout:Object.assign({'line-join':'round'},V),paint:{'line-color':line,'line-opacity':.85,'line-width':['interpolate',['linear'],['zoom'],5,.8,12,1.4,16,2]}},before);
 m.addLayer({id:'ctr-lbl',type:'symbol',source:'ctr','source-layer':'contours',minzoom:8,filter:['>',['get','level'],0],layout:Object.assign({'symbol-placement':'line','symbol-spacing':380,'text-field':['concat',['number-format',['get','ele'],{locale:'en-US'}],' ft'],'text-font':['bold'],'text-size':['interpolate',['linear'],['zoom'],8,10,14,12],'text-padding':8,'text-max-angle':30,'text-keep-upright':true},V),paint:{'text-color':d?'#e6d8bf':'#6b4f2f','text-halo-color':halo,'text-halo-width':1.6}},lbl);
 apply(m)}
function apply(m){var on=wanted();['ctr-halo','ctr-minor','ctr-major','ctr-lbl'].forEach(function(id){if(m.getLayer(id))m.setLayoutProperty(id,'visibility',on?'visible':'none')})}
function ui(maps){var box=document.getElementById('layers');if(!box||document.getElementById('ctrbox'))return;
 var l=document.createElement('label');l.innerHTML='<input type="checkbox" id="ctrbox"> Elevation lines (feet)';box.appendChild(l);var c=l.firstChild;c.checked=wanted();
 c.onchange=function(){setWanted(c.checked);var q=new URLSearchParams(location.search);if(q.has('contours')||q.has('elev')||/^(all|none)$/.test(q.get('layers')||'')){q.delete('contours');q.delete('elev');if(/^(all|none)$/.test(q.get('layers')||''))q.delete('layers');history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash)}
  maps.forEach(function(m){try{if(c.checked)add(m);apply(m)}catch(e){}})}}
window.MCContours={add:function(m){if(wanted())add(m);else if(window.mlcontour)add(m)},apply:apply,ui:ui,wanted:wanted};
})();
