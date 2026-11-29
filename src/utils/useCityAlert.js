// Тривога для міста картки. Запит і межі спільні для всіх, хто викликає хук; оновлення — раз на хвилину.
// Лише для української мови (як і тривоги на карті).
import { useEffect, useState } from "react";
import i18n from "../i18n/i18n.js";
import { fetchData } from "../components/ClimateMap/styxiaRender.js";
import { RAIONS_URL, sharedAirAlerts, sinceLabel } from "../components/ClimateMap/styxiaAlerts.js";
import { alertAt, placeAt } from "./cityAlert.js";
import { useIdle } from "./useIdle.js";

// Рідше, ніж на карті: кожен запит — це виклик функції Cloudflare (безкоштовно — 100 000 на добу)
const REFRESH_MS = 2 * 60 * 1000;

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

/** Назви загроз перекладені: «Дрони, Балістичні ракети». */
export const threatList = (threats = []) =>
  threats.map((type) => i18n.t(`climateMap.styxia.threat_${type}`, { defaultValue: i18n.t("climateMap.styxia.threat_unknown") })).join(", ");

/**
 * null — тривоги немає (або дані недоступні); інакше { level, title, details }.
 * level "paused" — людина відійшла: не оновлюємо й чесно пишемо, що тривоги не показуються.
 */
export const useCityAlert = (lat, lon) => {
  const [alert, setAlert] = useState(null);
  const enabled = (i18n.resolvedLanguage || i18n.language) === "uk";
  const idle = useIdle();
  // Фраза про паузу — лише для міст в Україні
  const [inUkraine, setInUkraine] = useState(false);

  useEffect(() => setInUkraine(false), [lat, lon]);

  useEffect(() => {
    setAlert(null);
    const y = Number.parseFloat(lat);
    const x = Number.parseFloat(lon);
    if (idle || !enabled || !Number.isFinite(y) || !Number.isFinite(x)) return undefined;
    let cancelled = false;
    let timer = null;
    const load = async () => {
      if (document.hidden) {
        timer = setTimeout(load, REFRESH_MS);
        return;
      }
      try {
        const [regions, raions] = await loadGeo();
        const place = placeAt(y, x, regions, raions);
        // Поза Україною тривоги не питаємо взагалі
        if (!place) return;
        if (!cancelled) setInUkraine(true);
        const data = await sharedAirAlerts();
        const found = alertAt(place, data);
        if (!cancelled) setAlert(found && { ...found, time: sinceLabel(found.since, data.cachedAt) });
      } catch {
        // Краще нічого, ніж застаріла тривога
        if (!cancelled) setAlert(null);
      }
      if (!cancelled) timer = setTimeout(load, REFRESH_MS);
    };
    load();
    // Повернулися на вкладку — оновлюємо одразу, а не чекаємо таймера
    const wake = () => {
      if (document.hidden) return;
      clearTimeout(timer);
      load();
    };
    document.addEventListener("visibilitychange", wake);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [lat, lon, enabled, idle]);

  if (idle && enabled && inUkraine) {
    return { level: "paused", title: i18n.t("climateMap.styxia.alertsPaused"), details: "" };
  }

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
