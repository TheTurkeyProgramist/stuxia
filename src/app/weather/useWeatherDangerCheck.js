import { useCallback } from "react";
import axios from "axios";

export const useWeatherDangerCheck = () => {
  // Мітки небезпеки для підказок пошуку: один запит на всі точки, вітер у м/с.
  // Повертає масив тієї ж довжини: { level: "now" | "soon", dayIndex, reasons } або null.
  const checkWeatherDanger = useCallback(async (points) => {
    if (!Array.isArray(points) || points.length === 0) return [];
    try {
      const lats = points.map((p) => Number(p.lat).toFixed(4)).join(",");
      const lons = points.map((p) => Number(p.lon).toFixed(4)).join(",");
      const res = await axios.get(
        `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,uv_index_max,wind_speed_10m_max&wind_speed_unit=ms&timezone=auto&forecast_days=3`,
        { timeout: 8000 },
      );
      // Для однієї точки Open-Meteo віддає об'єкт, для кількох — масив
      const list = Array.isArray(res.data) ? res.data : [res.data];

      const getReasons = (tMax, tMin, wind, uv) => {
        const reasons = [];
        if (tMax > 30) reasons.push({ type: "heat", value: Math.round(tMax) });
        if (tMin < -30) reasons.push({ type: "frost", value: Math.round(tMin) });
        if (wind > 10) reasons.push({ type: "wind", value: Math.round(wind) });
        if (uv > 7) reasons.push({ type: "uv", value: Math.round(uv) });
        return reasons;
      };

      return points.map((_, idx) => {
        const { current, daily } = list[idx] || {};
        if (!current || !daily) return null;

        // Сьогодні: денні макс./мін. температури, вітер зараз, макс. УФ за день
        const todayReasons = getReasons(
          daily.temperature_2m_max?.[0] ?? current.temperature_2m ?? 0,
          daily.temperature_2m_min?.[0] ?? current.temperature_2m ?? 0,
          current.wind_speed_10m ?? 0,
          daily.uv_index_max?.[0] ?? 0,
        );
        if (todayReasons.length > 0) {
          return { level: "now", dayIndex: 0, reasons: todayReasons };
        }

        // Найближчі 2 дні після сьогодні
        for (let i = 1; i < (daily.time?.length ?? 0); i++) {
          const reasons = getReasons(
            daily.temperature_2m_max?.[i] ?? 0,
            daily.temperature_2m_min?.[i] ?? 0,
            daily.wind_speed_10m_max?.[i] ?? 0,
            daily.uv_index_max?.[i] ?? 0,
          );
          if (reasons.length > 0) return { level: "soon", dayIndex: i, reasons };
        }
        return null;
      });
    } catch (error) {
      console.error("Weather danger check error:", error);
      return points.map(() => null);
    }
  }, []);

  return { checkWeatherDanger };
};
