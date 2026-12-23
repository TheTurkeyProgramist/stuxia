// Те, що видно на місці карти, поки вантажиться її код: знімок карти, назва й бічна панель-заготовка.
// Окремий маленький файл — сам ClimateMap.jsx вантажиться ліниво (App.jsx, LazyClimateMap).
import styled, { keyframes } from "styled-components";
import { useTranslation } from "react-i18next";
import { FaMapLocationDot } from "react-icons/fa6";
import preview from "../../media/third-party/services/ventusky-map.webp";

// Розміри — як у MapLayout і MapWrapper (ClimateMap.jsx), щоб поява карти нічого не зсувала
const Layout = styled.div`
  position: relative;
  z-index: 1; /* липкий фон головної малюється поверх непозиційованих блоків */
  display: grid;
  grid-template-columns: minmax(0, 1fr) clamp(143px, 16.5%, 195px);
  gap: 5px;
  width: 100%;
  max-width: 1200px;
  min-height: 560px;
  margin: 0 auto;

  /* Телефон: шапка, мапа й ряд джерел під нею — разом 526px, бічної панелі немає */
  @media (max-width: 767.98px) {
    grid-template-columns: minmax(0, 1fr);
    min-height: 526px;
  }
`;

const Preview = styled.div`
  position: relative;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: #1b1c1f;

  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 0.45;
  }
`;

const Label = styled.div`
  position: relative;
  display: grid;
  justify-items: center;
  gap: 8px;
  max-width: calc(100% - 32px);
  padding: 16px 24px;
  border-radius: 12px;
  background: rgba(0, 0, 0, 0.72);
  color: #fff;
  font-size: 16px;
  text-align: center;

  svg {
    font-size: 30px;
    color: #7ff3e6;
  }
`;

const slide = keyframes`
  from { transform: translateX(-100%); }
  to { transform: translateX(250%); }
`;

const Bar = styled.span`
  display: block;
  width: 160px;
  max-width: 100%;
  height: 4px;
  overflow: hidden;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.2);

  &::after {
    content: "";
    display: block;
    width: 40%;
    height: 100%;
    border-radius: 2px;
    background: #7ff3e6;
    animation: ${slide} 1.3s ease-in-out infinite;
  }
  @media (prefers-reduced-motion: reduce) {
    &::after { animation: none; }
  }
  html[data-animations-off] &::after {
    animation: none;
  }
`;

const Side = styled.div`
  display: grid;
  align-content: start;
  gap: 8px;
  overflow: hidden;
  padding: 8px;
  border-radius: 8px;
  background: ${(p) => (p.$dark ? "#1b1c1f" : "#f6f7f9")};
  border: 1px solid ${(p) => (p.$dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)")};

  span {
    height: 96px;
    border-radius: 10px;
    background: ${(p) => (p.$dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)")};
  }

  @media (max-width: 767.98px) {
    display: none;
  }
`;

export default function MapPlaceholder({ ref, isDarkMode }) {
  const { t } = useTranslation();
  return (
    <Layout ref={ref} role="status">
      <Preview>
        <img src={preview} alt="" loading="lazy" decoding="async" />
        <Label>
          <FaMapLocationDot aria-hidden="true" />
          <strong>{t("climateMap.title")}</strong>
          <span>{t("climateMap.loading")}</span>
          <Bar aria-hidden="true" />
        </Label>
      </Preview>
      <Side $dark={isDarkMode} aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => <span key={n} />)}
      </Side>
    </Layout>
  );
}
