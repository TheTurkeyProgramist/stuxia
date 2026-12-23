import { buildAstroCalendar, buildAstroSchedule, nextOfEachKind } from "./astroCalendar.js";
import { ASTRO_CALENDAR_TEXTS } from "../components/Weather/astroCalendarTexts.js";
import { readdirSync } from "node:fs";
import { join } from "node:path";

const from = new Date("2026-01-01T00:00:00Z");
const kyiv = buildAstroCalendar({ lat: 50.45, lon: 30.52, timeZone: "Europe/Kyiv", from });
const madrid = buildAstroCalendar({ lat: 40.4, lon: -3.7, timeZone: "Europe/Madrid", from });
const sydney = buildAstroCalendar({ lat: -33.9, lon: 151.2, timeZone: "Australia/Sydney", from });
const day = (e) => e.date.toISOString().slice(0, 10);
const on = (list, kind, date) => list.find((e) => e.kind === kind && day(e) === date);

describe("астрокалендар 2026", () => {
  test("Холодний Місяць 24 грудня — супермісяць, а повня 29 липня — ні", () => {
    expect(on(kyiv, "full", "2026-12-24")).toMatchObject({ name: "cold", isSuper: true });
    expect(on(kyiv, "full", "2026-07-29").isSuper).toBe(false);
  });
  test("блакитний Місяць і Місяць урожаю", () => {
    expect(on(kyiv, "full", "2026-05-31").name).toBe("blue");
    expect(on(kyiv, "full", "2026-09-26").name).toBe("harvest");
  });
  test("у Південній півкулі назви зсунуті на пів року", () => {
    expect(on(sydney, "full", "2026-12-24").name).toBe("strawberry");
    expect(on(sydney, "full", "2026-04-02").name).toBe("harvest");
  });
  test("видимість затемнень залежить від місця", () => {
    expect(on(madrid, "solar", "2026-08-12")).toMatchObject({ type: "total", visible: true });
    expect(on(sydney, "solar", "2026-08-12").visible).toBe(false);
    expect(on(sydney, "lunar", "2026-03-03")).toMatchObject({ type: "total", visible: true });
    expect(on(kyiv, "lunar", "2026-03-03").visible).toBe(false);
  });
  test("затемнення на заході обрізане заходом Сонця", () => {
    const e = on(kyiv, "solar", "2026-08-12");
    expect(e.localType).toBe("partial");
    expect(e.end - e.start).toBeLessThan(30 * 60000);
    expect(e.date <= e.end && e.date >= e.start).toBe(true);
  });
  test("місячне затемнення обрізане заходом Місяця", () => {
    // Київ, 28.08.2026: Місяць заходить близько 06:00 за Києвом, до максимуму затемнення
    const e = on(kyiv, "lunar", "2026-08-28");
    expect(e.visible).toBe(true);
    expect(e.end.toISOString().slice(0, 13)).toBe("2026-08-28T03");
  });
  test("три періоди ретроградного Меркурія", () => {
    expect(kyiv.filter((e) => e.kind === "mercury").map((e) => [day(e), e.end.toISOString().slice(0, 10)])).toEqual([
      ["2026-02-26", "2026-03-20"],
      ["2026-06-29", "2026-07-23"],
      ["2026-10-24", "2026-11-13"],
    ]);
  });
  test("стислий вигляд — по одній події кожного виду", () => {
    expect(nextOfEachKind(kyiv).map((e) => e.kind).sort()).toEqual(["full", "lunar", "mercury", "new", "solar"]);
  });
});

describe("розклад станом на 23.12.2026", async () => {
  const list = await buildAstroSchedule({ lat: 50.45, lon: 30.52, timeZone: "Europe/Kyiv", from: new Date("2026-12-23T12:00:00Z") });
  const of = (key) => list.find((k) => k.key === key);
  const days = (events) => events.map(day);

  test("по три минулі й три майбутні для кожного виду", () => {
    for (const k of list) expect([k.key, k.past.length, k.next.length]).toEqual([k.key, 3, 3]);
  });
  test("затемнення: коли були, коли будуть і скільки за рік", () => {
    expect(days(of("solar").past)).toEqual(["2025-09-21", "2026-02-17", "2026-08-12"]);
    expect(days(of("solar").next)).toEqual(["2027-02-06", "2027-08-02", "2028-01-26"]);
    expect(of("solar").yearCount).toBe(2);
    expect(days(of("lunar").past)).toEqual(["2025-09-07", "2026-03-03", "2026-08-28"]);
  });
  test("2026 року 13 повень, 3 супермісяці й 3 ретроградні Меркурії", () => {
    expect([of("full").yearCount, of("super").yearCount, of("mercury").yearCount]).toEqual([13, 3, 3]);
  });
  test("Меркурій, що триває, ще не минув", async () => {
    const now = await buildAstroSchedule({ lat: 50.45, lon: 30.52, timeZone: "Europe/Kyiv", from: new Date("2026-11-01T12:00:00Z") });
    expect(day(now.find((k) => k.key === "mercury").next[0])).toBe("2026-10-24");
  });
});

test("підписи є всіма мовами й без пропусків", () => {
  const langs = readdirSync(join(import.meta.dir, "../i18n/locales")).map((f) => f.replace(".json", ""));
  expect(Object.keys(ASTRO_CALENDAR_TEXTS).sort()).toEqual(langs.sort());
  for (const tx of Object.values(ASTRO_CALENDAR_TEXTS)) {
    expect(Object.values(tx).every(Boolean)).toBe(true);
    expect(tx.yellow).toContain("{t}");
    expect(tx.covered).toContain("{p}");
  }
});
