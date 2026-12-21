// Докладні смарт-поради, як у Смарт-прогнозі Стихії: прості правила над прогнозом (без ШІ),
// розкладені по розділах, + народні прикмети з чесною звіркою з моделями.
import { fmtTemp, fmtWind, getLocale, fill } from "./core.js";

const SNOW = [71, 73, 75, 77, 85, 86];
const FOG = [45, 48];
const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
const hh = (iso) => String(iso || "").slice(11, 16);
const hourOf = (iso) => Number(String(iso || "").slice(11, 13));

// ───────── Народні прикмети (спрощена копія src/utils/folkSigns.js) ─────────
const WINTER = [11, 12, 1, 2, 3];
const COLD_HALF = [10, 11, 12, 1, 2, 3];
const WARM_HALF = [4, 5, 6, 7, 8, 9];
const SUMMER = [5, 6, 7, 8, 9];
const south = (d) => d >= 135 && d <= 247.5;
const north = (d) => d >= 315 || d <= 45;

const folkContext = (w) => {
  const c = w.current;
  const hours = w.hours || [];
  const night = hours.slice(0, 18).filter((h) => hourOf(h.time) >= 22 || hourOf(h.time) <= 6);
  const p6 = hours[6]?.pressure;
  return {
    month: Number(String(w.localTime || "").slice(5, 7)),
    mmdd: String(w.localTime || "").slice(5, 10),
    temp: c.temp,
    hum: c.humidity ?? null,
    p: c.pressure ?? null,
    trend: c.pressure != null && p6 != null ? p6 - c.pressure : null,
    windDir: c.windDir ?? null,
    wind: c.wind ?? 0,
    cover: c.cover ?? null,
    dew: c.dew ?? null,
    code: c.code ?? 0,
    next3: hours.slice(0, 3),
    hours,
    night,
    days: w.days || [],
  };
};
const snowingSoon = (c) => SNOW.includes(c.code) || c.next3.some((h) => SNOW.includes(h.code));

const WEATHER_SIGNS = [
  { id: "smokeDown", predicts: "rain", check: (c) => c.p != null && ((c.p <= 1008 && (c.trend ?? 0) <= -1) || (c.p <= 1010 && (c.hum ?? 0) >= 85)) },
  { id: "smokeUp", predicts: "dry", check: (c) => c.p != null && c.p >= 1020 && c.wind <= 3 && (c.hum ?? 100) < 80 },
  { id: "southWind", months: WINTER, predicts: "thaw", check: (c) => c.temp <= 1 && c.windDir != null && south(c.windDir) && c.wind >= 3 },
  { id: "northWind", predicts: "colder", check: (c) => c.windDir != null && north(c.windDir) && c.wind >= 4 },
  {
    id: "starryFrost", months: WINTER, predicts: "clear",
    check: (c) => c.night.length >= 4 && avg(c.night.map((h) => h.cover ?? 100)) <= 30 && Math.min(...c.night.map((h) => h.temp)) <= -3,
  },
  {
    id: "cloudyNight", months: WINTER, predicts: "warmer",
    check: (c) => c.night.length >= 4 && avg(c.night.map((h) => h.cover ?? 0)) >= 85 && Math.min(...c.night.map((h) => h.temp)) <= 0,
  },
  { id: "bigFlakes", months: COLD_HALF, predicts: "thaw", check: (c) => snowingSoon(c) && c.temp >= -2 && c.temp <= 1 },
  { id: "fineSnow", months: COLD_HALF, predicts: "colder", check: (c) => snowingSoon(c) && c.temp <= -7 },
  { id: "rime", months: COLD_HALF, predicts: "clear", check: (c) => c.temp <= -2 && (c.hum ?? 0) >= 85 && (c.cover ?? 100) <= 40 },
  { id: "frostCalm", months: WINTER, predicts: "clear", check: (c) => c.temp <= -10 && c.wind <= 2 },
  { id: "fog", predicts: "dry", check: (c) => (FOG.includes(c.code) || c.next3.some((h) => FOG.includes(h.code))) && (c.p ?? 0) >= 1012 },
  { id: "stuffy", months: SUMMER, predicts: "storm", check: (c) => c.temp >= 27 && (c.dew ?? 0) >= 17 },
  { id: "swallows", months: WARM_HALF, predicts: "rain", check: (c) => (c.hum ?? 0) >= 80 && c.p != null && c.p <= 1008 && c.temp >= 8 },
];

