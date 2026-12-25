import { formatTime } from "../../utils/timeFormat.js";
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FaSun } from "react-icons/fa";
import { BsMoonStarsFill } from "react-icons/bs";
import { FiSunrise, FiSunset } from "react-icons/fi";
import { MdAccessTime, MdFullscreen, MdFullscreenExit, MdPublic } from "react-icons/md";
import * as SunCalc from "suncalc";
import styled from "styled-components";
import localforage from "localforage";
import CityScene from "./CityScene.jsx";
import DecorToggle from "../Modals/DecorToggle.jsx";
import { SheetBackdrop, SheetHeader, sheetPanelAnim, useSheetClose } from "../Modals/sheetModal.jsx";
import { useSceneDecor } from "../../utils/sceneDecor.js";
import { getNow, syncClock } from "../../utils/serverClock.js";
import { TIMEZONES } from "./timezones.js";

import i18n from "../../i18n/i18n.js";
import { dateLocale } from "../../utils/weatherText.js";
const TimezoneMenu = styled.div`
  position: fixed;
  /* Від 5% згори до самого низу екрана — смуга прокрутки вміщується повністю */
  inset: 0;
  --sheet-accent: ${(p) => (p.$light ? "#c46a00" : "#ffb36c")};
  background: ${(p) => (p.$light ? "rgba(248, 250, 252, 0.99)" : "rgba(8, 8, 9, 0.98)")};
  border-radius: 0;
  padding: 0;
  overflow-y: auto;
  z-index: 99999;
  box-shadow: 0 0 60px rgba(0, 0, 0, ${(p) => (p.$light ? 0.35 : 0.9)});
  display: flex;
  flex-direction: column;
  ${sheetPanelAnim}

  /* Видимий скролбар. scrollbar-color з html (App.css) успадковується, і тоді Chrome
     ігнорує ::-webkit-scrollbar — тож задаємо стандартні властивості явно */
  scrollbar-width: auto;
  scrollbar-color: ${(p) => (p.$light ? "#c46a00 rgba(0, 0, 0, 0.08)" : "#ffb36c rgba(255, 255, 255, 0.08)")};

  &::-webkit-scrollbar {
    width: 10px;
  }
  &::-webkit-scrollbar-track {
    background: ${(p) => (p.$light ? "rgba(0, 0, 0, 0.08)" : "rgba(255, 255, 255, 0.08)")};
    border-radius: 10px;
  }
  &::-webkit-scrollbar-thumb {
    background: ${(p) => (p.$light ? "#c46a00" : "#ffb36c")};
    border-radius: 10px;
  }
`;

const TimezoneGrid = styled.div`
  display: grid;
  /* На комп'ютері — 4 в ряд (24 пояси = рівно 6 рядів) */
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  padding: 16px;

  @media (max-width: 1199px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 768px) {
    gap: 10px;
    padding: 12px;
  }

  @media (max-width: 480px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
    padding: 10px;
  }
`;

const TimezoneOption = styled.button`
  position: relative;
  container: tzcard / inline-size;
  /* Свій шар: плашки й підказка (z-index 30+) не налазять на шапку модалки при прокрутці */
  isolation: isolate;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-rows: auto 1fr auto;
  align-items: start;
  min-width: 0;
  min-height: ${(props) => (props.$decor ? "260px" : "130px")};
  padding: 9px;
  color: ${(props) =>
    props.$selected ? (props.$plain ? "#8a4300" : "#ffb36c") : props.$plain ? "#1a1a1a" : "#fff"};
  background: ${(props) =>
    props.$selected
      ? `rgba(255, 179, 108, ${props.$plain ? 0.18 : 0.12})`
      : props.$plain
        ? "#ffffff"
        : "rgba(255, 255, 255, 0.035)"};
  border: 1px solid
    ${(props) =>
      props.$selected ? "#ffb36c" : props.$plain ? "rgba(0, 0, 0, 0.12)" : "rgba(255, 255, 255, 0.12)"};
  border-radius: 10px;
  cursor: pointer;
  text-align: left;
  text-shadow: ${(props) => (props.$plain ? "none" : "0 1px 3px rgba(0, 0, 0, 0.85)")};
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    transform 0.15s ease;

  &:hover,
  &:focus-visible {
    background: rgba(255, 179, 108, 0.14);
    border-color: var(--brand-amber);
    outline: none;
    transform: translateY(-1px);
  }

  /* У дві колонки непарна остання картка тягнеться на всю ширину */
  @media (max-width: 1199px) {
    &:last-child:nth-child(odd) {
      grid-column: 1 / -1;
    }
  }

`;

