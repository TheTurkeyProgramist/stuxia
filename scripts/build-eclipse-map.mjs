/* global process, Buffer, fetch, URL, console */
// «Де видно затемнення»: для кожного затемнення на 10 років уперед рахує країни й області
// та найкраще місце на суходолі. Результат — public/astro/eclipses.json і назви областей мовами.
//   bun scripts/build-eclipse-map.mjs [шлях до ne_10m_admin_1_states_provinces.zip]
// Далі — bun scripts/build-region-names.mjs (назви областей рештою мов).
// Межі — Natural Earth (суспільне надбання). Без аргументу архів завантажується сам.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { inflateRawSync } from "node:zlib";
import {
  Body, GeoMoon, GeoVector, NextGlobalSolarEclipse, NextLunarEclipse, Observer, RotateVector,
  Rotation_EQJ_EQD, SearchGlobalSolarEclipse, SearchLocalSolarEclipse, SearchLunarEclipse, SiderealTime,
} from "astronomy-engine";

const SOURCE = "https://naciscdn.org/naturalearth/10m/cultural/ne_10m_admin_1_states_provinces.zip";
const OUT = "public/astro/";
const LANGS = ["uk", "en", "de", "fr", "es", "it", "pl", "nl", "pt", "el", "hu", "sv", "zh", "ar", "ja", "tr", "ko", "fa"];
const FROM = new Date(new Date().getTime() - 86400000);
const YEARS = 10;
const GRID = 0.25; // крок сітки, градуси (≈25 км)
const RAD = Math.PI / 180;
const AU = 149597870.7;
const SUN_R = 695700;
const MOON_R = 1737.4;
const MIN = 60000;

// ── Natural Earth ────────────────────────────────────────────
const unzip = (buf) => {
  const files = {};
  let eocd = buf.length - 22;
  while (buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  let p = buf.readUInt32LE(eocd + 16);
  for (let i = buf.readUInt16LE(eocd + 10); i > 0; i--) {
    const [method, size] = [buf.readUInt16LE(p + 10), buf.readUInt32LE(p + 20)];
    const [n, m, k] = [buf.readUInt16LE(p + 28), buf.readUInt16LE(p + 30), buf.readUInt16LE(p + 32)];
    const at = buf.readUInt32LE(p + 42);
    const start = at + 30 + buf.readUInt16LE(at + 26) + buf.readUInt16LE(at + 28);
    const raw = buf.subarray(start, start + size);
    files[buf.toString("utf8", p + 46, p + 46 + n).split(".").pop()] = method ? inflateRawSync(raw) : raw;
    p += 46 + n + m + k;
  }
  return files;
};

const readDbf = (b) => {
  const [n, head, len] = [b.readUInt32LE(4), b.readUInt16LE(8), b.readUInt16LE(10)];
  const fields = [];
  for (let o = 32, at = 1; b[o] !== 13; o += 32) {
    fields.push([b.toString("latin1", o, o + 11).replace(/\0.*/, ""), at, b[o + 16]]);
    at += b[o + 16];
  }
  return Array.from({ length: n }, (_, i) =>
    Object.fromEntries(fields.map(([k, at, size]) => [k, b.toString("utf8", head + i * len + at, head + i * len + at + size).replace(/\0/g, "").trim()])),
  );
};

const readShp = (b) => {
  const out = [];
  for (let o = 100; o < b.length; ) {
    const size = b.readInt32BE(o + 4) * 2;
    const r = o + 8;
    const rings = [];
    if (b.readInt32LE(r) === 5) {
      const [parts, points] = [b.readInt32LE(r + 36), b.readInt32LE(r + 40)];
      const starts = Array.from({ length: parts }, (_, i) => b.readInt32LE(r + 44 + i * 4));
      const base = r + 44 + parts * 4;
      starts.forEach((s, i) => {
        const end = starts[i + 1] ?? points;
        rings.push(Array.from({ length: end - s }, (_, j) => [b.readDoubleLE(base + (s + j) * 16), b.readDoubleLE(base + (s + j) * 16 + 8)]));
      });
    }
    out.push(rings);
    o = r + size;
  }
  return out;
};

// Код країни. Natural Earth записує Крим і Севастополь за Росією — це Україна
const countryOf = (r) => {
  if (/^UA-/.test(r.iso_3166_2)) return "UA";
  if (r.iso_a2 !== "-1") return r.iso_a2;
  return { Somaliland: "SO", "Northern Cyprus": "CY", "Baykonur Cosmodrome": "KZ" }[r.admin] || null;
};

const crossings = (rings, lat) => {
  const xs = [];
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i++) {
      const [x1, y1] = ring[i - 1];
      const [x2, y2] = ring[i];
      if (y1 > lat !== y2 > lat) xs.push(x1 + ((lat - y1) / (y2 - y1)) * (x2 - x1));
    }
  }
  return xs.sort((a, b) => a - b);
};
const inside = (rings, lat, lon) => crossings(rings, lat).filter((x) => x > lon).length % 2 === 1;

