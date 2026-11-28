// Нижня панель прогнозу для вибраної на карті точки: карта піднімається, панель виїжджає знизу.
// Своє, а не таблиця з цифрами: крива температури, дні-чипи і порада «що вдягнути» на вибрану годину.
// Колонки кроком 3 години: учора (сірим) і 7 днів уперед; дані — Open-Meteo, один запит на натискання по точці.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { formatHourShort, formatTime, useHour12 } from "../../utils/timeFormat.js";
import styled from "styled-components";
import { motion, useDragControls } from "framer-motion";
import { fetchForecastJson } from "./styxiaForecastCache.js";
import { CARD_ADD_EVENT, CARD_FIND_EVENT, CARD_OPEN_EVENT } from "./styxiaCardEvents.js";
import {
  WiDaySunny,
  WiNightClear,
  WiDayCloudy,
  WiNightAltCloudy,
  WiCloudy,
  WiFog,
  WiSprinkle,
  WiRain,
  WiSnow,
  WiShowers,
  WiThunderstorm,
} from "react-icons/wi";
import { FiChevronLeft, FiChevronRight, FiNavigation, FiWind, FiX } from "react-icons/fi";
import { MdAddCard, MdDirectionsWalk, MdTouchApp, MdVerified } from "react-icons/md";
import i18n from "../../i18n/i18n.js";
import { conditionText, getOutfitAdvice } from "../Hero/QuickWeather.jsx";
import { getWindDirectionText } from "../../utils/windUtils.js";
import {
  convertPrecip,
  convertTemp,
  convertWind,
  precipLabel,
  tempLabel,
  windLabel,
} from "../../utils/units.js";

export const SHEET_HEIGHT = 346;
/** Телефон: шапка в кілька рядків, тож панель вища (і прокручується вниз) */
export const SHEET_HEIGHT_PHONE = 430;
const DAY_ROW = 20; // висота липкого підпису дня, px
const STEP_HOURS = 3;
const COL = 46; // ширина колонки години, px
const CURVE = 62; // висота смуги з кривою температури, px

const HOURLY =
  "temperature_2m,apparent_temperature,weather_code,is_day,precipitation,wind_speed_10m,wind_gusts_10m,wind_direction_10m,uv_index";

const weatherIcon = (code, isDay) => {
  if (code === 0) return isDay ? [WiDaySunny, "#f59e0b"] : [WiNightClear, "#eab308"];
  if (code <= 2) return isDay ? [WiDayCloudy, "#f59e0b"] : [WiNightAltCloudy, "#94a3b8"];
  if (code === 3) return [WiCloudy, "#94a3b8"];
  if (code <= 48) return [WiFog, "#94a3b8"];
  if (code <= 57) return [WiSprinkle, "#38bdf8"];
  if (code <= 67) return [WiRain, "#3b82f6"];
  if (code <= 77) return [WiSnow, "#7dd3fc"];
  if (code <= 82) return [WiShowers, "#3b82f6"];
  if (code <= 86) return [WiSnow, "#7dd3fc"];
  return [WiThunderstorm, "#a78bfa"];
};

// Мороз — синій, нуль — бірюзовий, спека — помаранчевий
const tempHue = (c) => `hsl(${Math.round(Math.max(8, Math.min(225, 190 - c * 5.5)))}, 90%, 55%)`;
// Вітер: спокійний — бірюзовий, сильний — рожево-червоний
const windHue = (ms) => `hsl(${Math.round(Math.max(-10, 170 - ms * 11))}, 68%, 34%)`;
const isSnow = (code) => (code >= 71 && code <= 77) || code === 85 || code === 86;

// «Висить» 3 години: опади — сума, пориви — найбільший, решта — значення на початку проміжку
const toColumns = (data) => {
  const h = data?.hourly;
  if (!h?.time?.length) return [];
  const now = new Date(Date.now() + (data.utc_offset_seconds || 0) * 1000).toISOString().slice(0, 13);
  const columns = [];
  for (let i = 0; i < h.time.length; i += STEP_HOURS) {
    const last = h.time[Math.min(i + STEP_HOURS - 1, h.time.length - 1)];
    if (h.temperature_2m[i] === null) continue;
    const slice = (list) => list.slice(i, i + STEP_HOURS).filter((v) => v !== null);
    columns.push({
      time: h.time[i],
      past: last.slice(0, 13) < now,
      date: h.time[i].slice(0, 10),
      temp: h.temperature_2m[i],
      feels: h.apparent_temperature[i],
      code: h.weather_code[i],
      isDay: h.is_day[i],
      precip: slice(h.precipitation).reduce((sum, v) => sum + v, 0),
      wind: h.wind_speed_10m[i],
      gust: Math.max(0, ...slice(h.wind_gusts_10m)),
      direction: h.wind_direction_10m[i],
      uv: h.uv_index?.[i] ?? 0,
    });
  }
  return columns;
};

