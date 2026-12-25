import React, { useState, useMemo, useRef, useEffect, useCallback, lazy, Suspense } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import styled, { keyframes, css, StyleSheetManager } from "styled-components";
import { FaKeyboard, FaCloudSun, FaWind, FaBell, FaPencilAlt, FaLeaf, FaPlane, FaGlobe, FaMapMarkedAlt, FaRocket, FaSatelliteDish, FaBolt, FaLock, FaFilm, FaTv, FaCode, FaBrain, FaWikipediaW, FaLanguage } from "react-icons/fa";
import { FiCheck, FiEdit2, FiPlay, FiPlus, FiSearch, FiSettings, FiX } from "react-icons/fi";
import { Tooltip } from "../Tooltip/Tooltip";
import { MdDragIndicator, MdVolumeUp, MdMap, MdPlace, MdPushPin, MdDeleteOutline, MdFullscreen, MdPublic } from "react-icons/md";
import { Reorder, motion, useDragControls, AnimatePresence } from "framer-motion";
import { riseIn, popIn, fade, overlayMotion, panelMotion } from "./mapMotion.js";
import climate from "../../media/third-party/services/ventusky-map.webp";
import localforage from "localforage";
import { markSourcesChanged, SOURCES_SYNCED_EVENT } from "../../utils/sourcesSync";
import { MAX_CUSTOM_FRAMES } from "../../utils/ownLimits";
import { BsFillPinAngleFill } from "react-icons/bs";
import { FaMapLocationDot } from "react-icons/fa6";
import { LuFullscreen } from "react-icons/lu";
import { CgMiniPlayer } from "react-icons/cg";
import { GiLockedChest } from "react-icons/gi";
import turkey from "../../media/characters/kate-and-domino-medium.webm";
import turkeyStill from "../../media/characters/kate-and-domino-still.webp";
import { canPlayAlphaWebm } from "../../utils/alphaVideo.js";
import { useTurkeyScene } from "../../utils/turkeyScene.js";
import toast, { Toaster } from "react-hot-toast";
// Обкладинки карток показуються ~170–240 px — збираємо копії шириною 360 px (оригінали ~1400 px)
import coverVentusky from "../../media/third-party/services/ventusky.webp?w=180;360&format=webp&quality=62&as=srcset";
import coverWindy from "../../media/third-party/services/windy.webp?w=180;360&format=webp&quality=62&as=srcset";
import coverAlerts from "../../media/third-party/services/air-alerts.webp?w=180;360&format=webp&quality=62&as=srcset";
import coverAirTargets from "../../media/third-party/services/air-targets.webp?w=180;360&format=webp&quality=62&as=srcset";
import coverExcalidraw from "../../media/third-party/services/excalidraw.webp?w=180;360&format=webp&quality=62&as=srcset";
import coverSaveEcoBot from "../../media/third-party/services/saveecobot.webp?w=180;360&format=webp&quality=62&as=srcset";
import coverAirTraffic from "../../media/third-party/services/air-traffic.webp?w=180;360&format=webp&quality=62&as=srcset";
import coverDeepState from "../../media/third-party/services/deepstate.webp?w=180;360&format=webp&quality=62&as=srcset";
import coverStyxia from "../../media/covers/styxia-map.webp?w=180;360&format=webp&quality=62&as=srcset";
import coverTrivogaOnline from "../../media/third-party/services/trivoga-online.webp?w=180;360&format=webp&quality=62&as=srcset";
import coverBlitzortung from "../../media/third-party/services/blitzortung.webp?w=180;360&format=webp&quality=62&as=srcset";
import coverCinema from "../../media/third-party/services/internet-archive.webp?w=180;360&format=webp&quality=62&as=srcset";
import coverLifecellTv from "../../media/third-party/services/lifecell-tv.webp?w=180;360&format=webp&quality=62&as=srcset";
import coverSweetTv from "../../media/third-party/services/sweet-tv.webp?w=180;360&format=webp&quality=62&as=srcset";
import coverGameBlockly from "../../media/third-party/services/blockly-games.webp?w=180;360&format=webp&quality=62&as=srcset";
import coverGameOffline from "../../media/covers/mind-trainer.webp?w=180;360&format=webp&quality=62&as=srcset";
import { usePageActive } from "../../utils/pageActivity.js";
import FunTicker from "./FunTicker";
import OfflineGames from "./OfflineGames";
import { SourceFlags, FlagsLegend, useFlagLabel } from "./SourceFlags";
import { useGameLimit, formatGameTime } from "./gameLimit.js";
import { START_MAP_PICK_EVENT, takePendingMapPick, reportMapPick } from "../Hero/heroEvents.js";
// «Карта Стихії» — власна карта, окремим чанком (дані оновлює .github/workflows/cloudflare.yml)
const StyxiaMap = lazy(() => import("./StyxiaMap"));
import SourceDock from "./SourceDock.jsx";
import { BIRTHDAY_ON_MAP_KEY } from "../../utils/birthdays.js";
import { usePrefValue } from "../../utils/betaFeatures";
import { lazyWithRetry } from "../../utils/lazyWithRetry.js";
// Ctrl + Alt + M: Активувати/деактивувати мапу
// Ctrl + Alt + F: Відкрити на весь екран
// Ctrl + Alt + P: Відкрити/закрити міні-плеєр
// Ctrl + Alt + S: Наступне джерело карти
// Ctrl + Alt + O: Закріпити/відкріпити локацію
// Ctrl + Alt + K: Відкрити/закрити налаштування
// (Ctrl + Shift + ... не використовуємо: Ctrl+Shift+W закриває вікно браузера, M/P/K зайняті Chrome/Firefox)
// Шапка карти на телефоні: одна смуга, прикріплена до верху мапи — назва зліва, налаштування справа.
// position + z-index: смуга завжди над сусідніми шарами, назва не ховається під ними.
const MobileHeader = styled.div`
  position: relative;
  z-index: 11;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 5px 5px 5px 10px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-bottom: none;
  border-radius: 10px 10px 0 0;
  background: ${(p) => (p.$isDarkMode ? "rgba(15, 16, 22, 0.92)" : "rgba(255, 255, 255, 0.92)")};
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);

  /* На вузькому екрані довгі назви обрізаються трикрапкою, а не виходять за край */
  strong,
  h2 > span > span {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  button > span {
    min-width: 0;
  }
`;

const AihelpTitle = styled.h2`
  display: flex;
  align-items: center;
  min-width: 0;
  margin: 0;
  line-height: 1.25;
  font-size: 15px;
  font-family: var(--font-family);
  font-weight: 700;
  color: ${(props) => (props.$isDarkMode ? "#ffffff" : "#111111")};
`;
/* Іконка над назвою мапи (телефон), від планшета — зліва від тексту */
const MapTitleContent = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;

  & > svg {
    flex-shrink: 0;
    font-size: 16px;
    color: var(--brand-cyan);
  }
`;
// Привітання з днем народження — лише якщо ввімкнули в «Контактах»
const BirthdayBanner = lazyWithRetry(() => import("./BirthdayBanner.jsx"));
const OuterContainer = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
`;
const MapWrapper = styled.div`
  position: relative;
  width: 100%;
  z-index: 10;
  max-width: 1200px;
  aspect-ratio: 16 / 6.6;
  min-height: 560px;
  margin: 0 auto;
  border-radius: ${(props) => (props.$isFullscreen ? "0" : "8px")};
  overflow: hidden;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
  border: ${(props) =>
    props.$isFullscreen ? "none" : "1px solid rgba(255, 255, 255, 0.15)"};
  transition:
    border-color 0.3s ease,
    box-shadow 0.3s ease;
  &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: -1;
    background-image: url(${climate});
    background-size: cover;
    background-position: center;
    opacity: 0.89;
  }
`;


const KeyboardShortcut = styled.kbd`
  display: ${(props) => (props.$visible ? "inline-flex" : "none")};
  align-items: center;
  margin-left: auto;
  padding: 2px 7px;
  border: 1px solid rgba(255, 184, 108, 0.3);
  border-bottom-width: 2px;
  border-radius: 5px;
  background: rgba(255, 140, 0, 0.08);
  color: rgba(255, 200, 130, 0.85);
  font-size: 9.5px;
  font-family: ui-monospace, monospace;
  letter-spacing: 0.03em;
  white-space: nowrap;
  pointer-events: none;
  flex-shrink: 0;
`;

const MobileSettingsButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-height: 38px;
  text-align: center;
  line-height: 1.25;
  font-family: var(--font-family);
  padding: 3px 6px;
  border: 1px solid ${(p) => p.$isDarkMode ? "rgba(255, 179, 108, 0.55)" : "rgba(200, 100, 0, 0.5)"};
  border-radius: 10px;
  background: ${(p) => p.$isDarkMode
    ? "linear-gradient(135deg, rgba(20, 14, 6, 0.92), rgba(30, 20, 8, 0.88))"
    : "linear-gradient(135deg, rgba(255, 248, 235, 0.97), rgba(255, 235, 200, 0.97))"};
  color: ${(p) => p.$isDarkMode ? "#ffb36c" : "#8a4300"};
  cursor: pointer;
  z-index: 100;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.02em;
  box-shadow: 0 4px 20px rgba(255, 140, 0, 0.12), 0 1px 0 rgba(255,255,255,0.04) inset;
  transition: all 0.2s ease;
  &:hover {
    border-color: ${(p) => p.$isDarkMode ? "rgba(255, 179, 108, 0.9)" : "rgba(200, 100, 0, 0.8)"};
    box-shadow: 0 4px 24px rgba(255, 140, 0, 0.25);
  }
`;

const MobileSettingsOverlay = styled.div`
  display: flex;
  position: absolute;
  inset: 0;
  bottom: ${(p) => p.$bottomInset || 0}px;
  z-index: 30;
  /* $stack: панель зверху, під нею рядок із жартами/фактами на все вільне місце */
  flex-direction: ${(p) => (p.$stack ? "column" : "row")};
  align-items: ${(p) => (p.$stack ? "center" : "flex-start")};
  justify-content: ${(p) => (p.$stack ? "flex-start" : "center")};
  background: ${(p) => p.$isDarkMode ? "rgba(2, 5, 12, 0.55)" : "rgba(0, 0, 0, 0.3)"};
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
`;

// Помітна смужка прокрутки: насичений помаранчевий повзунок на ледь видимій доріжці
const PanelScrollbar = css`
  scrollbar-width: thin;
  scrollbar-color: ${(p) => p.$isDarkMode
    ? "rgba(255, 166, 77, 0.85) rgba(255, 255, 255, 0.06)"
    : "rgba(217, 101, 0, 0.75) rgba(0, 0, 0, 0.06)"};
  &::-webkit-scrollbar { width: 8px; }
  &::-webkit-scrollbar-track {
    background: ${(p) => (p.$isDarkMode ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.06)")};
    border-radius: 8px;
  }
  &::-webkit-scrollbar-thumb {
    background: ${(p) => (p.$isDarkMode ? "rgba(255, 166, 77, 0.85)" : "rgba(217, 101, 0, 0.75)")};
    border-radius: 8px;
    border: 1px solid transparent;
    background-clip: padding-box;
  }
  &::-webkit-scrollbar-thumb:hover {
    background: ${(p) => (p.$isDarkMode ? "#ffb347" : "#b85400")};
    background-clip: padding-box;
  }
`;

// Декор фону панелі налаштувань: глобус із меридіанами, топографічні ізолінії з пунктирним
// «маршрутом», крапкова сітка і два м'які світіння. Лише CSS-фон — без DOM і без анімацій
const svgBg = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
const decorGlobe = (stroke) => svgBg(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200' fill='none' stroke='${stroke}' stroke-width='0.8'>` +
  "<circle cx='100' cy='100' r='96'/>" +
  "<ellipse cx='100' cy='100' rx='66' ry='96'/>" +
  "<ellipse cx='100' cy='100' rx='32' ry='96'/>" +
  "<path d='M100 4V196M4 100H196M14 58H186M14 142H186M41 24H159M41 176H159'/>" +
  "</svg>",
);
const decorContours = (stroke, route) => svgBg(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 260 220' fill='none' stroke='${stroke}' stroke-width='0.9'>` +
  "<path d='M40 110c20-46 104-58 140-24s12 82-46 92-114-22-94-68z'/>" +
  "<path d='M64 110c15-32 76-40 100-17s8 56-32 63-82-15-68-46z'/>" +
  "<path d='M88 110c9-18 44-23 58-9s4 32-18 36-48-9-40-27z'/>" +
  "<path d='M108 110c4-8 20-10 26-4s2 14-8 16-21-4-18-12z'/>" +
  `<path d='M6 206Q110 40 254 70' stroke='${route}' stroke-width='1.2' stroke-dasharray='4 7'/>` +
  `<circle cx='254' cy='70' r='3' fill='${route}' stroke='none'/>` +
  "</svg>",
);

const MobileSettingsPanel = styled.div`
  width: min(100%, 1200px);
  max-height: calc(100% - 8px);
  overflow-y: auto;
  padding: 0 10px 16px;
  background-color: ${(p) => (p.$isDarkMode ? "rgb(12, 18, 34)" : "rgb(255, 249, 238)")};
  background-image: ${(p) => p.$isDarkMode
    ? `${decorGlobe("rgba(255,179,108,0.16)")},
       ${decorContours("rgba(120,170,255,0.13)", "rgba(255,166,77,0.45)")},
       radial-gradient(circle at 100% 100%, rgba(255,140,40,0.16), transparent 42%),
       radial-gradient(circle at 0% 0%, rgba(60,130,255,0.2), transparent 45%),
       radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1.3px),
       linear-gradient(170deg, rgba(10,16,30,0.97) 0%, rgba(15,22,40,0.97) 60%, rgba(18,14,8,0.97) 100%)`
    : `${decorGlobe("rgba(180,80,0,0.16)")},
       ${decorContours("rgba(40,90,180,0.14)", "rgba(217,101,0,0.5)")},
       radial-gradient(circle at 100% 100%, rgba(255,150,50,0.2), transparent 42%),
       radial-gradient(circle at 0% 0%, rgba(80,150,255,0.14), transparent 45%),
       radial-gradient(rgba(120,60,0,0.09) 1px, transparent 1.3px),
       linear-gradient(170deg, rgba(255,252,245,0.99) 0%, rgba(255,248,235,0.99) 60%, rgba(255,243,220,0.99) 100%)`};
  background-repeat: no-repeat, no-repeat, no-repeat, no-repeat, repeat, no-repeat;
  background-size:
    min(380px, 75vw) min(380px, 75vw),
    min(340px, 70vw) auto,
    100% 100%,
    100% 100%,
    22px 22px,
    100% 100%;
  background-position:
    right -90px bottom -110px,
    left -60px top 40px,
    0 0,
    0 0,
    0 0,
    0 0;
  border: 1px solid ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)"};
  border-top: 1px solid ${(p) => p.$isDarkMode ? "rgba(255,179,108,0.18)" : "rgba(200,100,0,0.2)"};
  color: ${(p) => p.$isDarkMode ? "white" : "#1a0800"};
  box-shadow: ${(p) => p.$isDarkMode
    ? "0 -8px 60px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.03) inset"
    : "0 -8px 60px rgba(0,0,0,0.15), 0 0 0 1px rgba(255,255,255,0.8) inset"};
  ${PanelScrollbar}

  /* Під панеллю рядок із фразами (FunTicker) — нижню рамку малює вже він, щоб вийшло одне ціле */
  ${(p) => p.$joined && "flex-shrink: 1; border-bottom: none;"}
`;

const MobileSettingsHeading = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: sticky;
  top: 0;
  margin: 0 -10px 4px;
  padding: 12px 16px 12px 18px;
  background: ${(p) => p.$isDarkMode
    ? "linear-gradient(90deg, rgba(8,14,28,0.98) 0%, rgba(14,18,34,0.98) 50%, rgba(20,12,4,0.98) 100%)"
    : "linear-gradient(90deg, rgba(255,252,245,0.99) 0%, rgba(255,248,235,0.99) 100%)"};
  border-bottom: 1px solid ${(p) => p.$isDarkMode ? "rgba(255,179,108,0.2)" : "rgba(200,100,0,0.15)"};
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  box-shadow: 0 1px 0 rgba(255,255,255,0.04), 0 4px 24px rgba(0,0,0,0.5);
  z-index: 10;

  h2 {
    margin: 0;
    padding: 4px 0;
    font-size: 17px;
    font-weight: 700;
    line-height: 1.3;
    letter-spacing: 0.01em;
  }
  /* Градієнт на самому анімованому тексті: background-clip на h2 обрізав гліфи з transform */
  h2 > span {
    background: ${(p) => p.$isDarkMode
      ? "linear-gradient(90deg, #ffb36c, #ffd49e)"
      : "linear-gradient(90deg, #a34400, #d96500)"};
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  p {
    margin: 0;
    margin-top: 1px;
    color: ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.42)" : "rgba(100,50,0,0.55)"};
    font-size: 11px;
    letter-spacing: 0.02em;
  }
`;

const Dov = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1px;
  flex: 1;
  min-width: 0;
`;

const SettingLabel = styled.div`
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: ${(p) => p.$isDarkMode ? "rgba(255,179,108,0.55)" : "rgba(160,70,0,0.55)"};
  padding: 0 2px;
  margin-top: 10px;
  margin-bottom: 2px;

  @media (min-width: 1024px) {
    display: ${(p) => (p.$hideOnDesktop ? "none" : "block")};
  }
`;

