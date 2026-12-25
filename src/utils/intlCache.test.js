import { describe, expect, test } from "bun:test";
import { dateFormat, formatDate } from "./intlCache.js";

describe("intlCache", () => {
  const date = new Date(2026, 11, 24, 12);
  test("збігається з toLocaleDateString", () => {
    for (const locale of ["uk", "en", "de", "ja", "ar", "fa"]) {
      for (const options of [
        { weekday: "short" },
        { month: "short" },
        { day: "numeric", month: "2-digit" },
        { day: "2-digit", month: "2-digit" },
        { day: "numeric", month: "short" },
      ]) {
        expect(formatDate(date, locale, options)).toBe(date.toLocaleDateString(locale, options));
      }
    }
  });
  test("однакові налаштування — той самий форматувальник, різні — різні", () => {
    expect(dateFormat("uk", { month: "short" })).toBe(dateFormat("uk", { month: "short" }));
    expect(dateFormat("uk", { month: "short" })).not.toBe(dateFormat("en", { month: "short" }));
    expect(dateFormat("en", { timeZone: "Asia/Tokyo", month: "short" })).not.toBe(
      dateFormat("en", { timeZone: "Europe/Kyiv", month: "short" }),
    );
  });
  test("зіпсована дата не кидає помилку", () => {
    expect(formatDate(new Date(NaN), "uk", { weekday: "short" })).toBe("Invalid Date");
  });
});