const TimezoneName = styled.span`
  min-width: 0;
  font-size: 15px;
  line-height: 1.35;
  font-weight: 600;
`;

const TimezoneDetails = styled.span`
  position: relative;
  z-index: 1;
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
`;

// Нижній ряд: годинник, UTC, «на весь екран», фаза — на всю ширину з мінімальними
// проміжками. Завжди один рядок: у вузькій картці плашки й тексти зменшуються.
const CornerRow = styled.span`
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: 10px;
  z-index: 31;
  display: flex;
  align-items: stretch;
  flex-wrap: nowrap;
  gap: 4px;
  pointer-events: none;

  > * {
    flex: 1 1 auto;
    min-width: 0;
    pointer-events: auto;
  }

  /* Вузька картка: менші відступи й іконки */
  @container tzcard (max-width: 400px) {
    gap: 3px;

    > * {
      padding-left: 6px !important;
      padding-right: 6px !important;
    }

    svg {
      font-size: 20px;
    }
  }

  @container tzcard (max-width: 330px) {
    gap: 2px;

    > * {
      padding-left: 5px !important;
      padding-right: 5px !important;
    }

    svg {
      font-size: 17px;
    }
  }
`;

// Кнопка всередині картки-кнопки, тому це span з role="button"
const FullscreenButton = styled.span`
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 8px 9px 7px;
  color: ${(p) => (p.$plain ? "#8a4300" : "#ffcf9d")};
  background: ${(p) => (p.$plain ? "rgba(0, 0, 0, 0.06)" : "rgba(0, 0, 0, 0.55)")};
  border: 1px solid ${(p) => (p.$plain ? "rgba(0, 0, 0, 0.1)" : "rgba(255, 255, 255, 0.14)")};
  border-radius: 10px;
  backdrop-filter: blur(3px);
  font-size: 26px;
  cursor: pointer;

  /* У найвужчій картці підпис переноситься на два рядки, а не ховається */
  @container tzcard (max-width: 330px) {
    > span {
      white-space: normal;
      text-align: center;
    }
  }
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;

  /* Наведення: підкладка лишається темною (не бліда заливка), світлішає лише рамка й текст */
  &:hover,
  &:focus-visible {
    color: ${(p) => (p.$plain ? "#5c2d00" : "#ffb36c")};
    background: ${(p) => (p.$plain ? "rgba(255, 179, 108, 0.22)" : "rgba(0, 0, 0, 0.75)")};
    border-color: var(--brand-amber);
    outline: none;
  }
`;

const SceneFullscreenRoot = styled.div`
  position: fixed;
  inset: 0;
  z-index: 100001;
  overflow: hidden;
  background: #000;
`;

const SceneFullscreenInfo = styled.div`
  position: absolute;
  top: 16px;
  left: 16px;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 14px;
  color: #fff;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 12px;
  backdrop-filter: blur(4px);
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.85);

  b {
    font-size: 20px;
  }

  span {
    color: #ffcf9d;
    font-size: 14px;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
  }
`;

const SceneFullscreenExit = styled.button`
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  color: #fff;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  backdrop-filter: blur(4px);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;

  svg {
    font-size: 22px;
  }

  &:hover,
  &:focus-visible {
    border-color: var(--brand-amber);
    outline: none;
  }
`;

// Плашка UTC у нижньому ряду: глобус і зсув; стоїть посередині порожнього місця
const UtcBadge = styled.span`
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 8px 9px 7px;
  color: ${(p) => (p.$plain ? "#8a4300" : "#ffcf9d")};
  background: ${(p) => (p.$plain ? "rgba(0, 0, 0, 0.06)" : "rgba(0, 0, 0, 0.55)")};
  border: 1px solid ${(p) => (p.$plain ? "rgba(0, 0, 0, 0.1)" : "rgba(255, 255, 255, 0.14)")};
  border-radius: 10px;
  backdrop-filter: blur(3px);
  font-size: 26px;

  > span {
    font-variant-numeric: tabular-nums;
  }
`;

// Плашка годинника — у стилі плашки фази; при нестачі місця стискається першою
const TimeInfo = styled.span`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  min-width: 0;
  padding: 5px 8px;
  color: ${(props) => props.$color};
  background: ${(p) => (p.$plain ? "rgba(0, 0, 0, 0.06)" : "rgba(0, 0, 0, 0.55)")};
  border: 1px solid ${(p) => (p.$plain ? "rgba(0, 0, 0, 0.1)" : "rgba(255, 255, 255, 0.14)")};
  border-radius: 10px;
  backdrop-filter: blur(3px);

`;

