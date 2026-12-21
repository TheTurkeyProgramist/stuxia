import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";
import { AnimatePresence, motion } from "framer-motion";
import { useAnimationsDisabled } from "../../utils/animationsPref.js";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { FaPuzzlePiece, FaBolt, FaBoxOpen, FaCopy, FaCheck, FaPlus, FaXmark, FaChevronDown, FaLocationCrosshairs, FaMapLocationDot, FaPenToSquare, FaUsers, FaLanguage, FaFilePen } from "react-icons/fa6";
import { StykhiiaWeather } from "../../../packages/stuxia-widget/src/element.js"; // реєструє <stykhiia-weather>

// Тег для прев'ю. Браузер реєструє тег лише раз: після гарячого оновлення Vite під
// «stykhiia-weather» лишається СТАРИЙ клас без нових функцій. Тоді реєструємо свіжий клас
// під окремим тегом — прев'ю завжди показує актуальний віджет без Ctrl+F5.
const previewTag = (() => {
  if (typeof customElements === "undefined") return "stykhiia-weather";
  if (customElements.get("stykhiia-weather") === StykhiiaWeather) return "stykhiia-weather";
  const tag = `stykhiia-weather-dev-${Date.now().toString(36)}`;
  customElements.define(tag, class extends StykhiiaWeather {});
  return tag;
})();
import { INDICATORS, MAX_CITIES, MAX_DAYS, LANGUAGES } from "../../../packages/stuxia-widget/src/core.js";
import { siteWidgetFetcher } from "./informerFetcher.js";

const InformerMapPicker = lazy(() => import("./InformerMapPicker.jsx"));

// Розділ «Інформер»: покроковий конструктор (як у Синоптика, але без email і з щедрішими лімітами:
// до 7 міст, до 7 днів, усі показники) + живе прев'ю + код у трьох варіантах.

