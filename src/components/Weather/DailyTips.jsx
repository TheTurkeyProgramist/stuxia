import React, { memo, useEffect, useMemo, useState } from "react";
import { FaCar, FaSnowflake } from "react-icons/fa";
import { MdAir } from "react-icons/md";
import { FiAlertTriangle } from "react-icons/fi";
import { useCityAlert } from "../../utils/useCityAlert.js";
import { GiMagnet } from "react-icons/gi";
import { GiIceCube } from "react-icons/gi";
import i18n from "../../i18n/i18n.js";
import { Tooltip } from "../Tooltip/Tooltip";
import { fetchAirQuality, AQI_LEVELS, AQI_COLORS, aqiAdviceKey } from "../../utils/airQuality";
import { iceRiskMorning, carSnowTip, localNowKey } from "../../utils/dailyTips";
import { pickEcoQuest, isEcoDone, ecoTotal } from "../../utils/ecoQuests";
import { FaShieldAlt } from "react-icons/fa";
import EcoShieldModal from "../Modals/EcoShieldModal.jsx";
import { dateLocale } from "../../utils/weatherText.js";
import { fetchGeomagnetic, summarizeKp, KP_LEVEL_KEYS, KP_LEVEL_COLORS } from "../../utils/geomagnetic";

// Плитки «Повітря / ожеледиця вранці / сніг на машині» — в одній сітці з іншими індикаторами
// вкладки «Зараз». Компонент повертає лише плитки (фрагмент), а стилі плиток отримує від
// Weather.jsx через ui, щоб вони виглядали так само, як решта.

const t = (key, opts) => i18n.t(`newsWeather.dailyTips.${key}`, opts);
const GOOD = "#3ddc84";
const WARN = "#ffd93b";
const BAD = "#ff3b30";
const NEUTRAL = "#9fb3c8";