const LocalDate = styled.span`
  margin-top: 2px;
  overflow: hidden;
  color: ${(p) => (p.$plain ? "#374151" : "#fff")};
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  text-overflow: ellipsis;

  @container tzcard (max-width: 400px) {
    font-size: 11px;
  }

  @container tzcard (max-width: 330px) {
    font-size: 10px;
  }
`;

const LocalTime = styled.span`
  font-size: 18px;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  white-space: nowrap;

  @container tzcard (max-width: 400px) {
    font-size: 16px;
  }

  @container tzcard (max-width: 330px) {
    font-size: 14px;
  }
`;

const ClockReadout = styled.span`
  display: flex;
  align-items: center;
  gap: 7px;

  @container tzcard (max-width: 400px) {
    gap: 5px;
  }
`;

const AnalogClock = styled.svg`
  flex: 0 0 auto;
  width: 25px;
  height: 25px;

  @container tzcard (max-width: 400px) {
    width: 21px;
    height: 21px;
  }

  @container tzcard (max-width: 330px) {
    width: 18px;
    height: 18px;
  }

  line {
    stroke-linecap: round;
  }
`;

const PhaseIndicator = styled.span`
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 8px 9px 7px;
  color: ${(props) => props.$color};
  font-size: 26px;
  /* Затемнена підкладка, щоб іконку й підпис було видно на будь-якій сцені */
  background: ${(p) => (p.$plain ? "rgba(0, 0, 0, 0.06)" : "rgba(0, 0, 0, 0.55)")};
  border: 1px solid ${(p) => (p.$plain ? "rgba(0, 0, 0, 0.1)" : "rgba(255, 255, 255, 0.14)")};
  border-radius: 10px;
  backdrop-filter: blur(3px);
`;

const PhaseLabel = styled.span`
  max-width: 100%;
  overflow: hidden;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.1;
  white-space: nowrap;
  text-overflow: ellipsis;

  @container tzcard (max-width: 400px) {
    font-size: 11px;
  }

  @container tzcard (max-width: 330px) {
    font-size: 10px;
  }
`;

// Пояснення, що це за місце (напр., Гринвіч для всесвітнього часу)
const PlaceNote = styled.span`
  display: block;
  margin: 4px 0 2px;
  color: #ffcf9d;
`;

const CitiesTooltip = styled.span`
  position: absolute;
  left: 8px;
  right: 8px;
  /* Над нижнім рядом плашок (він завжди в один рядок), щоб не закривати назву */
  bottom: 76px;
  z-index: 30;
  display: block;
  padding: 10px 12px;
  color: #fff;
  background: rgba(18, 18, 18, 0.88);
  border: 1px solid rgba(255, 179, 108, 0.75);
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  white-space: normal;
  pointer-events: none;
  font-size: 12px;
  line-height: 1.6;
  opacity: 0;
  transform: translateY(10px);
  transition:
    opacity 0.25s ease,
    transform 0.25s ease;

  ${TimezoneOption}:hover &,
  ${TimezoneOption}:focus-visible & {
    opacity: 1;
    transform: translateY(0);
  }

  @media (prefers-reduced-motion: reduce) {
    transform: none;
    transition: opacity 0.25s ease;
  }
`;

const CityHighlight = styled.span`
  display: inline-block;
  margin: 2px 4px 2px 0;
  padding: 1px 6px;
  color: #ffcf9d;
  background: rgba(255, 179, 108, 0.12);
  border-radius: 10px;
`;

// «(Ірландія)» поруч із назвою, трохи приглушено
const CountryNote = styled.span`
  opacity: 0.7;
  font-weight: 500;
`;

// Назва країни мовою сайту з ISO-коду (браузер знає їх для всіх мов).
// Один DisplayNames на мову — створювати його для кожного міста дорого.
const regionNames = new Map();
const countryName = (code) => {
  if (!code) return "";
  try {
    const lang = dateLocale();
    if (!regionNames.has(lang)) regionNames.set(lang, new Intl.DisplayNames([lang, "en"], { type: "region" }));
    return regionNames.get(lang).of(code) ?? "";
  } catch {
    return "";
  }
};

// «Ер-Ріяд (Саудівська Аравія)» — для aria-label
const citiesWithCountries = (timezone) =>
  timezone.cities.map((city, i) => {
    const country = countryName(timezone.countries?.[i]);
    return country ? `${city} (${country})` : city;
  });

