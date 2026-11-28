// Дані архіву погоди — окремо від його вигляду: картці вони потрібні одразу (графік малює Weather.jsx),
// а таблиці, рядки й свята (WeatherArchive.jsx) довантажуються, коли відкривають вкладку
import { useEffect, useState } from "react";
import i18n from "../../i18n/i18n.js";
import { fetchArchiveMonths } from "../../utils/weatherArchive.js";

// Завантаження помісячних підсумків; enabled — лише коли вкладка відкрита
export const useArchiveMonths = (lat, lon, enabled) => {
  const [months, setMonths] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled || lat == null || lon == null) return undefined;
    const controller = new AbortController();
    setError(false);
    setMonths(null);
    fetchArchiveMonths(lat, lon, { signal: controller.signal })
      .then(setMonths)
      .catch((e) => {
        if (e?.name !== "AbortError") setError(true);
      });
    return () => controller.abort();
  }, [lat, lon, enabled, attempt]);

  return { months, error, retry: () => setAttempt((n) => n + 1) };
};

export const archiveMonthName = (m) =>
  new Intl.DateTimeFormat(i18n.language || "uk", { month: "short" }).format(new Date(m.year, m.month - 1, 1));
