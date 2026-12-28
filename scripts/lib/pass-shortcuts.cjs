module.exports = function shortcuts(dir, html) {
  if (dir !== 'passes/snoqualmie' || html.includes('aria-label="Pass shortcuts"')) return html;
  const links = [['comap','Map & alerts'],['lstCams','Cameras'],['snowBox','Snow'],['snForecast','Forecast']];
  const nav = links.map(([id,label]) => `<a href="#${id}">${label}</a>`).join('');
  return html.replace('</head>', `<style>
.pass-links{display:flex;flex-wrap:wrap;gap:0 14px}
.pass-links a{color:#096944;font-size:15px;font-weight:700;line-height:44px;text-decoration:underline}
#comap,#lstCams,#snowBox,#snForecast{scroll-margin-top:96px}
</style></head>`)
    .replace('</h1>', `</h1>\n    <nav class="pass-links" aria-label="Pass shortcuts">${nav}</nav>`)
    .replace('<h3>Forecast at the pass','<h3 id="snForecast">Forecast at the pass')
    .replace('<h3>Avalanche danger','<h3>Backcountry avalanche danger');
};
