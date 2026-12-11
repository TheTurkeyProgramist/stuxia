// Віджети конектора Стихії для Claude (MCP Apps, специфікація 2026-01-26): HTML, який Claude
// показує прямо в чаті в ізольованому iframe. Сервер — functions/api/mcp.js.
//
// Кожен віджет — самодостатня сторінка без зовнішніх скриптів: пісочниця Claude пускає лише
// домени, перелічені в _meta.ui.csp, а web-worker'и (MapLibre) там не гарантовані. Тому графік
// і карта — звичайний SVG.
//
// Зв'язок із Claude — JSON-RPC через window.parent.postMessage:
//   віджет → ui/initialize → ui/notifications/initialized; Claude → ui/notifications/tool-result
//   (structuredContent інструмента); віджет → ui/notifications/size-changed, ui/open-link.
//
// ВАЖЛИВО: файл імпортує Cloudflare-функція — нічого з i18n/React тут не імпортуємо.

import { ICONS } from "./weatherIcons.js";

export const UI_MIME = "text/html;profile=mcp-app";
export const SITE_URL = "https://stuxia.com/";

// Сторонні карти, які дозволяють вбудовування (перевірено X-Frame-Options / frame-ancestors 11.12.2026).
// Ventusky забороняє фрейми (SAMEORIGIN) — його тут немає.
export const FRAME_PROVIDERS = {
  windy: {
    title: "Windy — вітер, опади, температура",
    origin: "https://embed.windy.com",
    url: ({ lat, lon, zoom }) =>
      `https://embed.windy.com/embed2.html?lat=${lat}&lon=${lon}&zoom=${zoom}&level=surface&overlay=wind&menu=&message=true&marker=`,
  },
  blitzortung: {
    title: "Blitzortung — блискавки наживо",
    origin: "https://map.blitzortung.org",
    url: ({ lat, lon, zoom }) => `https://map.blitzortung.org/#${zoom}/${lat}/${lon}`,
  },
  saveecobot: {
    title: "SaveEcoBot — якість повітря",
    origin: "https://www.saveecobot.com",
    url: () => "https://www.saveecobot.com/maps",
  },
  alerts_in_ua: {
    title: "alerts.in.ua — мапа тривог",
    origin: "https://alerts.in.ua",
    url: () => "https://alerts.in.ua/",
  },
  ukrainealarm: {
    title: "Ukraine Alarm — мапа тривог",
    origin: "https://map.ukrainealarm.com",
    url: () => "https://map.ukrainealarm.com/",
  },
  air_traffic: {
    title: "The Air Traffic — літаки в небі",
    origin: "https://globe.theairtraffic.com",
    url: ({ lat, lon, zoom }) => `https://globe.theairtraffic.com/?lat=${lat}&lon=${lon}&zoom=${zoom}`,
  },
};

// ───────── Спільне: стиль і місток до Claude ─────────

const BASE_CSS = `
:root{color-scheme:light dark;--bg:#ffffff;--fg:#1d1b19;--muted:#6b645d;--line:#e4ddd5;--card:#f7f3ee;--accent:#5c3d27;--accent2:#3f2a1b;--warm:#e07a1f;--cool:#2f7fd1;--rain:#4aa3df}
html[data-theme=dark]{--bg:#121820;--fg:#eef2f6;--muted:#9aa6b2;--line:#2c3642;--card:#1b232d;--warm:#ff9c45;--cool:#6cb4ff;--rain:#5bb6f0}
*{box-sizing:border-box}
body{margin:0;padding:14px 16px;background:var(--bg);color:var(--fg);font:14px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
h1{font-size:17px;margin:0 0 2px;font-weight:650}
.sub{color:var(--muted);font-size:12px;margin-bottom:10px}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.btn{border:0;border-radius:999px;padding:6px 12px;font:inherit;font-size:12.5px;cursor:pointer;color:#fff;background:linear-gradient(180deg,var(--accent),var(--accent2))}
.chip{border:1px solid var(--line);background:var(--card);color:var(--fg);border-radius:999px;padding:5px 11px;font:inherit;font-size:12.5px;cursor:pointer}
.chip[aria-pressed=true]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
.foot{margin-top:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;color:var(--muted);font-size:11.5px}
.empty{color:var(--muted);padding:24px 0;text-align:center}
`;

