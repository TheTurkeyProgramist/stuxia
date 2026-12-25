import styled, { css } from "styled-components";
import { ViewToggleGroup, ViewToggleButton } from "./chartButtonStyles.js";

/* Перемикачі над 16/28 днями («Вчора», «28 днів», Графіки…Рядки).
   Один суцільний блок на всіх екранах — без проміжків і заокруглень, рамки впритул.
   Телефон — на всю ширину; дуже вузький (320) — два повні ряди */
export const DailyViewsStrip = styled.div`
  display: flex;
  align-items: stretch;
  ${ViewToggleGroup},
  ${ViewToggleButton} {
    border-radius: 0;
  }
  /* Сусідні рамки зливаються в одну лінію, а не подвоюються */
  & > * + * {
    margin-left: -1px;
  }
  @media (max-width: 767px) {
    /* На всю ширину, а кнопки стискаються й ділять її: 8 кнопок не вилазять за лівий край */
    width: 100%;
    min-width: 0;
    /* Групи (і обгортки-підказки навколо них) ростуть за кількістю вмісту */
    & > * {
      flex: 1 1 auto;
      min-width: 0;
    }
    & > * > ${ViewToggleGroup} {
      flex: 1 1 auto;
      min-width: 0;
    }
    ${ViewToggleGroup} {
      padding: 1px;
      gap: 1px;
    }
    ${ViewToggleButton} {
      flex: 1 1 auto;
      min-width: 0;
      padding: 0 1px;
    }
    ${ViewToggleButton} small {
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      font-size: 8.5px;
    }
  }
  /* «Вчора · 28 · Свята · Показники» вгорі, «Графіки…Рядки» під ними — обидва ряди на всю ширину */
  @media (max-width: 359px) {
    flex-wrap: wrap;
    & > * {
      flex: 1 1 0;
    }
    & > *:last-child {
      flex: 1 1 100%;
      margin: -1px 0 0;
    }
    ${ViewToggleGroup} > ${ViewToggleButton} {
      flex: 1 1 0;
    }
    ${ViewToggleButton} small {
      font-size: 9.5px;
    }
  }
`;

