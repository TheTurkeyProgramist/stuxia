import { describe, expect, test } from "bun:test";
import { INFORMER_TEXTS } from "./informerTexts.js";
import { OTHER_CITIES_TEXTS } from "./otherCitiesTexts.js";

const LANGS = ["uk", "en", "be", "bg", "pl", "cs", "de", "el", "es", "fr", "it", "pt", "ro", "hu", "lt", "nl", "sv", "fi", "tr", "ar", "fa", "ja", "ko", "zh", "so", "qu"];

// Форма значення: рядок, масив певної довжини або об'єкт з тими самими ключами
const shape = (v) => (Array.isArray(v) ? `array:${v.length}` : v && typeof v === "object" ? `obj:${Object.keys(v).sort().join(",")}` : typeof v);

describe.each([["конструктор інформера", INFORMER_TEXTS], ["інші міста", OTHER_CITIES_TEXTS]])("%s", (_, texts) => {
  test("усі 26 мов сайту", () => {
    expect(Object.keys(texts).sort()).toEqual([...LANGS].sort());
  });
  test.each(LANGS)("%s: ті самі ключі й форма, що в en, без порожніх рядків", (lang) => {
    const en = texts.en;
    const t = texts[lang];
    expect(Object.keys(t).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en)) expect(`${k} ${shape(t[k])}`).toBe(`${k} ${shape(en[k])}`);
    const flat = JSON.stringify(t);
    expect(flat).not.toContain('""');
  });
});

test("бренд латиницею — Stuxia; Stykhiia лише в назвах API", () => {
  const flat = JSON.stringify(INFORMER_TEXTS).replace(/(use)?StykhiiaWeather/g, "");
  expect(flat).not.toContain("Stykhiia");
});