function DailyTips({ hourly, current, lat, lon, utcOffsetSeconds, isDarkMode, ui, hidden }) {
  const { IndicatorCard, IconBox, TextContent, SubText } = ui;
  const [nowKey, setNowKey] = useState(() => localNowKey(utcOffsetSeconds));
  const [air, setAir] = useState({ state: "loading", data: null });
  const [geo, setGeo] = useState({ state: "loading", data: null });
  const cityAlert = useCityAlert(lat, lon);
  const [ecoTick, setEcoTick] = useState(0); // перерахунок після позначки «зроблено»
  const [ecoOpen, setEcoOpen] = useState(false);

  // «Зараз» у місті оновлюємо раз на 5 хвилин — картка рендериться щосекунди
  useEffect(() => {
    setNowKey(localNowKey(utcOffsetSeconds));
    const id = setInterval(() => setNowKey(localNowKey(utcOffsetSeconds)), 5 * 60 * 1000);
    return () => clearInterval(id);
  }, [utcOffsetSeconds]);

  useEffect(() => {
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      setAir({ state: "error", data: null });
      return undefined;
    }
    const controller = new AbortController();
    setAir({ state: "loading", data: null });
    fetchAirQuality(lat, lon, controller.signal)
      .then((data) => setAir(data ? { state: "ok", data } : { state: "error", data: null }))
      .catch((e) => {
        if (e?.name !== "AbortError") setAir({ state: "error", data: null });
      });
    return () => controller.abort();
  }, [lat, lon]);

  // Магнітні бурі: дані спільні для планети, fetchGeomagnetic кешує їх на годину для всіх карток
  useEffect(() => {
    let alive = true;
    const load = () =>
      fetchGeomagnetic()
        .then((data) => alive && setGeo({ state: "ok", data }))
        .catch(() => alive && setGeo((g) => (g.data ? g : { state: "error", data: null })));
    load();
    const id = setInterval(load, 60 * 60 * 1000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  const tips = useMemo(() => {
    const ice = iceRiskMorning(hourly, nowKey);
    const car = carSnowTip(hourly, current, nowKey);
    // Зимові плитки — лише коли очікується мороз/сніг, щоб улітку не показувати вічне «ні»
    const winter =
      (current?.snow_depth ?? 0) > 0 ||
      (Array.isArray(hourly) && hourly.slice(0, 36).some((h) => Number.isFinite(h.tempNum) && h.tempNum <= 4));
    return { ice, car, winter };
  }, [hourly, current, nowKey]);

  const items = [];

  // «Сільський щит»: одна безпечна дія за прогнозом (заморозок, спека, злива, посуха)
  // Для перегляду без потрібної погоди: ?eco=frost|heat|rain|dry в адресі
  const forced = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("eco") : null;
  const eco = useMemo(() => (["frost", "heat", "rain", "dry"].includes(forced) ? { id: forced, value: 5 } : pickEcoQuest(hourly, nowKey, Number.isFinite(lat) ? lat : null)), [hourly, nowKey, forced, lat]);
  if (!eco) {
    items.push({ key: "eco", icon: <FaShieldAlt />, title: t("ecoTitle"), value: t("ecoCalm"), sub: t("ecoTotal", { n: ecoTotal() }), color: NEUTRAL, advice: `${t("ecoCalmAdvice")} ${t("ecoTapHint")}`, onClick: () => setEcoOpen(true) });
  } else {
    const done = isEcoDone(eco.id, nowKey); // ecoTick змушує перечитати журнал
    items.push({
      key: "eco",
      icon: <FaShieldAlt />,
      title: t("ecoTitle"),
      value: done ? t("ecoDone") : t(`eco_${eco.id}`),
      sub: t("ecoTotal", { n: ecoTotal() }),
      color: done ? GOOD : eco.id === "frost" ? BAD : WARN,
      advice: `${t(`eco_${eco.id}_advice`, { v: eco.value })} ${t("ecoTapHint")}`,
      onClick: () => setEcoOpen(true),
    });
  }

  // Тривога — лише коли вона є: «немає» могло б заспокоїти даремно, якщо дані запізнюються
  if (cityAlert) {
    items.push({
      key: "alert",
      icon: <FiAlertTriangle />,
      title: cityAlert.title,
      value: cityAlert.details,
      color: cityAlert.level === "paused" ? NEUTRAL : cityAlert.level === "red" ? BAD : WARN,
      advice: i18n.t("climateMap.styxia.alertsDisclaimer"),
    });
  }

  // Повітря
  const d = air.data;
  if (air.state === "ok" && d && d.level !== null) {
    const parts = [t(aqiAdviceKey(d.level))];
    if (d.pm25 !== null) parts.push(t("pm25", { v: Math.round(d.pm25 * 10) / 10 }));
    const top = d.pollen[0];
    if (top) {
      parts.push(t("pollenLine", { name: t(`pollen_${top.type}`), level: t(`pollenLevel${top.level}`) }));
      if (top.level >= 2) parts.push(t("pollenAdvice"));
    }
    items.push({
      key: "air",
      icon: <MdAir />,
      title: t("airTitle"),
      value: `${t(`aqi_${AQI_LEVELS[d.level]}`)} · ${Math.round(d.aqi)}`,
      sub: top ? `${t(`pollen_${top.type}`)}: ${t(`pollenLevel${top.level}`)}` : d.pm25 !== null ? `PM2.5 ${Math.round(d.pm25 * 10) / 10}` : null,
      color: AQI_COLORS[d.level],
      advice: parts.join(" "),
    });
  } else {
    items.push({
      key: "air",
      icon: <MdAir />,
      title: t("airTitle"),
      value: air.state === "loading" ? "…" : "—",
      color: NEUTRAL,
      advice: air.state === "loading" ? t("airLoading") : t("airUnavailable"),
    });
  }

  // Магнітні бурі (Kp): значення — найбільший Kp сьогодні, підпис — найближча буря
  const kp = geo.data ? summarizeKp(geo.data.series, geo.data.outlook) : null;
  if (kp && (kp.today || kp.current)) {
    const fmtDay = (date) =>
      new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
    const todayKp = Math.max(kp.today?.kp ?? 0, kp.current?.kp ?? 0);
    const level = Math.max(kp.today?.level ?? 0, kp.current?.level ?? 0);
    const storm = kp.nextStorm && kp.nextStorm.date !== kp.today?.date ? kp.nextStorm : null;
    const week = kp.days.slice(0, 7).map((d) => `${fmtDay(d.date)} — ${d.kp}`).join(", ");
    const parts = [
      level >= 2 ? t("kpAdviceStorm") : t("kpAdviceQuiet"),
      kp.current ? t("kpNow", { kp: kp.current.kp }) : null,
      week ? t("kpForecastLine", { list: week }) : null,
      t("kpSource"),
    ].filter(Boolean);
    items.push({
      key: "kp",
      icon: <GiMagnet />,
      title: t("kpTitle"),
      value: `${t(`kp_${KP_LEVEL_KEYS[level]}`)} · Kp ${todayKp}`,
      sub: storm ? t("kpNext", { date: fmtDay(storm.date), kp: storm.kp }) : t("kpNoStorms"),
      color: KP_LEVEL_COLORS[level],
      advice: parts.join(" "),
    });
  } else {
    items.push({
      key: "kp",
      icon: <GiMagnet />,
      title: t("kpTitle"),
      value: geo.state === "loading" ? "…" : "—",
      color: NEUTRAL,
      advice: geo.state === "loading" ? t("kpLoading") : t("kpUnavailable"),
    });
  }

  if (tips.winter) {
    const { ice, car } = tips;
    if (ice) {
      items.push({
        key: "ice",
        icon: <GiIceCube />,
        title: t("iceTitle"),
        value: t(`ice_${ice.level}`),
        color: ice.level === "likely" ? BAD : ice.level === "possible" ? WARN : GOOD,
        advice: ice.level === "no" ? t("iceNoAdvice") : t("iceAdvice"),
      });
    }
    if (car) {
      items.push({
        key: "car",
        icon: car.verdict === "yes" ? <FaSnowflake /> : <FaCar />,
        title: t("carTitle"),
        value: t(`car_${car.verdict}`),
        color: car.verdict === "yes" ? BAD : car.verdict === "frost" ? WARN : GOOD,
        advice:
          car.verdict === "yes"
            ? t("carYesAdvice", { cm: car.cm, time: car.until })
            : car.verdict === "frost"
              ? t("carFrostAdvice")
              : t("carNoAdvice"),
      });
    }
  }

  // Сховані в «Показниках» плитки не показуємо (тривогу теж можна сховати)
  const shown = hidden ? items.filter((item) => !hidden.has(item.key)) : items;

  return (
    <>
      {ecoOpen && <EcoShieldModal isDarkMode={isDarkMode} onClose={() => setEcoOpen(false)} />}
      {shown.map((item) => (
        <Tooltip key={item.key} content={item.advice} isDarkMode={isDarkMode}>
          <IndicatorCard
            aria-label={`${item.title}: ${item.value}. ${item.advice}`}
            {...(item.onClick ? { onClick: item.onClick, role: "button", tabIndex: 0, style: { cursor: "pointer" }, onKeyDown: (e) => (e.key === "Enter" || e.key === " ") && item.onClick() } : {})}
          >
            <IconBox $color={item.color}>{item.icon}</IconBox>
            <TextContent $size="10px">
              {item.title}
              <SubText $weight="bold" $opacity={1} style={{ color: item.color }}>
                {item.value}
              </SubText>
              {item.sub && <SubText $size="9px">{item.sub}</SubText>}
            </TextContent>
          </IndicatorCard>
        </Tooltip>
      ))}
    </>
  );
}

export default memo(DailyTips);
