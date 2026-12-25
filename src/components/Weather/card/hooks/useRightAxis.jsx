import { useState } from "react";
import { BiLowVision, BiWind, BiWater } from "react-icons/bi";
import { setPref } from "../../../../utils/prefsStore";
import { getWindDirectionShort } from "../../../../utils/windUtils";
import { metricGradient, metricPointColor, metricScale } from "../../../../utils/metricColors";
import { tempScale } from "../../../../utils/tempColors";
import { FaCloudRain, FaEye, FaEyeSlash, FaCloud } from "react-icons/fa6";
import {
  tempLabel, pressureLabel, visibilityLabel, convertVisibility, precipLabel, snowLabel, heightLabel,
  convertHeight, convertPrecip, convertPressure, convertSnow,
} from "../../../../utils/units.js";
import { PiThermometerFill } from "react-icons/pi";
import { FaCloudShowersHeavy, FaSnowflake, FaSun } from "react-icons/fa";
import { GiGrassMushroom, GiWaterRecycling, GiIceCube } from "react-icons/gi";
import { MdOutlineSpeed } from "react-icons/md";
import i18n from "../../../../i18n/i18n.js";
import { TEMP_SCALE_OFF_KEY, RIGHT_SCALE_OFF_KEY } from "../charts/chartSetup.js";
import { ScaleClip, ScaleTicks, ScaleRow } from "../styles/tabStyles.js";