const TEXTS = {
  uk: {
    title: "Інформер погоди для вашого сайту",
    lead: "Безкоштовно, без реклами, трекерів і реєстрації. Налаштуйте вигляд — код і прев'ю оновлюються одразу.",
    steps: ["Населені пункти", "Положення та розмір", "Вміст", "Зовнішній вигляд", "Код"],
    addCity: "Додати місто",
    pickOnMap: "Вибрати на карті",
    tipMode: "Смарт-поради",
    tipOff: "Вимкнено",
    tipSimple: "Прості: 1–2 поради одним рядком",
    tipDetailed: "Докладні, як у Стихії: розділи, гардероб, народні прикмети",
    visitor: "Що може відвідувач",
    langMenu: "Міняти мову інформера (26 мов, вибір запам'ятовується в його браузері)",
    langPacks: "Робити свої мовні пакети: перекласти інформер, скачати файл і завантажити його назад",
    editable: "Відвідувач сам змінює список: прибирає картки, додає місця через поле або карту (запам'ятовується в його браузері)",
    hideMap: "Сховати карту",
    mapHint: "Клацніть на карті: назву підставимо самі, погода буде точно для цієї точки.",
    mapName: "Назва в інформері",
    mapAdd: "Додати",
    mapLoading: "Завантаження карти…",
    cityPh: "Назва міста",
    geo: "Кнопка «Визначити моє місце» (GPS, лише за згодою відвідувача)",
    orient: "Положення інформера",
    horizontal: "Горизонтальне",
    vertical: "Вертикальне",
    sizeAuto: "Адаптивний розмір",
    sizeFixed: "Фіксований розмір",
    lang: "Мова інформера (26 + власні)",
    time: "Формат часу",
    t24: "24 години (15:30)",
    t12: "12 годин (3:30 PM)",
    days: "Прогноз на дні",
    off: "без прогнозу",
    ind: "Показники",
    tip: "Смарт-поради («Парасоля знадобиться близько 15:00»)",
    chart: "Графік на 24 години (температура й опади)",
    uTemp: "Температура",
    uWind: "Вітер",
    uPress: "Тиск",
    font: "Шрифт",
    fontPh: "Назва шрифту (наприклад, Roboto)",
    fontUrl: "Посилання на файл шрифту (woff2 або CSS)",
    fontNote: "Свій шрифт — на вашу відповідальність: переконайтеся, що маєте ліцензію на веб-використання.",
    theme: "Тема",
    auto: "Авто",
    light: "Світла",
    dark: "Темна",
    bg: "Фон",
    color: "Текст",
    accent: "Акцент",
    radius: "Заокруглення",
    preview: "Так це виглядатиме",
    reset: "Скинути налаштування",
    tabScript: "Скрипт (HTML)",
    tabReact: "npm / React",
    tabHook: "Власний UI",
    copy: "Копіювати",
    copied: "Код скопійовано",
    fast: "Швидко: один скрипт",
    fastFor: "Результат за хвилину: WordPress, Tilda, Blogger, Wix, звичайний HTML.",
    fastSteps: ["Налаштуйте вигляд вище й відкрийте крок «Код».", "Вставте код у HTML сторінки там, де має бути погода (у WordPress — блок «Власний HTML»).", "Готово: збірка не потрібна, дані оновлюються самі кожні 15 хвилин."],
    npm: "npm-пакет: повна свобода",
    npmFor: "Для React, Vite, Next.js та будь-яких фреймворків.",
    npmSteps: ["Встановіть пакет: npm i @theturkeystudio/stuxia-widget", "Підключіть компонент <StykhiiaWeather />: параметри — звичайні props.", "Потрібен свій дизайн чи логіка? Хук useStykhiiaWeather віддає лише дані, а властивість fetcher дозволяє підставити власне джерело."],
    npmLink: "на npmjs.com",
    anyCity: "Працює для будь-якого міста світу.",
    formula: "Інформер показує близько 65% можливостей Стихії: графік на 24 години й смарт-поради вже в комплекті, місця можна вибрати на карті, а шари й тривоги карти та архів — ексклюзив Стихії.",
    nonComm: "Безкоштовно, код відкритий (ліцензія MIT). Дані: Open-Meteo.com (CC BY 4.0) — браузер відвідувача бере їх напряму, без посередників і без збору даних. Безкоштовний тариф Open-Meteo — для некомерційних сайтів; магазинам і рекламним сайтам потрібна підписка Open-Meteo. Посилання на джерело й на Стихію в інформері лишаються.",
    humor: "Зібрано індиками-програмістами під керівництвом Діми. Жоден індик не постраждав, лише дедлайни.",
    indNames: { wind: "Вітер", humidity: "Вологість", pressure: "Тиск", rain: "Опади", feels: "Відчувається", uv: "УФ-індекс", cloud: "Хмарність", sun: "Світанок / захід", gust: "Пориви" },
  },
  en: {
    title: "Weather widget for your website",
    lead: "Free, no ads, trackers or sign-up. Tune the look and the code and preview update instantly.",
    steps: ["Places", "Position and size", "Content", "Appearance", "Code"],
    addCity: "Add a city",
    pickOnMap: "Pick on the map",
    tipMode: "Smart tips",
    tipOff: "Off",
    tipSimple: "Simple: 1–2 tips in one line",
    tipDetailed: "Detailed, like on Stykhiia: sections, what to wear, folk signs",
    visitor: "What visitors can do",
    langMenu: "Switch the widget language (26 languages, saved in their browser)",
    langPacks: "Make their own language packs: translate the widget, download the file and upload it back",
    editable: "Visitors edit the list themselves: remove cards, add places by typing or on the map (saved in their browser)",
    hideMap: "Hide the map",
    mapHint: "Click the map: we fill in the name, and the weather is for that exact spot.",
    mapName: "Name in the widget",
    mapAdd: "Add",
    mapLoading: "Loading the map…",
    cityPh: "City name",
    geo: "\"Find my location\" button (GPS, only with the visitor's consent)",
    orient: "Widget position",
    horizontal: "Horizontal",
    vertical: "Vertical",
    sizeAuto: "Adaptive size",
    sizeFixed: "Fixed size",
    lang: "Widget language (26 + your own)",
    time: "Time format",
    t24: "24-hour (15:30)",
    t12: "12-hour (3:30 PM)",
    days: "Forecast days",
    off: "no forecast",
    ind: "Indicators",
    tip: "Smart tips (\"You'll need an umbrella around 3 PM\")",
    chart: "24-hour chart (temperature and rain)",
    uTemp: "Temperature",
    uWind: "Wind",
    uPress: "Pressure",
    font: "Font",
    fontPh: "Font name (e.g. Roboto)",
    fontUrl: "Link to the font file (woff2 or CSS)",
    fontNote: "Using your own font is on you: make sure you hold a web-use licence.",
    theme: "Theme",
    auto: "Auto",
    light: "Light",
    dark: "Dark",
    bg: "Background",
    color: "Text",
    accent: "Accent",
    radius: "Corner radius",
    preview: "Live preview",
    reset: "Reset settings",
    tabScript: "Script (HTML)",
    tabReact: "npm / React",
    tabHook: "Own UI",
    copy: "Copy",
    copied: "Code copied",
    fast: "Quick: one script",
    fastFor: "A result in a minute: WordPress, Tilda, Blogger, Wix, plain HTML.",
    fastSteps: ["Tune the look above and open the \"Code\" step.", "Paste the code into your page's HTML where the weather should appear (in WordPress, use a Custom HTML block).", "Done: no build step, data refreshes itself every 15 minutes."],
    npm: "npm package: full freedom",
    npmFor: "For React, Vite, Next.js and any framework.",
    npmSteps: ["Install the package: npm i @theturkeystudio/stuxia-widget", "Add the <StykhiiaWeather /> component: options are plain props.", "Want your own design or logic? The useStykhiiaWeather hook returns data only, and the fetcher property lets you plug in your own source."],
    npmLink: "on npmjs.com",
    anyCity: "Works for any city in the world.",
    formula: "The widget shows about 65% of what Stykhiia can do: the 24-hour chart and smart tips are included, places can be picked on the map, and map layers, alerts and the archive are Stykhiia exclusives.",
    nonComm: "Free and open source (MIT license). Data: Open-Meteo.com (CC BY 4.0), fetched directly by the visitor's browser, with no middleman and no data collection. Open-Meteo's free tier is for non-commercial sites; shops and ad-driven sites need an Open-Meteo subscription. The source and Stykhiia links stay in the widget.",
    humor: "Built by turkey programmers under the supervision of Dima. No turkeys were harmed, only deadlines.",
    indNames: { wind: "Wind", humidity: "Humidity", pressure: "Pressure", rain: "Precipitation", feels: "Feels like", uv: "UV index", cloud: "Cloud cover", sun: "Sunrise / sunset", gust: "Gusts" },
  },
};

const DEFAULTS = {
  cities: ["Київ", "Львів", "Одеса"],
  geo: false,
  orientation: "horizontal",
  fixed: false,
  width: 850,
  lang: "uk",
  hour12: false,
  days: 0,
  show: ["wind", "humidity", "pressure"],
  tip: true,
  tipMode: "simple",
  chart: true,
  editable: true,
  langMenu: true,
  langPacks: true,
  uTemp: "c",
  uWind: "ms",
  uPress: "hpa",
  font: "",
  fontUrl: "",
  theme: "auto",
  bg: "",
  color: "",
  accent: "#00c2b0",
  radius: 14,
};

