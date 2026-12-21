import { createElement, useEffect, useRef, useState } from "react";
import "./element.js";
import { fetchWeather, describe, fmtTemp, fmtWind, fmtPressure, getTexts, dayTip, smartTips, hasLocale, loadLocale, resolveLang, LANGUAGES } from "./core.js";

const ATTRS = {
  unitsTemp: "units-temp", unitsWind: "units-wind", unitsPressure: "units-pressure", fontUrl: "font-url", storageKey: "storage-key", localeUrl: "locale-url",
};

/**
 * Готовий інформер. Props = атрибути елемента:
 * <StykhiiaWeather cities={["Київ","Львів"]} orientation="vertical" width={850} days={3}
 *   show={["wind","humidity","pressure"]} unitsWind="kmh" theme="dark" accent="#00c2b0" geo hour12 tip
 *   editable onChange={(cities) => …} />  // editable: відвідувач сам прибирає й додає місця (поле, карта)
 * fetcher — власна функція даних (повна свобода).
 */
export const StykhiiaWeather = ({ cities, show, geo, hour12, tip, chart, editable, langMenu, langPacks, onChange, fetcher, ...props }) => {
  const attrs = { ...props };
  for (const [k, v] of Object.entries(ATTRS)) if (k in attrs) { attrs[v] = attrs[k]; delete attrs[k]; }
  if (cities) attrs.cities = Array.isArray(cities) ? cities.join("; ") : cities;
  if (show) attrs.show = Array.isArray(show) ? show.join(",") : show;
  if (geo) attrs.geo = "";
  if (hour12) attrs.hour12 = "";
  if (tip) attrs.tip = "";
  if (chart) attrs.chart = "";
  if (editable) attrs.editable = "";
  if (langMenu) attrs["lang-menu"] = ""; // відвідувач міняє мову
  if (langPacks) attrs["lang-packs"] = ""; // і робить свої мовні пакети
  // onChange(cities) — відвідувач змінив список (editable)
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const elRef = useRef(null);
  useEffect(() => {
    const el = elRef.current;
    if (!el) return undefined;
    const handler = (e) => onChangeRef.current?.(e.detail.cities);
    el.addEventListener("stykhiia-change", handler);
    return () => el.removeEventListener("stykhiia-change", handler);
  }, []);
  return createElement("stykhiia-weather", {
    ...attrs,
    ref: (el) => {
      elRef.current = el;
      if (el && fetcher) el.fetcher = fetcher;
    },
  });
};

/* global __SW_VERSION__ */
const DEFAULT_LOCALE_URL = `https://cdn.jsdelivr.net/npm/@theturkeystudio/stuxia-widget@${typeof __SW_VERSION__ === "undefined" ? "latest" : __SW_VERSION__}/dist/locales/{lang}.json`;

/** Headless-хук для повної свободи: дані й підписи — ваш власний UI. */
export const useStykhiiaWeather = ({ city, lat, lon, lang = "uk", api, localeUrl } = {}) => {
  const [state, setState] = useState({ status: "loading", data: null });
  const [, setLocaleTick] = useState(0);
  // Мову, якої ще немає (не uk/en), підвантажуємо; до того — англійські підписи
  useEffect(() => {
    const code = resolveLang(lang);
    if (hasLocale(code) || localeUrl === "off" || (!LANGUAGES[code] && !localeUrl)) return undefined;
    let alive = true;
    loadLocale(code, localeUrl || DEFAULT_LOCALE_URL).then(() => alive && setLocaleTick((n) => n + 1), () => {});
    return () => {
      alive = false;
    };
  }, [lang, localeUrl]);
  useEffect(() => {
    const ctl = new AbortController();
    setState((s) => ({ ...s, status: "loading" }));
    fetchWeather({ city, lat, lon, lang, api, signal: ctl.signal })
      .then((data) => setState({ status: "ready", data }))
      .catch((e) => e?.name !== "AbortError" && setState({ status: "error", data: null }));
    return () => ctl.abort();
  }, [city, lat, lon, lang, api]);
  const { data } = state;
  return {
    ...state,
    texts: getTexts(lang),
    sky: data ? describe(data.current.code, data.current.cover) : null,
    tip: data ? dayTip(data, lang) : null,
    tips: data ? smartTips(data, lang, 3) : [],
    hours: data?.hours || [],
    fmtTemp, fmtWind, fmtPressure,
  };
};
export { fetchWeather, describe, fmtTemp, fmtWind, fmtPressure, getTexts, dayTip, smartTips };
export { windDirection, registerLocale, loadLocale, getLocale, hasLocale, LANGUAGES, fill } from "./core.js";