/* Панель над годинним прогнозом. Телефон: вибір дня, гортання годин і перемикач вигляду — в одному рядку */
export const HourlyToolbar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 6px;
  flex-shrink: 0;

  /* ПК, «Графіки»: зліва все тече рядом — день, «Температура / Вітер», кнопки графіка, компас;
     що не влізло, переходить на другий ряд. Режими завжди праворуч угорі */
  &.with-chart-head {
    flex-wrap: nowrap;
    align-items: flex-start;
  }
  .hourly-left {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px;
    flex: 1 1 0;
    min-width: 0;
  }
  /* Обгортки груп «розчиняються», щоб переносилась кожна кнопка окремо, а не вся група */
  .hourly-left > .hourly-chart-tools,
  .hourly-left > .hourly-chart-tools > div,
  .hourly-left > div:has(> span select) {
    display: contents !important;
  }
  /* Кнопки розтягуються й заповнюють ряд без порожнечі. Кожна кнопка загорнута в span підказки,
     тому тягнемо і span, і кнопку всередині */
  .hourly-left > div,
  .hourly-left > div > span,
  .hourly-left > .hourly-chart-tools > div > span {
    flex: 1 1 auto;
    /* Якщо кнопка все ж перенеслась, вона не стає смугою на весь ряд */
    max-width: 170px;
  }
  .hourly-left > .hourly-chart-tools > div > span > button {
    min-width: 40px;
    padding: 0 3px;
  }
  /* Довга назва показника («Сніговий покрив») — у два рядки, а не широкою кнопкою */
  .hourly-left > div > span select {
    max-width: 108px;
    white-space: normal;
    line-height: 1.1;
    text-align: center;
  }
  .hourly-left > div > span > button,
  .hourly-left > .hourly-chart-tools > div > span > button {
    flex: 1 1 auto;
    justify-content: center;
  }

  .hourly-pager {
    flex: 1 1 220px;
    min-width: 0;
  }
  /* «Показники» й режими — один суцільний блок, як у місячному прогнозі */
  .hourly-views > div,
  .hourly-views button {
    border-radius: 0;
  }
  .hourly-views > * + * {
    margin-left: -1px;
  }

  @media (max-width: 767px) {
    /* Без проміжків: вибір дня, гортання й перемикач вигляду — один суцільний блок,
       і впритул до вмісту під ним (список, вибір показників) */
    gap: 0;
    margin-bottom: 0;
    align-items: stretch;

    /* Усе в ОДНОМУ ряду без скорочень: день (за шириною тексту) | гортання годин | режими з підписами.
       Ряд не переноситься: гортання бере решту місця, а тісно — години стають у два рядки */
    flex-wrap: nowrap;
    > select {
      order: 0;
      flex: 0 0 auto;
      width: auto;
      min-width: 0;
      max-width: none;
      height: auto;
      min-height: 36px;
      padding-right: 22px;
      /* Текст «Сьогодні» трохи вище центру — на рівні іконок сусідніх кнопок */
      padding-bottom: 4px;
      background-position: right 6px center;
    }
    .hourly-views {
      order: 2;
      flex: 0 0 auto;
      margin-left: 0 !important;
    }
    .hourly-views button {
      min-width: 38px;
      padding: 0 2px;
    }
    .hourly-pager .jump {
      padding: 2px;
    }
    .hourly-pager .jump > span {
      white-space: nowrap;
      font-size: 12px;
      line-height: 1.1;
    }
    /* Стрілки ‹ › опущені в нижній рядок — обабіч «1 з 6»; години вгорі на всю ширину, в один рядок */
    .hourly-pager > div {
      display: grid;
      /* Точні висоти рядків: години (12px) і «1 з 6» (10px) — стрілки рівно в нижньому, не налазять на години */
      grid-template-columns: 22px minmax(0, 1fr) 22px;
      grid-template-rows: 16px 14px;
      align-content: center;
    }
    .hourly-pager > div > .jump {
      grid-column: 1 / -1;
      grid-row: 1 / 3;
      justify-content: center;
      padding: 0;
    }
    .hourly-pager > div > .jump > span {
      line-height: 16px;
    }
    .hourly-pager > div > .jump > span small {
      line-height: 14px;
    }
    .hourly-pager > div > button {
      grid-row: 2;
      align-self: stretch;
      width: 22px;
      height: 14px;
      font-size: 14px;
      position: relative;
      z-index: 1;
    }
    .hourly-pager > div > button:first-child {
      grid-column: 1;
    }
    .hourly-pager > div > button:last-child {
      grid-column: 3;
    }
    .hourly-pager .jump > span small {
      display: block;
      font-size: 10px;
    }
    .hourly-pager .pager-dot {
      display: none;
    }
    .hourly-pager {
      order: 1;
      flex: 1 1 0;
      min-width: 0;
      display: flex;
      flex-direction: column;
      justify-content: center;
      background: ${(p) => (p.$isDarkMode ? "rgba(10, 10, 18, 0.85)" : "rgba(255, 255, 255, 0.92)")};
    }
    .hourly-pager > div {
      gap: 0;
    }
    .hourly-pager button {
      width: 20px;
      height: 40px;
      flex-shrink: 0;
      padding: 0;
      border: none;
      background: transparent;
    }
    .hourly-pager button:disabled {
      opacity: 0.35;
    }
    .hourly-pager .jump {
      padding: 0;
    }
    /* Стрілочка списку не влазить — список відкривається натиском на самі години */
    .hourly-pager .jump > svg {
      display: none;
    }
    .hourly-views button {
      min-width: 40px;
      padding: 0 2px;
    }
    /* Суцільна смуга: вибір дня, «Показники» й режими впритул, без заокруглень */
    > select,
    .hourly-views > div,
    .hourly-views button {
      border-radius: 0;
    }
    /* Без гортання (Графіки / Рядки): вибір дня й перемикачі в ОДНОМУ рядку, склеєні між собою */
    ${(p) =>
      p.$inline &&
      `
      flex-wrap: nowrap;
      align-items: stretch;
      gap: 0;
      > select {
        flex: 1 1 auto;
        height: auto;
      }
      .hourly-views {
        flex: 0 0 auto;
        gap: 0 !important;
      }
      /* Підписи режимів («Графіки», «Блоки», «Рядки») лишаються й на телефоні */
      .hourly-views button {
        min-width: 36px;
      }
    `}
    /* «Блоки» (є «Показники»): 2 ряди — угорі день · Показники · режими, внизу гортання годин
       на всю ширину, стрілки ‹ › знову обабіч годин */
    ${(p) =>
      !p.$inline &&
      `
      flex-wrap: wrap;
      > select {
        flex: 1 1 auto;
      }
      .hourly-views {
        order: 1;
        gap: 0 !important;
      }
      .hourly-pager {
        order: 2;
        flex: 1 0 100%;
      }
      .hourly-pager > div {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .hourly-pager > div > button {
        width: 36px;
        height: 34px;
        font-size: 20px;
      }
    `}
    /* Блоки годин: вибір дня й гортання липнуть зверху, коли картки годин прокручено вниз */
    ${(p) =>
      p.$sticky &&
      css`
        position: sticky;
        top: 0;
        z-index: 5;
        background: ${p.$isDarkMode ? "rgba(10, 10, 18, 0.92)" : "rgba(255, 255, 255, 0.95)"};
      `}
  }
