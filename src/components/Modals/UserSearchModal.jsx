import React, { useState, useEffect, useCallback, useRef } from "react";
import { lockScroll } from "../../utils/scrollLock.js";
import { useSelector } from "react-redux";
import styled, { keyframes, css } from "styled-components";
import rawFaqData from "./faqData.json";
import ContactsSection, { ContactsList } from "./ContactsSection.jsx";
import ThanksSection from "./ThanksSection.jsx";
import PoweredBySection from "./PoweredBySection.jsx";
import HelpBottomNav from "./HelpBottomNav.jsx";
import { DEFAULT_HERO_BG as hills } from "../Hero/defaultBgs";
import texts from "../../media/backgrounds/scenes/egyptian-hieroglyphs.webp";
import {
  FiSearch,
  FiX,
  FiDownload,
  FiArrowUp,
  FiArrowRight,
  FiGrid,
  FiVideo,
  FiMail,
  FiFlag,
  FiBookOpen,
  FiInfo,
  FiFileText,
} from "react-icons/fi";
import { useAccentColor } from "../Header/AccentColorPicker";
// Фони карток — за темою розділу
import launchImage from "../../media/characters/turkeys-team.webp";
import weatherImage from "../../media/backgrounds/scenes/day-night-clock.webp";
import newsImage from "../../media/characters/domino-reading-2.webp";
import climateImage from "../../media/covers/styxia-map.webp";
import aiHelpImage from "../../media/backgrounds/scenes/chess.webp";
import settingsImage from "../../media/backgrounds/scenes/gears.webp";
import registrationImage from "../../media/turkeys/looking-for-a-friend.webp";
import noAdsImage from "../../media/backgrounds/swamp/lake-of-freedom.webp";
import limitsImage from "../../media/backgrounds/scenes/crystal-prison.webp";
import archiveImage from "../../media/backgrounds/scenes/day-night-clock.webp";
import footerImage from "../../media/characters/kate-and-domino-still.webp";
import { Tooltip } from "../Tooltip/Tooltip";
import WhyUsModal from "./WhyUsModal";

import i18n from "../../i18n/i18n.js";

// Дата останньої зміни довідки — та сама, що й «Редакція від…» в Угоді.
// Оновлюйте її разом із faqData.json; формат дати підлаштовується під мову.
const FAQ_LAST_UPDATED = "2026-11-27";

const formatUpdatedDate = () => {
  const date = new Date(`${FAQ_LAST_UPDATED}T12:00:00`);
  try {
    return new Intl.DateTimeFormat(i18n.language || "uk", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return FAQ_LAST_UPDATED;
  }
};

// Категорії карток (поле category у faqData.json)
const FAQ_CATEGORIES = [
  { id: "all", key: "katUsi", Icon: FiGrid },
  { id: "start", key: "katPochatok", Icon: FiFlag },
  { id: "guides", key: "katPosibnyky", Icon: FiBookOpen },
  { id: "media", key: "katVideo", Icon: FiVideo },
  { id: "about", key: "katProNas", Icon: FiInfo },
  { id: "legal", key: "katPravove", Icon: FiFileText },
];

// Чорний чи білий текст на кольорі акценту — що читається краще
const luminance = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return 0;
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const readableOn = (hex) => (luminance(hex) > 0.4 ? "#0b1a1d" : "#ffffff");

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const Mark = styled.mark`
  padding: 0 2px;
  border-radius: 3px;
  background: ${({ $accent }) => `${$accent}cc`};
  color: ${({ $accent }) => readableOn($accent)};
`;

// Підсвічує збіги пошукового запиту в тексті
const highlight = (text, query, accent) => {
  if (!query || !text) return text;
  const parts = String(text).split(new RegExp(`(${escapeRegExp(query)})`, "gi"));
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <Mark key={i} $accent={accent}>
        {part}
      </Mark>
    ) : (
      part
    ),
  );
};

const WhyUsLink = styled.button`
  display: inline;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: ${({ $isDarkMode }) => ($isDarkMode ? "#7ff3e6" : "#174348")};
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;

  &:hover {
    text-decoration-thickness: 2px;
  }
  &:focus-visible {
    outline: 2px solid #ffd001;
    outline-offset: 3px;
    border-radius: 4px;
  }
`;

const slideIn = keyframes`
  0% { transform: translateY(100%) scale(0.9); opacity: 0; }
  100% { transform: translateY(0%) scale(1); opacity: 1; }
`;
// content: [
//   { type: "image", src: imageSrc, alt: "..." },
//   { type: "text", value: "Перший текст" },
//   { type: "text", value: "Другий текст" }
// ]
const slideOut = keyframes`
  0% { transform: translateY(0%) scale(1); opacity: 1; }
  100% { transform: translateY(100%) scale(0.9); opacity: 0; }
`;

const fadeIn = keyframes`
   from { opacity: 0; transform: scale(0.8); }
   to { opacity: 1; transform: scale(1); }
 `;
const appearAndShrink = keyframes`
  0% { opacity: 0; transform: scale(1.3); filter: blur(10px); }
  50% { opacity: 0.5; transform: scale(1.1); filter: blur(2px); }
  100% { opacity: 1; transform: scale(1); filter: blur(0); }
`;

const animatedStyle = css`
  opacity: 0;
  transform-origin: left center;
  animation: ${appearAndShrink} 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94)
    forwards;
  ${({ $index }) => css`
    animation-delay: ${0.1 + ($index || 0) * 0.05}s;
  `}
`;

const Overlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 9000;
  transition:
    opacity 0.4s ease,
    pointer-events 0.4s ease;
  opacity: ${(props) => (props.$isClosing ? 0 : 1)};
  pointer-events: ${(props) => (props.$isClosing ? "none" : "auto")};
  backdrop-filter: blur(5px);
