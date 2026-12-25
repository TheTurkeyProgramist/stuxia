// Сезонний огляд на 3 місяці (цей + 2 наступні) під 28-денним прогнозом —
// коротке текстове уявлення про пору року за ECMWF SEAS5.
import { useEffect, useState } from "react";
import { BiCalendar } from "react-icons/bi";
import { FaThermometerHalf, FaCloudRain, FaSnowflake } from "react-icons/fa";
import i18n from "../../i18n/i18n";
import { dateLocale } from "../../utils/weatherText";
import { convertTemp, tempLabel, convertPrecip, precipLabel } from "../../utils/units.js";
import {
  fetchSeasonalOutlook,
  pickOutlookMonths,
  seasonOf,
  tempTrend,
  precipTrend,
  snowTrend,
  summarizeOutlook,
} from "../../utils/seasonalOutlook";
import styled from "styled-components";
import { InlineRow4 } from "../shared/Layout.jsx";

const T = (k, o) => i18n.t(`newsWeather.Seasonal.${k}`, o);
const cap = (s) => (s ? s.charAt(0).toLocaleUpperCase(dateLocale()) + s.slice(1) : s);

const monthName = (iso) => {
  const [y, m] = iso.split("-").map(Number);
  return cap(new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(dateLocale(), { month: "long", timeZone: "UTC" }));
};

// Відхилення в одиницях користувача: °C і K однакові, °F — ×1.8
const fmtDelta = (a, unit) => {
  const v = Math.abs(unit === "F" ? a * 1.8 : a);
  return `${Math.round(v * 2) / 2}°`.replace(".", dateLocale() === "en" ? "." : ",");
};

const tempPhrase = (a, unit) => {
  const t = tempTrend(a);
  if (!t) return null;
  if (t === "normal") return T("tempNormal");
  return T(t === "warmer" ? "tempWarmer" : "tempColder", { v: fmtDelta(a, unit) });
};

const precipPhrase = (p) => {
  const t = precipTrend(p);
  if (!t) return null;
  if (t === "normal") return T("precipNormal");
  return T(t === "more" ? "precipMore" : "precipLess", { v: Math.abs(p) });
};

const OutlookList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 6px;
`;
const OutlookValues = styled.span`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
`;

export default function SeasonalOutlook({ lat, lon, todayIso, units, isDarkMode }) {
  const [months, setMonths] = useState([]);

  useEffect(() => {
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return undefined;
    const controller = new AbortController();
    fetchSeasonalOutlook(lat, lon, controller.signal)
      .then(setMonths)
      .catch(() => {}); // без SEAS5 блок просто не показується
    return () => controller.abort();
  }, [lat, lon]);

  const list = pickOutlookMonths(months, todayIso);
  if (!list.length) return null;

  const tUnit = units?.temp;
  const pUnit = units?.precip;
  const mid = list[Math.floor(list.length / 2)].month;
  const season = T(seasonOf(Number(mid.slice(5, 7)) - 1, lat));
  const y1 = list[0].month.slice(0, 4);
  const y2 = list[list.length - 1].month.slice(0, 4);
  const years = y1 === y2 ? y1 : `${y1}–${y2}`;
  const sum = summarizeOutlook(list);
  const overall = [tempPhrase(sum.tAnom, tUnit), precipPhrase(sum.precipPct)].filter(Boolean).join("; ");

  const accent = isDarkMode ? "#93c5fd" : "#1d4ed8";
  const muted = isDarkMode ? "#9ca3af" : "#6b7280";

  return (
    <section
      aria-label={T("title", { season, years })}
      style={{
        marginTop: "10px",
        padding: "10px 12px",
        borderRadius: "12px",
        border: `1px solid ${isDarkMode ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
        background: isDarkMode ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.6)",
        color: isDarkMode ? "#e5e7eb" : "#1f2937",
        fontSize: "14px",
        lineHeight: 1.45,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 700, fontSize: "15px", color: accent }}>
        <BiCalendar size={18} />
        {T("title", { season, years })}
      </div>
      {overall && <p style={{ margin: "6px 0 8px" }}>{T("overall", { text: overall })}</p>}

      <OutlookList>
        {list.map((m) => {
          const t = convertTemp(m.tMean, tUnit);
          const p = convertPrecip(m.precip, pUnit);
          const snow = snowTrend(m);
          return (
            <li key={m.month} style={{ display: "grid", gap: "2px" }}>
              <strong>{monthName(m.month)}</strong>
              <OutlookValues>
                <InlineRow4>
                  <FaThermometerHalf color="#f59e0b" />
                  {T("avgTemp", { v: `${Math.round(t)}${tempLabel(tUnit)}` })}
                  {tempPhrase(m.tAnom, tUnit) ? ` — ${tempPhrase(m.tAnom, tUnit)}` : ""}
                </InlineRow4>
                {p !== null && (
                  <InlineRow4>
                    <FaCloudRain color="#3b82f6" />
                    {T("precipAmount", { v: `${pUnit === "in" ? p.toFixed(1) : Math.round(p)} ${precipLabel(pUnit)}` })}
                    {precipPhrase(m.precipPct) ? ` — ${precipPhrase(m.precipPct)}` : ""}
                  </InlineRow4>
                )}
                {snow && (
                  <InlineRow4>
                    <FaSnowflake color="#93c5fd" />
                    {T(snow === "cover" ? "snowCover" : "snowUnstable")}
                  </InlineRow4>
                )}
              </OutlookValues>
            </li>
          );
        })}
      </OutlookList>
      <p style={{ margin: "8px 0 0", fontSize: "12px", color: muted }}>{T("note")}</p>
    </section>
  );
}
