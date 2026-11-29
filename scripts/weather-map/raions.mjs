// Разовий генератор public/raions.json — межі районів України для шару тривог (OpenStreetMap, ODbL).
// geoBoundaries ADM2 не годиться: там райони до реформи 2020 року. Запуск (рідко, коли зміняться межі):
//   bun scripts/weather-map/raions.mjs
// Можна передати готову відповідь Overpass файлом: bun scripts/weather-map/raions.mjs raions.json
import { readFile, writeFile } from "node:fs/promises";
import { REGION_NAMES } from "../../src/components/ClimateMap/styxiaAlerts.js";

const OVERPASS = "https://overpass-api.de/api/interpreter";
const QUERY = '[out:json][timeout:240];area["ISO3166-1"="UA"][admin_level=2]->.u;relation["boundary"="administrative"]["admin_level"="6"](area.u);out geom;';
const OBLASTS = "weather-data/regions.txt"; // з bun run weather:build
const TOLERANCE = 0.006; // градуси, ~500 м

const load = async (file) => {
  if (file) return JSON.parse(await readFile(file, "utf8"));
  const res = await fetch(OVERPASS, { method: "POST", headers: { "User-Agent": "boundary-build-script" }, body: new URLSearchParams({ data: QUERY }) });
  if (!res.ok) throw new Error(`Overpass ${res.status}`);
  return res.json();
};

// Відрізки меж (ways) склеюються за спільними кінцями в замкнені кільця
const rings = (ways) => {
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const rest = ways.map((w) => w.slice());
  const out = [];
  while (rest.length) {
    const ring = rest.pop();
    while (!same(ring[0], ring.at(-1))) {
      const end = ring.at(-1);
      const i = rest.findIndex((w) => same(w[0], end) || same(w.at(-1), end));
      if (i < 0) break;
      const [next] = rest.splice(i, 1);
      if (!same(next[0], end)) next.reverse();
      ring.push(...next.slice(1));
    }
    if (ring.length > 3 && same(ring[0], ring.at(-1))) out.push(ring);
  }
  return out;
};

// Спрощення Дугласа — Пекера
const simplify = (points) => {
  if (points.length < 3) return points;
  const [ax, ay] = points[0];
  const [bx, by] = points.at(-1);
  const length = Math.hypot(bx - ax, by - ay);
  let far = 0;
  let distance = 0;
  for (let i = 1; i < points.length - 1; i += 1) {
    const [x, y] = points[i];
    const d = length ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length : Math.hypot(x - ax, y - ay);
    if (d > distance) [far, distance] = [i, d];
  }
  if (distance <= TOLERANCE) return [points[0], points.at(-1)];
  return [...simplify(points.slice(0, far + 1)).slice(0, -1), ...simplify(points.slice(far))];
};

const inside = ([x, y], ring) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [ax, ay] = ring[i];
    const [bx, by] = ring[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
};

const polygonsOf = (geometry) => (geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates);

const oblasts = JSON.parse(await readFile(OBLASTS, "utf8")).features;
// Область району — та, в яку потрапляє більшість точок його межі (центр може опинитися в місті-анклаві)
const oblastOf = (ring) => {
  const [cx, cy] = ring.reduce(([x, y], p) => [x + p[0] / ring.length, y + p[1] / ring.length], [0, 0]);
  const samples = ring.map(([x, y]) => [x + (cx - x) * 0.1, y + (cy - y) * 0.1]);
  let best = null;
  let votes = 0;
  for (const feature of oblasts) {
    const count = samples.filter((p) => polygonsOf(feature.geometry).some((polygon) => inside(p, polygon[0]))).length;
    if (count > votes) [best, votes] = [feature, count];
  }
  return REGION_NAMES[best?.properties.iso];
};

const { elements } = await load(process.argv[2]);
const features = elements.flatMap((relation) => {
  const name = (relation.tags["name:uk"] || relation.tags.name)?.replace(/[’ʼ]/g, "'");
  if (!name?.endsWith("район")) return [];
  const outer = rings(
    relation.members.filter((m) => m.type === "way" && m.role !== "inner" && m.geometry).map((m) => m.geometry.map((p) => [p.lon, p.lat])),
  );
  if (!outer.length) {
    console.warn("без контуру:", name);
    return [];
  }
  const largest = outer.reduce((a, b) => (b.length > a.length ? b : a));
  // Кільце замкнене, тож спрощуємо двома половинами
  const coordinates = outer.map((ring) => {
    const half = Math.floor(ring.length / 2);
    const line = [...simplify(ring.slice(0, half + 1)).slice(0, -1), ...simplify(ring.slice(half))];
    return [line.map(([x, y]) => [+x.toFixed(3), +y.toFixed(3)])];
  });
  return [{ type: "Feature", properties: { name, oblast: oblastOf(largest) }, geometry: { type: "MultiPolygon", coordinates } }];
});

await writeFile("public/raions.json", JSON.stringify({ type: "FeatureCollection", features }));
console.log(`Райони: ${features.length}, без області: ${features.filter((f) => !f.properties.oblast).length}`);