// «Вікно для прогулянки»: світлий час без опадів, найближчий до комфортних +20 «за відчуттям» і без вітру.
// Далекі дні трохи штрафуємо — прогноз на них менш надійний
const bestWalk = (columns) => {
  let best = null;
  let bestScore = Infinity;
  columns.forEach((column, index) => {
    const hour = Number(column.time.slice(11, 13));
    if (column.past || !column.isDay || hour < 9 || hour > 18 || column.precip >= 0.1 || column.code >= 51 || column.gust >= 15) return;
    const score = Math.abs(column.feels - 20) + column.wind * 1.2 + index * 0.08;
    if (score < bestScore) {
      best = { column, index };
      bestScore = score;
    }
  });
  return best;
};

// Минулі години: сірі, щоб не плутати з прогнозом
const PAST_COLOR = "#8793a3";
const HINT_KEY = "sx_sheet_hint_seen";
const HINT_DELAY_MS = 4000;
const hintSeen = () => {
  try {
    return localStorage.getItem(HINT_KEY) === "1";
  } catch {
    return false;
  }
};

// «Як ми влучили вчора»: середня різниця між прогнозом, зробленим за добу наперед, і найсвіжішими даними моделі
const yesterdayError = (data) => {
  const h = data?.hourly;
  const day = h?.time?.[0]?.slice(0, 10);
  const gaps = (h?.time || [])
    .map((time, i) => [time, h.temperature_2m[i], h.temperature_2m_previous_day1?.[i]])
    .filter(([time, now, before]) => time.startsWith(day) && now !== null && before !== null && before !== undefined)
    .map(([, now, before]) => Math.abs(now - before));
  return gaps.length >= 12 ? gaps.reduce((sum, v) => sum + v, 0) / gaps.length : null;
};

// Плавна лінія через точки: керувальні точки по горизонталі, тож крива не «перестрибує» значення
const smoothPath = (points) =>
  points.reduce((path, [x, y], i) => {
    if (i === 0) return `M${x},${y}`;
    const [px, py] = points[i - 1];
    const mid = (px + x) / 2;
    return `${path} C${mid},${py} ${mid},${y} ${x},${y}`;
  }, "");

