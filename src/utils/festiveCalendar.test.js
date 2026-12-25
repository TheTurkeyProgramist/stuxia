import { describe, expect, test } from "bun:test";
import {
  FASTS,
  FESTIVE_DAYS,
  FESTIVE_GROUPS,
  NAMED_FESTIVE,
  fastsOn,
  festiveDatesIn,
  festiveEventsOn,
  festiveLabel,
  festiveName,
  festiveText,
  nextFestiveEvent,
  upcomingFasts,
  upcomingFestive,
  westernEaster,
} from "./festiveCalendar.js";
import { readdirSync } from "node:fs";
import { FAST_COLORS, fastRuns, packRuns } from "./chartFasts.js";
import { activePreset, defaultHidden, FAITH_BY_LANG, FAITH_GROUPS, HOLIDAY_PRESETS, isFastShown, isHolidayShown, parseHidden, serializeHidden } from "./holidayPrefs.js";
import { SPRITES, PALETTE } from "../components/PixelFestive/pixelSprites.js";
import uk from "../i18n/locales/uk.json";
import fs from "node:fs";
import i18next from "i18next";

const LOCALES = new URL("../i18n/locales/", import.meta.url);
const locales = Object.fromEntries(
  fs.readdirSync(LOCALES).map((f) => [f.replace(".json", ""), JSON.parse(fs.readFileSync(new URL(f, LOCALES), "utf8")).newsWeather]),
);