// ── Геометрія ────────────────────────────────────────────────
// Точка на поверхні (км) без обертання Землі: x·cos/sin довготи додаються до зоряного часу
const prepare = (lat, lon) => {
  const f = 1 / 298.257223563;
  const c = 1 / Math.sqrt(Math.cos(lat * RAD) ** 2 + (1 - f) ** 2 * Math.sin(lat * RAD) ** 2);
  return {
    lat, lon, lonR: lon * RAD,
    rxy: 6378.137 * c * Math.cos(lat * RAD), z: 6378.137 * c * (1 - f) ** 2 * Math.sin(lat * RAD),
    up: [Math.cos(lat * RAD), Math.sin(lat * RAD)],
  };
};

// Положення Сонця й Місяця щохвилини в системі екватора дати
const ephemeris = (startMs, minutes) =>
  Array.from({ length: minutes + 1 }, (_, i) => {
    const d = new Date(startMs + i * MIN);
    const rot = Rotation_EQJ_EQD(d);
    const s = RotateVector(rot, GeoVector(Body.Sun, d, true));
    const m = RotateVector(rot, GeoMoon(d));
    return { s: [s.x * AU, s.y * AU, s.z * AU], m: [m.x * AU, m.y * AU, m.z * AU], g: SiderealTime(d) * 15 * RAD };
  });
const at = (eph, t) => {
  const i = Math.max(0, Math.min(eph.length - 2, Math.floor(t)));
  const k = t - i;
  if (k === 0) return eph[i];
  const [a, b] = [eph[i], eph[i + 1]];
  const mix = (u, v) => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k, u[2] + (v[2] - u[2]) * k];
  const turn = b.g < a.g ? b.g + 2 * Math.PI : b.g;
  return { s: mix(a.s, b.s), m: mix(a.m, b.m), g: a.g + (turn - a.g) * k };
};

const DARK = { f: 0, central: false };
/** Що видно з точки: частка закритого Сонця (0, якщо Сонце під обрієм) і чи це повна/кільцева фаза. */
const solarView = (p, e) => {
  const a = e.g + p.lonR;
  const [ca, sa] = [Math.cos(a), Math.sin(a)];
  const [ox, oy] = [p.rxy * ca, p.rxy * sa];
  const [sx, sy, sz] = [e.s[0] - ox, e.s[1] - oy, e.s[2] - p.z];
  // Сонце під обрієм — далі не рахуємо
  if (sx * p.up[0] * ca + sy * p.up[0] * sa + sz * p.up[1] <= 0) return DARK;
  const sd = Math.sqrt(sx * sx + sy * sy + sz * sz);
  const [mx, my, mz] = [e.m[0] - ox, e.m[1] - oy, e.m[2] - p.z];
  const md = Math.sqrt(mx * mx + my * my + mz * mz);
  const [cx, cy, cz] = [sy * mz - sz * my, sz * mx - sx * mz, sx * my - sy * mx];
  const sep = Math.atan2(Math.sqrt(cx * cx + cy * cy + cz * cz), sx * mx + sy * my + sz * mz);
  const [rs, rm] = [Math.asin(SUN_R / sd), Math.asin(MOON_R / md)];
  if (sep >= rs + rm) return DARK;
  if (sep <= Math.abs(rs - rm)) return { f: rm >= rs ? 1 : (rm / rs) ** 2, central: true };
  const a1 = Math.acos((sep * sep + rs * rs - rm * rm) / (2 * sep * rs));
  const a2 = Math.acos((sep * sep + rm * rm - rs * rs) / (2 * sep * rm));
  const area = rs * rs * (a1 - Math.sin(2 * a1) / 2) + rm * rm * (a2 - Math.sin(2 * a2) / 2);
  return { f: area / (Math.PI * rs * rs), central: false };
};