const StyxiaForecastSheet = ({ point, units, lang, t, isDarkMode, onClose }) => {
  // Ключ точки — на самому початку: ним користуються ефекти нижче
  const key = `${point.lat.toFixed(3)},${point.lon.toFixed(3)}`;
  const [state, setState] = useState({ key: "", data: null, failed: false });
  const [selectedTime, setSelectedTime] = useState(null);
  const scrollRef = useRef(null);
  // Свайп униз по шапці закриває панель (смугу годин тягнути можна вільно — вона гортається)
  const dragControls = useDragControls();
  const startDrag = (event) => {
    if (!event.target.closest("button")) dragControls.start(event);
  };
  // Чи є вже картка погоди для цієї точки: відповідає App (синхронно, через detail)
  const findCard = () => {
    const detail = { lat: point.lat, lon: point.lon, id: null };
    window.dispatchEvent(new CustomEvent(CARD_FIND_EVENT, { detail }));
    return detail.id;
  };
  const [card, setCard] = useState({ key: "", id: null, busy: false });
  useEffect(() => {
    setCard({ key, id: findCard(), busy: false });
  }, [key]);
  const cardId = card.key === key ? card.id : null;
  const createCard = () => {
    setCard({ key, id: null, busy: true });
    const done = (id) => setCard((current) => (current.key === key ? { key, id, busy: false } : current));
    window.dispatchEvent(new CustomEvent(CARD_ADD_EVENT, { detail: { name: point.name, lat: point.lat, lon: point.lon, done } }));
  };
  const openCard = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    window.dispatchEvent(new CustomEvent(CARD_OPEN_EVENT, { detail: { id: cardId } }));
  };
  const hour12 = useHour12();
  // Ліва панель з підписами рядків: на телефоні типово згорнута
  const [sideOpen, setSideOpen] = useState(() => {
    try {
      const saved = localStorage.getItem("sx_sheet_side");
      if (saved !== null) return saved === "1";
    } catch {
      /* без сховища — за шириною екрана */
    }
    return window.matchMedia?.("(min-width: 600px)").matches ?? true;
  });
  const toggleSide = () => {
    setSideOpen(!sideOpen);
    try {
      localStorage.setItem("sx_sheet_side", sideOpen ? "0" : "1");
    } catch {
      /* не біда */
    }
  };
  const [showHint, setShowHint] = useState(false);
  const hideHint = () => {
    setShowHint(false);
    clearTimeout(hintTimer.current);
    try {
      localStorage.setItem(HINT_KEY, "1");
    } catch {
      /* нема сховища — підказка з'явиться ще раз */
    }
  };
  const hintTimer = useRef(null);
  useEffect(() => {
    if (hintSeen()) return undefined;
    hintTimer.current = setTimeout(() => setShowHint(true), HINT_DELAY_MS);
    return () => clearTimeout(hintTimer.current);
  }, []);
  const [hit, setHit] = useState({ key: "", error: null });
  const [showHitNote, setShowHitNote] = useState(false);
  const select = (time) => {
    setSelectedTime(time);
    setShowHitNote(false);
    hideHint();
  };

  useEffect(() => {
    const controller = new AbortController();
    const lon = ((((point.lon + 180) % 360) + 360) % 360) - 180;
    setSelectedTime(null);
    scrollRef.current?.scrollTo({ left: 0 });
    fetchForecastJson(
      `https://api.open-meteo.com/v1/forecast?latitude=${point.lat.toFixed(3)}&longitude=${lon.toFixed(3)}` +
        `&hourly=${HOURLY}&wind_speed_unit=ms&timezone=auto&past_days=1&forecast_days=7`,
      controller.signal,
    )
      .then((data) => setState({ key, data, failed: false }))
      .catch((error) => {
        if (error.name !== "AbortError") setState({ key, data: null, failed: true });
      });
    return () => controller.abort();
  }, [key]);

  useEffect(() => {
    const controller = new AbortController();
    const lon = ((((point.lon + 180) % 360) + 360) % 360) - 180;
    setShowHitNote(false);
    fetchForecastJson(
      `https://previous-runs-api.open-meteo.com/v1/forecast?latitude=${point.lat.toFixed(3)}&longitude=${lon.toFixed(3)}` +
        "&hourly=temperature_2m,temperature_2m_previous_day1&past_days=1&forecast_days=1&timezone=auto",
      controller.signal,
    )
      .then((data) => setHit({ key, error: yesterdayError(data) }))
      .catch(() => {
        /* без порівняння панель працює як звичайно */
      });
    return () => controller.abort();
  }, [key]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Поки вантажиться нова точка, дані попередньої не показуємо
  const ready = state.key === key;
  const columns = useMemo(() => (ready ? toColumns(state.data) : []), [ready, state.data]);
  const nowIndex = Math.max(0, columns.findIndex((c) => !c.past));
  const selected = columns.find((c) => c.time === selectedTime) || columns[nowIndex];

  const temp = (c) => {
    const value = Math.round(convertTemp(c, units.temp)) || 0;
    return units.temp === "K" ? `${value}` : `${value}°`;
  };
  const wind = (ms) => Math.round(convertWind(ms, units.wind));
  const precip = (mm) => convertPrecip(mm, units.precip).toFixed(units.precip === "in" ? 2 : 1);

  const days = [];
  columns.forEach((column, index) => {
    const day = days.at(-1);
    if (day?.date === column.date) {
      day.count += 1;
      day.min = Math.min(day.min, column.temp);
      day.max = Math.max(day.max, column.temp);
    } else days.push({ date: column.date, index, count: 1, min: column.temp, max: column.temp });
  });
  const dayName = (date) => new Date(`${date}T12:00:00`).toLocaleDateString(lang, { weekday: "short", day: "numeric" });
  const hitValue =
    hit.key === key && hit.error !== null ? (hit.error * (units.temp === "F" ? 1.8 : 1)).toFixed(1) : null;
  const showColumn = (index) => {
    select(columns[index].time);
    scrollRef.current?.scrollTo({ left: index * COL, behavior: "smooth" });
  };
  const walk = bestWalk(columns);
  // Колесо миші гортає години вбік: окремих стрілок і кнопок навігації немає
  const hasColumns = columns.length > 0;
  // Відкриваємо на «зараз», трохи лишивши минулого зліва — видно, що його можна прогорнути
  useEffect(() => {
    if (hasColumns && scrollRef.current) scrollRef.current.scrollLeft = Math.max(0, (nowIndex - 1) * COL);
  }, [hasColumns, key]);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;
    const onWheel = (event) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX) || el.scrollWidth <= el.clientWidth) return;
      event.preventDefault();
      el.scrollLeft += event.deltaY;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [hasColumns]);

  // Крива температури
  const temps = columns.map((c) => c.temp);
  const low = Math.min(...temps);
  const span = Math.max(1, Math.max(...temps) - low);
  const curveY = (value) => CURVE - 8 - ((value - low) / span) * (CURVE - 28);
  const dots = columns.map((c, i) => [i * COL + COL / 2, curveY(c.temp)]);
  // Значення лінії: найтепліше, середина й найхолодніше за весь період
  const ticks = columns.length ? [...new Set([Math.max(...temps), (Math.max(...temps) + low) / 2, low])] : [];
  const line = smoothPath(dots);
  const width = columns.length * COL;
  const maxPrecip = Math.max(2, ...columns.map((c) => c.precip));

  const advice =
    selected &&
    getOutfitAdvice(
      { current: { feels_like: selected.feels, tempNum: selected.temp, windNum: selected.wind, uv_index: selected.uv, is_day: selected.isDay } },
      { wet: selected.precip >= 0.1, kind: isSnow(selected.code) ? "snow" : "rain" },
    );
  const [SelectedIcon, selectedColor] = selected ? weatherIcon(selected.code, selected.isDay) : [null, null];

  return (
    <Sheet
      as={motion.section}
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
      drag="y"
      dragControls={dragControls}
      dragListener={false}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.9 }}
      onDragEnd={(event, info) => {
        if (info.offset.y > 80 || info.velocity.y > 500) onClose();
      }}
      $dark={isDarkMode}
      $accent={selected ? tempHue(selected.temp) : "#00c7be"}
      aria-label={point.name}
    >
      <Head onPointerDown={startDrag}>
        <Grip aria-hidden="true" />
        {selected && (
          <div className="now">
            <SelectedIcon aria-hidden="true" style={{ color: selectedColor }} />
            <b>{temp(selected.temp)}</b>
          </div>
        )}
        <div className="info">
          <strong>
            {point.name}
            {selected && (
              <small>
                {` · ${dayName(selected.date)}, ${formatTime(selected.time.slice(11, 16), hour12)} · ${conditionText(selected.code, selected.isDay)} ${i18n.t("newsWeather.QuickWeather.vidchuvaietsia")} ${temp(selected.feels)}`}
              </small>
            )}
          </strong>
          {showHitNote && <span className="note">{t("climateMap.styxia.hitNote")}</span>}
          {!showHitNote && advice && (
            <span className="advice" key={selected.time}>
              <advice.Icon aria-hidden="true" />
              {advice.text}
            </span>
          )}
        </div>
        <button className="close" type="button" aria-label={t("common.close")} onClick={onClose}>
          <FiX aria-hidden="true" />
        </button>
        {columns.length > 0 && (
          <Actions>
            <CardButton type="button" disabled={card.busy} onClick={cardId === null ? createCard : openCard}>
              <MdAddCard aria-hidden="true" />
              {card.busy ? "…" : t(cardId === null ? "climateMap.styxia.createCard" : "climateMap.styxia.openCard")}
            </CardButton>
            {walk && (
              <WalkChip type="button" aria-pressed={selected.time === walk.column.time} onClick={() => showColumn(walk.index)}>
                <MdDirectionsWalk aria-hidden="true" />
                <span>{t("climateMap.styxia.bestWalk")}</span>
                <b>{`${dayName(walk.column.date)}, ${formatTime(walk.column.time.slice(11, 16), hour12)}`}</b>
              </WalkChip>
            )}
            {hitValue !== null && (
              <button type="button" aria-pressed={showHitNote} title={t("climateMap.styxia.hitNote")} onClick={() => setShowHitNote((v) => !v)}>
                <MdVerified aria-hidden="true" style={{ color: "#22c55e" }} />
                {t("climateMap.styxia.hitYesterday", { value: hitValue })}
              </button>
            )}
          </Actions>
        )}
      </Head>

      {columns.length === 0 ? (
        <Empty role="status">{ready ? t("climateMap.styxia.alertNoData") : <i aria-hidden="true" />}</Empty>
      ) : (
        <>
          {showHint && (
            <Hint role="status">
              <MdTouchApp aria-hidden="true" />
              <span>{t("climateMap.styxia.sheetHint")}</span>
              <button type="button" aria-label={t("common.close")} onClick={hideHint}>
                <FiX aria-hidden="true" />
              </button>
            </Hint>
          )}

          <Body>
          <Side $open={sideOpen}>
            <button type="button" aria-expanded={sideOpen} aria-label={t("climateMap.styxia.rowsToggle")} title={t("climateMap.styxia.rowsToggle")} onClick={toggleSide}>
              {sideOpen ? <FiChevronLeft aria-hidden="true" /> : <FiChevronRight aria-hidden="true" />}
            </button>
            {sideOpen && (
              <>
                <span className="curve">{`${t("climateMap.styxia.curveNote")}, ${tempLabel(units.temp)}`}</span>
                {ticks.map((value) => (
                  <span key={value} className="tick" style={{ top: DAY_ROW + 44 + curveY(value) }}>
                    {temp(value)}
                  </span>
                ))}
                <span className="row rain">{`${t("climateMap.styxia.precipitation")}, ${precipLabel(units.precip)}`}</span>
                <span className="row wind">{`${t("climateMap.styxia.wind")}, ${windLabel(units.wind)}`}</span>
                <span className="row dir">{t("climateMap.styxia.direction")}</span>
                <span className="row gust">{t("climateMap.styxia.gusts")}</span>
              </>
            )}
          </Side>
          <Scroll ref={scrollRef}>
            <div className="track" style={{ width }}>
              <svg width={width} height={CURVE} aria-hidden="true">
                <defs>
                  <linearGradient id="sx-temp-line" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={width} y2="0">
                    {columns.map((c, i) => (
                      <stop key={c.time} offset={(i + 0.5) / columns.length} stopColor={c.past ? PAST_COLOR : tempHue(c.temp)} />
                    ))}
                  </linearGradient>
                  <linearGradient id="sx-temp-fade" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#fff" stopOpacity="0.32" />
                    <stop offset="1" stopColor="#fff" stopOpacity="0" />
                  </linearGradient>
                  <mask id="sx-temp-mask">
                    <rect width={width} height={CURVE} fill="url(#sx-temp-fade)" />
                  </mask>
                </defs>
                {ticks.map((value) => (
                  <line key={value} x1="0" x2={width} y1={curveY(value)} y2={curveY(value)} />
                ))}
                <path
                  d={`${line} L${dots.at(-1)[0]},${CURVE} L${dots[0][0]},${CURVE} Z`}
                  fill="url(#sx-temp-line)"
                  mask="url(#sx-temp-mask)"
                />
                <path d={line} fill="none" stroke="url(#sx-temp-line)" strokeWidth="3" strokeLinecap="round" />
                {dots.map(([x, y], i) => (
                  <g key={columns[i].time}>
                    <circle cx={x} cy={y} r={columns[i].time === selected.time ? 5 : 2.5} fill={columns[i].past ? PAST_COLOR : tempHue(columns[i].temp)} />
                    <text x={x} y={y - 8} textAnchor="middle">
                      {temp(columns[i].temp)}
                    </text>
                  </g>
                ))}
              </svg>

              <div className="columns">
                {days.map((day) => (
                  <Day key={day.date} data-past={columns[day.index + day.count - 1].past} style={{ width: day.count * COL }}>
                    {/* Підпис дня «прилипає» до лівого краю, поки гортаєш його години */}
                    <button type="button" className="label" onClick={() => showColumn(day.index)}>
                      <span>{dayName(day.date)}</span>
                      <b style={{ color: tempHue(day.max) }}>{temp(day.max)}</b>
                      <em>{temp(day.min)}</em>
                    </button>
                    <div className="hours">
                    {columns.slice(day.index, day.index + day.count).map((c) => {
                      const [Icon, color] = weatherIcon(c.code, c.isDay);
                      return (
                        <Column
                          key={c.time}
                          type="button"
                          $night={!c.isDay}
                      data-past={c.past}
                      data-now={columns[nowIndex].time === c.time}
                          aria-pressed={c.time === selected.time}
                          aria-label={`${dayName(c.date)} ${formatTime(c.time.slice(11, 16), hour12)}, ${temp(c.temp)}`}
                          onClick={() => select(c.time)}
                        >
                          <span className="hour">{formatHourShort(c.time.slice(11, 13), hour12)}</span>
                          <Icon aria-hidden="true" className="sky" style={{ color }} />
                          <span className="gap" style={{ height: CURVE }} />
                          <span className="rain">
                            {c.precip >= 0.05 && (
                              <>
                                <i style={{ height: `${Math.max(3, (c.precip / maxPrecip) * 16)}px` }} />
                                <em>{precip(c.precip)}</em>
                              </>
                            )}
                          </span>
                      <span className="wind" style={{ background: windHue(c.wind) }}>
                        {wind(c.wind)}
                      </span>
                      {/* Стрілка показує, КУДИ дме вітер (дані — звідки); сама іконка дивиться на 45° */}
                      <span className="dir" title={`${getWindDirectionText(c.direction)} (${Math.round(c.direction)}°)`}>
                        <FiNavigation aria-hidden="true" style={{ transform: `rotate(${c.direction + 135}deg)` }} />
                      </span>
                      <span className="gust" title={`${t("climateMap.styxia.gusts")}: ${wind(c.gust)} ${windLabel(units.wind)}`}>
                        <FiWind aria-hidden="true" />
                        {wind(c.gust)}
                      </span>
                        </Column>
                      );
                    })}
                    </div>
                  </Day>
                ))}
              </div>
            </div>
          </Scroll>
          </Body>
        </>
      )}
    </Sheet>
  );
};

