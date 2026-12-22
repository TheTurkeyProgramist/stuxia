import { describe, expect, test } from "bun:test";
import { NOMINATIONS, rankNomination, recentPeriods, recordCities, recordsYear, summarizeDays } from "./cityRecords.js";

const daily = (n, fill = {}) => ({
  time: Array.from({ length: n }, (_, i) => `2026-12-${String(i + 1).padStart(2, "0")}`),
  temperature_2m_max: fill.tMax || Array(n).fill(5),
  temperature_2m_min: fill.tMin || Array(n).fill(-1),
  precipitation_sum: fill.precip || Array(n).fill(1),
  snowfall_sum: fill.snow || Array(n).fill(0),
  cloud_cover_mean: fill.cloud || Array(n).fill(80),
  wind_gusts_10m_max: fill.gust || Array(n).fill(10),
});

const nom = (key) => NOMINATIONS.find((n) => n.key === key);

describe("recordsYear", () => {
  test("рік, що триває, — лише з квітня", () => {
    expect(recordsYear(new Date(2026, 11, 21))).toBe(2026);
    expect(recordsYear(new Date(2027, 0, 5))).toBe(2026);
    expect(recordsYear(new Date(2027, 2, 31))).toBe(2026);
    expect(recordsYear(new Date(2027, 3, 1))).toBe(2027);
  });
});

describe("summarizeDays", () => {
  test("екстремуми з датами, суми й ясні дні", () => {
    const d = daily(4, { tMax: [3, 9.04, 2, 1], tMin: [0, -2, -7.26, 1], cloud: [10, 50, 20, 90], precip: [0.5, 2, 3, 0] });
    const s = summarizeDays(d);
    expect(s.hot).toEqual([9, "2026-12-02"]);
    expect(s.cold).toEqual([-7.3, "2026-12-03"]);
    expect(s.wet).toBe(5.5);
    expect(s.clear).toBe(2);
    expect(s.days).toBe(4);
  });

  test("дні без даних пропускаються", () => {
    const d = daily(3, { tMax: [1, null, null], tMin: [0, null, null] });
    expect(summarizeDays(d).days).toBe(1);
    expect(summarizeDays(daily(3, { tMax: [null, null, null], tMin: [null, null, null] }))).toBeNull();
  });
});

describe("recentPeriods", () => {
  test("сьогоднішній день не входить, тиждень — останні 7 повних", () => {
    const tMax = Array(31).fill(0);
    tMax[30] = 99; // сьогодні
    tMax[22] = 7; // поза тижнем
    tMax[23] = 6; // перший день тижня
    const p = recentPeriods(daily(31, { tMax }));
    expect(p.week.days).toBe(7);
    expect(p.week.hot[0]).toBe(6);
    expect(p.month.days).toBe(30);
    expect(p.month.hot[0]).toBe(7);
  });
});

describe("rankNomination", () => {
  test("сортування в правильний бік і нічия за хмарністю", () => {
    const s = {
      a: { hot: [5, "d"], cold: [-1, "d"], clear: 3, cloud: 40 },
      b: { hot: [9, "d"], cold: [-8, "d"], clear: 3, cloud: 20 },
      c: { hot: [1, "d"], cold: [2, "d"], clear: 1, cloud: 10 },
    };
    expect(rankNomination(s, nom("hottest"), ["a", "b", "c"]).map((r) => r.key)).toEqual(["b", "a", "c"]);
    expect(rankNomination(s, nom("coldest"), ["a", "b", "c"]).map((r) => r.key)).toEqual(["b", "a", "c"]);
    expect(rankNomination(s, nom("sunniest"), ["a", "b", "c"]).map((r) => r.key)).toEqual(["b", "a", "c"]);
  });

  test("номінація зникає, якщо навіть у лідера нуль", () => {
    expect(rankNomination({ a: { snow: 0 }, b: { snow: 0 } }, nom("snowiest"), ["a", "b"])).toEqual([]);
  });
});

test("усі міста зі списку знаходяться", () => {
  const cities = recordCities();
  expect(cities.length).toBe(96);
  expect(new Set(cities.map((c) => c.key)).size).toBe(96);
});