const bestSolar = (p, eph) => {
  let best = { f: 0, central: false, t: 0 };
  const look = (t) => {
    const v = solarView(p, at(eph, t));
    if ((v.central && !best.central) || (v.central === best.central && v.f > best.f)) best = { ...v, t };
  };
  for (let t = 0; t < eph.length; t += 10) look(t);
  if (!best.f) return best;
  // Навколо найкращого десятка хвилин — щотри, потім щохвилини (і біля сходу чи заходу теж)
  for (const [step, n] of [[3, 3], [1, 2]]) {
    const mid = best.t;
    for (let k = -n; k <= n; k++) if (k) look(Math.max(0, Math.min(eph.length - 1, mid + k * step)));
  }
  // Повна фаза буває й коротша за хвилину
  const near = best.t;
  if (!best.central && best.f > 0.85) for (let k = -11; k <= 11; k++) look(Math.max(0, near + k / 12));
  return best;
};
const centralSeconds = (p, eph, t) => {
  const step = 1 / 30;
  const seen = (x) => x > 0 && x < eph.length - 1 && solarView(p, at(eph, x)).central;
  if (!seen(t)) return { sec: 0, mid: t };
  let [a, b] = [t, t];
  while (seen(a - step)) a -= step;
  while (seen(b + step)) b += step;
  return { sec: (b - a) * 60, mid: (a + b) / 2 };
};

const moonSinAlt = (p, e) => {
  const a = e.g + p.lonR;
  const [ox, oy] = [p.rxy * Math.cos(a), p.rxy * Math.sin(a)];
  const [x, y, z] = [e.m[0] - ox, e.m[1] - oy, e.m[2] - p.z];
  return (x * p.up[0] * Math.cos(a) + y * p.up[0] * Math.sin(a) + z * p.up[1]) / Math.sqrt(x * x + y * y + z * z);
};

// ── Області й сітка точок ────────────────────────────────────
const zip = isMainThread
  ? process.argv[2] ? readFileSync(process.argv[2]) : Buffer.from(await (await fetch(SOURCE)).arrayBuffer())
  : Buffer.from(workerData.zip);
const files = unzip(zip);
const shapes = readShp(files.shp);
const regions = readDbf(files.dbf)
  .map((r, i) => ({ r, rings: shapes[i], iso: countryOf(r) }))
  .filter((x) => x.iso && x.iso !== "AQ" && x.rings.length);
for (const x of isMainThread ? [] : regions) {
  const pts = [];
  let [lo, hi] = [90, -90];
  for (const ring of x.rings) for (const [, y] of ring) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
  for (let lat = Math.ceil(lo / GRID) * GRID; lat <= hi; lat += GRID) {
    const xs = crossings(x.rings, lat + 1e-7);
    const step = GRID / Math.max(0.15, Math.cos(lat * RAD));
    for (let i = 0; i + 1 < xs.length; i += 2) for (let lon = Math.ceil(xs[i] / step) * step; lon <= xs[i + 1]; lon += step) pts.push(prepare(lat, lon));
  }
  // Береги й межі: острівці та вузькі краї проходять між вузлами сітки
  for (const ring of x.rings) {
    let last = null;
    for (const [lon, lat] of ring) {
      if (last && Math.abs(lat - last[1]) < GRID && Math.abs(lon - last[0]) * Math.cos(lat * RAD) < GRID) continue;
      pts.push(prepare(lat, lon));
      last = [lon, lat];
    }
  }
  // Малі області можуть не зловити жодної точки сітки
  if (pts.length < 4) pts.push(prepare(Number(x.r.latitude), Number(x.r.longitude)));
  x.pts = pts;
}

const round = (v, d = 2) => Number(v.toFixed(d));
regions.forEach((x, i) => (x.id = i));
const nameIndex = (region) => region.id;
const regionAt = (lat, lon) => regions.find((x) => inside(x.rings, lat, lon));

