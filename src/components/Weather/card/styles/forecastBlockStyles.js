import styled, { css } from "styled-components";
import { ICON_HALO_FILTER } from "../../WeatherConditionIcon.jsx";

/* Плитки блокового режиму (годинний / 16 днів) */
export const BlockStatGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 3px;
  /* Телефон: непарна остання плитка (напр. «Хмари») — на всю ширину, без порожньої клітинки */
  @media (max-width: 767px) {
    & > :last-child:nth-child(odd) {
      grid-column: 1 / -1;
    }
  }
  /* Планшет і комп'ютер: плитки по 4 в ряд; неповний останній ряд розтягується на всю ширину */
  @media (min-width: 768px) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    & > :last-child:nth-child(4n + 1) {
      grid-column: 1 / -1;
    }
    & > :nth-last-child(2):nth-child(4n + 1),
    & > :last-child:nth-child(4n + 2) {
      grid-column: span 2;
    }
    & > :last-child:nth-child(4n + 3) {
      grid-column: span 2;
    }
  }
  /* Телефон, день на всю ширину: плитки по 3 в ряд (сітка з 6 частин). Неповний останній ряд
     без порожнечі: одна плитка — на всю ширину, дві — по половині */
  ${(p) =>
    p.$three &&
    css`
      @media (max-width: 767px) {
        && {
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 5px;
        }
        && > * {
          grid-column: span 2;
        }
        && > :last-child:nth-child(3n + 1) {
          grid-column: 1 / -1;
        }
        && > :nth-last-child(2):nth-child(3n + 1),
        && > :last-child:nth-child(3n + 2) {
          grid-column: span 3;
        }
      }
    `}
`;
export const BlockStatTile = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  min-width: 0;
  min-height: 44px;
  padding: 3px 3px;
  box-sizing: border-box;
  text-align: center;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  /* Телефон: м’яко заокруглені, як половинки «День / Ніч» */
  @media (max-width: 767px) {
    border-radius: 8px;
  }
  svg {
    font-size: 19px;
    flex-shrink: 0;
    margin-bottom: 1px;
  }
  /* Телефон: плитка нижча — маленька іконка в одному рядку з підписом, значення під ними.
     Так картка дня (12 плиток у 2 стовпчики) коротша майже на третину */
  /* Рядок, що переноситься, а не сітка з центруванням: ширший за плитку вміст іде лише вправо
     (і обрізається), а не вилазить за лівий край, як було з justify-content: center */
  @media (max-width: 767px) {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    align-content: center;
    justify-content: flex-start;
    gap: 0 3px;
    min-height: 0;
    padding: 5px 6px;
    text-align: left;
    overflow: hidden;
    svg {
      font-size: 14px;
      margin-bottom: 0;
    }
    & > :first-child {
      flex: 0 0 auto;
      display: inline-flex;
    }
    /* Підпис — поруч з іконкою, переноситься словами */
    & > :nth-child(2) {
      flex: 1 1 0;
      min-width: 0;
    }
    /* Значення й допис (напрям, пориви) — на всю ширину плитки */
    & > :nth-child(n + 3) {
      flex: 0 0 100%;
      min-width: 0;
    }
  }
  /* Світла тема: темний ореол навколо іконки (перший дочірній) — бліді кольори
     (сніг, хмарність, видимість) інакше зливаються з білим фоном */
  & > :first-child {
    filter: ${(p) => (p.$halo ? ICON_HALO_FILTER : "none")};
  }
`;
export const BlockStatLabel = styled.div`
  font-size: 10px;
  line-height: 1.15;
  opacity: 0.75;
  /* Слово, довше за вузьку плитку («Ймовірність»), переноситься, а не обрізається краєм */
  overflow-wrap: break-word;
`;
export const BlockStatValue = styled.div`
  font-size: 13px;
  font-weight: 700;
  line-height: 1.2;
  overflow-wrap: anywhere;
  /* 4 плитки в ряд — значення трохи менші, щоб вміщались */
  @media (min-width: 768px) {
    font-size: 12px;
  }
  /* Телефон: значення — головне в плитці, трохи більше й з відступом від підпису */
  @media (max-width: 767px) {
    font-size: 14px;
    margin-top: 1px;
  }
`;

/* Годинна картка 2×2: 8 плиток у два ряди по 4, значок — у кольоровому кружечку */
export const CompactHourStats = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
`;
export const CompactHourTile = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  min-width: 0;
  padding: 3px 2px;
  text-align: center;
  border-radius: 10px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--tint) 13%, transparent), rgba(127, 127, 127, 0.08));
  border: 1px solid color-mix(in srgb, var(--tint) 22%, transparent);

  .badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    /* Темна підкладка в обох темах — бліді значки (сніг, випаровування) видно й на білому */
    background: ${(p) => (p.$isDarkMode ? "color-mix(in srgb, var(--tint) 22%, transparent)" : "#1d2438")};
    box-shadow: 0 0 8px color-mix(in srgb, var(--tint) 35%, transparent);
  }
  .badge svg {
    font-size: 14px;
  }
  .label {
    max-width: 100%;
    font-size: 9.5px;
    line-height: 1.1;
    opacity: 0.72;
    /* Довге слово («Випаровування») у вузькій плитці переноситься, а не обрізається */
    overflow-wrap: anywhere;
    hyphens: auto;
  }
  .value {
    font-size: 13px;
    font-weight: 800;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }
`;