const CITY_HINTS = ["Київ", "Львів", "Одеса", "Харків", "Дніпро", "Запоріжжя", "Вінниця", "Івано-Франківськ", "Ужгород", "Чернівці", "Варшава", "Берлін", "Прага", "Париж", "Лондон", "Рим", "Мадрид", "Вашингтон", "Нью-Йорк", "Токіо", "Сідней"];

const Wrap = styled.div`
  margin: 0;
  width: 100%;
  box-sizing: border-box;
  position: relative;
  z-index: 1; /* липкий фон головної малюється поверх непозиційованих блоків */
  padding: 10px 14px 12px;
  border-radius: 14px;
  font-family: var(--font-family);
  color: ${(p) => (p.$isDarkMode ? "#fff" : "#111")};
  background: ${(p) =>
    p.$sticky
      ? p.$isDarkMode ? "rgba(0, 0, 0, 0.6)" : "rgba(255, 255, 255, 0.6)"
      : p.$isDarkMode ? "rgba(0, 0, 0, 0.85)" : "rgba(255, 255, 255, 0.92)"};
  backdrop-filter: ${(p) => (p.$sticky ? "blur(14px)" : "none")};
  -webkit-backdrop-filter: ${(p) => (p.$sticky ? "blur(14px)" : "none")};
  border: 2px solid ${(p) => (p.$isDarkMode ? "rgba(0, 255, 229, 0.45)" : "rgba(0, 0, 0, 0.18)")};
  ${(p) => p.$inModal && "background: transparent; border: none; backdrop-filter: none; padding: 0;"}
`;

const Heading = styled.h2`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 0 0 4px;
  font-size: 17px;
  font-weight: 600;
  text-align: center;

  & > svg {
    color: #00ffe5;
    flex: none;
  }
`;

const Lead = styled.p`
  margin: 0 auto 8px;
  max-width: 720px;
  text-align: center;
  font-size: 13px;
  opacity: 0.85;
`;

const Fine = styled.p`
  margin: 6px 0 0;
  text-align: center;
  font-size: 11.5px;
  opacity: 0.75;
`;

const Builder = styled.div`
  display: grid;
  grid-template-columns: minmax(280px, 380px) minmax(0, 1fr);
  gap: 14px;
  align-items: start;

  @media (max-width: 860px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

const Steps = styled.ol`
  list-style: none;
  margin: 0;
  padding: 0;
  position: relative;
`;

const StepItem = styled.li`
  position: relative;
  padding-left: 34px;
  padding-bottom: 4px;

  &::before {
    content: "";
    position: absolute;
    left: 11px;
    top: 24px;
    bottom: -2px;
    width: 2px;
    background: ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.15)")};
  }
  &:last-child::before {
    display: none;
  }
