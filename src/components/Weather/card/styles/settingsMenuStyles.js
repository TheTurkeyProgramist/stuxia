import styled, { keyframes, css } from "styled-components";

const menuSlideDown = keyframes`
  from { clip-path: inset(0 0 100% 0); }
  to { clip-path: inset(0 0 0 0); }
`;

const menuSlideUp = keyframes`
  from { clip-path: inset(0 0 0 0); }
  to { clip-path: inset(0 0 100% 0); }
`;

export const SettingsDropdownMenu = styled.div`
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  width: 100%;
  max-width: 100%;
  min-width: 100%;
  background: ${(props) => (props.$isDarkMode ? "#222" : "#fff")};
  /* Пункти беруть колір і межі звідси — меню завжди знає тему */
  color: ${(props) => (props.$isDarkMode ? "#f1eeee" : "#1f2937")};
  --settings-item-border: ${(props) => (props.$isDarkMode ? "#020202" : "#e5e7eb")};
  border: 1px solid var(--brand-amber);
  border-radius: 8px 8px 0 0;
  display: grid;
  flex-direction: column;
  z-index: 200;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  transform-origin: top center;
  animation: ${(props) => (props.$isClosing ? menuSlideUp : menuSlideDown)} 0.35s
    ease forwards;
  overflow-x: hidden;
  overflow-y: auto;
  height: calc(522px - 100% - 6px);
  /* minmax(0, 1fr): довгий підпис (напр. «Одиниці виміру») не роздуває свою колонку —
     інакше на телефоні друга колонка стискалась до літери в рядок */
  grid-template-columns: repeat(2, minmax(0, 1fr));
  & > * {
    min-width: 0;
    min-height: min-content;
    overflow: hidden;
    overflow-wrap: break-word;
  }
  /* Ряди за висотою вмісту (а не всі як найвищий), вільне місце ділиться між ними —
     так усі пункти влазять без прокрутки */
  grid-template-rows: max-content;
  grid-auto-rows: auto;
  align-content: stretch;
  /* Перший ряд — вкладки. Останній пункт, що лишився сам у ряду, — на всю ширину */
  & > :last-child:nth-child(even) {
    grid-column: 1 / -1;
  }
  @media (max-width: 767px) {
    /* Висота за вмістом, щоб усі пункти було видно; прокрутка лише на дуже низьких екранах */
    height: auto;
    max-height: 90vh;
    /* Телефон: гнучкий ряд по 2 пункти. Пункт, що лишився сам у ряду (напр. GPS), розтягується
       сам — без залежності від парності, яку ламав широкий пункт автоперемикання */
    display: flex;
    /* row явно: у базових стилях лишився flex-direction: column (для сітки він не діяв),
       і пункти ставали в один стовпчик на всю ширину */
    flex-direction: row;
    flex-wrap: wrap;
    align-content: flex-start;
    & > * {
      flex: 1 1 calc(50% - 2px);
      box-sizing: border-box;
    }
    /* Пункт із перемикачем і шкалою у пів ширини не вміщається — на весь ряд */
    & > .wide-mobile {
      flex-basis: 100%;
    }
    overflow-y: auto;
    /* Рядки за висотою вмісту, щоб пояснення не обрізались */
    grid-auto-rows: auto;
  }
`;
/* Шестерня й хрестик лежать одне на одному і плавно змінюють одне одного */
export const SettingsIconSwap = styled.span`
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  /* Як іконки в шапці сайту — разом із підписом «Опції» влазить у 40px */
  font-size: 22px;
  width: 1em;
  height: 1em;

  & > svg {
    position: absolute;
    inset: 0;
    width: 1em;
    height: 1em;
    transition: transform 0.3s ease, opacity 0.3s ease;
  }
  & > svg:first-child {
    opacity: ${(props) => (props.$open ? 0 : 1)};
    transform: rotate(${(props) => (props.$open ? "-90deg" : "0deg")});
  }
  & > svg:last-child {
    opacity: ${(props) => (props.$open ? 1 : 0)};
    transform: rotate(${(props) => (props.$open ? "0deg" : "90deg")});
  }
`;
/* Іконки пунктів меню: «вистрибують» при відкритті й погойдуються при наведенні.
   Вимикаються разом з усіма анімаціями (html[data-animations-off]) і при reduced-motion */