const MobileSetting = styled.button`
  display: flex;
  align-items: center;
  position: relative;
  width: 100%;
  margin-top: 4px;
  padding: 10px 12px;
  border: 1px solid ${(p) => {
    if (p.$active) return p.$isDarkMode ? "rgba(255,179,108,0.6)" : "rgba(200,100,0,0.5)";
    if (p.$danger) return p.$isDarkMode ? "rgba(255,80,80,0.4)" : "rgba(200,40,40,0.35)";
    return p.$isDarkMode ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)";
  }};
  border-radius: 10px;
  background: ${(p) => {
    if (p.$active) return p.$isDarkMode ? "rgba(255,179,108,0.1)" : "rgba(255,179,108,0.15)";
    if (p.$danger) return p.$isDarkMode ? "rgba(255,80,80,0.07)" : "rgba(255,80,80,0.06)";
    return p.$isDarkMode ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)";
  }};
  color: ${(p) => p.$isDarkMode ? "white" : "#1a0800"};
  cursor: pointer;
  gap: 12px;
  text-align: left;
  transition: all 0.18s ease;
  box-shadow: ${(p) => p.$active
    ? p.$isDarkMode ? "0 0 0 1px rgba(255,179,108,0.15) inset" : "0 0 0 1px rgba(200,100,0,0.12) inset"
    : "0 1px 0 rgba(255,255,255,0.03) inset"};

  svg {
    font-size: 20px;
    flex-shrink: 0;
    color: ${(p) => {
      if (p.$active) return p.$isDarkMode ? "#ffb36c" : "#c06000";
      if (p.$danger) return p.$isDarkMode ? "rgba(255,100,100,0.8)" : "rgba(180,40,40,0.8)";
      return p.$isDarkMode ? "rgba(255,179,108,0.75)" : "rgba(160,80,0,0.65)";
    }};
    transition: color 0.18s ease;
  }

  &:hover {
    border-color: ${(p) => p.$danger
      ? p.$isDarkMode ? "rgba(255,80,80,0.6)" : "rgba(200,40,40,0.5)"
      : p.$isDarkMode ? "rgba(255,179,108,0.35)" : "rgba(200,100,0,0.35)"};
    background: ${(p) => p.$danger
      ? p.$isDarkMode ? "rgba(255,80,80,0.12)" : "rgba(255,80,80,0.08)"
      : p.$isDarkMode ? "rgba(255,179,108,0.07)" : "rgba(255,179,108,0.1)"};
    box-shadow: ${(p) => p.$danger
      ? "0 4px 16px rgba(255,80,80,0.1)"
      : "0 0 0 1px rgba(255,179,108,0.12) inset, 0 4px 16px rgba(255,140,0,0.08)"};
    transform: translateY(-1px);
    svg { color: ${(p) => p.$danger
      ? p.$isDarkMode ? "#ff7070" : "#cc3030"
      : p.$isDarkMode ? "#ffb36c" : "#c06000"}; }
  }
  &:active { transform: translateY(0); }

  /* Підказка клавіш: у світлій темі світло-персиковий текст не видно */
  ${(p) => !p.$isDarkMode && css`
    ${KeyboardShortcut} {
      border-color: rgba(160, 80, 0, 0.35);
      background: rgba(255, 140, 0, 0.12);
      color: #8a4300;
    }
  `}

  strong {
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.01em;
    color: ${(p) => {
      if (p.$active) return p.$isDarkMode ? "#ffd4a0" : "#7a3500";
      if (p.$danger) return p.$isDarkMode ? "#ffaaaa" : "#aa2020";
      return p.$isDarkMode ? "rgba(255,255,255,0.92)" : "rgba(30,10,0,0.88)";
    }};
    display: block;
  }

  span {
    color: ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.62)" : "rgba(80,40,0,0.8)"};
    font-size: 10.5px;
    line-height: 1.4;
    display: block;
    margin-top: 1px;
  }
`;

// && піднімає специфічність над `span` у MobileSetting (інакше бейдж розтягується на всю ширину)
const StatusBadge = styled.span`
  && {
    display: inline-flex;
    align-self: flex-start;
    width: fit-content;
    font-size: 10px;
    line-height: 1.4;
    margin-top: 2px;
    color: ${(p) => p.$isDarkMode === false
      ? (p.$on ? "#1f7a32" : "#b03030")
      : (p.$on ? "#5dca70" : "#e07070")};
  }
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.04em;
  background: ${(p) => p.$on
    ? "rgba(80, 200, 100, 0.15)"
    : "rgba(180, 60, 60, 0.12)"};
  color: ${(p) => p.$on ? "#5dca70" : "#e07070"};
  border: 1px solid ${(p) => p.$on ? "rgba(80,200,100,0.3)" : "rgba(180,60,60,0.25)"};
  margin-top: 2px;
`;

const MobileSettingsClose = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  font-size: 20px;
  border-radius: 8px;
  border: 1px solid ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.12)"};
  background: ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)"};
  color: ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.55)"};
  cursor: pointer;
  transition: all 0.18s ease;
  flex-shrink: 0;

  &:hover {
    background: rgba(255, 60, 60, 0.18);
    border-color: rgba(255, 80, 80, 0.35);
    color: #ff8080;
  }
`;

const StyledIframe = styled.iframe`
  border: none;
  width: 100%;
  height: 100%;
  pointer-events: ${(props) => (props.$isReady ? "auto" : "none")};
  transition: opacity 0.5s ease;
  opacity: ${(props) => (props.$isLoading ? "0" : "1")};
`;

const FramesGrid = styled.div`
  position: absolute;
  inset: 0 0 ${(p) => p.$bottomInset || 0}px 0;
  display: grid;
  grid-template-columns: ${(p) => (p.$split ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)")};
  gap: ${(p) => (p.$split ? "2px" : "0")};
`;

const FramePane = styled.div`
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
`;

const Loader = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: white;
  display: flex;
  gap: 17px;
  flex-direction: column;
  width: 310px;
  text-align: center;
  z-index: 1;
  pointer-events: none;
    p {
    margin: 0;
    margin-top: 1px;
   font-size: 11px;
    letter-spacing: 0.02em;
    color: black;
    background-color: #ffffffe1;
     font-weight: 700;
     border-radius: 7px;
     padding: 3px;
  }
`;

const TurkeyVideoFrame = styled.div`
  position: relative;
  width: 340px;
  height: 210px;
  margin-bottom: -10px;
  isolation: isolate;

  /* Телефон: менша, щоб усі підказки під нею вміщалися в мапу */
  @media (max-width: 767.98px) {
    width: 275px;
    height: 170px;
  }

  &::before {
    content: "";
    position: absolute;
    z-index: 0;
    /* Широка пласка тінь під усією сценою — ефект, що індики й дерево стоять на землі */
    left: -6%;
    right: -6%;
    bottom: -2%;
    height: 24%;
    border-radius: 50%;
    background: radial-gradient(
      ellipse closest-side,
      rgba(0, 0, 0, 0.9) 0%,
      rgba(0, 0, 0, 0.72) 55%,
      rgba(0, 0, 0, 0.35) 82%,
      transparent 100%
    );
    filter: blur(12px);
    pointer-events: none;
  }
`;

const TurkeyVideo = styled.video`
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  object-fit: contain;
  mix-blend-mode: ${(p) => (p.$look ? "normal" : "screen")};
  opacity: 0.96;
  transition: opacity 300ms ease, filter 300ms ease;
  filter: brightness(1.04);
`;

const ActionButton = styled.button`
  background: ${(props) =>
    props.$active
      ? "linear-gradient(135deg, #00c6ff, #0072ff)"
      : "rgba(255, 255, 255, 0.08)"};
  color: #ffffff;
  border: 1px solid
    ${(props) =>
    props.$active ? "rgba(0, 198, 255, 0.6)" : "rgba(255, 255, 255, 0.15)"};
  padding: 7px 12px;
  border-radius: 10px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 0.25s ease;
  text-align: left;
  white-space: nowrap;
  box-shadow: ${(props) =>
    props.$active ? "0 4px 12px rgba(0, 114, 255, 0.3)" : "none"};

  &:hover {
    background: linear-gradient(135deg, #00c6ff, #0072ff);
    color: #ffffff;
    border-color: rgba(255, 255, 255, 0.4);
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(0, 114, 255, 0.4);
  }

  &:active {
    transform: translateY(0);
  }
`;

const MiniPlayerWindow = styled.div`
  position: fixed;
  z-index: 2200;
  display: flex;
  flex-direction: column;
  background: rgba(10, 15, 24, 0.95);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 18px 60px rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(12px);
  user-select: none;
`;

const MiniPlayerHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  background: rgba(255, 255, 255, 0.06);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  cursor: move;
`;

const MiniHeaderTitle = styled.div`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: white;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.02em;
`;

const MiniHeaderButtons = styled.div`
  /* Перемикач карти розтягується на вільне місце, назва вікна обрізається трикрапкою */
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  margin-left: 8px;
`;

const MiniPlayerBody = styled.div`
  position: relative;
  flex: 1;
  min-height: 220px;
`;

const ResizeHandle = styled.div`
  position: absolute;
  right: 0;
  bottom: 0;
  width: 18px;
  height: 18px;
  cursor: nwse-resize;
  background: linear-gradient(
    135deg,
    transparent 50%,
    rgba(255, 255, 255, 0.35) 50%
  );
`;

const textCycleAnimation = keyframes`
  0% { opacity: 0; transform: translateY(-4px); }
  15% { opacity: 1; transform: translateY(0); }
  85% { opacity: 1; transform: translateY(0); }
  100% { opacity: 0; transform: translateY(4px); }
`;

const AnimatedButtonText = styled.span`
  display: inline-block;
  animation: ${textCycleAnimation} 3s ease-in-out infinite;
  color: inherit;
  font-weight: 700;
`;

// Напис кнопки налаштувань: постійний заголовок + підказка, що змінюється
const SettingsButtonLabel = styled.span`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  color: inherit;

  & > strong { font-weight: 700; }
  & > svg {
    flex-shrink: 0;
    font-size: 15px;
  }

  /* В один рядок: іконка ліворуч від назви */
  flex-direction: row;
  gap: 6px;

  @media (min-width: 768px) {
    flex-direction: row;
    justify-content: center;
    gap: 7px;
  }
`;

const SettingsHint = styled(AnimatedButtonText)`
  display: block;
  font-size: 11.5px;
  font-weight: 500;
  opacity: 0.85;
`;

const InputContainer = styled.div`
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
`;

const AddFrameForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 4px;
  padding: 12px;
  border-radius: 10px;
  background: ${(p) => p.$isDarkMode ? "rgba(255,179,108,0.04)" : "rgba(255,179,108,0.06)"};
  border: 1px solid ${(p) => p.$isDarkMode ? "rgba(255,179,108,0.14)" : "rgba(200,100,0,0.18)"};
`;

const FormInput = styled.input`
  padding: 10px 14px;
  border-radius: 8px;
  border: 1px solid ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.12)"};
  background: ${(p) => p.$isDarkMode ? "rgba(0,0,0,0.35)" : "rgba(255,255,255,0.85)"};
  color: ${(p) => p.$isDarkMode ? "white" : "#1a0800"};
  font-size: 13px;
  outline: none;
  transition: border-color 0.18s;
  &::placeholder { color: ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.3)" : "rgba(100,50,0,0.4)"}; }
  &:focus {
    border-color: rgba(255, 179, 108, 0.6);
    background: ${(p) => p.$isDarkMode ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.98)"};
  }
`;

const FormButton = styled.button`
  padding: 9px 16px;
  border-radius: 8px;
  border: none;
  background: linear-gradient(135deg, var(--brand-amber), #e07000);
  color: #0d0800;
  font-weight: 700;
  font-size: 12px;
  cursor: pointer;
  transition: opacity 0.18s, transform 0.18s;
  &:hover { opacity: 0.88; transform: translateY(-1px); }
  &:active { transform: translateY(0); }
`;


const MobileSettingSelectGroup = styled.div`
  display: flex;
  flex-direction: column;
  margin-top: 4px;
  border-radius: 10px;
  background: ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.03)"};
  border: 1px solid ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)"};
  overflow: hidden;
`;

// Слайдер джерел для телефонів замість випадаючого списку: гортається пальцем, картки прилипають
const MobileSourceSlider = styled.div`
  position: relative;
  display: flex;
  gap: 10px;
  padding: 10px 12px 12px;
  border-top: 1px solid ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)"};
  overflow-x: auto;
  overflow-y: hidden;
  scroll-snap-type: x mandatory;
  scroll-padding: 0 12px;
  overscroll-behavior-x: contain;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  &::-webkit-scrollbar { display: none; }
`;

// Пошук джерел (вбудованих і власних фреймів) — у налаштуваннях і в бічній панелі
const SourceSearch = styled.label`
  position: relative;
  display: flex;
  align-items: center;
  flex-shrink: 0;

  svg {
    position: absolute;
    left: 6px;
    font-size: 15px;
    color: ${(p) => p.$isDarkMode ? "rgba(255,179,108,0.85)" : "rgba(140,70,0,0.85)"};
    pointer-events: none;
  }

  input {
    width: 100%;
    box-sizing: border-box;
    padding: 9px 6px 9px 26px;
    border-radius: 5px;
    border: 1px solid ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.12)"};
    background: ${(p) => p.$isDarkMode ? "rgba(0,0,0,0.35)" : "rgba(255,255,255,0.85)"};
    color: ${(p) => p.$isDarkMode ? "white" : "#1a0800"};
    font-size: 13px;
    /* Довгий плейсхолдер на вузькій панелі обрізаємо трикрапкою */
    text-overflow: ellipsis;
    outline: none;
    transition: border-color 0.18s;
    &::placeholder { color: ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.55)" : "rgba(90,45,0,0.7)"}; }
    &:focus { border-color: rgba(255, 179, 108, 0.6); }
    &::-webkit-search-cancel-button { display: none; }
  }

  button {
    position: absolute;
    right: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.6)" : "rgba(30,10,0,0.55)"};
    cursor: pointer;
    svg { position: static; font-size: 15px; color: inherit; }
    &:hover { background: rgba(255, 179, 108, 0.15); }
  }
`;

const SourcesEmpty = styled.p`
  margin: 0;
  padding: 14px 4px;
  flex: 1 0 100%;
  text-align: center;
  font-size: 12px;
  color: ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.45)" : "rgba(100,50,0,0.55)"};
`;

const MobileSourceSlide = styled.div`
  flex: 0 0 min(72%, 260px);
  scroll-snap-align: start;
`;

// Ряд джерел унизу карти в повноекранному режимі: бічна панель тоді поза екраном.
// Без прилипання — інакше прокрутка коліщатком дрібними кроками відскакує назад
const FULLSCREEN_STRIP_HEIGHT = 132;
// Нижня панель повноекранного режиму: ліворуч — налаштування й пошук, праворуч — картки з прокруткою
const FullscreenStripBar = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 6;
  box-sizing: border-box;
  height: ${FULLSCREEN_STRIP_HEIGHT}px;
  display: flex;
  align-items: stretch;
  background: ${(p) => p.$isDarkMode ? "rgba(16, 17, 20, 0.94)" : "rgba(246, 247, 249, 0.94)"};
  border-top: 1px solid ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)"};
`;
const FullscreenStripTools = styled.div`
  flex: 0 0 210px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 8px;
  padding: 10px 0 10px 12px;
  box-sizing: border-box;
`;
const FullscreenSettingsButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 9px 12px;
  border-radius: 8px;
  border: 1px solid ${(p) => p.$isDarkMode ? "rgba(255, 179, 108, 0.55)" : "rgba(200, 100, 0, 0.5)"};
  background: ${(p) => p.$isDarkMode
    ? "linear-gradient(135deg, rgba(20, 14, 6, 0.92), rgba(30, 20, 8, 0.88))"
    : "linear-gradient(135deg, rgba(255, 248, 235, 0.97), rgba(255, 235, 200, 0.97))"};
  color: ${(p) => p.$isDarkMode ? "#ffb36c" : "#8a4300"};
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
  svg { flex-shrink: 0; font-size: 16px; }
  &:hover {
    border-color: ${(p) => p.$isDarkMode ? "rgba(255, 179, 108, 0.9)" : "rgba(200, 100, 0, 0.8)"};
    box-shadow: 0 4px 18px rgba(255, 140, 0, 0.25);
  }
  &:focus-visible { outline: 2px solid var(--brand-amber); outline-offset: 2px; }
`;
// Плитка «+ Додати фрейм» у кінці рядка — розміром як картки джерел
const FullscreenAddTile = styled.button`
  width: 100%;
  aspect-ratio: 16 / 9;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 12px;
  border: 2px dashed ${(p) => p.$isDarkMode ? "rgba(255, 179, 108, 0.55)" : "rgba(200, 100, 0, 0.5)"};
  background: ${(p) => p.$isDarkMode ? "rgba(255, 179, 108, 0.06)" : "rgba(255, 179, 108, 0.12)"};
  color: ${(p) => p.$isDarkMode ? "#ffb36c" : "#8a4300"};
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s ease, border-color 0.2s ease;
  svg { font-size: 22px; }
  &:hover {
    border-color: ${(p) => p.$isDarkMode ? "rgba(255, 179, 108, 0.9)" : "rgba(200, 100, 0, 0.8)"};
    background: ${(p) => p.$isDarkMode ? "rgba(255, 179, 108, 0.14)" : "rgba(255, 179, 108, 0.22)"};
  }
  &:focus-visible { outline: 2px solid var(--brand-amber); outline-offset: 2px; }
`;
// Без прилипання — інакше прокрутка коліщатком дрібними кроками відскакує назад.
// Смужка прокрутки видима (у звичайному слайдері вона схована)
const FullscreenSourcesStrip = styled(MobileSourceSlider)`
  flex: 1 1 auto;
  min-width: 0;
  box-sizing: border-box;
  align-items: center;
  border-top: none;
  scroll-snap-type: none;
  ${PanelScrollbar}
  &::-webkit-scrollbar { display: block; height: 8px; }

  & > ${MobileSourceSlide} { flex-basis: 176px; }
  & > ${SourcesEmpty} { flex: 1 0 100%; }
`;

const KeyboardSettingRow = styled.div`
  display: flex;
  align-items: center;
  position: relative;
  width: 100%;
  margin-top: 4px;
  padding: 10px 12px;
  border: 1px solid ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)"};
  border-radius: 10px;
  background: ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)"};
  gap: 12px;
  box-shadow: 0 1px 0 rgba(255,255,255,0.03) inset;

  svg {
    font-size: 20px;
    flex-shrink: 0;
    color: ${(p) => p.$isDarkMode ? "rgba(255,179,108,0.75)" : "rgba(160,80,0,0.65)"};
  }

  strong {
    font-size: 13px;
    font-weight: 600;
    color: ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.92)" : "rgba(30,10,0,0.88)"};
    display: block;
  }
  span {
    color: ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.62)" : "rgba(80,40,0,0.8)"};
    font-size: 10.5px;
    line-height: 1.4;
    display: block;
    margin-top: 1px;
  }
`;