const formatUtcOffset = (timezone, date) => {
  const zoneName = new Intl.DateTimeFormat("en", {
    timeZone: timezone,
    timeZoneName: "longOffset",
  })
    .formatToParts(date)
    .find((part) => part.type === "timeZoneName")?.value;

  if (!zoneName || zoneName === "GMT") return "UTC+00:00";

  const match = zoneName.match(/^GMT([+-])(\d{1,2})(?::(\d{2}))?$/);
  if (!match) return zoneName.replace(/^GMT/, "UTC");

  const [, sign, hours, minutes = "00"] = match;
  return `UTC${sign}${hours.padStart(2, "0")}:${minutes}`;
};


const getTimezoneInfo = (timezone, now) => {
  try {
    const timeParts = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone: timezone.value,
    }).formatToParts(now);
    const localHour = Number(timeParts.find((part) => part.type === "hour")?.value);
    const localMinute = Number(timeParts.find((part) => part.type === "minute")?.value);
    const timeStr = formatTime(`${String(localHour).padStart(2, "0")}:${String(localMinute).padStart(2, "0")}`);
    // Дата в поясі картки: десь ще 31 жовтня, а десь уже 2 листопада
    const dateStr = new Intl.DateTimeFormat(dateLocale(), {
      weekday: "short",
      day: "numeric",
      month: "long",
      timeZone: timezone.value,
    }).format(now);
    const utcOffset = formatUtcOffset(timezone.value, now);
    const sunTimes = SunCalc.getTimes(now, timezone.lat, timezone.lon);
    const sunrise = sunTimes.sunrise.getTime();
    const sunset = sunTimes.sunset.getTime();
    const currentTime = now.getTime();
    const oneHour = 60 * 60 * 1000;
    let phase;

    if (!Number.isFinite(sunrise) || !Number.isFinite(sunset)) {
      phase = "night";
    } else if (Math.abs(currentTime - sunrise) <= oneHour) {
      phase = "dawn";
    } else if (Math.abs(currentTime - sunset) <= oneHour) {
      phase = "dusk";
    } else if (currentTime > sunrise + oneHour && currentTime < sunset - oneHour) {
      phase = "day";
    } else {
      phase = "night";
    }

    return {
      timeStr,
      dateStr,
      phase,
      utcOffset,
      clockTime: { hour: localHour, minute: localMinute },
    };
  } catch {
    return null;
  }
};

const PHASES = {
  dawn: { get label() { return i18n.t("ui.TimezoneModal.svitanok"); }, color: "#62d6e8", Icon: FiSunrise },
  day: { get label() { return i18n.t("ui.TimezoneModal.den"); }, color: "#ffd54f", Icon: FaSun },
  dusk: { get label() { return i18n.t("ui.TimezoneModal.sutinky"); }, color: "#f080b5", Icon: FiSunset },
  night: { get label() { return i18n.t("ui.TimezoneModal.nich"); }, color: "#90caf9", Icon: BsMoonStarsFill },
};

// На білих картках (світла тема без декору) пастельні кольори фаз не читаються
const PLAIN_PHASE_COLORS = { dawn: "#0e7490", day: "#b45309", dusk: "#be185d", night: "#1d4ed8" };

// Сцена міста на весь екран монітора. Без Fullscreen API (iOS Safari) —
// просто на все вікно. Esc, кнопка чи вихід із повного екрана закривають перегляд.
const SceneFullscreen = ({ timezone, now, onClose }) => {
  const rootRef = useRef(null);
  const onCloseRef = useRef(onClose);
  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const el = rootRef.current;
    let entered = false;
    const onChange = () => {
      if (document.fullscreenElement === el) entered = true;
      else if (entered) onCloseRef.current();
    };
    document.addEventListener("fullscreenchange", onChange);
    el?.requestFullscreen?.().catch(() => {});

    // Перехоплюємо Esc раніше за модалку, щоб він закрив лише перегляд
    const onKeyDown = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onCloseRef.current();
    };
    window.addEventListener("keydown", onKeyDown, true);

    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      window.removeEventListener("keydown", onKeyDown, true);
      if (document.fullscreenElement === el) document.exitFullscreen?.().catch(() => {});
    };
  }, []);

  const info = getTimezoneInfo(timezone, now);

  return createPortal(
    <SceneFullscreenRoot ref={rootRef} role="dialog" aria-modal="true" aria-label={timezone.label}>
      <CityScene timezone={timezone} now={now} />
      <SceneFullscreenInfo>
        <b>
          {timezone.label}
          {timezone.country && <CountryNote> ({countryName(timezone.country)})</CountryNote>}
        </b>
        {info && (
          <span>
            {info.timeStr} · {info.dateStr} · {info.utcOffset}
          </span>
        )}
      </SceneFullscreenInfo>
      <SceneFullscreenExit type="button" onClick={onClose} autoFocus>
        <MdFullscreenExit aria-hidden="true" />
        {i18n.t("ui.TimezoneModal.stsenaVyitYzEkranu")}
      </SceneFullscreenExit>
    </SceneFullscreenRoot>,
    document.body,
  );
};

