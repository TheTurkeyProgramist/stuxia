// Іконки погоди для віджетів поза сайтом — з тих самих react-icons, що й на сайті (src/utils/weatherIcons.jsx).
//   Android  → android/app/src/main/res/drawable/ic_w_*.xml (VectorDrawable, світлі кольори під темний фон віджета)
//   Windows  → public/widgets/icons/*.svg (Adaptive Card у панелі віджетів: середні тони, читаються і на світлій, і на темній темі)
//   Стіл     → desktop/icons/*.svg (програма для Windows і скін Rainmeter: світлі кольори під темну картку, як в Android)
// Запуск: node scripts/build-widget-icons.mjs  (після оновлення react-icons або зміни набору)
/* global console, Buffer */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ANDROID_DIR = path.join(ROOT, "android/app/src/main/res/drawable");
const WEB_DIR = path.join(ROOT, "public/widgets/icons");
const DESKTOP_DIR = path.join(ROOT, "desktop/icons");

// Android-колір #AARRGGBB / #RRGGBB → SVG fill (+ fill-opacity)
const svgFill = (argb) => {
  const hex = argb.replace("#", "");
  if (hex.length === 6) return `fill="#${hex}"`;
  const alpha = parseInt(hex.slice(0, 2), 16) / 255;
  return `fill="#${hex.slice(2)}"${alpha < 1 ? ` fill-opacity="${alpha.toFixed(2)}"` : ""}`;
};

// key → [набір react-icons, назва, колір на темному фоні (Android), колір для Windows]
const ICONS = {
  sun: ["fa", "FaSun", "#FFC83D", "#F5A623"],
  moon: ["bs", "BsMoonStarsFill", "#D6DEFF", "#7C8CF8"],
  cloud_sun: ["lia", "LiaCloudSunSolid", "#FFE7A3", "#E0A526"],
  cloud_moon: ["fa", "FaCloudMoon", "#D6DEFF", "#7C8CF8"],
  fog: ["fa", "FaSmog", "#CFD8DC", "#90A4AE"],
  drizzle: ["io5", "IoRainy", "#8FD3FF", "#2F8FE0"],
  rain_day: ["lia", "LiaCloudSunRainSolid", "#8FD3FF", "#2F8FE0"],
  rain_night: ["fa", "FaCloudMoonRain", "#8FD3FF", "#2F8FE0"],
  showers_night: ["lia", "LiaCloudMoonRainSolid", "#8FD3FF", "#2F8FE0"],
  snow: ["gi", "GiSnowing", "#E3F2FD", "#5AAEF0"],
  storm: ["io5", "IoThunderstorm", "#FFD54F", "#E8A500"],
  // Службові — лише для Android
  wind: ["bi", "BiWind", "#CCFFFFFF", null],
  refresh: ["md", "MdRefresh", "#FFFFFFFF", null],
};

const setCache = {};
const readIcon = (set, name) => {
  const src = (setCache[set] ||= fs.readFileSync(path.join(ROOT, "node_modules/react-icons", set, "index.js"), "utf8"));
  const m = src.match(new RegExp(`module\\.exports\\.${name} = function ${name} \\(props\\) \\{\\n\\s*return GenIcon\\((.*)\\)\\(props\\);`));
  if (!m) throw new Error(`Не знайшов ${set}/${name} у react-icons`);
  return JSON.parse(m[1]);
};

// Розбір SVG-шляху й запис із явними роздільниками. Старий PathParser Android не розуміє злиплих
// прапорців дуги («a1 1 0 011 1») і чисел на кшталт «.5.5» — переписуємо все однозначно.
const ARGS = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };
const normalizePath = (d) => {
  let i = 0;
  const out = [];
  const skip = () => { while (i < d.length && /[\s,]/.test(d[i])) i++; };
  const num = () => {
    skip();
    const m = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(d.slice(i));
    if (!m) throw new Error(`Не число в шляху біля «${d.slice(i, i + 12)}»`);
    i += m[0].length;
    return String(Number(m[0]));
  };
  const flag = () => {
    skip();
    if (d[i] !== "0" && d[i] !== "1") throw new Error(`Не прапорець дуги біля «${d.slice(i, i + 12)}»`);
    return d[i++];
  };
  let cmd = null;
  while (true) {
    skip();
    if (i >= d.length) break;
    if (/[a-zA-Z]/.test(d[i])) cmd = d[i++];
    else if (!cmd) throw new Error("Шлях не починається з команди");
    const n = ARGS[cmd.toLowerCase()];
    if (n === undefined) throw new Error(`Невідома команда «${cmd}»`);
    if (n === 0) { out.push(cmd); continue; }
    const args = cmd.toLowerCase() === "a" ? [num(), num(), num(), flag(), flag(), num(), num()] : Array.from({ length: n }, num);
    out.push(cmd + args.join(" "));
    // Повтор координат після M означає L (відповідно m → l)
    if (cmd === "M") cmd = "L";
    else if (cmd === "m") cmd = "l";
  }
  return out.join(" ");
};

