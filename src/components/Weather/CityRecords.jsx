import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { useTranslation } from "react-i18next";
import {
  FaTrophy,
  FaTemperatureArrowUp,
  FaTemperatureArrowDown,
  FaCloudRain,
  FaSnowflake,
  FaSun,
  FaWind,
  FaCalendarWeek,
  FaCalendarDays,
  FaCalendarCheck,
  FaLocationDot,
  FaEarthEurope,
  FaMedal,
  FaChevronDown,
  FaChevronUp,
  FaListOl,
} from "react-icons/fa6";
import { CITY_RECORDS_TEXTS } from "./cityRecordsTexts.js";
import { OTHER_CITIES_TEXTS } from "./otherCitiesTexts.js";
import { getCityNameForLang, getCityPagePath } from "../../utils/citiesDatabase.js";
import { SheetBackdrop, SheetHeader, sheetPanelAnim, useSheetClose } from "../Modals/sheetModal.jsx";
import { lockScroll } from "../../utils/scrollLock.js";
import i18next from "../../i18n/i18n.js";
import { NOMINATIONS, buildRecentUrl, rankNomination, recentPeriods, recordCities, recordsYear } from "../../utils/cityRecords.js";

// Блок «Міста-рекордсмени»: за тиждень, місяць і рік — хто найспекотніший, найхолодніший,
// найдощовіший, найсніжніший, найсонячніший і найвітряніший. Окремо Україна і світ.
// Тиждень і місяць — один пакетний запит Open-Meteo (кеш 6 год), рік — готовий public/records/<рік>.json.

const CYRILLIC = new Set(["uk", "be", "bg"]);
// Телефон: спершу лише дві номінації, решта — за кнопкою «Більше рекордів»
const PHONE_QUERY = "(max-width: 560px)";
const PHONE_NOMINATIONS = 2;
// У модалці «Усі рекорди» — більше міст у кожній номінації
const MODAL_LIMIT = 10;

const useIsPhone = () => {
  const [phone, setPhone] = useState(() => typeof window !== "undefined" && window.matchMedia?.(PHONE_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(PHONE_QUERY);
    if (!mq) return undefined;
    const on = () => setPhone(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return phone;
};
const RECENT_CACHE_KEY = "city_records_recent_v1";
const RECENT_TTL_MS = 6 * 60 * 60 * 1000;
const PERIODS = ["week", "month", "year"];
const REGIONS = ["ua", "world"];
const TAB_ICONS = {
  week: FaCalendarWeek,
  month: FaCalendarDays,
  year: FaCalendarCheck,
  ua: FaLocationDot,
  world: FaEarthEurope,
};
// Медалі для перших трьох місць: золото, срібло, бронза
const MEDAL_COLORS = ["#ffc93c", "#c9d1d9", "#d08a4a"];
const ICONS = {
  hottest: FaTemperatureArrowUp,
  coldest: FaTemperatureArrowDown,
  wettest: FaCloudRain,
  snowiest: FaSnowflake,
  sunniest: FaSun,
  windiest: FaWind,
};
const UNITS = { mm: "millimeter", cm: "centimeter", ms: "meter-per-second", days: "day" };

const readRecentCache = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_CACHE_KEY) || "null");
    if (raw && Date.now() - raw.at < RECENT_TTL_MS && raw.cities) return raw.cities;
  } catch {
    /* сховище недоступне — підемо в мережу */
  }
  return null;
};

const fetchRecent = async (cities, signal) => {
  const res = await fetch(buildRecentUrl(cities), { signal });
  if (!res.ok) throw new Error(`open-meteo ${res.status}`);
  const json = await res.json();
  const list = Array.isArray(json) ? json : [json];
  const out = {};
  cities.forEach((c, i) => {
    const p = recentPeriods(list[i]?.daily);
    if (p) out[c.key] = p;
  });
  try {
    localStorage.setItem(RECENT_CACHE_KEY, JSON.stringify({ at: Date.now(), cities: out }));
  } catch {
    /* переповнене сховище — не критично */
  }
  return out;
};