`;

// Вибір дня погодинного прогнозу — у парі з перемикачем вигляду (та сама висота й акцент)
export const DaySelect = styled.select`
  flex: 1 1 150px;
  min-width: 0;
  max-width: 240px;
  height: 33px;
  box-sizing: border-box;
  padding: 0 6px 0 3px;
  border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255, 255, 255, 0.25)" : "rgba(0, 0, 0, 0.2)")};
  background-color: ${(p) => (p.$isDarkMode ? "rgba(20, 20, 28, 0.85)" : "rgba(255, 255, 255, 0.92)")};
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23a970ff' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 10px center;
  color: ${(p) => (p.$isDarkMode ? "#fff" : "#111")};
  font-size: 13px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
  appearance: none;
  -webkit-appearance: none;
  outline: none;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    border-color: #a970ff;
  }
  &:focus-visible {
    border-color: #8a2be2;
    box-shadow: 0 0 0 2px rgba(138, 43, 226, 0.35);
  }
  option {
    color: #000;
    background: #fff;
  }

  /* Планшет/ПК: та сама висота, що в перемикача «Графіки / Блоки / Рядки»
     (кнопка 42px + поля 2×2px + рамка 2×1px) і вирівняно по верху ряду */
  @media (min-width: 768px) {
    height: 48px;
    font-size: 14px;
    padding-left: 8px;
    padding-right: 26px;
  }
`;

/* Планшет/ПК: вибір дня як сусідні кнопки — значок календаря вгорі, назва дня під ним.
   Значок лежить поверх нативного списку (у <select> свого значка не вставиш) і не ловить кліки */
export const DaySelectWrap = styled.div`
  position: relative;
  flex: 0 0 auto;
  min-width: 0;

  /* Значок календаря вгорі по центру тексту (текст і стрілка — у нижньому рядку) */
  .day-ico {
    position: absolute;
    top: 6px;
    left: 8px;
    right: 26px;
    display: flex;
    justify-content: center;
    font-size: 16px;
    line-height: 1;
    color: #a970ff;
    pointer-events: none;
  }

  /* Як кнопка «Вітер»: кольорова рамка, фон під тему, жирний підпис і стрілка ∨ поруч.
     Текст — під тему: вдень чорний, вночі білий (не фіолетовий) */
  > select {
    width: 100%;
    max-width: none;
    flex: none;
    height: 46px;
    /* Ширина — за текстом вибраного дня, а не за найдовшим у списку */
    field-sizing: content;
    min-width: 70px;
    padding: 20px 26px 0 8px;
    border: 1px solid #a970ff;
    border-radius: 3px;
    background-color: ${(p) => (p.$isDarkMode ? "#222" : "#fff")};
    color: ${(p) => (p.$isDarkMode ? "#ffffff" : "#111111")};
    text-align: center;
    text-align-last: center;
    font-size: 11px;
    font-weight: 700;
    /* Більша стрілка, опущена на рівень тексту */
    background-image: url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2724%27 height=%2724%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23a970ff%27 stroke-width=%273%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpolyline points=%276 9 12 15 18 9%27/%3E%3C/svg%3E");
    background-size: 16px 16px;
    background-position: right 6px top 25px;
  }
  > select:hover {
    border-color: #c59bff;
  }
`;

/* Чекбокс-«пігулка» (напр. «Показати вчора») — висота й акцент як у вибору дня та перемикача вигляду */
const PillCheckbox = styled.label`
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  box-sizing: border-box;
  padding: 0 12px 0 8px;
  border: 1px solid
    ${(p) => (p.$checked ? "#a970ff" : p.$isDarkMode ? "rgba(255, 255, 255, 0.25)" : "rgba(0, 0, 0, 0.2)")};
  background: ${(p) =>
    p.$checked
      ? "linear-gradient(135deg, rgba(138, 43, 226, 0.35), rgba(138, 43, 226, 0.12))"
      : p.$isDarkMode
        ? "rgba(20, 20, 28, 0.85)"
        : "rgba(255, 255, 255, 0.92)"};
  color: ${(p) => (p.$isDarkMode ? "#fff" : "#111")};
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
  transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    border-color: #a970ff;
  }
  &:focus-within {
    box-shadow: 0 0 0 2px rgba(138, 43, 226, 0.35);
  }

  /* Справжній чекбокс — невидимий, але доступний з клавіатури */
  input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
    pointer-events: none;
  }

  .box {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    border-radius: 5px;
    border: 2px solid ${(p) => (p.$checked ? "#a970ff" : "rgba(160, 160, 160, 0.8)")};
    background: ${(p) => (p.$checked ? "#8a2be2" : "transparent")};
    transition: background 0.2s ease, border-color 0.2s ease;
  }
  .box svg {
    width: 12px;
    height: 12px;
    fill: none;
    stroke: #fff;
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 16;
    stroke-dashoffset: ${(p) => (p.$checked ? 0 : 16)};
    transition: stroke-dashoffset 0.25s ease;
  }
`;