// Мінімальний клієнт MCP Apps без SDK
const BRIDGE_JS = `
const bridge = (() => {
  let seq = 0; const pending = new Map(); const handlers = {};
  const send = (m) => window.parent.postMessage(m, "*");
  const request = (method, params) => new Promise((res, rej) => { const id = ++seq; pending.set(id, { res, rej }); send({ jsonrpc: "2.0", id, method, params }); });
  const notify = (method, params) => send({ jsonrpc: "2.0", method, params });
  const applyContext = (ctx) => { if (ctx && ctx.theme) document.documentElement.dataset.theme = ctx.theme; };
  window.addEventListener("message", (e) => {
    if (e.source !== window.parent) return;
    const m = e.data; if (!m || m.jsonrpc !== "2.0") return;
    if (m.id != null && !m.method) { const p = pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.rej(m.error) : p.res(m.result); } return; }
    if (m.method === "ui/notifications/host-context-changed") applyContext(m.params);
    if (m.method === "ui/resource-teardown" || m.method === "ping") { send({ jsonrpc: "2.0", id: m.id, result: {} }); return; }
    if (handlers[m.method]) handlers[m.method](m.params || {});
  });
  const sizeUp = () => notify("ui/notifications/size-changed", { width: document.documentElement.scrollWidth, height: Math.ceil(document.documentElement.getBoundingClientRect().height) });
  new ResizeObserver(sizeUp).observe(document.documentElement);
  if (matchMedia("(prefers-color-scheme: dark)").matches) document.documentElement.dataset.theme = "dark";
  request("ui/initialize", { protocolVersion: "2026-01-26", appInfo: { name: document.title, version: "1.0.0" }, appCapabilities: {} })
    .then((r) => { applyContext(r && r.hostContext); notify("ui/notifications/initialized", {}); sizeUp(); })
    .catch(() => notify("ui/notifications/initialized", {}));
  return {
    on: (method, fn) => { handlers[method] = fn; },
    onResult: (fn) => { handlers["ui/notifications/tool-result"] = (p) => { fn(p.structuredContent || null, p); requestAnimationFrame(sizeUp); }; },
    openLink: (url) => request("ui/open-link", { url }).catch(() => window.open(url, "_blank", "noopener")),
  };
})();
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
`;

const page = (title, css, body, js) => `<!DOCTYPE html>
<html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><style>${BASE_CSS}${css}</style></head>
<body>${body}<script>${BRIDGE_JS}${js}</script></body></html>`;

// ───────── Погода: картка «зараз» (альбомна, як картка міста на сайті) і графік прогнозу ─────────

