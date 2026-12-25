import React, { useState, useEffect, useMemo, useRef } from "react";
import styled, { css, keyframes } from "styled-components";
import {
  FiActivity,
  FiAlertTriangle,
  FiArrowDownLeft,
  FiArrowDownRight,
  FiArrowUpLeft,
  FiArrowUpRight,
  FiCornerLeftUp,
  FiGitMerge,
  FiRadio,
  FiRefreshCw,
  FiAperture,
  FiBox,
  FiImage,
  FiInfo,
  FiUpload,
  FiAlertCircle,
  FiEdit3,
  FiFileText,
  FiStar,
  FiBold,
  FiCheck,
  FiChevronDown,
  FiCircle,
  FiCloud,
  FiCode,
  FiCrosshair,
  FiDroplet,
  FiEdit2,
  FiLayers,
  FiLock,
  FiMaximize,
  FiMinus,
  FiMoon,
  FiMousePointer,
  FiMove,
  FiPenTool,
  FiPlay,
  FiPlus,
  FiRotateCcw,
  FiSidebar,
  FiSliders,
  FiSquare,
  FiSunset,
  FiSun,
  FiType,
  FiUnderline,
  FiX,
  FiZap,
} from "react-icons/fi";
import {
  useDecorator,
  getUniqueSelector,
  buildOverridesCss,
  CUBE_DEFAULT_DEPTH,
  CUBE_DEFAULT_DIR,
  CUBE_DIRECTIONS,
} from "./DecoratorContext";
import { parseCssUrl } from "./decoratorSounds";
import { CLICK_EFFECTS, playClickEffect } from "./decoratorEffects";
import {
  ensureDecoratorFont,
  fontStyles,
  GOOGLE_FONTS,
  parseFontSrc,
} from "./decoratorFonts";
import { STYKHIIA_FONTS } from "../../utils/stykhiiaFont";
import { listFontPacks, saveFontPack } from "../../utils/customFonts";
import { readFontPack } from "../../utils/customFontImport";
import {
  COLOR_SUGGESTIONS,
  GRADIENT_SUGGESTIONS,
  isRiskyProp,
  isSlowValue,
  PROPERTY_SUGGESTIONS,
  VALUE_SUGGESTIONS,
  suggestionsFor,
} from "./decoratorSuggestions";

import i18n from "../../i18n/i18n.js";
import { lockedText } from "../../skins/skinStore.js";
import DecoratorPresetPicker, { GroupFold, GroupLabel, PanelGroup } from "./DecoratorPresetPicker.jsx";
import DecoratorLive from "./DecoratorLive.jsx";
import DecoratorTree from "./DecoratorTree.jsx";
import PanelResizer from "./PanelResizer.jsx";
import { DEFAULT_WIDTH } from "./panelWidth";
import { isSelectable } from "./decoratorDom";
const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

// Кольори Декоратора — у гамі «Параметрів», але з власним помаранчевим акцентом
// (як рамка вибору елемента). Модалка живе поза «Параметрами», тож токени свої.
const DARK_TOKENS = css`
  --d-ink: 255, 255, 255;
  --d-bg: #1c1c1f;
  --d-panel: #202024;
  --d-tile: rgba(255, 255, 255, 0.035);
  --d-input: #2b2b30;
  --d-input-hover: #323238;
  --d-text: #f3f3f3;
  --d-text-2: #c5c5c5;
  --d-muted: #a0a0a0;
  --d-accent: var(--brand-amber);
  --d-accent-rgb: 255, 179, 108;
  --d-on-accent: #1c1c1f;
  --d-red: #ff8a8a;
`;

const LIGHT_TOKENS = css`
  --d-ink: 0, 0, 0;
  --d-bg: #f4f5f7;
  --d-panel: #ffffff;
  --d-tile: #ffffff;
  --d-input: #ffffff;
  --d-input-hover: #f3f4f6;
  --d-text: #111827;
  --d-text-2: #374151;
  --d-muted: #5b6270;
  --d-accent: #c2410c;
  --d-accent-rgb: 194, 65, 12;
  --d-on-accent: #ffffff;
  --d-red: #c42b1c;
`;

const Overlay = styled.div`
  ${(p) => (p.$light ? LIGHT_TOKENS : DARK_TOKENS)}
  position: fixed;
  inset: 0;
  /* Вище за «Параметри» (100001–100003), щоб Декоратор працював і в налаштуваннях */
  z-index: 100010;
  background: var(--d-bg);
  animation: ${fadeIn} 0.18s ease-out;
  text-align: left;
`;

// На весь екран, без рамки
const Modal = styled.div`
  /* Заблоковане в «Оригіналі» */
  [inert],
  button:disabled {
    opacity: 0.4;
    cursor: default;
  }
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100dvh;
  overflow: hidden;
  background: var(--d-bg);
  color: var(--d-text);
`;

const thinScroll = css`
  scrollbar-width: thin;
  scrollbar-color: rgba(var(--d-ink), 0.18) transparent;
`;

const ModalHeader = styled.div`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 56px;
  box-sizing: border-box;
  padding: 0 16px 0 20px;
  border-bottom: 1px solid rgba(var(--d-ink), 0.07);

  @media (max-width: 760px) {
    padding: 0 12px 0 14px;
  }
`;

const Title = styled.h3`
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--d-text);
  display: flex;
  align-items: center;
  gap: 10px;
  white-space: nowrap;
  > svg {
    flex-shrink: 0;
    font-size: 17px;
    color: var(--d-accent);
  }
`;

// Дії в шапці — на ПК; на вузькому екрані їх замінює Footer
const HeaderActions = styled.div`
  display: flex;
  gap: 8px;
  @media (max-width: 760px) {
    display: none;
  }
`;

const TagBadge = styled.code`
  position: relative;
  top: 1px;
  color: var(--d-accent);
  font-size: 12px;
  font-weight: 500;
  font-family: var(--font-mono);
  white-space: nowrap;
`;

const IconBtn = styled.button`
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--d-muted);
  font-size: 18px;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
  &:hover:not(:disabled) {
    background: rgba(var(--d-ink), 0.08);
    color: var(--d-text);
  }
  &:disabled {
    opacity: 0.4;
    cursor: default;
  }
  &:focus-visible {
    outline: 2px solid var(--d-accent);
    outline-offset: 1px;
  }
`;

// Закриття — такий самий квадрат, як кнопки поруч
const CloseBtn = styled(IconBtn)`
  background: rgba(var(--d-ink), 0.06);
  color: var(--d-text-2);
  font-size: 17px;
  &:hover:not(:disabled) {
    background: rgba(var(--d-ink), 0.12);
  }
`;

// ── Розкладка: бічна навігація + вміст групи (як у «Параметрах») ──
const Main = styled.div`
  flex: 1;
  min-height: 0;
  display: flex;

  @media (max-width: 760px) {
    flex-direction: column;
  }
`;

// Вибір шаблону спільний з «Параметрами» — підставляємо йому кольори Декоратора
const PresetBlock = styled.div`
  --s-ink: var(--d-ink);
  --s-bg: var(--d-bg);
  --s-text: var(--d-text);
  --s-text-2: var(--d-text-2);
  --s-muted: var(--d-muted);
  --s-accent: var(--d-accent);
  --s-accent-rgb: var(--d-accent-rgb);
  --s-on-accent: var(--d-on-accent);
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(var(--d-ink), 0.07);

  @media (max-width: 760px) {
    padding-bottom: 0;
    border-bottom: none;
  }
`;

// Тема × стан, для яких записуємо зміну — праворуч від заголовка розділу
const ModeBlock = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
`;

const Segmented = styled.div`
  display: flex;
  padding: 3px;
  gap: 2px;
  border-radius: 9px;
  background: rgba(var(--d-ink), 0.05);
`;

const SegmentBtn = styled.button`
  flex: 1;
  min-width: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: none;
  border-radius: 7px;
  padding: 7px 8px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s, color 0.15s;
  background: ${(p) => (p.$active ? "rgba(var(--d-ink), 0.08)" : "transparent")};
  color: ${(p) => (p.$active ? "var(--d-text)" : "var(--d-muted)")};
  svg {
    flex-shrink: 0;
    font-size: 14px;
    color: ${(p) => (p.$active ? "var(--d-accent)" : "inherit")};
  }
  &:hover {
    color: var(--d-text);
  }
  &:focus-visible {
    outline: 2px solid var(--d-accent);
    outline-offset: 1px;
  }
`;

// Квадратик-чекбокс усередині перемикачів «що редагуємо»
const CheckMark = styled.span`
  flex-shrink: 0;
  width: 14px;
  height: 14px;
  box-sizing: border-box;
  border-radius: 4px;
  display: grid;
  place-items: center;
  border: 1.5px solid ${(p) => (p.$on ? "var(--d-accent)" : "rgba(var(--d-ink), 0.35)")};
  background: ${(p) => (p.$on ? "var(--d-accent)" : "transparent")};
  color: var(--d-on-accent);
  svg {
    font-size: 10px !important;
    color: var(--d-on-accent) !important;
    stroke-width: 4;
  }
`;

const TextBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 8px;
  border: none;
  border-radius: 7px;
  background: none;
  color: var(--d-muted);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: color 0.15s;
  &:hover {
    color: var(--d-text);
  }
  &:focus-visible {
    outline: 2px solid var(--d-accent);
    outline-offset: 1px;
  }
`;

const NavList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;

  @media (max-width: 760px) {
    flex-direction: row;
    gap: 6px;
    overflow-x: auto;
    margin: 0 -12px;
    padding: 0 12px 2px;
    scrollbar-width: none;
    &::-webkit-scrollbar {
      display: none;
    }
  }
`;

const NavItem = styled.button`
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 9px 12px;
  border: none;
  border-radius: 8px;
  background: ${(p) => (p.$active ? "rgba(var(--d-ink),0.06)" : "transparent")};
  color: ${(p) => (p.$active ? "var(--d-text)" : "var(--d-text-2)")};
  font-size: 13px;
  font-weight: ${(p) => (p.$active ? 600 : 500)};
  text-align: left;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;

  /* Акцентна смужка зліва в активного пункту */
  &::before {
    content: "";
    position: absolute;
    left: 0;
    top: 50%;
    width: 3px;
    height: ${(p) => (p.$active ? "18px" : "0")};
    border-radius: 3px;
    background: var(--d-accent);
    transform: translateY(-50%);
    transition: height 0.2s ease;
  }
  &:hover {
    background: rgba(var(--d-ink), ${(p) => (p.$active ? 0.1 : 0.05)});
    color: var(--d-text);
  }
  &:focus-visible {
    outline: 2px solid var(--d-accent);
    outline-offset: -2px;
  }

  @media (max-width: 760px) {
    flex: 0 0 auto;
    width: auto;
    gap: 8px;
    padding: 7px 12px;
    border-radius: 999px;
    border: 1px solid ${(p) => (p.$active ? "var(--d-accent)" : "rgba(var(--d-ink),0.12)")};
    background: ${(p) => (p.$active ? "rgba(var(--d-accent-rgb),0.14)" : "transparent")};
    white-space: nowrap;
    &::before {
      display: none;
    }
  }
`;

const NavIcon = styled.span`
  flex-shrink: 0;
  display: grid;
  place-items: center;
  font-size: 16px;
  color: ${(p) => (p.$active ? "var(--d-accent)" : "var(--d-muted)")};
  transition: color 0.15s;
`;

const NavText = styled.span`
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const CountBadge = styled.span`
  flex-shrink: 0;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  box-sizing: border-box;
  border-radius: 999px;
  display: inline-grid;
  place-items: center;
  font-size: 11px;
  font-weight: 700;
  background: var(--d-accent);
  color: var(--d-on-accent);
`;

const SideFooter = styled.div`
  /* Прилипає до низу панелі: кнопку видно, скільки б розділів не було вище */
  position: sticky;
  bottom: -12px;
  z-index: 1;
  margin: auto -12px -12px;
  padding: 8px 12px 10px;
  background: var(--d-bg);
  border-top: 1px solid rgba(var(--d-ink), 0.07);
  @media (max-width: 760px) {
    display: none;
  }
`;

const Sidebar = styled.nav`
  flex: 0 0 ${(p) => (p.$collapsed ? 60 : 288)}px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px;
  border-right: 1px solid rgba(var(--d-ink), 0.07);
  overflow-y: auto;
  ${thinScroll}
  /* Згорнута — смужка з іконками розділів; на телефоні розділи й так одним рядком */
  ${(p) =>
    p.$collapsed &&
    css`
      @media (min-width: 761px) {
        ${PresetBlock}, ${SideFooter}, ${NavText}, ${GroupLabel} {
          display: none;
        }
        /* Іконки розділів видно, навіть якщо розділ згорнуто */
        ${GroupFold} {
          grid-template-rows: 1fr;
          visibility: visible;
        }
        ${NavItem} {
          justify-content: center;
          padding: 9px 0;
        }
        ${CountBadge} {
          position: absolute;
          top: 1px;
          right: 1px;
          min-width: 15px;
          height: 15px;
          padding: 0 4px;
          font-size: 9px;
        }
      }
    `}

  @media (max-width: 760px) {
    flex: 0 0 auto;
    gap: 8px;
    padding: 10px 12px;
    border-right: none;
    border-bottom: 1px solid rgba(var(--d-ink), 0.07);
    overflow: visible;
  }
`;

const GhostBtn = styled.button`
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 34px;
  padding: 0 10px;
  background: transparent;
  border: none;
  border-radius: 8px;
  color: var(--d-text-2);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
  &:hover {
    background: rgba(var(--d-ink), 0.06);
    color: var(--d-text);
  }
  &:focus-visible {
    outline: 2px solid var(--d-accent);
    outline-offset: 1px;
  }
`;

// Підпис, який на телефоні не влазить у шапку (лишається іконка)
const WideOnly = styled.span`
  @media (max-width: 760px) {
    display: none;
  }
`;