const iconPopIn = keyframes`
  0% { opacity: 0; transform: scale(0.5) rotate(-12deg); }
  70% { opacity: 1; transform: scale(1.12) rotate(3deg); }
  100% { opacity: 1; transform: scale(1) rotate(0); }
`;
const iconKeyTap = keyframes`
  0%, 100% { transform: translateY(0); }
  30% { transform: translateY(4px) scaleY(0.92); }
  60% { transform: translateY(-2px); }
`;
const iconChestShake = keyframes`
  0%, 100% { transform: rotate(0); }
  20% { transform: rotate(-10deg); }
  40% { transform: rotate(8deg); }
  60% { transform: rotate(-5deg); }
  80% { transform: rotate(3deg); }
`;
const iconPinDrop = keyframes`
  0% { transform: translateY(0) rotate(0); }
  35% { transform: translateY(-8px) rotate(-15deg); }
  70% { transform: translateY(2px) rotate(4deg); }
  100% { transform: translateY(0) rotate(0); }
`;
const iconExpand = keyframes`
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.18); }
`;
const iconFloatOut = keyframes`
  0%, 100% { transform: translate(0, 0); }
  50% { transform: translate(4px, -4px); }
`;

// На ПК 5 блоків налаштувань сіткою 3 + 2, іконка велика над заголовком; на телефоні — звичайний список.
// Порядок дітей: 1 клавіші, 2 підпис «Карта», 3 скриня, 4 шпилька, 5 повний екран, 6 міні-плеєр
// Картки налаштувань випливають по черзі
const cardIn = keyframes`
  from { opacity: 0; transform: translateY(26px) scale(0.96); }
  to { opacity: 1; transform: none; }
`;

const SettingsGrid = styled.div`
  /* backwards, а не both: після появи картка знову слухається своїх стилів і наведення */
  && > * { animation: ${cardIn} 0.55s var(--ease-out) backwards; }
  && > :nth-child(2) { animation-delay: 0.07s; }
  && > :nth-child(3) { animation-delay: 0.14s; }
  && > :nth-child(4) { animation-delay: 0.21s; }
  && > :nth-child(5) { animation-delay: 0.28s; }
  && > :nth-child(6) { animation-delay: 0.35s; }
  && > :nth-child(n + 7) { animation-delay: 0.42s; }

  @media (prefers-reduced-motion: reduce) {
    && > * { animation: none; }
  }

  && > * > svg { transform-origin: center; }
  && > :nth-child(1):hover > svg { animation: ${iconKeyTap} 0.5s ease; }
  && > :nth-child(3):hover > svg { animation: ${iconChestShake} 0.6s ease; }
  && > :nth-child(4):hover > svg { animation: ${iconPinDrop} 0.6s ease; transform-origin: bottom left; }
  && > :nth-child(5):hover > svg { animation: ${iconExpand} 0.6s ease; }
  && > :nth-child(6):hover > svg { animation: ${iconFloatOut} 0.6s ease; }

  @media (min-width: 1024px) {
    && > * > svg { animation: ${iconPopIn} 0.5s ease both; }
    && > :nth-child(3) > svg { animation-delay: 0.06s; }
    && > :nth-child(4) > svg { animation-delay: 0.12s; }
    && > :nth-child(5) > svg { animation-delay: 0.18s; }
    && > :nth-child(6) > svg { animation-delay: 0.24s; }
  }

  @media (prefers-reduced-motion: reduce) {
    && > * > svg, && > *:hover > svg { animation: none; }
  }

  @media (min-width: 1024px) {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 10px;
    margin-top: 12px;

    && > * {
      grid-column: span 2;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      gap: 10px;
      margin-top: 0;
      padding: 22px 16px 16px;
      text-align: center;
    }
    && > :nth-child(n + 5) { grid-column: span 3; }

    && > * > svg { font-size: 46px; }
    && ${Dov} { flex: 1 0 auto; align-items: center; }
    && strong { font-size: 15px; }
    && span { font-size: 11.5px; }
    && ${StatusBadge} { align-self: center; }
    && ${KeyboardShortcut}, && select { margin: auto 0 0; }
  }
`;

const KbdModeSelect = styled.select`
  margin-left: auto;
  padding: 5px 10px;
  border-radius: 7px;
  border: 1px solid ${(p) => p.$isDarkMode ? "rgba(255,179,108,0.25)" : "rgba(200,100,0,0.25)"};
  background: ${(p) => p.$isDarkMode ? "rgba(255,140,0,0.08)" : "rgba(255,200,100,0.12)"};
  color: ${(p) => p.$isDarkMode ? "rgba(255,200,130,0.9)" : "#7a4000"};
  font-size: 12px;
  font-weight: 600;
  outline: none;
  cursor: pointer;
  transition: border-color 0.18s;
  flex-shrink: 0;
  &:hover { border-color: rgba(255, 179, 108, 0.55); }
  option { background: ${(p) => p.$isDarkMode ? "#0d1525" : "#fff8eb"}; color: ${(p) => p.$isDarkMode ? "white" : "#1a0800"}; }
`;



// ── Бічна панель джерел (планшети та комп'ютери) ──
const WIDE_LAYOUT_QUERY = "(min-width: 768px)";
const SIDEBAR_ACCENT = "#ffb36c";
// Два фрейми: комп'ютер від 1200px (миша/тачпад) або планшет в альбомній орієнтації від 1024px
const SPLIT_QUERY =
  "(min-width: 1200px) and (pointer: fine), (min-width: 1024px) and (orientation: landscape) and (pointer: coarse)";

const MapLayout = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(143px, 16.5%, 195px);
  gap: 5px;
  width: 100%;
  max-width: 1200px;
  margin: 0 auto; /* проміжок до наступного розділу дає сам контейнер розділу */

  & > ${MapWrapper} {
    margin: 0;
    min-width: 0;
  }

  /* На телефонах бічної панелі немає — порожня колонка стискала карту у вузьку смужку */
  @media (max-width: 767.98px) {
    grid-template-columns: minmax(0, 1fr);

    /* Верх мапи прилягає до шапки-смуги (MobileHeader); висота — 560 × 3/4 − 15% ≈ 361px.
       Знизу впритул — ряд джерел (SourceDock): шапка, мапа й ряд — один блок.
       Ряд джерел під мапою стиснуто ($tall) — мапа забирає його місце */
    & > ${MapWrapper} {
      min-height: ${(p) => (p.$tall ? 441 : 361)}px;
      transition: min-height 0.3s ease;
      border-radius: 0;
    }
    /* Одразу під картою стоїть перемикач джерел — великий відступ не потрібен */
    margin-bottom: 0;
  }
`;

// Панель сама прокручується; contain: size не дає списку збільшувати висоту ряду — вона дорівнює висоті карти.
const SourcesSidebar = styled(motion.aside)`
  position: relative;
  z-index: 10;
  box-sizing: border-box;
  min-width: 0;
  min-height: 560px;
  contain: size;
  border-radius: 8px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: ${(p) => p.$isDarkMode ? "#1b1c1f" : "#f6f7f9"};
  border: 1px solid ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"};
  box-shadow: ${(p) => p.$isDarkMode ? "0 20px 50px rgba(0,0,0,0.6)" : "0 12px 32px rgba(0,0,0,0.12)"};
  ${PanelScrollbar}
`;

// Шапка бічної панелі: заголовок і кнопка налаштувань (на телефонах вони над картою)
const SidebarHeader = styled.div`
  position: sticky;
  top: 0;
  z-index: 4;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 6px 6px 6px;
  background: ${(p) => p.$isDarkMode ? "#1b1c1f" : "#f6f7f9"};
  border-bottom: 1px solid ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"};
`;

const SidebarTitle = styled.h2`
  margin: 0;
  padding: 0 3px;
  overflow-wrap: anywhere;
  font-family: var(--font-family);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.5px;
  color: ${(p) => p.$isDarkMode ? "#ffffff" : "#111111"};
`;

// Підказка «Закрити · Esc» замість змінних підказок, поки налаштування відкриті
const SettingsCloseHint = styled.span`
  display: block;
  font-size: 11.5px;
  font-weight: 500;
  opacity: 0.85;
