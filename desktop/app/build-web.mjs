// Інтерфейс програми → dist/: main.js (разом зі спільним src/components/DesktopWidget/miniWeather.js
// та перекладами сайту), index.html, style.css, іконки з desktop/icons (генерує scripts/build-widget-icons.mjs).
// Запускає Tauri перед dev/build (tauri.conf.json → beforeDevCommand / beforeBuildCommand).
import fs from "node:fs";
import path from "node:path";

const here = import.meta.dir;
const out = path.join(here, "dist");
fs.mkdirSync(path.join(out, "icons"), { recursive: true });

const result = await Bun.build({
  entrypoints: [path.join(here, "web/main.js")],
  outdir: out,
  target: "browser",
  minify: true,
});
if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}

for (const file of ["index.html", "style.css"]) fs.copyFileSync(path.join(here, "web", file), path.join(out, file));
const icons = path.join(here, "../icons");
for (const file of fs.readdirSync(icons)) fs.copyFileSync(path.join(icons, file), path.join(out, "icons", file));
console.log("Інтерфейс програми зібрано в desktop/app/dist");