const frosty = (c) => c.temp <= 0;
const CALENDAR_SIGNS = [
  { id: "pokrovaCold", date: "10-01", check: (c) => frosty(c) || snowingSoon(c) },
  { id: "pokrovaWarm", date: "10-01", check: (c) => !(frosty(c) || snowingSoon(c)) },
  { id: "mykhailaFog", date: "11-08", predicts: "thaw", check: (c) => FOG.includes(c.code) || (c.hum ?? 0) >= 95 },
  { id: "vvedenniaFrost", date: "11-21", check: frosty },
  { id: "vvedenniaWarm", date: "11-21", check: (c) => !frosty(c) },
  { id: "katerynyCompare", date: "11-24", check: () => true },
  { id: "andriiaSnow", date: "11-30", check: snowingSoon },
  { id: "mykolaiaSnow", date: "12-06", check: snowingSoon },
  { id: "rizdvoWarm", date: "12-25", check: (c) => c.temp > 0 },
  { id: "rizdvoFrost", date: "12-25", check: (c) => c.temp <= -5 },
  { id: "vodokhreshcheClear", date: "01-06", check: (c) => c.temp <= -3 && (c.cover ?? 100) <= 40 },
  { id: "vodokhreshcheSnow", date: "01-06", check: snowingSoon },
  { id: "stritenniaWarm", date: "02-02", check: (c) => c.temp > 0 },
  { id: "stritenniaCold", date: "02-02", check: (c) => c.temp <= 0 },
  { id: "blahovishchennia", date: "03-25", check: () => true },
];

// Звірка з моделями на даних інформера (доба погодинно + 8 днів)
const verify = (predicts, c) => {
  if (!predicts) return "far";
  const d0 = c.days[0], d1 = c.days[1];
  if (predicts === "warmer" || predicts === "colder") {
    if (!d0 || !d1) return "neutral";
    const delta = (d1.max + d1.min) / 2 - (d0.max + d0.min) / 2;
    const signed = predicts === "warmer" ? delta : -delta;
    return signed >= 1 ? "agree" : signed <= -1 ? "disagree" : "neutral";
  }
  if (predicts === "rain" || predicts === "dry") {
    const prob = Math.max(0, ...c.hours.map((h) => h.rain ?? 0));
    const mm = (d0?.precip ?? 0) + (d1?.precip ?? 0);
    const r = prob >= 60 || mm >= 1 ? "agree" : prob < 40 && mm < 0.3 ? "disagree" : "neutral";
    if (predicts === "rain") return r;
    return r === "agree" ? "disagree" : r === "disagree" ? "agree" : "neutral";
  }
  if (predicts === "thaw") {
    const max = Math.max(...c.hours.map((h) => h.temp), d1?.max ?? -99);
    return max > 0 ? "agree" : max <= -2 ? "disagree" : "neutral";
  }
  if (predicts === "storm") return c.hours.some((h) => h.code >= 95) ? "agree" : "disagree";
  if (predicts === "clear") return !d1 ? "neutral" : d1.code <= 2 ? "agree" : d1.code === 3 || d1.code >= 51 ? "disagree" : "neutral";
  return "neutral";
};

const folkSigns = (w, lang, limit = 2) => {
  const c = folkContext(w);
  const texts = getLocale(lang).folk || {};
  const out = [];
  for (const s of CALENDAR_SIGNS) if (s.date === c.mmdd && s.check(c)) out.push({ text: texts[`c_${s.id}`], verdict: verify(s.predicts, c), calendar: true });
  const seen = new Set();
  for (const s of WEATHER_SIGNS) {
    if (out.length >= limit) break;
    if ((s.months && !s.months.includes(c.month)) || seen.has(s.predicts) || !s.check(c)) continue;
    seen.add(s.predicts);
    out.push({ text: texts[`s_${s.id}`], verdict: verify(s.predicts, c) });
  }
  return out.filter((x) => x.text).slice(0, limit + 1);
};

/**
 * Докладний звіт. o — одиниці: { uTemp, uWind }.
 * @returns {{ title: string, sections: Array<{ id: string, title: string, items: Array<{ label?: string, text: string, verdict?: string, verdictText?: string }> }> }}
 */
