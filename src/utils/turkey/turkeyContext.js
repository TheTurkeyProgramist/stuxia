// Формат .turkey: «що зараз» для місця й моменту часу. Усе рахує suncalc.
// Повертає не просто мітки, а й плавні ваги (щоб звук змінювався поступово, без стрибків):
//  • daypart — ніч / світанок / день / присмерк за висотою Сонця;
//  • season  — зима / весна / літо / осінь за датою (у південній півкулі зсув на пів року);
//  • moon    — 8 фаз Місяця за suncalc.getMoonIllumination.
import * as SunCalc from "suncalc";

const DEFAULT_LAT = 50.45; // Київ, як і в astro.js
const DEFAULT_LON = 30.52;

export const DAYPARTS = ["night", "dawn", "day", "dusk"];
export const SEASONS = ["winter", "spring", "summer", "autumn"];
export const MOON_PHASES = [
  "new",
  "waxingCrescent",
  "firstQuarter",
  "waxingGibbous",
  "full",
  "waningGibbous",
  "lastQuarter",
  "waningCrescent",
];

const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Позиція на колі з n рівновіддалених вузлів → ваги двох сусідніх вузлів
const circularWeights = (pos, n) => {
  const p = ((pos % n) + n) % n;
  const i = Math.floor(p);
  const f = p - i;
  return [
    [i % n, 1 - f],
    [(i + 1) % n, f],
  ];
};

const dayOfYearUTC = (date) => {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  return Math.floor((date.getTime() - start) / 86400000);
};

const argmax = (weights) => Object.entries(weights).sort((a, b) => b[1] - a[1])[0][0];

export const getSeasonWeights = (date, lat = DEFAULT_LAT) => {
  // Вузли сезонів — середини: зима ≈ 15 січня, весна ≈ 16 квітня, літо ≈ 16 липня, осінь ≈ 15 жовтня
  const shift = lat < 0 ? 182.6 : 0;
  const pos = (dayOfYearUTC(date) - 15 + shift) / 91.3125;
  const weights = Object.fromEntries(SEASONS.map((s) => [s, 0]));
  circularWeights(pos, 4).forEach(([i, w]) => {
    weights[SEASONS[i]] += w;
  });
  return weights;
};

export const getMoonWeights = (phase) => {
  const weights = Object.fromEntries(MOON_PHASES.map((m) => [m, 0]));
  circularWeights(phase * 8, 8).forEach(([i, w]) => {
    weights[MOON_PHASES[i]] += w;
  });
  return weights;
};

export const getDayWeights = (altitudeDeg, isMorning) => {
  const night = 1 - smoothstep(-12, -2, altitudeDeg);
  const day = smoothstep(2, 12, altitudeDeg);
  const twilight = Math.max(0, 1 - night - day);
  return { night, dawn: isMorning ? twilight : 0, day, dusk: isMorning ? 0 : twilight };
};

export const computeTurkeyContext = ({ date = new Date(), lat, lon } = {}) => {
  const when = date instanceof Date ? date : new Date(date);
  const la = Number.isFinite(lat) ? lat : DEFAULT_LAT;
  const lo = Number.isFinite(lon) ? lon : DEFAULT_LON;

  const sun = SunCalc.getPosition(when, la, lo);
  // suncalc 2.x: кути вже в градусах, азимут — від півночі за годинниковою стрілкою (90 = схід, 270 = захід)
  const altitudeDeg = sun.altitude;
  const isMorning = sun.azimuth < 180;
  const dayWeights = getDayWeights(altitudeDeg, isMorning);

  const moon = SunCalc.getMoonIllumination(when);
  const moonWeights = getMoonWeights(moon.phase);
  const seasonWeights = getSeasonWeights(when, la);

  return {
    date: when,
    lat: la,
    lon: lo,
    hemisphere: la < 0 ? "south" : "north",
    sunAltitudeDeg: altitudeDeg,
    daypart: argmax(dayWeights),
    dayWeights,
    season: argmax(seasonWeights),
    seasonWeights,
    moonPhase: argmax(moonWeights),
    moonPhaseValue: moon.phase,
    moonIllumination: moon.fraction,
    moonWeights,
  };
};