const collectPaths = (node, acc = []) => {
  if (node.tag === "path" && node.attr?.d && node.attr.fill !== "none") {
    acc.push({ d: normalizePath(node.attr.d), evenOdd: node.attr.fillRule === "evenodd" || node.attr["fill-rule"] === "evenodd" });
  }
  (node.child || []).forEach((c) => collectPaths(c, acc));
  return acc;
};

fs.mkdirSync(WEB_DIR, { recursive: true });
fs.mkdirSync(DESKTOP_DIR, { recursive: true });
let android = 0;
let web = 0;
for (const [key, [set, name, androidColor, webColor]] of Object.entries(ICONS)) {
  const svg = readIcon(set, name);
  const [, , w, h] = svg.attr.viewBox.split(/\s+/).map(Number);
  const paths = collectPaths(svg);
  const size = Math.max(w, h);
  const header = `<!-- Згенеровано scripts/build-widget-icons.mjs з react-icons ${set}/${name}. Не правити вручну. -->`;

  const pathsXml = paths
    .map((p) => `        <path android:fillColor="${androidColor}"${p.evenOdd ? ' android:fillType="evenOdd"' : ""} android:pathData="${p.d}" />`)
    .join("\n");
  const xml = `<?xml version="1.0" encoding="utf-8"?>
${header}
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="${size}"
    android:viewportHeight="${size}">
    <group android:translateX="${(size - w) / 2}" android:translateY="${(size - h) / 2}">
${pathsXml}
    </group>
</vector>
`;
  fs.writeFileSync(path.join(ANDROID_DIR, `ic_w_${key}.xml`), xml);
  android++;

  fs.writeFileSync(
    path.join(DESKTOP_DIR, `${key}.svg`),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${svg.attr.viewBox}" width="64" height="64" ${svgFill(androidColor)}>${paths.map((p) => `<path${p.evenOdd ? ' fill-rule="evenodd"' : ""} d="${p.d}"/>`).join("")}</svg>\n`,
  );

  if (webColor) {
    const body = paths.map((p) => `<path${p.evenOdd ? ' fill-rule="evenodd"' : ""} d="${p.d}"/>`).join("");
    fs.writeFileSync(
      path.join(WEB_DIR, `${key}.svg`),
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${svg.attr.viewBox}" width="64" height="64" fill="${webColor}">${body}</svg>\n`,
    );
    web++;
  }
}
console.log(`Іконки віджетів: Android ${android}, Windows ${web}, стіл ${android}`);

// Зразок для вибору віджета в панелі Windows (manifest.json → widgets[].screenshots, обов'язковий, ≤1024 px).
// Значення погоди умовні — це лише картинка того, як виглядає віджет.
const iconSvg = (key, x, y, size) => {
  const [set, name, , color] = ICONS[key];
  const svg = readIcon(set, name);
  const d = collectPaths(svg).map((p) => `<path d="${p.d}"/>`).join("");
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${svg.attr.viewBox}" fill="${color}">${d}</svg>`;
};
const hours = [["15:00", "cloud_sun", "4°C"], ["16:00", "cloud_sun", "3°C"], ["17:00", "rain_day", "2°C"], ["18:00", "rain_night", "1°C"], ["19:00", "cloud_moon", "0°C"]];
const font = `font-family="Segoe UI, Arial, sans-serif"`;
const shot = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
  <rect width="600" height="400" fill="#dfe7f1"/>
  <rect x="40" y="30" width="520" height="340" rx="18" fill="#ffffff"/>
  <text x="72" y="82" ${font} font-size="24" font-weight="700" fill="#0067c0">Київ</text>
  <text x="528" y="80" ${font} font-size="16" fill="#6b7280" text-anchor="end">14:30</text>
  ${iconSvg("cloud_sun", 72, 104, 84)}
  <text x="180" y="150" ${font} font-size="52" font-weight="700" fill="#111827">3°C</text>
  <text x="182" y="182" ${font} font-size="19" fill="#374151">Хмарно з проясненнями</text>
  <text x="72" y="228" ${font} font-size="16" fill="#6b7280">Відчувається 0°C  ·  ↑ 5°C  ↓ −1°C  ·  4.2 м/с</text>
  <line x1="72" y1="250" x2="528" y2="250" stroke="#e5e7eb" stroke-width="2"/>
  ${hours.map(([t, k, v], i) => {
    const cx = 118 + i * 91;
    return `<text x="${cx}" y="280" ${font} font-size="15" fill="#6b7280" text-anchor="middle">${t}</text>
  ${iconSvg(k, cx - 17, 292, 34)}
  <text x="${cx}" y="350" ${font} font-size="17" font-weight="700" fill="#111827" text-anchor="middle">${v}</text>`;
  }).join("\n  ")}
</svg>`;
try {
  const { default: sharp } = await import("sharp");
  await sharp(Buffer.from(shot)).png({ compressionLevel: 9 }).toFile(path.join(ROOT, "public/widgets/screenshot-now.png"));
  console.log("Зразок віджета Windows: public/widgets/screenshot-now.png");
} catch (err) {
  console.warn("Зразок віджета Windows не зроблено (потрібен sharp):", err.message);
}