`;

const StepHead = styled.button`
  display: flex;
  align-items: center;
  width: 100%;
  gap: 8px;
  padding: 2px 0;
  background: none;
  border: none;
  color: inherit;
  font: inherit;
  font-size: 14px;
  font-weight: ${(p) => (p.$open ? 700 : 500)};
  text-align: left;
  cursor: pointer;

  &:hover .num {
    transform: scale(1.12);
  }
  .num {
    transition: background 0.25s ease, color 0.25s ease, transform 0.2s ease, box-shadow 0.25s ease;
    box-shadow: ${(p) => (p.$open ? "0 0 0 4px rgba(0,255,229,0.18), 0 0 14px rgba(0,255,229,0.45)" : "none")};
    position: absolute;
    left: 0;
    top: 0;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    font-weight: 700;
    color: ${(p) => (p.$open ? "#001014" : "inherit")};
    background: ${(p) => (p.$open ? "#00ffe5" : p.$isDarkMode ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.12)")};
  }
  .chev {
    margin-left: auto;
    font-size: 11px;
    opacity: 0.7;
    transition: transform 0.2s ease;
    transform: rotate(${(p) => (p.$open ? 180 : 0)}deg);
  }
`;

const StepBody = styled.div`
  display: grid;
  gap: 7px;
  padding: 6px 0 8px;
  font-size: 13px;
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
`;

const Label = styled.span`
  font-size: 11.5px;
  opacity: 0.75;
  display: block;
  margin-bottom: 2px;
`;

const Field = styled.div`
  min-width: 0;
  flex: 1 1 110px;

  input[type="text"],
  input[type="number"],
  input[type="url"],
  select {
    width: 100%;
    font: inherit;
    font-size: 13px;
    padding: 4px 8px;
    border-radius: 8px;
    border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.3)")};
    color: ${(p) => (p.$isDarkMode ? "#fff" : "#111")};
    background: ${(p) => (p.$isDarkMode ? "#0b1220" : "#fff")};
  }
  /* Нативні option: явні кольори, інакше білий текст на білому */
  select option {
    color: ${(p) => (p.$isDarkMode ? "#fff" : "#111")};
    background: ${(p) => (p.$isDarkMode ? "#0b1220" : "#fff")};
  }
  input[type="range"] {
    width: 100%;
    height: 6px;
    appearance: none;
    border-radius: 999px;
    background: linear-gradient(90deg, #00ffe5 var(--fill, 50%), ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.15)")} var(--fill, 50%));
    cursor: pointer;
  }
  input[type="range"]::-webkit-slider-thumb {
    appearance: none;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #00ffe5;
    box-shadow: 0 0 0 4px rgba(0, 255, 229, 0.2);
    transition: transform 0.15s ease, box-shadow 0.2s ease;
  }
  input[type="range"]::-moz-range-thumb {
    width: 16px;
    height: 16px;
    border: none;
    border-radius: 50%;
    background: #00ffe5;
    box-shadow: 0 0 0 4px rgba(0, 255, 229, 0.2);
  }
  input[type="range"]:hover::-webkit-slider-thumb,
  input[type="range"]:focus-visible::-webkit-slider-thumb {
    transform: scale(1.2);
    box-shadow: 0 0 0 6px rgba(0, 255, 229, 0.25);
  }
`;

const Check = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  cursor: pointer;
  line-height: 1.3;

  /* Перемикач замість галочки */
  input {
    appearance: none;
    flex: none;
    position: relative;
    width: 30px;
    height: 17px;
    margin: 0;
    border-radius: 999px;
    background: rgba(127, 140, 160, 0.45);
    cursor: pointer;
    transition: background 0.2s ease;
  }
  input::after {
    content: "";
    position: absolute;
    top: 2px;
    left: 2px;
    width: 13px;
    height: 13px;
    border-radius: 50%;
    background: #fff;
    transition: transform 0.22s cubic-bezier(0.3, 1.4, 0.5, 1);
  }
  input:checked {
    background: #00c2b0;
  }
  input:checked::after {
    transform: translateX(13px);
  }
  input:focus-visible {
    outline: 2px solid #00ffe5;
    outline-offset: 2px;
  }
  & > svg {
    flex: none;
    color: #00e0c6;
  }
  @media (prefers-reduced-motion: reduce) {
    input,
    input::after {
      transition: none;
    }
  }
`;

const glow = keyframes`
  from { box-shadow: 0 0 0 0 rgba(0, 255, 229, 0.35); }
  to { box-shadow: 0 0 0 10px rgba(0, 255, 229, 0); }
`;

const VisitorBox = styled.div`
  display: grid;
  gap: 7px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid rgba(0, 255, 229, 0.35);
  background: linear-gradient(135deg, rgba(0, 255, 229, 0.08), rgba(0, 120, 255, 0.05));

  h4 {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    font-size: 12.5px;
    letter-spacing: 0.2px;
    color: #7ff5e6;
  }
`;

// Колір: кружечок + код (#00c2b0), клік відкриває системну палітру
const ColorPick = styled.label`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px 4px 4px;
  border-radius: 999px;
  border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.2)")};
  cursor: pointer;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  transition: border-color 0.2s ease, transform 0.15s ease;

  &:hover {
    border-color: #00ffe5;
  }
  &:active {
    transform: scale(0.97);
  }
  .dot {
    position: relative;
    width: 22px;
    height: 22px;
    flex: none;
    border-radius: 50%;
    background: var(--c);
    border: 2px solid rgba(255, 255, 255, 0.85);
    box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.25);
    animation: ${glow} 0.6s ease-out;
  }
  input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
  }
  @media (prefers-reduced-motion: reduce) {
    .dot {
      animation: none;
    }
  }
`;

const Mini = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  font: inherit;
  font-size: 12px;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid currentColor;
  background: transparent;
  color: inherit;
  cursor: pointer;
  opacity: 0.85;
  transition: opacity 0.2s ease, background 0.2s ease, color 0.2s ease, border-color 0.2s ease, transform 0.12s ease;
  &:hover:not(:disabled) {
    opacity: 1;
    border-color: #00ffe5;
    background: rgba(0, 255, 229, 0.12);
  }
  &:active:not(:disabled) {
    transform: scale(0.96);
  }
  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
`;

const Preview = styled.div`
  padding: 10px;
  border-radius: 12px;
  border: 1px dashed ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.3)")};
  background: ${(p) => (p.$theme === "dark" ? "#05080f" : p.$theme === "light" ? "#eef2f7" : "transparent")};
  overflow-x: auto;

  small {
    display: block;
    margin-bottom: 8px;
    font-size: 11px;
    opacity: 0.7;
  }
`;

const Tabs = styled.div`
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
`;

const CodeBox = styled.div`
  position: relative;

  pre {
    margin: 0;
    padding: 8px 40px 8px 10px;
    border-radius: 10px;
    overflow-x: auto;
    max-height: 220px;
    font-size: 11.5px;
    line-height: 1.45;
    background: #0b1220;
    color: #d6e4ff;
    border: 1px solid rgba(255, 255, 255, 0.12);
    white-space: pre;
  }
  button {
    position: absolute;
    top: 6px;
    right: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 7px;
    border: 1px solid rgba(255, 255, 255, 0.25);
    background: rgba(255, 255, 255, 0.08);
    color: #fff;
    cursor: pointer;
  }
  button:hover {
    background: rgba(255, 255, 255, 0.2);
  }
`;

const Cards = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
  margin-top: 12px;

  @media (max-width: 900px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

const Card = styled.article`
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(0,255,229,0.35)" : "rgba(0,0,0,0.2)")};
  background: ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)")};

  h3 {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    font-size: 15px;
    flex-wrap: wrap;

    & > svg {
      color: #ffb36c;
    }
  }
  p {
    margin: 0;
    font-size: 12.5px;
    opacity: 0.85;
  }
  ol {
    margin: 0;
    padding-left: 18px;
    font-size: 12.5px;
    display: grid;
    gap: 2px;
  }
`;

const Badge = styled.a`
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid currentColor;
  opacity: 0.8;
  color: inherit;
  text-decoration: none;
  &:hover { opacity: 1; }
