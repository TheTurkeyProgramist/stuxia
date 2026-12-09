import React, { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { BiCheck, BiChevronDown, BiCopy } from "react-icons/bi";
import i18n from "../../i18n/i18n.js";
import { useCardPick, setCardPick, applyPickToAll, legacyLocal } from "../../utils/cardPicks.js";

/*
  Режим «Рядки» (як на метеосайтах): стовпці — години або дні, рядки — параметри.
  • Шапка (час/дата + іконка) липка зверху при вертикальній прокрутці.
  • Назва кожного рядка липка зліва при горизонтальній прокрутці.
  • Вітер, пориви, УФ, опади — кольорові клітинки залежно від значення.
  Кольори тексту задаються ЯВНО для кожної клітинки (світла й темна тема) —
  жодного успадкованого білого тексту на світлому фоні.
*/

const COL_MIN = 62; // px — мінімальна ширина стовпця
const COL_MIN_PHONE = 50; // px — на телефоні

const Scroller = styled.div`
  width: 100%;
  overflow: auto;
  border-radius: 12px;
  box-sizing: border-box;
  background: ${(p) => (p.$dark ? "rgba(20, 20, 30, 0.94)" : "rgba(255, 255, 255, 0.97)")};
  color: ${(p) => (p.$dark ? "#ffffff" : "#1a1a1a")};
  border: 1px solid ${(p) => (p.$dark ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.1)")};
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.18);
  scrollbar-color: ${(p) => (p.$dark ? "rgba(255,255,255,0.5) transparent" : "rgba(0,0,0,0.35) transparent")};
`;

const Inner = styled.div`
  width: max-content;
  min-width: 100%;
  padding-bottom: 6px;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(${(p) => p.$cols}, minmax(${COL_MIN}px, 1fr));

  /* Телефон: вужчі стовпці — у ширину влазить більше годин */
  @media (max-width: 480px) {
    grid-template-columns: repeat(${(p) => p.$cols}, minmax(${COL_MIN_PHONE}px, 1fr));
  }
`;

/* Липка шапка: суцільний фон, щоб рядки під нею не просвічували */
const Header = styled(Grid)`
  position: sticky;
  top: 0;
  z-index: 3;
  background: ${(p) => (p.$dark ? "#181826" : "#ffffff")};
  border-bottom: 1px solid ${(p) => (p.$dark ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.1)")};
`;

const HeadCell = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  padding: 6px 2px 4px;
  text-align: center;
  line-height: 1.15;
  opacity: ${(p) => (p.$past ? 0.5 : 1)};
  filter: ${(p) => (p.$past ? "grayscale(1)" : "none")};
  border-radius: 8px;
  /* Поточна година — підсвічена */
  background: ${(p) => (p.$current ? (p.$dark ? "rgba(138, 43, 226, 0.35)" : "rgba(138, 43, 226, 0.14)") : "transparent")};
  .top {
    font-size: 13px;
    font-weight: 800;
    color: ${(p) => p.$accent || (p.$dark ? "#ffffff" : "#1a1a1a")};
  }
  .sub {
    font-size: 10px;
    font-weight: 600;
    color: ${(p) => p.$accent || (p.$dark ? "#c9c9d6" : "#555555")};
  }
  .icon {
    font-size: 24px;
    line-height: 1;
    margin-top: 2px;
  }

  @media (max-width: 480px) {
    padding: 5px 1px 3px;
    border-radius: 6px;
    .top {
      font-size: 12px;
    }
    .icon {
      font-size: 22px;
    }
    /* Години (без підпису дня): іконка поруч із часом — шапка вдвічі нижча */
    ${(p) =>
      p.$inline &&
      `
      flex-direction: row;
      justify-content: center;
      gap: 2px;
      padding: 4px 1px;
      .icon {
        font-size: 18px;
        margin-top: 0;
      }
    `}
  }
`;

/* Один параметр (назва + значення): розділювач зверху й «зебра», щоб рядки не зливались */
const Block = styled.div`
  padding-bottom: 4px;
  border-top: ${(p) => (p.$first ? "none" : `1px solid ${p.$dark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.07)"}`)};
  background: ${(p) => (p.$odd ? (p.$dark ? "rgba(255, 255, 255, 0.03)" : "rgba(0, 0, 0, 0.025)") : "transparent")};
`;

const RowTitle = styled.div`
  padding: 8px 0 3px;
  > span {
    position: sticky;
    left: 10px;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 0 10px;
    font-size: 12px;
    font-weight: 600;
    color: ${(p) => (p.$dark ? "#d6d6e0" : "#333333")};
    white-space: nowrap;
  }
  /* Іконка параметра зліва від назви рядка */
  svg {
    font-size: 15px;
    flex-shrink: 0;
  }
  small {
    font-weight: 500;
    opacity: 0.8;
  }

  @media (max-width: 480px) {
    padding: 5px 0 1px;
    > span {
      left: 6px;
      padding: 0 6px;
      font-size: 11px;
      color: ${(p) => (p.$dark ? "#b9b9c8" : "#555555")};
    }
    svg {
      font-size: 13px;
    }
  }
`;

const Cell = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 30px;
  padding: 0 1px;
  font-size: 14px;
  font-weight: 700;
  text-align: center;
  opacity: ${(p) => (p.$past ? 0.55 : 1)};
  /* Стовпець поточної години — легкий відтінок донизу, у тон підсвітки шапки */
  background: ${(p) => (p.$current ? (p.$dark ? "rgba(138, 43, 226, 0.12)" : "rgba(138, 43, 226, 0.06)") : "transparent")};

  .dir {
    font-size: 11px;
    font-weight: 600;
  }

  @media (max-width: 480px) {
    min-height: 24px;
    font-size: 13px;
    svg {
      width: 17px;
      height: 17px;
    }
    .dir {
      font-size: 10px;
    }
  }
`;

/* Скошена кольорова плашка (вітер, пориви, УФ, опади) */
const Skew = styled.div`
  width: calc(100% - 2px);
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-style: italic;
  font-weight: 700;
  clip-path: polygon(10% 0, 100% 0, 90% 100%, 0 100%);

  @media (max-width: 480px) {
    width: calc(100% - 4px);
    height: 24px;
    font-size: 13px;
  }
`;


/* ---------- Вибір показників (телефон): над таблицею, завжди на виду ---------- */

const Wrap = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
`;

/* Плавне розгортання: 0fr → 1fr за висотою вмісту */
const Collapse = styled.div`
  display: grid;
  grid-template-rows: ${(p) => (p.$open ? "1fr" : "0fr")};
  opacity: ${(p) => (p.$open ? 1 : 0)};
  transition: grid-template-rows 0.28s ease, opacity 0.22s ease;
  flex-shrink: 0;
  > div {
    min-height: 0;
    overflow: hidden;
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/* Вибір показників: заголовок з лічильником + рівна сітка у 2 колонки */
const Chips = styled.div`
  padding: 6px;
  /* Впритул до панелі кнопок і списку — без заокруглень */
  border-radius: 0;
  background: ${(p) => (p.$dark ? "rgba(20, 20, 30, 0.94)" : "rgba(255, 255, 255, 0.97)")};
  border: 1px solid ${(p) => (p.$dark ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.1)")};
  border-bottom: none;
  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding: 0 2px 5px;
    font-size: 11px;
    font-weight: 700;
    color: ${(p) => (p.$dark ? "#d6d6e0" : "#333333")};
  }
  .count {
    font-weight: 600;
    color: ${(p) => (p.$dark ? "#b9b9c8" : "#555555")};
  }
  .right {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  /* «Авто»: увімкнено — фіолетова заливка */
  .auto {
    height: 22px;
    padding: 0 8px;
    border: 1px solid #8a2be2;
    border-radius: 0;
    font: inherit;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    background: transparent;
    color: ${(p) => (p.$dark ? "#d6c2ff" : "#5b1fa8")};
    &[aria-pressed="true"] {
      background: #8a2be2;
      color: #ffffff;
    }
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 4px;
    /* Непарна остання кнопка — на всю ширину, без порожньої клітинки */
    > :last-child:nth-child(odd) {
      grid-column: 1 / -1;
    }
    /* Планшет/ПК: місця більше — стільки колонок, скільки влазить (а не 2) */
    @media (min-width: 768px) {
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      > :last-child:nth-child(odd) {
        grid-column: auto;
      }
    }
  }
`;

const Chip = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
  height: 30px;
  padding: 0 6px 0 8px;
  box-sizing: border-box;
  border-radius: 8px;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
  border: 1px solid ${(p) => (p.$on ? "#8a2be2" : p.$dark ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.14)")};
  background: ${(p) => (p.$on ? (p.$dark ? "rgba(138, 43, 226, 0.32)" : "rgba(138, 43, 226, 0.1)") : "transparent")};
  color: ${(p) => (p.$dark ? (p.$on ? "#ffffff" : "#9a9aac") : p.$on ? "#1a1a1a" : "#777777")};
  transition: background 0.15s ease, border-color 0.15s ease;
  /* Кольорова іконка показника — завжди; невибраний — приглушений */
  > svg:first-child {
    font-size: 15px;
    flex-shrink: 0;
    opacity: ${(p) => (p.$on ? 1 : 0.55)};
  }
  .name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* Позначка вибору праворуч: кружечок із галочкою */
  .mark {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    box-sizing: border-box;
    border: 1.5px solid ${(p) => (p.$on ? "#8a2be2" : p.$dark ? "rgba(255, 255, 255, 0.3)" : "rgba(0, 0, 0, 0.25)")};
    background: ${(p) => (p.$on ? "#8a2be2" : "transparent")};
    color: #ffffff;
    font-size: 13px;
  }
`;

/* ---------- Телефон: вертикальний список (рядок = година/день, тап — усі показники) ---------- */

// Скільки показників влазить у рядок на вузькому екрані; решта — у розгорнутому рядку
// Час | іконка | показники | шеврон
const TIME_COL = 44;
const ICON_COL = 28;
const CHEV_COL = 18;
const ROW_PAD_X = 8; // поля рядка зліва + справа
const lineCols = (n) => `${TIME_COL}px ${ICON_COL}px repeat(${n}, minmax(0, 1fr)) ${CHEV_COL}px`;

/* Скільки показників влазить у рядок — рахуємо від реальної ширини списку і від найширшого
   значення (inHg «29.92» ширше за гПа «1039», милі/год — за м/с). Колонки рівні (1fr),
   тож влазить k показників, якщо k × (найширший із них) ≤ вільна ширина */
const CHAR_PX = 7; // приблизна ширина цифри 13px жирним
const needPx = (row) => {
  if (row.variant === "arrow") return 26;
  const longest = Math.max(1, ...row.cells.map((c) => String(c?.text ?? "").length));
  return Math.max(22, Math.ceil(longest * CHAR_PX + (row.variant === "skew" ? 6 : 2)));
};
/* Назва колонки в шапці з одиницею в одному рядку, скорочена під ширину:
   «Температура, °C» → «Температура» не влазить → «Темпер., °C»; скорочення — після приголосної */
const VOWELS = /[аеєиіїоуюяыэёaeiouy]$/i;
const shortTitle = (title, unit, maxChars) => {
  const suffix = unit ? `, ${unit}` : "";
  const full = `${title}${suffix}`;
  if (full.length <= maxChars) return full;
  const word = String(title).split(/\s+/)[0];
  if (word.length + suffix.length <= maxChars) return `${word}${suffix}`;
  let cut = word.slice(0, Math.max(2, maxChars - suffix.length - 1));
  // Обрізаємо до приголосної; дефіс у кінці теж прибираємо («УФ-і» → «УФ»)
  while (cut.length > 2 && (VOWELS.test(cut) || cut.endsWith("-"))) cut = cut.slice(0, -1);
  cut = cut.replace(/-$/, "");
  return `${cut}.${suffix}`;
};

// Менше двох показників у рядку не буває (останні два не вимикаються)
const MIN_SHOWN = 2;
// Ширина колонки, з якої в шапці під іконкою пишеться ще й назва показника
const TITLE_MIN_COL = 64;
const fitsLine = (list, avail) => list.length === 0 || list.length * Math.max(...list.map(needPx)) <= avail;

const VHead = styled.div`
  position: sticky;
  top: 0;
  z-index: 3;
  display: grid;
  grid-template-columns: ${(p) => lineCols(p.$n)};
  align-items: end;
  /* Щільно: без нижнього поля й без проміжку між іконкою та одиницею */
  padding: 3px 4px 1px;
  background: ${(p) => (p.$dark ? "#181826" : "#ffffff")};
  border-bottom: 1px solid ${(p) => (p.$dark ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.1)")};
  > span {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0;
    min-width: 0;
    line-height: 1;
  }
  svg {
    font-size: 15px;
    display: block;
  }
  /* Назва з одиницею в одному рядку («Темп., °C»); довгу скорочує shortTitle, а не трикрапка.
     Поля з боків — щоб назви сусідніх колонок не злипались */
  small.title {
    padding: 0 3px;
    box-sizing: border-box;
    text-overflow: clip;
    font-size: 10px;
    font-weight: 700;
    color: ${(p) => (p.$dark ? "#e6e6f0" : "#333333")};
  }
  small {
    line-height: 1.1;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 9px;
    font-weight: 600;
    color: ${(p) => (p.$dark ? "#b9b9c8" : "#555555")};
  }
`;

const VRow = styled.button`
  display: grid;
  grid-template-columns: ${(p) => lineCols(p.$n)};
  align-items: center;
  width: 100%;
  min-height: 40px;
  margin: 0;
  padding: 3px 4px;
  box-sizing: border-box;
  border: none;
  border-top: ${(p) => (p.$first ? "none" : `1px solid ${p.$dark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.07)"}`)};
  background: ${(p) =>
    p.$current
      ? p.$dark
        ? "rgba(138, 43, 226, 0.3)"
        : "rgba(138, 43, 226, 0.12)"
      : p.$odd
        ? p.$dark
          ? "rgba(255, 255, 255, 0.03)"
          : "rgba(0, 0, 0, 0.025)"
        : "transparent"};
  color: ${(p) => (p.$dark ? "#ffffff" : "#1a1a1a")};
  font: inherit;
  text-align: center;
  cursor: pointer;
  opacity: ${(p) => (p.$past ? 0.55 : 1)};
  -webkit-tap-highlight-color: transparent;

  &:focus-visible {
    outline: 2px solid #8a2be2;
    outline-offset: -2px;
  }
  .when {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    line-height: 1.1;
    text-align: left;
    min-width: 0;
  }
  .when .top {
    font-size: 13px;
    font-weight: 800;
  }
  .when .sub {
    font-size: 10px;
    font-weight: 600;
    opacity: 0.85;
  }
  .icon {
    font-size: 22px;
    line-height: 1;
    display: flex;
    justify-content: center;
    filter: ${(p) => (p.$past ? "grayscale(1)" : "none")};
  }
  .chev {
    display: flex;
    justify-content: center;
    font-size: 20px;
    color: ${(p) => (p.$dark ? "#b9b9c8" : "#666666")};
    transform: rotate(${(p) => (p.$open ? "180deg" : "0deg")});
    transition: transform 0.2s ease;
  }
`;

const VCell = styled.span`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 0;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.1;
  .dir {
    font-size: 9px;
    font-weight: 600;
  }
`;

const VSkew = styled(Skew)`
  && {
    width: calc(100% - 4px);
    height: 22px;
    font-size: 12px;
  }
`;

const VDetails = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px 10px;
  padding: 6px 10px 10px;
  background: ${(p) => (p.$dark ? "rgba(138, 43, 226, 0.1)" : "rgba(138, 43, 226, 0.05)")};
  > div {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    min-height: 26px;
  }
  /* Назва не обрізається трикрапкою — довга переноситься на 2-й рядок */
  .name {
    flex: 1;
    min-width: 0;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    font-weight: 600;
    line-height: 1.15;
    color: ${(p) => (p.$dark ? "#c9c9d6" : "#444444")};
    overflow-wrap: break-word;
  }
  .name svg {
    flex-shrink: 0;
    font-size: 13px;
  }
  /* Стан погоди: іконка й опис; непарний — на всю ширину, без порожньої клітинки */
  .state .ico {
    flex-shrink: 0;
    display: inline-flex;
    font-size: 18px;
    line-height: 1;
  }
  > :last-child:nth-child(odd) {
    grid-column: 1 / -1;
  }
  .val {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    gap: 2px;
    font-size: 13px;
    font-weight: 700;
  }
  .val .pill {
    min-width: 0;
    padding: 2px 4px;
    border-radius: 6px;
    font-style: italic;
    text-align: center;
  }
  .val .dir {
    font-size: 10px;
    font-weight: 600;
  }
`;

// v2: старий ручний вибір (до автопідбору за шириною) не підхоплюємо — усі стартують з «Авто»
const PICKER_STORAGE = "weatherRows.v2.hidden.";

// null — «Авто» (стільки показників, скільки влазить); масив — ручний вибір (що сховано).
// У сховищі: "auto" або JSON-масив
const parseHidden = (raw) => {
  if (!raw || raw === "auto") return null;
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
};

const Arrow = ({ deg, color, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ transform: `rotate(${deg}deg)`, transition: "transform 0.2s" }}>
    <path d="M12 3 L12 21 M12 3 L6 9 M12 3 L18 9" stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * columns: [{ key, top, sub, icon, accent?, past?, current? }]
 * rows: [{ key, title, unit?, icon?, variant: "plain"|"skew"|"arrow", cells: [{ text, bg?, fg?, deg?, label? }] }]
 * fit — розтягнутися на решту висоти вкладки (планшет/ПК); інакше maxHeight
 * pickerKey — на телефоні (compact) показати вибір показників; вибір пам'ятається окремо для кожного ключа.
 *   Доки людина не вибрала сама — «Авто»: у рядку стільки показників (по порядку), скільки влазить у ширину
 */
const WeatherRows = ({ columns, rows: allRows, isDarkMode, fit = false, maxHeight, ariaLabel, compact = false, withPicker = compact, pickerOpen = false, pickerKey, cardId }) => {
  const dark = !!isDarkMode;
  const cols = columns.length;
  const baseFg = dark ? "#ffffff" : "#1a1a1a";
  // Вибір показників: на телефоні (compact) і, з withPicker, на планшеті/ПК
  const picker = withPicker && !!pickerKey;
  // Свій вибір у кожної картки; «Застосувати до всіх карток» робить його загальним
  const pickBase = PICKER_STORAGE + (pickerKey || "none");
  const hidden = parseHidden(useCardPick(pickBase, cardId, legacyLocal(pickBase)));
  const auto = hidden === null;
  const writeHidden = (next) => setCardPick(pickBase, cardId, next === null ? "auto" : JSON.stringify(next));
  const setHidden = (update) => writeHidden(typeof update === "function" ? update(hidden) : update);

  // Телефон — вертикальний список: у рядку стільки показників, скільки влазить у ширину
  const vertical = compact;
  const listRef = useRef(null);
  const [listWidth, setListWidth] = useState(() => (typeof window !== "undefined" ? window.innerWidth - 16 : 360));
  useEffect(() => {
    const el = listRef.current;
    if (!vertical || !el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(([entry]) => setListWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [vertical]);
  const avail = listWidth - TIME_COL - ICON_COL - CHEV_COL - ROW_PAD_X;

  // «Авто» — кандидати всі показники; ручний вибір — лише вибрані
  const shownRows = picker && !auto ? allRows.filter((r) => !hidden.includes(r.key)) : allRows;
  // Скільки з них реально влазить (по порядку); хоча б один
  let lineCount = shownRows.length;
  if (vertical) while (lineCount > MIN_SHOWN && !fitsLine(shownRows.slice(0, lineCount), avail)) lineCount -= 1;
  const rows = vertical ? shownRows.slice(0, lineCount) : shownRows;
  // Підказка «N з макс.»: скільки колонок такої ширини, як найширший показаний, влазить
  const lineCap = rows.length ? Math.max(rows.length, Math.floor(avail / Math.max(...rows.map(needPx)))) : 1;
  // Мало показників — колонки широкі, є місце для назв у шапці
  const showTitles = rows.length > 0 && avail / rows.length >= TITLE_MIN_COL;
  // Скільки символів назви влазить у колонку (10px жирним ≈ 6.2px на символ, мінус поля)
  const titleChars = rows.length ? Math.floor((avail / rows.length - 6) / 6.2) : 0;
  // Сховані зараз: в «Авто» — ті, що не влізли
  const effHidden = auto ? allRows.filter((r) => !rows.includes(r)).map((r) => r.key) : hidden;
  // Чи влізе показник, якщо його додати (порядок — як у списку показників)
  const canAdd = (h, key) => fitsLine(allRows.filter((r) => !h.includes(r.key) || r.key === key), avail);
  // Перше натискання в «Авто» переводить у ручний вибір, починаючи з того, що видно зараз
  const toggle = (key) =>
    setHidden((prev) => {
      const h = prev ?? effHidden;
      const visible = allRows.filter((r) => !h.includes(r.key)).length;
      if (h.includes(key)) {
        // У рядок на телефоні більше не влазить
        if (vertical && !canAdd(h, key)) return prev;
        return h.filter((k) => k !== key);
      }
      // Щонайменше MIN_SHOWN показників лишається
      if (visible <= MIN_SHOWN) return prev;
      return [...h, key];
    });

  // Розгорнутий рядок (акордеон: відкритий лише один)
  const [openKey, setOpenKey] = useState(null);

  const lineValue = (row, cell) => {
    if (row.variant === "arrow") {
      const fg = dark ? "#e6e6f0" : "#5a5a66";
      return (
        <VCell key={row.key} title={cell.title}>
          {cell.deg == null ? "—" : <Arrow deg={cell.deg} color={fg} size={16} />}
          <span className="dir" style={{ color: fg }}>{cell.label}</span>
        </VCell>
      );
    }
    if (row.variant === "skew") {
      return (
        <VCell key={row.key}>
          <VSkew style={{ background: cell.bg, color: cell.fg || baseFg }}>{cell.text}</VSkew>
        </VCell>
      );
    }
    return (
      <VCell key={row.key} style={{ color: cell.fg || baseFg }}>
        {cell.text}
      </VCell>
    );
  };

  const detailValue = (row, cell) => {
    if (row.variant === "arrow") {
      const fg = dark ? "#e6e6f0" : "#5a5a66";
      return cell.deg == null ? (
        "—"
      ) : (
        <>
          <Arrow deg={cell.deg} color={fg} size={16} />
          <span className="dir" style={{ color: fg }}>{cell.label}</span>
        </>
      );
    }
    const unit = row.unit && row.unit !== "%" && !/°/.test(cell.text) ? ` ${row.unit}` : row.unit === "%" ? "%" : "";
    const text = cell.text === "—" ? "—" : `${cell.text}${unit}`;
    if (row.variant === "skew") {
      return (
        <span className="pill" style={{ background: cell.bg, color: cell.fg || baseFg }}>
          {text}
        </span>
      );
    }
    return <span style={{ color: cell.fg || baseFg }}>{text}</span>;
  };

  const list = vertical && (
    <Scroller
      ref={listRef}
      $dark={dark}
      role="region"
      aria-label={ariaLabel}
      // Телефон: впритул до панелі кнопок — без заокруглень
      style={{ borderRadius: 0, ...(fit ? { flex: "1 1 auto", minHeight: 0 } : maxHeight ? { maxHeight } : null) }}
    >
      <VHead $n={rows.length} $dark={dark} aria-hidden="true">
        <span />
        <span />
        {rows.map((r) => (
          <span key={r.key} title={r.title}>
            {r.icon}
            {/* Колонки широкі (показників мало) — під іконкою назва й одиниця в одному рядку */}
            {showTitles && <small className="title">{shortTitle(r.title, r.unit, titleChars)}</small>}
            {/* Без одиниці (напрямок вітру, УФ) — коротка назва, щоб іконка не висіла без підпису */}
            {!showTitles && <small>{r.unit || shortTitle(r.title, "", Math.max(5, titleChars))}</small>}
          </span>
        ))}
        <span />
      </VHead>
      {columns.map((c, i) => {
        const open = openKey === c.key;
        const detailsId = `wr-${pickerKey || "rows"}-${i}`;
        return (
          <div key={c.key}>
            <VRow
              type="button"
              $n={rows.length}
              $dark={dark}
              $odd={i % 2 === 1}
              $first={i === 0}
              $past={c.past}
              $current={c.current}
              $open={open}
              aria-expanded={open}
              aria-controls={detailsId}
              onClick={() => setOpenKey(open ? null : c.key)}
            >
              <span className="when" style={c.accent ? { color: c.accent } : undefined}>
                <span className="top">{c.top}</span>
                {c.sub && <span className="sub">{c.sub}</span>}
              </span>
              <span className="icon">{c.icon}</span>
              {rows.map((r) => lineValue(r, r.cells[i] || {}))}
              <span className="chev"><BiChevronDown /></span>
            </VRow>
            <Collapse $open={open} id={detailsId} aria-hidden={!open}>
              <div>
                {open && (
                  <VDetails $dark={dark}>
                    {allRows.map((r) => (
                      <div key={r.key}>
                        <span className="name">
                          {r.icon}
                          <span>{r.title}</span>
                        </span>
                        <span className="val">{detailValue(r, r.cells[i] || {})}</span>
                      </div>
                    ))}
                    {c.desc && (
                      <div className="state">
                        <span className="name">
                          <span className="ico" aria-hidden="true">{c.icon}</span>
                          <span>{c.desc}</span>
                        </span>
                      </div>
                    )}
                  </VDetails>
                )}
              </div>
            </Collapse>
          </div>
        );
      })}
    </Scroller>
  );

  const table = vertical ? list : (
    <Scroller
      $dark={dark}
      role="region"
      aria-label={ariaLabel}
      tabIndex={0}
      style={fit ? { flex: "1 1 auto", minHeight: 0 } : maxHeight ? { maxHeight } : undefined}
    >
      <Inner>
        <Header $cols={cols} $dark={dark}>
          {columns.map((c) => (
            <HeadCell key={c.key} $inline={!c.sub} $dark={dark} $past={c.past} $current={c.current} $accent={c.accent}>
              <span className="top">{c.top}</span>
              {c.sub && <span className="sub">{c.sub}</span>}
              {c.icon && <span className="icon">{c.icon}</span>}
            </HeadCell>
          ))}
        </Header>

        {rows.map((row, ri) => (
          <Block key={row.key} $dark={dark} $odd={ri % 2 === 1} $first={ri === 0}>
            <RowTitle $dark={dark}>
              <span>
                {row.icon}
                {/* Назва й одиниця — один вузол, щоб gap не ставив пробіл перед комою */}
                <span>
                  {row.title}
                  {row.unit && <small>, {row.unit}</small>}
                </span>
              </span>
            </RowTitle>
            <Grid $cols={cols}>
              {row.cells.map((cell, i) => {
                const past = columns[i]?.past;
                const current = columns[i]?.current;
                if (row.variant === "arrow") {
                  const fg = dark ? "#e6e6f0" : "#5a5a66";
                  return (
                    <Cell key={i} $past={past} $current={current} title={cell.title}>
                      {cell.deg == null ? "—" : <Arrow deg={cell.deg} color={fg} />}
                      <span className="dir" style={{ color: fg }}>{cell.label}</span>
                    </Cell>
                  );
                }
                if (row.variant === "skew") {
                  return (
                    <Cell key={i} $past={past} $current={current}>
                      <Skew style={{ background: cell.bg, color: cell.fg || baseFg }}>{cell.text}</Skew>
                    </Cell>
                  );
                }
                return (
                  <Cell key={i} $past={past} $current={current} style={{ color: cell.fg || baseFg }}>
                    {cell.text}
                  </Cell>
                );
              })}
            </Grid>
          </Block>
        ))}
      </Inner>
    </Scroller>
  );

  if (!picker) return table;
  // Порядок кнопок вибору: «Напрямок вітру» міняється місцями з «Тиском» (а без тиску — в кінець),
  // щоб найдовша назва стала останньою й розтягнулась на всю ширину
  const pickerOrder = (() => {
    const list = [...allRows];
    const d = list.findIndex((r) => r.key === "dir");
    if (d < 0) return list;
    const p = list.findIndex((r) => r.key === "pressure");
    if (p >= 0) [list[d], list[p]] = [list[p], list[d]];
    else list.push(...list.splice(d, 1));
    return list;
  })();
  return (
    <Wrap style={fit ? { flex: "1 1 auto", minHeight: 0 } : undefined}>
      <MetricPicker
        open={pickerOpen}
        dark={dark}
        count={i18n.t("newsWeather.Weather.pokaznykyZ", { shown: rows.length, total: vertical ? Math.min(lineCap, allRows.length) : allRows.length })}
        items={pickerOrder}
        isOn={(key) => !effHidden.includes(key)}
        isBlocked={(key) => vertical && !canAdd(effHidden, key)}
        onToggle={toggle}
        auto={auto}
        onAuto={() => setHidden(null)}
        onApplyAll={cardId != null ? () => applyPickToAll(pickBase, auto ? "auto" : JSON.stringify(hidden)) : undefined}
      />
      {table}
    </Wrap>
  );
};

export default WeatherRows;

/**
 * Вибір показників (телефон): заголовок «Показники · N з M [Авто]» + рівна сітка у 2 колонки.
 * Спільний для «Рядків» і «Блоків». items: [{ key, title, icon }]
 * auto/onAuto — необов'язкова кнопка «Авто» (лише там, де є автопідбір)
 * title — свій заголовок замість «Показники» (напр. плитки «Зараз» у меню ⚙)
 * onApplyAll — кнопка «Застосувати до всіх карток» (вибір у кожної картки свій)
 */
/* «Застосувати до всіх карток»: після натискання ~2 с показує «Застосовано» */
const ApplyAllButton = ({ open, dark, onApplyAll }) => {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return undefined;
    const t = setTimeout(() => setDone(false), 2000);
    return () => clearTimeout(t);
  }, [done]);
  return (
    <button
      type="button"
      tabIndex={open ? 0 : -1}
      onClick={() => {
        onApplyAll();
        setDone(true);
      }}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "6px",
        width: "100%",
        height: "28px",
        marginTop: "6px",
        border: `1px solid ${done ? "#3ddc84" : "#8a2be2"}`,
        borderRadius: "8px",
        background: done ? "rgba(61, 220, 132, 0.18)" : "transparent",
        color: done ? "#3ddc84" : dark ? "#d6c2ff" : "#5b1fa8",
        font: "inherit",
        fontSize: "12px",
        fontWeight: 700,
        cursor: "pointer",
        transition: "background 0.15s ease, border-color 0.15s ease",
      }}
    >
      {done ? <BiCheck aria-hidden="true" /> : <BiCopy aria-hidden="true" />}
      {done ? i18n.t("newsWeather.Weather.zastosovanoDoVsikh") : i18n.t("newsWeather.Weather.zastosuvatyDoVsikhKartok")}
    </button>
  );
};

export const MetricPicker = ({ open, dark, count, items, isOn, isBlocked = () => false, onToggle, auto, onAuto, title, onApplyAll }) => (
  <Collapse $open={open} aria-hidden={!open}>
    <div>
      <Chips $dark={dark}>
        <div className="head">
          <span>{title ?? i18n.t("newsWeather.Weather.pokaznyky")}</span>
          <span className="right">
            {/* «6 з 7»: показано / скільки максимум */}
            <span className="count">{count}</span>
            {onAuto && (
              <button type="button" className="auto" tabIndex={open ? 0 : -1} aria-pressed={!!auto} onClick={onAuto}>
                {i18n.t("climateMap.styxia.auto")}
              </button>
            )}
          </span>
        </div>
        <div className="grid">
          {items.map((r) => {
            const on = isOn(r.key);
            const blocked = !on && isBlocked(r.key);
            return (
              <Chip
                key={r.key}
                type="button"
                tabIndex={open ? 0 : -1}
                $dark={dark}
                $on={on}
                aria-pressed={on}
                aria-disabled={blocked || undefined}
                style={blocked ? { opacity: 0.45, cursor: "not-allowed" } : undefined}
                onClick={() => onToggle(r.key)}
              >
                {r.icon}
                <span className="name">{r.title}</span>
                <span className="mark" aria-hidden="true">{on && <BiCheck />}</span>
              </Chip>
            );
          })}
        </div>
        {onApplyAll && <ApplyAllButton open={open} dark={dark} onApplyAll={onApplyAll} />}
      </Chips>
    </div>
  </Collapse>
);

/* ---------- Кольорові шкали (вхід — базові одиниці: м/с, мм, °C) ---------- */

const DARK_TEXT = "#1a1a1a";
const LIGHT_TEXT = "#ffffff";

// Нейтральна плашка (слабкий вітер тощо)
const neutral = (dark) => ({
  bg: dark ? "linear-gradient(90deg, rgba(255,255,255,0.05), rgba(255,255,255,0.12))" : "linear-gradient(90deg, #fafafa, #ececec)",
  fg: dark ? LIGHT_TEXT : DARK_TEXT,
});

const grad = (hex) => `linear-gradient(90deg, ${hex}b3, ${hex})`;

// Вітер / пориви, м/с: штиль → сірий, далі жовтий → помаранчевий → червоний
const WIND_STEPS = [
  [5, null],
  [8, "#fff1a8"],
  [11, "#ffe066"],
  [14, "#ffc947"],
  [17, "#ffa04d"],
  [21, "#ff7a59"],
  [Infinity, "#ff4d6d"],
];
export const windCellStyle = (ms, dark) => {
  const v = Number(ms);
  if (!Number.isFinite(v)) return neutral(dark);
  const hex = WIND_STEPS.find(([max]) => v < max)[1];
  return hex ? { bg: grad(hex), fg: DARK_TEXT } : neutral(dark);
};

// УФ-індекс: зелений → жовтий → помаранчевий → червоний → фіолетовий
export const uvCellStyle = (uv, dark) => {
  const v = Number(uv);
  if (!Number.isFinite(v) || v < 1) return neutral(dark);
  if (v < 3) return { bg: grad("#7bd389"), fg: DARK_TEXT };
  if (v < 6) return { bg: grad("#ffd23f"), fg: DARK_TEXT };
  if (v < 8) return { bg: grad("#ff9f40"), fg: DARK_TEXT };
  if (v < 11) return { bg: grad("#f44336"), fg: LIGHT_TEXT };
  return { bg: grad("#9c27b0"), fg: LIGHT_TEXT };
};

// Опади, мм: що більше — то насиченіший синій
export const precipCellStyle = (mm, dark) => {
  const v = Number(mm);
  if (!Number.isFinite(v) || v <= 0) return neutral(dark);
  if (v < 1) return { bg: grad("#cfe8ff"), fg: DARK_TEXT };
  if (v < 3) return { bg: grad("#8cc8ff"), fg: DARK_TEXT };
  if (v < 8) return { bg: grad("#3d9bff"), fg: LIGHT_TEXT };
  return { bg: grad("#1f5fd6"), fg: LIGHT_TEXT };
};

// Ймовірність опадів, %: колір тексту
export const chanceColor = (p, dark) => {
  const v = Number(p);
  if (!Number.isFinite(v) || v < 20) return dark ? "#9a9aac" : "#8a8a96";
  if (v < 50) return dark ? "#8cc8ff" : "#3d8fe0";
  return dark ? "#4da6ff" : "#1f5fd6";
};

// Температура (°C): колір тексту від холодного до спекотного; окремо під кожну тему
export const tempColor = (c, dark) => {
  const v = Number(c);
  if (!Number.isFinite(v)) return dark ? "#ffffff" : "#1a1a1a";
  if (v <= -10) return dark ? "#9ec5ff" : "#1f5fd6";
  if (v < 0) return dark ? "#6fb6ff" : "#2f80ed";
  if (v < 10) return dark ? "#5fd4d4" : "#13878a";
  if (v < 20) return dark ? "#ffd166" : "#b07800";
  if (v < 30) return dark ? "#ff9d3b" : "#d4620a";
  return dark ? "#ff5c5c" : "#d32f2f";
};
