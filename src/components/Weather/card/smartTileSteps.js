import { BiLineChart, BiWind } from "react-icons/bi";
import { FaDroplet, FaCloudRain, FaLightbulb } from "react-icons/fa6";
import { BsMoonStarsFill } from "react-icons/bs";
import { GiWheat } from "react-icons/gi";
import i18n from "../../../i18n/i18n.js";

export const buildSmartTileSteps = ({ card, todayIso, fmt }) => {
  // Плитка «Смарт-прогноз» по черзі показує розділи прогнозу з короткими фактами
  const smartTileSteps = (() => {
    const t = (k, o) => i18n.t(`newsWeather.Weather.${k}`, o);
    const num = (v) => {
      const n = parseFloat(v);
      return Number.isFinite(n) ? n : null;
    };
    const days = (card.daily16 || card.daily || []).filter((d) => !(d?.fullDate && d.fullDate < todayIso));
    const today = days[0];
    const steps = [];
    const dayT = num(today?.temp_day);
    const nightT = num(today?.temp_night);
    if (dayT !== null && nightT !== null) {
      steps.push({ Icon: BsMoonStarsFill, color: "#facc15", text: t("smartDenNich", { v0: fmt.temp(dayT), v1: fmt.temp(nightT) }) });
    }
    const prob = num(today?.precipitation_probability_max);
    if (prob !== null) {
      steps.push({ Icon: FaCloudRain, color: "#38bdf8", text: t("smartOpady", { v0: Math.round(prob) }) });
    }
    const gust = num(today?.wind_gusts_max) ?? num(card.current?.wind_gusts_10m);
    if (gust !== null) {
      steps.push({ Icon: BiWind, color: "#00eeff", text: t("smartPoryvy", { v0: fmt.wind(gust) }) });
    }
    const hum = num(card.current?.humidity);
    if (hum !== null) {
      steps.push({ Icon: FaDroplet, color: "#ec4899", text: t("smartVolohist", { v0: Math.round(hum) }) });
    }
    steps.push({ Icon: GiWheat, color: "#d97706", text: t("smartPrykmety") });
    const week = days.slice(0, 7).flatMap((d) => [num(d?.temp_day), num(d?.temp_night)]).filter((v) => v !== null);
    if (week.length) {
      steps.push({ Icon: BiLineChart, color: "#a855f7", text: t("smartTyzhden", { v0: fmt.temp(Math.min(...week)), v1: fmt.temp(Math.max(...week)) }) });
    }
    steps.push({ Icon: FaLightbulb, color: "#10b981", text: t("smartPorady") });
    return steps;
  })();

  return { smartTileSteps };
};