/** Рівні за країнами. value — 0..1 у точці, zone — точка в найкращій зоні. */
const levels = (measure, zonePossible) => {
  const by = new Map();
  for (const region of regions) {
    let c = by.get(region.iso);
    if (!c) by.set(region.iso, (c = { min: 1, max: 0, all: true, zone: [] }));
    let any = false;
    for (const p of region.pts) {
      const { value, zone } = measure(p, region);
      c.min = Math.min(c.min, value);
      c.max = Math.max(c.max, value);
      if (zone) any = true;
      else c.all = false;
    }
    if (any) c.zone.push(region);
  }
  const out = { ideal: [], great: {}, moderate: {} };
  for (const [iso, c] of [...by].sort((a, b) => b[1].max - a[1].max || a[0].localeCompare(b[0]))) {
    // Униз: 99,7 % — це ще не повне затемнення
    const range = [Math.floor(c.min * 100), Math.floor(c.max * 100)];
    if (zonePossible && c.all) out.ideal.push(iso);
    else if (zonePossible && c.zone.length) out.great[iso] = { min: range[0], regions: c.zone.map(nameIndex) };
    else if (range[1] >= 1) out.moderate[iso] = range;
  }
  return out;
};

const end = new Date(FROM);
end.setUTCFullYear(end.getUTCFullYear() + YEARS);

const solarEvent = (e) => {
  const start = e.peak.date.getTime() - 210 * MIN;
  const eph = ephemeris(start, 420);
  let best = null;
  const lv = levels((p, region) => {
    const v = bestSolar(p, eph);
    if (v.f && (!best || v.central >= best.v.central)) {
      const sec = v.central ? centralSeconds(p, eph, v.t).sec : 0;
      if (!best || (v.central && !best.v.central) || sec > best.sec || (!v.central && v.f > best.v.f)) best = { p, v, sec, region };
    }
    return { value: v.f, zone: v.central };
  }, e.kind !== "partial");
  // Уточнюємо найкраще місце: крокуємо від точки сітки, не виходячи з тієї самої області
  for (let step = GRID / 2; best && step > 0.004; ) {
    const next = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([a, b]) => prepare(best.p.lat + a * step, best.p.lon + b * step))
      .filter((p) => inside(best.region.rings, p.lat, p.lon))
      .map((p) => { const v = bestSolar(p, eph); return { p, v, sec: v.central ? centralSeconds(p, eph, v.t).sec : 0, region: best.region }; })
      .filter((c) => (best.v.central ? c.v.central && c.sec > best.sec : c.v.central || c.v.f > best.v.f + 1e-6))
      .sort((a, b) => b.sec - a.sec || b.v.f - a.v.f)[0];
    if (next) best = next;
    else step /= 2;
  }
  const t = best.v.central ? centralSeconds(best.p, eph, best.v.t).mid : best.v.t;
  // Звірка з бібліотекою в найкращій точці
  const local = SearchLocalSolarEclipse(new Date(start - 6 * 3600000), new Observer(best.p.lat, best.p.lon, 0));
  if (best.v.central) {
    const lib = (local.total_end.time.date - local.total_begin.time.date) / 1000;
    if (Math.abs(lib - best.sec) > 8) throw new Error(`Фаза ${e.peak.date.toISOString()}: ${best.sec} проти ${lib} с`);
  } else if (local.peak.altitude > 1 && Math.abs(local.obscuration - best.v.f) > 0.02) {
    throw new Error(`Покриття ${e.peak.date.toISOString()}: ${best.v.f} проти ${local.obscuration}`);
  }
  return {
    kind: "solar", type: e.kind, peak: e.peak.date.toISOString(),
    center: e.latitude === undefined ? null : { lat: round(e.latitude), lon: round(e.longitude), iso: regionAt(e.latitude, e.longitude)?.iso || null },
    best: {
      lat: round(best.p.lat), lon: round(best.p.lon), iso: best.region.iso, region: nameIndex(best.region),
      time: new Date(start + t * MIN).toISOString(), percent: Math.floor(best.v.f * 100 + 1e-6), ...(best.sec ? { seconds: Math.round(best.sec) } : {}),
    },
    ...lv,
  };
};