`;

const SidebarSettingsButton = styled(MobileSettingsButton)`
  justify-content: center;
  width: 100%;
  min-height: 0;
  padding: 5px 8px;
  font-size: 13px;
  line-height: 1.25;
  text-align: center;
  /* Вузька панель: довгі слова (de, el, fi…) переносимо, а не випускаємо за рамку */
  overflow-wrap: anywhere;

  & > span { min-width: 0; max-width: 100%; gap: 1px; }
  /* Підказка змінюється кожні 3 с — один рядок з трикрапкою, щоб панель не стрибала по висоті */
  ${SettingsHint}, ${SettingsCloseHint} {
    max-width: 100%;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* Налаштування відкриті: заповнена кнопка — видно, що вона зараз активна */
  ${(p) => p.$active && `
    border-color: #ffb36c;
    background: ${p.$isDarkMode
      ? "linear-gradient(135deg, rgba(255, 179, 108, 0.28), rgba(255, 140, 40, 0.18))"
      : "linear-gradient(135deg, rgba(255, 210, 160, 0.95), rgba(255, 190, 120, 0.95))"};
    box-shadow: 0 0 0 1px rgba(255, 179, 108, 0.35), 0 4px 20px rgba(255, 140, 0, 0.3);
    ${p.$isDarkMode ? "" : "& > span { color: #7a3a00; }"}
  `}
`;

const SourcesScroll = styled.div`
  box-sizing: border-box;
  padding: 6px 6px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const CardDelete = styled.button`
  position: absolute;
  top: 6px;
  right: 44px;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  margin-top: 3px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  font-size: 15px;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.18s ease, background 0.18s ease;

  &:hover { background: rgba(220, 50, 50, 0.9); }
  &:focus-visible { opacity: 1; }
  /* Сенсорні екрани не мають наведення — кнопки власних фреймів видно завжди */
  @media (hover: none) { opacity: 1; }

  @container source-card (max-width: 239.98px) {
    top: 5px;
    right: 35px;
    width: 22px;
    height: 22px;
    margin-top: 2px;
    font-size: 13px;
  }
`;

// Редагування власного фрейму — ліворуч від кнопки видалення
const CardEdit = styled(CardDelete)`
  right: 74px;
  font-size: 13px;

  &:hover { background: rgba(255, 179, 108, 0.9); color: #1b1c1f; }

  @container source-card (max-width: 239.98px) {
    right: 61px;
    font-size: 11px;
  }
`;

const DragHandle = styled.button`
  position: absolute;
  top: 6px;
  right: 6px;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  box-sizing: border-box;
  /* Щільний фон і світла рамка — кнопку видно на будь-якій обкладинці */
  border: 1px solid rgba(255, 255, 255, 0.45);
  border-radius: 50%;
  background: rgba(14, 16, 20, 0.9);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.5);
  color: #fff;
  font-size: 22px;
  cursor: grab;
  touch-action: none;
  transition: background 0.18s ease, border-color 0.18s ease;

  &:hover { background: #000; border-color: rgba(255, 255, 255, 0.75); }
  &:active { cursor: grabbing; }

  @container source-card (max-width: 239.98px) {
    top: 5px;
    right: 5px;
    width: 26px;
    height: 26px;
    font-size: 18px;
  }
`;

// Вгорі між трикутником і ручкою (та кнопкою видалення, якщо вона є), щоб не закривати підпис
const SplitCheck = styled.label`
  position: absolute;
  top: 6px;
  right: ${(p) => (p.$withDelete ? "104px" : "44px")};
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 32px;
  padding: 0 10px 0 8px;
  box-sizing: border-box;
  border: 1px solid rgba(255, 255, 255, 0.45);
  border-radius: 5px;
  background: rgba(14, 16, 20, 0.9);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.5);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  transition: background 0.18s ease, border-color 0.18s ease;

  &:hover { background: #000; border-color: rgba(255, 255, 255, 0.75); }
  /* Увімкнено — помаранчева рамка, щоб стан було видно без наведення */
  &:has(input:checked) { border-color: ${SIDEBAR_ACCENT}; }
  /* Сам input розтягнутий на всю плашку — область дотику ≥ 32px; видимий квадрат малює SplitBox */
  input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }
  input:disabled { cursor: not-allowed; }
  input:disabled ~ * { opacity: 0.55; }

  /* Вузька картка (бічна панель): компактна плашка 26px з підписом.
     На власних фреймах праворуч ще ✏️ і ✕ — там лише квадрат (назва в підказці та aria-label) */
  @container source-card (max-width: 239.98px) {
    top: 5px;
    right: ${(p) => (p.$withDelete ? "87px" : "35px")};
    height: 26px;
    padding: ${(p) => (p.$withDelete ? "0" : "0 8px 0 6px")};
    ${(p) => p.$withDelete && "width: 26px;"}
    border-radius: 13px;
    font-size: 10px;
  }
`;

const SplitLabelText = styled.span`
  margin-inline-start: 6px;

  @container source-card (max-width: 239.98px) {
    margin-inline-start: 5px;
    ${(p) => p.$iconOnly && "display: none;"}
  }
`;

const SplitBox = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  border: 2px solid #fff;
  border-radius: 4px;
  box-sizing: border-box;
  font-size: 12px;
  color: transparent;
  transition: background 0.15s ease, border-color 0.15s ease;

  input:checked + & {
    background: ${SIDEBAR_ACCENT};
    border-color: ${SIDEBAR_ACCENT};
    color: #fff;
  }
  input:focus-visible + & { outline: 2px solid #fff; outline-offset: 2px; }
`;

const sourceCardWrapStyles = css`
  position: relative;
  flex-shrink: 0;
  list-style: none;
  /* Розмір кнопок і тексту залежить від ширини картки, а не екрана (бічна панель вузька) */
  container: source-card / inline-size;
  /* Власний шар для кожної картки: кнопки сусідів (z-index 3) не пролазять поверх картки, яку тягнуть */
  isolation: isolate;

  &:hover ${CardDelete}, &:hover ${CardEdit} { opacity: 1; }
`;

const SourceCardWrap = styled(Reorder.Item)`
  ${sourceCardWrapStyles}
`;

// Та сама картка без перетягування. Reorder.Item міряє розміри всіх карток при кожному
// перемальовуванні, і під час завантаження сторінки це блокувало її на сотні мілісекунд.
// Тому перетягування вмикається, лише коли на панель навели мишу, торкнулися чи перейшли клавіатурою
const SourceCardPlain = styled.div`
  ${sourceCardWrapStyles}
`;

const SOURCES_LIST_STYLE = { display: "flex", flexDirection: "column", gap: "10px", margin: 0, padding: 0 };

const CardCorner = styled.span`
  position: absolute;
  top: 0;
  left: 0;
  z-index: 2;
  width: 54px;
  height: 54px;
  background: ${(p) => p.$active ? "rgba(255,255,255,0.3)" : "#ffffff"};
  clip-path: polygon(0 0, 100% 0, 0 100%);
  transition: background 0.2s ease;

  svg {
    position: absolute;
    top: 9px;
    left: 9px;
    font-size: 17px;
    color: ${(p) => p.$active ? "#ffffff" : "#202124"};
  }

  @container source-card (max-width: 239.98px) {
    width: 40px;
    height: 40px;

    svg { top: 6px; left: 6px; font-size: 14px; }
  }
  @container source-card (max-width: 149.98px) {
    width: 32px;
    height: 32px;

    svg { top: 4px; left: 4px; font-size: 12px; }
  }
`;

const CardArt = styled.span`
  position: absolute;
  right: -6%;
  bottom: -16%;
  display: flex;
  font-size: 96px;
  color: rgba(255, 255, 255, 0.2);
  transform: rotate(-12deg);
  transition: transform 0.3s ease;
`;

const CardImage = styled.img`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.35s ease;
  pointer-events: none;
`;

const CardFaviconBackdrop = styled.img`
  position: absolute;
  top: 50%;
  left: 50%;
  width: 70%;
  transform: translate(-50%, -50%) scale(2.4);
  filter: blur(22px) saturate(1.4);
  opacity: 0.45;
  pointer-events: none;
`;

const CardFavicon = styled.span`
  position: absolute;
  top: 50%;
  right: 16px;
  transform: translateY(-62%);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 58px;
  height: 58px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
  overflow: hidden;
  transition: transform 0.3s ease;

  img { width: 36px; height: 36px; object-fit: contain; }
`;

const CardInitial = styled.span`
  position: absolute;
  top: 50%;
  right: 18px;
  transform: translateY(-62%);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 58px;
  height: 58px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.35);
  font-size: 28px;
  font-weight: 700;
  text-transform: uppercase;
`;

const CardText = styled.span`
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 10px;
  z-index: 1;
  display: flex;
  flex-direction: column;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.55);

  strong, small {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  strong { font-size: 15px; font-weight: 700; }
  small { font-size: 11px; opacity: 0.85; }

  @container source-card (max-width: 239.98px) {
    left: 9px;
    right: 9px;
    bottom: 7px;

    strong { font-size: 13px; }
    small { font-size: 10px; }
  }
  /* Дуже вузька картка з приміткою: підпис ховаємо, щоб примітка не залазила під кнопки вгорі */
  @container source-card (max-width: 199.98px) {
    &:has(> span) small { display: none; }
  }
  /* Найвужча панель (екрани 768–870px): лише назва і примітка, примітка не заходить під ручку */
  @container source-card (max-width: 149.98px) {
    small { display: none; }
    & > span { max-width: calc(100% - 26px); margin-bottom: 2px; }
  }
`;

// Мітки (значки, примітка) і назва джерела — в одному ряду
const CardTitleRow = styled.span`
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;

  & > span:first-child { margin: 0; flex: 0 0 auto; }
  & > strong { flex: 1 1 auto; min-width: 0; }
`;

// Примітка в одному ряду зі значками над назвою картки (наприклад, «За підпискою»)
const CardNote = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  height: 20px;
  padding: 0 8px 0 6px;
  box-sizing: border-box;
  border-radius: 999px;
  border: 1px solid rgba(255, 200, 120, 0.55);
  background: rgba(255, 179, 108, 0.22);
  color: #ffe2bd;
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
  text-shadow: none;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  span { overflow: hidden; text-overflow: ellipsis; }
  svg { flex-shrink: 0; font-size: 10px; }

  /* Вузька картка (бічна панель): лише замок, повний текст — у підказці картки */
  @container source-card (max-width: 239.98px) {
    width: 20px;
    padding: 0;
    justify-content: center;
    flex-shrink: 0;
    span { display: none; }
  }
`;

const SourceCard = styled.button`
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  padding: 0;
  border: none;
  border-radius: 12px;
  overflow: hidden;
  background: ${(p) => p.$bg};
  color: #ffffff;
  text-align: left;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
  outline: ${(p) => p.$active ? `2px solid ${SIDEBAR_ACCENT}` : "2px solid transparent"};
  outline-offset: 3px;
  transition: transform 0.2s ease, outline-color 0.2s ease;

  &::after {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(to top, rgba(0, 0, 0, 0.92) 0%, rgba(0, 0, 0, 0.7) 32%, rgba(0, 0, 0, 0.25) 58%, transparent 80%);
    pointer-events: none;
  }

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 3px 8px rgba(0, 0, 0, 0.4);
    ${CardArt} { transform: rotate(-6deg) scale(1.06); }
    ${CardImage} { transform: scale(1.05); }
    ${CardFavicon} { transform: translateY(-62%) scale(1.08); }
  }
  &:focus-visible { outline: 2px solid ${SIDEBAR_ACCENT}; }

  /* Під час перетягування картка не підстрибує від наведення — інакше вона смикається під курсором */
  [data-dragging="true"] > * > & {
    transition: none;
    transform: none;
    box-shadow: 0 10px 24px rgba(0, 0, 0, 0.45);
  }
`;

const AddSourceTile = styled.button`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  flex-direction: column;
  gap: 6px;
  justify-content: center;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 12px;
  border: 2px dashed ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.2)"};
  background: ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)"};
  color: ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.5)"};
  font-size: 40px;
  cursor: pointer;
  transition: all 0.2s ease;

  span { font-size: 13px; font-weight: 600; letter-spacing: 0.01em; }

  &:hover, &:focus-visible {
    border-color: ${SIDEBAR_ACCENT};
    color: ${SIDEBAR_ACCENT};
    background: rgba(255, 179, 108, 0.08);
    outline: none;
  }
`;

// Висота як у плитки «+» і карток (16:9), щоб панель не стрибала при відкритті форми
const SidebarAddForm = styled(AddFrameForm)`
  flex-shrink: 0;
  margin-top: 0;
  box-sizing: border-box;
  width: 100%;
  aspect-ratio: 16 / 9;
  justify-content: center;
  gap: 5px;
  padding: 7px;
  border-width: 2px;

  input {
    padding: 6px 10px;
    font-size: 12px;
    line-height: 1.2;
  }

  button {
    padding: 6px 10px;
    font-size: 12px;
    line-height: 1.2;
  }
`;

const FormCancelButton = styled(FormButton)`
  background: ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"};
  color: ${(p) => p.$isDarkMode ? "rgba(255,255,255,0.8)" : "rgba(30,10,0,0.75)"};
`;

// Рядок поверх фрейму: пояснення для ТБ і залишок часу в іграх
const FrameBar = styled.div`
  position: absolute;
  top: 8px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: calc(100% - 16px);
  width: max-content;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.75);
  color: #ffffff;
  font-size: 11px;
  font-weight: 600;

  a { color: var(--brand-amber); white-space: nowrap; }

  button {
    display: inline-flex;
    flex-shrink: 0;
    padding: 2px;
    border: none;
    background: none;
    color: #ffffff;
    font-size: 15px;
    cursor: pointer;
  }
`;

const WikiToggle = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  && { padding: 2px 4px; font-size: 12px; font-weight: 700; color: var(--brand-amber); }
  svg { font-size: 15px; }
  &:hover { text-decoration: underline; }
`;

const LimitScreen = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: #1b1430;
  color: #ffffff;
  font-weight: 700;
  text-align: center;
`;

// flags — значки на картці (див. SourceFlags.jsx); перевірені за кодом сторінок, 27.11.2026
const BUILTIN_SOURCES = [
  // Карта Стихії — перша в списку
  { id: "styxia", titleKey: "climateMap.sources.styxiaTitle", subtitleKey: "climateMap.sources.styxiaSubtitle", Icon: MdPublic, bg: "linear-gradient(135deg, #0b3d5c, #e07000)", cover: coverStyxia },
  { id: "ventusky", title: "Ventusky", subtitleKey: "climateMap.sources.ventuskySubtitle", Icon: FaCloudSun, bg: "linear-gradient(135deg, #1e3c72, #2a8bd8)", cover: coverVentusky, flags: ["money"] },
  { id: "windy", title: "Windy", subtitleKey: "climateMap.sources.windySubtitle", Icon: FaWind, bg: "linear-gradient(135deg, #3b1d8f, #1fa2b8)", cover: coverWindy, flags: ["money"] },
  { id: "alerts-ua", titleKey: "climateMap.sources.alertsTitle", subtitleKey: "climateMap.sources.alertsSubtitle", Icon: FaBell, bg: "linear-gradient(135deg, #5c1010, #d63333)", cover: coverAlerts },
  { id: "ukrainealarm", titleKey: "climateMap.sources.airTargetsTitle", subtitleKey: "climateMap.sources.airTargetsSubtitle", Icon: FaRocket, bg: "linear-gradient(135deg, #3a0d0d, #b8451f)", cover: coverAirTargets, flags: ["diia", "money"] },
  // Неофіційна карта цілей: офіційна з листопада 2026 показує цілі лише після входу через Дію
  { id: "trivoga-online", titleKey: "climateMap.sources.airTargetsAltTitle", subtitleKey: "climateMap.sources.airTargetsAltSubtitle", Icon: FaSatelliteDish, bg: "linear-gradient(135deg, #1a0f2e, #c2410c)", cover: coverTrivogaOnline },
  { id: "excalidraw", title: "Excalidraw", subtitleKey: "climateMap.sources.excalidrawSubtitle", Icon: FaPencilAlt, bg: "linear-gradient(135deg, #4b3fc4, #9d93f5)", cover: coverExcalidraw, flags: ["money"] },
  { id: "saveecobot", title: "SaveEcoBot", subtitleKey: "climateMap.sources.saveEcoBotSubtitle", Icon: FaLeaf, bg: "linear-gradient(135deg, #0f6b5f, #7cbf1e)", cover: coverSaveEcoBot, flags: ["ads", "money"] },
  { id: "airtraffic", titleKey: "climateMap.sources.airTrafficTitle", subtitle: "TheAirTraffic (ADS-B)", Icon: FaPlane, bg: "linear-gradient(135deg, #0b2545, #d98a0b)", cover: coverAirTraffic },
  { id: "deepstate", title: "DeepState", subtitleKey: "climateMap.sources.deepStateSubtitle", Icon: FaMapMarkedAlt, bg: "linear-gradient(135deg, #1b2a3a, #3d6b4f)", cover: coverDeepState },
  { id: "blitzortung", title: "Blitzortung", subtitleKey: "climateMap.sources.blitzortungSubtitle", Icon: FaBolt, bg: "linear-gradient(135deg, #1a1446, #e0b100)", cover: coverBlitzortung, flags: ["ads"] },
  // Онлайн-кінотеатр: безкоштовні фільми з Internet Archive (вільні від авторських прав), сторінка дозволяє вбудовування
  { id: "cinema", titleKey: "climateMap.sources.cinemaTitle", subtitleKey: "climateMap.sources.cinemaSubtitle", Icon: FaFilm, bg: "linear-gradient(135deg, #3b0d2e, #b8451f)", cover: coverCinema },
  // Українське кіно і ТБ: здебільшого за підпискою
  { id: "lifecell-tv", title: "lifecell TV", subtitleKey: "climateMap.sources.tvSubtitle", noteKey: "climateMap.sources.tvNote", Icon: FaTv, bg: "linear-gradient(135deg, #3a2a00, #d99b00)", cover: coverLifecellTv, flags: ["money"] },
  { id: "sweet-tv", title: "SWEET.TV", subtitleKey: "climateMap.sources.tvSubtitle", noteKey: "climateMap.sources.tvNote", Icon: FaTv, bg: "linear-gradient(135deg, #3d0a45, #c2327a)", cover: coverSweetTv, flags: ["money"] },
  // Англійська Вікіпедія; сторінка дозволяє вбудовування
  { id: "wikipedia", title: "Wikipedia", subtitleKey: "climateMap.sources.wikipediaSubtitle", Icon: FaWikipediaW, bg: "linear-gradient(135deg, #1c1c1c, #6b6b6b)", flags: ["money"] },
  // Розвиваючі ігри, усі з денним лімітом (gameLimit.js); остання працює без інтернету
  { id: "game-blockly", title: "Blockly Games", subtitleKey: "climateMap.sources.blocklySubtitle", Icon: FaCode, bg: "linear-gradient(135deg, #0d3b2e, #2e9e5b)", cover: coverGameBlockly, flags: ["limit"] },
  { id: "game-offline", titleKey: "climateMap.sources.mindTitle", subtitleKey: "climateMap.sources.mindSubtitle", Icon: FaBrain, bg: "linear-gradient(135deg, #14233d, #6a3fa8)", cover: coverGameOffline, flags: ["limit"] },
];

const BUILTIN_PROVIDERS = BUILTIN_SOURCES.map((s) => s.id);

// Джерела, що самі озвучують тривоги вголос. Гучність чужого фрейму сайт змінити не може
// (браузер не дає доступу до звуку іншого домену), тож лише попереджаємо
const VOICE_SOURCES = new Set(["trivoga-online"]);

const GAME_SOURCES = new Set(["game-blockly", "game-offline"]);
// Міні-плеєр малює лише чужі фрейми й не рахує час ігор — там замість них Ventusky

// Фрейми, що можуть лишитися порожніми (захист сайту чи вхід) — даємо пряме посилання
const TV_SOURCE_URLS = {
  "lifecell-tv": "https://tv.lifecell.ua/",
  "sweet-tv": "https://sweet.tv/ua-uk",
};

// Джерела лише для України: на інших мовах сайту їх не показуємо
const UKRAINE_ONLY_SOURCES = new Set(["alerts-ua", "ukrainealarm", "trivoga-online", "saveecobot", "deepstate", "lifecell-tv", "sweet-tv"]);

// Показана ширина обкладинки: бічна панель або слайдер (браузер сам бере 180 чи 360 px з урахуванням щільності екрана)
const COVER_SIZES = "260px";
const SLIDER_COVER_SIZES = "180px";

// Підказка картки: повна назва, підпис (на вузькій картці обрізаний) і значення значків
const useCardHint = ({ title, subtitle, note, flags }) => {
  const flagLabel = useFlagLabel();
  return [title, subtitle, note, ...(flags || []).map(flagLabel)].filter(Boolean).join(" · ");
};
// Підказка кнопки на картці чіпляється до іконки всередині: сама кнопка лишається absolute
const ICON_HINT_STYLE = { width: "100%", height: "100%", alignItems: "center", justifyContent: "center" };

// Картка джерела; перетягується лише за ручку, щоб не заважати прокрутці на дотик
// editForm — форма редагування власного фрейму, що показується замість картки
// reorderReady — чи вже ввімкнено перетягування (див. SourceCardPlain).
// onNeedReorder(id, e) — увімкнути його, запам'ятавши натискання на ручку;
// takePendingDrag(id) — забрати це натискання. Зберігає його ClimateMap, бо при ввімкненні
// список змінює обгортку (div → Reorder.Group) і картки монтуються наново
const SourceItem = ({ item, isActive, onSelect, onDelete, onEdit, editForm, splitAvailable, isSplitChecked, splitLocked, onToggleSplit, isDarkMode, reorderReady, onNeedReorder, takePendingDrag }) => {
  const { t } = useTranslation();
  const controls = useDragControls();
  const { id, title, subtitle, note, flags, Icon, bg, frame, cover, favicon } = item;
  const hint = useCardHint(item);
  // Пам'ятаємо, яка саме іконка не завантажилась: після зміни адреси фрейму пробуємо нову
  const [failedFavicon, setFailedFavicon] = useState(null);
  const faviconFailed = failedFavicon === favicon;
  // Ручку затиснули ще до ввімкнення перетягування — починаємо тягнути, щойно картка стала Reorder.Item
  useEffect(() => {
    if (!reorderReady) return;
    const pendingEvent = takePendingDrag?.(id);
    if (pendingEvent) controls.start(pendingEvent);
  }, [reorderReady, controls, id, takePendingDrag]);
  // Поки картку тягнуть, підказку ручки ховаємо: вона лишалася на старому місці й перестрибувала за карткою
  const [dragging, setDragging] = useState(false);
  const wrapProps = reorderReady
    ? {
        value: id,
        forwardedAs: "div",
        dragListener: false,
        dragControls: controls,
        "data-dragging": dragging,
        onDragStart: () => setDragging(true),
        onDragEnd: () => setDragging(false),
      }
    : {};
  const Wrap = reorderReady ? SourceCardWrap : SourceCardPlain;
  if (editForm) {
    return <Wrap {...wrapProps}>{editForm}</Wrap>;
  }
  return (
    <Wrap {...wrapProps}>
      <Tooltip content={hint} placement="left" isDarkMode={isDarkMode} wrapperStyle={{ display: "block" }}>
        <SourceCard data-skin-photo=""
          type="button"
          $bg={bg}
          $active={isActive}
          aria-pressed={isActive}
          onClick={(e) => onSelect(id, e)}
        >
          <CardCorner $active={isActive}><FiPlay /></CardCorner>
          {cover ? (
            <CardImage srcSet={cover} sizes={COVER_SIZES} alt="" loading="lazy" draggable={false} />
          ) : favicon && !faviconFailed ? (
            <>
              <CardFaviconBackdrop src={favicon} alt="" draggable={false} />
              <CardFavicon>
                <img
                  src={favicon}
                  alt=""
                  draggable={false}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedFavicon(favicon)}
                />
              </CardFavicon>
            </>
          ) : frame ? (
            <CardInitial>{(title || "?").trim().charAt(0)}</CardInitial>
          ) : (
            <CardArt><Icon /></CardArt>
          )}
          <CardText>
            <CardTitleRow>
              <SourceFlags flags={flags} silent>
                {note && <CardNote><FaLock aria-hidden="true" /><span>{note}</span></CardNote>}
              </SourceFlags>
              <strong>{title}</strong>
            </CardTitleRow>
            <small>{subtitle}</small>
          </CardText>
        </SourceCard>
      </Tooltip>
      <DragHandle
        type="button"
        aria-label={t("climateMap.dragItem", { title })}
        onPointerDown={(e) => {
          if (reorderReady) controls.start(e);
          else onNeedReorder?.(id, e);
        }}
      >
        <Tooltip content={dragging ? null : t("climateMap.dragHint")} placement="left" isDarkMode={isDarkMode} wrapperStyle={ICON_HINT_STYLE}>
          <MdDragIndicator />
        </Tooltip>
      </DragHandle>
      {splitAvailable && (
        <SplitCheck $withDelete={!!frame}>
          {/* Tooltip обгортає вміст, а не плашку: input лишається absolute відносно SplitCheck, підказка кріпиться до квадрата */}
          <Tooltip content={t("climateMap.splitTooltip")} isDarkMode={isDarkMode}>
            <input
              type="checkbox"
              aria-label={t("climateMap.splitTooltip")}
              checked={isSplitChecked}
              disabled={splitLocked}
              onChange={() => onToggleSplit(id)}
            />
            <SplitBox aria-hidden="true"><FiCheck /></SplitBox>
            <SplitLabelText $iconOnly={!!frame}>{t("climateMap.splitLabel")}</SplitLabelText>
          </Tooltip>
        </SplitCheck>
      )}
      {frame && (
        <>
          <CardEdit
            type="button"
            aria-label={t("climateMap.editItem", { title })}
            onClick={() => onEdit(frame)}
          >
            <Tooltip content={t("climateMap.edit")} isDarkMode={isDarkMode} wrapperStyle={ICON_HINT_STYLE}>
              <FiEdit2 />
            </Tooltip>
          </CardEdit>
          <CardDelete
            type="button"
            aria-label={t("climateMap.deleteItem", { title })}
            onClick={() => onDelete(frame)}
          >
            <Tooltip content={t("climateMap.delete")} isDarkMode={isDarkMode} wrapperStyle={ICON_HINT_STYLE}>
              <FiX />
            </Tooltip>
          </CardDelete>
        </>
      )}
    </Wrap>
  );
};

// Картка джерела у мобільному слайдері налаштувань (без перетягування, поділу та видалення)
const MobileSourceCard = ({ item, isActive, onSelect }) => {
  const { id, title, subtitle, note, flags, Icon, bg, frame, cover, favicon } = item;
  const [faviconFailed, setFaviconFailed] = useState(false);
  const hint = useCardHint(item);
  const cardRef = useRef(null);

  // Активну картку одразу показуємо у слайдері; гортаємо лише сам слайдер, щоб панель не стрибала вертикально
  useEffect(() => {
    const card = cardRef.current;
    const slider = card?.parentElement;
    if (isActive && slider) slider.scrollLeft = card.offsetLeft - 12;
  }, [isActive]);

  return (
    <MobileSourceSlide ref={cardRef}>
      <Tooltip content={hint} placement="top" wrapperStyle={{ display: "block" }}>
        <SourceCard
          type="button"
          $bg={bg}
          $active={isActive}
          aria-pressed={isActive}
          onClick={() => onSelect(id)}
        >
          <CardCorner $active={isActive}><FiPlay /></CardCorner>
          {cover ? (
            <CardImage srcSet={cover} sizes={SLIDER_COVER_SIZES} alt="" loading="lazy" draggable={false} />
          ) : favicon && !faviconFailed ? (
            <>
              <CardFaviconBackdrop src={favicon} alt="" draggable={false} />
              <CardFavicon>
                <img
                  src={favicon}
                  alt=""
                  draggable={false}
                  referrerPolicy="no-referrer"
                  onError={() => setFaviconFailed(true)}
                />
              </CardFavicon>
            </>
          ) : frame ? (
            <CardInitial>{(title || "?").trim().charAt(0)}</CardInitial>
          ) : (
            <CardArt><Icon /></CardArt>
          )}
          <CardText>
            <CardTitleRow>
              <SourceFlags flags={flags} silent>
                {note && <CardNote><FaLock aria-hidden="true" /><span>{note}</span></CardNote>}
              </SourceFlags>
              <strong>{title}</strong>
            </CardTitleRow>
            <small>{subtitle}</small>
          </CardText>
        </SourceCard>
      </Tooltip>
    </MobileSourceSlide>
  );
};

