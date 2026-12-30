// 2026-12-18: state base/water/poi/mp now point at the national us-* sets (Leah: "push own map").
// Own-map Step 1 (2026-11-27): serve every PMTiles source as edge-cached z/x/y tiles from the Worker
// (api.milecheckapp.com/basemap/t/<name>). Rewrites pmtiles:// URLs at setStyle time; unknown files stay on pmtiles://.
(function(){if(window.__tj||!window.maplibregl)return;window.__tj=1;var V='2611';
var M={'wa/base2':'us-base','water3':'us-water','poi2':'us-poi','mp':'us-mp','or/base2':'us-base','or/water3':'us-water','or/poi2':'us-poi','or/mp':'us-mp','or/lanes':'or-lanes',
'fl/base2':'us-base','fl/water3':'us-water','fl/poi2':'us-poi','fl/mp':'us-mp','blocks':'blocks','ocean':'ocean','local':'local'};
var R={'streets':'streets','hillshade':'hillshade','wa-lanes-v2':'wa-lanes-v2','fl-lanes':'fl-lanes'};
var T='https://api.milecheckapp.com/basemap/t/';
function name(u){var m=u.match(/\/maptest\/tiles\/(.+)\.pmtiles$/);if(m&&M[m[1]])return M[m[1]]+'-'+V;m=u.match(/\/basemap\/([a-z0-9-]+)\.pmtiles$/);return m&&R[m[1]]||null}
function fix(st){if(!st||typeof st!=='object'||!st.sources)return st;for(var k in st.sources){var s=st.sources[k];if(!s||!s.url||s.url.indexOf('pmtiles://')!==0)continue;var n=name(s.url.slice(10));if(n)s.url=T+n+'.json'}return st}
window.__tjFix=fix;var o=maplibregl.Map.prototype.setStyle;maplibregl.Map.prototype.setStyle=function(st,opt){return o.call(this,fix(st),opt)};var a=maplibregl.Map.prototype.addSource;maplibregl.Map.prototype.addSource=function(id,src){if(src&&src.url)fix({sources:{x:src}});return a.call(this,id,src)};})();
