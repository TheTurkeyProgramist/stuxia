import { useState } from "react";
import styled from "styled-components";
import { usePrefValue, CITY_SIDEBAR_HIDDEN_KEY } from "../../utils/betaFeatures";

export const EmptyWeatherNote = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  margin: 12px auto;
  padding: 18px 16px;
  max-width: 440px;
  text-align: center;
  border-radius: 10px;
  border: 2px dashed rgba(0, 255, 229, 0.5);
  background: ${(props) => (props.$isDarkMode ? "rgba(0, 0, 0, 0.85)" : "rgba(255, 255, 255, 0.92)")};
  color: ${(props) => (props.$isDarkMode ? "#e6fffc" : "#111")};
  font-size: 14px;

  & > button {
    padding: 8px 14px;
    border-radius: 8px;
    border: 2px solid var(--brand-aqua);
    background: transparent;
    color: inherit;
    font-weight: bold;
    cursor: pointer;
  }
`;

/* z-index: над каруселлю (1800), але під фіксованою шапкою сайту (1900),
   інакше при прокрутці «Погода» налазить на шапку */
const WeatherTitleRow = styled.div`
  position: relative;
  z-index: 1850;
  display: flex;
  justify-content: flex-end;
  align-items: stretch;
  gap: 8px;
  margin-bottom: 4px;
  & > * {
    margin-left: 0 !important;
    margin-bottom: 0 !important;
    width: auto;
  }

  @media (max-width: 767px) {
    display: none;
  }
  @media (min-width: 768px) {
    ${(props) => props.$inSidebar && "display: none;"}
  }
`;

/* Окремий ряд заголовка: з 768px «Погода» завжди стоїть угорі лівої панелі міст (якщо її
   не сховано); на телефоні окремого ряду немає, щоб погода була вище: «Погода» стоїть
   лише в ряду з пошуком, коли карток кілька */
// Скільки карток було минулого разу: поки збережені картки ще вантажаться,
// окремий заголовок «Погода» не з'являється на кілька секунд, щоб потім стрибнути в панель
export const WEATHER_CARDS_COUNT_HINT_KEY = "weather_cards_count_hint";
const readCardsCountHint = () => {
  try {
    return Number(localStorage.getItem(WEATHER_CARDS_COUNT_HINT_KEY)) || 0;
  } catch {
    return 0;
  }
};

export const WeatherTitleRowSlot = ({ cardsCount, cardsHydrated, children }) => {
  const isSidebarHidden = usePrefValue(CITY_SIDEBAR_HIDDEN_KEY, "false") === "true";
  const [countHint] = useState(readCardsCountHint);
  const count = cardsHydrated ? cardsCount : Math.max(cardsCount, countHint);
  return (
    <WeatherTitleRow $inSearchRow={count > 1} $inSidebar={!isSidebarHidden}>
      {children}
    </WeatherTitleRow>
  );
};

/* Іконка над підписом (телефон), від планшета — зліва від тексту */
export const WeatherTitleContent = styled.span`
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  white-space: nowrap;

  & > svg {
    font-size: 18px;
    color: var(--brand-amber);
  }

  @media (min-width: 768px) {
    flex-direction: row;
    gap: 7px;

    & > svg {
      font-size: 22px;
    }
  }
`;