const lunarEvent = (e) => {
  const half = e.kind === "penumbral" ? e.sd_penum : e.sd_partial;
  const start = e.peak.date.getTime() - half * MIN;
  const eph = ephemeris(start, Math.ceil(half * 2)).filter((_, i, all) => i % 5 === 0 || i === all.length - 1);
  const mid = ephemeris(e.peak.date.getTime(), 1)[0];
  const zenith = prepare(Math.asin(mid.m[2] / Math.hypot(...mid.m)) / RAD, ((Math.atan2(mid.m[1], mid.m[0]) - mid.g) / RAD + 540) % 360 - 180);
  if (zenith.lon < -180) zenith.lon += 360;
  let best = null;
  const lv = levels((p, region) => {
    const high = moonSinAlt(p, mid);
    if (!best || high > best.high) best = { p, high, region };
    const part = eph.filter((x) => moonSinAlt(p, x) > 0).length / eph.length;
    return { value: part, zone: part === 1 };
  }, e.kind !== "penumbral");
  return {
    kind: "lunar", type: e.kind, peak: e.peak.date.toISOString(),
    center: { lat: round(zenith.lat), lon: round(zenith.lon), iso: regionAt(zenith.lat, zenith.lon)?.iso || null },
    best: { lat: round(best.p.lat), lon: round(best.p.lon), iso: best.region.iso, region: nameIndex(best.region), time: e.peak.date.toISOString() },
    ...lv,
  };
};

const tasks = [];
for (let e = SearchGlobalSolarEclipse(FROM); e.peak.date < end; e = NextGlobalSolarEclipse(e.peak)) tasks.push(() => solarEvent(e));
for (let e = SearchLunarEclipse(FROM); e.peak.date < end; e = NextLunarEclipse(e.peak)) tasks.push(() => lunarEvent(e));

if (!isMainThread) {
  // Потік бере кожне n-те затемнення
  parentPort.postMessage(tasks.filter((_, i) => i % workerData.count === workerData.index).map((run) => run()));
} else {
  const count = Math.max(1, Math.floor(availableParallelism() / 2));
  const parts = await Promise.all(
    Array.from({ length: count }, (_, index) => new Promise((resolve, reject) => {
      const w = new Worker(new URL(import.meta.url), { workerData: { zip, count, index } });
      w.once("message", (list) => {
        resolve(list);
        w.terminate(); // інакше процес не завершиться
      });
      w.once("error", reject);
    })),
  );
  const events = parts.flat().sort((a, b) => a.peak.localeCompare(b.peak));
  if (events.length !== tasks.length) throw new Error(`Пораховано ${events.length} з ${tasks.length}`);

  // У файли назв ідуть лише області, що справді згадані; номери стискаємо
  const used = new Map();
  const short = (id) => {
    if (!used.has(id)) used.set(id, used.size);
    return used.get(id);
  };
  for (const e of events) {
    e.best.region = short(e.best.region);
    for (const c of Object.values(e.great)) c.regions = c.regions.map(short);
  }
  mkdirSync(OUT, { recursive: true });
  // Довідка про згадані області — для scripts/build-region-names.mjs
  writeFileSync(new URL("./eclipse-regions.json", import.meta.url), JSON.stringify([...used.keys()].map((id) => {
    const { r, iso } = regions[id];
    return { iso, code: r.iso_3166_2, q: r.wikidataid, name: r.name, en: r.name_en, uk: r.name_uk };
  })));
  writeFileSync(`${OUT}eclipses.json`, JSON.stringify({ source: "Natural Earth, astronomy-engine", events }));
  for (const lang of LANGS) {
    writeFileSync(`${OUT}regions-${lang}.json`, JSON.stringify([...used.keys()].map((id) => regions[id].r[`name_${lang}`] || regions[id].r.name_en || regions[id].r.name)));
  }
  // Країни мовами, яких не знає Chrome (див. src/utils/astroFormats.js); bun їх має
  const isos = [...new Set(events.flatMap((e) => [e.best.iso, ...e.ideal, ...Object.keys(e.great), ...Object.keys(e.moderate)]))].sort();
  for (const lang of ["be", "so", "qu"]) {
    const names = new Intl.DisplayNames(lang, { type: "region" });
    writeFileSync(`${OUT}countries-${lang}.json`, JSON.stringify(Object.fromEntries(isos.map((iso) => [iso, names.of(iso)]))));
  }
  console.log(`Затемнень ${events.length}, назв областей ${used.size}, потоків ${count}`);
}