`;
const Content = styled.div`
  background: ${(props) => (props.$isDarkMode ? "#174348b1" : "#ffd001")};
  padding: 5px;
  /* на весь екран, без відступів і заокруглень */
  border-radius: 0;
  box-sizing: border-box;
  width: 100%;
  height: 100vh;
  height: 100dvh;
  position: relative;
  font-family:
    "Inter",
    -apple-system,
    sans-serif;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.3);
  animation: ${(props) => (props.$isClosing ? slideOut : slideIn)} 0.4s
    var(--ease-quart) forwards;

  /* телефон: вміст від краю до краю */
  @media (max-width: 768px) {
    padding: 0;
  }
`;

const Conten = styled.div`
  position: relative;
  background: ${(props) => (props.$isDarkMode ? "#174348b1" : "#ffd001")};
  z-index: 10;
  padding: 8px 150px 10px;
  text-align: center;

  /* мобілка: заголовок ліворуч, «Зрозуміло!» праворуч у тому ж рядку */
  @media (max-width: 600px) {
    padding: 12px 12px 10px;
    text-align: left;
  }
`;

// Темніший відтінок акценту для наведення
const darker = (color, amount = 30) => `color-mix(in srgb, ${color}, #000 ${amount}%)`;
// Кнопки й активний чип — на 35% темніші за акцент, при наведенні — на 55%
const BASE_DARK = 35;
const HOVER_DARK = 55;
// Текст на затемненому акценті: білий, крім зовсім світлих кольорів
const onDarkened = (hex) => (luminance(hex) > 0.75 ? "#0b1a1d" : "#ffffff");

const ModalTitle = styled.h1`
  margin: 0;
  font-size: 26px;
  line-height: 1.2;
  color: ${({ $isDarkMode }) => ($isDarkMode ? "#ffffff" : "#010101")};

  @media (max-width: 600px) {
    font-size: 24px;
    /* місце під кнопку «Зрозуміло!» */
    padding-right: 130px;
    min-height: 38px;
    display: flex;
    align-items: center;
  }
`;

// Дата й посилання «Чому треба обрати нас?» — одним рядком
const ContactLink = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: ${({ $isDarkMode }) => ($isDarkMode ? "#7ff3e6" : "#174348")};
  font-size: 14px;
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;

  &:hover {
    text-decoration-thickness: 2px;
  }
`;

const HeaderMeta = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 4px 10px;
  margin-top: 4px;
  font-size: 13px;
  color: ${({ $isDarkMode }) =>
    $isDarkMode ? "rgba(255, 255, 255, 0.78)" : "rgba(0, 0, 0, 0.75)"};

  .dot {
    opacity: 0.5;
  }

  /* мобілка: дата окремим рядком, під нею посилання поруч; прокрутили вниз — усе згортається */
  @media (max-width: 600px) {
    justify-content: flex-start;
    gap: 2px 12px;
    margin-top: 4px;
    max-height: 110px;
    overflow: hidden;
    transition: max-height 0.25s ease, opacity 0.2s ease, margin 0.25s ease, visibility 0.25s;

    & > :first-child {
      flex: 0 0 100%;
    }
    & > a,
    & > button {
      padding: 4px 0;
      font-size: 13px;
    }
    .dot,
    .label {
      display: none;
    }
    [data-compact] > & {
      max-height: 0;
      margin-top: 0;
      opacity: 0;
      visibility: hidden;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

// «Зрозуміло!» — у правому верхньому куті
const PrimaryButton = styled.button`
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 9px 22px;
  border: 0;
  border-radius: 999px;
  background: ${({ $accent }) => darker($accent, BASE_DARK)};
  color: ${({ $accent }) => onDarkened($accent)};
  font: inherit;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25);
  transition: transform 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-1px);
    background: ${({ $accent }) => darker($accent, HOVER_DARK)};
    color: #ffffff;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.3);
  }
  &:focus-visible {
    outline: 2px solid #ffd001;
    outline-offset: 3px;
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
  @media (max-width: 600px) {
    top: 12px;
    right: 12px;
    padding: 8px 18px;
    font-size: 14px;
  }
`;

// Фільтри-чипи за розділами
const ChipsRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;

  /* мобілка: рівна сітка 3×2 на всю ширину — без прокручування */
  @media (max-width: 600px) {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;

    & > button {
      justify-content: center;
      min-width: 0;
      min-height: 40px;
      padding: 5px 6px;
      font-size: 12.5px;
      line-height: 1.15;
      gap: 5px;
      overflow-wrap: anywhere;
    }
    & > span {
      grid-column: 1 / -1;
    }
    & > button svg {
      font-size: 14px;
    }
  }
`;

const Chip = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid
    ${({ $active, $accent, $isDarkMode }) =>
      $active
        ? darker($accent, BASE_DARK)
        : $isDarkMode
          ? "rgba(255, 255, 255, 0.22)"
          : "rgba(23, 67, 72, 0.3)"};
  background: ${({ $active, $accent, $isDarkMode }) =>
    $active
      ? darker($accent, BASE_DARK)
      : $isDarkMode
        ? "rgba(5, 24, 29, 0.6)"
        : "rgba(255, 255, 255, 0.7)"};
  color: ${({ $active, $accent, $isDarkMode }) =>
    $active ? onDarkened($accent) : $isDarkMode ? "#ffffff" : "#142326"};
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease;

  svg {
    flex: 0 0 auto;
    font-size: 15px;
  }

  /* наведення — темніший відтінок акценту */
  &:hover {
    border-color: ${({ $accent }) => darker($accent, HOVER_DARK)};
    background: ${({ $accent }) => darker($accent, HOVER_DARK)};
    color: #ffffff;
  }
  &:focus-visible {
    outline: 2px solid #ffd001;
    outline-offset: 2px;
  }
`;

const ResultsCount = styled.span`
  margin-left: auto;
  font-size: 13px;
  color: ${({ $isDarkMode }) =>
    $isDarkMode ? "rgba(255, 255, 255, 0.7)" : "rgba(0, 0, 0, 0.65)"};
`;

const EmptyState = styled.div`
  grid-column: 1 / -1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 36px 16px;
  text-align: center;
  font-size: 15px;
  color: ${({ $isDarkMode }) => ($isDarkMode ? "rgba(255, 255, 255, 0.8)" : "#142326")};

  svg {
    font-size: 32px;
    opacity: 0.5;
  }
`;

// Тиха примітка в самому низу угоди: як повернути одноразову пасхалку Доміно (DominoTutorial → DominoQuip)
// Дно модалки — панель у стилі карток із фоном «Кейт і Доміно»
// Той самий вигляд, що в блоку контактів і карток питань: квадратні рамки, кольорова смужка зверху
const EasterEggNote = styled.p`
  position: relative;
  box-sizing: border-box;
  margin: 6px auto 8px;
  width: 100%;
  max-width: 1500px;
  padding: 12px clamp(10px, 1.4vw, 16px) 10px;
  text-align: left;
  text-wrap: pretty;
  font-size: 13px;
  line-height: 1.45;
  color: rgba(255, 255, 255, 0.88);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 0;
  background:
    radial-gradient(900px 200px at 0% 0%, rgba(127, 243, 230, 0.12), transparent 70%),
    radial-gradient(700px 200px at 100% 100%, rgba(59, 110, 165, 0.22), transparent 70%),
    linear-gradient(rgba(14, 34, 39, 0.94), rgba(14, 34, 39, 0.96)),
    url("${footerImage}") center / cover,
    #0e2227;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);

  &::before {
    content: "";
    position: absolute;
    inset: 0 0 auto 0;
    height: 2px;
    background: linear-gradient(90deg, #7ff3e6, #3b6ea5);
  }

  .line {
    display: block;
    margin-bottom: 4px;
  }

  code {
    display: block;
    width: fit-content;
    max-width: 100%;
    margin: 6px 0 0;
    padding: 2px 8px;
    border-radius: 0;
    font-family: Consolas, monospace;
    font-size: 12px;
    word-break: break-all;
    user-select: all;
    color: #ffffff;
    background: rgba(255, 255, 255, 0.1);
  }
`;

const ScrollArea = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding-right: 5px;

  /* інакше висота ще не намальованих розділів приблизна й перехід до них хибить */
  section {
    content-visibility: visible;
  }

  @media (max-width: 768px) {
    padding: 8px 8px 0;
    scrollbar-width: none;
    overscroll-behavior: contain;
  }

  &::-webkit-scrollbar {
    width: 3px;
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  &::-webkit-scrollbar-thumb {
    background: rgba(0, 0, 0, 0.2);
    border-radius: 10px;
  }
`;
const CloseBtn = styled.button`
  position: absolute;
  top: 0px;
  right: 0px;
  background: transparent;
  border-bottom-left-radius: 10px;
  border: none;
  padding-left: 5px;
  padding-bottom: 5px;
  font-weight: 700;
  padding-right: 9px;
  background: ${(props) => (props.$isDarkMode ? "#27b5b0b1" : "#6f6e22c6")};
  color: ${(props) => (props.$isDarkMode ? "#000000b1" : "#ffffff")};
  height: 36px;
  font-size: 14px;
  cursor: pointer;
`;
const PreviewCloseBtn = styled(CloseBtn)`
  color: white;
  top: 20px;
  right: 20px;
  z-index: 9601;
  animation: ${fadeIn} 0.3s ease-out forwards;
  &:hover {
    color: var(--brand-amber);
  }
`;

const AccordionWrapper = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 3px;

  @media (max-width: 520px) {
    grid-template-columns: 1fr;
  }
`;

const AccordionItem = styled.article`
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 170px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 0;
  background-color: #174348;
  /* Темніший градієнт знизу: фото лишається настроєм, а не заважає читати */
  background-image: ${({ $image }) =>
    $image
      ? `linear-gradient(to top, rgba(6, 14, 18, 0.96) 0%, rgba(6, 14, 18, 0.86) 55%, rgba(6, 14, 18, 0.66) 100%), url("${$image}")`
      : "linear-gradient(135deg, #174348, #263d5b)"};
  background-position: center;
  background-size: cover;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;

  /* Відео: прев'ю окремим блоком ліворуч (без тексту поверх), підпис — на суцільному темному тлі; висота як у карток питань */
  ${({ $video, $image }) =>
    $video && $image
      ? `
    background-image: none;
    background-color: #0b1a1d;
    flex-direction: row;
    align-items: stretch;
    &::before {
      content: "";
      display: block;
      flex: none;
      width: 48%;
      min-height: 100%;
      background: url("${$image}") center / cover no-repeat;
      border-right: 1px solid rgba(255, 255, 255, 0.14);
    }
    /* кнопка з текстом: без width:100%, інакше разом із прев'ю вона вилазить за картку */
    & > button {
      width: auto;
      min-width: 0;
    }`
      : ""}

  &::after {
    content: "";
    position: absolute;
    inset: 0 0 auto 0;
    height: 2px;
    background: linear-gradient(90deg, #7ff3e6, #3b6ea5);
    pointer-events: none;
  }

  &:hover,
  &:focus-within {
    transform: translateY(-3px);
    border-color: ${({ $accent }) => $accent};
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.3);
  }

  &:hover [data-read-more] svg {
    transform: translateX(3px);
  }

  /* Неповний останній рядок: остання картка займає вільні колонки, без пустоти */
  @media (min-width: 521px) {
    &:last-child:nth-child(3n + 1) {
      grid-column: span 3;
    }
    &:last-child:nth-child(3n + 2) {
      grid-column: span 2;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
    &:hover,
    &:focus-within {
      transform: none;
    }
  }

  ${animatedStyle}
`;
const Question = styled.button`
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
  padding: 16px 16px 10px;
  border: none;
  background: transparent;
  cursor: pointer;
  text-align: left;
  font-weight: 700;
  font-size: 14px;
  color: #ffffff;

  &:focus-visible {
    outline: 2px solid #ffd001;
    outline-offset: -4px;
  }
`;

const QuestionText = styled.div`
  overflow: hidden;
  max-height: calc(1.4em * 3);
  line-height: 1.4;
  font-size: 15px;
`;

const AnswerPreview = styled.div`
  overflow: hidden;
  max-height: calc(1.45em * 4);
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  line-clamp: 4;
  color: rgba(255, 255, 255, 0.82);
  font-size: 12px;
  font-weight: 400;
  line-height: 1.45;
`;

// «Читати далі →» — показує, що картку можна відкрити
const ReadMore = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: auto;
  font-size: 13px;
  font-weight: 700;
  color: ${({ $accent }) => $accent};

  svg {
    transition: transform 0.2s ease;
  }
`;

const AnswerImage = styled.img`
  max-width: 100%;
  width: 100%;
  border-radius: 10px;
  margin-bottom: 10px;
  object-fit: cover;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.1);
  cursor: pointer;
  transition: all 0.3s ease-in-out;
  height: auto;
  max-height: ${(props) =>
    props.$isHovered || props.$isPinned ? "800px" : "10px"};
  opacity: ${(props) => (props.$isHovered || props.$isPinned ? 1 : 0.4)};

  &:hover {
    transform: scale(1.01);
  }
`;

const ImagePreviewActions = styled.div`
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9600;
  display: flex;
  gap: 15px;
  animation: ${fadeIn} 0.3s ease-out forwards;
`;

const ActionButton = styled.button`
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.5);
  color: white;
  padding: 8px 15px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s ease;
  &:hover {
    background: rgba(255, 255, 255, 0.4);
    transform: translateY(-2px);
  }
`;

// Круглі кнопки-іконки у правому верхньому куті відповіді (скачати, закрити)
const AnswerActionButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.28);
  background: rgba(10, 16, 22, 0.55);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: ${({ $variant }) => ($variant === "download" ? "#ffda79" : "#ffffff")};
  font-size: 19px;
  cursor: pointer;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
  transition:
    background 0.2s ease,
    border-color 0.2s ease,
    color 0.2s ease,
    transform 0.2s ease;

  svg {
    transition: transform 0.25s ease;
  }

  &:hover {
    transform: translateY(-1px);
    border-color: ${({ $variant }) => ($variant === "close" ? "#ff8a8a" : "#ffda79")};
    background: ${({ $variant }) =>
      $variant === "close" ? "rgba(220, 60, 60, 0.85)" : "rgba(255, 218, 121, 0.2)"};
    color: #ffffff;
  }

  &:hover svg {
    transform: ${({ $variant }) =>
      $variant === "close"
        ? "rotate(90deg)"
        : $variant === "top"
          ? "translateY(-2px)"
          : "translateY(1px)"};
  }

  &:focus-visible {
    outline: 2px solid #ffd001;
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
    svg {
      transition: none;
    }
  }
`;

const FaqAnswerOverlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 9400;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 0;
  background: rgba(0, 0, 0, 0.72);
`;

const FaqAnswerModal = styled.div`
  position: relative;
  box-sizing: border-box;
  width: ${({ $full }) => ($full ? "100%" : "95%")};
  max-width: none;
  height: ${({ $full }) => ($full ? "100%" : "auto")};
  max-height: ${({ $full }) => ($full ? "none" : "85vh")};
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 0;
  border-radius: ${({ $full }) => ($full ? "0" : "14px")};
  color: #fff;
  background-color: #17252b;
  background-image: ${({ $backgroundImage }) =>
    $backgroundImage
      ? `linear-gradient(rgba(0, 0, 0, 0.62), rgba(0, 0, 0, 0.78)), url("${$backgroundImage}")`
      : "linear-gradient(rgba(0, 0, 0, 0.35), rgba(0, 0, 0, 0.6))"};
  background-position: center;
  background-size: cover;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.55);
`;

// Липка шапка: заголовок + кнопки завжди видно, прокручується лише текст
const FaqAnswerHeader = styled.div`
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px clamp(16px, 3vw, 32px) 14px;
  border-bottom: 1px solid
    ${({ $scrolled }) => ($scrolled ? "rgba(255, 255, 255, 0.14)" : "transparent")};
  background: ${({ $scrolled }) => ($scrolled ? "rgba(0, 0, 0, 0.45)" : "transparent")};
  backdrop-filter: ${({ $scrolled }) => ($scrolled ? "blur(8px)" : "none")};
  -webkit-backdrop-filter: ${({ $scrolled }) => ($scrolled ? "blur(8px)" : "none")};
  box-shadow: ${({ $scrolled }) => ($scrolled ? "0 6px 18px rgba(0, 0, 0, 0.35)" : "none")};
  transition:
    background 0.25s ease,
    border-color 0.25s ease,
    box-shadow 0.25s ease;
`;

const FaqAnswerTitle = styled.h2`
  flex: 1;
  min-width: 0;
  margin: 0;
  font-size: 22px;
`;

const FaqAnswerBody = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 8px clamp(16px, 3vw, 32px) 28px;

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.25);
    border-radius: 10px;
  }