// &&& — сильніше за вкладені правила батьків (як раніше інлайн-стиль)
const FrameSwitchRow = styled.div`
  &&& {
    display: flex;
    gap: 2px;
    padding: 2px;
    border-radius: 8px;
    background: rgba(255,255,255,0.08);
  }
`;
const SourceSwitchRow = styled.div`
  &&& {
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
    flex: 1 1 auto;
  }
`;
const SourceSelect = styled.select`
  &&& {
    flex: 1 1 auto;
    min-width: 0;
    max-width: 220px;
    height: 28px;
    padding: 0 6px;
    border: 1px solid rgba(255,179,108,0.55);
    border-radius: 6px;
    background: #1e1e24;
    color: #ffffff;
    color-scheme: dark;
    font: 600 12px system-ui, sans-serif;
    cursor: pointer;
    text-overflow: ellipsis;
  }
`;
const SavedFrames = styled.div`
  &&& {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
`;
const SavedEditBtn = styled.button`
  &&& {
    background: transparent;
    border: none;
    color: var(--brand-amber);
    cursor: pointer;
    font-size: 13px;
    padding: 2px 4px;
    border-radius: 4px;
    display: flex;
  }
`;
const SavedDeleteBtn = styled.button`
  &&& {
    background: transparent;
    border: none;
    color: rgba(255,80,80,0.7);
    cursor: pointer;
    font-size: 13px;
    padding: 2px 4px;
    border-radius: 4px;
  }
`;
const MiniPlayerNotice = styled.div`
  &&& {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #222;
    color: rgba(255,255,255,0.6);
    z-index: 5;
    padding: 20px;
    text-align: center;
  }
`;
const VoiceWarning = styled.p`
  &&& {
    max-width: 520px;
    margin: 4px auto;
    padding: 8px 12px;
    border-radius: 10px;
    background: rgba(255, 170, 0, 0.18);
    border: 1px solid rgba(255, 170, 0, 0.5);
  }
`;
const PipRoot = styled.div`
  &&& {
    display: flex;
    flex-direction: column;
    height: 100vh;
  }
`;
const PipToolbar = styled.div`
  &&& {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px;
    background: #111;
  }
`;
const PipStage = styled.div`
  &&& {
    position: relative;
    flex: 1;
    min-height: 0;
  }
`;
const PipLayer = styled.div`
  position: absolute;
  inset: 0;
  z-index: 0;
`;

// Перемикач «1 / 2» у міні-плеєрі; інлайн-стилі, бо стилі styled-components не потрапляють у вікно PiP
const MiniFrameSwitch = ({ value, onChange, titles }) => (
  <FrameSwitchRow
    role="group"
    onDoubleClick={(e) => e.stopPropagation()}
  >
    {[0, 1].map((index) => (
      <button
        key={index}
        type="button"
        aria-pressed={value === index}
        title={titles[index]}
        onClick={(e) => {
          e.stopPropagation();
          onChange(index);
        }}
        style={{
          minWidth: 28,
          padding: "4px 8px",
          border: "none",
          borderRadius: 6,
          background: value === index ? SIDEBAR_ACCENT : "transparent",
          color: value === index ? "#1a0800" : "rgba(255,255,255,0.75)",
          font: "600 12px system-ui, sans-serif",
          cursor: "pointer",
        }}
      >
        {index + 1}
      </button>
    ))}
  </FrameSwitchRow>
);

// Перемикач джерела в міні-плеєрі: ‹ [список] ›, стрілки — по колу.
// Лише inline-стилі: у вікні «картинка в картинці» немає стилів сторінки (styled-components туди не потрапляють).
// Кольори select і option задані явно — інакше список у системній темі стає білим із білим текстом
const MINI_BTN_STYLE = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
  width: 28,
  height: 28,
  padding: 0,
  border: "1px solid rgba(255,255,255,0.18)",
  borderRadius: 6,
  background: "rgba(255,255,255,0.08)",
  color: "#ffffff",
  fontSize: 18,
  cursor: "pointer",
};
const MINI_OPTION_STYLE = { background: "#1e1e24", color: "#ffffff" };
const MiniSourceSwitch = ({ sources, value, onChange, labels }) => {
  if (!sources.length) return null;
  const index = Math.max(0, sources.findIndex((item) => item.id === value));
  const go = (step) => onChange(sources[(index + step + sources.length) % sources.length].id);
  const stop = (e) => e.stopPropagation();
  return (
    <SourceSwitchRow
      role="group"
      aria-label={labels.group}
      onPointerDown={stop}
      onDoubleClick={stop}
    >
      <button type="button" style={MINI_BTN_STYLE} onClick={(e) => { stop(e); go(-1); }} aria-label={labels.prev} title={labels.prev}>‹</button>
      <SourceSelect
        value={sources[index].id}
        onChange={(e) => onChange(e.target.value)}
        onClick={stop}
        aria-label={labels.group}
        title={sources[index].title}
      >
        {sources.map((item) => (
          <option key={item.id} value={item.id} style={MINI_OPTION_STYLE}>{item.title}</option>
        ))}
      </SourceSelect>
      <button type="button" style={MINI_BTN_STYLE} onClick={(e) => { stop(e); go(1); }} aria-label={labels.next} title={labels.next}>›</button>
    </SourceSwitchRow>
  );
};

const customFrameBg = (id) => {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  return `linear-gradient(135deg, hsl(${hash}, 50%, 26%), hsl(${(hash + 40) % 360}, 60%, 46%))`;
};

// Іконка сайту для власних фреймів (на випадок помилки показуємо першу літеру назви)
const getFrameFavicon = (url) => {
  try {
    return `https://www.google.com/s2/favicons?domain=${new URL(url).hostname}&sz=128`;
  } catch {
    return null;
  }
};

const getFrameHost = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
};

// Чи дозволяє сайт вбудовування у фрейм: true / false, або null, якщо перевірити не вдалося.
// Заголовки чужого сайту видно лише з сервера — питаємо функцію Cloudflare /api/frame-check
const checkFrameEmbeddable = async (url) => {
  const path = `/api/frame-check?url=${encodeURIComponent(url)}`;
  // Під час локальної розробки функцій Cloudflare немає — беремо робочий сайт
  const endpoint = import.meta.env.DEV ? `https://stuxia.com${path}` : path;
  try {
    const res = await fetch(endpoint, { signal: AbortSignal.timeout(10000) });
    if (!res.ok || !res.headers.get("content-type")?.includes("application/json")) return null;
    const data = await res.json();
    return typeof data.embeddable === "boolean" ? data.embeddable : null;
  } catch {
    return null;
  }
};

