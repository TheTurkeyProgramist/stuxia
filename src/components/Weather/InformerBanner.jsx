import styled from "styled-components";
import { FaBolt, FaNpm, FaCloudSun, FaTemperatureHalf } from "react-icons/fa6";
import { openInformer, informerLabels } from "../../utils/informerEvents.js";

// Банер унизу головної (як у Синоптика): «Погодний інформер» + два способи підключення.
// Сам конструктор — у модалці (Modals/InformerModal.jsx).

const Banner = styled.div`
  position: relative;
  z-index: 1; /* липкий фон головної малюється поверх непозиційованих блоків */
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px 18px;
  padding: 10px 16px;
  border-radius: 14px;
  font-family: var(--font-family);
  color: ${(p) => (p.$isDarkMode ? "#fff" : "#111")};
  background: ${(p) =>
    p.$sticky
      ? p.$isDarkMode ? "rgba(0, 0, 0, 0.6)" : "rgba(255, 255, 255, 0.6)"
      : p.$isDarkMode ? "rgba(0, 0, 0, 0.85)" : "rgba(255, 255, 255, 0.92)"};
  backdrop-filter: ${(p) => (p.$sticky ? "blur(14px)" : "none")};
  -webkit-backdrop-filter: ${(p) => (p.$sticky ? "blur(14px)" : "none")};
  border: 2px solid ${(p) => (p.$isDarkMode ? "rgba(0, 255, 229, 0.45)" : "rgba(0, 0, 0, 0.18)")};

  /* Телефон: стовпчик — заголовок з іконкою, текст, дві кнопки поруч на всю ширину */
  @media (max-width: 560px) {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
    padding: 12px 14px;
  }
`;

// Іконка й заголовок — один рядок
const Head = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
`;

const Art = styled.div`
  position: relative;
  width: 52px;
  height: 44px;
  flex: none;

  .sun {
    position: absolute;
    right: 0;
    top: 0;
    font-size: 40px;
    color: #ffc933;
  }
  .therm {
    position: absolute;
    left: 0;
    bottom: 0;
    font-size: 24px;
    color: #ff5a5a;
  }
`;

const Title = styled.h3`
  margin: 0;
  font-size: 18px;
  font-weight: 800;
  line-height: 1.15;
  color: var(--brand-aqua);
  ${(p) => !p.$isDarkMode && "color: #007a70;"}
`;

const Text = styled.p`
  margin: 0;
  flex: 1 1 220px;
  font-size: 14px;
  opacity: 0.85;

  @media (max-width: 560px) {
    flex: none;
    font-size: 13.5px;
    line-height: 1.4;
  }
`;

const Buttons = styled.div`
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-left: auto;

  @media (max-width: 560px) {
    flex-wrap: nowrap;
    margin-left: 0;

    & > button {
      flex: 1 1 0;
      min-width: 0;
      justify-content: center;
      padding: 8px 10px;
      font-size: 13.5px;
      white-space: nowrap;
    }
  }
`;

const Btn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  padding: 8px 16px;
  border-radius: 999px;
  cursor: pointer;
  border: 2px solid var(--brand-aqua);
  color: ${(p) => (p.$primary ? "#001014" : "inherit")};
  background: ${(p) => (p.$primary ? "#00ffe5" : "transparent")};
  transition: background 0.15s ease, color 0.15s ease;

  &:hover {
    background: ${(p) => (p.$primary ? "#6ffff0" : "rgba(0, 255, 229, 0.15)")};
  }
  & > svg {
    flex: none;
    font-size: 16px;
  }
`;

const InformerBanner = ({ isDarkMode = true, isStickyBgMode = false }) => {
  const t = informerLabels();
  return (
    <Banner $isDarkMode={isDarkMode} $sticky={isStickyBgMode} role="region" aria-label={t.title}>
      <Head>
        <Art aria-hidden="true">
          <FaCloudSun className="sun" />
          <FaTemperatureHalf className="therm" />
        </Art>
        <Title $isDarkMode={isDarkMode}>{t.title}</Title>
      </Head>
      <Text>{t.text}</Text>
      <Buttons>
        <Btn type="button" $primary onClick={() => openInformer("script")}>
          <FaBolt aria-hidden="true" />
          {t.fast}
        </Btn>
        <Btn type="button" onClick={() => openInformer("react")}>
          <FaNpm aria-hidden="true" />
          {t.npm}
        </Btn>
      </Buttons>
    </Banner>
  );
};

export default InformerBanner;