`;

// Кнопка «вгору» — з'являється після прокрутки, закріплена в куті модалки
const ScrollTopButton = styled(AnswerActionButton)`
  position: absolute;
  right: 20px;
  bottom: 20px;
  z-index: 2;
  opacity: ${({ $visible }) => ($visible ? 1 : 0)};
  visibility: ${({ $visible }) => ($visible ? "visible" : "hidden")};
  transform: translateY(${({ $visible }) => ($visible ? "0" : "10px")});
  transition:
    opacity 0.25s ease,
    visibility 0.25s ease,
    transform 0.25s ease,
    background 0.2s ease,
    border-color 0.2s ease;
`;

const FaqAnswerText = styled.div`
  user-select: text;
  -webkit-user-select: text;
  cursor: text;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.6;
  white-space: pre-line;
`;

const FaqAnswerActions = styled.div`
  flex: 0 0 auto;
  display: flex;
  gap: 8px;
`;

const ImagePreviewOverlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.95);
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 10px;
  z-index: 9500;
`;

const PreviewImage = styled.img`
  max-width: 95%;
  max-height: 95%;
  object-fit: contain;
  border-radius: 15px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);
  cursor: zoom-out;
`;

const SearchField = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 46px;
  margin-bottom: 14px;
  padding: 0 14px;
  border: 1px solid
    ${({ $isDarkMode }) =>
      $isDarkMode ? "rgba(90, 230, 216, 0.32)" : "rgba(23, 67, 72, 0.24)"};
  border-radius: 14px;
  background: ${({ $isDarkMode }) =>
    $isDarkMode ? "rgba(5, 24, 29, 0.78)" : "rgba(255, 255, 255, 0.82)"};
  box-shadow: 0 5px 16px rgba(0, 0, 0, 0.12);
  transition: border-color 0.25s ease, box-shadow 0.25s ease,
    transform 0.25s ease, background 0.25s ease;

  &:focus-within {
    transform: translateY(-2px);
    border-color: ${({ $isDarkMode }) =>
      $isDarkMode ? "#51e6d5" : "#174348"};
    background: ${({ $isDarkMode }) =>
      $isDarkMode ? "rgba(5, 24, 29, 0.96)" : "#ffffff"};
    box-shadow: 0 0 0 3px
        ${({ $isDarkMode }) =>
          $isDarkMode ? "rgba(81, 230, 213, 0.16)" : "rgba(23, 67, 72, 0.12)"},
      0 8px 22px rgba(0, 0, 0, 0.18);
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const SearchIcon = styled(FiSearch)`
  flex: 0 0 auto;
  color: ${({ $isDarkMode }) =>
    $isDarkMode ? "rgba(138, 235, 224, 0.72)" : "rgba(23, 67, 72, 0.65)"};
  font-size: 18px;
  transition: color 0.25s ease, transform 0.25s ease;

  ${SearchField}:focus-within & {
    color: ${({ $isDarkMode }) => ($isDarkMode ? "#51e6d5" : "#174348")};
    transform: scale(1.12) rotate(-8deg);
  }
`;

const SearchInput = styled.input`
  flex: 1;
  min-width: 0;
  padding: 12px 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: ${({ $isDarkMode }) => ($isDarkMode ? "#ffffff" : "#142326")};
  font: inherit;
  font-size: 14px;

  &::placeholder {
    color: ${({ $isDarkMode }) =>
      $isDarkMode ? "rgba(255, 255, 255, 0.58)" : "rgba(20, 35, 38, 0.55)"};
  }

  &::-webkit-search-cancel-button {
    display: none;
  }
`;

const ClearSearchButton = styled.button`
  display: grid;
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: ${({ $isDarkMode }) =>
    $isDarkMode ? "rgba(255, 255, 255, 0.1)" : "rgba(23, 67, 72, 0.1)"};
  color: ${({ $isDarkMode }) => ($isDarkMode ? "#ffffff" : "#174348")};
  cursor: pointer;
  animation: ${fadeIn} 0.18s ease both;
  transition: background 0.2s ease, transform 0.2s ease;

  &:hover {
    transform: rotate(90deg);
    background: ${({ $isDarkMode }) =>
      $isDarkMode ? "rgba(255, 255, 255, 0.2)" : "rgba(23, 67, 72, 0.18)"};
  }
`;

const VideoFrame = styled.div`
  position: relative;
  width: min(100%, calc((100dvh - 190px) * 16 / 9));
  aspect-ratio: 16 / 9;
  margin: 0 auto;
  overflow: hidden;
  background: #000;
`;
const VideoEmbed = styled.iframe`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
`;

const InfoModal = ({ onClose, isOpen, initialFaqQuestion, isDarkMode }) => {
  const [isClosing, setIsClosing] = useState(false);
  const customDays = useSelector((state) => state.calendar?.customDays || []);
  const [selectedFaq, setSelectedFaq] = useState(null);
  const [isWhyUsOpen, setIsWhyUsOpen] = useState(false);

  // Закриваємо по кліку на підкладку лише якщо і натискання, і відпускання
  // миші були саме на ній. Інакше виділення тексту, що «з'їхало» за край
  // вікна, закривало модалку разом із виділенням.
  // Окремий прапорець для кожної підкладки: mousedown спливає до батьківських
  const backdropPressRef = useRef({});
  const backdropProps = (key, onBackdropClick) => ({
    onMouseDown: (e) => {
      backdropPressRef.current[key] = e.target === e.currentTarget;
    },
    onClick: (e) => {
      const startedOnBackdrop = backdropPressRef.current[key] === true;
      backdropPressRef.current[key] = false;
      if (e.target === e.currentTarget && startedOnBackdrop) onBackdropClick();
    },
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [category, setCategory] = useState("all");

  // Телефон: шапка згортається під час прокручування, нижня панель знає, чи ми на краю
  const listRef = useRef(null);
  const [headerCompact, setHeaderCompact] = useState(false);
  const [listEdge, setListEdge] = useState("top");
  const handleListScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    // різні пороги, щоб шапка не блимала на межі
    setHeaderCompact((was) => (was ? scrollTop > 8 : scrollTop > 80));
    setListEdge(scrollTop < 8 ? "top" : scrollTop + clientHeight > scrollHeight - 8 ? "bottom" : null);
  };

  // Колір акценту з шапки; без нього — фірмовий бірюзовий
  const [accentColor] = useAccentColor();
  const accent = accentColor || (isDarkMode ? "#27b5b0" : "#174348");
  // На темних картках занадто темний акцент не видно — беремо світлий бірюзовий
  const cardAccent = luminance(accent) < 0.15 ? "#7ff3e6" : accent;

  const [previewImage, setPreviewImage] = useState(null);

  // Стан прокрутки тексту відповіді: тінь під шапкою та кнопка «вгору»
  const answerBodyRef = useRef(null);
  const [answerScrolled, setAnswerScrolled] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    setAnswerScrolled(false);
    setShowScrollTop(false);
  }, [selectedFaq]);

  const handleAnswerScroll = (e) => {
    const top = e.currentTarget.scrollTop;
    setAnswerScrolled(top > 4);
    setShowScrollTop(top > 300);
  };

  const scrollAnswerToTop = () => {
    const reduceMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    answerBodyRef.current?.scrollTo({
      top: 0,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  const handleClose = useCallback(() => {
    if (previewImage) {
      setPreviewImage(null);
      return;
    }
    if (selectedFaq) {
      setSelectedFaq(null);
      return;
    }
    if (isWhyUsOpen) {
      setIsWhyUsOpen(false);
      return;
    }
    setPreviewImage(null);
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 400);
  }, [onClose, previewImage, selectedFaq, isWhyUsOpen]);

  const handleDownloadImage = async (imgSrc) => {
    let href = imgSrc;
    let objectUrl = null;
    let ext = (imgSrc.split(/[?#]/)[0].match(/.(w{2,5})$/) || [])[1] || "webp";
    try {
      const blob = await (await fetch(imgSrc)).blob();
      objectUrl = URL.createObjectURL(blob);
      href = objectUrl;
      if (blob.type.startsWith("image/")) {
        ext = blob.type.split("/")[1].replace("jpeg", "jpg").split("+")[0];
      }
    } catch {
      // fallback: пряме посилання
    }
    const a = document.createElement("a");
    a.href = href;
    a.download = `stykhiya_image_${Date.now()}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (objectUrl) setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  };

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape") handleClose();
    };
    if (isOpen || isClosing) {
      window.addEventListener("keydown", handleEsc);
      return () => window.removeEventListener("keydown", handleEsc);
    }
  }, [isOpen, isClosing, handleClose]);

  // Поки довідка відкрита — без скролбару сайту. Скролиться html, а в дзеркальному
  // режимі (html.site-mirrored) — body, тож ховаємо на обох і повертаємо як було
  useEffect(() => {
    if (!isOpen) return undefined;
    return lockScroll();
  }, [isOpen]);

  const pastEvents = React.useMemo(() => {
    const today = new Date().toISOString().split("T")[0];
    return customDays
      .filter((day) => day.date < today)
      .sort((a, b) => b.date.localeCompare(a.date)) // Свіжіші спочатку
      .slice(0, 5);
  }, [customDays]);

  const faqData = React.useMemo(() => {
    const imageMap = {
      latestUpdate: launchImage,
      agreement: texts,
      weather: weatherImage,
      news: newsImage,
      climate: climateImage,
      aiHelp: aiHelpImage,
      settings: settingsImage,
      registration: registrationImage,
      noAds: noAdsImage,
      general: limitsImage,
    };
    const baseFaqData = rawFaqData.map((item) => ({
      ...item,
      image: item.image ? (/^https:\/\//.test(item.image) ? item.image : (imageMap[item.image] ?? null)) : null,
    }));

    if (pastEvents.length > 0) {
      const pastText = pastEvents
        .map((e) => `• ${e.date}: ${e.reason}`)
        .join("\n");
      baseFaqData.unshift({
        category: "start",
        q: i18n.t("modals.UserSearchModal.arkhivMynulykhPodiiLimit"),
        a: i18n.t("modals.UserSearchModal.tsePodiiIakiVy", { pastText: pastText }),
        image: archiveImage,
      });
    }

    return baseFaqData;
  }, [pastEvents]);
  useEffect(() => {
    if (!isOpen) {
      setSelectedFaq(null);
      setIsWhyUsOpen(false);
      return;
    }

    let faqToOpen = null;

    if (initialFaqQuestion) {
      const matchingIndex = faqData.findIndex(
        (item) => item.q === initialFaqQuestion,
      );
      if (matchingIndex >= 0) {
        faqToOpen = faqData[matchingIndex];
      }
    }

    setSelectedFaq(faqToOpen);
  }, [faqData, initialFaqQuestion, isOpen]);

  if (!isOpen && !isClosing) return null;

  const renderAnswerBlocks = (item) => {
    if (
      item.content &&
      Array.isArray(item.content) &&
      item.content.length > 0
    ) {
      return item.content.map((block, index) => {
        if (block.type === "image") {
          const imgSrc = block.src || block.image;
          const altText = block.alt || item.q || "FAQ image";

          return (
            <div
              key={`image-${index}`}
              style={{ marginBottom: "10px" }}
            >
              <AnswerImage
                src={imgSrc}
                alt={altText}
                onClick={() => setPreviewImage(imgSrc)}
              />
            </div>
          );
        }

        if (block.type === "video") {
          return (
            <VideoFrame key={`video-${index}`}>
              <VideoEmbed
                src={`https://www.youtube-nocookie.com/embed/${block.id}?rel=0`}
                title={block.title || item.q}
                loading="lazy"
                allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </VideoFrame>
          );
        }

        if (block.type === "contacts") {
          return <ContactsList key={`contacts-${index}`} lang={i18n.resolvedLanguage || i18n.language} />;
        }

        if (block.type === "text") {
          const textValue = block.value || block.text || "";
          return (
            <div
              key={`text-${index}`}
              dangerouslySetInnerHTML={{
                __html: String(textValue).replace(/\n/g, "<br/>"),
              }}
            />
          );
        }

        return null;
      });
    }

    return (
      <div
        dangerouslySetInnerHTML={{
          __html: (item.a || "").replace(/\n/g, "<br/>"),
        }}
      />
    );
  };

  const sortedFaqData = [...faqData]
    .map((item, originalIndex) => ({
      ...item,
      originalIndex,
    }))
    .filter((item) => category === "all" || item.category === category)
    .filter((item) => {
      if (!searchQuery) return true;
      const query = searchQuery.toLowerCase();
      return (
        item.q?.toLowerCase().includes(query) ||
        item.a?.toLowerCase().includes(query)
      );
    });

  const trimmedQuery = searchQuery.trim();
  const isFiltering = Boolean(trimmedQuery) || category !== "all";

  return (
    <Overlay $isClosing={isClosing} {...backdropProps("main", handleClose)}>
      <Content $isDarkMode={isDarkMode} $isClosing={isClosing} onClick={(e) => e.stopPropagation()}>
        <Conten $isDarkMode={isDarkMode} data-compact={headerCompact ? "" : undefined}>
          <PrimaryButton
            type="button"
            $accent={accent}
            title={i18n.t("modals.UserSearchModal.zakrytyEsc")}
            onClick={handleClose}
          >
            {i18n.t("modals.UserSearchModal.zrozumilo")}
          </PrimaryButton>
          <ModalTitle $isDarkMode={isDarkMode}>
            {i18n.t("modals.UserSearchModal.navchannia")}
          </ModalTitle>
          <HeaderMeta $isDarkMode={isDarkMode}>
            <span>
              {i18n.t("modals.UserSearchModal.ostannieOnovlenniaData", {
                date: formatUpdatedDate(),
              })}
            </span>
            <span className="dot" aria-hidden="true">·</span>
            <WhyUsLink
              type="button"
              $isDarkMode={isDarkMode}
              onClick={() => setIsWhyUsOpen(true)}
            >
              {i18n.t("modals.UserSearchModal.chomuTrebaObratyNas")}
            </WhyUsLink>
            <span className="dot" aria-hidden="true">·</span>
            <span className="label">{i18n.t("modals.UserSearchModal.kontakty")}:</span>
            <ContactLink $isDarkMode={isDarkMode} href="mailto:theturkeystudio@gmail.com">
              <FiMail aria-hidden="true" />
              theturkeystudio@gmail.com
            </ContactLink>
          </HeaderMeta>
        </Conten>
        <ScrollArea ref={listRef} onScroll={handleListScroll}>
          <>
            <SearchField $isDarkMode={isDarkMode}>
              <SearchIcon $isDarkMode={isDarkMode} aria-hidden="true" />
              <SearchInput
                type="search"
                placeholder={i18n.t("modals.UserSearchModal.znaityPytanniaAboVidpovid")}
                aria-label={i18n.t("modals.UserSearchModal.poshukPytan")}
                value={searchQuery}
                $isDarkMode={isDarkMode}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <ClearSearchButton
                  type="button"
                  $isDarkMode={isDarkMode}
                  onClick={() => setSearchQuery("")}
                  aria-label={i18n.t("modals.UserSearchModal.ochystytyPoshuk")}
                >
                  <FiX aria-hidden="true" />
                </ClearSearchButton>
              )}
            </SearchField>
            <ChipsRow role="group" aria-label={i18n.t("modals.UserSearchModal.poshukPytan")}>
              {FAQ_CATEGORIES.map((cat) => (
                <Chip
                  key={cat.id}
                  type="button"
                  $active={category === cat.id}
                  $accent={accent}
                  $isDarkMode={isDarkMode}
                  aria-pressed={category === cat.id}
                  onClick={() => setCategory(cat.id)}
                >
                  <cat.Icon aria-hidden="true" />
                  {i18n.t(`modals.UserSearchModal.${cat.key}`)}
                </Chip>
              ))}
              {isFiltering && (
                <ResultsCount $isDarkMode={isDarkMode} aria-live="polite">
                  {i18n.t("modals.UserSearchModal.znaideno", {
                    count: sortedFaqData.length,
                  })}
                </ResultsCount>
              )}
            </ChipsRow>
              <AccordionWrapper style={{ marginTop: 0 }}>
                {sortedFaqData.length === 0 && (
                  <EmptyState $isDarkMode={isDarkMode}>
                    <FiSearch aria-hidden="true" />
                    {i18n.t("modals.UserSearchModal.pytanZaTsymZapytom")}
                    <Chip
                      type="button"
                      $accent={accent}
                      $isDarkMode={isDarkMode}
                      onClick={() => {
                        setSearchQuery("");
                        setCategory("all");
                      }}
                    >
                      {i18n.t("modals.UserSearchModal.ochystytyPoshuk")}
                    </Chip>
                  </EmptyState>
                )}
                {sortedFaqData.map((item, displayIndex) => {
                const originalIndex = item.originalIndex;
                const answerPreview = (item.a || "")
                  .replace(/<[^>]*>/g, " ")
                  .replace(/\s+/g, " ")
                  .trim();
                // Якщо збіг глибоко в тексті — показуємо прев'ю з місця збігу
                let previewText = answerPreview;
                if (trimmedQuery) {
                  const pos = answerPreview
                    .toLowerCase()
                    .indexOf(trimmedQuery.toLowerCase());
                  if (pos > 120) {
                    previewText = `…${answerPreview.slice(pos - 40)}`;
                  }
                }
                return (
                  <AccordionItem
                    key={originalIndex}
                    $index={displayIndex + 1}
                    $image={item.image || hills}
                    $video={Boolean(item.cta)}
                    $accent={cardAccent}
                  >
                    <Question
                      type="button"
                      aria-label={i18n.t("modals.UserSearchModal.perehlianutyVidpovid", { q: item.q })}
                      onClick={() => setSelectedFaq(item)}
                    >
                      <QuestionText>
                        {highlight(item.q, trimmedQuery, accent)}
                      </QuestionText>
                      <AnswerPreview>
                        {previewText
                          ? highlight(previewText, trimmedQuery, accent)
                          : i18n.t("modals.UserSearchModal.natysnitShchobPerehlianutyVidpovid")}
                      </AnswerPreview>
                      <ReadMore data-read-more $accent={cardAccent}>
                        {i18n.t(item.cta === "watch" ? "modals.UserSearchModal.dyvytysia" : "modals.UserSearchModal.chytatyDali")}
                        <FiArrowRight aria-hidden="true" />
                      </ReadMore>
                    </Question>
                  </AccordionItem>
                );
                })}
              </AccordionWrapper>
              <div data-help-section="contacts">
              <ContactsSection
                lang={i18n.resolvedLanguage || i18n.language}
                title={i18n.t("modals.UserSearchModal.kontakty")}
                allLabel={i18n.t("modals.UserSearchModal.vsiKontakty")}
                onOpenAll={() =>
                  setSelectedFaq({ q: i18n.t("modals.UserSearchModal.kontakty"), a: "", image: null, full: true, content: [{ type: "contacts" }] })
                }
              />
              </div>
              <div data-help-section="powered">
                <PoweredBySection />
              </div>
              <div data-help-section="thanks">
                <ThanksSection />
              </div>
              {!searchQuery && (
                <EasterEggNote $isDarkMode={isDarkMode}>
                  <span className="line">{i18n.t("modals.UserSearchModal.dominoNoGambling")}</span>
                  {i18n.t("modals.UserSearchModal.dominoVzheDyvuvavsiaShcho")}
                  <code>localStorage.removeItem('domino_quip_speechless_seen')</code>
                </EasterEggNote>
              )}
          </>
        </ScrollArea>
        <HelpBottomNav areaRef={listRef} edge={listEdge} />
      </Content>
      {isWhyUsOpen && (
        <WhyUsModal
          isDarkMode={isDarkMode}
          onClose={() => setIsWhyUsOpen(false)}
          backdropProps={backdropProps("whyUs", () => setIsWhyUsOpen(false))}
        />
      )}
      {selectedFaq && (
        <FaqAnswerOverlay {...backdropProps("answer", () => setSelectedFaq(null))}>
          <FaqAnswerModal
            $full={selectedFaq.cta === "watch" || selectedFaq.full}
            $backgroundImage={selectedFaq.image}
            onClick={(e) => e.stopPropagation()}
          >
            <FaqAnswerHeader $scrolled={answerScrolled}>
            <FaqAnswerTitle>{selectedFaq.q}</FaqAnswerTitle>
            <FaqAnswerActions>
              {selectedFaq.image && (
                <AnswerActionButton
                  type="button"
                  $variant="download"
                  aria-label={i18n.t("modals.UserSearchModal.skachatyZobrazhennia")}
                  title={i18n.t("modals.UserSearchModal.skachatyZobrazhennia")}
                  onClick={() => handleDownloadImage(selectedFaq.image)}
                >
                  <FiDownload aria-hidden="true" />
                </AnswerActionButton>
              )}
              <AnswerActionButton
                type="button"
                $variant="close"
                aria-label={i18n.t("modals.UserSearchModal.zakryty")}
                title={i18n.t("modals.UserSearchModal.zakrytyEsc")}
                onClick={() => setSelectedFaq(null)}
              >
                <FiX aria-hidden="true" />
              </AnswerActionButton>
            </FaqAnswerActions>
            </FaqAnswerHeader>
            <FaqAnswerBody ref={answerBodyRef} onScroll={handleAnswerScroll}>
              <FaqAnswerText>{renderAnswerBlocks(selectedFaq)}</FaqAnswerText>
            </FaqAnswerBody>
            <ScrollTopButton
              type="button"
              $variant="top"
              $visible={showScrollTop}
              tabIndex={showScrollTop ? 0 : -1}
              aria-hidden={!showScrollTop}
              aria-label={i18n.t("modals.UserSearchModal.prokrutytyVhoru")}
              title={i18n.t("modals.UserSearchModal.prokrutytyVhoru")}
              onClick={scrollAnswerToTop}
            >
              <FiArrowUp aria-hidden="true" />
            </ScrollTopButton>
          </FaqAnswerModal>
        </FaqAnswerOverlay>
      )}
      {previewImage && (
        <ImagePreviewOverlay onClick={() => setPreviewImage(null)}>
          <PreviewCloseBtn onClick={() => setPreviewImage(null)}>
            &times;
          </PreviewCloseBtn>
          <ImagePreviewActions>
            <ActionButton
              onClick={(e) => {
                e.stopPropagation();
                handleDownloadImage(previewImage);
              }}
            >
              {i18n.t("modals.UserSearchModal.skachaty")}
            </ActionButton>
          </ImagePreviewActions>
          <PreviewImage
            src={previewImage}
            alt={i18n.t("modals.UserSearchModal.previuZobrazhennia")}
            onClick={(e) => e.stopPropagation()}
          />
        </ImagePreviewOverlay>
      )}
    </Overlay>
  );
};
export default InfoModal;