const menuIconPop = keyframes`
  0% { transform: scale(0.4) rotate(-25deg); opacity: 0; }
  65% { transform: scale(1.15) rotate(6deg); opacity: 1; }
  100% { transform: scale(1) rotate(0); opacity: 1; }
`;
const menuIconWiggle = keyframes`
  0%, 100% { transform: rotate(0) scale(1); }
  25% { transform: rotate(-12deg) scale(1.08); }
  75% { transform: rotate(12deg) scale(1.08); }
`;
const iconSpin = keyframes`
  to { transform: rotate(360deg); }
`;

export const SettingsDropdownItem = styled.button`
 text-align: center;
 padding: 4px 4px;
 display: flex;
 flex-direction: column;
 align-items: center;
 justify-content: center;
  background: transparent;
  font-size: 16px;
 gap: 2px;
  color: inherit;
  border: 1px solid var(--settings-item-border, #f1eeee);
  @media (max-width: 767px) {
    padding: 4px 4px;
    gap: 2px;
    font-size: 14px;
    line-height: 1.2;
  }
  @media (min-width: 768px) {
     /* Компактно: усі пункти мають влізти в меню без прокрутки */
     padding: 2px 8px;
     gap: 1px;
     font-size: 14px;
     line-height: 1.2;
  }
svg {
    font-size: 24px;
    flex-shrink: 0;
    animation: ${menuIconPop} 0.5s cubic-bezier(0.2, 0.9, 0.3, 1.2) 0.15s both;
   @media (max-width: 767px) {
    font-size: 20px;
  }
   @media (min-width: 768px) {
    font-size: 20px;
  }
}
  &:hover svg {
    animation: ${menuIconWiggle} 0.5s ease;
  }
  @media (prefers-reduced-motion: reduce) {
    svg, &:hover svg { animation: none; }
  }
`;

/* Вкладки меню ⚙ — на кожній лише кілька пунктів, тож нічого не сплющується */
export const SettingsTabs = styled.div`
  grid-column: 1 / -1;
  display: flex;
  border-bottom: 1px solid var(--brand-amber);

  button {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    flex: 1 1 0;
    min-width: 0;
    min-height: 48px;
    padding: 5px 4px;
    background: transparent;
    color: inherit;
    border: none;
    border-bottom: 3px solid transparent;
    font-size: 12px;
    font-weight: 700;
    line-height: 1.2;
    cursor: pointer;
  }
  svg {
    flex: none;
    font-size: 20px;
  }
  span {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  button[aria-selected="true"] {
    color: #ff9d3b;
    border-bottom-color: #ff9d3b;
  }
  button:focus-visible {
    outline: 2px solid var(--brand-cyan);
    outline-offset: -2px;
  }
`;

/* Маленька кнопка-«пігулка» в пункті меню «Стиль графіка» (Годинний / 16 днів) */
export const ChartStyleChip = styled.button`
  padding: 2px 10px;
  border-radius: 999px;
  border: 1px solid rgba(192, 132, 252, 0.6);
  background: rgba(192, 132, 252, 0.12);
  color: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
  &:hover,
  &:focus-visible {
    background: rgba(192, 132, 252, 0.3);
    border-color: #c084fc;
    outline: none;
  }
`;

/* Іконка автоперемикання крутиться, поки воно увімкнене: що частіше — то швидше */
export const SpinningIcon = styled.span`
  display: inline-flex;
  ${(p) =>
    p.$on &&
    css`
      animation: ${iconSpin} ${Math.min(12, Math.max(2, p.$seconds / 10))}s linear infinite;
    `}
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/* Дрібне пояснення під назвою пункту налаштувань */
export const SettingsItemHint = styled.span`
  font-size: 11px;
  line-height: 1.3;
  font-weight: 500;
  /* Розбірливіше: майже повна непрозорість; колір — від пункту (GPS зелений/червоний тощо) */
  opacity: 0.88;
  @media (max-width: 767px) {
    font-size: 11px;
  }
  @media (min-width: 768px) {
    font-size: 11.5px;
    line-height: 1.2;
  }
`;