const Sheet = styled.section`
  --text: ${(p) => (p.$dark ? "#eef4fb" : "#15202e")};
  --muted: ${(p) => (p.$dark ? "rgba(238, 244, 251, 0.62)" : "#5b6676")};
  --soft: ${(p) => (p.$dark ? "rgba(255, 255, 255, 0.07)" : "rgba(15, 40, 70, 0.06)")};
  --night: ${(p) => (p.$dark ? "rgba(0, 0, 0, 0.28)" : "rgba(60, 80, 140, 0.08)")};

  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 20;
  height: ${SHEET_HEIGHT}px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-sizing: border-box;
  padding-top: 3px;
  border-radius: 16px 16px 0 0;
  background: ${(p) =>
    p.$dark ? "linear-gradient(180deg, #14213a, #0b1220)" : "linear-gradient(180deg, #ffffff, #eef5fb)"};
  box-shadow: 0 -8px 24px rgba(0, 0, 0, 0.3);
  color: var(--text);
  font-family: var(--font-family);
  font-size: 12px;
  font-variant-numeric: tabular-nums;

  /* Смужка зверху — у кольорі температури вибраної години */
  &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: linear-gradient(90deg, transparent, ${(p) => p.$accent}, transparent);
  }

  button {
    border: none;
    background: transparent;
    color: inherit;
    font-family: inherit;
    cursor: pointer;
  }
  button:focus-visible {
    outline: 2px solid #00c7be;
    outline-offset: -2px;
  }

  @media (max-width: 599px) {
    height: ${SHEET_HEIGHT_PHONE}px;
    overflow-y: auto;
  }
`;