const ClimateMap = ({ isDarkMode, isStickyBgMode, weatherCards, gpsEnabled }) => {
  const { t, i18n } = useTranslation();
  const isUkrainian = (i18n.resolvedLanguage || i18n.language) === "uk";
  const [lat, setLat] = useState(48.379);
  const [lon, setLon] = useState(31.165);
  const [zoom, setZoom] = useState(5);
  const [isControlsOpen, setIsControlsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [overlay, setOverlay] = useState("wind");
  const [isMapActive, setIsMapActive] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  // На весь екран саме карта (а не міні-плеєр) — тоді показуємо ряд джерел унизу
  const [isMapFullscreen, setIsMapFullscreen] = useState(false);
  const [isMiniPlayerOpen, setIsMiniPlayerOpen] = useState(false);
  const [pipWindow, setPipWindow] = useState(null);
  const [miniFrame, setMiniFrame] = useState(0);
  const [isMiniLoading, setIsMiniLoading] = useState(true);
  // На першому запуску відкривається Карта Стихії (там, де вона підключена); збережений вибір людини має пріоритет
  const [provider, setProvider] = useState("styxia");
  const [isPinned, setIsPinned] = useState(false);

  const [keyboardShortcutMode, setKeyboardShortcutMode] = useState("auto");
  const [isCoarsePointer, setIsCoarsePointer] = useState(false);
  const showKeyboardShortcuts =
    keyboardShortcutMode === "always" ||
    (keyboardShortcutMode === "auto" && !isCoarsePointer);

  useEffect(() => {
    const pointerQuery = window.matchMedia("(pointer: coarse)");
    const updatePointerType = () => setIsCoarsePointer(pointerQuery.matches);

    updatePointerType();
    pointerQuery.addEventListener("change", updatePointerType);

    return () =>
      pointerQuery.removeEventListener("change", updatePointerType);
  }, []);

  const [isWideLayout, setIsWideLayout] = useState(() =>
    typeof window !== "undefined" && window.matchMedia(WIDE_LAYOUT_QUERY).matches,
  );
  // Жарти/факти/поради є лише українською; на телефоні панель налаштувань і так на всю висоту
  const showFunTicker = isWideLayout && isUkrainian;
  const [isSplitEnabled, setIsSplitEnabled] = useState(false);
  const [secondProvider, setSecondProvider] = useState("windy");
  const [isLoadingSecond, setIsLoadingSecond] = useState(true);
  // Портретний планшет і телефон — один фрейм (половина була б ~280px)
  const [canSplit, setCanSplit] = useState(() =>
    typeof window !== "undefined" && window.matchMedia(SPLIT_QUERY).matches,
  );
  useEffect(() => {
    const query = window.matchMedia(SPLIT_QUERY);
    const update = () => setCanSplit(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const isSplitActive = canSplit && isSplitEnabled;
  const [isAddingFrame, setIsAddingFrame] = useState(false);
  // Плашки-підказки ТБ, закриті хрестиком (до перезавантаження сторінки)
  const [closedTvHints, setClosedTvHints] = useState([]);
  // Англійська Вікіпедія через Google Translate: сторінки перекладаються українською
  const [wikiTranslate, setWikiTranslate] = useState(false);
  const [sourceOrder, setSourceOrder] = useState([]);
  const [sourceQuery, setSourceQuery] = useState("");
  // Перетягування карток у бічній панелі — лише після першої взаємодії з нею (див. SourceCardPlain)
  const [isSourcesReorderReady, setIsSourcesReorderReady] = useState(false);
  const pendingSourceDragRef = useRef(null);
  const enableSourcesReorder = () => setIsSourcesReorderReady(true);
  const requestSourcesReorder = (id, event) => {
    pendingSourceDragRef.current = { id, event };
    setIsSourcesReorderReady(true);
  };
  const takePendingSourceDrag = (id) => {
    const pending = pendingSourceDragRef.current;
    if (!pending || pending.id !== id) return null;
    pendingSourceDragRef.current = null;
    return pending.event;
  };

  useEffect(() => {
    const wideQuery = window.matchMedia(WIDE_LAYOUT_QUERY);
    const updateLayout = () => setIsWideLayout(wideQuery.matches);

    updateLayout();
    wideQuery.addEventListener("change", updateLayout);

    return () => wideQuery.removeEventListener("change", updateLayout);
  }, []);

  const [miniPlayerPosition, setMiniPlayerPosition] = useState(() => {
    if (typeof window === "undefined") return { x: 24, y: 24 };
    return {
      x: Math.max(16, window.innerWidth - 360),
      y: Math.max(16, window.innerHeight - 260),
    };
  });
  const [miniPlayerSize, setMiniPlayerSize] = useState({
    width: 320,
    height: 220,
  });
  const mapWrapperRef = useRef(null);

  // Телефон: ряд джерел під мапою можна стиснути до рядка з назвою — мапа стає вищою. Пам'ятаємо вибір
  const birthdayOnMap = usePrefValue(BIRTHDAY_ON_MAP_KEY, "false") === "true";
  const [dockCollapsed, setDockCollapsed] = useState(() => {
    try {
      return localStorage.getItem("climate_dock_collapsed") === "1";
    } catch {
      return false;
    }
  });
  const toggleDockCollapsed = useCallback(() => {
    setDockCollapsed((v) => {
      try {
        localStorage.setItem("climate_dock_collapsed", v ? "0" : "1");
      } catch {
        /* сховище недоступне — просто не запам'ятаємо */
      }
      return !v;
    });
  }, []);

  // Windy не підлаштовується під нову ширину iframe: після зміни ширини мапа лишається вузькою,
  // а збоку просвічує фон. Тому після зміни ширини (з паузою, щоб не смикати під час тягання вікна)
  // перезавантажуємо iframe Windy — новий key змушує React створити його заново.
  const [windyReload, setWindyReload] = useState(0);
  const windyShown = isMapActive && (provider === "windy" || (isSplitActive && secondProvider === "windy"));
  useEffect(() => {
    const el = mapWrapperRef.current;
    if (!windyShown || !el || typeof ResizeObserver === "undefined") return undefined;
    let loadedWidth = el.clientWidth;
    let timer = null;
    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const width = el.clientWidth;
        if (Math.abs(width - loadedWidth) < 24) return;
        loadedWidth = width;
        setWindyReload((n) => n + 1);
      }, 500);
    });
    ro.observe(el);
    return () => {
      clearTimeout(timer);
      ro.disconnect();
    };
  }, [windyShown]);
  const miniPlayerRef = useRef(null);
  const dragStateRef = useRef(null);
  const resizeStateRef = useRef(null);

  const [customFrames, setCustomFrames] = useState([]);
  const [newFrameTitle, setNewFrameTitle] = useState("");
  const [newFrameUrl, setNewFrameUrl] = useState("");
  const [editingFrameId, setEditingFrameId] = useState(null);
  // Де відкрили редагування: "sidebar" — форма на місці картки, "settings" — у панелі налаштувань
  const [editingFrom, setEditingFrom] = useState(null);
  const [isCheckingFrame, setIsCheckingFrame] = useState(false);

  const orderedSources = useMemo(() => {
    const all = [
      ...BUILTIN_SOURCES.filter((s) => isUkrainian || !UKRAINE_ONLY_SOURCES.has(s.id)).map((s) => ({
        ...s,
        title: s.titleKey ? t(s.titleKey) : s.title,
        subtitle: s.subtitleKey ? t(s.subtitleKey) : s.subtitle,
        note: s.noteKey ? t(s.noteKey) : undefined,
      })),
      ...customFrames.map((frame) => ({
        id: frame.id,
        title: frame.title,
        subtitle: getFrameHost(frame.url) || t("climateMap.customWidget"),
        Icon: FaGlobe,
        bg: customFrameBg(frame.id),
        favicon: getFrameFavicon(frame.url),
        frame,
      })),
    ];
    const byId = new Map(all.map((item) => [item.id, item]));
    const ordered = sourceOrder.filter((id) => byId.has(id)).map((id) => byId.get(id));
    const placed = new Set(ordered.map((item) => item.id));
    // Нові вбудовані джерела, яких ще немає у збереженому порядку, ставимо одразу за їхнім сусідом зі списку
    all.forEach((item, i) => {
      if (placed.has(item.id) || item.frame) return;
      const at = i > 0 ? ordered.findIndex((x) => x.id === all[i - 1].id) : -1;
      if (i === 0) ordered.unshift(item);
      else if (at === -1) ordered.push(item);
      else ordered.splice(at + 1, 0, item);
      placed.add(item.id);
    });
    return [...ordered, ...all.filter((item) => !placed.has(item.id))];
  }, [customFrames, sourceOrder, t, isUkrainian]);

  // Шукаємо за назвою, підписом і адресою власного фрейму
  const filteredSources = useMemo(() => {
    const query = sourceQuery.trim().toLowerCase();
    if (!query) return orderedSources;
    return orderedSources.filter((item) =>
      [item.title, item.subtitle, item.frame?.url]
        .some((text) => text && text.toLowerCase().includes(query)),
    );
  }, [orderedSources, sourceQuery]);

  const [videoError, setVideoError] = useState(false);
  const turkeyScene = useTurkeyScene(); // вибраний вигляд Доміно й Кейт
  const turkeyVideoRef = useRef(null);
  const isGameShown =
    GAME_SOURCES.has(provider) || (isSplitActive && GAME_SOURCES.has(secondProvider));
  const gameSecondsLeft = useGameLimit(isMapActive && !isMiniPlayerOpen && isGameShown, mapWrapperRef);
  const isGameBlocked = (id) => GAME_SOURCES.has(id) && gameSecondsLeft === 0;
  // Офлайн-ігри та екран «ліміт вичерпано» не чекають ні фрейму, ні інтернету
  const isLocalPane = provider === "game-offline" || isGameBlocked(provider);
  const shouldShowLoader = !isMapActive || (!isLocalPane && (isLoading || !isOnline));
  const hasVoiceSource = VOICE_SOURCES.has(provider) || (isSplitActive && VOICE_SOURCES.has(secondProvider));
  // Вкладка видима і вікно у фокусі: після повернення з іншої програми/вкладки
  // відео має само запуститися знову (main.jsx ставить усі відео на паузу при прихованні)
  const pageActive = usePageActive();

  useEffect(() => {
    const video = turkeyVideoRef.current;
    if (!video) return;

    if (shouldShowLoader && pageActive) {
      const p = video.play();
      if (p !== undefined) p.catch(() => {});
    } else {
      video.pause();
    }
  }, [shouldShowLoader, pageActive, videoError, isMiniPlayerOpen]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
      setIsMapFullscreen(
        !!document.fullscreenElement && document.fullscreenElement === mapWrapperRef.current,
      );
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    const updateConnection = () => {
      setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    };

    updateConnection();
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);

    return () => {
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
    };
  }, []);

  useEffect(() => () => pipWindow?.close(), [pipWindow]);

  const handleSetProvider = async (newProvider) => {
    if (VOICE_SOURCES.has(newProvider) && newProvider !== provider) {
      // Угорі, щоб не накривати перемикач джерел під картою; тап по пораді її закриває.
      // id — щоб повторні перемикання не складали кілька однакових плашок
      toast(
        (shown) => (
          <span onClick={() => toast.dismiss(shown.id)} style={{ cursor: "pointer" }}>
            {t("climateMap.voiceWarning")}
          </span>
        ),
        { id: "voice-warning", position: "top-center", icon: <MdVolumeUp style={{ color: "#ffaa00", fontSize: "18px" }} />, duration: 6000 },
      );
    }
    setProvider(newProvider);
    try {
      await localforage.setItem("selected_climate_provider", newProvider);
    } catch (e) {
      console.error("Error saving climate provider:", e);
    }
  };

  // Не українською — українські джерела підміняємо Ventusky/Windy лише на екрані;
  // збережений вибір не чіпаємо, тож після повернення на українську він відновиться
  useEffect(() => {
    if (isUkrainian) return;
    if (UKRAINE_ONLY_SOURCES.has(provider)) setProvider("ventusky");
    if (UKRAINE_ONLY_SOURCES.has(secondProvider)) {
      setSecondProvider(provider === "windy" ? "ventusky" : "windy");
    }
  }, [isUkrainian, provider, secondProvider]);

  const handleSetSecondProvider = async (id) => {
    setSecondProvider(id);
    try {
      await localforage.setItem("climate_second_provider", id);
    } catch (e) {
      console.error("Error saving second provider:", e);
    }
  };

  const handleToggleSplit = async (enabled) => {
    setIsSplitEnabled(enabled);
    try {
      await localforage.setItem("climate_split_enabled", enabled);
    } catch (e) {
      console.error("Error saving split mode:", e);
    }
  };

  const handleActivateMap = async () => {
    setIsMapActive(true);
    toast.success(t("climateMap.mapEnabled"), { icon: <MdMap style={{ color: "#00ffe5", fontSize: "18px" }} />, duration: 1800 });
    try {
      await localforage.setItem("map_last_unlocked_time", Date.now());
    } catch (e) {
      console.error("Error saving map unlock time:", e);
    }
  };

  const handleDeactivateMap = async () => {
    setIsMapActive(false);
    toast(t("climateMap.mapDisabled"), { icon: <FaLock />, duration: 1800 });
    try {
      await localforage.removeItem("map_last_unlocked_time");
    } catch (e) {
      console.error("Error removing map unlock time:", e);
    }
  };

  // ── Режим створення міста: кнопка «Вибрати на мапі» (Hero) переносить сюди, на Карту Стихії,
  // де людина показує точку. Те саме робить і кнопка «+» на самій карті
  const [pickSignal, setPickSignal] = useState(0);
  const [dataLoaded, setDataLoaded] = useState(false);
  const dataLoadedRef = useRef(false);
  const wantPickRef = useRef(false);
  const startPick = () => {
    if (!isMapActive) handleActivateMap();
    handleSetProvider("styxia");
    setPickSignal((n) => n + 1);
    mapWrapperRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const startPickRef = useRef(startPick);
  startPickRef.current = startPick;
  useEffect(() => {
    // Збережений вибір джерела вантажиться не одразу й перекрив би наш — тому, поки він не готовий, чекаємо
    const onRequest = () => {
      takePendingMapPick();
      if (dataLoadedRef.current) startPickRef.current();
      else wantPickRef.current = true;
    };
    window.addEventListener(START_MAP_PICK_EVENT, onRequest);
    // Запит прийшов, поки карту ще не змонтовано (вона вантажиться, коли до неї доскролили)
    if (takePendingMapPick()) wantPickRef.current = true;
    return () => window.removeEventListener(START_MAP_PICK_EVENT, onRequest);
  }, []);
  useEffect(() => {
    if (!dataLoaded || !wantPickRef.current) return;
    wantPickRef.current = false;
    startPickRef.current();
  }, [dataLoaded]);

  // Кнопка налаштувань — лише назва, без підказок, що змінюються
  const settingsTitle = t("climateMap.settingsTitle");
  const settingsButtonContent = (
    <SettingsButtonLabel>
      <FiSettings aria-hidden="true" />
      <strong>{settingsTitle}</strong>
    </SettingsButtonLabel>
  );

  useEffect(() => {
    const loadData = async () => {
      try {

        const savedUserFrames = await localforage.getItem("climate_custom_user_frames");
        const frames = Array.isArray(savedUserFrames) ? savedUserFrames : [];
        setCustomFrames(frames);
        const savedOrder = await localforage.getItem("climate_source_order");
        if (Array.isArray(savedOrder)) setSourceOrder(savedOrder);
        const knownProviders = [...BUILTIN_PROVIDERS, ...frames.map((f) => f.id)];
        const applyProvider = (id) => {
          if (id && knownProviders.includes(id)) setProvider(id);
        };

        const savedProvider = await localforage.getItem("selected_climate_provider");
        applyProvider(savedProvider);

        const savedSecond = await localforage.getItem("climate_second_provider");
        if (savedSecond && knownProviders.includes(savedSecond)) setSecondProvider(savedSecond);
        const savedSplit = await localforage.getItem("climate_split_enabled");
        if (typeof savedSplit === "boolean") setIsSplitEnabled(savedSplit);

        const savedKeyboardShortcutMode = await localforage.getItem(
          "climate_keyboard_shortcut_mode",
        );
        if (["none", "auto", "always"].includes(savedKeyboardShortcutMode)) {
          setKeyboardShortcutMode(savedKeyboardShortcutMode);
        }

        const pinnedLoc = await localforage.getItem("pinned_map_location");
        if (pinnedLoc) {
          setLat(pinnedLoc.lat);
          setLon(pinnedLoc.lon);
          setZoom(pinnedLoc.zoom);
          if (pinnedLoc.overlay) setOverlay(pinnedLoc.overlay);
          applyProvider(pinnedLoc.provider);
          setIsPinned(true);
        }

        const lastUnlocked = await localforage.getItem("map_last_unlocked_time");
        const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
        if (lastUnlocked && Date.now() - lastUnlocked < SEVEN_DAYS_MS) {
          setIsMapActive(true);
        }
      } catch (error) {
        console.error("Error loading map data:", error);
      } finally {
        dataLoadedRef.current = true;
        setDataLoaded(true);
      }
    };
    loadData();
  }, []);

  // Фрейми прийшли з акаунта — показуємо їх без перезавантаження сторінки
  useEffect(() => {
    const reload = async () => {
      const saved = await localforage.getItem("climate_custom_user_frames");
      setCustomFrames(Array.isArray(saved) ? saved : []);
    };
    window.addEventListener(SOURCES_SYNCED_EVENT, reload);
    return () => window.removeEventListener(SOURCES_SYNCED_EVENT, reload);
  }, []);

  const saveCustomFrames = async (newFrames) => {
    setCustomFrames(newFrames);
    try {
      await localforage.setItem("climate_custom_user_frames", newFrames);
      markSourcesChanged();
    } catch (err) {
      console.error("Error saving custom frames:", err);
    }
  };

  const handleKeyboardShortcutModeChange = async (event) => {
    const mode = event.target.value;
    setKeyboardShortcutMode(mode);
    try {
      await localforage.setItem("climate_keyboard_shortcut_mode", mode);
    } catch (error) {
      console.error("Error saving keyboard shortcut mode:", error);
    }
  };

  const handleDeleteFrame = (id) => {
    const next = customFrames.filter((f) => f.id !== id);
    saveCustomFrames(next);
    if (editingFrameId === id) handleCancelAddFrame();
    if (provider === id) {
      handleSetProvider("ventusky");
    }
    if (secondProvider === id) {
      handleSetSecondProvider("windy");
    }
  };

  // Перевіряє адресу фрейму: повертає посилання або null (і показує, що не так).
  // Незмінену адресу при редагуванні повторно на вбудовування не перевіряємо.
  const resolveFrameUrl = async (raw, unchangedUrl) => {
    let targetUrl = raw.trim();
    const matchSrc = targetUrl.match(/src=["']([^"']+)["']/i);
    if (matchSrc) {
      targetUrl = matchSrc[1];
    }

    if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
      toast.error(t("climateMap.invalidUrl"));
      return null;
    }

    // Стихію саму в себе не вкладаємо (і будь-яку її сторінку)
    const targetHost = (getFrameHost(targetUrl) || "").replace(/^www\./, "");
    if (targetHost === "stuxia.com" || targetHost === window.location.hostname.replace(/^www\./, "")) {
      toast.error(t("climateMap.selfFrame"));
      return null;
    }

    if (targetUrl === unchangedUrl) return targetUrl;

    // Сайти з X-Frame-Options / CSP frame-ancestors у фреймі показують лише порожнє вікно
    setIsCheckingFrame(true);
    const embeddable = await checkFrameEmbeddable(targetUrl);
    setIsCheckingFrame(false);
    if (embeddable === false) {
      toast.error(t("climateMap.frameBlocked", { host: getFrameHost(targetUrl) || targetUrl }), { duration: 6000 });
      return null;
    }
    return targetUrl;
  };

  // true — місця для нового фрейму немає (і пояснюємо це)
  const isFrameLimitReached = () => {
    if (customFrames.length < MAX_CUSTOM_FRAMES) return false;
    toast.error(t("climateMap.frameLimit", { max: MAX_CUSTOM_FRAMES }));
    return true;
  };

  // Одна форма і для додавання, і для редагування (editingFrameId ≠ null)
  const handleAddFrame = async (e) => {
    e.preventDefault();
    if (!newFrameUrl.trim() || isCheckingFrame) return;

    const editing = editingFrameId ? customFrames.find((f) => f.id === editingFrameId) : null;
    if (!editing && isFrameLimitReached()) return;
    const targetUrl = await resolveFrameUrl(newFrameUrl, editing?.url);
    if (!targetUrl) return;

    const title = newFrameTitle.trim() || t("climateMap.customWidget");

    if (editing) {
      saveCustomFrames(customFrames.map((f) => (f.id === editing.id ? { ...f, title, url: targetUrl } : f)));
    } else {
      const newFrame = {
        id: "custom-" + Date.now(),
        title,
        url: targetUrl,
      };
      saveCustomFrames([...customFrames, newFrame]);
      setProvider(newFrame.id);
    }
    handleCancelAddFrame();
  };

  const handleCancelAddFrame = () => {
    setIsAddingFrame(false);
    setEditingFrameId(null);
    setEditingFrom(null);
    setNewFrameTitle("");
    setNewFrameUrl("");
  };

  const handleStartAddFrame = () => {
    if (isFrameLimitReached()) return;
    handleCancelAddFrame();
    setIsAddingFrame(true);
  };

  // Повноекранний режим: «+ Додати фрейм» відкриває налаштування одразу на формі власного фрейму
  const settingsFrameFormRef = useRef(null);
  const handleAddFrameFromStrip = () => {
    if (isFrameLimitReached()) return;
    handleCancelAddFrame();
    setIsControlsOpen(true);
    setTimeout(() => {
      const form = settingsFrameFormRef.current;
      if (!form) return;
      form.scrollIntoView({ block: "center", behavior: "smooth" });
      form.querySelector("input")?.focus({ preventScroll: true });
    }, 60);
  };

  const handleStartEditFrame = (frame, from = "sidebar") => {
    setIsAddingFrame(false);
    setEditingFrameId(frame.id);
    setEditingFrom(from);
    setNewFrameTitle(frame.title);
    setNewFrameUrl(frame.url);
  };

  // Під час перетягування порядок змінюється на кожному кроці — пишемо в сховище, коли рух затих
  const saveSourceOrderTimer = useRef(null);
  const handleReorderSources = (ids) => {
    setSourceOrder(ids);
    clearTimeout(saveSourceOrderTimer.current);
    saveSourceOrderTimer.current = setTimeout(() => {
      localforage.setItem("climate_source_order", ids).catch((err) => {
        console.error("Error saving source order:", err);
      });
    }, 400);
  };

  // Під час пошуку перетягуються лише знайдені картки: ставимо їх на ті самі місця в повному порядку
  const handleReorderVisibleSources = (ids) => {
    if (filteredSources.length === orderedSources.length) return handleReorderSources(ids);
    const visible = new Set(ids);
    const queue = [...ids];
    handleReorderSources(orderedSources.map((item) => (visible.has(item.id) ? queue.shift() : item.id)));
  };

  const sourceSearchField = (
    <SourceSearch $isDarkMode={isDarkMode} onClick={(e) => e.stopPropagation()}>
      <FiSearch />
      <input
        type="search"
        value={sourceQuery}
        onChange={(e) => setSourceQuery(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && setSourceQuery("")}
        placeholder={t("climateMap.searchSources")}
        aria-label={t("climateMap.searchSources")}
      />
      {sourceQuery && (
        <button type="button" aria-label={t("climateMap.clearSearch")} onClick={() => setSourceQuery("")}>
          <FiX />
        </button>
      )}
    </SourceSearch>
  );

  // Форма бічної панелі: внизу списку — додавання, на місці картки — редагування
  const sidebarFrameForm = (
    <SidebarAddForm
      $isDarkMode={isDarkMode}
      onSubmit={handleAddFrame}
      onKeyDown={(e) => e.key === "Escape" && handleCancelAddFrame()}
    >
      <FormInput
        $isDarkMode={isDarkMode}
        type="text"
        placeholder={t("climateMap.titlePlaceholderShort")}
        aria-label={t("climateMap.titlePlaceholderShort")}
        value={newFrameTitle}
        onChange={(e) => setNewFrameTitle(e.target.value)}
        autoFocus
      />
      <FormInput
        $isDarkMode={isDarkMode}
        type="text"
        placeholder={t("climateMap.urlPlaceholderShort")}
        aria-label={t("climateMap.urlPlaceholderShort")}
        value={newFrameUrl}
        onChange={(e) => setNewFrameUrl(e.target.value)}
        required
      />
      <div style={{ display: "flex", gap: "6px" }}>
        <FormButton type="submit" style={{ flex: 1 }} disabled={isCheckingFrame}>
          {isCheckingFrame
            ? t("climateMap.frameChecking")
            : t(editingFrameId ? "climateMap.save" : "climateMap.add")}
        </FormButton>
        <FormCancelButton $isDarkMode={isDarkMode} type="button" onClick={handleCancelAddFrame}>
          {t("climateMap.cancel")}
        </FormCancelButton>
      </div>
    </SidebarAddForm>
  );

  // Галочка на картці: додає джерело праворуч (максимум 2); повторна — повертає один фрейм
  const handleToggleSplitSource = (id) => {
    if (!isSplitActive) {
      if (id === provider) return;
      handleSetSecondProvider(id);
      handleToggleSplit(true);
    } else if (id === secondProvider) {
      handleToggleSplit(false);
    } else if (id === provider) {
      handleSetProvider(secondProvider);
      handleToggleSplit(false);
    } else {
      handleSetSecondProvider(id);
    }
    if (!isMapActive) handleActivateMap();
  };

  const handleSelectSource = (id) => {
    // Клік по картці правого фрейму міняє фрейми місцями
    if (isSplitActive && id === secondProvider) {
      handleSetSecondProvider(provider);
    }
    handleSetProvider(id);
    if (!isMapActive) handleActivateMap();
  };

  const handleConfirmDeleteFrame = (frame) => {
    if (window.confirm(t("climateMap.confirmDeleteFrame", { title: frame.title }))) {
      handleDeleteFrame(frame.id);
    }
  };



  const handlePinLocation = async (e) => {
    if (e) e.stopPropagation();
    try {
      await localforage.setItem("pinned_map_location", {
        lat,
        lon,
        zoom,
        overlay,
        provider,
      });
      await localforage.setItem("selected_climate_provider", provider);
      setIsPinned(true);
      toast.success(t("climateMap.locationPinned"), { duration: 3000, icon: <MdPlace style={{ color: "#00ffe5", fontSize: "18px" }} /> });
    } catch (error) {
      console.error("Error pinning location:", error);
      toast.error(t("climateMap.pinError"));
    }
  };

  const handleUnpin = async (e) => {
    if (e) e.stopPropagation();
    try {
      await localforage.removeItem("pinned_map_location");
      setIsPinned(false);
      toast(t("climateMap.locationUnpinned"), { icon: <MdPushPin style={{ fontSize: "18px" }} />, duration: 2000 });
    } catch (error) {
      console.error("Error unpinning location:", error);
    }
  };

  // Вікно, яке закриваємо самі, не закриваючи міні-плеєр
  const keepMiniForRef = useRef(null);
  const handleOpenMiniPlayer = async () => {
    // Окреме вікно поверх інших програм (Chrome, Edge на комп'ютері)
    if (window.documentPictureInPicture) {
      try {
        const pipWindow = await window.documentPictureInPicture.requestWindow({
          width: 440,
          height: 340,
        });

        // Вікно порожнє: переносимо стилі сайту (зокрема карти), інакше все буде без оформлення
        for (const sheet of document.styleSheets) {
          try {
            const style = pipWindow.document.createElement("style");
            style.textContent = [...sheet.cssRules].map((rule) => rule.cssText).join("\n");
            pipWindow.document.head.appendChild(style);
          } catch {
            if (!sheet.href) continue;
            const link = pipWindow.document.createElement("link");
            link.rel = "stylesheet";
            link.href = sheet.href;
            pipWindow.document.head.appendChild(link);
          }
        }
        for (const { name, value } of document.documentElement.attributes) {
          pipWindow.document.documentElement.setAttribute(name, value);
        }

        pipWindow.document.body.style.margin = "0";
        pipWindow.document.body.style.overflow = "hidden";
        pipWindow.document.body.style.background = "#1a1a1a";

        pipWindow.addEventListener("pagehide", () => {
          setPipWindow(null);
          if (keepMiniForRef.current !== pipWindow) setIsMiniPlayerOpen(false);
        });

        setPipWindow(pipWindow);
        setIsMiniPlayerOpen(true);
      } catch (err) {
        console.error("PiP API failed:", err);
        setIsMiniPlayerOpen(true);
      }
    } else {
      setIsMiniPlayerOpen(true);
    }
  };

  useEffect(() => {
    const handleMouseMove = (event) => {
      if (dragStateRef.current) {
        const { startX, startY, originX, originY } = dragStateRef.current;
        const nextX = Math.max(
          8,
          Math.min(window.innerWidth - 120, originX + event.clientX - startX),
        );
        const nextY = Math.max(
          8,
          Math.min(window.innerHeight - 80, originY + event.clientY - startY),
        );
        setMiniPlayerPosition({ x: nextX, y: nextY });
      }

      if (resizeStateRef.current) {
        const { startX, startY, width, height } = resizeStateRef.current;
        const nextWidth = Math.max(
          260,
          Math.min(window.innerWidth - 24, width + event.clientX - startX),
        );
        const nextHeight = Math.max(
          200,
          Math.min(window.innerHeight - 24, height + event.clientY - startY),
        );
        setMiniPlayerSize({ width: nextWidth, height: nextHeight });
      }
    };

    const handleMouseUp = () => {
      dragStateRef.current = null;
      resizeStateRef.current = null;
    };

    window.addEventListener("pointermove", handleMouseMove);
    window.addEventListener("pointerup", handleMouseUp);
    window.addEventListener("pointercancel", handleMouseUp);

    return () => {
      window.removeEventListener("pointermove", handleMouseMove);
      window.removeEventListener("pointerup", handleMouseUp);
      window.removeEventListener("pointercancel", handleMouseUp);
    };
  }, []);


  const toggleFullscreen = (targetRef = mapWrapperRef) => {
    if (!document.fullscreenElement) {
      if (targetRef.current?.requestFullscreen) {
        targetRef.current.requestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isControlsOpen && e.target.tagName !== "INPUT") {
        setIsControlsOpen(false);
        return;
      }
      if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;

      if (e.ctrlKey && e.altKey && !e.shiftKey && !e.metaKey) {
        switch (e.code) {
          case 'KeyM':
            e.preventDefault();
            if (isMapActive) handleDeactivateMap();
            else handleActivateMap();
            break;
          case 'KeyF':
            e.preventDefault();
            toggleFullscreen();
            break;
          case 'KeyP':
            e.preventDefault();
            if (isMiniPlayerOpen) {
              if (pipWindow) pipWindow.close();
              else setIsMiniPlayerOpen(false);
            } else {
              handleOpenMiniPlayer();
            }
            break;
          case 'KeyS': {
            e.preventDefault();
            const allSources = orderedSources.map((item) => item.id);
            setProvider((current) => {
              const idx = allSources.indexOf(current);
              const nextIdx = (idx + 1) % allSources.length;
              return allSources[nextIdx];
            });
            break;
          }
          case 'KeyO':
            e.preventDefault();
            if (isPinned) handleUnpin();
            else handlePinLocation();
            break;
          case 'KeyD':
            if (!canSplit) break;
            e.preventDefault();
            handleToggleSplit(!isSplitEnabled);
            break;
          case 'KeyK':
            e.preventDefault();
            setIsControlsOpen((prev) => !prev);
            break;
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMiniPlayerOpen, pipWindow, customFrames, orderedSources, isMapActive, isPinned, lat, lon, zoom, overlay, provider, isControlsOpen, canSplit, isSplitEnabled]);

  const handleMiniPlayerDragStart = (event) => {
    if (event.target.closest("button")) return;
    event.preventDefault();
    dragStateRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: miniPlayerPosition.x,
      originY: miniPlayerPosition.y,
    };
  };

  const handleMiniPlayerResizeStart = (event) => {
    event.preventDefault();
    event.stopPropagation();
    resizeStateRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      width: miniPlayerSize.width,
      height: miniPlayerSize.height,
    };
  };

  const buildEmbedUrl = (provider) => {
    if (provider === "windy") {
      return `https://embed.windy.com/embed2.html?lat=${lat}&lon=${lon}&zoom=${zoom}&level=surface&overlay=${overlay}&menu=&message=true&marker=`;
    }

    if (provider === "ventusky") {
      let vOverlay = overlay;
      if (overlay === "rain") vOverlay = "rain-3h";
      if (overlay === "temp") vOverlay = "temperature";
      if (overlay === "clouds") vOverlay = "cloud-cover";
      return `https://www.ventusky.com/?p=${lat};${lon};${zoom}&l=${vOverlay}`;
    }

    if (provider === "alerts-ua") {
      return "https://alerts.in.ua/";
    }

    if (provider === "ukrainealarm") {
      return "https://map.ukrainealarm.com/";
    }

    if (provider === "excalidraw") {
      return "https://excalidraw.com/";
    }

    if (provider === "saveecobot") {
      return "https://www.saveecobot.com/maps";
    }

    if (provider === "airtraffic") {
      return `https://globe.theairtraffic.com/?lat=${lat}&lon=${lon}&zoom=${zoom}`;
    }

    if (provider === "deepstate") {
      return "https://deepstatemap.live/";
    }

    if (provider === "trivoga-online") {
      return "https://xn--80adds5ajn.online/"; // тривога.online
    }

    if (provider === "blitzortung") {
      return `https://map.blitzortung.org/#${zoom}/${lat}/${lon}`;
    }

    if (provider === "cinema") {
      return "https://archive.org/details/feature_films";
    }

    if (provider === "wikipedia") {
      return wikiTranslate
        ? "https://en-m-wikipedia-org.translate.goog/?_x_tr_sl=en&_x_tr_tl=uk&_x_tr_hl=uk"
        : "https://en.m.wikipedia.org/";
    }

    if (TV_SOURCE_URLS[provider]) return TV_SOURCE_URLS[provider];

    if (provider === "game-blockly") {
      return `https://blockly.games/?lang=${i18n.resolvedLanguage || i18n.language}`;
    }

    const foundFrame = customFrames.find((f) => f.id === provider);
    if (foundFrame) {
      return foundFrame.url;
    }

    let vOverlay = overlay;
    if (overlay === "rain") vOverlay = "rain-3h";
    if (overlay === "temp") vOverlay = "temperature";
    if (overlay === "clouds") vOverlay = "cloud-cover";
    return `https://www.ventusky.com/?p=${lat};${lon};${zoom}&l=${vOverlay}`;
  };

  const embedUrl = useMemo(
    () => buildEmbedUrl(provider),
    [provider, lat, lon, zoom, overlay, customFrames, i18n.resolvedLanguage, wikiTranslate],
  );
  const secondEmbedUrl = useMemo(
    () => buildEmbedUrl(secondProvider),
    [secondProvider, lat, lon, zoom, overlay, customFrames, i18n.resolvedLanguage, wikiTranslate],
  );

  // Після закриття міні-плеєра фрейми монтуються наново — знову показуємо завантаження
  useEffect(() => {
    setIsLoading(isOnline);
  }, [provider, lat, lon, zoom, overlay, isOnline, isMiniPlayerOpen]);

  useEffect(() => {
    setIsLoadingSecond(isOnline);
  }, [secondProvider, lat, lon, zoom, overlay, isOnline, isSplitActive, isMiniPlayerOpen]);

  // Міні-плеєр показує один фрейм: перший або (коли їх два) обраний перемикачем «1 / 2»
  const miniShowsSecond = isSplitActive && miniFrame === 1;
  const miniRawId = miniShowsSecond ? secondProvider : provider;
  // Карта Стихії — не фрейм, а компонент, тому адреси в неї немає
  const miniShowsStyxia = miniRawId === "styxia";
  let miniEmbedUrl = miniShowsSecond ? secondEmbedUrl : embedUrl;
  if (miniShowsStyxia) miniEmbedUrl = "";
  else if (GAME_SOURCES.has(miniRawId)) miniEmbedUrl = buildEmbedUrl("ventusky");
  const miniFrameTitles = [provider, secondProvider].map(
    (id) => orderedSources.find((item) => item.id === id)?.title,
  );
  const miniFrameSwitch = isSplitActive && (
    <MiniFrameSwitch value={miniFrame} onChange={setMiniFrame} titles={miniFrameTitles} />
  );

  // Перемикання джерела прямо в міні-плеєрі: змінює той фрейм, що в ньому показано.
  // У режимі двох фреймів джерело іншого фрейму зі списку прибираємо — щоб не стало два однакових
  // Ігри в міні-плеєрі не працюють — там замість них Ventusky
  const miniCurrentId = GAME_SOURCES.has(miniRawId) ? "ventusky" : miniRawId;
  const miniOtherId = isSplitActive ? (miniShowsSecond ? provider : secondProvider) : null;
  const miniSources = orderedSources.filter((item) => item.id !== miniOtherId && !GAME_SOURCES.has(item.id));
  const handleMiniSelectSource = (id) => {
    if (id === miniCurrentId) return;
    if (miniShowsSecond) handleSetSecondProvider(id);
    else handleSetProvider(id);
  };
  const miniSourceSwitch = (
    <MiniSourceSwitch
      sources={miniSources}
      value={miniCurrentId}
      onChange={handleMiniSelectSource}
      labels={{ group: t("climateMap.mapSource"), prev: `${t("climateMap.prevMap")} (←)`, next: `${t("climateMap.nextMap")} (→)` }}
    />
  );

  // Стрілки ← → у вікні «картинка в картинці» теж перемикають карту (коли фокус не в iframe)
  const miniSwitchRef = useRef(null);
  miniSwitchRef.current = (step) => {
    if (!miniSources.length) return;
    const index = Math.max(0, miniSources.findIndex((item) => item.id === miniCurrentId));
    handleMiniSelectSource(miniSources[(index + step + miniSources.length) % miniSources.length].id);
  };
  useEffect(() => {
    if (!pipWindow) return undefined;
    const onKey = (e) => {
      if (e.target?.tagName === "SELECT" || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowLeft") miniSwitchRef.current?.(-1);
      if (e.key === "ArrowRight") miniSwitchRef.current?.(1);
    };
    pipWindow.document.addEventListener("keydown", onKey);
    return () => pipWindow.document.removeEventListener("keydown", onKey);
  }, [pipWindow]);

  useEffect(() => {
    setIsMiniLoading(isOnline);
  }, [miniEmbedUrl, isOnline, isMiniPlayerOpen]);

  const showFullscreenStrip = isMapFullscreen && !isMiniPlayerOpen;

  // Власна карта малюється не у фреймі, а компонентом
  const renderStyxiaMap = (onReady, isMini = false) =>
    (isMini || isMapActive) && isOnline && (
      <Suspense fallback={null}>
        <StyxiaMap key={`${lat},${lon},${zoom}`} lat={lat} lon={lon} zoom={zoom} onReady={onReady} weatherCards={weatherCards} gpsEnabled={gpsEnabled} isDarkMode={isDarkMode} pickSignal={pickSignal} onPick={reportMapPick} compact={isMini} />
      </Suspense>
    );

  const renderPane = (id, url, loading, onReady, label) => {
    if (isGameBlocked(id)) {
      return isMapActive && <LimitScreen as={motion.div} {...fade} role="status">{t("climateMap.games.over")}</LimitScreen>;
    }
    if (id === "styxia") return renderStyxiaMap(onReady);
    const timeLeft = isMapActive && GAME_SOURCES.has(id) && (
      <FrameBar>{t("climateMap.games.left", { time: formatGameTime(gameSecondsLeft) })}</FrameBar>
    );
    if (id === "game-offline") {
      return isMapActive && <><OfflineGames />{timeLeft}</>;
    }
    return (
      <>
        <StyledIframe
          key={id === "windy" ? `windy-${windyReload}` : "frame"}
          aria-label={label}
          src={isMapActive && isOnline ? url : undefined}
          $isLoading={loading}
          $isReady={isMapActive}
          onLoad={onReady}
          allowFullScreen
          sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
          referrerPolicy="strict-origin-when-cross-origin"
          loading="lazy"
        />
        {timeLeft}
        {isMapActive && id === "wikipedia" && (
          <FrameBar>
            <WikiToggle type="button" aria-pressed={wikiTranslate} onClick={() => setWikiTranslate((v) => !v)}>
              <FaLanguage aria-hidden="true" />
              {wikiTranslate ? t("climateMap.wiki.original") : t("climateMap.wiki.translate")}
            </WikiToggle>
          </FrameBar>
        )}
        <AnimatePresence>
        {isMapActive && TV_SOURCE_URLS[id] && !closedTvHints.includes(id) && (
          <FrameBar key="tv-hint" as={motion.div} {...fade}>
            <span>{t("climateMap.tv.hint")}</span>
            <a href={TV_SOURCE_URLS[id]} target="_blank" rel="noopener noreferrer">{t("climateMap.tv.open")}</a>
            <button type="button" aria-label={t("common.close")} title={t("common.close")} onClick={() => setClosedTvHints((list) => [...list, id])}>
              <FiX aria-hidden="true" />
            </button>
          </FrameBar>
        )}
        </AnimatePresence>
      </>
    );
  };

  return (
    <OuterContainer>
      {birthdayOnMap && (
        <Suspense fallback={null}>
          <BirthdayBanner />
        </Suspense>
      )}
      {/* На планшетах і ПК заголовок і кнопка налаштувань — у шапці бічної панелі */}
      {!isWideLayout && (
        <MobileHeader $isDarkMode={isDarkMode}>
          <AihelpTitle $isDarkMode={isDarkMode} $isStickyBgMode={isStickyBgMode}>
            <MapTitleContent>
              <FaMapLocationDot aria-hidden="true" />
              {/* Коротка назва: на телефоні повна обрізалась трикрапкою */}
              <span title={t("climateMap.title")}>{t("climateMap.titleShort")}</span>
            </MapTitleContent>
          </AihelpTitle>
          <MobileSettingsButton
            $isDarkMode={isDarkMode}
            type="button"
            onClick={() => setIsControlsOpen(true)}
            aria-label={settingsTitle}
            style={{ flex: "0 1 auto", minHeight: 34, padding: "4px 10px" }}
          >
            <SettingsButtonLabel>
              <FiSettings aria-hidden="true" />
              <strong>{t("climateMap.settingsShort")}</strong>
            </SettingsButtonLabel>
          </MobileSettingsButton>
        </MobileHeader>
      )}

      <Toaster
        position="bottom-center"
        toastOptions={{
          duration: 2500,
          style: {
            background: isDarkMode ? "rgba(20,24,36,0.97)" : "rgba(255,252,245,0.98)",
            color: isDarkMode ? "#f0e8d8" : "#2a1000",
            border: isDarkMode ? "1px solid rgba(255,179,108,0.25)" : "1px solid rgba(200,100,0,0.2)",
            borderRadius: "10px",
            fontSize: "13px",
            fontWeight: 500,
            boxShadow: isDarkMode
              ? "0 8px 32px rgba(0,0,0,0.5)"
              : "0 8px 32px rgba(0,0,0,0.12)",
            padding: "10px 14px",
          },
          success: {
            iconTheme: { primary: "#5dca70", secondary: isDarkMode ? "#111" : "#fff" },
          },
          error: {
            iconTheme: { primary: "#e07070", secondary: isDarkMode ? "#111" : "#fff" },
          },
        }}
      />

      <MapLayout $tall={dockCollapsed}>
      <MapWrapper
        ref={mapWrapperRef}
        $isFullscreen={isFullscreen}
        onClick={() => !isMapActive && handleActivateMap()}
      >
        <AnimatePresence>
        {isControlsOpen && (
          <MobileSettingsOverlay
            key="settings"
            as={motion.div}
            {...overlayMotion}
            $isDarkMode={isDarkMode}
            $stack={showFunTicker}
            // Повноекранний режим: нижня панель (джерела, пошук) лишається доступною під налаштуваннями
            $bottomInset={showFullscreenStrip ? FULLSCREEN_STRIP_HEIGHT : 0}
            onClick={() => setIsControlsOpen(false)}
          >
            <MobileSettingsPanel as={motion.div} {...panelMotion} $isDarkMode={isDarkMode} $joined={showFunTicker} onClick={(e) => e.stopPropagation()}>
              <MobileSettingsHeading $isDarkMode={isDarkMode}>
                <div>
                  <h2>
                    <span style={{ color: isDarkMode ? "#ffb36c" : "#8a4300" }}>{settingsTitle}</span>
                  </h2>
                </div>
                <Tooltip content={`${t("common.close")} · Esc`} placement="left" isDarkMode={isDarkMode}>
                  <MobileSettingsClose
                    $isDarkMode={isDarkMode}
                    type="button"
                    aria-label={t("common.close")}
                    aria-keyshortcuts="Escape"
                    onClick={() => setIsControlsOpen(false)}
                  >
                    ×
                  </MobileSettingsClose>
                </Tooltip>
              </MobileSettingsHeading>
              <SettingsGrid>
              <KeyboardSettingRow $isDarkMode={isDarkMode}>
                <FaKeyboard />
                <Dov>
                  <strong>{t("climateMap.shortcuts")}</strong>
                  <span>{t("climateMap.shortcutsDesc")}</span>
                </Dov>
                <KbdModeSelect
                  $isDarkMode={isDarkMode}
                  value={keyboardShortcutMode}
                  onChange={handleKeyboardShortcutModeChange}
                >
                  <option value="none">{t("climateMap.shortcutsNone")}</option>
                  <option value="auto">{t("climateMap.shortcutsAuto")}</option>
                  <option value="always">{t("climateMap.shortcutsAlways")}</option>
                </KbdModeSelect>
              </KeyboardSettingRow>

              {/* ── Карта ── */}
              {/* На ПК підпис ховається, щоб блоки йшли однією сіткою 3 + 2 */}
              <SettingLabel $isDarkMode={isDarkMode} $hideOnDesktop>{t("climateMap.mapLabel")}</SettingLabel>

              <MobileSetting
                $isDarkMode={isDarkMode}
                $active={isMapActive}
                $danger={isMapActive}
                type="button"
                onClick={() => isMapActive ? handleDeactivateMap() : handleActivateMap()}
              >
                <GiLockedChest />
                <Dov>
                  <strong>{t(isMapActive ? "climateMap.deactivateMap" : "climateMap.activateMap")}</strong>
                  <span>
                    {t(isMapActive ? "climateMap.deactivateMapDesc" : "climateMap.activateMapDesc")}
                  </span>
                  <StatusBadge $isDarkMode={isDarkMode} $on={isMapActive}>
                    {isMapActive ? `● ${t("climateMap.statusOn")}` : `○ ${t("climateMap.statusOff")}`}
                  </StatusBadge>
                </Dov>
                <KeyboardShortcut $visible={showKeyboardShortcuts}>Ctrl + Alt + M</KeyboardShortcut>
              </MobileSetting>

              <MobileSetting
                $isDarkMode={isDarkMode}
                $active={isPinned}
                type="button"
                onClick={isPinned ? handleUnpin : handlePinLocation}
              >
                <BsFillPinAngleFill />
                <Dov>
                  <strong>{t(isPinned ? "climateMap.unpinLocation" : "climateMap.pinLocation")}</strong>
                  <span>
                    {t(isPinned ? "climateMap.unpinLocationDesc" : "climateMap.pinLocationDesc")}
                  </span>
                  <StatusBadge $isDarkMode={isDarkMode} $on={isPinned}>
                    {isPinned ? `● ${t("climateMap.statusPinned")}` : `○ ${t("climateMap.statusUnpinned")}`}
                  </StatusBadge>
                </Dov>
                <KeyboardShortcut $visible={showKeyboardShortcuts}>Ctrl + Alt + O</KeyboardShortcut>
              </MobileSetting>

              <MobileSetting $isDarkMode={isDarkMode} type="button" onClick={() => toggleFullscreen()}>
                <LuFullscreen />
                <Dov>
                  <strong>{t(isFullscreen ? "climateMap.collapseMap" : "climateMap.openFullscreen")}</strong>
                  <span>{t("climateMap.fullscreenDesc")}</span>
                </Dov>
                <KeyboardShortcut $visible={showKeyboardShortcuts}>Ctrl + Alt + F</KeyboardShortcut>
              </MobileSetting>

              <MobileSetting $isDarkMode={isDarkMode} type="button" onClick={handleOpenMiniPlayer}>
                <CgMiniPlayer />
                <Dov>
                  <strong>{t("climateMap.miniPlayer")}</strong>
                  <span>{t("climateMap.miniPlayerDesc")}</span>
                </Dov>
                <KeyboardShortcut $visible={showKeyboardShortcuts}>Ctrl + Alt + P</KeyboardShortcut>
              </MobileSetting>
              </SettingsGrid>

              {/* ── Джерело (на планшетах і ПК — у бічній панелі) ── */}
              {!isWideLayout && (<>
              <SettingLabel $isDarkMode={isDarkMode}>{t("climateMap.mapSource")}</SettingLabel>

              <MobileSettingSelectGroup $isDarkMode={isDarkMode} onClick={(e) => e.stopPropagation()}>
                <MobileSetting
                  $isDarkMode={isDarkMode}
                  style={{ background: "none", border: "none", borderRadius: 0, margin: 0, padding: "10px 12px", pointerEvents: "none" }}
                  type="button"
                >
                  <FaMapLocationDot />
                  <Dov>
                    <strong>{t("climateMap.mapSource")}</strong>
                    <span>{t("climateMap.mapSourceDesc")}</span>
                  </Dov>
                  <KeyboardShortcut $visible={showKeyboardShortcuts}>Ctrl + Alt + S</KeyboardShortcut>
                </MobileSetting>
                <div style={{ padding: "0 12px 2px" }}>{sourceSearchField}</div>
                <MobileSourceSlider $isDarkMode={isDarkMode} aria-label={t("climateMap.sourcesAria")}>
                  {filteredSources.length === 0 && (
                    <SourcesEmpty $isDarkMode={isDarkMode}>{t("climateMap.noSourcesFound")}</SourcesEmpty>
                  )}
                  {filteredSources.map((item) => (
                    <MobileSourceCard
                      key={item.id}
                      item={item}
                      isActive={provider === item.id}
                      onSelect={handleSetProvider}
                    />
                  ))}
                </MobileSourceSlider>
                <div style={{ padding: "0 12px 10px" }}><FlagsLegend isDarkMode={isDarkMode} /></div>
              </MobileSettingSelectGroup>
              </>)}

              {/* ── Власні фрейми: телефон, а також повноекранний режим (бічна панель тоді поза екраном) ── */}
              {(!isWideLayout || isMapFullscreen) && (<>
              <SettingLabel $isDarkMode={isDarkMode}>{t("climateMap.customFrame")}</SettingLabel>

              <AddFrameForm ref={settingsFrameFormRef} $isDarkMode={isDarkMode} onSubmit={handleAddFrame} onClick={(e) => e.stopPropagation()}>
                <FormInput
                  $isDarkMode={isDarkMode}
                  type="text"
                  placeholder={t("climateMap.titlePlaceholder")}
                  value={newFrameTitle}
                  onChange={(e) => setNewFrameTitle(e.target.value)}
                />
                <InputContainer>
                  <FormInput
                    $isDarkMode={isDarkMode}
                    type="text"
                    placeholder={t("climateMap.urlPlaceholder")}
                    value={newFrameUrl}
                    onChange={(e) => setNewFrameUrl(e.target.value)}
                    style={{ width: "100%", paddingRight: "88px" }}
                    required
                  />
                  <FormButton
                    type="submit"
                    disabled={isCheckingFrame}
                    style={{
                      position: "absolute",
                      right: "4px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      padding: "6px 14px",
                    }}
                  >
                    {isCheckingFrame
                      ? t("climateMap.frameChecking")
                      : t(editingFrameId ? "climateMap.save" : "climateMap.add")}
                  </FormButton>
                </InputContainer>
                {editingFrameId && (
                  <FormCancelButton $isDarkMode={isDarkMode} type="button" onClick={handleCancelAddFrame}>
                    {t("climateMap.cancel")}
                  </FormCancelButton>
                )}

                {customFrames.length > 0 && (
                  <SavedFrames>
                    <span style={{ fontSize: "10px", color: isDarkMode ? "rgba(255,255,255,0.35)" : "rgba(100,50,0,0.45)", letterSpacing: "0.05em", textTransform: "uppercase" }}>{t("climateMap.saved")}</span>
                    {customFrames.map((frame) => (
                      <div key={frame.id} style={{ display: "flex", alignItems: "center", gap: "4px", background: isDarkMode ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)", padding: "6px 10px", borderRadius: "7px", border: frame.id === editingFrameId ? "1px solid rgba(255,179,108,0.7)" : isDarkMode ? "1px solid rgba(255,255,255,0.07)" : "1px solid rgba(0,0,0,0.08)" }}>
                        <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "12px", color: isDarkMode ? "rgba(255,255,255,0.8)" : "rgba(30,10,0,0.8)" }}>{frame.title}</span>
                        <SavedEditBtn
                          type="button"
                          onClick={() => handleStartEditFrame(frame, "settings")}
                          title={t("climateMap.edit")}
                          aria-label={t("climateMap.editItem", { title: frame.title })}
                        >
                          <FiEdit2 />
                        </SavedEditBtn>
                        <SavedDeleteBtn
                          type="button"
                          onClick={() => handleDeleteFrame(frame.id)}
                          title={t("climateMap.delete")}
                        >
                          <MdDeleteOutline aria-hidden="true" style={{ verticalAlign: "-2px", fontSize: "16px" }} />
                        </SavedDeleteBtn>
                      </div>
                    ))}
                  </SavedFrames>
                )}
              </AddFrameForm>
              </>)}

            </MobileSettingsPanel>
            {showFunTicker && <FunTicker isDarkMode={isDarkMode} />}
          </MobileSettingsOverlay>
        )}
        </AnimatePresence>

        {isMiniPlayerOpen ? (
          <MiniPlayerNotice>
            {t("climateMap.closeMiniPlayerHint")}
          </MiniPlayerNotice>
        ) : (
          <>
            <Loader
              aria-hidden={!shouldShowLoader}
              style={{ visibility: shouldShowLoader ? "visible" : "hidden" }}
            >
                {turkeyScene ? (
                  <TurkeyVideoFrame>
                    <TurkeyVideo as="img" $look src={shouldShowLoader ? turkeyScene.src : turkeyScene.still} alt="" />
                  </TurkeyVideoFrame>
                ) : !canPlayAlphaWebm ? (
                  <TurkeyVideoFrame>
                    <TurkeyVideo as="img" src={turkeyStill} alt="" />
                  </TurkeyVideoFrame>
                ) : !videoError && (
                  <TurkeyVideoFrame>
                    <TurkeyVideo
                      ref={turkeyVideoRef}
                      src={turkey}
                      autoPlay
                      loop
                      muted
                      playsInline
                      preload="auto"
                      onCanPlay={(e) => {
                        if (shouldShowLoader) {
                          const p = e.target.play();
                          if (p !== undefined) p.catch(() => {});
                        }
                      }}
                      onError={() => setVideoError(true)}
                    />
                  </TurkeyVideoFrame>
                )}
                <p style={{ fontSize: "16px" }}>
                  {!isOnline
                    ? t("climateMap.checkInternet")
                    : !isMapActive
                      ? t("climateMap.clickToActivate")
                      : t("climateMap.loading")}
                </p>
                {hasVoiceSource && (
                  <VoiceWarning>
                    <MdVolumeUp aria-hidden="true" style={{ verticalAlign: "-3px", marginRight: "4px" }} />
                    {t("climateMap.voiceWarning")}
                  </VoiceWarning>
                )}
                <p>{t("climateMap.credits")}</p>
                <p>{t("climateMap.settingsHint")}</p>
            </Loader>
            <FramesGrid
              $split={isSplitActive}
              $bottomInset={showFullscreenStrip ? FULLSCREEN_STRIP_HEIGHT : 0}
            >
              <FramePane>
                {renderPane(provider, embedUrl, isLoading, () => setIsLoading(false), "Weather Map")}
              </FramePane>
              {isSplitActive && (
                <FramePane>
                  {renderPane(secondProvider, secondEmbedUrl, isLoadingSecond, () => setIsLoadingSecond(false), `Weather Map (${t("climateMap.secondFrame")})`)}
                </FramePane>
              )}
            </FramesGrid>
          </>
        )}

        <AnimatePresence>
        {showFullscreenStrip && (
          <FullscreenStripBar key="strip" as={motion.div} {...riseIn} $isDarkMode={isDarkMode}>
            {/* Бічна панель у повноекранному режимі поза екраном — налаштування й пошук тут */}
            <FullscreenStripTools>
              <FullscreenSettingsButton
                $isDarkMode={isDarkMode}
                type="button"
                onClick={() => setIsControlsOpen(true)}
                aria-label={settingsTitle}
                title={settingsTitle}
              >
                <FiSettings />
                <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{settingsTitle}</span>
              </FullscreenSettingsButton>
              {sourceSearchField}
            </FullscreenStripTools>
            <FullscreenSourcesStrip
              $isDarkMode={isDarkMode}
              aria-label={t("climateMap.sourcesAria")}
              onWheel={(e) => {
                if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) e.currentTarget.scrollLeft += e.deltaY;
              }}
            >
              {filteredSources.length === 0 && (
                <SourcesEmpty $isDarkMode={isDarkMode}>{t("climateMap.noSourcesFound")}</SourcesEmpty>
              )}
              {filteredSources.map((item) => (
                <MobileSourceCard
                  key={item.id}
                  item={item}
                  isActive={provider === item.id || (isSplitActive && secondProvider === item.id)}
                  onSelect={handleSelectSource}
                />
              ))}
              <MobileSourceSlide>
                <FullscreenAddTile
                  $isDarkMode={isDarkMode}
                  type="button"
                  onClick={handleAddFrameFromStrip}
                  aria-label={t("climateMap.addOwnFrame")}
                  title={t("climateMap.addOwnFrame")}
                >
                  <FiPlus />
                  <span>{t("climateMap.addYourFrame")}</span>
                </FullscreenAddTile>
              </MobileSourceSlide>
            </FullscreenSourcesStrip>
          </FullscreenStripBar>
        )}
        </AnimatePresence>
      </MapWrapper>

      {isWideLayout && (
        <SourcesSidebar
          $isDarkMode={isDarkMode}
          aria-label={t("climateMap.sourcesAria")}
          layoutScroll={isSourcesReorderReady}
          onPointerEnter={isSourcesReorderReady ? undefined : enableSourcesReorder}
          onFocus={isSourcesReorderReady ? undefined : enableSourcesReorder}
        >
          <SidebarHeader $isDarkMode={isDarkMode}>
            <SidebarTitle $isDarkMode={isDarkMode}>
              <MapTitleContent>
                <FaMapLocationDot aria-hidden="true" />
                {t("climateMap.title")}
              </MapTitleContent>
            </SidebarTitle>
            {/* Поки налаштування відкриті, кнопка підсвічена і закриває їх повторним натисканням */}
            <SidebarSettingsButton
              $isDarkMode={isDarkMode}
              $active={isControlsOpen}
              type="button"
              onClick={() => setIsControlsOpen((open) => !open)}
              aria-label={settingsTitle}
              aria-expanded={isControlsOpen}
            >
              {isControlsOpen ? (
                <SettingsButtonLabel style={{ flexDirection: "column" }}>
                  <strong>{settingsTitle}</strong>
                  <SettingsCloseHint>{t("common.close")} · Esc</SettingsCloseHint>
                </SettingsButtonLabel>
              ) : settingsButtonContent}
            </SidebarSettingsButton>
            {/* Пошук у липкій шапці — лишається видимим під час прокрутки карток */}
            {sourceSearchField}
          </SidebarHeader>
          <SourcesScroll>
            {filteredSources.length === 0 && (
              <SourcesEmpty $isDarkMode={isDarkMode}>{t("climateMap.noSourcesFound")}</SourcesEmpty>
            )}
            {(() => {
              const cards = filteredSources.map((item) => (
                <SourceItem
                  key={item.id}
                  item={item}
                  isActive={provider === item.id || (isSplitActive && secondProvider === item.id)}
                  onSelect={handleSelectSource}
                  onDelete={handleConfirmDeleteFrame}
                  onEdit={handleStartEditFrame}
                  editForm={item.frame && item.id === editingFrameId && editingFrom === "sidebar" ? sidebarFrameForm : null}
                  splitAvailable={canSplit}
                  isSplitChecked={isSplitActive && (item.id === provider || item.id === secondProvider)}
                  splitLocked={!isSplitActive && item.id === provider}
                  onToggleSplit={handleToggleSplitSource}
                  isDarkMode={isDarkMode}
                  reorderReady={isSourcesReorderReady}
                  onNeedReorder={requestSourcesReorder}
                  takePendingDrag={takePendingSourceDrag}
                />
              ));
              return isSourcesReorderReady ? (
                <Reorder.Group
                  axis="y"
                  as="div"
                  values={filteredSources.map((item) => item.id)}
                  onReorder={handleReorderVisibleSources}
                  style={SOURCES_LIST_STYLE}
                >
                  {cards}
                </Reorder.Group>
              ) : (
                <div style={SOURCES_LIST_STYLE}>{cards}</div>
              );
            })()}

            {isAddingFrame ? (
              sidebarFrameForm
            ) : (
              <AddSourceTile
                $isDarkMode={isDarkMode}
                type="button"
                aria-label={t("climateMap.addOwnFrame")}
                title={t("climateMap.addOwnFrame")}
                onClick={handleStartAddFrame}
              >
                <FiPlus />
                <span>{t("climateMap.addYourFrame")}</span>
              </AddSourceTile>
            )}
            <FlagsLegend isDarkMode={isDarkMode} />
          </SourcesScroll>
        </SourcesSidebar>
      )}
      </MapLayout>

      {/* Телефон: бічної панелі джерел немає — перемикаємо рядами іконок і цифр */}
      {!isWideLayout && (
        <SourceDock
          sources={orderedSources}
          activeId={provider}
          isDarkMode={isDarkMode}
          labels={{ group: t("climateMap.mapSource"), prev: t("climateMap.prevMap"), next: t("climateMap.nextMap"), add: t("climateMap.addOwnFrame"), collapse: t("climateMap.styxia.legendCollapse"), expand: t("climateMap.styxia.legendExpand"), more: t("climateMap.dockMore") }}
          hint={t("climateMap.dockHint")}
          onSelect={handleSelectSource}
          onReorder={handleReorderSources}
          onAdd={handleAddFrameFromStrip}
          collapsed={dockCollapsed}
          onToggleCollapsed={toggleDockCollapsed}
        />
      )}

      {pipWindow ? (
        createPortal(
          <StyleSheetManager target={pipWindow.document.head}>
          <PipRoot>
            {/* Панель міні-плеєра: перемикач карти ‹ [список] › і (якщо два фрейми) «1 / 2» */}
            <PipToolbar>
              {miniSourceSwitch}
              {miniFrameSwitch}
            </PipToolbar>
            {miniShowsStyxia ? (
              <PipStage>
                {renderStyxiaMap(() => setIsMiniLoading(false), true)}
              </PipStage>
            ) : (
              <StyledIframe
                aria-label="Weather Map (PiP)"
                src={miniEmbedUrl}
                $isLoading={isMiniLoading}
                $isReady={true}
                onLoad={() => setIsMiniLoading(false)}
                allowFullScreen
                sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                referrerPolicy="strict-origin-when-cross-origin"
                style={{ width: "100%", flex: 1, minHeight: 0, border: "none" }}
              />
            )}
          </PipRoot>
          </StyleSheetManager>,
          pipWindow.document.body
        )
      ) : null}
      <AnimatePresence>
      {isMiniPlayerOpen && !pipWindow && (
        <MiniPlayerWindow
          key="mini"
          as={motion.div}
          {...popIn}
          ref={miniPlayerRef}
          onDoubleClick={() => setIsMiniPlayerOpen(false)}
          style={{
            left: miniPlayerPosition.x,
            top: miniPlayerPosition.y,
            width: miniPlayerSize.width,
            height: miniPlayerSize.height,
          }}
        >
          <MiniPlayerHeader style={{ touchAction: "none" }} onPointerDown={handleMiniPlayerDragStart}>
            <MiniHeaderTitle>
              {t("climateMap.miniMapTitle")}
            </MiniHeaderTitle>
            <MiniHeaderButtons>
              {miniSourceSwitch}
              {miniFrameSwitch}
              <ActionButton
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFullscreen(miniPlayerRef);
                }}
              >
                {isFullscreen ? t("climateMap.collapse") : <MdFullscreen aria-hidden="true" style={{ fontSize: "18px", verticalAlign: "-4px" }} />}
              </ActionButton>
              <ActionButton
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMiniPlayerOpen(false);
                }}
              >
                ✕
              </ActionButton>
            </MiniHeaderButtons>
          </MiniPlayerHeader>

          <MiniPlayerBody>
            {isMiniLoading && (
              <Loader>
                <p>{t("climateMap.loading")}</p>
              </Loader>
            )}
            {miniShowsStyxia ? (
              // Подвійний клік по карті — це масштаб, а не закриття міні-плеєра
              <PipLayer onDoubleClick={(e) => e.stopPropagation()}>
                {renderStyxiaMap(() => setIsMiniLoading(false), true)}
              </PipLayer>
            ) : (
              <StyledIframe
                aria-label="Weather Map Mini"
                src={miniEmbedUrl}
                $isLoading={isMiniLoading}
                $isReady={true}
                onLoad={() => setIsMiniLoading(false)}
                allowFullScreen
                sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                referrerPolicy="strict-origin-when-cross-origin"
                loading="lazy"
              />
            )}
            <ResizeHandle style={{ touchAction: "none", zIndex: 1 }} onPointerDown={handleMiniPlayerResizeStart} />
          </MiniPlayerBody>
        </MiniPlayerWindow>
      )}
      </AnimatePresence>
    </OuterContainer>
  );
};

export default ClimateMap;
