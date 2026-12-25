import { useState, useEffect } from "react";
import styled, { keyframes } from "styled-components";
import { TbCloudOff } from "react-icons/tb";
import i18n from "../../i18n/i18n.js";

/* Заглушка картки, поки перший прогноз ще не прийшов. Висота — як у справжньої картки
   (card/styles/cardLayoutStyles.js: MainBannerArea / DesktopLayoutWrapper + рамка WeatherCard), інакше картка
   з'являлась пізніше й штовхала кліматичну карту вниз (зсув макета, CLS) */
const weatherSkeletonPulse = keyframes`
  0%, 100% { opacity: 0.55; }
  50% { opacity: 1; }
`;

const WeatherCardSkeletonBox = styled.div`
  box-sizing: border-box;
  width: 100%;
  /* Телефон: MainBannerArea 380px + поля WeatherCard 2×3px + рамка 2×1.5px = 389px.
     Змінюєш висоту картки на телефоні — зміни й тут, інакше екран стрибає після завантаження */
  height: 389px;
  border-radius: 5px;
  border: 1.5px solid #004cff;
  background: ${(props) => (props.$isDarkMode ? "#0000009e" : "#f5f5f5aa")};
  animation: ${weatherSkeletonPulse} 1.6s ease-in-out infinite;

  @media (min-width: 768px) {
    height: 573px;
    border-radius: 8px;
  }
  @media (min-width: 1024px) {
    height: 598px;
  }
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
  html[data-animations-off] & {
    animation: none;
  }
`;

// Прогноз не прийшов за цей час (або немає мережі) — замість порожньої рамки показуємо помилку з кнопкою
const WEATHER_SKELETON_MAX_MS = 10000;

const WeatherCardErrorBox = styled(WeatherCardSkeletonBox)`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 16px;
  text-align: center;
  animation: none;
  color: ${(props) => (props.$isDarkMode ? "#e5e7eb" : "#1f2937")};

  svg {
    font-size: 40px;
    color: #94a3b8;
  }
  strong {
    font-size: 17px;
  }
  span {
    font-size: 14px;
    opacity: 0.75;
  }
  button {
    margin-top: 6px;
    padding: 8px 18px;
    border-radius: 8px;
    border: 1.5px solid #004cff;
    background: transparent;
    color: inherit;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }
  button:hover {
    background: #004cff33;
  }
`;

// onRetry є лише в заглушці першого завантаження; у Suspense-запасі (картка вже є) помилки не буде
export const WeatherCardSkeleton = ({ isDarkMode, onRetry }) => {
  const [isExpired, setIsExpired] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [offline, setOffline] = useState(
    () => typeof navigator !== "undefined" && navigator.onLine === false,
  );
  useEffect(() => {
    if (!onRetry) return undefined;
    const timer = setTimeout(() => setIsExpired(true), WEATHER_SKELETON_MAX_MS);
    return () => clearTimeout(timer);
  }, [attempt, onRetry]);
  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);
  if (onRetry && (isExpired || offline)) {
    return (
      <WeatherCardErrorBox $isDarkMode={isDarkMode} role="alert">
        <TbCloudOff aria-hidden="true" />
        <strong>{i18n.t("newsWeather.QuickWeather.neVdalosiaZavantazhytyPohodu")}</strong>
        <span>
          {offline
            ? i18n.t("newsWeather.QuickWeather.nemaieZiednanniaZInternetom")
            : i18n.t("newsWeather.QuickWeather.servisProhnozuNeVidpovidaie")}
        </span>
        <button
          type="button"
          onClick={() => {
            setIsExpired(false);
            setOffline(typeof navigator !== "undefined" && navigator.onLine === false);
            setAttempt((n) => n + 1);
            onRetry();
          }}
        >
          {i18n.t("newsWeather.QuickWeather.sprobuvatyShche")}
        </button>
      </WeatherCardErrorBox>
    );
  }
  return (
    <WeatherCardSkeletonBox
      $isDarkMode={isDarkMode}
      role="status"
      aria-label={i18n.t("ui.App.zavantazhuiemoProhnozPohody")}
    />
  );
};