/* Риска-«ручка»: підказує, що шторку можна потягнути вниз */
const Grip = styled.i`
  position: absolute;
  top: 5px;
  left: 50%;
  width: 36px;
  height: 4px;
  margin-left: -18px;
  border-radius: 2px;
  background: rgba(127, 140, 160, 0.55);
`;

/* Головний крок від карти до картки погоди — помітна бірюзова рамка й іконка */
const CardButton = styled.button`
  && {
    border-color: #00c7be;
  }
  && > svg {
    color: #00c7be;
  }
  &&:disabled {
    opacity: 0.6;
    cursor: wait;
  }
`;

const Head = styled.div`
  touch-action: none;
  cursor: grab;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 8px 2px 10px;

  .now {
    display: flex;
    align-items: center;
    gap: 2px;
    flex-shrink: 0;
  }
  .now svg {
    font-size: 38px;
  }
  .now b {
    font-size: 26px;
    line-height: 1;
  }
  .info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    line-height: 1.3;
  }
  strong {
    font-size: 14px;
    line-height: 1.25;
  }
  small {
    color: var(--muted);
    font-size: 12px;
    font-weight: 500;
  }
  .advice {
    display: flex;
    align-items: center;
    gap: 5px;
    color: ${"var(--text)"};
    font-weight: 600;
    animation: sxAdvice 0.3s ease both;
  }
  .note {
    color: var(--muted);
    line-height: 1.25;
  }
  .advice svg {
    flex-shrink: 0;
    font-size: 15px;
    color: #f59e0b;
  }
  & > button.close {
    display: grid;
    place-items: center;
    align-self: flex-start;
    width: 28px;
    height: 28px;
    flex-shrink: 0;
    padding: 0;
    border-radius: 50%;
    background: var(--soft);
    font-size: 16px;
  }

  @keyframes sxAdvice {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .advice {
      animation: none;
    }
  }

  flex-wrap: wrap;
  flex-shrink: 0;
  /* ряд плиток — під усім іншим, на всю ширину */
  & > div:last-child:not(.now):not(.info) {
    flex: 1 0 100%;
  }

  @media (max-width: 599px) {
    gap: 6px;
    padding: 12px 8px 2px;

    .now svg {
      font-size: 26px;
    }
    .now b {
      font-size: 20px;
    }
    .info {
      font-size: 11px;
    }
    strong {
      font-size: 13px;
    }
    small {
      font-size: 11px;
    }
  }
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 6px;
  margin-top: 4px;

  button {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-width: 120px;
    min-height: 46px;
    padding: 4px 12px;
    border: 1px solid rgba(127, 140, 160, 0.3);
    border-radius: 8px;
    background: var(--soft);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
    font-size: 12px;
    font-weight: 700;
    line-height: 1.2;
    text-align: center;
    transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
  }
  button:hover {
    transform: translateY(-2px);
    border-color: #ffaa00;
    box-shadow: 0 0 12px rgba(255, 170, 0, 0.5);
  }
  button[aria-pressed="true"] {
    border-color: #00c7be;
  }
  button > svg {
    flex-shrink: 0;
    font-size: 18px;
  }

  /* Телефон: плитки ділять ряд порівну */
  @media (max-width: 599px) {
    button {
      flex: 1 1 0;
      min-width: 0;
      padding: 4px 2px;
      font-size: 10.5px;
    }
  }
`;

