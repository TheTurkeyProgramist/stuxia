// Готові дані «Де видно затемнення» (scripts/build-eclipse-map.mjs)
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ECLIPSE_WHERE_TEXTS } from "../components/Weather/eclipseWhereTexts.js";

const dir = join(import.meta.dir, "../../public/astro");
const read = (name) => JSON.parse(readFileSync(join(dir, `${name}.json`), "utf8"));
const { events } = read("eclipses");
const uk = read("regions-uk");
const on = (date) => events.find((e) => e.peak.startsWith(date));

describe("де видно затемнення", () => {
  test("2 серпня 2027: найкраще в Єгипті, смуга зачіпає Іспанію, а Італію — ні", () => {
    const e = on("2027-08-02");
    expect(e.best.iso).toBe("EG");
    expect(Math.abs(e.best.lat - 25.5)).toBeLessThan(1);
    expect(e.best.seconds).toBeGreaterThan(375);
    expect(e.great.ES.regions.map((i) => uk[i])).toContain("Малага");
    // Лампедуза стоїть біля самого краю смуги: 99,8 %, але не повне
    expect(e.moderate.IT[1]).toBe(99);
    expect(e.moderate.DE[1]).toBeLessThan(70);
    expect(e.moderate.UA[1]).toBeLessThan(60);
  });
  test("22 липня 2028: повне в частині Австралії, в Україні не видно", () => {
    const e = on("2028-07-22");
    expect(e.great.AU.regions.map((i) => uk[i])).toContain("Новий Південний Уельс");
    expect(e.ideal.includes("UA") || e.great.UA || e.moderate.UA).toBeFalsy();
  });
  test("Крим — Україна: кільце 1 червня 2030 проходить через нього", () => {
    const names = (iso) => (on("2030-06-01").great[iso]?.regions || []).map((i) => uk[i]).join();
    expect(names("UA")).toMatch(/Крим/);
    expect(names("RU")).not.toMatch(/Крим|Севастополь/);
  });
  test("номери областей є в кожній мові", () => {
    const max = Math.max(...events.flatMap((e) => [e.best.region, ...Object.values(e.great).flatMap((c) => c.regions)]));
    for (const f of readdirSync(dir).filter((n) => n.startsWith("regions-"))) expect(read(f.replace(".json", "")).length).toBe(max + 1);
  });
  test("помірно — ніколи не 100 % Сонця", () => {
    for (const e of events.filter((x) => x.kind === "solar")) for (const [, hi] of Object.values(e.moderate)) expect(hi).toBeLessThan(100);
  });
});

test("підписи є всіма мовами", () => {
  const langs = readdirSync(join(import.meta.dir, "../i18n/locales")).map((f) => f.replace(".json", ""));
  expect(Object.keys(ECLIPSE_WHERE_TEXTS).sort()).toEqual(langs.sort());
  for (const l of langs) expect(readdirSync(dir)).toContain(`regions-${l}.json`);
  // Білоруською й болгарською — без латиниці; решта мов не має зайвих порожніх назв
  for (const l of ["be", "bg"]) expect(read(`regions-${l}`).filter((n) => /[A-Za-z]/.test(n))).toEqual([]);
  expect(read("regions-be").filter((n) => /[иїєщґ]/i.test(n))).toEqual([]);
  const empty = uk.filter((n) => !n).length;
  for (const l of langs) expect(read(`regions-${l}`).filter((n) => !n).length).toBeLessThanOrEqual(empty);
  for (const tx of Object.values(ECLIPSE_WHERE_TEXTS)) {
    expect(Object.values(tx).filter(Boolean).length).toBe(20);
    expect([tx.ocean.includes("{c}"), tx.phase.includes("{d}"), tx.more.includes("{n}")]).toEqual([true, true, true]);
  }
});
