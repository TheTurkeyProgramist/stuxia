// Мовні пакети: усі 26 повні, плейсхолдери збігаються з англійськими, звіт будується кожною мовою
import { describe as d, test, expect } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { LANGUAGES, registerLocale, getLocale, getTexts, hasLocale, resolveLang, fill, windDirection, smartTips } from "./core.js";
import { detailedReport } from "./report.js";

const dir = new URL("./locales/", import.meta.url);
const read = (code) => JSON.parse(readFileSync(new URL(`${code}.json`, dir), "utf8"));
const en = read("en");
const leaves = (o, p = "") =>
  Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" && !Array.isArray(v) ? leaves(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
const holes = (v) => (JSON.stringify(v).match(/\{\w+\}/g) || []).sort().join();

const sample = {
  current: { temp: 1, feels: -4, code: 61, cover: 90, isDay: 1, wind: 11, windDir: 200, gust: 17, humidity: 93, pressure: 1003, dew: 0 },
  localTime: "2026-12-25T10:00",
  uv: 1,
  rainSoon: 80,
  hours: Array.from({ length: 24 }, (_, i) => ({ time: `2026-12-25T${String((10 + i) % 24).padStart(2, "0")}:00`, temp: 1 - i / 6, rain: i > 3 && i < 8 ? 70 : 10, code: i === 2 ? 45 : 61, cover: 90, pressure: 1003 - i / 4, wind: 9 })),
  days: Array.from({ length: 8 }, (_, i) => ({ date: `2026-12-${25 + i}`, code: 61, max: 2 + i, min: -3 + i, rain: 60, precip: 2 })),
};

d("мовні пакети", () => {
  const files = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => f.replace(".json", ""));
  test("26 мов, кожна має файл", () => {
    expect(Object.keys(LANGUAGES).length).toBe(26);
    for (const code of Object.keys(LANGUAGES)) expect(files).toContain(code);
  });
  for (const code of files) {
    test(`${code}: повний і з тими ж плейсхолдерами`, () => {
      const pack = read(code);
      expect(pack.code).toBe(code);
      for (const [path, v] of leaves({ ui: en.ui, report: en.report })) {
        const own = path.split(".").reduce((a, k) => a?.[k], pack);
        if (path === "ui.windTitle" && own == null) continue; // необов'язковий: береться з англійського
        expect(own, `${code}: ${path}`).toBeDefined();
        expect(holes(own), `${code}: ${path}`).toBe(holes(v));
        if (Array.isArray(v)) expect(own.length).toBe(v.length);
      }
      expect(Object.keys(pack.folk).length).toBeGreaterThan(20);
      registerLocale(pack);
      const rep = detailedReport(sample, code);
      expect(rep.sections.length).toBeGreaterThan(3);
      for (const s of rep.sections) for (const it of s.items) expect(it.text).not.toMatch(/\{\w+\}|undefined/);
      expect(smartTips(sample, code, 3).join(" ")).not.toMatch(/\{\w+\}|undefined/);
      expect(windDirection(200, code).short).toBe(pack.ui.dir[4]);
    });
  }
});

d("власна мова", () => {
  test("неповний пакет доповнюється англійським", () => {
    registerLocale({ code: "eo", name: "Esperanto", ui: { clear: "Klara", edit: { add: "Aldoni" } } });
    expect(hasLocale("eo")).toBe(true);
    expect(getTexts("eo").clear).toBe("Klara");
    expect(getTexts("eo").edit.add).toBe("Aldoni");
    expect(getTexts("eo").edit.close).toBe("Close");
    expect(getLocale("eo").report.more).toBe("Detailed forecast");
  });
  test("можна перекрити рядок вбудованої мови", () => {
    registerLocale({ code: "uk", ui: { tipOk: "Гарного вам дня!" } });
    expect(getTexts("uk").tipOk).toBe("Гарного вам дня!");
    expect(getTexts("uk").clear).toBe("Ясно");
    registerLocale({ code: "uk", ui: { tipOk: "Гарного дня!" } });
  });
  test("pt-BR → pt, невідома мова → англійська", () => {
    expect(resolveLang("pt-BR")).toBe("pt");
    expect(getTexts("xx").clear).toBe("Clear");
  });
  test("fill підставляє значення й лишає невідомі", () => {
    expect(fill("до {w}, {x}", { w: "5 м/с" })).toBe("до 5 м/с, {x}");
  });
});
