import { describe as d, expect, test } from "bun:test";
import { fmtTemp, fmtWind, fmtPressure, parseList, describe, smartTips, dayTip, parsePlace, windDirection, MAX_CITIES } from "./core.js";

d("одиниці", () => {
  test("температура", () => {
    expect(fmtTemp(3.6)).toBe("+4°");
    expect(fmtTemp(-0.4)).toBe("0°");
    expect(fmtTemp(0, "f")).toBe("+32°");
    expect(fmtTemp(-10, "f")).toBe("+14°");
  });
  test("вітер", () => {
    expect(fmtWind(5, "ms", "en")).toBe("5 m/s");
    expect(fmtWind(10, "kmh", "uk")).toBe("36 км/год");
    expect(fmtWind(2.1, "mph", "en")).toBe("4.7 mph");
  });
  test("тиск", () => {
    expect(fmtPressure(1013.25, "hpa", "en")).toBe("1013 hPa");
    expect(fmtPressure(1013.25, "mmhg", "uk")).toBe("760 мм рт. ст.");
    expect(fmtPressure(1013.25, "inhg", "en")).toBe("29.92 inHg");
  });
});

d("список міст", () => {
  test("розбір і ліміт", () => {
    expect(parseList("Київ; Львів ;; Одеса")).toEqual(["Київ", "Львів", "Одеса"]);
    expect(parseList(Array.from({ length: 12 }, (_, i) => `М${i}`).join(";")).length).toBe(MAX_CITIES);
  });
});

d("напрям вітру", () => {
  test("звідки дме", () => {
    expect(windDirection(315, "uk")).toEqual({ short: "Пн-Зх", full: "Північно-західний", deg: 315 });
    expect(windDirection(359, "en").short).toBe("N");
    expect(windDirection(-90, "en")).toEqual({ short: "W", full: "West", deg: 270 });
    expect(windDirection(null)).toBe(null);
  });
});

d("місце з карти", () => {
  test("назва й координати", () => {
    expect(parsePlace("Київ")).toEqual({ city: "Київ" });
    expect(parsePlace("Дача @ 50.45, 30.52")).toEqual({ city: "Дача", lat: 50.45, lon: 30.52 });
    expect(parsePlace("-33.87,151.21")).toEqual({ city: "-33.87, 151.21", lat: -33.87, lon: 151.21 });
    expect(parsePlace("Місто @ 99, 10")).toEqual({ city: "Місто @ 99, 10" });
  });
});

d("смарт-поради", () => {
  const base = {
    current: { temp: 8, feels: 6, code: 3, cover: 90, wind: 3, gust: 6 },
    uv: 1,
    rainSoon: 10,
    hours: [],
    days: [{ max: 9, min: 2 }, { max: 10, min: 3 }],
  };
  test("спокійний день", () => {
    expect(smartTips(base, "uk")).toEqual(["Гарного дня!"]);
  });
  test("парасоля з часом і похолодання", () => {
    const w = {
      ...base,
      rainSoon: 70,
      hours: [{ time: "2026-12-20T13:00", rain: 20 }, { time: "2026-12-20T15:00", rain: 70 }],
      days: [{ max: 9, min: 2 }, { max: 1, min: -4 }],
    };
    expect(smartTips(w, "uk", 3)).toEqual([
      "Парасоля знадобиться близько 15:00",
      "Уночі можливі заморозки",
      "Завтра холодніше на 8° — одягніться тепліше",
    ]);
    expect(dayTip(w, "en")).toBe("You'll need an umbrella around 15:00");
  });
});

d("опис неба", () => {
  test("опади важливіші за хмарність", () => {
    expect(describe(63, 10).key).toBe("rain");
    expect(describe(0, 5).key).toBe("clear");
    expect(describe(1, 90).key).toBe("overcast");
  });
});
