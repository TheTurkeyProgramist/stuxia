import { fallbackFormats } from "./astroFormats.js";

// bun має білоруську, тож звіряємо запасні формати зі справжнім Intl
describe("запасні формати білоруською", () => {
  const f = fallbackFormats("be", "Europe/Minsk", false);
  const plain = (s) => s.replace(/\s/g, " ");
  test("дати всіх місяців", () => {
    const real = new Intl.DateTimeFormat("be", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Minsk" });
    for (let m = 0; m < 12; m++) {
      const d = new Date(Date.UTC(2027, m, 9, 12));
      expect(plain(f.dateFmt.format(d))).toBe(plain(real.format(d)));
    }
  });
  test("«праз N дзён»", () => {
    const real = new Intl.RelativeTimeFormat("be", { numeric: "auto" });
    for (const n of [-1, 0, 1, 3, 5, 11, 12, 21, 22, 25, 111, 121, 355]) expect(plain(f.inDays(n))).toBe(plain(real.format(n, "day")));
  });
  test("проміжок і час", () => {
    expect(f.dateFmt.formatRange(new Date("2027-02-09T12:00Z"), new Date("2027-03-03T12:00Z"))).toBe("9 лютага – 3 сакавіка 2027 г.");
    expect(f.timeFmt.format(new Date("2026-12-24T01:28Z"))).toBe("04:28");
  });
});
