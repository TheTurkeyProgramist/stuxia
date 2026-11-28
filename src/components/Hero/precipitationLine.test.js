import i18n from "../../i18n/i18n.js";
import { getPrecipitationLine } from "./QuickWeather.jsx";

// 12 годин від поточної (utcOffsetSeconds = 0 — місто за UTC)
const card = (currentCode, wetHours = []) => ({
  utcOffsetSeconds: 0,
  current: { weather_code: currentCode, tempNum: 8 },
  hourly: Array.from({ length: 12 }, (_, i) => {
    const fullTime = new Date(Date.now() + i * 3600000).toISOString().slice(0, 16);
    const wet = wetHours.includes(i);
    return { fullTime, time: fullTime.slice(11, 16), weather_code: wet ? 61 : 3, precipitation_probability: wet ? 80 : 0, tempNum: 8 };
  }),
});

describe("рядок про опади", () => {
  test("дощ іде зараз, а далі сухо — «скоро закінчиться»", () => {
    for (const wetHours of [[], [0]]) {
      const line = getPrecipitationLine(card(61, wetHours));
      expect(line.text).toBe(i18n.t("newsWeather.QuickWeather.doshchZakinchytsia"));
      expect(line.wet).toBe(true);
    }
  });

  test("дощ триває далі або зараз сухо — як раніше", () => {
    expect(getPrecipitationLine(card(61, [0, 3])).text).toBe(i18n.t("newsWeather.QuickWeather.zarazDoshch"));
    expect(getPrecipitationLine(card(3)).wet).toBe(false);
  });
});