const TimezoneModal = ({ isOpen, onClose, selectedTimezone, setSelectedTimezone, isDarkMode = true }) => {
  const [now, setNow] = useState(getNow);
  const decorEnabled = useSceneDecor();
  const isLight = !isDarkMode;
  const plain = isLight && !decorEnabled;
  const { closing, requestClose, onPanelAnimationEnd } = useSheetClose(isOpen, onClose);
  const [fullscreenTz, setFullscreenTz] = useState(null);

  useEffect(() => {
    if (!isOpen) setFullscreenTz(null);
  }, [isOpen]);

  // Поки список відкритий — без скролбару сайту (лишається лише скролбар списку)
  useEffect(() => {
    if (!isOpen) return undefined;
    const { documentElement: html, body } = document;
    const prev = [html.style.overflow, body.style.overflow];
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev[0];
      body.style.overflow = prev[1];
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    setNow(getNow());
    syncClock().then(() => setNow(getNow()));
    const intervalId = window.setInterval(() => setNow(getNow()), 60_000);
    return () => window.clearInterval(intervalId);
  }, [isOpen]);

  // Hero перемальовується щосекунди (годинник), а картки достатньо оновлювати
  // раз на хвилину — інакше ререндери 24 сцен смикають анімації.
  const onCloseRef = useRef(requestClose);
  useLayoutEffect(() => {
    onCloseRef.current = requestClose;
  });

  const grid = useMemo(
    () => (
      <TimezoneGrid>
        {TIMEZONES.map((timezone) => {
          const isSelected =
            selectedTimezone === timezone.value ||
            timezone.legacyValues?.includes(selectedTimezone);
          const info = getTimezoneInfo(timezone, now);
          const phase = info ? PHASES[info.phase] : null;
          const PhaseIcon = phase?.Icon;
          const cities = timezone.cities;

          return (
            <TimezoneOption
              key={timezone.value}
              type="button"
              $selected={isSelected}
              $decor={decorEnabled}
              $plain={plain}
              aria-label={`${timezone.label}${timezone.country ? ` (${countryName(timezone.country)})` : ""}${info ? `, ${info.timeStr}, ${info.dateStr}` : ""}${
                info ? `, ${info.utcOffset}` : ""
              }${cities.length ? i18n.t("ui.TimezoneModal.inshiMista", { cities: citiesWithCountries(timezone).join(", ") }) : ""}`}
              onClick={() => {
                setSelectedTimezone(timezone.value);
                localforage.setItem("selected_timezone", timezone.value);
                onCloseRef.current();
              }}
            >
              {/* lift: малюнок над нижнім рядом плашок, щоб земля й Кейт з Доміно не ховалися */}
              {decorEnabled && <CityScene timezone={timezone} now={now} lift={66} />}
              <TimezoneDetails>
                <TimezoneName>
                  {timezone.label}
                  {timezone.country && <CountryNote> ({countryName(timezone.country)})</CountryNote>}
                </TimezoneName>
              </TimezoneDetails>
              <CornerRow>
                {info && phase && PhaseIcon && (
                  <TimeInfo $color={plain ? PLAIN_PHASE_COLORS[info.phase] : phase.color} $plain={plain}>
                    <ClockReadout>
                      <AnalogClock
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        focusable="false"
                      >
                        <circle
                          cx="12"
                          cy="12"
                          r="10.5"
                          fill="rgba(0, 0, 0, 0.2)"
                          stroke="currentColor"
                          strokeWidth="1.4"
                        />
                        <line
                          x1="12"
                          y1="12"
                          x2="12"
                          y2="6"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          transform={`rotate(${(info.clockTime.hour % 12) * 30 + info.clockTime.minute * 0.5} 12 12)`}
                        />
                        <line
                          x1="12"
                          y1="12"
                          x2="12"
                          y2="3.5"
                          stroke="currentColor"
                          strokeWidth="1.3"
                          transform={`rotate(${info.clockTime.minute * 6} 12 12)`}
                        />
                        <circle cx="12" cy="12" r="1.2" fill="currentColor" />
                      </AnalogClock>
                      <LocalTime>{info.timeStr}</LocalTime>
                    </ClockReadout>
                    <LocalDate $plain={plain}>{info.dateStr}</LocalDate>
                  </TimeInfo>
                )}
                {info && (
                  <UtcBadge $plain={plain}>
                    <MdPublic aria-hidden="true" />
                    <PhaseLabel>{info.utcOffset}</PhaseLabel>
                  </UtcBadge>
                )}
                <FullscreenButton
                  role="button"
                  tabIndex={0}
                  $plain={plain}
                  title={i18n.t("ui.TimezoneModal.stsenaNaVesEkran")}
                  aria-label={`${i18n.t("ui.TimezoneModal.stsenaNaVesEkran")}: ${timezone.label}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setFullscreenTz(timezone);
                  }}
                  onKeyDown={(e) => {
                    if (e.key !== "Enter" && e.key !== " ") return;
                    e.preventDefault();
                    e.stopPropagation();
                    setFullscreenTz(timezone);
                  }}
                >
                  <MdFullscreen aria-hidden="true" />
                  <PhaseLabel>{i18n.t("ui.TimezoneModal.stsenaNaVesEkran")}</PhaseLabel>
                </FullscreenButton>
                {info && phase && PhaseIcon && (
                  <PhaseIndicator
                    $color={plain ? PLAIN_PHASE_COLORS[info.phase] : phase.color}
                    $plain={plain}
                  >
                    <PhaseIcon aria-hidden="true" />
                    <PhaseLabel>{phase.label}</PhaseLabel>
                  </PhaseIndicator>
                )}
              </CornerRow>
              <CitiesTooltip aria-hidden="true">
                {i18n.t("ui.TimezoneModal.chasovyiPoias")} {timezone.value}
                {timezone.place && (
                  <>
                    <br />
                    <PlaceNote>{timezone.place}</PlaceNote>
                  </>
                )}
                {cities.length > 0 && (
                  <>
                    <br />
                    {i18n.t("ui.TimezoneModal.inshiMista2")}
                    <br />
                    {cities.map((city, i) => {
                      const country = countryName(timezone.countries?.[i]);
                      return (
                        <CityHighlight key={city}>
                          {city}
                          {country && <CountryNote> ({country})</CountryNote>}
                        </CityHighlight>
                      );
                    })}
                  </>
                )}
              </CitiesTooltip>
            </TimezoneOption>
          );
        })}
      </TimezoneGrid>
    ),
    [now, selectedTimezone, setSelectedTimezone, decorEnabled, plain],
  );

  if (!isOpen) return null;

  const current = TIMEZONES.find(
    (tz) => tz.value === selectedTimezone || tz.legacyValues?.includes(selectedTimezone),
  );
  const subtitle = current ? (
    <>
      <b>{current.label}</b> · {formatUtcOffset(current.value, now)}
    </>
  ) : null;

  return createPortal(
    <>
      <SheetBackdrop $light={isLight} $closing={closing} onClick={requestClose} />
      <TimezoneMenu
        $light={isLight}
        $closing={closing}
        role="dialog"
        aria-modal="true"
        aria-labelledby="timezone-sheet-title"
        onAnimationEnd={onPanelAnimationEnd}
      >
        <SheetHeader
          light={isLight}
          titleId="timezone-sheet-title"
          icon={<MdAccessTime />}
          title={i18n.t("ui.TimezoneModal.chasovyiPoias2")}
          subtitle={subtitle}
          onClose={requestClose}
          closeLabel={i18n.t("ui.TimezoneModal.zakrytySpysokChasovykhPoiasiv")}
          actions={
            <DecorToggle
              label={i18n.t("ui.TimezoneModal.dekor")}
              title={i18n.t("ui.TimezoneModal.maliunkyMistIPohodni")}
              accent="#ffb36c"
              isDarkMode={isDarkMode}
            />
          }
        />
        {grid}
      </TimezoneMenu>
      {fullscreenTz && (
        <SceneFullscreen timezone={fullscreenTz} now={now} onClose={() => setFullscreenTz(null)} />
      )}
    </>,
    document.body,
  );
};

export { TIMEZONES };
export default TimezoneModal;