`;

// Callback ref: fetcher виставляється одразу при монтуванні, до першого запиту
// (прев'ю на сайті бере дані напряму з Open-Meteo: на localhost API Стихії ще немає)
const setFetcher = (el) => {
  if (el) el.fetcher = siteWidgetFetcher;
};

const q = (s) => String(s).replace(/["<>&]/g, "");

// Лише відмінне від типових значень — щоб код лишався коротким
const buildAttrs = (c) => {
  const a = [];
  const cities = c.cities.map((x) => x.trim()).filter(Boolean);
  if (cities.length) a.push(["cities", cities.map(q).join("; ")]);
  if (c.geo) a.push(["geo", true]);
  if (c.editable) a.push(["editable", true]);
  if (c.langPacks) a.push(["lang-packs", true]); // уже з меню мов
  else if (c.langMenu) a.push(["lang-menu", true]);
  if (c.orientation !== DEFAULTS.orientation) a.push(["orientation", c.orientation]);
  if (c.fixed) a.push(["width", c.width]);
  if (c.lang !== DEFAULTS.lang) a.push(["lang", c.lang]);
  if (c.hour12) a.push(["hour12", true]);
  if (c.days) a.push(["days", c.days]);
  const show = INDICATORS.filter((i) => c.show.includes(i));
  if (show.join() !== DEFAULTS.show.join()) a.push(["show", show.join(",")]);
  if (c.tip && c.tipMode === "detailed") a.push(["tips", "detailed"]);
  else if (c.tip) a.push(["tip", true]);
  if (c.chart) a.push(["chart", true]);
  if (c.uTemp !== "c") a.push(["units-temp", c.uTemp]);
  if (c.uWind !== "ms") a.push(["units-wind", c.uWind]);
  if (c.uPress !== "hpa") a.push(["units-pressure", c.uPress]);
  if (c.font.trim()) a.push(["font", q(c.font.trim())]);
  if (c.font.trim() && c.fontUrl.trim()) a.push(["font-url", q(c.fontUrl.trim())]);
  if (c.theme !== "auto") a.push(["theme", c.theme]);
  if (c.bg) a.push(["bg", c.bg]);
  if (c.color) a.push(["color", c.color]);
  if (c.accent !== DEFAULTS.accent) a.push(["accent", c.accent]);
  if (c.radius !== DEFAULTS.radius) a.push(["radius", c.radius]);
  return a;
};

const toScript = (attrs) =>
  `<script src="https://stuxia.com/widget.js" async></script>\n<div data-stykhiia-weather${attrs
    .map(([k, v]) => `\n     data-${k}${v === true ? "" : `="${v}"`}`)
    .join("")}></div>`;

const camel = (k) => k.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
const toReact = (attrs) =>
  `import { StykhiiaWeather } from "@theturkeystudio/stuxia-widget/react";\n\n<StykhiiaWeather${attrs
    .map(([k, v]) => {
      const name = camel(k);
      if (v === true) return `\n  ${name}`;
      if (k === "cities") return `\n  cities={${JSON.stringify(String(v).split("; "))}}`;
      if (k === "show") return `\n  show={${JSON.stringify(String(v).split(","))}}`;
      if (typeof v === "number") return `\n  ${name}={${v}}`;
      return `\n  ${name}="${v}"`;
    })
    .join("")}\n/>`;

const toHook = (c) => {
  const city = q(c.cities.find((x) => x.trim()) || "Київ");
  return (
    `import { useStykhiiaWeather } from "@theturkeystudio/stuxia-widget/react";\n\n` +
    `function Umbrella() {\n  const { status, data, tips, fmtTemp } = useStykhiiaWeather({ city: "${city}" });\n` +
    `  if (status !== "ready") return null;\n  return <p>{fmtTemp(data.current.temp)} · {tips.join(" · ")}</p>; // ваш UI, ваші правила\n}`
  );
};

const CopyBox = ({ code, label, copiedText }) => {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setDone(true);
      toast.success(copiedText);
      setTimeout(() => setDone(false), 1500);
    } catch {
      /* буфер недоступний — код видно, можна виділити вручну */
    }
  };
  return (
    <CodeBox>
      <pre tabIndex={0}>{code}</pre>
      <button type="button" onClick={copy} aria-label={label} title={label}>
        {done ? <FaCheck aria-hidden="true" /> : <FaCopy aria-hidden="true" />}
      </button>
    </CodeBox>
  );
};

