import { describe, expect, test } from "bun:test";
import {
  FESTIVE_DAYS,
  festiveEventsOn,
  festiveEventsInMonth,
  logoDecorFor,
  nextFestiveEvent,
} from "./festiveCalendar.js";
import { SPRITES, PALETTE } from "../components/PixelFestive/pixelSprites.js";
import uk from "../i18n/locales/uk.json";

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

  test("Курбан-байрам лише у 2027", () => {
    expect(festiveEventsInMonth(2027, 4).some((e) => e.key === "kurbanBairam")).toBe(true);
    expect(festiveEventsInMonth(2028, 4).some((e) => e.key === "kurbanBairam")).toBe(false);
  });

  test("прикраса лого", () => {
    expect(logoDecorFor(new Date(2026, 11, 25)).event.key).toBe("rizdvoKhrystoveNovyiStyl");
    expect(logoDecorFor(new Date(2026, 11, 20)).sprites).toEqual(["sledGifts"]);
    expect(logoDecorFor(new Date(2026, 6, 3)).sprites).toEqual(["sunflower"]);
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
