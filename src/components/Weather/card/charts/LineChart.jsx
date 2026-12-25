import { lazy, Suspense } from "react";
import styled, { keyframes } from "styled-components";
import i18n from "../../../../i18n/i18n.js";

const LazyLineChart = lazy(() => import("../../WeatherLineChart.jsx"));
const chartSpin = keyframes`to { transform: rotate(360deg); }`;
/* Поки модуль графіків довантажується (перше відкриття, слабкий інтернет) — не порожнеча, а пояснення */
const ChartLoading = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  height: 100%;
  /* Графік широкий і прокручується — напис тримаємо у видимій лівій частині */
  max-width: 600px;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9);

  &::before {
    content: "";
    width: 22px;
    height: 22px;
    border-radius: 50%;
    border: 3px solid rgba(255, 255, 255, 0.35);
    border-top-color: var(--brand-ice);
    animation: ${chartSpin} 0.8s linear infinite;
  }
  @media (prefers-reduced-motion: reduce) {
    &::before {
      animation: none;
    }
  }
`;
export const Line = ({ showLoading = false, ...props }) => (
  <Suspense
    fallback={showLoading ? <ChartLoading role="status">{i18n.t("newsWeather.Weather.chartLoading")}</ChartLoading> : null}
  >
    <LazyLineChart {...props} />
  </Suspense>
);
