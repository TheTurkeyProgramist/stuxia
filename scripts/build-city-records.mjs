// Річні рекорди міст → public/records/<рік>.json
//
//   bun scripts/build-city-records.mjs          — рік, який зараз показує сайт (див. recordsYear)
//   bun scripts/build-city-records.mjs 2026     — конкретний рік
//   --dir=<тека>   куди писати (типово public/records)
//   --if-stale     нічого не робити, якщо файл уже є і дані в ньому свіжі (так запускає cloudflare.yml)
//
// Джерело — архів Open-Meteo (ERA5), ключ не потрібен. Запит за рік для одного міста «важить»
// ~26 викликів, а ліміт — 600 за хвилину, тож міста беремо по одному з паузою (~5 хв на всі).
// Рік, що ще триває, рахується по «сьогодні мінус 3 доби» (ERA5 запізнюється).

/* global process, console, setTimeout, fetch */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RECORD_VARS, recordCities, recordsYear, summarizeDays } from "../src/utils/cityRecords.js";

const ARCHIVE_LAG_DAYS = 3;
const PAUSE_MS = 3200;
const RETRY_PAUSE_MS = 65_000;

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const args = process.argv.slice(2);
const year = Number(args.find((a) => /^\d{4}$/.test(a))) || recordsYear();
const ifStale = args.includes("--if-stale");
const dirArg = args.find((a) => a.startsWith("--dir="))?.slice(6);
const dir = dirArg ? path.resolve(dirArg) : path.join(root, "public", "records");
const file = path.join(dir, `${year}.json`);

const lagEnd = new Date();
lagEnd.setDate(lagEnd.getDate() - ARCHIVE_LAG_DAYS);
const end = ymd(lagEnd) < `${year}-12-31` ? ymd(lagEnd) : `${year}-12-31`;
const start = `${year}-01-01`;
if (end < start) {
  console.error(`Рік ${year} ще не почався в архіві`);
  process.exit(1);
}

if (ifStale) {
  try {
    const prev = JSON.parse(await readFile(file, "utf8"));
    if (prev.to >= end) {
      console.log(`Рекорди ${year} свіжі (по ${prev.to}) — пропускаю`);
      process.exit(0);
    }
  } catch {
    /* файлу немає або він битий — рахуємо */
  }
}

const fetchCity = async (c) => {
  const url =
    `https://archive-api.open-meteo.com/v1/archive?latitude=${c.lat}&longitude=${c.lon}` +
    `&start_date=${start}&end_date=${end}&daily=${RECORD_VARS.join(",")}` +
    "&wind_speed_unit=ms&timezone=auto";
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const res = await fetch(url);
    if (res.ok) return (await res.json()).daily;
    if (res.status === 429) {
      console.warn(`  ліміт Open-Meteo, чекаю ${RETRY_PAUSE_MS / 1000} с…`);
      await sleep(RETRY_PAUSE_MS);
      continue;
    }
    throw new Error(`${c.key}: HTTP ${res.status}`);
  }
  throw new Error(`${c.key}: ліміт не відпустив`);
};

const cities = recordCities();
const out = {};
console.log(`Рекорди ${year}: ${start} … ${end}, міст: ${cities.length}`);
for (const [i, c] of cities.entries()) {
  const summary = summarizeDays(await fetchCity(c));
  if (summary) out[c.key] = summary;
  console.log(`  ${i + 1}/${cities.length} ${c.key}`);
  if (i < cities.length - 1) await sleep(PAUSE_MS);
}

await mkdir(dir, { recursive: true });
await writeFile(file, JSON.stringify({ year, from: start, to: end, complete: end === `${year}-12-31`, cities: out }));
console.log(`Готово: ${path.relative(root, file)}`);
