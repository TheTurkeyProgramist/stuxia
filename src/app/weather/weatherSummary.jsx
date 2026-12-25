import { getPref, setPref } from "../../utils/prefsStore.js";
import { GiSnowing } from "react-icons/gi";
import { IoThunderstorm, IoRainy } from "react-icons/io5";
import { FaSmog } from "react-icons/fa6";
import { FaSun, FaCloudMoonRain, FaCloudMoon } from "react-icons/fa";
import { BsMoonStarsFill } from "react-icons/bs";
import { LiaCloudSunRainSolid, LiaCloudMoonRainSolid, LiaCloudSunSolid } from "react-icons/lia";
import i18n from "../../i18n/i18n.js";
import { getWeatherSummaryText } from "../../utils/weatherText.js";

// Системне сповіщення «Погода: Конотоп — температура, вітер…» — не частіше разу на годину
export const notifyWeatherSummary = (displayName, current) => {
  if (!current || !("Notification" in window) || Notification.permission !== "granted") return;
  const now = Date.now();
  const lastNotificationMs = Number(getPref("weatherNotificationLastSentAt") || 0);
  if (now - lastNotificationMs < 60 * 60 * 1000) return;
  const temp = Math.round(current.temperature_2m);
  const feelsLike = Math.round(current.apparent_temperature);
  const wind = current.wind_speed_10m ?? 0;
  const humidity = current.relative_humidity_2m ?? 0;
  const weatherText = getWeatherSummaryText(current.weather_code, current.is_day);
  const body = i18n.t("weatherText.notifyBody", {
    temp,
    feels: feelsLike !== temp ? i18n.t("weatherText.notifyFeels", { feels: feelsLike }) : "",
    weather: weatherText,
    wind,
    humidity,
  });
  new Notification(i18n.t("weatherText.notifyTitle", { city: displayName }), { body, icon: "/favicon.ico" });
  setPref("weatherNotificationLastSentAt", String(now));
};

export const getWeatherIconSymbol = (code, isDay = 1) => {
  if (code === 0) return isDay ? <FaSun /> : <BsMoonStarsFill />;
  if (code >= 1 && code <= 3) return isDay ? <LiaCloudSunSolid /> : <FaCloudMoon />;
  if (code >= 45 && code <= 48) return <FaSmog/>;
  if (code >= 51 && code <= 55) return <IoRainy />;
  if (code >= 56 && code <= 57) return <IoRainy />;
  if (code >= 61 && code <= 65) return isDay ? <LiaCloudSunRainSolid /> : <FaCloudMoonRain />;
  if (code >= 66 && code <= 67) return isDay ? <LiaCloudSunRainSolid /> : <FaCloudMoonRain />;
  if (code >= 71 && code <= 75) return <GiSnowing />;
  if (code === 77) return <GiSnowing />;
  if (code >= 80 && code <= 82) return isDay ? <LiaCloudSunRainSolid /> : <LiaCloudMoonRainSolid />;
  if (code >= 85 && code <= 86) return <GiSnowing />;
  if (code >= 95 && code <= 99) return <IoThunderstorm />;
  return <FaSmog/>;
};