describe("festiveCalendar", () => {
  test("кожне свято має текст і наявні спрайти", () => {
    FESTIVE_DAYS.forEach((e) => {
      expect(uk.newsWeather.Weather[e.key]).toBeTruthy();
      e.items.forEach((name) => expect(SPRITES[name]).toBeTruthy());
    });
  });

  test("Великдень і Трійця 2027 — рухомі", () => {
    expect(festiveEventsOn(new Date(2027, 4, 2)).map((e) => e.key)).toContain("zVelykodnem2027Bazhaiu");
    expect(festiveEventsOn(new Date(2027, 5, 20)).map((e) => e.key)).toContain("triitsiaPiatdesiatnytsia");
    expect(festiveEventsOn(new Date(2026, 3, 12)).map((e) => e.key)).toContain("zVelykodnem2027Bazhaiu");
  });

  test("мусульманські, юдейські та західні свята — щороку своя дата", () => {
    const dates = (key, year) => festiveDatesIn(FESTIVE_DAYS.find((e) => e.key === key), year);
    expect(dates("kurbanBairam", 2027)).toEqual(["2027-05-16"]);
    expect(dates("kurbanBairam", 2028)).toEqual(["2028-05-05"]);
    expect(dates("ramadanBairam", 2026)).toEqual(["2026-03-20"]);
    expect(dates("ramadanStart", 2030)).toHaveLength(2); // місячний рік коротший — Рамадан двічі
    expect(dates("pesach", 2026)).toEqual(["2026-04-02"]);
    expect(dates("roshHashanah", 2027)).toEqual(["2027-10-02"]);
    expect(dates("hanukkah", 2026)).toEqual(["2026-12-05"]);
    expect([2025, 2026, 2027, 2038].map(westernEaster)).toEqual(["2025-04-20", "2026-04-05", "2027-03-28", "2038-04-25"]);
  });

  test("кожне свято має групу з вікна вибору, ключі не повторюються", () => {
    const ids = FESTIVE_GROUPS.map((g) => g.id);
    FESTIVE_DAYS.forEach((e) => {
      expect(e.groups.length).toBeGreaterThan(0);
      e.groups.forEach((g) => expect(ids).toContain(g));
    });
    ids.forEach((id) => expect(uk.ui.HolidayPicker[id]).toBeTruthy());
    expect(new Set(FESTIVE_DAYS.map((e) => e.key)).size).toBe(FESTIVE_DAYS.length);
    expect(upcomingFestive(new Date(2026, 11, 23)).length).toBe(FESTIVE_DAYS.length);
  });

  test("вибір свят: група, окреме свято, спільний Великдень", () => {
    const shown = (raw) => (e) => isHolidayShown(e, parseHidden(raw));
    const keys = (raw, ...d) => festiveEventsOn(new Date(...d), shown(raw)).map((e) => e.key);
    expect(keys("", 2027, 5, 28)).toEqual(["denKonstytutsiiUkrainy"]);
    expect(keys("g:state", 2027, 5, 28)).toEqual([]);
    expect(keys("d:denKonstytutsiiUkrainy", 2027, 5, 28)).toEqual([]);
    expect(keys("g:christianNew", 2027, 4, 2)).toEqual(["zVelykodnem2027Bazhaiu"]);
    expect(keys("g:christianNew,g:christianOld", 2027, 4, 2)).toEqual([]);
    expect(keys("g:christianNew", 2026, 11, 25)).toEqual(["rizdvoKhrystoveNovyiStyl"]);
    const none = HOLIDAY_PRESETS.find((p) => p.id === "none");
    const raw = serializeHidden({ groups: new Set(none.off), days: new Set() });
    expect(nextFestiveEvent(new Date(2026, 11, 26), shown(raw))).toBe(null);
    expect(activePreset(parseHidden(raw))).toBe("none");
    expect(activePreset(parseHidden(""))).toBe("all");
    expect(activePreset(parseHidden("d:pesach"))).toBe(null);
  });

  test("пости: межі, перехід через рік, роки без Петрового посту", () => {
    const on = (day, raw = "") => fastsOn(day, (f) => isFastShown(f, parseHidden(raw)));
    const keys = (day, raw) => on(day, raw).map((f) => f.key);
    // Великдень 2027: православний 2 травня, західний 28 березня; Рамадан 8 лютого — 8 березня (29 днів)
    expect(keys("2027-03-14", "g:christianWest")).toEqual([]);
    expect(on("2027-03-15", "g:christianWest")).toMatchObject([{ key: "greatLent", dayNo: 1, total: 48, end: "2027-05-01" }]);
    expect(keys("2027-05-02")).toEqual([]);
    expect(on("2027-02-10")).toMatchObject([{ key: "westLent", dayNo: 1, end: "2027-03-27" }, { key: "ramadanFast", dayNo: 3, total: 29 }]);
    expect(keys("2027-03-08")).toContain("ramadanFast");
    expect(keys("2027-03-09")).not.toContain("ramadanFast");
    expect(on("2026-12-23").map((f) => [f.key, f.dayNo, f.total])).toEqual([["nativityFastNew", 39, 40], ["nativityFastOld", 26, 40]]);
    expect(keys("2027-01-06")).toEqual(["nativityFastOld"]);
    expect(keys("2027-01-07")).toEqual([]);
    expect(keys("2027-06-28")).toEqual(["apostlesFastNew", "apostlesFastOld"]);
    expect(keys("2024-07-01")).toEqual(["apostlesFastOld"]); // пізній Великдень: за новим стилем посту немає
    expect(keys("2026-12-23", "g:fasts")).toEqual([]);
    expect(keys("2026-12-23", "g:christianOld")).toEqual(["nativityFastNew"]);
    expect(upcomingFasts(new Date(2026, 11, 23)).map((f) => f.key).sort()).toEqual(FASTS.map((f) => f.key).sort());
    FASTS.forEach((f) => expect(uk.ui.HolidayPicker[f.name]).toBeTruthy());
    // Смужки: коротка над довгою, а коли нижній ряд звільнився — наступна лягає туди
    const rows = (...lanes) => packRuns(lanes.map((labels) => ({ labels }))).map((r) => [r.label, r.row]);
    expect(rows(["н", "н", "", ""], ["с", "с", "с", ""])).toEqual([["с", 0], ["н", 1]]);
    expect(rows(["з", "з", "з", "з"], ["р", "", "", ""], ["", "", "в", "в"])).toEqual([["з", 0], ["р", 1], ["в", 1]]);
    expect(rows(["а", "", ""], ["", "б", "б"])).toEqual([["а", 0], ["б", 0]]);
    expect(fastRuns(["", "а", "а", "б", "", "б"])).toEqual([{ from: 1, to: 2, label: "а" }, { from: 3, to: 3, label: "б" }, { from: 5, to: 5, label: "б" }]);
  });

  test("за замовчуванням — традиції мови сайту", () => {
    const langs = readdirSync(new URL("../i18n/locales", import.meta.url)).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
    expect(Object.keys(FAITH_BY_LANG).sort()).toEqual(langs.sort());
    Object.values(FAITH_BY_LANG).flat().forEach((g) => expect(FAITH_GROUPS).toContain(g));
    const fasts = (day, lang) => fastsOn(day, (f) => isFastShown(f, defaultHidden(lang))).map((f) => f.key);
    expect(fasts("2026-12-23", "uk")).toEqual(["nativityFastNew", "nativityFastOld"]);
    expect(fasts("2026-12-23", "ro")).toEqual(["nativityFastNew"]);
    expect(fasts("2027-02-20", "tr")).toEqual(["ramadanFast"]);
    expect(fasts("2027-02-20", "pl-PL")).toEqual(["westLent"]);
    const days = (day, lang) => festiveEventsOn(day, (e) => isHolidayShown(e, defaultHidden(lang))).map((e) => e.key);
    expect(days("2027-08-24", "uk")).toEqual(["denNezalezhnostiUkrainy"]);
    expect(days("2027-08-24", "de")).toEqual([]);
    expect(days("2027-01-07", "uk")).toEqual(["rizdvoKhrystoveStaryiStyl"]);
    expect(days("2026-12-25", "uk")).toEqual(["rizdvoKhrystoveNovyiStyl"]);
    expect(days("2027-01-07", "ro")).toEqual([]);
    expect(days("2027-01-07", "be")).toEqual(["rizdvoKhrystoveStaryiStyl"]);
    expect(Object.keys(FAST_COLORS).sort()).toEqual([...new Set(FASTS.map((f) => f.name))].sort());
    expect(new Set(Object.values(FAST_COLORS).map((c) => c.dark)).size).toBe(6);
  });

  test("рік у вітанні з Великоднем — рік самого свята", () => {
    const [e] = festiveEventsOn(new Date(2028, 3, 16));
    for (const [lng, newsWeather] of Object.entries(locales)) {
      const i18n = i18next.createInstance();
      i18n.init({ lng, resources: { [lng]: { translation: { newsWeather } } }, interpolation: { escapeValue: false }, initImmediate: false, initAsync: false });
      const text = festiveText(i18n.t, e);
      expect(text).toContain(lng === "fa" ? "۲۰۲۸" : "2028");
      expect(text).not.toMatch(/2027|۲۰۲۷|\{\{/);
    }
  });

  test("привітання — лише в сам день свята, у списках — коротка назва", () => {
    const t = (k, vars) => k.split(".").slice(1).reduce((o, p) => o[p], uk.newsWeather).replace("{{year}}", vars?.year);
    const [e] = festiveEventsOn(new Date(2027, 4, 2));
    expect(festiveLabel(t, e, new Date(2027, 4, 2))).toContain("З Великоднем 2027!");
    expect(festiveLabel(t, e, new Date(2027, 4, 1))).toBe("Великдень");
    expect([...NAMED_FESTIVE].sort()).toEqual(Object.keys(uk.newsWeather.festiveNames).sort());
    for (const day of FESTIVE_DAYS) expect(festiveName(t, day)).not.toMatch(/[!?]|:\)|:\(|\.\.\./);
  });

  test("наступне свято переходить через рік", () => {
    expect(nextFestiveEvent(new Date(2026, 11, 26)).day).toBe("2027-01-01");
  });
});

describe("pixelSprites", () => {
  test("рядки однакової довжини й лише кольори палітри", () => {
    Object.entries(SPRITES).forEach(([name, rows]) => {
      const w = rows[0].length;
      rows.forEach((row) => {
        if (row.length !== w) throw new Error(`${name}: рядок «${row}» довжиною ${row.length}, а не ${w}`);
        [...row].forEach((ch) => {
          if (ch !== "." && !(ch in PALETTE)) throw new Error(`${name}: невідомий колір «${ch}»`);
        });
      });
    });
  });
});