const Day = styled.div`
  flex-shrink: 0;

  .label {
    position: sticky;
    left: 0;
    z-index: 2;
    display: flex;
    align-items: baseline;
    gap: 5px;
    width: max-content;
    max-width: 100%;
    height: ${DAY_ROW}px;
    padding: 0 8px;
    overflow: hidden;
    white-space: nowrap;
    border-radius: 999px;
    background: #00c7be;
    color: #04201e;
    font-size: 12px;
    font-weight: 800;
  }
  /* на бірюзовому кольорові градуси не читаються */
  .label b {
    color: #04201e !important;
  }
  .label em {
    font-style: normal;
    font-weight: 500;
  }
  &[data-past="true"] .label {
    background: #8793a3;
  }
  .hours {
    display: flex;
    border-left: 1px dashed rgba(127, 127, 127, 0.55);
    margin-left: -1px;
  }
`;

/* Наша фішка — помаранчева, щоб не губилась */
const WalkChip = styled.button`
  && {
    border-color: rgba(255, 170, 0, 0.75);
  }
  && > svg {
    color: #f59e0b;
  }
`;

/* Натяк, на що натискати: висить, поки людина не вибере щось сама */
const Hint = styled.div`
  position: absolute;
  left: 50%;
  bottom: 22px;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 6px;
  width: max-content;
  max-width: calc(100% - 24px);
  box-sizing: border-box;
  padding: 5px 6px 5px 12px;
  border-radius: 16px;
  background: #f59e0b;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
  color: #241400;
  font-weight: 700;
  line-height: 1.25;
  transform: translateX(-50%);
  animation: sxHint 1.4s ease-in-out infinite;

  svg {
    flex-shrink: 0;
    font-size: 17px;
  }
  && button {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 24px;
    height: 24px;
    padding: 0;
    border-radius: 50%;
    background: rgba(36, 20, 0, 0.14);
  }
  @keyframes sxHint {
    50% {
      transform: translateX(-50%) translateY(-6px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Body = styled.div`
  display: flex;
  flex: 1;
  min-height: 0;

  @media (max-width: 599px) {
    flex: 0 0 auto;
  }