// Річний файл. Якщо його для потрібного року ще не порахували — беремо попередній рік.
// Dev-сервер на відсутній файл віддає index.html, тож перевіряємо, що прийшов саме JSON
const fetchYear = async (signal) => {
  const want = recordsYear();
  for (const year of [want, want - 1]) {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}records/${year}.json`, { signal });
      if (res.ok && (res.headers.get("content-type") || "").includes("json")) return await res.json();
    } catch (e) {
      if (e?.name === "AbortError") throw e;
    }
  }
  throw new Error("records year missing");
};

const parseDay = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};

const Wrap = styled.div`
  margin: 20px 0 0;
  width: 100%;
  box-sizing: border-box;
  padding: 10px 16px 14px;
  border-radius: 14px;
  font-family: var(--font-family);
  color: ${(p) => (p.$isDarkMode ? "#fff" : "#111")};
  background: ${(p) =>
    p.$sticky
      ? p.$isDarkMode ? "rgba(0, 0, 0, 0.6)" : "rgba(255, 255, 255, 0.6)"
      : p.$isDarkMode ? "rgba(0, 0, 0, 0.85)" : "rgba(255, 255, 255, 0.92)"};
  backdrop-filter: ${(p) => (p.$sticky ? "blur(14px)" : "none")};
  -webkit-backdrop-filter: ${(p) => (p.$sticky ? "blur(14px)" : "none")};
  position: relative;
  z-index: 1;
  border: 2px solid ${(p) => (p.$isDarkMode ? "rgba(0, 255, 229, 0.45)" : "rgba(0, 0, 0, 0.18)")};
`;

const Heading = styled.h2`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 0 0 8px;
  font-size: 17px;
  font-weight: 600;
  text-align: center;

  & > svg {
    font-size: 16px;
    color: var(--brand-aqua);
    flex: none;
  }
`;

const Controls = styled.div`
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin-bottom: 6px;

  @media (max-width: 560px) {
    gap: 6px;
    margin-bottom: 4px;
  }
`;

const Segments = styled.div`
  display: inline-flex;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(0, 255, 229, 0.45)" : "rgba(0, 0, 0, 0.25)")};
`;

const Segment = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 14px;
  border: none;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
  color: ${(p) => (p.$active ? (p.$isDarkMode ? "#000" : "#fff") : "inherit")};
  background: ${(p) => (p.$active ? (p.$isDarkMode ? "#00ffe5" : "#0b6e66") : "transparent")};
  font-weight: ${(p) => (p.$active ? 700 : 400)};

  &:hover {
    background: ${(p) =>
      p.$active ? (p.$isDarkMode ? "#00ffe5" : "#0b6e66") : p.$isDarkMode ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"};
  }

  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: -3px;
  }

  @media (max-width: 560px) {
    gap: 5px;
    padding: 4px 10px;
    font-size: 13px;
  }
`;

const Range = styled.div`
  text-align: center;
  font-size: 13px;
  opacity: 0.75;
  margin-bottom: 10px;

  @media (max-width: 560px) {
    font-size: 12px;
    margin-bottom: 8px;
  }
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;

  @media (max-width: 900px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  @media (max-width: 560px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
  }
`;

const Card = styled.section`
  padding: 10px 12px;
  border-radius: 10px;
  background: ${(p) => (p.$isDarkMode ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.04)")};

  /* Телефон: щільніше, щоб дві номінації влазили на екран разом із перемикачами */
  @media (max-width: 560px) {
    padding: 6px 10px;
  }
`;

const CardTitle = styled.h3`
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 6px;
  font-size: 15px;
  font-weight: 700;

  @media (max-width: 560px) {
    margin-bottom: 2px;
    font-size: 14px;
  }

  & > svg {
    flex: none;
    color: ${(p) => p.$color};
  }
`;

const List = styled.ol`
  margin: 0;
  padding: 0;
  list-style: none;
`;

const Row = styled.li`
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr) auto;
  align-items: baseline;
  column-gap: 6px;
  padding: 2px 0;
  font-size: 14px;
  font-weight: ${(p) => (p.$first ? 700 : 400)};

  @media (max-width: 560px) {
    padding: 0;
    font-size: 13px;
    line-height: 1.45;
  }
`;

const Rank = styled.span`
  align-self: center;
  display: inline-flex;
  justify-content: flex-end;
  font-size: 12px;
  opacity: ${(p) => (p.$color ? 1 : 0.6)};

  & > svg {
    color: ${(p) => p.$color};
    font-size: 13px;
  }
`;

const CityName = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  a {
    color: inherit;
    text-decoration: underline;
    text-decoration-color: rgba(128, 128, 128, 0.45);
    text-underline-offset: 3px;
  }
  @media (max-width: 560px) {
    a {
      text-underline-offset: 2px;
    }
  }
  a:hover {
    text-decoration-color: currentColor;
  }
`;

const Value = styled.span`
  white-space: nowrap;
  text-align: right;

  small {
    font-weight: 400;
    opacity: 0.65;
    margin-left: 6px;
    font-size: 11px;
  }
`;

// Плавне розгортання: grid-template-rows 0fr → 1fr анімує висоту до «auto»
const Collapse = styled.div`
  display: grid;
  grid-template-rows: ${(p) => (p.$open ? "1fr" : "0fr")};
  opacity: ${(p) => (p.$open ? 1 : 0)};
  transition: grid-template-rows 0.35s ease, opacity 0.3s ease;

  & > div {
    min-height: 0;
    overflow: hidden;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/* Дві кнопки поруч; якщо не влазять у ширину — друга переходить на новий рядок */
const Buttons = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;

  & > button {
    flex: 1 1 auto;
    width: auto;
    min-width: 0;
    margin-top: 0;
    padding: 7px 10px;
    white-space: nowrap;
  }
`;

const RecordsSheet = styled.div`
  position: fixed;
  inset: 0;
  z-index: 99999;
  --sheet-accent: ${(p) => (p.$isDarkMode ? "#00ffe5" : "#0b6e66")};
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  font-family: var(--font-family);
  color: ${(p) => (p.$isDarkMode ? "#fff" : "#111")};
  background: ${(p) => (p.$isDarkMode ? "rgba(8, 8, 9, 0.98)" : "rgba(248, 250, 252, 0.99)")};
  ${sheetPanelAnim}
`;

const SheetBody = styled.div`
  width: 100%;
  max-width: 1180px;
  margin: 0 auto;
  padding: 12px 16px 24px;
  box-sizing: border-box;
`;

const MoreButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  margin-top: 10px;
  padding: 7px 12px;
  border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(0, 255, 229, 0.45)" : "rgba(0, 0, 0, 0.25)")};
  border-radius: 10px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    background: ${(p) => (p.$isDarkMode ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)")};
  }

  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }

  small {
    font-weight: 400;
    opacity: 0.7;
  }
`;

const Note = styled.div`
  text-align: center;
  padding: 14px 0;
  opacity: 0.85;

  button {
    margin-left: 8px;
    padding: 4px 12px;
    border-radius: 8px;
    border: 1px solid currentColor;
    background: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
`;

const ICON_COLORS = {
  hottest: "#ff8a3d",
  coldest: "#5bb8ff",
  wettest: "#4f8cff",
  snowiest: "#b9e3ff",
  sunniest: "#ffd23f",
  windiest: "#7fd8be",
};

const CityRecords = ({ isDarkMode = true, isStickyBgMode = false }) => {
  const { i18n } = useTranslation();
  const lang = (i18n.language || "uk").split("-")[0];
  const tx = CITY_RECORDS_TEXTS[lang] || CITY_RECORDS_TEXTS.en;
  const common = OTHER_CITIES_TEXTS[lang] || OTHER_CITIES_TEXTS.en;

  const [period, setPeriod] = useState("week");
  const [region, setRegion] = useState("ua");
  const [visible, setVisible] = useState(false);
  const [recent, setRecent] = useState(() => readRecentCache());
  const [yearData, setYearData] = useState(null);
  const [failed, setFailed] = useState({ recent: false, year: false });
  const [attempt, setAttempt] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const { closing, requestClose, onPanelAnimationEnd } = useSheetClose(sheetOpen, () => setSheetOpen(false));
  useEffect(() => (sheetOpen ? lockScroll() : undefined), [sheetOpen]);
  const phone = useIsPhone();
  const rootRef = useRef(null);

  const cities = useMemo(() => recordCities(), []);
  const names = useMemo(
    () =>
      Object.fromEntries(
        cities.map((c) => [
          c.key,
          c.city
            ? { name: getCityNameForLang(c.city, lang), href: getCityPagePath(c.city, lang) }
            : { name: CYRILLIC.has(lang) ? c.uk : c.en },
        ]),
      ),
    [cities, lang],
  );

  // Вантажимо лише коли блок підʼїхав до екрана
  useEffect(() => {
    const el = rootRef.current;
    if (!el || visible) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible) return undefined;
    const controller = new AbortController();
    if (period !== "year" && !recent) {
      setFailed((f) => ({ ...f, recent: false }));
      fetchRecent(cities, controller.signal)
        .then(setRecent)
        .catch((e) => e?.name !== "AbortError" && setFailed((f) => ({ ...f, recent: true })));
    }
    if (period === "year" && !yearData) {
      setFailed((f) => ({ ...f, year: false }));
      fetchYear(controller.signal)
        .then(setYearData)
        .catch((e) => e?.name !== "AbortError" && setFailed((f) => ({ ...f, year: true })));
    }
    return () => controller.abort();
    // recent і yearData навмисно не в залежностях: вантажимо, коли їх ще немає, а не щоразу як зміняться
  }, [visible, period, attempt]);

  const summaries = useMemo(() => {
    if (period === "year") return yearData?.cities || null;
    if (!recent) return null;
    return Object.fromEntries(Object.entries(recent).map(([k, v]) => [k, v[period]]).filter(([, v]) => v));
  }, [period, recent, yearData]);

  const keys = useMemo(() => cities.filter((c) => c.region === region).map((c) => c.key), [cities, region]);

  const numFmt = useMemo(() => new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }), [lang]);
  const unitFmt = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(UNITS).map(([u, unit]) => {
          try {
            return [u, new Intl.NumberFormat(lang, { style: "unit", unit, unitDisplay: "short", maximumFractionDigits: u === "days" ? 0 : 1 })];
          } catch {
            return [u, { format: (v) => `${numFmt.format(v)} ${u}` }];
          }
        }),
      ),
    [lang, numFmt],
  );
  const dayFmt = useMemo(() => new Intl.DateTimeFormat(lang, { day: "numeric", month: "short" }), [lang]);
  const rangeFmt = useMemo(() => new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric" }), [lang]);

  const formatValue = (unit, v) => (unit === "deg" ? `${v > 0 ? "+" : ""}${numFmt.format(v)}°` : unitFmt[unit].format(v));

  // Підпис періоду: «14 – 20 груд. 2026 р.»; береться з будь-якого міста, у якого він є
  const rangeLabel = useMemo(() => {
    const any = summaries && Object.values(summaries).find((s) => s?.from && s?.to);
    const from = period === "year" ? yearData?.from : any?.from;
    const to = period === "year" ? yearData?.to : any?.to;
    if (!from || !to) return "";
    try {
      return rangeFmt.formatRange(parseDay(from), parseDay(to));
    } catch {
      return `${rangeFmt.format(parseDay(from))} – ${rangeFmt.format(parseDay(to))}`;
    }
  }, [summaries, period, yearData, rangeFmt]);

  const isFailed = period === "year" ? failed.year : failed.recent;
  const nominations = summaries
    ? NOMINATIONS.map((n) => ({ ...n, rows: rankNomination(summaries, n, keys) })).filter((n) => n.rows.length)
    : [];
  const canCollapse = phone && nominations.length > PHONE_NOMINATIONS;
  const collapsed = canCollapse && !expanded;
  const head = canCollapse ? nominations.slice(0, PHONE_NOMINATIONS) : nominations;
  const rest = canCollapse ? nominations.slice(PHONE_NOMINATIONS) : [];
  const fullNominations = sheetOpen && summaries
    ? NOMINATIONS.map((n) => ({ ...n, rows: rankNomination(summaries, n, keys, MODAL_LIMIT) })).filter((n) => n.rows.length)
    : [];

  const renderCard = (n) => {
    const Icon = ICONS[n.key];
    return (
      <Card key={n.key} $isDarkMode={isDarkMode} aria-label={tx[n.key]}>
        <CardTitle $color={ICON_COLORS[n.key]}>
          <Icon aria-hidden="true" />
          {tx[n.key]}
        </CardTitle>
        <List>
          {n.rows.map((r, i) => {
            const city = names[r.key] || { name: r.key };
            return (
              <Row key={r.key} $first={i === 0}>
                <Rank $color={MEDAL_COLORS[i]} aria-label={String(i + 1)}>
                  {MEDAL_COLORS[i] ? <FaMedal aria-hidden="true" /> : i + 1}
                </Rank>
                <CityName>{city.href ? <a href={city.href}>{city.name}</a> : city.name}</CityName>
                <Value>
                  {formatValue(n.unit, r.value)}
                  {r.day && <small>{dayFmt.format(parseDay(r.day))}</small>}
                </Value>
              </Row>
            );
          })}
        </List>
      </Card>
    );
  };

  const segment = (list, current, set, label) => (
    <Segments $isDarkMode={isDarkMode} role="group">
      {list.map((k) => {
        const TabIcon = TAB_ICONS[k];
        return (
          <Segment
            key={k}
            type="button"
            $active={k === current}
            $isDarkMode={isDarkMode}
            aria-pressed={k === current}
            onClick={() => set(k)}
          >
            <TabIcon aria-hidden="true" />
            {label(k)}
          </Segment>
        );
      })}
    </Segments>
  );

  return (
    <Wrap ref={rootRef} $isDarkMode={isDarkMode} $sticky={isStickyBgMode} role="region" aria-label={tx.title}>
      <Heading>
        <FaTrophy aria-hidden="true" />
        {tx.title}
      </Heading>
      <Controls>
        {segment(PERIODS, period, setPeriod, (k) => (k === "year" && yearData ? `${tx.year} ${yearData.year}` : tx[k]))}
        {segment(REGIONS, region, setRegion, (k) => (k === "ua" ? tx.ukraine : tx.world))}
      </Controls>
      <Range aria-live="polite">{rangeLabel || "\u00a0"}</Range>

      {isFailed && !summaries ? (
        <Note role="alert">
          {common.error}
          <button type="button" onClick={() => setAttempt((n) => n + 1)}>
            {common.retry}
          </button>
        </Note>
      ) : !summaries ? (
        <Note>{common.loading}</Note>
      ) : !nominations.length ? (
        <Note>{tx.noData}</Note>
      ) : (
        <>
          <Grid>{head.map(renderCard)}</Grid>
          {rest.length > 0 && (
            <Collapse $open={expanded} aria-hidden={!expanded} inert={!expanded}>
              <div>
                <Grid style={{ marginTop: 8 }}>{rest.map(renderCard)}</Grid>
              </div>
            </Collapse>
          )}
        </>
      )}
      {nominations.length > 0 && (
        <Buttons>
          {canCollapse && (
            <MoreButton type="button" $isDarkMode={isDarkMode} aria-expanded={expanded} onClick={() => setExpanded((v) => !v)}>
              {collapsed ? <FaChevronDown aria-hidden="true" /> : <FaChevronUp aria-hidden="true" />}
              {collapsed ? tx.more : tx.less}
              {collapsed && <small>+{rest.length}</small>}
            </MoreButton>
          )}
          <MoreButton type="button" $isDarkMode={isDarkMode} aria-haspopup="dialog" onClick={() => setSheetOpen(true)}>
            <FaListOl aria-hidden="true" />
            {tx.all}
          </MoreButton>
        </Buttons>
      )}
      {sheetOpen &&
        createPortal(
          <>
            <SheetBackdrop $closing={closing} $light={!isDarkMode} onClick={requestClose} />
            <RecordsSheet
              $isDarkMode={isDarkMode}
              $closing={closing}
              role="dialog"
              aria-modal="true"
              aria-labelledby="city-records-sheet-title"
              onAnimationEnd={onPanelAnimationEnd}
            >
              <SheetHeader
                light={!isDarkMode}
                titleId="city-records-sheet-title"
                icon={<FaTrophy />}
                title={tx.all}
                subtitle={rangeLabel ? `${tx.title} · ${rangeLabel}` : tx.title}
                onClose={requestClose}
                closeLabel={i18next.t("common.close")}
              />
              <SheetBody>
                <Controls style={{ marginBottom: 12 }}>
                  {segment(PERIODS, period, setPeriod, (k) => (k === "year" && yearData ? `${tx.year} ${yearData.year}` : tx[k]))}
                  {segment(REGIONS, region, setRegion, (k) => (k === "ua" ? tx.ukraine : tx.world))}
                </Controls>
                {fullNominations.length ? <Grid>{fullNominations.map(renderCard)}</Grid> : <Note>{summaries ? tx.noData : common.loading}</Note>}
              </SheetBody>
            </RecordsSheet>
          </>,
          document.body,
        )}
    </Wrap>
  );
};

export default CityRecords;