// Панель гортання блоків 16 днів: ‹ 15.11 – 16.11 · 1 з 8 ›
export const DailyPager = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
  font-weight: 700;
  color: ${(p) => (p.$isDarkMode ? "#fff" : "#1a1a1a")};

  small {
    font-weight: 500;
    opacity: 0.7;
  }

  /* Підпис пари днів — кнопка-список (невидимий select поверх) */
  .jump {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 3px;
    min-width: 0;
    padding: 4px 8px;
    border-radius: 8px;
    cursor: pointer;
    transition: background 0.15s ease;
    > svg {
      flex-shrink: 0;
      font-size: 16px;
      opacity: 0.8;
    }
    /* Дати — цілим рядком, без трикрапки; «1 з 8» на телефоні — дрібно другим рядком */
    > span {
      min-width: 0;
      white-space: nowrap;
      text-align: center;
      line-height: 1.15;
    }
    @media (max-width: 420px) {
      padding: 2px 4px;
      font-size: 12px;
      > span small {
        display: block;
        font-size: 10px;
      }
      .pager-dot {
        display: none;
      }
    }
    /* Місячний прогноз: поруч суцільна панель кнопок, тож «1 з 14» — другим рядком і на ПК */
    ${(p) => p.$stacked && `
      > span small { display: block; font-size: 10px; }
      .pager-dot { display: none; }
    `}
    /* На телефоні панель темна в обох темах — і дата має бути світла */
    ${(p) => p.$onDark && "color: #fff;"}
    &:hover {
      background: ${(p) => (p.$isDarkMode ? "rgba(138, 43, 226, 0.3)" : "rgba(138, 43, 226, 0.12)")};
    }
    &:focus-within {
      outline: 2px solid #a970ff;
      outline-offset: 1px;
    }
    select {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      opacity: 0;
      cursor: pointer;
      font-size: 14px;
      /* Випадний список — під тему. Колір і фон задаємо ЯВНО і для select, і для option:
         інакше пункти успадковують білий текст панелі й зливаються з білим списком */
      color-scheme: ${(p) => (p.$isDarkMode ? "dark" : "light")};
      color: ${(p) => (p.$isDarkMode ? "#ffffff" : "#1a1a1a")};
      background: ${(p) => (p.$isDarkMode ? "#1e1e2a" : "#ffffff")};
    }
    option {
      color: ${(p) => (p.$isDarkMode ? "#ffffff" : "#1a1a1a")};
      background: ${(p) => (p.$isDarkMode ? "#1e1e2a" : "#ffffff")};
      font-weight: 600;
    }
    option:checked {
      color: #ffffff;
      background: #8a2be2;
    }
  }

  button {
    display: inline-grid;
    place-items: center;
    width: 34px;
    height: 30px;
    border-radius: 8px;
    border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255, 255, 255, 0.25)" : "rgba(0, 0, 0, 0.15)")};
    background: ${(p) => (p.$isDarkMode ? "rgba(20, 20, 28, 0.85)" : "rgba(255, 255, 255, 0.95)")};
    color: inherit;
    font-size: 20px;
    cursor: pointer;
    transition: border-color 0.15s ease, background 0.15s ease;

    &:hover:not(:disabled) {
      border-color: #a970ff;
      background: ${(p) => (p.$isDarkMode ? "rgba(138, 43, 226, 0.3)" : "rgba(138, 43, 226, 0.12)")};
    }
    &:focus-visible {
      outline: 2px solid #a970ff;
      outline-offset: 1px;
    }
    &:disabled {
      opacity: 0.35;
      cursor: default;
    }
    /* Телефон: кнопки ‹ Вчора / › без рамки */
    @media (max-width: 767px) {
      border: none;
    }
    svg {
      max-width: none;
    }
    @media (max-width: 420px) {
      width: 28px;
      height: 28px;
      font-size: 18px;
    }
    /* «‹ Вчора» — кнопка з підписом */
    &.wide {
      @media (max-width: 420px) {
        padding: 0 6px 0 2px;
        font-size: 12px;
      }
      display: inline-flex;
      align-items: center;
      gap: 2px;
      width: auto;
      padding: 0 10px 0 4px;
      font-size: 13px;
      font-weight: 700;
      svg {
        font-size: 20px;
      }
    }
  }
`;