// tab/onTabChange — керований режим (модалка: кнопки «Швидко і зручно» / «npm» у шапці).
// inModal — без власної рамки й заголовка: їх дає модалка
const InformerSection = ({ isDarkMode = true, isStickyBgMode = false, inModal = false, tab: tabProp, onTabChange }) => {
  const { i18n } = useTranslation();
  const siteLang = (i18n.language || "uk").split("-")[0];
  const tx = siteLang === "uk" ? TEXTS.uk : TEXTS.en;

  const [cfg, setCfg] = useState(() => ({ ...DEFAULTS, lang: LANGUAGES[siteLang] ? siteLang : "en" }));
  const [open, setOpen] = useState(0);
  const [tabState, setTabState] = useState(tabProp || "script");
  const tab = tabProp ?? tabState;
  const setTab = (v) => (onTabChange ? onTabChange(v) : setTabState(v));
  // Обрали спосіб у шапці модалки — одразу показуємо крок «Код»
  const firstTab = useRef(true);
  useEffect(() => {
    if (firstTab.current) {
      firstTab.current = false;
      return;
    }
    setOpen(4);
  }, [tabProp]);
  const [applied, setApplied] = useState(cfg.cities);
  const [mapOpen, setMapOpen] = useState(false);
  const PreviewTag = previewTag;
  const still = useAnimationsDisabled();
  const set = (patch) => setCfg((c) => ({ ...c, ...patch }));

  // Міста в прев'ю оновлюємо з затримкою — щоб не питати геокодер на кожну літеру
  useEffect(() => {
    const id = setTimeout(() => setApplied(cfg.cities), 500);
    return () => clearTimeout(id);
  }, [cfg.cities]);

  const attrs = useMemo(() => buildAttrs(cfg), [cfg]);
  const code = tab === "script" ? toScript(attrs) : tab === "react" ? toReact(attrs) : toHook(cfg);
  const previewCities = applied.map((x) => x.trim()).filter(Boolean).slice(0, MAX_CITIES).join("; ");

  const toggleShow = (id) =>
    set({ show: cfg.show.includes(id) ? cfg.show.filter((x) => x !== id) : [...cfg.show, id] });
  const setCity = (i, value) => set({ cities: cfg.cities.map((c, idx) => (idx === i ? value : c)) });
  // Точка з карти: у перший порожній рядок, інакше — новим рядком (до MAX_CITIES)
  const addPlace = (value) =>
    setCfg((c) => {
      const empty = c.cities.findIndex((x) => !x.trim());
      if (empty >= 0) return { ...c, cities: c.cities.map((x, i) => (i === empty ? value : x)) };
      return c.cities.length < MAX_CITIES ? { ...c, cities: [...c.cities, value] } : c;
    });
  const canAddPlace = cfg.cities.length < MAX_CITIES || cfg.cities.some((x) => !x.trim());

  const step = (i, body) => (
    <StepItem key={i} $isDarkMode={isDarkMode}>
      <StepHead type="button" $open={open === i} $isDarkMode={isDarkMode} aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
        <span className="num">{i + 1}</span>
        {tx.steps[i]}
        <FaChevronDown className="chev" aria-hidden="true" />
      </StepHead>
      <AnimatePresence initial={false}>
        {open === i && (
          <motion.div
            key="body"
            initial={still ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={still ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.26, ease: [0.2, 0.8, 0.2, 1] }}
            style={{ overflow: "hidden" }}
          >
            <StepBody>{body}</StepBody>
          </motion.div>
        )}
      </AnimatePresence>
    </StepItem>
  );

  const sel = (value, onChange, options) => (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(([v, label]) => (
        <option key={v} value={v}>
          {label}
        </option>
      ))}
    </select>
  );

  return (
    <Wrap $isDarkMode={isDarkMode} $sticky={isStickyBgMode} $inModal={inModal} role="region" aria-label={tx.title}>
      {!inModal && (
        <Heading>
          <FaPuzzlePiece aria-hidden="true" />
          {tx.title}
        </Heading>
      )}
      <Lead>{tx.lead}</Lead>

      <Builder>
        <Steps>
          {step(
            0,
            <>
              {cfg.cities.map((city, i) => (
                <Row key={i}>
                  <Field $isDarkMode={isDarkMode}>
                    <input
                      type="text"
                      value={city}
                      maxLength={60}
                      list="informer-cities"
                      placeholder={tx.cityPh}
                      aria-label={`${tx.cityPh} ${i + 1}`}
                      onChange={(e) => setCity(i, e.target.value)}
                    />
                  </Field>
                  <Mini type="button" disabled={cfg.cities.length <= 1} aria-label="×" onClick={() => set({ cities: cfg.cities.filter((_, idx) => idx !== i) })}>
                    <FaXmark aria-hidden="true" />
                  </Mini>
                </Row>
              ))}
              <datalist id="informer-cities">
                {CITY_HINTS.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <Row>
                <Mini type="button" disabled={cfg.cities.length >= MAX_CITIES} onClick={() => set({ cities: [...cfg.cities, ""] })}>
                  <FaPlus aria-hidden="true" /> {tx.addCity} ({cfg.cities.length}/{MAX_CITIES})
                </Mini>
                <Mini type="button" aria-expanded={mapOpen} onClick={() => setMapOpen((v) => !v)}>
                  <FaMapLocationDot aria-hidden="true" /> {mapOpen ? tx.hideMap : tx.pickOnMap}
                </Mini>
              </Row>
              <AnimatePresence initial={false}>
                {mapOpen && (
                  <motion.div
                    key="map"
                    initial={still ? false : { opacity: 0, y: -8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={still ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -8, scale: 0.98 }}
                    transition={{ duration: 0.25 }}
                  >
                    <Suspense fallback={<Fine style={{ textAlign: "left", margin: 0 }}>{tx.mapLoading}</Fine>}>
                      <InformerMapPicker isDarkMode={isDarkMode} lang={siteLang} canAdd={canAddPlace} onPick={addPlace} texts={tx} />
                    </Suspense>
                  </motion.div>
                )}
              </AnimatePresence>
              <VisitorBox>
                <h4>
                  <FaUsers aria-hidden="true" /> {tx.visitor}
                </h4>
                <Check>
                  <input type="checkbox" checked={cfg.editable} onChange={(e) => set({ editable: e.target.checked })} />
                  <FaPenToSquare aria-hidden="true" /> {tx.editable}
                </Check>
                <Check>
                  <input type="checkbox" checked={cfg.langMenu || cfg.langPacks} onChange={(e) => set(e.target.checked ? { langMenu: true } : { langMenu: false, langPacks: false })} />
                  <FaLanguage aria-hidden="true" /> {tx.langMenu}
                </Check>
                <Check>
                  <input type="checkbox" checked={cfg.langPacks} onChange={(e) => set(e.target.checked ? { langPacks: true, langMenu: true } : { langPacks: false })} />
                  <FaFilePen aria-hidden="true" /> {tx.langPacks}
                </Check>
                <Check>
                  <input type="checkbox" checked={cfg.geo} onChange={(e) => set({ geo: e.target.checked })} />
                  <FaLocationCrosshairs aria-hidden="true" /> {tx.geo}
                </Check>
              </VisitorBox>
              <Fine style={{ textAlign: "left", margin: 0 }}>{tx.anyCity}</Fine>
            </>,
          )}
          {step(
            1,
            <>
              <Field $isDarkMode={isDarkMode}>
                <Label>{tx.orient}</Label>
                {sel(cfg.orientation, (v) => set({ orientation: v }), [["horizontal", tx.horizontal], ["vertical", tx.vertical]])}
              </Field>
              <Row>
                <Check>
                  <input type="radio" name="inf-size" checked={!cfg.fixed} onChange={() => set({ fixed: false })} />
                  {tx.sizeAuto}
                </Check>
                <Check>
                  <input type="radio" name="inf-size" checked={cfg.fixed} onChange={() => set({ fixed: true })} />
                  {tx.sizeFixed}
                </Check>
              </Row>
              {cfg.fixed && (
                <Row>
                  <Field $isDarkMode={isDarkMode} style={{ flex: "3 1 140px" }}>
                    <input type="range" min={300} max={1750} step={10} value={cfg.width} style={{ "--fill": `${((cfg.width - 300) / 1450) * 100}%` }} aria-label={tx.sizeFixed} onChange={(e) => set({ width: Number(e.target.value) })} />
                  </Field>
                  <Field $isDarkMode={isDarkMode} style={{ flex: "1 1 70px", maxWidth: 90 }}>
                    <input
                      type="number"
                      min={300}
                      max={1750}
                      value={cfg.width}
                      aria-label="px"
                      onChange={(e) => set({ width: Math.max(300, Math.min(1750, Number(e.target.value) || 300)) })}
                    />
                  </Field>
                  <span>px</span>
                </Row>
              )}
            </>,
          )}
          {step(
            2,
            <>
              <Row>
                <Field $isDarkMode={isDarkMode}>
                  <Label>{tx.lang}</Label>
                  {sel(cfg.lang, (v) => set({ lang: v }), Object.entries(LANGUAGES))}
                </Field>
                <Field $isDarkMode={isDarkMode}>
                  <Label>{tx.time}</Label>
                  {sel(cfg.hour12 ? "12" : "24", (v) => set({ hour12: v === "12" }), [["24", tx.t24], ["12", tx.t12]])}
                </Field>
              </Row>
              <div>
                <Label>{tx.ind}</Label>
                <Row style={{ gap: "4px 12px" }}>
                  {INDICATORS.map((id) => (
                    <Check key={id}>
                      <input type="checkbox" checked={cfg.show.includes(id)} onChange={() => toggleShow(id)} />
                      {tx.indNames[id]}
                    </Check>
                  ))}
                </Row>
              </div>
              <Field $isDarkMode={isDarkMode}>
                <Label>{tx.days}</Label>
                {sel(String(cfg.days), (v) => set({ days: Number(v) }), [
                  ["0", tx.off],
                  ...Array.from({ length: MAX_DAYS }, (_, i) => [String(i + 1), String(i + 1)]),
                ])}
              </Field>
              <Field $isDarkMode={isDarkMode}>
                <Label>{tx.tipMode}</Label>
                {sel(cfg.tip ? cfg.tipMode : "off", (v) => set(v === "off" ? { tip: false } : { tip: true, tipMode: v }), [
                  ["off", tx.tipOff],
                  ["simple", tx.tipSimple],
                  ["detailed", tx.tipDetailed],
                ])}
              </Field>
              <Check>
                <input type="checkbox" checked={cfg.chart} onChange={(e) => set({ chart: e.target.checked })} />
                {tx.chart}
              </Check>
              <Row>
                <Field $isDarkMode={isDarkMode}>
                  <Label>{tx.uTemp}</Label>
                  {sel(cfg.uTemp, (v) => set({ uTemp: v }), [["c", "°C"], ["f", "°F"]])}
                </Field>
                <Field $isDarkMode={isDarkMode}>
                  <Label>{tx.uWind}</Label>
                  {sel(cfg.uWind, (v) => set({ uWind: v }), [["ms", "м/с · m/s"], ["kmh", "км/год · km/h"], ["mph", "mph"], ["kn", "kn"]])}
                </Field>
                <Field $isDarkMode={isDarkMode}>
                  <Label>{tx.uPress}</Label>
                  {sel(cfg.uPress, (v) => set({ uPress: v }), [["hpa", "гПа · hPa"], ["mmhg", "мм рт. ст. · mmHg"], ["inhg", "inHg"]])}
                </Field>
              </Row>
            </>,
          )}
          {step(
            3,
            <>
              <Field $isDarkMode={isDarkMode}>
                <Label>{tx.theme}</Label>
                {sel(cfg.theme, (v) => set({ theme: v }), [["auto", tx.auto], ["light", tx.light], ["dark", tx.dark]])}
              </Field>
              <Row>
                <Field $isDarkMode={isDarkMode}>
                  <Label>{tx.bg}</Label>
                  <ColorPick $isDarkMode={isDarkMode} style={{ "--c": cfg.bg || (cfg.theme === "dark" ? "#0b1220" : "#ffffff") }}>
                    <span className="dot">
                      <input type="color" value={cfg.bg || (cfg.theme === "dark" ? "#0b1220" : "#ffffff")} aria-label={tx.bg} onChange={(e) => set({ bg: e.target.value })} />
                    </span>
                    {String(cfg.bg || (cfg.theme === "dark" ? "#0b1220" : "#ffffff")).toUpperCase()}
                  </ColorPick>
                </Field>
                <Field $isDarkMode={isDarkMode}>
                  <Label>{tx.color}</Label>
                  <ColorPick $isDarkMode={isDarkMode} style={{ "--c": cfg.color || (cfg.theme === "dark" ? "#f1f5fb" : "#14213d") }}>
                    <span className="dot">
                      <input type="color" value={cfg.color || (cfg.theme === "dark" ? "#f1f5fb" : "#14213d")} aria-label={tx.color} onChange={(e) => set({ color: e.target.value })} />
                    </span>
                    {String(cfg.color || (cfg.theme === "dark" ? "#f1f5fb" : "#14213d")).toUpperCase()}
                  </ColorPick>
                </Field>
                <Field $isDarkMode={isDarkMode}>
                  <Label>{tx.accent}</Label>
                  <ColorPick $isDarkMode={isDarkMode} style={{ "--c": cfg.accent }}>
                    <span className="dot">
                      <input type="color" value={cfg.accent} aria-label={tx.accent} onChange={(e) => set({ accent: e.target.value })} />
                    </span>
                    {String(cfg.accent).toUpperCase()}
                  </ColorPick>
                </Field>
              </Row>
              <Field $isDarkMode={isDarkMode}>
                <Label>
                  {tx.radius}: {cfg.radius}px
                </Label>
                <input type="range" min={0} max={28} value={cfg.radius} style={{ "--fill": `${(cfg.radius / 28) * 100}%` }} onChange={(e) => set({ radius: Number(e.target.value) })} />
              </Field>
              <Field $isDarkMode={isDarkMode}>
                <Label>{tx.font}</Label>
                <input type="text" value={cfg.font} placeholder={tx.fontPh} maxLength={60} onChange={(e) => set({ font: e.target.value })} />
              </Field>
              {cfg.font.trim() && (
                <Field $isDarkMode={isDarkMode}>
                  <Label>{tx.fontUrl}</Label>
                  <input type="url" value={cfg.fontUrl} placeholder="https://…/font.woff2" onChange={(e) => set({ fontUrl: e.target.value })} />
                  <Fine style={{ textAlign: "left" }}>{tx.fontNote}</Fine>
                </Field>
              )}
            </>,
          )}
          {step(
            4,
            <>
              <Tabs>
                {[["script", tx.tabScript], ["react", tx.tabReact], ["hook", tx.tabHook]].map(([id, label]) => (
                  <Mini key={id} type="button" style={{ opacity: tab === id ? 1 : 0.6, fontWeight: tab === id ? 700 : 400 }} onClick={() => setTab(id)}>
                    {label}
                  </Mini>
                ))}
              </Tabs>
              <CopyBox code={code} label={tx.copy} copiedText={tx.copied} />
              <Row>
                <Mini type="button" onClick={() => setCfg({ ...DEFAULTS, lang: LANGUAGES[siteLang] ? siteLang : "en" })}>
                  {tx.reset}
                </Mini>
              </Row>
            </>,
          )}
        </Steps>

        <Preview $isDarkMode={isDarkMode} $theme={cfg.theme}>
          <small>{tx.preview}</small>
          <PreviewTag
            ref={setFetcher}
            cities={previewCities || "Київ"}
            geo={cfg.geo ? "" : undefined}
            orientation={cfg.orientation}
            width={cfg.fixed ? String(cfg.width) : undefined}
            lang={cfg.lang}
            locale-url="/widget-locales/{lang}.json"
            hour12={cfg.hour12 ? "" : undefined}
            days={String(cfg.days)}
            show={cfg.show.join(",")}
            tip={cfg.tip ? "" : undefined}
            tips={cfg.tip && cfg.tipMode === "detailed" ? "detailed" : undefined}
            chart={cfg.chart ? "" : undefined}
            editable={cfg.editable ? "" : undefined}
            lang-menu={cfg.langMenu || cfg.langPacks ? "" : undefined}
            lang-packs={cfg.langPacks ? "" : undefined}
            units-temp={cfg.uTemp}
            units-wind={cfg.uWind}
            units-pressure={cfg.uPress}
            font={cfg.font.trim() || undefined}
            font-url={cfg.font.trim() && cfg.fontUrl.trim() ? cfg.fontUrl.trim() : undefined}
            theme={cfg.theme}
            bg={cfg.bg || undefined}
            color={cfg.color || undefined}
            accent={cfg.accent}
            radius={String(cfg.radius)}
          />
        </Preview>
      </Builder>

      <Cards>
        <Card $isDarkMode={isDarkMode}>
          <h3>
            <FaBolt aria-hidden="true" />
            {tx.fast}
          </h3>
          <p>{tx.fastFor}</p>
          <ol>
            {tx.fastSteps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </Card>
        <Card $isDarkMode={isDarkMode}>
          <h3>
            <FaBoxOpen aria-hidden="true" />
            {tx.npm}
            <Badge href="https://www.npmjs.com/package/@theturkeystudio/stuxia-widget" target="_blank" rel="noopener noreferrer">{tx.npmLink}</Badge>
          </h3>
          <p>{tx.npmFor}</p>
          <ol>
            {tx.npmSteps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </Card>
      </Cards>
      <Fine>{tx.formula}</Fine>
      <Fine>{tx.nonComm}</Fine>
      <Fine>
        <span aria-hidden="true">{"\u{1F983}"}</span> {tx.humor}
      </Fine>
    </Wrap>
  );
};

export default InformerSection;
