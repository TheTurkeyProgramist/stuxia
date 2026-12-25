// Дані архіву погоди — окремо від його вигляду: картці вони потрібні одразу (графік малює Weather.jsx),
// а таблиці, рядки й свята (WeatherArchive.jsx) довантажуються, коли відкривають вкладку
import { useEffect, useRef, useState } from "react";
import i18n from "../../i18n/i18n.js";
import { fetchArchiveMonths } from "../../utils/weatherArchive.js";
import { formatDate } from "../../utils/intlCache.js";

// Завантаження помісячних підсумків; enabled — лише коли вкладка відкрита
export const useArchiveMonths = (lat, lon, enabled) => {
  const [months, setMonths] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const loadedFor = useRef(""); // місто й день, для яких місяці вже є

  useEffect(() => {
    if (!enabled || lat == null || lon == null) return undefined;
    // Повернулися на вкладку — архів той самий, графік показуємо одразу
    const key = `${lat},${lon},${new Date().toDateString()}`;
    if (loadedFor.current === key) return undefined;
    const controller = new AbortController();
    setError(false);
    setMonths(null);
    fetchArchiveMonths(lat, lon, { signal: controller.signal })
      .then((list) => {
        loadedFor.current = key;
        setMonths(list);
      })
      .catch((e) => {
        if (e?.name !== "AbortError") setError(true);
      });
    return () => controller.abort();
  }, [lat, lon, enabled, attempt]);

  return { months, error, retry: () => setAttempt((n) => n + 1) };
};

export const archiveMonthName = (m) =>
  formatDate(new Date(m.year, m.month - 1, 1), i18n.language || "uk", { month: "short" });