// Права вісь графіків: показник, одиниці, підписи й кольорова шкала
export const useRightAxis = ({
  fmt, units, toDisplayTemp, isCapturing, isDarkMode, tempSuffix, tempScaleOff, rightScaleOff,
}) => {
  const [rightMetric, setRightMetric] = useState("wind"); // wind | uv | precip | clouds | visibility | pressure | humidity | rainMm | dew | snowDepth | soil | et0 | freezing
  const RIGHT_METRICS = {
    wind: { label: i18n.t("newsWeather.Weather.viter"), axis: fmt.windAxis, color: "#0099ff", rgb: "0, 153, 255", icon: <BiWind /> },
    uv: { label: i18n.t("newsWeather.Weather.ufIndeks"), axis: i18n.t("newsWeather.Weather.ufIndeks"), color: "#a855f7", rgb: "168, 85, 247", icon: <FaSun /> },
    precip: { label: i18n.t("newsWeather.Weather.opady2"), axis: i18n.t("newsWeather.Weather.opady2"), color: "#14b8a6", rgb: "20, 184, 166", icon: <FaCloudRain /> },
    clouds: { label: i18n.t("newsWeather.Weather.khmarnist"), axis: i18n.t("newsWeather.Weather.khmarnist2"), color: "#9ca3af", rgb: "156, 163, 175", icon: <FaCloud /> },
    pressure: { label: i18n.t("newsWeather.Weather.tysk"), axis: `${i18n.t("newsWeather.Weather.tysk")}, ${pressureLabel(units.pressure)}`, color: "#a78bfa", rgb: "167, 139, 250", icon: <MdOutlineSpeed /> },
    humidity: { label: i18n.t("newsWeather.Weather.volohist"), axis: `${i18n.t("newsWeather.Weather.volohist")}, %`, color: "#38bdf8", rgb: "56, 189, 248", icon: <BiWater /> },
    rainMm: { label: `${i18n.t("newsWeather.Weather.opady")} (${precipLabel(units.precip)})`, axis: `${i18n.t("newsWeather.Weather.opady")}, ${precipLabel(units.precip)}`, color: "#3b82f6", rgb: "59, 130, 246", icon: <FaCloudShowersHeavy /> },
    dew: { label: i18n.t("newsWeather.Weather.tochkaRosy"), axis: `${i18n.t("newsWeather.Weather.tochkaRosy")}, ${tempLabel(units.temp)}`, color: "#2dd4bf", rgb: "45, 212, 191", icon: <GiGrassMushroom /> },
    snowDepth: { label: i18n.t("newsWeather.Weather.snihovyiPokryv"), axis: `${i18n.t("newsWeather.Weather.snihovyiPokryv")}, ${snowLabel(units.precip)}`, color: "#93c5fd", rgb: "147, 197, 253", icon: <FaSnowflake /> },
    soil: { label: i18n.t("newsWeather.Weather.grunt"), axis: `${i18n.t("newsWeather.Weather.grunt")}, ${tempLabel(units.temp)}`, color: "#a3e635", rgb: "163, 230, 53", icon: <PiThermometerFill /> },
    et0: { label: i18n.t("newsWeather.Weather.vyparovuvannia"), axis: `${i18n.t("newsWeather.Weather.vyparovuvannia")}, ${precipLabel(units.precip)}`, color: "#fbbf24", rgb: "251, 191, 36", icon: <GiWaterRecycling /> },
    freezing: { label: i18n.t("newsWeather.Weather.riven0C"), axis: `${i18n.t("newsWeather.Weather.riven0C")}, ${heightLabel(units.distance)}`, color: "#67e8f9", rgb: "103, 232, 249", icon: <GiIceCube /> },
    visibility: {
      label: i18n.t("newsWeather.Weather.vydymist"),
      axis: i18n.t("newsWeather.Weather.vydymist2", { v0: visibilityLabel(units.distance) }),
      color: "#7dd3fc",
      rgb: "125, 211, 252",
      icon: <BiLowVision />,
    },
  };
  const rightMeta = RIGHT_METRICS[rightMetric];
  // Колір правої лінії за значенням (небезпека/інтенсивність) — можна вимкнути в стилі лінії
  const rightConv =
    {
      wind: (v) => fmt.windValue(v),
      visibility: (v) => convertVisibility(v, units.distance),
      pressure: (v) => convertPressure(v, units.pressure),
      rainMm: (v) => convertPrecip(v, units.precip),
      et0: (v) => convertPrecip(v, units.precip),
      dew: (v) => toDisplayTemp(v),
      soil: (v) => toDisplayTemp(v),
      snowDepth: (v) => convertSnow(v, units.precip),
      freezing: (v) => convertHeight(v, units.distance),
    }[rightMetric] || null;
  const rightBorder = (style, alpha, plain) =>
    style?.dangerColor !== false ? metricGradient(rightMetric, rightConv, alpha, plain) : plain;
  const rightPoint = (style, v, alpha, plain) =>
    style?.dangerColor !== false ? metricPointColor(rightMetric, rightConv, v, alpha, plain) : plain;
  // Шкала «значення → колір» під графіком: підказує, що означає колір лінії
  const renderScaleBar = (title, stops, suffix, prefKey, off) => {
    if (!stops.length) return null;
    const lo = stops[0].v;
    const hi = stops[stops.length - 1].v;
    const pos = (v) => (hi === lo ? 0 : ((v - lo) / (hi - lo)) * 100);
    let lastShown = -100;
    const ticks = stops.filter((st) => {
      const p = pos(st.v);
      if (p - lastShown < 8) return false;
      lastShown = p;
      return true;
    });
    if (isCapturing && off) return null;
    const toggleLabel = i18n.t(off ? "newsWeather.Weather.pokazatyShkalu" : "newsWeather.Weather.skhovatyShkalu");
    const toggle = !isCapturing && (
      <button
        type="button"
        onClick={() => setPref(prefKey, off ? "false" : "true")}
        aria-label={`${toggleLabel}: ${title}`}
        aria-pressed={off}
        title={toggleLabel}
        style={{
          flex: "0 0 32px",
          height: "32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 0,
          borderRadius: "8px",
          cursor: "pointer",
          background: isDarkMode ? "#222" : "#fff",
          color: off ? "#888" : isDarkMode ? "#00e5ff" : "#007c91",
          border: `1px solid ${isDarkMode ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.2)"}`,
        }}
      >
        {off ? <FaEyeSlash /> : <FaEye />}
      </button>
    );
    // Схована шкала плавно згортається до кнопки з назвою: розмітка та сама, міняються лише стилі
    const ease = "0.3s ease";
    return (
      <div
        className="color-scale"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          flexGrow: off ? 0 : 1,
          flexShrink: 1,
          flexBasis: off ? "170px" : "260px",
          minWidth: off ? "170px" : "240px",
          fontSize: "11px",
          color: off ? "#888" : isDarkMode ? "#bbb" : "#555",
          transition: `flex-grow ${ease}, flex-basis ${ease}, min-width ${ease}, color ${ease}`,
        }}
      >
        {toggle}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: "bold" }}>{title}</div>
          <div
            aria-hidden={off}
            style={{
              display: "grid",
              gridTemplateRows: off ? "0fr" : "1fr",
              opacity: off ? 0 : 1,
              visibility: off ? "hidden" : "visible",
              transition: `grid-template-rows ${ease}, opacity ${ease}, visibility ${ease}`,
            }}
          >
            {/* запас з боків, щоб крайні підписи шкали не обрізались */}
            <ScaleClip>
              <div
                style={{
                  height: "8px",
                  marginTop: "3px",
                  borderRadius: "4px",
                  background: `linear-gradient(90deg, ${stops.map((st) => `${st.css} ${pos(st.v).toFixed(1)}%`).join(", ")})`,
                  border: `1px solid ${isDarkMode ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.2)"}`,
                }}
              />
              <ScaleTicks>
                {ticks.map((st) => (
                  <span
                    key={st.v}
                    style={{ position: "absolute", left: `${pos(st.v)}%`, transform: "translateX(-50%)", whiteSpace: "nowrap" }}
                  >
                    {st.v}{suffix}
                  </span>
                ))}
              </ScaleTicks>
            </ScaleClip>
          </div>
        </div>
      </div>
    );
  };
  // ctx — інша права вісь (архів): { meta, metric, conv, percent }
  const renderColorScales = (rightStyle, ctx = null) => {
    const c = ctx || { meta: rightMeta, metric: rightMetric, conv: rightConv, percent: isPercentMetric };
    return (
      <ScaleRow>
        {renderScaleBar(i18n.t("newsWeather.Weather.temperatura2", { tempSuffix: tempSuffix }), tempScale(toDisplayTemp), "", TEMP_SCALE_OFF_KEY, tempScaleOff)}
        {rightStyle?.dangerColor !== false &&
          renderScaleBar(c.meta.axis, metricScale(c.metric, c.conv), c.percent ? "%" : "", RIGHT_SCALE_OFF_KEY, rightScaleOff)}
      </ScaleRow>
    );
  };
  const isPercentMetric = rightMetric === "precip" || rightMetric === "clouds" || rightMetric === "humidity";
  // Осі, яким нуль не потрібен (тиск, температури)
  const rightBeginAtZero = !["pressure", "dew", "soil"].includes(rightMetric);
  const rightSuffix = {
    pressure: () => pressureLabel(units.pressure),
    rainMm: () => precipLabel(units.precip),
    et0: () => precipLabel(units.precip),
    dew: () => tempLabel(units.temp),
    soil: () => tempLabel(units.temp),
    snowDepth: () => snowLabel(units.precip),
    freezing: () => heightLabel(units.distance),
  };
  // Значення правої осі (крім вітру) для години (daily=false) або дня (daily=true)
  const rightValue = (item, daily) => {
    switch (rightMetric) {
      case "uv":
        return parseFloat(item.uv_index) || 0;
      case "precip":
        return parseFloat(daily ? item.precipitation_probability_max : item.precipitation_probability) || 0;
      case "clouds": {
        const v = daily ? item.cloud_cover_mean : item.cloud_cover;
        return v == null ? null : v;
      }
      case "visibility": {
        const m = daily ? item.visibility_min : item.visibility;
        return m == null ? null : Math.round(convertVisibility(m / 1000, units.distance) * 10) / 10;
      }
      case "pressure": {
        const v = daily ? item.pressure_mean : item.pressure_msl;
        return v == null ? null : Math.round(convertPressure(v, units.pressure) * 10) / 10;
      }
      case "humidity": {
        const v = daily ? item.humidity_mean : item.relative_humidity_2m;
        return v == null ? null : Math.round(v);
      }
      case "rainMm": {
        const v = daily ? item.precipitation_sum : item.precipitation;
        return v == null ? null : Math.round(convertPrecip(v, units.precip) * 100) / 100;
      }
      case "dew": {
        const v = daily ? item.dew_point_mean : item.dew_point_2m;
        return v == null ? null : toDisplayTemp(Math.round(v * 10) / 10);
      }
      case "snowDepth": {
        const v = daily ? item.snow_depth_max : item.snow_depth;
        return v == null ? null : Math.round(convertSnow(v * 100, units.precip) * 10) / 10;
      }
      case "soil": {
        const v = daily ? item.soil_mean : item.soil_temperature_0cm;
        return v == null ? null : toDisplayTemp(Math.round(v * 10) / 10);
      }
      case "et0": {
        const v = item.evapotranspiration;
        return v == null ? null : Math.round(convertPrecip(v, units.precip) * 100) / 100;
      }
      case "freezing": {
        const v = daily ? item.freezing_mean : item.freezing_level_height;
        return v == null ? null : Math.round(convertHeight(v, units.distance));
      }
      default:
        return 0;
    }
  };
  // Підказка графіка для правої осі (крім вітру)
  const rightTooltip = (value) => {
    if (rightMetric === "uv") return i18n.t("newsWeather.Weather.ufIndeks2", { v0: (value || 0).toFixed(1) });
    if (rightMetric === "precip") return i18n.t("newsWeather.Weather.imovirnistOpadiv", { Math: Math.round(value || 0) });
    if (rightMetric === "clouds") return i18n.t("newsWeather.Weather.khmarnist3", { Math: Math.round(value || 0) });
    if (rightMetric === "visibility") return i18n.t("newsWeather.Weather.vydymist3", { v0: value ?? "—", v1: visibilityLabel(units.distance) });
    if (rightMetric === "humidity") return `${rightMeta.label}: ${Math.round(value || 0)}%`;
    if (rightSuffix[rightMetric]) return `${rightMeta.label}: ${value ?? "—"} ${rightSuffix[rightMetric]()}`;
    return "";
  };
  // Маленькі підписи біля точок правої осі (одиниці — як на осі)
  const rightLabelText = (value) => {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) return "";
    if (rightMetric === "uv") return `${Math.round(value * 10) / 10}`;
    if (isPercentMetric) return `${Math.round(value)}%`;
    return `${value}`;
  };
  // Підпис під стрілкою вітру — у вибраних одиницях (м/с, км/год…)
  const windLabelText = (ms) =>
    ms === null || ms === undefined || !Number.isFinite(Number(ms)) ? "" : String(fmt.windValue(Number(ms)));
  // Підпис біля стрілки: «4.9 Пд-Зх» — звідки вітер, словом (замість компаса-підказки)
  const windArrowLabel = (ms, deg) => {
    const value = windLabelText(ms);
    return value && deg != null ? `${value} ${getWindDirectionShort(deg)}` : value;
  };

  return {
    rightMetric, setRightMetric, RIGHT_METRICS, rightMeta, rightBorder, rightPoint,
    renderColorScales, isPercentMetric, rightBeginAtZero, rightValue, rightTooltip, rightLabelText,
    windArrowLabel,
  };
};