export const weatherViewHtml = () =>
  page(
    "Стихія — погода",
    `
.ic{display:inline-flex;width:1em;height:1em}
.ic svg{width:100%;height:100%}
.head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;margin-bottom:10px}
.head h1{display:flex;align-items:center;gap:6px}
.head h1 .ic{color:#f43f5e;font-size:18px}
.clock{display:flex;align-items:center;gap:5px;color:var(--muted);font-size:12.5px}
.top{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:10px 18px;background:var(--card);border-radius:14px;padding:12px 16px;margin-bottom:12px;align-items:center}
@media (max-width:520px){.top{grid-template-columns:1fr}}
.main{display:flex;align-items:center;gap:12px}
.main .big{font-size:54px;line-height:1}
.t{font-size:40px;font-weight:700;line-height:1;white-space:nowrap}
.cond{font-size:15px}
.cond small{color:var(--muted);font-size:13px}
.precip{display:flex;align-items:center;gap:6px;color:var(--rain);font-size:13.5px;font-weight:600;margin-top:8px}
.details{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px;font-size:13px;color:var(--muted)}
.details span{display:flex;align-items:center;gap:6px;white-space:nowrap}
.details .ic{font-size:16px}
.details b{color:var(--fg);font-weight:600}
h2{font-size:14px;margin:4px 0 6px;font-weight:650}
.hours{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;text-align:center;margin-bottom:10px}
.hour{display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 0}
.hour .time{color:var(--muted);font-size:12px}
.hour .icw{position:relative;font-size:28px;line-height:1}
.hour .prob{position:absolute;left:62%;top:-4px;font-size:10.5px;font-weight:700;color:var(--rain)}
.hour .temp{font-weight:700;font-size:14px}
svg.chart{width:100%;height:auto;display:block}
.legend{display:flex;gap:14px;font-size:11.5px;color:var(--muted);margin:4px 0 0}
.legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}
.tip{position:fixed;pointer-events:none;background:var(--fg);color:var(--bg);font-size:12px;padding:6px 8px;border-radius:8px;opacity:0;transition:opacity .12s;max-width:220px}
`,
    `<div id="app"><div class="empty">Завантажую погоду…</div></div><div class="tip" id="tip"></div>`,
    `
const ICONS = ${JSON.stringify(ICONS)};
const icon = (name, color) => '<span class="ic"' + (color ? ' style="color:' + color + '"' : "") + ">" + ICONS[name] + "</span>";
// Те саме, що conditionIcon у QuickWeather.jsx
const SNOW = [71, 73, 75, 77, 85, 86], STORM = [95, 96, 99], RAIN = [61, 63, 65, 66, 67];
const condIcon = (code, isDay) => {
  if (code === 0) return isDay ? icon("sun", "#fbbf24") : icon("moon", "#fde68a");
  if (code === 1 || code === 2) return isDay ? icon("dayCloud", "#fcd34d") : icon("nightCloud", "#cbd5e1");
  if (code === 45 || code === 48) return icon("fog", "#94a3b8");
  if (SNOW.includes(code)) return icon("snow", "#bae6fd");
  if (STORM.includes(code)) return icon("storm", "#a78bfa");
  if (code >= 51 && code <= 57) return icon("sprinkle", "#7dd3fc");
  if (code >= 80 && code <= 82) return icon("showers", "#60a5fa");
  if (RAIN.includes(code)) return icon("rain", "#60a5fa");
  return icon("cloud", "#cbd5e1");
};
const WET_PROBABILITY = 40;
const DAYS = ["нд", "пн", "вт", "ср", "чт", "пт", "сб"];
const fmt = (v, d = 0) => (v == null || Number.isNaN(v) ? "—" : (Math.round(v * 10 ** d) / 10 ** d + 0).toLocaleString("uk-UA")); // + 0: без «-0»
const temp = (v) => { if (v == null) return "—"; const n = Math.round(v) + 0; return (n > 0 ? "+" : "") + n + "°"; };
const dayLabel = (iso) => { const d = new Date(iso + "T12:00"); return DAYS[d.getDay()] + " " + d.getDate(); };
const app = document.getElementById("app");
const tip = document.getElementById("tip");

const nowBlock = (data) => {
  const c = data.current;
  const details = [
    ["wind", "Вітер", c.wind_speed_ms != null && fmt(c.wind_speed_ms, 1) + " м/с"],
    ["drop", "Вологість", c.humidity_percent != null && fmt(c.humidity_percent) + "%"],
    ["speed", "Тиск", c.pressure_hpa != null && fmt(c.pressure_hpa) + " гПа"],
    ["uv", "УФ-індекс", c.uv_index != null && fmt(c.uv_index, 1)],
  ].filter((d) => d[2]);
  const wetNow = /дощ|мряка|злива|сніг|гроза|снігопад/.test(c.conditions || "");
  const precip = wetNow ? "Зараз " + c.conditions : data.precip_line;
  return \`<div class="top"><div>
  <div class="main"><span class="big">\${condIcon(c.weather_code, c.is_day)}</span><span class="t">\${temp(c.temperature_c)}</span>
  <span class="cond">\${esc(c.conditions)}<br><small>відчувається \${temp(c.feels_like_c)}</small></span></div>
  \${precip ? '<div class="precip">' + icon(wetNow || !/без опадів/.test(precip) ? "umbrella" : "umbrellaOff") + esc(precip) + "</div>" : ""}
  </div><div class="details">\${details.map(([i, l, v]) => '<span>' + icon(i) + l + ": <b>" + v + "</b></span>").join("")}</div></div>\`;
};

const hoursRow = (hours) => \`<h2>Найближча доба</h2><div class="hours">\${hours.map((h) =>
  '<div class="hour"><span class="time">' + esc(h.time) + '</span><span class="icw">' + condIcon(h.weather_code, h.is_day) +
  ((h.precipitation_probability ?? 0) >= WET_PROBABILITY ? '<span class="prob">' + h.precipitation_probability + "%</span>" : "") +
  '</span><span class="temp">' + temp(h.temperature_c) + "</span></div>").join("")}</div>\`;

function chart(days) {
  const W = 640, H = 230, L = 34, R = 34, T = 18, B = 40;
  const n = days.length, step = (W - L - R) / Math.max(1, n);
  const temps = days.flatMap((d) => [d.temp_max_c, d.temp_min_c]).filter((v) => v != null);
  let lo = Math.floor(Math.min(...temps) - 2), hi = Math.ceil(Math.max(...temps) + 2);
  if (hi - lo < 6) { hi += 3; lo -= 3; }
  const pMax = Math.max(5, ...days.map((d) => d.precipitation_mm || 0));
  const x = (i) => L + step * (i + 0.5);
  const y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  const yp = (v) => (H - B) - (H - T - B) * 0.55 * (v / pMax);
  let g = "";
  for (let k = 0; k <= 5; k++) {
    const v = lo + ((hi - lo) * k) / 5, yy = y(v);
    g += \`<line x1="\${L}" x2="\${W - R}" y1="\${yy}" y2="\${yy}" stroke="var(--line)"/><text x="\${L - 6}" y="\${yy + 4}" text-anchor="end" font-size="10" fill="var(--muted)">\${Math.round(v) + 0}°</text>\`;
  }
  if (lo < 0 && hi > 0) g += \`<line x1="\${L}" x2="\${W - R}" y1="\${y(0)}" y2="\${y(0)}" stroke="var(--muted)" stroke-dasharray="3 3"/>\`;
  days.forEach((d, i) => {
    const p = d.precipitation_mm || 0, bw = Math.min(26, step * 0.55);
    if (p > 0) g += \`<rect x="\${x(i) - bw / 2}" y="\${yp(p)}" width="\${bw}" height="\${H - B - yp(p)}" rx="3" fill="var(--rain)" opacity=".45"/>\`;
    if (p >= 0.1) g += \`<text x="\${x(i)}" y="\${yp(p) - 3}" text-anchor="middle" font-size="9.5" fill="var(--rain)">\${fmt(p, 1)}</text>\`;
    g += \`<text x="\${x(i)}" y="\${H - B + 16}" text-anchor="middle" font-size="10.5" fill="var(--fg)">\${dayLabel(d.date)}</text>\`;
    g += \`<rect x="\${x(i) - step / 2}" y="\${T}" width="\${step}" height="\${H - T}" fill="transparent" data-i="\${i}"/>\`;
  });
  const line = (key, color) => {
    const pts = days.map((d, i) => (d[key] == null ? null : [x(i), y(d[key])])).filter(Boolean);
    return \`<polyline points="\${pts.map((p) => p.join(",")).join(" ")}" fill="none" stroke="\${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>\` +
      pts.map((p, i) => \`<circle cx="\${p[0]}" cy="\${p[1]}" r="3.2" fill="\${color}"/><text x="\${p[0]}" y="\${p[1] + (key === "temp_max_c" ? -8 : 15)}" text-anchor="middle" font-size="10" font-weight="600" fill="\${color}">\${temp(days[i][key])}</text>\`).join("");
  };
  return \`<svg class="chart" viewBox="0 0 \${W} \${H}" role="img" aria-label="Графік прогнозу">\${g}\${line("temp_max_c", "var(--warm)")}\${line("temp_min_c", "var(--cool)")}</svg>\`;
}

function render(data) {
  if (!data) { app.innerHTML = '<div class="empty">Немає даних.</div>'; return; }
  const sub = data.kind === "current"
    ? icon("clock") + "місцевий час " + esc((data.current.time || "").slice(11, 16))
    : "Прогноз на " + data.days.length + " дн. · " + esc(data.source || "");
  let html = \`<div class="head"><h1>\${icon("place")}\${esc(data.place)}</h1><span class="clock">\${sub}</span></div>\`;
  if (data.kind === "current") html += nowBlock(data);
  // Рядок годин — коли він є: у картці «зараз» і в короткому прогнозі (1–3 дні)
  if (data.hours && data.hours.length) html += hoursRow(data.hours);
  // Графік — від 3 днів: на 1–2 дні рядок годин каже більше
  if (data.kind === "forecast" && data.days && data.days.length >= 3) {
    html += chart(data.days) + '<div class="legend"><span><i style="background:var(--warm)"></i>максимум</span><span><i style="background:var(--cool)"></i>мінімум</span><span><i style="background:var(--rain);opacity:.6"></i>опади, мм</span></div>';
  }
  html += \`<div class="foot"><span>Дані: Open-Meteo · Стихія</span><button class="btn" id="open">Відкрити на Стихії</button></div>\`;
  app.innerHTML = html;
  document.getElementById("open").onclick = () => bridge.openLink(data.url || "${SITE_URL}");
  const svg = app.querySelector("svg.chart");
  if (svg) {
    svg.addEventListener("mousemove", (e) => {
      const i = e.target.dataset && e.target.dataset.i; if (i == null) { tip.style.opacity = 0; return; }
      const d = data.days[i];
      tip.innerHTML = \`<b>\${dayLabel(d.date)}</b> · \${esc(d.conditions || "")}<br>\${temp(d.temp_min_c)}…\${temp(d.temp_max_c)} · опади \${fmt(d.precipitation_mm, 1)} мм (\${fmt(d.precipitation_probability_max_percent)}%)<br>вітер до \${fmt(d.wind_max_ms, 1)} м/с, пориви \${fmt(d.gusts_max_ms, 1)}\`;
      tip.style.left = Math.min(e.clientX + 12, innerWidth - 230) + "px"; tip.style.top = e.clientY + 12 + "px"; tip.style.opacity = 1;
    });
    svg.addEventListener("mouseleave", () => (tip.style.opacity = 0));
  }
}
bridge.onResult(render);
`,
  );