`;

/* Підписи рядків: висоти збігаються з рядками колонок */
const Side = styled.div`
  position: relative;
  flex: 0 0 ${(p) => (p.$open ? "96px" : "22px")};
  border-right: 1px solid var(--soft);
  color: var(--muted);
  font-size: 11px;
  line-height: 1.15;
  transition: flex-basis 0.2s ease;

  button {
    position: absolute;
    top: 0;
    right: 2px;
    display: grid;
    place-items: center;
    width: 18px;
    height: ${DAY_ROW}px;
    padding: 0;
    border-radius: 6px;
    background: var(--soft);
  }
  span {
    position: absolute;
    overflow: hidden;
  }
  .curve {
    top: ${DAY_ROW + 4}px;
    left: 6px;
    right: 4px;
    height: 40px;
    font-weight: 700;
  }
  .tick {
    right: 5px;
    transform: translateY(-50%);
    color: var(--text);
    font-weight: 700;
  }
  .row {
    left: 6px;
    right: 2px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .rain {
    top: ${DAY_ROW + 118}px;
    color: #3b9fe8;
  }
  .wind {
    top: ${DAY_ROW + 143}px;
  }
  .dir {
    top: ${DAY_ROW + 162}px;
  }
  .gust {
    top: ${DAY_ROW + 180}px;
    color: #f59e0b;
    font-weight: 700;
  }
`;

const Scroll = styled.div`
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: auto;

  /* Тонка смужка без системних стрілок; на Firefox — його тонка */
  &::-webkit-scrollbar {
    height: 6px;
  }
  &::-webkit-scrollbar-button {
    display: none;
  }
  &::-webkit-scrollbar-thumb {
    border-radius: 999px;
    background: rgba(127, 140, 160, 0.55);
  }
  @supports (-moz-appearance: none) {
    scrollbar-width: thin;
  }

  .track {
    position: relative;
    margin: 0 auto;
  }
  /* Крива лежить поверх колонок у порожній смузі під іконками; натискання проходять крізь неї */
  .track > svg {
    position: absolute;
    top: ${DAY_ROW + 44}px;
    left: 0;
    z-index: 1;
    pointer-events: none;
  }
  line {
    stroke: rgba(127, 140, 160, 0.35);
    stroke-dasharray: 3 4;
  }
  text {
    fill: var(--text);
    font-size: 12px;
    font-weight: 700;
  }
  .columns {
    display: flex;
  }
`;

const Column = styled.button`
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 0 0 ${COL}px;
  width: ${COL}px;
  padding: 2px 0 4px;
  border-radius: 12px;

  && {
    background: ${(p) => (p.$night ? "var(--night)" : "transparent")};
  }
  &&:hover {
    background: var(--soft);
  }
  &&[aria-pressed="true"] {
    background: rgba(0, 199, 190, 0.18);
    box-shadow: inset 0 0 0 1px rgba(0, 199, 190, 0.8);
  }

  &[data-past="true"] > span {
    opacity: 0.45;
    filter: grayscale(1);
  }
  /* Межа «зараз»: ліворуч минуле, праворуч прогноз */
  &&[data-now="true"] {
    border-left: 2px solid #f59e0b;
    border-radius: 0 12px 12px 0;
  }
  .hour {
    height: 15px;
    color: var(--muted);
    font-weight: 600;
  }
  .sky {
    height: 27px;
    font-size: 27px;
  }
  .gap {
    display: block;
    flex-shrink: 0;
  }
  .rain {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    height: 30px;
  }
  .rain i {
    width: 10px;
    border-radius: 5px;
    background: linear-gradient(180deg, #7dd3fc, #2563eb);
  }
  .rain em {
    color: ${"#3b9fe8"};
    font-size: 10px;
    font-style: normal;
    font-weight: 700;
  }
  .wind {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    min-width: 34px;
    height: 20px;
    margin-top: 3px;
    padding: 0 5px;
    border-radius: 999px;
    color: #fff;
    font-weight: 700;
  }
  .dir {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 18px;
  }
  .dir svg {
    font-size: 13px;
  }
  /* Пориви — інші на вигляд, ніж вітер: помаранчеві, без заливки, зі значком */
  .gust {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    gap: 2px;
    height: 18px;
    color: #f59e0b;
    font-size: 11px;
    font-weight: 700;
  }
  .gust svg {
    font-size: 10px;
  }
`;

const Empty = styled.div`
  display: grid;
  place-items: center;
  flex: 1;
  color: var(--muted);

  i {
    width: 28px;
    height: 28px;
    border: 3px solid var(--soft);
    border-top-color: #00c7be;
    border-radius: 50%;
    animation: sxSpin 0.8s linear infinite;
  }
  @keyframes sxSpin {
    to {
      transform: rotate(360deg);
    }
  }
`;

export default StyxiaForecastSheet;