const Content = styled.div`
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding: 24px 32px 40px;
  overscroll-behavior: contain;
  /* Місце під смугу прокрутки завжди зарезервоване — вміст не «стрибає», коли вона з'являється */
  scrollbar-gutter: stable;
  ${thinScroll}

  /* На широкому екрані вміст не розтягується, а стоїть по центру */
  > * {
    max-width: 1040px;
    margin-left: auto;
    margin-right: auto;
  }

  @media (max-width: 760px) {
    padding: 16px 12px 20px;
  }
`;

// Поля та панелі «Наживо» / «Скелет»: поруч, а на вужчому екрані панелі зверху
const Work = styled.div`
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  @media (max-width: 1100px) {
    flex-direction: column-reverse;
  }
`;

const Panels = styled.div`
  position: relative;
  flex: 0 0 auto; /* ширину задає PanelResizer через flex-basis */
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  border-left: 1px solid rgba(var(--d-ink), 0.07);
  @media (max-width: 1100px) {
    flex: 0 0 42% !important;
    flex-direction: row;
    border-left: none;
    border-bottom: 1px solid rgba(var(--d-ink), 0.07);
  }
`;

const Panel = styled.section`
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  /* «Наживо» над «Скелетом» — трохи більше */
  &:nth-last-child(2) {
    flex-grow: 1.5;
  }
  & + & {
    border-top: 1px solid rgba(var(--d-ink), 0.07);
  }
  @media (max-width: 1100px) {
    & + & {
      border-top: none;
      border-left: 1px solid rgba(var(--d-ink), 0.07);
    }
  }
`;

const PanelHead = styled.div`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 34px;
  padding: 0 8px 0 14px;
  font-size: 12px;
  font-weight: 600;
  color: var(--d-text-2);
`;

const LiveDot = styled.span`
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #34c77b;
`;

const PanelBtn = styled(IconBtn)`
  width: 28px;
  height: 28px;
  font-size: 14px;
  color: ${(p) => (p.$active ? "var(--d-accent)" : "var(--d-muted)")};
`;

const PanelTools = styled.div`
  display: flex;
  gap: 2px;
  margin-left: auto;
`;

// Згорнути ліву чи праву панель; права — та сама іконка дзеркально
const SideToggle = styled(IconBtn)`
  color: ${(p) => (p.$open ? "var(--d-text-2)" : "var(--d-accent)")};
  svg {
    transform: ${(p) => (p.$right ? "scaleX(-1)" : "none")};
  }
  @media (max-width: 760px) {
    display: none;
  }
`;

const PanelToggles = styled.div`
  display: flex;
  gap: 4px;
`;

const PanelToggle = styled(GhostBtn)`
  color: ${(p) => (p.$active ? "var(--d-text)" : "var(--d-muted)")};
  svg {
    font-size: 15px;
    color: ${(p) => (p.$active ? "var(--d-accent)" : "inherit")};
  }
`;

const ContentHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px 20px;
  margin-bottom: 20px;
`;

const ContentTitle = styled.h4`
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: var(--d-text);

  @media (max-width: 760px) {
    font-size: 17px;
  }
`;

const CardsGrid = styled.div`
  display: grid;
  /* Вміст не ширший за 1040px, тож колонок щонайбільше дві */
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
  gap: 12px;
  /* Остання непарна картка займає весь ряд — без порожнього кута */
  > :last-child:nth-child(odd) {
    grid-column: 1 / -1;
  }
`;

// Картка однієї властивості. Змінена — з акцентною іконкою й крапкою біля назви
const PropCard = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  padding: 16px 18px 18px;
  border-radius: 12px;
  background: var(--d-tile);
  ${(p) => p.$wide && "grid-column: 1 / -1;"}

  /* Поля в колонці не стискаються по висоті */
  & > * {
    flex-shrink: 0;
  }
`;

const PropHead = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 12px;
`;

const PropIcon = styled.span`
  flex-shrink: 0;
  display: grid;
  place-items: center;
  height: 20px;
  font-size: 16px;
  color: ${(p) => (p.$changed ? "var(--d-accent)" : "var(--d-muted)")};
  transition: color 0.2s;
`;

const PropText = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-top: 1px;
`;

const PropLabel = styled.span`
  font-size: 14px;
  font-weight: 600;
  color: var(--d-text);
  display: flex;
  align-items: center;
  gap: 8px;
`;

const ChangedDot = styled.span`
  flex-shrink: 0;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--d-accent);
`;

const ChangedTag = styled.span`
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  padding: 2px 6px;
  border-radius: 5px;
  color: var(--d-accent);
  background: rgba(var(--d-accent-rgb), 0.14);
`;

const PropDesc = styled.span`
  font-size: 12px;
  color: var(--d-muted);
  line-height: 1.35;
`;

const ResetBtn = styled(IconBtn)`
  width: 28px;
  height: 28px;
  margin: -4px -6px -4px 0;
  font-size: 14px;
  border-radius: 7px;
`;

// Перемикач «увімкнено/вимкнено» в стилі «Параметрів»
const Switch = styled.button`
  position: relative;
  flex-shrink: 0;
  width: 44px;
  height: 24px;
  padding: 0;
  border-radius: 999px;
  cursor: pointer;
  border: 1px solid ${(p) => (p.$on ? "var(--d-accent)" : "rgba(var(--d-ink),0.35)")};
  background: ${(p) => (p.$on ? "var(--d-accent)" : "transparent")};
  transition: background 0.15s, border-color 0.15s;
  &::after {
    content: "";
    position: absolute;
    top: 50%;
    left: ${(p) => (p.$on ? "23px" : "4px")};
    width: 14px;
    height: 14px;
    margin-top: -7px;
    border-radius: 50%;
    background: ${(p) => (p.$on ? "var(--d-on-accent)" : "var(--d-text-2)")};
    transition: left 0.15s ease;
  }
  &:focus-visible {
    outline: 2px solid var(--d-accent);
    outline-offset: 2px;
  }
`;

const SwitchLabel = styled.span`
  flex: 1;
  font-size: 13px;
  font-weight: 600;
  color: ${(p) => (p.$on ? "var(--d-text)" : "var(--d-muted)")};
`;

// Мініатюра курсора-зображення на «шахівниці», щоб було видно прозорість
const ImagePreview = styled.div`
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  box-sizing: border-box;
  border-radius: 8px;
  border: 1px solid rgba(var(--d-ink), 0.2);
  display: grid;
  place-items: center;
  overflow: hidden;
  color: var(--d-muted);
  font-size: 16px;
  background-color: rgba(var(--d-ink), 0.04);
  background-image: linear-gradient(45deg, rgba(var(--d-ink), 0.08) 25%, transparent 25%, transparent 75%, rgba(var(--d-ink), 0.08) 75%),
    linear-gradient(45deg, rgba(var(--d-ink), 0.08) 25%, transparent 25%, transparent 75%, rgba(var(--d-ink), 0.08) 75%);
  background-size: 10px 10px;
  background-position: 0 0, 5px 5px;
  img {
    max-width: 32px;
    max-height: 32px;
    object-fit: contain;
  }
`;

const UploadBtn = styled.label`
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  height: 40px;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 12px;
  border-radius: 8px;
  border: 1px dashed rgba(var(--d-ink), 0.3);
  color: var(--d-text-2);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s, color 0.15s, border-color 0.15s;
  &:hover {
    background: rgba(var(--d-ink), 0.05);
    border-color: var(--d-accent);
    color: var(--d-text);
  }
  &:focus-within {
    outline: 2px solid var(--d-accent);
    outline-offset: 1px;
  }
  input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
  }
`;

const Warning = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.4;
  color: var(--d-text);
  background: ${(p) => (p.$tone === "hint" ? "rgba(var(--d-ink), 0.05)" : "rgba(var(--d-accent-rgb), 0.1)")};
  border: 1px solid
    ${(p) => (p.$tone === "hint" ? "rgba(var(--d-ink), 0.14)" : "rgba(var(--d-accent-rgb), 0.35)")};
  > svg {
    flex-shrink: 0;
    font-size: 16px;
    color: var(--d-accent);
  }
  code {
    font-family: var(--font-mono);
    color: var(--d-accent);
  }
  > span {
    flex: 1 1 200px;
  }
`;

// Зразок градієнта (поки не застосовано — блідий і з пунктиром)
const GradientPreview = styled.div`
  height: 44px;
  border-radius: 8px;
  border: 1px ${(p) => (p.$draft ? "dashed" : "solid")} rgba(var(--d-ink), 0.2);
  opacity: ${(p) => (p.$draft ? 0.55 : 1)};
`;

const GradientHelp = styled.details`
  font-size: 12px;
  line-height: 1.5;
  color: var(--d-text-2);
  border-radius: 8px;
  background: rgba(var(--d-ink), 0.04);
  border: 1px solid rgba(var(--d-ink), 0.08);
  summary {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 9px 12px;
    cursor: pointer;
    font-weight: 600;
    color: var(--d-accent);
    list-style: none;
    &::-webkit-details-marker {
      display: none;
    }
    &::before {
      content: "▸";
      transition: transform 0.15s;
    }
  }
  &[open] summary::before {
    transform: rotate(90deg);
  }
  > div {
    padding: 0 12px 12px;
  }
  p {
    margin: 0 0 8px;
  }
  ul {
    margin: 0 0 8px;
    padding-left: 18px;
  }
  li {
    margin-bottom: 4px;
  }
  code {
    font-family: var(--font-mono);
    font-size: 11.5px;
    color: var(--d-accent);
    background: rgba(var(--d-ink), 0.06);
    padding: 1px 5px;
    border-radius: 4px;
    word-break: break-word;
  }
`;

const StateNote = styled.p`
  display: flex;
  align-items: center;
  gap: 8px;
  margin: -6px 0 16px;
  font-size: 12px;
  color: var(--d-muted);
`;

const LockNote = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
  margin-bottom: 16px;
  padding: 8px 8px 8px 14px;
  border-radius: 10px;
  background: rgba(var(--d-accent-rgb), 0.1);
  color: var(--d-text);
  font-size: 13px;
  svg {
    flex-shrink: 0;
    color: var(--d-accent);
  }
  span {
    flex: 1 1 200px;
  }
  button {
    background: rgba(var(--d-ink), 0.08);
    color: var(--d-text);
  }
`;

const EmptyNote = styled.p`
  margin: 0;
  font-size: 12px;
  color: var(--d-muted);
  font-style: italic;
`;

const Controls = styled.div`
  display: flex;
  gap: 8px;
  align-items: center;
`;

const fieldBase = css`
  min-width: 0;
  box-sizing: border-box;
  background: var(--d-input);
  border: 1px solid rgba(var(--d-ink), 0.12);
  border-bottom-color: rgba(var(--d-ink), 0.22);
  color: var(--d-text);
  border-radius: 8px;
  font-size: 13px;
  outline: none;
  transition: border-color 0.15s, background 0.15s;
  &:hover {
    background: var(--d-input-hover);
  }
  &:focus {
    border-color: var(--d-accent);
    box-shadow: 0 0 0 1px var(--d-accent);
  }
  &::placeholder {
    color: var(--d-muted);
    opacity: 0.8;
  }
`;

const PropInput = styled.input`
  ${fieldBase}
  /* flex-basis auto + min-height: у ряду розтягується, у колонці не сплющується */
  flex: 1 1 auto;
  width: 100%;
  height: 40px;
  min-height: 40px;
  padding: 0 12px;
  font-family: var(--font-mono);
`;

const SelectWrap = styled.div`
  position: relative;
  flex: ${(p) => p.$flex || 1};
  min-width: ${(p) => p.$min || "0"};
  > svg {
    position: absolute;
    right: 11px;
    top: 50%;
    transform: translateY(-50%);
    pointer-events: none;
    color: var(--d-muted);
    font-size: 14px;
  }
`;

const Select = styled.select`
  ${fieldBase}
  width: 100%;
  height: 40px;
  min-height: 40px;
  padding: 0 32px 0 12px;
  appearance: none;
  cursor: pointer;
  /* Стрілку малює SelectWrap — глобальну (App.css) ховаємо */
  &&::picker-icon {
    display: none;
  }
  /* Явні кольори для option — інакше в темній темі білий текст на білому */
  option,
  optgroup {
    color: var(--d-text);
    background: var(--d-panel);
  }
`;

// Синя примітка «повільно на слабких пристроях» (розмиття)
const SlowNote = styled.p`
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 0;
  font-size: 12px;
  line-height: 1.4;
  color: #93c5fd;
  > svg {
    flex-shrink: 0;
    margin-top: 1px;
    font-size: 15px;
    color: #60a5fa;
  }
`;

// Зразок шрифту
const FontPreview = styled.div`
  padding: 10px 12px;
  border-radius: 8px;
  font-size: 17px;
  line-height: 1.35;
  color: var(--d-text);
  background: rgba(var(--d-ink), 0.04);
  border: 1px solid rgba(var(--d-ink), 0.08);
  overflow-wrap: anywhere;
`;

// Квадратик кольору: видно поточне значення, клік відкриває системну палітру.
// Без значення — перекреслений, тобто «не задано»
const Swatch = styled.label`
  position: relative;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  box-sizing: border-box;
  border-radius: 8px;
  cursor: pointer;
  border: 1px solid rgba(var(--d-ink), 0.2);
  background-color: rgba(var(--d-ink), 0.06);
  background-image: ${(p) =>
    p.$empty
      ? "linear-gradient(135deg, transparent 46%, var(--d-red) 46%, var(--d-red) 54%, transparent 54%)"
      : "none"};
  overflow: hidden;
  &::after {
    content: "";
    position: absolute;
    inset: 4px;
    border-radius: 5px;
    --skin-raw: 1; /* зразок показує точний колір і в готовій темі */
    background: ${(p) => (p.$empty ? "transparent" : p.$color)};
    box-shadow: ${(p) => (p.$empty ? "none" : "inset 0 0 0 1px rgba(0,0,0,0.15)")};
  }
  &:focus-within {
    border-color: var(--d-accent);
    box-shadow: 0 0 0 1px var(--d-accent);
  }
  input {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
    border: none;
    padding: 0;
  }
`;

const TransformGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  @media (max-width: 420px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

const MiniField = styled.label`
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 11px;
  color: var(--d-muted);
`;

const CustomName = styled.code`
  flex: 0 1 140px;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  color: var(--d-accent);
  font-family: var(--font-mono);
`;

const AddBtn = styled.button`
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: 7px;
  border: none;
  font-size: 16px;
  cursor: pointer;
  background: rgba(var(--d-accent-rgb), 0.16);
  color: var(--d-accent);
  transition: background 0.15s;
  &:hover {
    background: rgba(var(--d-accent-rgb), 0.26);
  }
  &:focus-visible {
    outline: 2px solid var(--d-accent);
    outline-offset: 1px;
  }
`;

const ErrorText = styled.span`
  font-size: 11px;
  color: var(--d-red);
`;

// Дії внизу — лише на вузькому екрані (на ПК вони в шапці)
const Footer = styled.div`
  display: none;
  @media (max-width: 760px) {
    display: flex;
    gap: 8px;
    padding: 10px 12px calc(10px + env(safe-area-inset-bottom));
    border-top: 1px solid rgba(var(--d-ink), 0.07);
    > button {
      flex: 1;
      height: 42px;
    }
  }
`;

const ActionBtn = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 34px;
  padding: 0 14px;
  border: none;
  white-space: nowrap;
  border-radius: 8px;
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, filter 0.15s;
  svg {
    font-size: 15px;
  }
  &:focus-visible {
    outline: 2px solid var(--d-accent);
    outline-offset: 2px;
  }
`;

const ApplyBtn = styled(ActionBtn)`
  background: var(--d-accent);
  color: var(--d-on-accent);
  &:hover {
    filter: brightness(1.07);
  }
`;

const PassthroughBtn = styled(ActionBtn)`
  background: rgba(var(--d-ink), 0.06);
  color: var(--d-text);
  &:hover {
    background: rgba(var(--d-ink), 0.1);
  }
`;

const EDITABLE_PROPS_CONFIG = {
  color: {
    get label() { return i18n.t("ui.DecoratorModal.kolirTekstu"); },
    cssProp: "color",
    icon: FiType,
    type: "color",
    get desc() { return i18n.t("ui.DecoratorModal.zminiuieKolirShryftuElementa"); },
  },
  backgroundColor: {
    get label() { return i18n.t("ui.DecoratorModal.kolirFonu"); },
    cssProp: "backgroundColor",
    icon: FiDroplet,
    type: "color",
    get desc() { return i18n.t("ui.DecoratorModal.zminiuieFonovyiKolirElementa"); },
  },
  backgroundImage: {
    get label() { return i18n.t("ui.DecoratorModal.hradiientFonu"); },
    cssProp: "backgroundImage",
    icon: FiSunset,
    type: "gradient",
    get desc() { return i18n.t("ui.DecoratorModal.plavnyiPerekhidKolorivZamist"); },
  },
  border: {
    get label() { return i18n.t("ui.DecoratorModal.ramkaBordiur"); },
    cssProp: "border",
    icon: FiSquare,
    type: "border",
    get desc() { return i18n.t("ui.DecoratorModal.nalashtuvanniaMezhiElementa"); },
  },
  borderRadius: {
    get label() { return i18n.t("ui.DecoratorModal.zaokruhlenniaKutiv"); },
    cssProp: "borderRadius",
    icon: FiCircle,
    type: "text",
    get placeholder() { return i18n.t("ui.DecoratorModal.napr8pxAbo50"); },
    get desc() { return i18n.t("ui.DecoratorModal.radiusZaokruhlenniaRamky"); },
  },
  boxShadow: {
    get label() { return i18n.t("ui.DecoratorModal.tinElementa"); },
    cssProp: "boxShadow",
    icon: FiLayers,
    type: "text",
    get placeholder() { return i18n.t("ui.DecoratorModal.napr04px10px"); },
    get desc() { return i18n.t("ui.DecoratorModal.dodaieEfektTiniNavkolo"); },
  },
  textShadow: {
    get label() { return i18n.t("ui.DecoratorModal.tinTekstu"); },
    cssProp: "textShadow",
    icon: FiBold,
    type: "text",
    get placeholder() { return i18n.t("ui.DecoratorModal.napr1px1px2px"); },
    get desc() { return i18n.t("ui.DecoratorModal.efektTiniDliaTekstu"); },
  },
  backdropFilter: {
    get label() { return i18n.t("ui.DecoratorModal.rozmyttiaFonu"); },
    cssProp: "backdropFilter",
    icon: FiCloud,
    type: "text",
    get placeholder() { return i18n.t("ui.DecoratorModal.naprBlur10px"); },
    get desc() { return i18n.t("ui.DecoratorModal.efektyDliaFonuSklianyi"); },
  },
  filter: {
    get label() { return i18n.t("ui.DecoratorModal.filtry"); },
    cssProp: "filter",
    icon: FiSliders,
    type: "text",
    get placeholder() { return i18n.t("ui.DecoratorModal.naprGrayscale50"); },
    get desc() { return i18n.t("ui.DecoratorModal.efektyZobrazhenniaKoloru"); },
  },
  transform: {
    get label() { return i18n.t("ui.DecoratorModal.transformatsiia"); },
    cssProp: "transform",
    icon: FiMove,
    type: "transform",
    get placeholder() { return i18n.t("ui.DecoratorModal.naprRotate5degScale"); },
    get desc() { return i18n.t("ui.DecoratorModal.zsuvPovorotMasshtabNakhyl"); },
  },
  transformOrigin: {
    get label() { return i18n.t("ui.DecoratorModal.tochkaTransformatsii"); },
    cssProp: "transformOrigin",
    icon: FiCrosshair,
    type: "text",
    get placeholder() { return i18n.t("ui.DecoratorModal.naprCenterTopLeft"); },
    get desc() { return i18n.t("ui.DecoratorModal.vidnosnoChohoVykonuietsiaTransformatsiia"); },
  },
  transition: {
    get label() { return i18n.t("ui.DecoratorModal.animatsiiaPerekhodu"); },
    cssProp: "transition",
    icon: FiZap,
    type: "text",
    get placeholder() { return i18n.t("ui.DecoratorModal.naprAll03s"); },
    get desc() { return i18n.t("ui.DecoratorModal.plavnistZminyStylivKorysno"); },
  },
  outline: {
    get label() { return i18n.t("ui.DecoratorModal.kontur"); },
    cssProp: "outline",
    icon: FiMaximize,
    type: "text",
    get placeholder() { return i18n.t("ui.DecoratorModal.napr2pxSolidRed"); },
    get desc() { return i18n.t("ui.DecoratorModal.zovnishniaRamkaElementa"); },
  },
  textDecoration: {
    get label() { return i18n.t("ui.DecoratorModal.dekoruvanniaTekstu"); },
    cssProp: "textDecoration",
    icon: FiUnderline,
    type: "text",
    get placeholder() { return i18n.t("ui.DecoratorModal.naprUnderlineAboNone"); },
    get desc() { return i18n.t("ui.DecoratorModal.pidkreslenniaZakreslenniaToshcho"); },
  },
  cursor: {
    get label() { return i18n.t("ui.DecoratorModal.kursorMyshi"); },
    cssProp: "cursor",
    icon: FiMousePointer,
    type: "cursor",
    get desc() { return i18n.t("ui.DecoratorModal.vyhliadKursoraPryNavedenni"); },
  },
  cursorImage: {
    get label() { return i18n.t("ui.DecoratorModal.kursorZobrazhennia"); },
    cssProp: "--dec-cursor-image",
    extraKeys: ["--dec-cursor-size"],
    icon: FiImage,
    type: "cursorImage",
    get desc() { return i18n.t("ui.DecoratorModal.svoieFotoAboMalenka"); },
  },
  clickFx: {
    get label() { return i18n.t("ui.DecoratorModal.efektNatyskannia"); },
    cssProp: "--dec-click-fx",
    extraKeys: ["--dec-click-fx-color"],
    icon: FiStar,
    type: "clickFx",
    get desc() { return i18n.t("ui.DecoratorModal.zMistsiaKlikuVylitaiut"); },
  },
  blockText: {
    get label() { return i18n.t("ui.DecoratorModal.tekstUBlotsi"); },
    cssProp: "--dec-text",
    icon: FiFileText,
    type: "blockText",
    // Текст не залежить від наведення — зберігаємо у «Звичайному» обраної теми
    fixedState: "default",
    get desc() { return i18n.t("ui.DecoratorModal.zaminiuieHolovnyiNapysElementa"); },
  },
  fontFamily: {
    get label() { return i18n.t("ui.DecoratorModal.shryft"); },
    cssProp: "fontFamily",
    extraKeys: ["--font-family", "--dec-font-src"],
    icon: FiEdit3,
    type: "font",
    get desc() { return i18n.t("ui.DecoratorModal.googleFontsShryftyStykhii"); },
  },
  react: {
    get label() { return i18n.t("ui.DecoratorModal.zvukovaReaktsiia"); },
    cssProp: "--dec-react",
    extraKeys: ["--dec-react-color"],
    icon: FiActivity,
    type: "react",
    get desc() { return i18n.t("ui.DecoratorModal.napivprozoraTinPryNatyskanni"); },
  },
  threeD: {
    get label() { return i18n.t("ui.DecoratorModal.3dKnopka"); },
    cssProp: "--dec-3d",
    extraKeys: ["--dec-3d-depth", "--dec-3d-dir", "--dec-3d-color", "--dec-3d-fill"],
    icon: FiBox,
    type: "threeD",
    get desc() { return i18n.t("ui.DecoratorModal.karkasZadnoiHraniIak"); },
  },
};

const EDITABLE_PROPS = Object.values(EDITABLE_PROPS_CONFIG);
const KNOWN_PROPS = new Set(EDITABLE_PROPS.flatMap((p) => [p.cssProp, ...(p.extraKeys || [])]));
const CURSOR_SIZES = ["24px", "32px", "48px", "64px"];
const EDGE_DEPTHS = ["4px", "6px", "8px", "10px", "12px", "16px"];
const CUBE_DIR_ICONS = {
  "up-left": FiArrowUpLeft,
  "up-right": FiArrowUpRight,
  "down-left": FiArrowDownLeft,
  "down-right": FiArrowDownRight,
};
const MAX_CURSOR_KB = 512;

const readAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

// Статичне фото зменшуємо до max px — курсору більше не треба, а сховище не роздувається
const shrinkImage = (dataUrl, max) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      if (k === 1) return resolve(dataUrl);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * k));
      canvas.height = Math.max(1, Math.round(img.height * k));
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
const MODES = ["light_default", "light_hover", "dark_default", "dark_hover"];
// Заборонених властивостей зараз немає (opacity повернуто — з попередженням про ризик)
const FORBIDDEN_PROPS = new Set();

/* ---------- Хелпери ---------- */
const rgbToHex = (rgb) => {
  if (!rgb || rgb === "transparent" || rgb === "rgba(0, 0, 0, 0)")
    return "#000000";
  if (rgb.startsWith("#")) {
    if (/^#[0-9a-f]{3}$/i.test(rgb)) {
      return "#" + rgb.slice(1).split("").map((c) => c + c).join("");
    }
    return /^#[0-9a-f]{6}/i.test(rgb) ? rgb.slice(0, 7) : "#000000";
  }
  const match = rgb.match(/\d+/g);
  if (!match || match.length < 3) return "#000000";
  return (
    "#" +
    match
      .slice(0, 3)
      .map((n) => Math.min(255, parseInt(n)).toString(16).padStart(2, "0"))
      .join("")
  );
};

const BORDER_STYLES = ["solid", "double", "dashed", "dotted", "groove", "ridge", "inset", "outset"];
const BORDER_WIDTHS = ["0px", "1px", "2px", "3px", "4px", "5px", "8px", "10px"];

const parseBorder = (borderStr) => {
  let width = "1px";
  let style = "none";
  let color = "#000000";
  if (!borderStr || borderStr === "none") return { width, style, color };

  style = "solid";
  const parts = borderStr.match(/(?:rgba?|hsla?)\([^)]*\)|\S+/g) || [];
  parts.forEach((part) => {
    if (/^\d*\.?\d+(px|em|rem|pt)?$/.test(part)) {
      width = /[a-z]/.test(part) ? part : part + "px";
    } else if (part === "none") {
      style = "none";
    } else if (BORDER_STYLES.includes(part)) {
      style = part;
    } else {
      color = part;
    }
  });
  return { width, style, color };
};

const combineBorder = (width, style, color) =>
  style === "none" ? "none" : `${width} ${style} ${color}`;

const TRANSFORM_FIELDS = [
  { key: "translateX", label: "X (px)", unit: "px", def: 0, step: 1 },
  { key: "translateY", label: "Y (px)", unit: "px", def: 0, step: 1 },
  { key: "rotate", get label() { return i18n.t("ui.DecoratorModal.povorot"); }, unit: "deg", def: 0, step: 1 },
  { key: "scale", get label() { return i18n.t("ui.DecoratorModal.masshtab"); }, unit: "", def: 1, step: 0.05 },
  { key: "skewX", get label() { return i18n.t("ui.DecoratorModal.nakhylX"); }, unit: "deg", def: 0, step: 1 },
  { key: "skewY", get label() { return i18n.t("ui.DecoratorModal.nakhylY"); }, unit: "deg", def: 0, step: 1 },
];

const parseTransform = (str) => {
  const result = {};
  if (!str) return result;
  const re = /(translateX|translateY|rotate|scale|skewX|skewY)\(\s*(-?\d*\.?\d+)\s*(?:px|deg)?\s*\)/g;
  let m;
  while ((m = re.exec(str))) result[m[1]] = m[2];
  return result;
};

// Збирає transform; невідомі функції (matrix, 3d тощо) зберігаються з вихідного рядка
const buildTransform = (fields, original = "") => {
  const known = TRANSFORM_FIELDS.map((f) => f.key).join("|");
  const extra = original
    .replace(new RegExp(`(${known})\\(\\s*-?\\d*\\.?\\d+\\s*(?:px|deg)?\\s*\\)`, "g"), "")
    .trim();
  const own = TRANSFORM_FIELDS.filter(
    (f) => fields[f.key] !== undefined && fields[f.key] !== "" && Number(fields[f.key]) !== f.def,
  )
    .map((f) => `${f.key}(${fields[f.key]}${f.unit})`)
    .join(" ");
  return [own, extra].filter(Boolean).join(" ");
};

// ── Градієнт: розбір і збирання простого градієнта з двох кольорів ──
const DEFAULT_GRADIENT = { type: "linear", angle: 135, from: "#ffb36c", to: "#a855f7" };
const GRADIENT_ANGLES = () => ([
  [0, "↑", i18n.t("ui.DecoratorModal.znyzuVhoru")],
  [45, "↗", i18n.t("ui.DecoratorModal.znyzuZlivaVhoruVpravo")],
  [90, "→", i18n.t("ui.DecoratorModal.zlivaNapravo")],
  [135, "↘", i18n.t("ui.DecoratorModal.zhoryZlivaVnyzVpravo")],
  [180, "↓", i18n.t("ui.DecoratorModal.zhoryVnyz")],
  [225, "↙", i18n.t("ui.DecoratorModal.zhorySpravaVnyzVlivo")],
  [270, "←", i18n.t("ui.DecoratorModal.spravaNalivo")],
  [315, "↖", i18n.t("ui.DecoratorModal.znyzuSpravaVhoruVlivo")],
]);

// Розбиває за комами верхнього рівня (коми всередині rgba(...) не рахуються)
const splitTopLevel = (str) => {
  const parts = [];
  let depth = 0;
  let current = "";
  for (const ch of str) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      parts.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
};

// null — градієнт складніший за «два кольори» (тоді його редагують текстом)
const parseGradient = (value) => {
  const m = (value || "").trim().match(/^(linear|radial)-gradient\(([\s\S]*)\)$/);
  if (!m) return null;
  const parts = splitTopLevel(m[2]);
  let angle = 180;
  if (m[1] === "linear" && /^-?\d+(\.\d+)?deg$/.test(parts[0])) angle = parseFloat(parts.shift());
  else if (m[1] === "radial" && /^(circle|ellipse)\b/.test(parts[0])) parts.shift();
  if (parts.length !== 2 || parts.some((part) => /\s\d+%$/.test(part))) return null;
  return { type: m[1], angle, from: parts[0], to: parts[1] };
};

const buildGradient = ({ type, angle, from, to }) =>
  type === "radial"
    ? `radial-gradient(circle, ${from}, ${to})`
    : `linear-gradient(${angle}deg, ${from}, ${to})`;

const toCamel = (name) =>
  name.startsWith("--") ? name : name.trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());


// Розділи бічної навігації Декоратора
const NAV_GROUPS = [
  { id: "colors", get title() { return i18n.t("ui.DecoratorModal.kolory"); }, get desc() { return i18n.t("ui.DecoratorModal.kolirTekstuTaFonu"); }, icon: FiDroplet, props: ["color", "backgroundColor", "backgroundImage"] },
  { id: "shape", get title() { return i18n.t("ui.DecoratorModal.ramkaIForma"); }, get desc() { return i18n.t("ui.DecoratorModal.mezhiKonturIZaokruhlennia"); }, icon: FiSquare, props: ["border", "borderRadius", "outline"] },
  { id: "effects", get title() { return i18n.t("ui.DecoratorModal.efekty"); }, get desc() { return i18n.t("ui.DecoratorModal.tiniRozmyttiaTaFiltry"); }, icon: FiAperture, props: ["boxShadow", "textShadow", "backdropFilter", "filter"] },
  { id: "motion", get title() { return i18n.t("ui.DecoratorModal.rukhIAnimatsiia"); }, get desc() { return i18n.t("ui.DecoratorModal.zsuvPovorotMasshtabI"); }, icon: FiMove, props: ["transform", "transformOrigin", "transition"] },
  { id: "text", get title() { return i18n.t("ui.DecoratorModal.tekstShryftIKursor"); }, get desc() { return i18n.t("ui.DecoratorModal.sviiTekstShryftDekoruvannia"); }, icon: FiMousePointer, props: ["blockText", "fontFamily", "textDecoration", "cursor", "cursorImage"] },
  // fixedState: налаштування діють в обох станах, тож зберігаються у «Звичайному»
  { id: "interactive", get title() { return i18n.t("ui.DecoratorModal.efektyI3d"); }, get desc() { return i18n.t("ui.DecoratorModal.efektNatyskanniaReaktsiiaNa"); }, icon: FiStar, props: ["clickFx", "react", "threeD"], fixedState: "default" },
  { id: "custom", get title() { return i18n.t("ui.DecoratorModal.vlasnyiCss"); }, get desc() { return i18n.t("ui.DecoratorModal.budIakiInshiCss"); }, icon: FiCode, props: [] },
];

// ── Поле з підказками: список готових значень з поясненням українською ──
const SuggestWrap = styled.div`
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  > button {
    position: absolute;
    right: 4px;
    top: 50%;
    transform: translateY(-50%);
    width: 30px;
    height: 30px;
    display: grid;
    place-items: center;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: var(--d-muted);
    cursor: pointer;
    font-size: 15px;
    &:hover {
      background: rgba(var(--d-ink), 0.08);
      color: var(--d-text);
    }
  }
`;

const SuggestList = styled.ul`
  position: absolute;
  ${(p) => (p.$up ? "bottom: calc(100% + 4px);" : "top: calc(100% + 4px);")}
  left: 0;
  right: 0;
  z-index: 30;
  margin: 0;
  padding: 4px;
  list-style: none;
  max-height: 260px;
  overflow-y: auto;
  border-radius: 10px;
  background: var(--d-panel);
  border: 1px solid rgba(var(--d-ink), 0.14);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
`;

const SuggestItem = styled.li`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 10px;
  border-radius: 7px;
  cursor: pointer;
  background: ${(p) => (p.$active ? "rgba(var(--d-accent-rgb), 0.14)" : "transparent")};
  code {
    flex-shrink: 0;
    max-width: 55%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12px;
    font-family: var(--font-mono);
    color: var(--d-accent);
  }
  span {
    min-width: 0;
    font-size: 12px;
    line-height: 1.3;
    color: var(--d-text-2);
  }
`;

const SuggestSwatch = styled.i`
  --skin-raw: 1;
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  border-radius: 4px;
  border: 1px solid rgba(var(--d-ink), 0.25);
  background: ${(p) => p.$color};
`;

let suggestFieldId = 0;

const SuggestField = ({ value, onChange, suggestions = [], placeholder, ariaLabel, onEnter, style }) => {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // Куди відкривати список і якої висоти, щоб він не виходив за область прокрутки
  const [place, setPlace] = useState({ up: false, maxHeight: 260 });
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const [listId] = useState(() => `decorator-suggest-${++suggestFieldId}`);

  // Порожньо або вже вибране значення — показуємо все; інакше фільтруємо за значенням і поясненням
  const query = (value || "").trim().toLowerCase();
  const exact = suggestions.some((item) => item.value.toLowerCase() === query);
  const items =
    !query || exact
      ? suggestions
      : suggestions.filter(
          (item) => item.value.toLowerCase().includes(query) || item.label.toLowerCase().includes(query),
        );
  const showList = open && items.length > 0;

  useEffect(() => {
    if (!showList || active < 0) return;
    listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active, showList]);

  const openList = () => {
    const input = inputRef.current;
    if (input) {
      const box = input.getBoundingClientRect();
      const area = input.closest("[data-suggest-scroll]")?.getBoundingClientRect() || {
        top: 0,
        bottom: window.innerHeight,
      };
      const below = area.bottom - box.bottom - 12;
      const above = box.top - area.top - 12;
      const up = below < 260 && above > below;
      setPlace({ up, maxHeight: Math.max(120, Math.min(260, up ? above : below)) });
    }
    setOpen(true);
  };

  const pick = (item) => {
    onChange(item.value);
    setOpen(false);
    setActive(-1);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) openList();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (items.length ? (i + step + items.length) % items.length : -1));
    } else if (e.key === "Enter") {
      if (showList && active >= 0 && items[active]) {
        e.preventDefault();
        pick(items[active]);
      } else {
        onEnter?.();
      }
    } else if (e.key === "Escape" && showList) {
      // Закриваємо лише список, а не весь Декоратор
      e.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <SuggestWrap style={style}>
      <PropInput
        ref={inputRef}
        value={value}
        placeholder={placeholder}
        aria-label={ariaLabel}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => {
          onChange(e.target.value);
          if (!open) openList();
          setActive(-1);
        }}
        onFocus={openList}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        style={suggestions.length ? { paddingRight: 36 } : undefined}
        data-decorator-ignore="true"
      />
      {suggestions.length > 0 && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={i18n.t("ui.DecoratorModal.pokazatyPidkazky")}
          title={i18n.t("ui.DecoratorModal.pidkazky")}
          // mousedown, а не click: інакше поле втратить фокус і список закриється
          onMouseDown={(e) => {
            e.preventDefault();
            if (open) setOpen(false);
            else openList();
            inputRef.current?.focus();
          }}
          data-decorator-ignore="true"
        >
          <FiChevronDown />
        </button>
      )}
      {showList && (
        <SuggestList
          id={listId}
          role="listbox"
          ref={listRef}
          aria-label={ariaLabel}
          $up={place.up}
          style={{ maxHeight: place.maxHeight }}
        >
          {items.map((item, i) => (
            <SuggestItem
              key={item.value}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              $active={i === active || item.value === value}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(item);
              }}
              onMouseEnter={() => setActive(i)}
              data-decorator-ignore="true"
            >
              {item.swatch && <SuggestSwatch $color={item.value} />}
              {item.slow && (
                <FiAlertCircle
                  title={i18n.t("ui.DecoratorModal.povilnoNaSlabkykhPrystroiakh")}
                  style={{ flexShrink: 0, color: "#60a5fa" }}
                />
              )}
              {item.risky && (
                <FiAlertTriangle
                  title={i18n.t("ui.DecoratorModal.mozheZlamatyVyhliadSaitu")}
                  style={{ flexShrink: 0, color: "var(--d-accent)" }}
                />
              )}
              <code>{item.value}</code>
              <span>{item.label}</span>
            </SuggestItem>
          ))}
        </SuggestList>
      )}
    </SuggestWrap>
  );
};

// Елементи без ::before (замінювані): на них каркас 3D-грані не намалювати
const REPLACED_TAGS = /^(img|input|select|textarea|video|iframe|canvas|svg|hr|br|progress|meter)$/;

// Які панелі відкриті та ширина правої; на ПК пам'ятаємо й після перезавантаження
const PANELS_KEY = "decorator_panels";
const defaultPanels = () => {
  const wide = window.innerWidth > 1100;
  const base = { side: true, tree: wide, live: wide, closeUp: true, width: DEFAULT_WIDTH };
  try {
    const saved = JSON.parse(localStorage.getItem(PANELS_KEY));
    // На вужчому екрані відкриті панелі з ПК не нав'язуємо
    return wide ? { ...base, ...saved } : { ...base, closeUp: saved?.closeUp ?? true };
  } catch {
    return base;
  }
};
const savePanels = (panels) => {
  if (window.innerWidth <= 1100) return;
  try {
    localStorage.setItem(PANELS_KEY, JSON.stringify(panels));
  } catch {
    /* приватний режим */
  }
};
let lastPanels = null;

const NO_STYLES = {};

const sideLabel = (open) => i18n.t(open ? "ui.Aihelp.zhornutyBichnuPanel" : "ui.Aihelp.pokazatyBichnuPanel");

const DecoratorModal = ({ targetElement, onClose, onSelect }) => {
  const {
    applyStyle,
    getOverridesForElement,
    isDarkMode,
    activePreset,
    switchPreset,
    showOriginal,
    setShowOriginal,
    presetChangeCounts,
    presetMeta = {},
    skin,
    setSkin,
    setTemplateSkin,
    templateForSkin,
    styleOverrides,
    decorItems,
  } = useDecorator();
  const [panels, setPanels] = useState(() => lastPanels || defaultPanels());
  const [hovered, setHovered] = useState(null); // елемент під курсором у «Скелеті» чи «Наживо»
  const [refreshes, setRefreshes] = useState(0);
  // Кроки «+»/«−» діють для одного елемента: наступний знову видно цілим
  const [zoom, setZoom] = useState({ target: null, steps: 0 });
  const zoomSteps = zoom.target === targetElement ? zoom.steps : 0;
  const zoomBy = (step) => setZoom({ target: targetElement, steps: Math.max(-6, Math.min(6, zoomSteps + step)) });
  const changePanels = (next) => {
    lastPanels = next;
    savePanels(next);
    setPanels(next);
  };
  const rightOpen = panels.tree || panels.live;
  // Згортає обидві праві панелі, а розгортає ті, що були відкриті
  const toggleRight = () =>
    changePanels(
      rightOpen
        ? { ...panels, tree: false, live: false, right: { tree: panels.tree, live: panels.live } }
        : { ...panels, ...(panels.right || { tree: true, live: true }) },
    );
  const togglePanel = (id) => {
    const next = { ...panels, [id]: !panels[id] };
    // На телефоні місця вистачає лише на одну
    if (next[id] && window.innerWidth <= 760) next[id === "tree" ? "live" : "tree"] = false;
    changePanels(next);
  };
  // Шаблон, на який перейдемо, щойно правки поточного запишуться в контекст
  const [pendingPreset, setPendingPreset] = useState(null);

  // Чекбокси «що редагуємо»: зміна записується в усі позначені комбінації тема × стан
  const siteTheme = isDarkMode ? "dark" : "light";
  const [themes, setThemes] = useState([siteTheme]);
  const [states, setStates] = useState(["default"]);
  // Основна комбінація — з неї показуємо значення в полях
  const activeTheme = themes.includes(siteTheme) ? siteTheme : themes[0];
  const activeState = states.includes("default") ? "default" : states[0];
  // Хоча б один пункт у кожній групі лишається позначеним
  const toggleIn = (setList, value) =>
    setList((prev) =>
      prev.includes(value) ? (prev.length > 1 ? prev.filter((v) => v !== value) : prev) : [...prev, value],
    );
  const [newPropName, setNewPropName] = useState("");
  const [newPropValue, setNewPropValue] = useState("");
  const [customError, setCustomError] = useState("");
  const [activeGroup, setActiveGroup] = useState(NAV_GROUPS[0].id);
  const [fileError, setFileError] = useState({});
  const fontInputRef = useRef(null);
  const [fontPacks, setFontPacks] = useState([]);
  const [googleDraft, setGoogleDraft] = useState(null); // null — поле «інший Google-шрифт» сховане
  const [fontBusy, setFontBusy] = useState(false);

  // Власні шрифти з бібліотеки (ті самі, що в «Параметрах» → шрифт)
  useEffect(() => {
    listFontPacks().then(setFontPacks);
  }, []);

  const currentMode = `${activeTheme}_${activeState}`;
  // Усі позначені режими; основний — першим (fixedState — лише цей стан)
  const modesFor = (fixedState) => {
    const list = themes.flatMap((t) => (fixedState ? [fixedState] : states).map((st) => `${t}_${st}`));
    const primary = `${activeTheme}_${fixedState || activeState}`;
    return [primary, ...list.filter((m) => m !== primary)];
  };
  const targetModes = modesFor();
  const asList = (modes) => (Array.isArray(modes) ? modes : [modes]);

  const tagName = targetElement?.tagName?.toLowerCase() || "?";
  // Селектор рахується за сусідами в DOM. Закріплюємо його, поки вікно відкрите: інакше поява чи
  // зникнення сусіда на сторінці змінила б його, і незастосовані правки скинулися б
  const elementId = useMemo(
    () => (targetElement ? getUniqueSelector(targetElement) : ""),
    [targetElement],
  );

  // «Оригінал» — сайт без змін: поля порожні й заблоковані, редагуються лише шаблони
  const locked = showOriginal;
  const [templateStyles, setEditedStyles] = useState({});
  const editedStyles = locked ? NO_STYLES : templateStyles;
  const editStyles = (updater) => {
    if (!locked) setEditedStyles(updater);
  };

  // Завантажуємо збережені стилі лише при зміні елемента або шаблону (інакше ввід скидався б при кожному оновленні контексту)
  useEffect(() => {
    if (elementId) {
      setEditedStyles(JSON.parse(JSON.stringify(getOverridesForElement(elementId))));
    }
  }, [elementId, activePreset]);

  // Попередній перегляд 3D: каркасу (::before) потрібна точка відліку, поки редактор відкритий.
  // Після «Застосувати» це робить DecoratorRuntime.
  const preview3d = !showOriginal && !!(editedStyles.light_default?.["--dec-3d"] || editedStyles.dark_default?.["--dec-3d"]);
  useEffect(() => {
    if (!preview3d || !targetElement || getComputedStyle(targetElement).position !== "static") {
      return undefined;
    }
    targetElement.style.position = "relative";
    return () => targetElement.style.removeProperty("position");
  }, [preview3d, targetElement]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Вікно на весь екран: сторінка під ним не гортається, і її смуги прокрутки не видно
  useEffect(() => {
    const roots = [document.documentElement, document.body];
    const before = roots.map((el) => el.style.overflow);
    roots.forEach((el) => (el.style.overflow = "hidden"));
    return () => roots.forEach((el, i) => (el.style.overflow = before[i]));
  }, []);

  // modes — один режим або список (за замовчуванням — усі позначені чекбоксами)
  const handleChange = (key, value, modes = targetModes) => {
    editStyles((prev) => {
      const next = { ...prev };
      asList(modes).forEach((mode) => {
        const modeStyles = { ...(prev[mode] || {}) };
        if (value === "" || value == null) delete modeStyles[key];
        else modeStyles[key] = value;
        next[mode] = modeStyles;
      });
      return next;
    });
  };

  const handleCursorFile = async (e, mode) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFileError((prev) => ({ ...prev, cursor: i18n.t("ui.DecoratorModal.oberitZobrazhenniaPngJpg") }));
      return;
    }
    if (file.size > MAX_CURSOR_KB * 1024) {
      setFileError((prev) => ({ ...prev, cursor: i18n.t("ui.DecoratorModal.failZavelykyiMaksymumKb", { MAX_CURSOR_KB: MAX_CURSOR_KB }) }));
      return;
    }
    try {
      let url = await readAsDataUrl(file);
      // GIF і SVG не зменшуємо: canvas втратив би анімацію та чіткість
      if (!/gif|svg/.test(file.type)) url = (await shrinkImage(url, 128)) || url;
      setFileError((prev) => ({ ...prev, cursor: "" }));
      handleChange("--dec-cursor-image", `url("${url}")`, mode);
    } catch {
      setFileError((prev) => ({ ...prev, cursor: i18n.t("ui.DecoratorModal.neVdalosiaProchytatyFail") }));
    }
  };

  const handleAddCustom = () => {
    const name = toCamel(newPropName);
    if (!/^(--)?[a-zA-Z][a-zA-Z0-9-]*$/.test(name)) {
      setCustomError(i18n.t("ui.DecoratorModal.nekorektnaNazvaVlastyvosti"));
      return;
    }
    if (!newPropValue.trim()) {
      setCustomError(i18n.t("ui.DecoratorModal.vkazhitZnachennia"));
      return;
    }
    handleChange(name, newPropValue.trim());
    setNewPropName("");
    setNewPropValue("");
    setCustomError("");
  };

  // Очищає всі позначені теми (обидва стани кожної)
  const clearCurrentTheme = () => {
    editStyles((prev) => {
      const next = { ...prev };
      themes.forEach((t) => {
        next[`${t}_default`] = {};
        next[`${t}_hover`] = {};
      });
      return next;
    });
  };

  // Записує правки елемента в активний шаблон
  const commitEdits = () => {
    if (locked) return;
    const existing = getOverridesForElement(elementId);

    MODES.forEach((mode) => {
      const modeStyles = editedStyles[mode] || {};
      const oldStyles = existing[mode] || {};
      const props = new Set([...Object.keys(modeStyles), ...Object.keys(oldStyles)]);

      props.forEach((cssProp) => {
        if (FORBIDDEN_PROPS.has(cssProp)) return;
        const next = modeStyles[cssProp] || "";
        const prev = oldStyles[cssProp] || "";
        if (next !== prev) {
          applyStyle(elementId, tagName, cssProp, prev, next, mode);
        }
      });
    });
  };

  const handleApply = () => {
    commitEdits();
    onClose();
  };

  // Перехід в «Оригінал» незастосовані правки не губить: вони лишаються в шаблоні
  const handleOriginal = () => {
    commitEdits();
    setShowOriginal(true);
  };

  const handleSkin = (id) => {
    commitEdits();
    setSkin(id);
  };

  // Олівець біля теми: шаблон бере її за основу, і правимо вже шаблон
  const handleEditSkin = (id) => {
    const index = templateForSkin(id);
    commitEdits();
    setTemplateSkin(index, id);
    setPendingPreset(index);
  };

  // Інший шаблон: спершу зберігаємо правки в поточний, а перемикаємо вже наступним рендером —
  // switchPreset кладе в слот стан, який бачив під час свого створення
  const handlePreset = (index) => {
    if (index === activePreset) {
      setShowOriginal(false);
      return;
    }
    commitEdits();
    setPendingPreset(index);
  };
  useEffect(() => {
    if (pendingPreset === null) return;
    setPendingPreset(null);
    switchPreset(pendingPreset);
  }, [pendingPreset, switchPreset]);

  // Інший елемент зі «Скелета» чи «Наживо»: правки попереднього зберігаємо в шаблон
  const handleSelect = (el) => {
    if (el === targetElement) return;
    if (!isSelectable(el)) {
      setRefreshes((n) => n + 1); // сторінка змінилася, елемента вже немає
      return;
    }
    // Клік у «Наживо» не забирає фокус — закриваємо список підказок поля самі
    if (document.activeElement?.matches("input, textarea")) document.activeElement.blur();
    commitEdits();
    onSelect(el);
  };

  const parentEl = targetElement?.parentElement;
  const parentTag = isSelectable(parentEl) ? parentEl.tagName.toLowerCase() : "";
  const onSelectParent = () => handleSelect(parentEl);

  // Новий знімок «Наживо»: змінився шаблон, збережені стилі чи декор-об'єкти або натиснули «Оновити»
  const liveVersion = useMemo(
    () => ({ styleOverrides, activePreset, showOriginal, decorItems, refreshes }),
    [styleOverrides, activePreset, showOriginal, decorItems, refreshes],
  );

  const handlePassthrough = () => {
    onClose();
    setTimeout(() => {
      if (
        tagName === "input" ||
        tagName === "textarea" ||
        tagName === "select"
      ) {
        targetElement.focus();
      } else {
        targetElement.click();
      }
    }, 10);
  };

  if (!targetElement) return null;

  const currentModeStyles = editedStyles[currentMode] || {};
  const customProps = Object.entries(currentModeStyles).filter(
    ([k]) => !KNOWN_PROPS.has(k) && !FORBIDDEN_PROPS.has(k),
  );
  const groupMode = (group) => modesFor(group?.fixedState);
  // Значення показуємо з основного (першого) режиму
  const stylesFor = (modes) => editedStyles[asList(modes)[0]] || {};

  const previewCss = showOriginal ? "" : buildOverridesCss(elementId, editedStyles);
  // Що завадить побачити 3D-грань: замінюваний елемент або overflow, що обрізає ::before
  const cubeBlocker = (() => {
    if (REPLACED_TAGS.test(tagName)) return "replaced";
    const cs = getComputedStyle(targetElement);
    return cs.overflowX !== "visible" || cs.overflowY !== "visible" ? "clip" : "";
  })();
  // Пропозиція для 3D: якщо в кнопки немає рамки (ні своєї, ні з Декоратора) — рамка кольору ребер.
  // Повертає готове значення border або "" (рамка вже є)
  const cubeBorderHint = (() => {
    const def = editedStyles[`${activeTheme}_default`] || {};
    if (def.border && def.border !== "none") return "";
    const cs = getComputedStyle(targetElement);
    const hasBorder = ["Top", "Right", "Bottom", "Left"].some(
      (side) => cs[`border${side}Style`] !== "none" && parseFloat(cs[`border${side}Width`]) > 0,
    );
    if (hasBorder && def.border !== "none") return "";
    const edge = def["--dec-3d-color"];
    return `2px solid ${edge && edge.startsWith("#") ? edge : rgbToHex(cs.color)}`;
  })();

  const renderTransform = (cssProp, val, placeholder) => {
    const fields = parseTransform(val);
    const setField = (key, v) =>
      handleChange(cssProp, buildTransform({ ...fields, [key]: v }, val));
    return (
      <>
        <TransformGrid>
          {TRANSFORM_FIELDS.map((f) => (
            <MiniField key={f.key}>
              {f.label}
              <PropInput
                type="number"
                step={f.step}
                value={fields[f.key] ?? ""}
                placeholder={String(f.def)}
                onChange={(e) => setField(f.key, e.target.value)}
                data-decorator-ignore="true"
              />
            </MiniField>
          ))}
        </TransformGrid>
        <SuggestField
          value={val}
          onChange={(v) => handleChange(cssProp, v)}
          suggestions={VALUE_SUGGESTIONS.transform}
          placeholder={placeholder}
          ariaLabel={i18n.t("ui.DecoratorModal.transformatsiiaCss")}
        />
      </>
    );
  };

  const renderColor = (value, onChange, label, placeholder) => (
    <Controls>
      <Swatch $color={value} $empty={!value} title={value || i18n.t("ui.DecoratorModal.neZadano")}>
        <input
          type="color"
          value={rgbToHex(value)}
          onChange={(e) => onChange(e.target.value)}
          aria-label={i18n.t("ui.DecoratorModal.palitra", { label: label })}
          data-decorator-ignore="true"
        />
      </Swatch>
      <SuggestField
        value={value}
        onChange={onChange}
        suggestions={COLOR_SUGGESTIONS}
        placeholder={placeholder}
        ariaLabel={label}
      />
    </Controls>
  );

  const renderSwitch = (on, onToggle, label) => (
    <>
      <Switch
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        $on={on}
        onClick={onToggle}
        data-decorator-ignore="true"
      />
      <SwitchLabel $on={on}>{on ? i18n.t("ui.DecoratorModal.uvimkneno") : i18n.t("ui.DecoratorModal.vymkneno")}</SwitchLabel>
    </>
  );

  const renderControl = ({ cssProp, label, type, placeholder }, val, mode = targetModes) => {
    const styles = stylesFor(mode);

    if (type === "gradient") {
      const hasValue = !!val && val !== "none";
      const parsed = parseGradient(val);
      const g = parsed || DEFAULT_GRADIENT;
      const simple = !hasValue || !!parsed;
      const setG = (patch) => handleChange(cssProp, buildGradient({ ...g, ...patch }), mode);
      return (
        <>
          <GradientPreview
            $draft={!hasValue}
            style={{ background: hasValue ? val : buildGradient(g) }}
            title={hasValue ? val : i18n.t("ui.DecoratorModal.zrazokShcheNeZastosovano")}
          />
          {simple ? (
            <>
              <Segmented role="radiogroup" aria-label={i18n.t("ui.DecoratorModal.typHradiienta")}>
                {[
                  ["linear", i18n.t("ui.DecoratorModal.liniinyi")],
                  ["radial", i18n.t("ui.DecoratorModal.radialnyiKolo")],
                ].map(([id, text]) => (
                  <SegmentBtn
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={g.type === id}
                    $active={g.type === id}
                    onClick={() => setG({ type: id })}
                    data-decorator-ignore="true"
                  >
                    {text}
                  </SegmentBtn>
                ))}
              </Segmented>
              {g.type === "linear" && (
                <Segmented role="radiogroup" aria-label={i18n.t("ui.DecoratorModal.napriamokHradiienta")}>
                  {GRADIENT_ANGLES().map(([angle, arrow, hint]) => (
                    <SegmentBtn
                      key={angle}
                      type="button"
                      role="radio"
                      aria-checked={g.angle === angle}
                      aria-label={hint}
                      title={hint}
                      $active={g.angle === angle}
                      onClick={() => setG({ angle })}
                      data-decorator-ignore="true"
                    >
                      {arrow}
                    </SegmentBtn>
                  ))}
                </Segmented>
              )}
              <PropDesc>{i18n.t("ui.DecoratorModal.pershyiKolir")}</PropDesc>
              {renderColor(g.from, (v) => setG({ from: v || DEFAULT_GRADIENT.from }), i18n.t("ui.DecoratorModal.pershyiKolir"), "#ffb36c")}
              <PropDesc>{i18n.t("ui.DecoratorModal.druhyiKolir")}</PropDesc>
              {renderColor(g.to, (v) => setG({ to: v || DEFAULT_GRADIENT.to }), i18n.t("ui.DecoratorModal.druhyiKolir"), "#a855f7")}
            </>
          ) : (
            <PropDesc>{i18n.t("ui.DecoratorModal.hradiientSkladnishyiZaDva")}</PropDesc>
          )}
          <PropDesc>{i18n.t("ui.DecoratorModal.hotovyiHradiientAboSvii")}</PropDesc>
          <SuggestField
            value={val}
            onChange={(v) => handleChange(cssProp, v, mode)}
            suggestions={GRADIENT_SUGGESTIONS}
            placeholder="linear-gradient(135deg, #ffb36c, #a855f7)"
            ariaLabel={label}
          />
          <GradientHelp>
            <summary>{i18n.t("ui.DecoratorModal.iakNapysatySviiHradiient")}</summary>
            <div>
              <p>
                <b>{i18n.t("ui.DecoratorModal.liniinyi2")}</b> <code>{i18n.t("ui.DecoratorModal.linearGradientNapriamokKolir1")}</code> {i18n.t("ui.DecoratorModal.koloryPlavnoPerekhodiatUzdovzh")}
              </p>
              <ul>
                <li>
                  {i18n.t("ui.DecoratorModal.napriamokKut")} <code>90deg</code> {i18n.t("ui.DecoratorModal.zlivaNapravo2")} <code>180deg</code> {i18n.t("ui.DecoratorModal.zhoryVnyz2")}{" "}
                  <code>135deg</code> {i18n.t("ui.DecoratorModal.poDiahonaliAboSlovamy")} <code>to right</code>,{" "}
                  <code>to bottom right</code>.
                </li>
                <li>
                  {i18n.t("ui.DecoratorModal.kolorivMozheButySkilky")}{" "}
                  <code>linear-gradient(90deg, red, yellow, green)</code>.
                </li>
                <li>
                  {i18n.t("ui.DecoratorModal.pozytsiiKazhutDePochynaietsia")}{" "}
                  <code>#ffb36c 0%, #ef4444 50%, #a855f7 100%</code>.
                </li>
                <li>
                  {i18n.t("ui.DecoratorModal.odnakoviPozytsiiDaiutRizku")} <code>red 50%, blue 50%</code>.
                </li>
              </ul>
              <p>
                <b>{i18n.t("ui.DecoratorModal.radialnyi")}</b> <code>{i18n.t("ui.DecoratorModal.radialGradientCircleKolir1")}</code> {i18n.t("ui.DecoratorModal.koloShchoRozkhodytsiaZ")}
              </p>
              <p>
                <b>{i18n.t("ui.DecoratorModal.prozorist")}</b> <code>transparent</code> {i18n.t("ui.DecoratorModal.abo")} <code>rgba(0,0,0,0.6)</code>{i18n.t("ui.DecoratorModal.napryklad")} <code>linear-gradient(transparent, rgba(0,0,0,0.6))</code> {i18n.t("ui.DecoratorModal.zatemnenniaZnyzuShchobTekst")}
              </p>
              <p>
                {i18n.t("ui.DecoratorModal.hradiientLiahaiePoverkhKoloru")} <code>none</code>{" "}
                {i18n.t("ui.DecoratorModal.aboKnopkaSkynuty")}
              </p>
            </div>
          </GradientHelp>
        </>
      );
    }

    if (type === "cursorImage") {
      const src = parseCssUrl(val);
      const size = styles["--dec-cursor-size"] || "32px";
      return (
        <>
          <Controls>
            <ImagePreview>{src ? <img src={src} alt="" /> : <FiImage />}</ImagePreview>
            <UploadBtn data-decorator-ignore="true">
              <FiUpload /> {src ? i18n.t("ui.DecoratorModal.zaminyty") : i18n.t("ui.DecoratorModal.fotoAboGif")}
              <input
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
                onChange={(e) => handleCursorFile(e, mode)}
                data-decorator-ignore="true"
              />
            </UploadBtn>
            <SelectWrap $flex="0 0 104px">
              <Select
                value={size}
                disabled={!src}
                onChange={(e) =>
                  handleChange("--dec-cursor-size", e.target.value === "32px" ? "" : e.target.value, mode)
                }
                aria-label={i18n.t("ui.DecoratorModal.rozmirKursora")}
                data-decorator-ignore="true"
              >
                {CURSOR_SIZES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
              <FiChevronDown />
            </SelectWrap>
          </Controls>
          {fileError.cursor && <ErrorText role="alert">{fileError.cursor}</ErrorText>}
        </>
      );
    }

    if (type === "blockText") {
      // Що зараз написано в елементі (перший непорожній текстовий вузол)
      let current = "";
      if (targetElement) {
        const walker = document.createTreeWalker(targetElement, NodeFilter.SHOW_TEXT, {
          acceptNode: (node) => (node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP),
        });
        current = walker.nextNode()?.nodeValue.trim() || "";
      }
      if (!current && !val) {
        return (
          <Warning role="note" $tone="hint">
            <FiInfo />
            <span>{i18n.t("ui.DecoratorModal.uTsomuElementiNemaie")}</span>
          </Warning>
        );
      }
      return (
        <>
          <PropInput
            value={val}
            maxLength={200}
            onChange={(e) => handleChange(cssProp, e.target.value.trim() ? e.target.value : "", mode)}
            placeholder={current ? i18n.t("ui.DecoratorModal.zaraz", { current: current }) : i18n.t("ui.DecoratorModal.sviiTekst")}
            aria-label={label}
            style={{ fontFamily: "inherit", fontSize: 14 }}
            data-decorator-ignore="true"
          />
          <PropDesc>
            {i18n.t("ui.DecoratorModal.zminiuietsiaLysheHolovnyiNapys")}
          </PropDesc>
        </>
      );
    }

    if (type === "clickFx") {
      const color = styles["--dec-click-fx-color"] || "";
      const preview = (e, id) => {
        const box = e.currentTarget.getBoundingClientRect();
        playClickEffect(id, box.left + box.width / 2, box.top + box.height / 2, color || undefined);
      };
      return (
        <>
          <Controls>
            <SelectWrap>
              <Select
                value={val}
                onChange={(e) => handleChange(cssProp, e.target.value, mode)}
                aria-label={label}
                data-decorator-ignore="true"
              >
                <option value="">{i18n.t("ui.DecoratorModal.bezEfektu")}</option>
                {CLICK_EFFECTS.map((fx) => (
                  <option key={fx.id} value={fx.id}>
                    {fx.label} — {fx.hint}
                  </option>
                ))}
              </Select>
              <FiChevronDown />
            </SelectWrap>
            <IconBtn
              type="button"
              disabled={!val}
              onClick={(e) => preview(e, val)}
              aria-label={i18n.t("ui.DecoratorModal.pokazatyEfekt")}
              title={i18n.t("ui.DecoratorModal.pokazatyEfekt")}
              data-decorator-ignore="true"
            >
              <FiPlay />
            </IconBtn>
          </Controls>
          {val && (
            <>
              <PropDesc>{i18n.t("ui.DecoratorModal.kolirChastynok")}</PropDesc>
              {renderColor(color, (v) => handleChange("--dec-click-fx-color", v, mode), i18n.t("ui.DecoratorModal.kolirChastynok"), i18n.t("ui.DecoratorModal.riznobarvniIakZadumanoEfektom"))}
            </>
          )}
        </>
      );
    }

    if (type === "font") {
      const src = styles["--dec-font-src"] || "";
      const choice = val ? parseFontSrc(src) : null;
      const isListedGoogle =
        choice?.kind === "google" && GOOGLE_FONTS.some((f) => f.name.toLowerCase() === choice.name.toLowerCase());
      const selectValue = !choice
        ? ""
        : choice.kind === "google" && !isListedGoogle
          ? "google-custom"
          : choice.kind === "google"
            ? `google:${GOOGLE_FONTS.find((f) => f.name.toLowerCase() === choice.name.toLowerCase()).name}`
            : src;
      const setFont = (next) => {
        const result = fontStyles(next);
        if (!result) {
          ["fontFamily", "--font-family", "--dec-font-src"].forEach((key) => handleChange(key, "", mode));
          return;
        }
        ensureDecoratorFont(result.src);
        handleChange("fontFamily", result.stack, mode);
        handleChange("--font-family", result.stack, mode);
        handleChange("--dec-font-src", result.src, mode);
      };
      const onSelect = (value) => {
        setFileError((prev) => ({ ...prev, font: "" }));
        if (value === "google-custom") {
          setGoogleDraft(choice?.kind === "google" ? choice.name : "");
          return;
        }
        if (value === "file") {
          fontInputRef.current?.click();
          return;
        }
        setGoogleDraft(null);
        if (!value) return setFont(null);
        if (value === "system") return setFont({ kind: "system" });
        const [kind, ...rest] = value.split(":");
        const name = rest.join(":");
        if (kind === "stykhiia") setFont({ kind, id: name });
        else if (kind === "google") setFont({ kind, name });
        else if (kind === "pack") setFont({ kind, id: name });
      };
      const onFontFiles = async (e) => {
        const files = [...(e.target.files || [])];
        e.target.value = "";
        if (!files.length) return;
        setFontBusy(true);
        try {
          const meta = await saveFontPack(await readFontPack(files));
          setFontPacks(await listFontPacks());
          setFont({ kind: "pack", id: meta.id });
          setFileError((prev) => ({ ...prev, font: "" }));
        } catch (err) {
          setFileError((prev) => ({ ...prev, font: err?.message || i18n.t("ui.DecoratorModal.neVdalosiaDodatyShryft") }));
        } finally {
          setFontBusy(false);
        }
      };
      return (
        <>
          <SelectWrap>
            <Select
              value={googleDraft !== null ? "google-custom" : selectValue}
              onChange={(e) => onSelect(e.target.value)}
              aria-label={label}
              disabled={fontBusy}
              data-decorator-ignore="true"
            >
              <option value="">{i18n.t("ui.DecoratorModal.iakNaSaiti")}</option>
              <option value="system">{i18n.t("ui.DecoratorModal.bezShryftaSystemnyiShryft")}</option>
              <optgroup label={i18n.t("ui.DecoratorModal.shryftyStykhii")}>
                {STYKHIIA_FONTS.map((f) => (
                  <option key={f.id} value={`stykhiia:${f.id}`}>
                    {i18n.t("ui.DecoratorModal.stykhiia")} {f.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Google Fonts">
                {GOOGLE_FONTS.map((f) => (
                  <option key={f.name} value={`google:${f.name}`}>
                    {f.name} — {f.hint}
                  </option>
                ))}
                <option value="google-custom">
                  {choice?.kind === "google" && !isListedGoogle ? i18n.t("ui.DecoratorModal.inshyi", { name: choice.name }) : i18n.t("ui.DecoratorModal.inshyiShryftZGoogle")}
                </option>
              </optgroup>
              <optgroup label={i18n.t("ui.DecoratorModal.moiShryfty")}>
                {fontPacks.map((pack) => (
                  <option key={pack.id} value={`pack:${pack.id}`}>
                    {pack.name}
                  </option>
                ))}
                <option value="file">{fontBusy ? i18n.t("ui.DecoratorModal.dodaiuShryft") : i18n.t("ui.DecoratorModal.zavantazhytyFailShryftuTtf")}</option>
              </optgroup>
            </Select>
            <FiChevronDown />
          </SelectWrap>
          <input
            ref={fontInputRef}
            type="file"
            accept=".ttf,.otf,.woff,.woff2,.zip,font/*"
            multiple
            hidden
            onChange={onFontFiles}
            data-decorator-ignore="true"
          />
          {googleDraft !== null && (
            <Controls>
              <SuggestField
                value={googleDraft}
                onChange={setGoogleDraft}
                suggestions={GOOGLE_FONTS.map((f) => ({ value: f.name, label: f.hint }))}
                onEnter={() => googleDraft.trim() && (setFont({ kind: "google", name: googleDraft }), setGoogleDraft(null))}
                placeholder={i18n.t("ui.DecoratorModal.nazvaZFontsGoogle")}
                ariaLabel={i18n.t("ui.DecoratorModal.nazvaShryftuZGoogle")}
              />
              <AddBtn
                type="button"
                disabled={!googleDraft.trim()}
                onClick={() => {
                  setFont({ kind: "google", name: googleDraft });
                  setGoogleDraft(null);
                }}
                aria-label={i18n.t("ui.DecoratorModal.zastosuvatyShryft")}
                title={i18n.t("ui.DecoratorModal.zastosuvaty")}
                data-decorator-ignore="true"
              >
                <FiCheck />
              </AddBtn>
            </Controls>
          )}
          <FontPreview style={{ fontFamily: val || "inherit" }}>
            {i18n.t("ui.DecoratorModal.pohodaVKonotopi3")}
          </FontPreview>
          {fileError.font && <ErrorText role="alert">{fileError.font}</ErrorText>}
        </>
      );
    }

    if (type === "react") {
      const on = !!val;
      return (
        <>
          <Controls>{renderSwitch(on, () => handleChange(cssProp, on ? "" : "1", mode), label)}</Controls>
          {on &&
            renderColor(
              styles["--dec-react-color"] || "",
              (v) => handleChange("--dec-react-color", v, mode),
              i18n.t("ui.DecoratorModal.kolirTini"),
              i18n.t("ui.DecoratorModal.iakUTekstu"),
            )}
        </>
      );
    }

    if (type === "threeD") {
      const on = !!val;
      const depth = styles["--dec-3d-depth"] || CUBE_DEFAULT_DEPTH;
      return (
        <>
        <Controls>
          {renderSwitch(on, () => handleChange(cssProp, on ? "" : "1", mode), label)}
          {on && (
            <SelectWrap $flex="0 0 130px">
              <Select
                value={depth}
                onChange={(e) =>
                  handleChange(
                    "--dec-3d-depth",
                    e.target.value === CUBE_DEFAULT_DEPTH ? "" : e.target.value,
                    mode,
                  )
                }
                aria-label={i18n.t("ui.DecoratorModal.hlybynaZadnoiHrani")}
                data-decorator-ignore="true"
              >
                {EDGE_DEPTHS.map((d) => (
                  <option key={d} value={d}>
                    {i18n.t("ui.DecoratorModal.hran")} {d}
                  </option>
                ))}
              </Select>
              <FiChevronDown />
            </SelectWrap>
          )}
        </Controls>
          {on && (
            <>
              <PropDesc>{i18n.t("ui.DecoratorModal.polozhenniaZadnoiHrani")}</PropDesc>
              <Segmented role="radiogroup" aria-label={i18n.t("ui.DecoratorModal.polozhenniaZadnoiHrani")}>
                {Object.entries(CUBE_DIR_ICONS).map(([id, DirIcon]) => {
                  const active = (styles["--dec-3d-dir"] || CUBE_DEFAULT_DIR) === id;
                  return (
                    <SegmentBtn
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={CUBE_DIRECTIONS[id].label}
                      title={CUBE_DIRECTIONS[id].label}
                      $active={active}
                      onClick={() =>
                        handleChange("--dec-3d-dir", id === CUBE_DEFAULT_DIR ? "" : id, mode)
                      }
                      data-decorator-ignore="true"
                    >
                      <DirIcon />
                    </SegmentBtn>
                  );
                })}
              </Segmented>
              <PropDesc>{i18n.t("ui.DecoratorModal.kolirReber")}</PropDesc>
              {renderColor(
                styles["--dec-3d-color"] || "",
                (v) => handleChange("--dec-3d-color", v, mode),
                i18n.t("ui.DecoratorModal.kolirReber"),
                i18n.t("ui.DecoratorModal.iakUTekstu"),
              )}
              <PropDesc>{i18n.t("ui.DecoratorModal.zalyvkaVseredyniHranei")}</PropDesc>
              {(() => {
                const fill = styles["--dec-3d-fill"] || "";
                const fillMode = !fill ? "button" : fill === "transparent" ? "none" : "custom";
                const setFill = (v) => handleChange("--dec-3d-fill", v, mode);
                return (
                  <>
                    <Segmented role="radiogroup" aria-label={i18n.t("ui.DecoratorModal.zalyvkaVseredyniHranei")}>
                      {[
                        ["button", i18n.t("ui.DecoratorModal.iakKnopka"), ""],
                        ["custom", i18n.t("ui.DecoratorModal.sviiKolir"), "#000000"],
                        ["none", i18n.t("ui.DecoratorModal.bezZalyvky"), "transparent"],
                      ].map(([id, text, value]) => (
                        <SegmentBtn
                          key={id}
                          type="button"
                          role="radio"
                          aria-checked={fillMode === id}
                          $active={fillMode === id}
                          onClick={() => fillMode !== id && setFill(value)}
                          data-decorator-ignore="true"
                        >
                          {text}
                        </SegmentBtn>
                      ))}
                    </Segmented>
                    {fillMode === "custom" && renderColor(fill, setFill, i18n.t("ui.DecoratorModal.kolirZalyvky"), "#000000")}
                  </>
                );
              })()}
            </>
          )}
          {on && !cubeBlocker && cubeBorderHint && (
            <Warning role="note" $tone="hint">
              <FiInfo />
              <span>
                {i18n.t("ui.DecoratorModal.propozytsiiaUKnopkyNemaie")}{" "}
                <code>{cubeBorderHint}</code>{i18n.t("ui.DecoratorModal.shchobKubMavChitki")}
              </span>
              <GhostBtn
                onClick={() => {
                  handleChange("border", cubeBorderHint, mode);
                  handleChange("borderRadius", "0", mode);
                }}
                data-decorator-ignore="true"
              >
                <FiCheck /> {i18n.t("ui.DecoratorModal.zastosuvaty")}
              </GhostBtn>
            </Warning>
          )}
          {cubeBlocker && (
            <Warning role="note">
              <FiAlertTriangle />
              <span>
                {cubeBlocker === "replaced"
                  ? i18n.t("ui.DecoratorModal.naHranNeNamaliuvaty", { tagName: tagName })
                  : i18n.t("ui.DecoratorModal.tseiElementObrizaieVse")}{" "}
                {parentTag ? i18n.t("ui.DecoratorModal.vyberitBatkivskyiElementNapryklad") : ""}
              </span>
              {parentTag && (
                <GhostBtn onClick={onSelectParent} data-decorator-ignore="true">
                  <FiCornerLeftUp /> &lt;{parentTag}&gt;
                </GhostBtn>
              )}
            </Warning>
          )}
        </>
      );
    }

    if (type === "color") {
      return renderColor(val, (v) => handleChange(cssProp, v), label, i18n.t("ui.DecoratorModal.ffb36cAboTransparent"));
    }

    if (type === "cursor") {
      return (
        <SelectWrap>
          <Select
            value={val}
            onChange={(e) => handleChange(cssProp, e.target.value)}
            data-decorator-ignore="true"
            aria-label={i18n.t("ui.DecoratorModal.vyhliadKursora", { label: label })}
          >
            <option value="">{i18n.t("ui.DecoratorModal.uspadkovuietsia")}</option>
            <option value="default">{i18n.t("ui.DecoratorModal.strilkaDefault")}</option>
            <option value="pointer">{i18n.t("ui.DecoratorModal.vkazivnykPointer")}</option>
            <option value="grab">{i18n.t("ui.DecoratorModal.rukaVidkrytaGrab")}</option>
            <option value="grabbing">{i18n.t("ui.DecoratorModal.rukaStysnutaGrabbing")}</option>
            <option value="zoom-in">{i18n.t("ui.DecoratorModal.zbilshenniaZoomIn")}</option>
            <option value="zoom-out">{i18n.t("ui.DecoratorModal.zmenshenniaZoomOut")}</option>
            <option value="text">{i18n.t("ui.DecoratorModal.tekstText")}</option>
            <option value="not-allowed">{i18n.t("ui.DecoratorModal.zaboronenoNotAllowed")}</option>
            <option value="help">{i18n.t("ui.DecoratorModal.dovidkaHelp")}</option>
            <option value="wait">{i18n.t("ui.DecoratorModal.ochikuvanniaWait")}</option>
            <option value="move">{i18n.t("ui.DecoratorModal.peremishchenniaMove")}</option>
          </Select>
          <FiChevronDown />
        </SelectWrap>
      );
    }

    if (type === "border") {
      const parsed = parseBorder(val);
      const widths = BORDER_WIDTHS.includes(parsed.width)
        ? BORDER_WIDTHS
        : [...BORDER_WIDTHS, parsed.width];
      const set = (w, s, c) => handleChange(cssProp, combineBorder(w, s, c));
      return (
        <>
          <Controls>
            <SelectWrap $flex={1} $min="76px">
              <Select
                value={parsed.width}
                onChange={(e) => set(e.target.value, parsed.style, parsed.color)}
                data-decorator-ignore="true"
                aria-label={i18n.t("ui.DecoratorModal.tovshchyna", { label: label })}
              >
                {widths.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </Select>
              <FiChevronDown />
            </SelectWrap>
            <SelectWrap $flex={2}>
              <Select
                value={parsed.style}
                onChange={(e) => set(parsed.width, e.target.value, parsed.color)}
                data-decorator-ignore="true"
                aria-label={i18n.t("ui.DecoratorModal.styl", { label: label })}
              >
                <option value="none">{i18n.t("ui.DecoratorModal.nemaie")}</option>
                <option value="solid">{i18n.t("ui.DecoratorModal.sutsilna")}</option>
                <option value="double">{i18n.t("ui.DecoratorModal.podviina")}</option>
                <option value="dashed">{i18n.t("ui.DecoratorModal.shtrykhova")}</option>
                <option value="dotted">{i18n.t("ui.DecoratorModal.punktyrna")}</option>
                <option value="groove">{i18n.t("ui.DecoratorModal.3dZholob")}</option>
                <option value="ridge">{i18n.t("ui.DecoratorModal.3dHrebin")}</option>
                <option value="inset">{i18n.t("ui.DecoratorModal.3dVtysnuta")}</option>
                <option value="outset">{i18n.t("ui.DecoratorModal.3dVytysnuta")}</option>
              </Select>
              <FiChevronDown />
            </SelectWrap>
          </Controls>
          {parsed.style !== "none" &&
            renderColor(
              parsed.color,
              (c) => set(parsed.width, parsed.style, c),
              i18n.t("ui.DecoratorModal.kolir", { label: label }),
              "#ffb36c",
            )}
        </>
      );
    }

    if (type === "transform") return renderTransform(cssProp, val, placeholder);

    return (
      <>
        <SuggestField
          value={val}
          onChange={(v) => handleChange(cssProp, v)}
          suggestions={suggestionsFor(cssProp)}
          placeholder={placeholder || i18n.t("ui.DecoratorModal.uspadkovuietsia2")}
          ariaLabel={label}
        />
        {isSlowValue(val) && (
          <SlowNote role="note">
            <FiAlertCircle />
            {i18n.t("ui.DecoratorModal.rozmyttiaPovilneNaSlabkykh")}
          </SlowNote>
        )}
      </>
    );
  };

  // Режим, у якому живе властивість: власний fixedState картки важливіший за групу
  const propMode = (prop, group) => (prop.fixedState ? modesFor(prop.fixedState) : groupMode(group));
  const groupCount = (group) => {
    if (group.id === "custom") return customProps.length;
    return group.props.filter((key) => {
      const prop = EDITABLE_PROPS_CONFIG[key];
      return stylesFor(propMode(prop, group))[prop.cssProp];
    }).length;
  };
  const currentGroup = NAV_GROUPS.find((g) => g.id === activeGroup) || NAV_GROUPS[0];

  const resetProp = (prop, modes) =>
    editStyles((prev) => {
      const next = { ...prev };
      asList(modes).forEach((mode) => {
        const modeStyles = { ...(prev[mode] || {}) };
        [prop.cssProp, ...(prop.extraKeys || [])].forEach((key) => delete modeStyles[key]);
        next[mode] = modeStyles;
      });
      return next;
    });

  const renderPropCard = (prop, groupModeValue = targetModes) => {
    const mode = prop.fixedState ? modesFor(prop.fixedState) : groupModeValue;
    const modes = asList(mode);
    const val = stylesFor(mode)[prop.cssProp] || "";
    // У позначених комбінаціях різні значення — зміна їх вирівняє
    const mixed = new Set(modes.map((m) => (editedStyles[m] || {})[prop.cssProp] || "")).size > 1;
    const changed = modes.some((m) => (editedStyles[m] || {})[prop.cssProp]);
    const Icon = prop.icon;
    return (
      <PropCard key={prop.cssProp} $changed={changed}>
        <PropHead>
          <PropIcon $changed={changed}>
            <Icon />
          </PropIcon>
          <PropText>
            <PropLabel>
              {prop.label}
              {mixed ? (
                <ChangedTag title={i18n.t("ui.DecoratorModal.uPoznachenykhTemakhStanakh")}>
                  {i18n.t("ui.DecoratorModal.rizniZnachennia")}
                </ChangedTag>
              ) : (
                val && (
                  <ChangedDot
                    role="img"
                    aria-label={i18n.t("ui.DecoratorModal.zmineno")}
                    title={i18n.t("ui.DecoratorModal.zmineno")}
                  />
                )
              )}
            </PropLabel>
            <PropDesc>{prop.desc}</PropDesc>
          </PropText>
          {changed && (
            <ResetBtn
              onClick={() => resetProp(prop, mode)}
              aria-label={i18n.t("ui.DecoratorModal.skynuty", { label: prop.label })}
              title={i18n.t("ui.DecoratorModal.skynuty2")}
              data-decorator-ignore="true"
            >
              <FiRotateCcw />
            </ResetBtn>
          )}
        </PropHead>
        {renderControl(prop, val, mode)}
      </PropCard>
    );
  };

  const renderCustomCss = () => (
    <PropCard $wide $changed={customProps.length > 0}>
      <PropHead>
        <PropIcon $changed={customProps.length > 0}>
          <FiCode />
        </PropIcon>
        <PropText>
          <PropLabel>{i18n.t("ui.DecoratorModal.vlasniVlastyvosti")}</PropLabel>
          <PropDesc>{i18n.t("ui.DecoratorModal.budIakaCssVlastyvist")}</PropDesc>
        </PropText>
      </PropHead>

      {customProps.length === 0 && <EmptyNote>{i18n.t("ui.DecoratorModal.vlasnykhVlastyvosteiShcheNemaie")}</EmptyNote>}

      {customProps.map(([name, value]) => (
        <Controls key={name}>
          <CustomName title={name}>{name}</CustomName>
          <SuggestField
            value={value}
            onChange={(v) =>
              // Порожнє значення під час введення не видаляє рядок — пишемо як є в усі позначені
              editStyles((prev) => {
                const next = { ...prev };
                targetModes.forEach((m) => {
                  next[m] = { ...(prev[m] || {}), [name]: v };
                });
                return next;
              })
            }
            suggestions={suggestionsFor(name)}
            ariaLabel={name}
          />
          <ResetBtn
            onClick={() => handleChange(name, "")}
            aria-label={i18n.t("ui.DecoratorModal.prybraty", { name: name })}
            title={i18n.t("ui.DecoratorModal.prybraty2")}
            data-decorator-ignore="true"
          >
            <FiX />
          </ResetBtn>
        </Controls>
      ))}

      <Controls>
        <SuggestField
          value={newPropName}
          onChange={setNewPropName}
          suggestions={PROPERTY_SUGGESTIONS}
          placeholder={i18n.t("ui.DecoratorModal.vlastyvistNaprLetterSpacing")}
          ariaLabel={i18n.t("ui.DecoratorModal.nazvaVlastyvosti")}
        />
        <SuggestField
          value={newPropValue}
          onChange={setNewPropValue}
          suggestions={suggestionsFor(newPropName.trim())}
          onEnter={handleAddCustom}
          placeholder={i18n.t("ui.DecoratorModal.znachennia")}
          ariaLabel={i18n.t("ui.DecoratorModal.znachenniaVlastyvosti")}
        />
        <AddBtn
          onClick={handleAddCustom}
          aria-label={i18n.t("ui.DecoratorModal.dodatyVlastyvist")}
          title={i18n.t("ui.DecoratorModal.dodaty")}
          data-decorator-ignore="true"
        >
          <FiPlus />
        </AddBtn>
      </Controls>
      {customError && <ErrorText role="alert">{customError}</ErrorText>}
      {(isRiskyProp(newPropName) || customProps.some(([name]) => isRiskyProp(name))) && (
        <Warning role="note">
          <FiAlertTriangle />
          <span>
            <b>{i18n.t("ui.DecoratorModal.budteVMiru")}</b> {i18n.t("ui.DecoratorModal.shyrynaVysotaProzoristVidstupy")}
          </span>
        </Warning>
      )}
    </PropCard>
  );

  const actions = (
    <>
      <PassthroughBtn
        onClick={handlePassthrough}
        title={i18n.t("ui.DecoratorModal.natysnutyNaElementIak")}
        data-decorator-ignore="true"
      >
        <FiPlay /> {i18n.t("ui.DecoratorModal.vykonatyDiiu")}
      </PassthroughBtn>
      <ApplyBtn onClick={handleApply} disabled={locked} data-decorator-ignore="true">
        <FiCheck /> {i18n.t("ui.DecoratorModal.zastosuvaty")}
      </ApplyBtn>
    </>
  );

  return (
    <Overlay
      // pageActivity.js ставить на паузу анімації поза «активною» модалкою — першою з aria-modal.
      // Коли відкриті «Параметри», активними вважаються вони, і поява Декоратора (opacity 0 → 1)
      // застигала посередині — вікно лишалося напівпрозорим. Атрибут виводить його з-під паузи.
      data-active-overlay=""
      data-decorator-modal=""
      $light={!isDarkMode}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      data-decorator-ignore="true"
    >
      <style>{previewCss}</style>

      <Modal
        role="dialog"
        aria-modal="true"
        aria-labelledby="decorator-title"
        data-decorator-ignore="true"
        onClick={(e) => e.stopPropagation()}
      >
        <ModalHeader>
          <SideToggle
            type="button"
            $open={panels.side}
            aria-expanded={panels.side}
            aria-label={sideLabel(panels.side)}
            title={sideLabel(panels.side)}
            onClick={() => changePanels({ ...panels, side: !panels.side })}
            data-decorator-ignore="true"
          >
            <FiSidebar />
          </SideToggle>
          <Title id="decorator-title">
            <FiPenTool aria-hidden="true" /> {i18n.t("ui.DecoratorModal.dekorator")} <TagBadge>&lt;{tagName}&gt;</TagBadge>
          </Title>
          <PanelToggles role="group">
            {[
              ["tree", i18n.t("ui.DecoratorModal.skelet"), FiGitMerge],
              ["live", i18n.t("ui.DecoratorModal.nazhyvo"), FiRadio],
            ].map(([id, text, PanelIcon]) => (
              <PanelToggle
                key={id}
                type="button"
                aria-pressed={panels[id]}
                aria-label={text}
                title={text}
                $active={panels[id]}
                onClick={() => togglePanel(id)}
                data-decorator-ignore="true"
              >
                <PanelIcon aria-hidden="true" /> <WideOnly>{text}</WideOnly>
              </PanelToggle>
            ))}
            <SideToggle
              type="button"
              $right
              $open={rightOpen}
              aria-expanded={rightOpen}
              aria-label={sideLabel(rightOpen)}
              title={sideLabel(rightOpen)}
              onClick={toggleRight}
              data-decorator-ignore="true"
            >
              <FiSidebar />
            </SideToggle>
          </PanelToggles>
          <HeaderActions>{actions}</HeaderActions>
          <CloseBtn
            onClick={onClose}
            aria-label={i18n.t("ui.DecoratorModal.zakryty")}
            title={i18n.t("ui.DecoratorModal.zakrytyEsc")}
            data-decorator-ignore="true"
          >
            <FiX />
          </CloseBtn>
        </ModalHeader>

        <Main>
          <Sidebar $collapsed={!panels.side} aria-label={i18n.t("ui.DecoratorModal.rozdilyDekoratora")}>
            <PresetBlock>
              <DecoratorPresetPicker
                embedded
                activePreset={activePreset}
                showOriginal={showOriginal}
                counts={presetChangeCounts}
                onOriginal={handleOriginal}
                skin={skin}
                onSkin={handleSkin}
                onEditSkin={handleEditSkin}
                onPreset={handlePreset}
              />
            </PresetBlock>

            <PanelGroup id="style" title={i18n.t("skins.groupStyle")} value={currentGroup.title} embedded>
            <NavList role="tablist" aria-orientation="vertical">
              {NAV_GROUPS.map((group) => {
                const active = group.id === currentGroup.id;
                const count = groupCount(group);
                const GroupIcon = group.icon;
                return (
                  <NavItem
                    key={group.id}
                    role="tab"
                    aria-selected={active}
                    aria-label={panels.side ? undefined : group.title}
                    title={panels.side ? undefined : group.title}
                    $active={active}
                    onClick={() => setActiveGroup(group.id)}
                    data-decorator-ignore="true"
                  >
                    <NavIcon $active={active}>
                      <GroupIcon />
                    </NavIcon>
                    <NavText>{group.title}</NavText>
                    {count > 0 && <CountBadge aria-label={i18n.t("ui.DecoratorModal.zmin", { count: count })}>{count}</CountBadge>}
                  </NavItem>
                );
              })}
            </NavList>
            </PanelGroup>

            <SideFooter>
              <TextBtn onClick={clearCurrentTheme} disabled={locked} data-decorator-ignore="true">
                <FiRotateCcw /> {i18n.t("ui.DecoratorModal.ochystytyTemu")}
              </TextBtn>
            </SideFooter>
          </Sidebar>

          <Work>
            <Content role="tabpanel" aria-label={currentGroup.title} data-suggest-scroll="">
              <ContentHead>
                <ContentTitle>{currentGroup.title}</ContentTitle>
                <ModeBlock inert={locked} role="group" aria-label={i18n.t("ui.DecoratorModal.shchoRedahuiemo")}>
                  {[
                    {
                      label: i18n.t("ui.DecoratorModal.temaSaitu"),
                      list: themes,
                      setList: setThemes,
                      items: [
                        ["light", i18n.t("ui.DecoratorModal.denna")],
                        ["dark", i18n.t("ui.DecoratorModal.temna")],
                      ],
                    },
                    {
                      label: i18n.t("ui.DecoratorModal.stanElementa"),
                      list: states,
                      setList: setStates,
                      items: [
                        ["default", i18n.t("ui.DecoratorModal.zvychainyi")],
                        ["hover", i18n.t("ui.DecoratorModal.navedennia")],
                      ],
                    },
                  ].map((group) => (
                    <Segmented key={group.label} role="group" aria-label={group.label}>
                      {group.items.map(([id, text]) => {
                        const on = group.list.includes(id);
                        return (
                          <SegmentBtn
                            key={id}
                            type="button"
                            role="checkbox"
                            aria-checked={on}
                            $active={on}
                            title={on && group.list.length === 1 ? i18n.t("ui.DecoratorModal.khochaBOdynPunkt") : undefined}
                            onClick={() => toggleIn(group.setList, id)}
                            data-decorator-ignore="true"
                          >
                            <CheckMark $on={on}>{on && <FiCheck />}</CheckMark>
                            {text}
                          </SegmentBtn>
                        );
                      })}
                    </Segmented>
                  ))}
                  <TextBtn
                    type="button"
                    title={
                      targetModes.length > 1
                        ? i18n.t("ui.DecoratorModal.zminyZapyshutsiaOdrazuV", { length: targetModes.length })
                        : i18n.t("ui.DecoratorModal.poznachteKilkaZminaZapyshetsia")
                    }
                    onClick={() => {
                      const all = targetModes.length < 4;
                      setThemes(all ? ["light", "dark"] : [siteTheme]);
                      setStates(all ? ["default", "hover"] : ["default"]);
                    }}
                    data-decorator-ignore="true"
                  >
                    {targetModes.length < 4
                      ? i18n.t("ui.DecoratorModal.poznachytyVsi4")
                      : i18n.t("ui.DecoratorModal.lyshePotochnyiVyhliad")}
                  </TextBtn>
                </ModeBlock>
              </ContentHead>

              {locked && (
                <LockNote role="status">
                  <FiLock aria-hidden="true" /> <span>{lockedText(skin)}</span>
                  <GhostBtn type="button" onClick={() => (skin ? handleEditSkin(skin) : handlePreset(activePreset))} data-decorator-ignore="true">
                    {skin
                      ? <><FiEdit2 aria-hidden="true" /> {i18n.t("skins.edit")}</>
                      : presetMeta[activePreset]?.name || i18n.t(`modals.UserSettingsModal.dekoratyvnyiShablon${activePreset + 1}`)}
                  </GhostBtn>
                </LockNote>
              )}
              {currentGroup.fixedState && (
                <StateNote>
                  {themes.length > 1 ? <FiSun /> : activeTheme === "dark" ? <FiMoon /> : <FiSun />} {i18n.t("ui.DecoratorModal.diieDlia")}{" "}
                  {themes.length > 1 ? i18n.t("ui.DecoratorModal.obokhTem") : i18n.t("ui.DecoratorModal.temy", { v0: activeTheme === "dark" ? "Темна" : "Денна" })} {i18n.t("ui.DecoratorModal.vObokhStanakhI")}
                </StateNote>
              )}

              <CardsGrid inert={locked}>
                {currentGroup.id === "custom"
                  ? renderCustomCss()
                  : currentGroup.props.map((key) =>
                      renderPropCard(EDITABLE_PROPS_CONFIG[key], groupMode(currentGroup)),
                    )}
              </CardsGrid>
            </Content>
            {(panels.live || panels.tree) && (
              <Panels style={{ flexBasis: `${panels.width}%` }}>
                <PanelResizer
                  width={panels.width}
                  onChange={(width) => changePanels({ ...panels, width })}
                  onCollapse={toggleRight}
                />
                {panels.live && (
                  <Panel>
                    <PanelHead>
                      <LiveDot /> {i18n.t("ui.DecoratorModal.nazhyvo")}
                      <PanelTools>
                        {panels.closeUp &&
                          [
                            [-1, i18n.t("climateMap.styxia.zoomOut"), FiMinus],
                            [1, i18n.t("climateMap.styxia.zoomIn"), FiPlus],
                          ].map(([step, text, ZoomIcon]) => (
                            <PanelBtn
                              key={step}
                              type="button"
                              onClick={() => zoomBy(step)}
                              aria-label={text}
                              title={text}
                              data-decorator-ignore="true"
                            >
                              <ZoomIcon />
                            </PanelBtn>
                          ))}
                        <PanelBtn
                          type="button"
                          $active={panels.closeUp}
                          aria-pressed={panels.closeUp}
                          onClick={() => changePanels({ ...panels, closeUp: !panels.closeUp })}
                          aria-label={i18n.t("ui.DecoratorModal.elementZblyzka")}
                          title={i18n.t("ui.DecoratorModal.elementZblyzka")}
                          data-decorator-ignore="true"
                        >
                          <FiCrosshair />
                        </PanelBtn>
                        <PanelBtn
                          type="button"
                          onClick={() => setRefreshes((n) => n + 1)}
                          aria-label={i18n.t("ui.DecoratorModal.onovyty")}
                          title={i18n.t("ui.DecoratorModal.onovyty")}
                          data-decorator-ignore="true"
                        >
                          <FiRefreshCw />
                        </PanelBtn>
                      </PanelTools>
                    </PanelHead>
                    <DecoratorLive
                      target={targetElement}
                      hovered={hovered}
                      css={previewCss}
                      text={showOriginal ? "" : editedStyles[`${siteTheme}_default`]?.["--dec-text"] || ""}
                      relative={preview3d}
                      version={liveVersion}
                      closeUp={panels.closeUp}
                      zoom={zoomSteps}
                      onSelect={handleSelect}
                      onHover={setHovered}
                    />
                  </Panel>
                )}
                {panels.tree && (
                  <Panel>
                    <PanelHead>{i18n.t("ui.DecoratorModal.skelet")}</PanelHead>
                    <DecoratorTree target={targetElement} onSelect={handleSelect} onHover={setHovered} />
                  </Panel>
                )}
              </Panels>
            )}
          </Work>
        </Main>

        <Footer>{actions}</Footer>
      </Modal>
    </Overlay>
  );
};

export default DecoratorModal;
