// Тривога для міста картки. Запит і межі спільні для всіх, хто викликає хук; оновлення — раз на хвилину.
// Лише для української мови (як і тривоги на карті).
import { useEffect, useState } from "react";
import i18n from "../i18n/i18n.js";
import { fetchData } from "../components/ClimateMap/styxiaRender.js";
import { RAIONS_URL, fetchAirAlerts, sinceLabel } from "../components/ClimateMap/styxiaAlerts.js";
import { alertAt, placeAt } from "./cityAlert.js";

const REFRESH_MS = 60 * 1000;

let geo = null;
const loadGeo = () => {
  geo ||= Promise.all([
    fetchData("regions.txt").then((res) => res.json()),
    // Без районів тривога визначається по області
    fetch(RAIONS_URL)
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null),
  ]).catch((error) => {
    geo = null;
    throw error;
  });
  return geo;
};

let shared = { time: 0, promise: null };
const loadAlerts = () => {
  if (!shared.promise || Date.now() - shared.time > REFRESH_MS / 2) {
    shared = { time: Date.now(), promise: fetchAirAlerts() };
  }
  return shared.promise;
};

/** Назви загроз перекладені: «Дрони, Балістичні ракети». */
export const threatList = (threats = []) =>
  threats.map((type) => i18n.t(`climateMap.styxia.threat_${type}`, { defaultValue: i18n.t("climateMap.styxia.threat_unknown") })).join(", ");

/** null — тривоги немає (або дані недоступні); інакше { level, label, details }. */
export const useCityAlert = (lat, lon) => {
  const [alert, setAlert] = useState(null);
  const enabled = (i18n.resolvedLanguage || i18n.language) === "uk";

  useEffect(() => {
    setAlert(null);
    const y = Number.parseFloat(lat);
    const x = Number.parseFloat(lon);
    if (!enabled || !Number.isFinite(y) || !Number.isFinite(x)) return undefined;
    let cancelled = false;
    let timer = null;
    const load = async () => {
      try {
        const [regions, raions] = await loadGeo();
        const place = placeAt(y, x, regions, raions);
        // Поза Україною тривоги не питаємо взагалі
        if (!place) return;
        const data = await loadAlerts();
        const found = alertAt(place, data);
        if (!cancelled) setAlert(found && { ...found, time: sinceLabel(found.since, data.cachedAt) });
      } catch {
        // Краще нічого, ніж застаріла тривога
        if (!cancelled) setAlert(null);
      }
      if (!cancelled) timer = setTimeout(load, REFRESH_MS);
    };
    load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [lat, lon, enabled]);

  if (!alert || !enabled) return null;
  const title = i18n.t(alert.level === "red" ? "climateMap.styxia.cityAlertRed" : "climateMap.styxia.cityAlertYellow");
  const details = [
    alert.part ? i18n.t("climateMap.styxia.cityAlertPart") : null,
    threatList(alert.threats) || null,
    alert.time ? i18n.t("climateMap.styxia.alertLabelSince", { time: alert.time }) : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return { level: alert.level, title, details };
};
