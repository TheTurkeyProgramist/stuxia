import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import { buildAstroCalendar } from "./astroCalendar.js";
import { isSouthern, logoLook, moonEventOn } from "./logoLook.js";
import { MOON_DATA } from "./logoMoonData.js";
import { moonEvents, packMoonEvents, unpackMoonEvents } from "./logoMoonPack.js";
import { SPRITES } from "../components/PixelFestive/pixelSprites.js";

const day = (time) => new Date(new Date(time).setHours(12, 0, 0, 0));

describe("logoLook", () => {
  test("таблиця збігається з астропрогнозом", () => {
    const saved = unpackMoonEvents(MOON_DATA);
    for (const from of ["2026-12-05", "2033-03-01", "2039-06-01"].map((d) => new Date(`${d}T00:00:00Z`))) {
      const fresh = moonEvents(buildAstroCalendar({ lat: 50.45, lon: 30.52, timeZone: "Europe/Kyiv", from, days: 180 }));
      const [a, b] = [fresh[0].time, fresh.at(-1).time];
      expect(saved.filter((e) => e.time >= a && e.time <= b)).toEqual(fresh);
    }
    expect(packMoonEvents(saved)).toBe(MOON_DATA);
  });

  test("кожен вид події доходить до лого, затемнення важливіше за повню", () => {
    const kinds = new Set(unpackMoonEvents(MOON_DATA).map((e) => moonEventOn(day(e.time))));
    expect([...kinds].sort()).toEqual(["full", "lunar", "lunarPale", "lunarPart", "new", "solar", "super"]);
    expect(moonEventOn(day("2027-08-02T10:00:00Z"))).toBe("solar");
    expect(moonEventOn(new Date(2026, 11, 28, 12))).toBe(null);
  });

  test("пора року, гірлянда, свято", () => {
    const winter = logoLook(new Date(2026, 11, 28, 12));
    expect(winter).toMatchObject({ season: "winter", garland: true, moon: null });
    const july = new Date(2027, 6, 10, 12);
    expect(logoLook(july)).toMatchObject({ season: "summer", garland: false, event: null });
    expect(logoLook(july, { southern: true }).season).toBe("winter");
    expect(logoLook(new Date(2027, 1, 14, 12)).event.key).toBe("zDnemSviatohoValentyna");
    expect(logoLook(new Date(2027, 1, 14, 12), { isShown: () => false }).event).toBe(null);
    expect([isSouthern("Australia/Sydney"), isSouthern("Europe/Kyiv"), isSouthern("")]).toEqual([true, false, false]);
    for (const name of ["pButterfly", "leaf", "pSnow", "pPetal", "pLeaf"]) expect(SPRITES[name]).toBeTruthy();
  });

  test("пояснення є всіма мовами й відсилає до вкладки астропрогнозу", () => {
    const dir = new URL("../i18n/locales/", import.meta.url);
    for (const file of fs.readdirSync(dir)) {
      const { ui, astro } = JSON.parse(fs.readFileSync(new URL(file, dir), "utf8"));
      expect(Object.keys(ui.logoLook).sort()).toEqual(["autumn", "full", "garland", "lunar", "new", "solar", "spring", "summer", "super", "winter"]);
      expect(astro.calendarTab).toBeTruthy();
      expect(ui.logoLook.lunar).toContain("{{tab}}");
      expect(ui.logoLook.solar).toContain("{{tab}}");
    }
  });
});