export const detailedReport = (w, lang = "uk", o = {}) => {
  const t = getLocale(lang).report;
  const tf = (v) => fmtTemp(v, o.uTemp);
  const wf = (v) => fmtWind(v, o.uWind, lang);
  const c = w.current;
  const d0 = w.days?.[0];
  const hours = (w.hours || []).filter((h) => h.temp != null);
  const sections = [];

  // Добовий баланс
  const bal = [];
  if (d0) {
    const amp = d0.max - d0.min;
    bal.push(fill(amp <= 3 ? t.flat : amp >= 10 ? t.swing : t.range, { day: tf(d0.max), night: tf(d0.min) }));
  }
  const diff = Math.round(Math.abs((c.feels ?? c.temp) - c.temp));
  if (diff >= 3) bal.push(fill(c.feels < c.temp ? t.feelsColder : t.feelsWarmer, { feels: tf(c.feels), diff }));
  if (d0 && d0.min <= 0 && d0.max > -2 && (d0.precip ?? 0) > 0) bal.push(t.nightIce);
  if (bal.length) sections.push({ id: "balance", title: t.sections.balance, items: bal.map((text) => ({ text })) });

  // Погодинні зміни
  if (hours.length >= 6) {
    const hr = [];
    const wet = hours.filter((h) => (h.rain ?? 0) >= 50);
    if (!wet.length) hr.push(t.noRain);
    else {
      const from = hh(wet[0].time);
      const to = hh(wet[wet.length - 1].time);
      hr.push(from === to ? fill(t.rainAt, { t: from }) : fill(t.rainSpan, { from, to }));
    }
    const hi = hours.reduce((a, b) => (b.temp > a.temp ? b : a));
    const lo = hours.reduce((a, b) => (b.temp < a.temp ? b : a));
    hr.push(fill(t.extremes, { max: tf(hi.temp), maxAt: hh(hi.time), min: tf(lo.temp), minAt: hh(lo.time) }));
    const wMax = Math.max(c.wind ?? 0, ...hours.map((h) => h.wind ?? 0));
    const gust = c.gust ?? 0;
    const windTpl = gust >= 15 ? t.windGust : wMax >= 10 ? t.windStrong : wMax >= 5 ? t.windMid : t.windCalm;
    hr.push(fill(windTpl, { w: wf(wMax), g: wf(gust) }));
    sections.push({ id: "hourly", title: t.sections.hourly, items: hr.map((text) => ({ text })) });
  }

  // Тижневий тренд
  const week = (w.days || []).slice(1, 8);
  if (week.length >= 4) {
    const wk = [fill(t.weekRange, { min: tf(Math.min(...week.map((d) => d.min))), max: tf(Math.max(...week.map((d) => d.max))) })];
    const mean = (ds) => avg(ds.map((d) => (d.max + d.min) / 2));
    const delta = mean(week.slice(3)) - mean(week.slice(0, 3));
    wk.push(delta >= 3 ? t.weekWarmer : delta <= -3 ? t.weekColder : t.weekStable);
    const wetDays = week.filter((d) => (d.rain ?? 0) >= 50 || (d.precip ?? 0) >= 1).length;
    wk.push(wetDays ? fill(t.rainyDays, { n: wetDays }) : t.dryWeek);
    sections.push({ id: "week", title: t.sections.week, items: wk.map((text) => ({ text })) });
  }

  // Атмосферні фактори
  const at = [];
  if (c.pressure != null && c.pressure < 1006) at.push(fill(t.lowP, { p: Math.round(c.pressure) }));
  else if (c.pressure != null && c.pressure > 1025) at.push(fill(t.highP, { p: Math.round(c.pressure) }));
  if (c.humidity >= 90) at.push(fill(t.wet, { h: Math.round(c.humidity) }));
  else if (c.humidity != null && c.humidity <= 30) at.push(fill(t.dry, { h: Math.round(c.humidity) }));
  if ((w.uv ?? 0) >= 6) at.push(fill(t.uv, { u: Math.round(w.uv) }));
  sections.push({ id: "atmo", title: t.sections.atmo, items: (at.length ? at : [t.atmoOk]).map((text) => ({ text })) });

  // Рекомендації та гардероб
  const adv = [];
  const a = t.adv;
  const rainy = (w.rainSoon ?? 0) >= 50;
  if (d0 && rainy && d0.min <= 1 && d0.max >= -2) adv.push({ label: a.ice[0], text: a.ice[1] });
  const f = Math.round(c.feels ?? c.temp);
  const wi = f <= -10 ? 0 : f <= 0 ? 1 : f <= 8 ? 2 : f <= 15 ? 3 : f <= 22 ? 4 : 5;
  adv.push({ label: a.wear, text: fill(t.wear[wi], { f }) });
  if (d0 && d0.min <= 0 && c.temp > 0) adv.push({ label: a.frost[0], text: fill(a.frost[1], { n: tf(d0.min) }) });
  if (rainy) adv.push({ label: a.umbrella[0], text: a.umbrella[1] });
  const fogNow = FOG.includes(c.code);
  const fog = hours.find((h) => FOG.includes(h.code));
  if (fogNow || fog) adv.push({ label: a.fog[0], text: fogNow ? a.fog[2] : fill(a.fog[1], { t: hh(fog.time) }) });
  if ((w.uv ?? 0) >= 5) adv.push({ label: a.sun[0], text: a.sun[1] });
  const nice = !rainy && c.temp >= 10 && c.temp <= 26 && (c.wind ?? 0) < 8;
  adv.push(nice ? { label: a.walk[0], text: a.walk[1] } : { label: a.stay[0], text: a.stay[1] });
  sections.push({ id: "advice", title: t.sections.advice, items: adv });

  // Народні прикмети
  const folk = folkSigns(w, lang);
  if (folk.length) {
    sections.push({
      id: "folk",
      title: t.sections.folk,
      items: folk.map((f) => ({ text: f.text, verdict: f.verdict, verdictText: t.verdict[f.verdict] })),
    });
  }
  return { title: t.more, sections };
};
