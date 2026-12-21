// bun run build: ESM для npm (dist/) і мінімізований IIFE-скрипт для <script> (../../public/widget.js),
// а також мовні пакети: dist/locales/*.json (npm, jsDelivr) і ../../public/widget-locales/*.json (stuxia.com)
/* global process */
import { existsSync, mkdirSync, copyFileSync, statSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const define = { __SW_VERSION__: JSON.stringify(pkg.version) };

const ensureDir = (d) => existsSync(d) || mkdirSync(d, { recursive: true }); // повторний mkdir на Windows у Bun падає з EEXIST
ensureDir("dist/locales");
const esm = await Bun.build({
  entrypoints: ["src/index.js", "src/react.jsx", "src/core.js"],
  outdir: "dist",
  format: "esm",
  target: "browser",
  external: ["react"],
  minify: true,
  define,
});
const script = await Bun.build({ entrypoints: ["src/script.js"], outdir: "dist", naming: "widget.js", format: "iife", target: "browser", minify: true, define });
if (!esm.success || !script.success) {
  console.error([...esm.logs, ...script.logs].join("\n"));
  process.exit(1);
}
copyFileSync("dist/widget.js", "../../public/widget.js");
console.log(`widget.js: ${(statSync("dist/widget.js").size / 1024).toFixed(1)} КБ`);

// Мовні пакети: перевіряємо, що це JSON з полем code, і кладемо стиснутими
ensureDir("../../public/widget-locales");
const files = readdirSync("src/locales").filter((f) => f.endsWith(".json"));
for (const f of files) {
  const pack = JSON.parse(readFileSync(`src/locales/${f}`, "utf8"));
  if (pack.code !== f.replace(".json", "")) throw new Error(`${f}: code "${pack.code}" не збігається з назвою файлу`);
  const min = JSON.stringify(pack);
  writeFileSync(`dist/locales/${f}`, min);
  writeFileSync(`../../public/widget-locales/${f}`, min);
}
console.log(`мовні пакети: ${files.length}`);
