import { describe, expect, test } from "bun:test";
import { describeKey, formatTemp, iconKey, parseForecast, upcomingHours, widgetTexts } from "./miniWeather.js";
import { DESKTOP_WIDGET_TEXTS } from "./desktopWidgetTexts.js";
import { OTHER_CITIES_TEXTS } from "../Weather/otherCitiesTexts.js";

describe("підписи віджетів", () => {
  test("усі мови сайту мають усі поля, без порожніх", () => {
    expect(Object.keys(DESKTOP_WIDGET_TEXTS).sort()).toEqual(Object.keys(OTHER_CITIES_TEXTS).sort());
    for (const [lang, tx] of Object.entries(DESKTOP_WIDGET_TEXTS)) {
      for (const [key, value] of Object.entries(tx)) {
        expect({ lang, key, ok: typeof value === "string" && value.trim().length > 0 }).toEqual({ lang, key, ok: true });
      }
    }
  });

  test("невідома мова → англійська, регіон відкидається", () => {
    expect(widgetTexts("xx").lang).toBe("en");
    expect(widgetTexts("pt-BR").lang).toBe("pt");
    expect(widgetTexts("uk").sky.rain).toBe("Дощ");
  });
});

describe("опис та іконка", () => {
  test("опади — за кодом, небо — за хмарністю", () => {
    expect(describeKey(95, 10)).toBe("thunder");
    expect(describeKey(66, 100)).toBe("sleet");
    expect(describeKey(81, 100)).toBe("showers");
    expect(describeKey(3, 10)).toBe("clear");
    expect(describeKey(0, 70)).toBe("partly");
    expect(describeKey(3)).toBe("overcast");
  });

  test("день і ніч мають різні іконки", () => {
    expect(iconKey(0, 1)).toBe("sun");
    expect(iconKey(0, 0)).toBe("moon");
    expect(iconKey(63, 0)).toBe("rain_night");
    expect(iconKey(81, 0)).toBe("showers_night");
    expect(iconKey(75, 1)).toBe("snow");
  });
});

test("одиниці температури", () => {
  expect(formatTemp(-0.4)).toBe("0°C");
  expect(formatTemp(21.6)).toBe("22°C");
  expect(formatTemp(0, "F")).toBe("32°F");
  expect(formatTemp(0, "K")).toBe("273 K");
  expect(formatTemp(undefined)).toBe("—");
});

test("години рахуються за часом міста, а не комп'ютера", () => {
  // Київ, UTC+2: 15:00 за Києвом = 13:00 UTC
  const json = {
    utc_offset_seconds: 7200,
    current: { temperature_2m: 3, apparent_temperature: 0, weather_code: 2, is_day: 1, cloud_cover: 40, wind_speed_10m: 4.2 },
    daily: { temperature_2m_max: [5], temperature_2m_min: [-1] },
    hourly: {
      time: ["2026-12-22T14:00", "2026-12-22T15:00", "2026-12-22T16:00"],
      temperature_2m: [3, 4, null],
      weather_code: [2, 61, 3],
      is_day: [1, 1, 0],
    },
  };
  const model = parseForecast(json, 0);
  expect(model.hours.map((h) => h.t)).toEqual(["14:00", "15:00"]); // година без температури відкинута
  expect(model.hours[1].e).toBe(Date.UTC(2026, 11, 22, 13, 0));
  // Зараз 12:10 UTC (14:10 за Києвом): поточна година вже минула, лишається 15:00
  expect(upcomingHours(model.hours, Date.UTC(2026, 11, 22, 12, 10)).map((h) => h.t)).toEqual(["15:00"]);
  expect(parseForecast({})).toBeNull();
});

test("дні тижня й денний прогноз", async () => {
  const { weekdayShort, buildForecastUrl } = await import("./miniWeather.js");
  expect(weekdayShort("2026-12-22", "en")).toBe("Tue");
  expect(weekdayShort("bad")).toBe("");
  expect(buildForecastUrl(50.45, 30.52, 6)).toContain("forecast_days=6");
  expect(buildForecastUrl(50.45, 30.52)).toContain("forecast_days=1");
  const model = parseForecast({
    current: { temperature_2m: 1, weather_code: 3 },
    daily: { time: ["2026-12-22", "2026-12-23"], weather_code: [3, 71], temperature_2m_max: [2, null], temperature_2m_min: [-1, -3] },
  });
  expect(model.days).toEqual([{ date: "2026-12-22", code: 3, max: 2, min: -1 }]);
});
