// No other page inherits the experiment. Re-run this file after updating the allowlist.
const pages = ['passes/snoqualmie','passes/soldier-summit','cameras/oregon','cameras/washington'];
function pilot(dir, source) {
  if (!pages.includes(dir)) return source;
  let s = source.replace(/<script src="\/assets\/support-card\.js[^"]*" defer><\/script>\n?/g,'')
    .replace(/<!-- supportline:start -->[\s\S]*?<!-- supportline:end -->/g,'');
  if (s.includes('/assets/camera-pilot.js')) return s;
  if (!s.includes('function camCard(') || (dir.startsWith('passes/') && !s.includes('function loadCamImg('))) throw Error('Camera entry changed: '+dir);
  return s.replace(/<head[^>]*>/, '$&\n  <script src="/assets/camera-pilot.js?v=1" defer></script>')
    .replace(/(function camCard\([^)]*\)\{)/, '$1if(window.mcCameraPilot && mcCameraPilot.locked())return mcCameraPilot.offer();')
    .replace(/(function loadCamImg\([^)]*\)\{)/, '$1if(window.mcCameraPilot && mcCameraPilot.locked()){mcCameraPilot.listOffer();return;}')
    .replace('map-kit.js?v=20261121b107','map-kit.js?v=20261215pilot');
}
module.exports = pilot;
if (require.main === module) {
  const fs = require('fs');
  for (const dir of pages) {
    const file=dir+'/index.html';
    fs.writeFileSync(file,pilot(dir,fs.readFileSync(file,'utf8')));
  }
}