// ───────── Карта Стихії: тривоги і температура по областях ─────────

/**
 * geometry — області у вигляді { iso: [[ [lon,lat], … ], …] } (лише зовнішні контури, спрощені).
 * Вшиваємо в HTML: ресурс Claude читає раз, а в результат інструмента йдуть лише стани.
 */
export const mapViewHtml = (geometry) =>
  page(
    "Карта Стихії",
    `
.map{position:relative;background:var(--card);border-radius:14px;overflow:hidden}
svg{width:100%;height:auto;display:block}
.reg{stroke:var(--bg);stroke-width:.9;cursor:pointer;transition:opacity .15s}
.reg:hover{opacity:.8}
.city text{font-size:9.5px;font-weight:650;paint-order:stroke;stroke:var(--card);stroke-width:3px}
.legend{display:flex;gap:12px;flex-wrap:wrap;font-size:11.5px;color:var(--muted);margin-top:8px}
.legend i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:5px;vertical-align:-1px}
.info{min-height:20px;margin-top:8px;font-size:13px}
`,
    `<div id="app"><h1>Карта Стихії</h1><div class="sub" id="sub">Завантажую…</div>
<div class="row" style="margin-bottom:8px"><button class="chip" data-l="alerts" aria-pressed="true">Тривоги</button><button class="chip" data-l="temp" aria-pressed="true">Температура</button></div>
<div class="map"><svg id="svg" viewBox="0 0 640 430"></svg></div>
<div class="legend" id="legend"></div><div class="info" id="info"></div>
<div class="foot"><span id="src"></span><button class="btn" id="open">Відкрити Карту Стихії</button></div></div>`,
    `
const GEO = ${JSON.stringify(geometry)};
const LON0 = 22, LON1 = 40.3, LAT0 = 44.3, LAT1 = 52.45, KX = Math.cos(48.4 * Math.PI / 180);
const W = 640, H = 430, PAD = 10;
const S = Math.min((W - 2 * PAD) / ((LON1 - LON0) * KX), (H - 2 * PAD) / (LAT1 - LAT0));
const px = (lon) => PAD + (lon - LON0) * KX * S, py = (lat) => PAD + (LAT1 - lat) * S;
const layers = { alerts: true, temp: true };
let data = null;
const svg = document.getElementById("svg"), info = document.getElementById("info");
const NS = "http://www.w3.org/2000/svg";
const ALERT = { full: "#e53935", partial: "#f57c00", yellow: "#ffb300", none: "var(--line)" };
const tempColor = (t) => { const stops = [[-20, "#3b4cc0"], [-10, "#4f8fe0"], [0, "#8ec9f0"], [10, "#a6d96a"], [20, "#fdae61"], [30, "#e8513a"]];
  if (t == null) return "#999"; for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) return stops[i - 1][1]; return stops[stops.length - 1][1]; };
const statusOf = (s) => !s ? "none" : s.alertnow ? "full" : s.yellow ? "yellow" : (s.partial || s.partRed) ? "partial" : "none";
const STATUS_TEXT = { full: "тривога на всю область", partial: "тривога в частині області", yellow: "жовтий рівень (загроза)", none: "немає тривоги" };

function draw() {
  svg.innerHTML = "";
  const states = (data && data.alerts && data.alerts.states) || {};
  for (const [iso, rings] of Object.entries(GEO.regions)) {
    const name = GEO.names[iso];
    const st = statusOf(states[name]);
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", rings.map((r) => "M" + r.map(([lo, la]) => px(lo).toFixed(1) + "," + py(la).toFixed(1)).join("L") + "Z").join(""));
    p.setAttribute("class", "reg");
    p.setAttribute("fill", layers.alerts ? ALERT[st] : "var(--line)");
    p.setAttribute("fill-opacity", layers.alerts && st !== "none" ? ".85" : ".7");
    p.onclick = p.onmouseenter = () => {
      const s = states[name];
      info.innerHTML = "<b>" + esc(name) + "</b> — " + STATUS_TEXT[st] + (s && s.changed && st !== "none" ? " з " + esc(s.changed.slice(11, 16)) + " (" + esc(s.changed.slice(0, 10)) + ")" : "");
    };
    svg.appendChild(p);
  }
  if (layers.temp && data && data.cities) {
    for (const c of data.cities) {
      const g = document.createElementNS(NS, "g"); g.setAttribute("class", "city");
      const x = px(c.lon), y = py(c.lat);
      g.innerHTML = '<circle cx="' + x + '" cy="' + y + '" r="4.2" fill="' + tempColor(c.temperature_c) + '" stroke="var(--bg)" stroke-width="1.2"/>' +
        '<text x="' + (x + 6) + '" y="' + (y + 3.5) + '" fill="var(--fg)">' + (c.temperature_c == null ? "" : Math.round(c.temperature_c) + "°") + "</text>";
      g.onmouseenter = g.onclick = () => { info.innerHTML = "<b>" + esc(c.name) + "</b> — " + (c.temperature_c == null ? "немає даних" : Math.round(c.temperature_c) + "°, " + esc(c.conditions || "")); };
      svg.appendChild(g);
    }
  }
  const leg = [];
  if (layers.alerts) leg.push(...[["full", "тривога"], ["partial", "частково"], ["yellow", "загроза"]].map(([k, t]) => '<span><i style="background:' + ALERT[k] + '"></i>' + t + "</span>"));
  if (layers.temp) leg.push('<span><i style="background:linear-gradient(90deg,#3b4cc0,#8ec9f0,#a6d96a,#fdae61,#e8513a)"></i>температура, −20…+30°</span>');
  document.getElementById("legend").innerHTML = leg.join("");
}

document.querySelectorAll(".chip").forEach((b) => (b.onclick = () => { layers[b.dataset.l] = !layers[b.dataset.l]; b.setAttribute("aria-pressed", layers[b.dataset.l]); draw(); }));
document.getElementById("open").onclick = () => bridge.openLink("${SITE_URL}");
bridge.onResult((d) => {
  data = d;
  const active = d && d.alerts ? Object.values(d.alerts.states || {}).filter((s) => statusOf(s) !== "none").length : 0;
  document.getElementById("sub").textContent = d && d.alerts ? "Тривоги: " + active + " обл. · станом на " + (d.alerts.checked_at_kyiv || "").slice(11, 16) + " (Київ)" : "Тривоги недоступні";
  document.getElementById("src").textContent = "Тривоги: " + ((d && d.alerts && d.alerts.source) || "—") + " · погода: Open-Meteo · межі: geoBoundaries (ODbL)";
  draw();
});
draw();
`,
  );

// ───────── Фрейм: стороння карта всередині чату ─────────

export const frameViewHtml = () =>
  page(
    "Стихія — фрейм",
    `iframe{width:100%;height:480px;border:0;border-radius:12px;background:var(--card);display:block}`,
    `<div id="app"><div class="empty">Завантажую карту…</div></div>`,
    `
const app = document.getElementById("app");
bridge.onResult((d) => {
  if (!d || !d.url) { app.innerHTML = '<div class="empty">Немає адреси фрейму.</div>'; return; }
  app.innerHTML = '<h1>' + esc(d.title) + '</h1><div class="sub">Фрейм із «Карти Стихії»</div>' +
    '<iframe src="' + esc(d.url) + '" title="' + esc(d.title) + '" loading="lazy" referrerpolicy="no-referrer" allow="fullscreen"></iframe>' +
    '<div class="foot"><span>' + esc(new URL(d.url).hostname) + '</span><button class="btn" id="open">Відкрити окремо</button></div>';
  document.getElementById("open").onclick = () => bridge.openLink(d.url);
});
`,
  );
