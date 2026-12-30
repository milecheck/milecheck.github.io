#!/usr/bin/env node
// gen-map-icons.mjs: writes the app's map symbols into assets/map-kit.js and assets/map-kit.css.
// Leah, 2026-12-29: "can we just match the icons to the app icons on the map?" The shapes, colors and
// sizes in scripts/map-icons.json come from the app (constants/map.ts and the pins in map.tsx). To change
// one, edit the JSON, run this, then raise the ?v= on map-kit.
//   node scripts/gen-map-icons.mjs
import { readFileSync, writeFileSync } from "node:fs";
const I = JSON.parse(readFileSync("scripts/map-icons.json", "utf8"));
const put = (f, a, b, body) => {
  const s = readFileSync(f, "utf8"), i = s.indexOf(a), j = s.indexOf(b);
  if (i < 0 || j < i) throw new Error("markers missing in " + f);
  writeFileSync(f, s.slice(0, i + a.length) + "\n" + body + "\n" + s.slice(j));
};
put("assets/map-kit.js", "/* map-icons:start */", "/* map-icons:end */",
  "  var ICONS = {\n" + Object.entries(I).map(([k, v]) => `    ${k}: { c: '${v.color}', s: ${v.size}, d: '${v.d}' }`).join(",\n") + "\n  };");
const uri = d => "url(\"data:image/svg+xml," + `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path fill='%23fff' d='${d}'/></svg>`.replace(/</g, "%3C").replace(/>/g, "%3E") + "\")";
// Page-made pins that share a symbol.
const ALSO = { bridge: ".leaflet-container .bmk-sched,.legend .sw[style*=\"#7C3AED\"]", closure: ".leaflet-container .cl-ic" };
const sel = k => `.mi-${k}` + (ALSO[k] ? `,${ALSO[k]}` : "");
const groups = {};
for (const [k, v] of Object.entries(I)) (groups[v.d] ??= []).push(k);
put("assets/map-kit.css", "/* map-icons:start */", "/* map-icons:end */",
  Object.entries(groups).map(([d, ks]) => ks.map(k => sel(k)).join(",") + `{background-image:${uri(d)}!important}`).join("\n") + "\n" +
  Object.entries(I).map(([k, v]) => `${sel(k)}{background-color:${v.color}!important}`).join("\n"));
