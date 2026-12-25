import styled from "styled-components";

// Кнопки дій графіка: стиль, цифри, тренд, повний екран, скріншот.
// aria-pressed="true" — увімкнений перемикач (суцільна блакитна заливка).
// Світла тема — білі, як чипи легенди («Температура», «Вітер»); темна — темне скло.
const chartBtnTheme = (dark) =>
  dark
    ? {
        bg: "rgba(8, 14, 22, 0.55)",
        border: "rgba(0, 190, 235, 0.45)",
        color: "#5fd4ff",
        hoverBg: "rgba(0, 190, 235, 0.18)",
        hoverBorder: "rgba(0, 190, 235, 0.95)",
        hoverColor: "#a6ecff",
        offColor: "rgba(95, 212, 255, 0.6)",
        glow: "rgba(0, 191, 255, 0.45)",
      }
    : {
        bg: "#ffffff",
        border: "rgba(0, 150, 210, 0.55)",
        color: "#0778b0",
        hoverBg: "#e8f6fd",
        hoverBorder: "#0aa0e0",
        hoverColor: "#05628f",
        offColor: "rgba(7, 120, 176, 0.55)",
        glow: "rgba(0, 150, 210, 0.3)",
      };

export const ChartActionBtn = styled.button`
  --btn-bg: ${(p) => chartBtnTheme(p.$isDarkMode).bg};
  --btn-border: ${(p) => chartBtnTheme(p.$isDarkMode).border};
  --btn-color: ${(p) => chartBtnTheme(p.$isDarkMode).color};
  --btn-hover-bg: ${(p) => chartBtnTheme(p.$isDarkMode).hoverBg};
  --btn-hover-border: ${(p) => chartBtnTheme(p.$isDarkMode).hoverBorder};
  --btn-hover-color: ${(p) => chartBtnTheme(p.$isDarkMode).hoverColor};
  --btn-off-color: ${(p) => chartBtnTheme(p.$isDarkMode).offColor};
  --btn-glow: ${(p) => chartBtnTheme(p.$isDarkMode).glow};

  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  /* Один рівень із кнопками легенди */
  box-sizing: border-box;
  height: 46px;
  min-width: 46px;
  padding: 0 5px;
  border: 1px solid var(--btn-border);
  border-radius: 3px;
  background: var(--btn-bg);
  color: var(--btn-color);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.3px;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease,
    box-shadow 0.15s ease, transform 0.1s ease;

  svg {
    width: 17px;
    height: 17px;
    max-width: none;
    flex: none;
  }

  &:hover {
    background: var(--btn-hover-bg);
    border-color: var(--btn-hover-border);
    color: var(--btn-hover-color);
  }

  &:active {
    transform: scale(0.94);
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px rgba(0, 191, 255, 0.9);
  }

  /* вимкнений перемикач — приглушений, щоб різниця з увімкненим була очевидна */
  &[aria-pressed="false"] {
    color: var(--btn-off-color);
  }

  &[aria-pressed="true"] {
    background: #00bfff;
    border-color: #00bfff;
    color: #04202b;
    box-shadow: 0 0 10px var(--btn-glow);
  }

  &[aria-pressed="true"]:hover {
    background: #3fd0ff;
    border-color: #3fd0ff;
  }

  /* Значок (або «123», тренд з числом) — рядок угорі, під ним підпис */
  .ico {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 3px;
    height: 17px;
    line-height: 1;
  }
  small {
    font-size: 9.5px;
    font-weight: 700;
    line-height: 1.1;
    letter-spacing: 0;
    white-space: nowrap;
  }
`;

const ModePillButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  border: ${(props) =>
    props.$active
      ? "1.5px solid #00f0ff"
      : props.$isDarkMode
        ? "1px solid rgba(255, 255, 255, 0.2)"
        : "1px solid rgba(0, 0, 0, 0.15)"};
  background: ${(props) =>
    props.$active
      ? props.$isDarkMode
        ? "linear-gradient(135deg, rgba(0, 240, 255, 0.25), rgba(138, 43, 226, 0.35))"
        : "linear-gradient(135deg, rgba(0, 200, 255, 0.2), rgba(138, 43, 226, 0.2))"
      : props.$isDarkMode
        ? "rgba(255, 255, 255, 0.05)"
        : "rgba(0, 0, 0, 0.04)"};
  color: ${(props) =>
    props.$active
      ? props.$isDarkMode
        ? "#00f0ff"
        : "#0066cc"
      : props.$isDarkMode
        ? "#bbb"
        : "#555"};
  transition: all 0.2s ease;
  &:hover {
    color: ${(props) => (props.$isDarkMode ? "#fff" : "#000")};
    border-color: #00f0ff;
    transform: translateY(-1px);
  }
`;

// Темне тло в обох темах: перемикачі лежать поверх фото, і без нього губляться
export const ViewToggleGroup = styled.div`
  display: inline-flex;
  align-items: stretch;
  background: rgba(10, 10, 18, 0.78);
  backdrop-filter: blur(6px);
  padding: 2px;
  gap: 2px;
  border: 1px solid rgba(255, 255, 255, 0.55);
  border-radius: 4px;

  @media (max-width: 480px) {
    padding: 1px;
    gap: 1px;
  }
`;

// Іконка, під нею підпис — як у кнопок графіка
export const ViewToggleButton = styled.button`
  background: ${(props) => (props.$active ? (props.$isDarkMode ? "#8a2be2" : "#7000df") : "transparent")};
  color: ${(props) => (props.$active ? "#ffffff" : "#e4e4e7")};
  border: none;
  height: 42px;
  min-width: 48px;
  box-sizing: border-box;
  padding: 0 5px;
  border-radius: 3px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  transition: all 0.2s ease;
  box-shadow: ${(props) => (props.$active ? "0 2px 8px rgba(138, 43, 226, 0.4)" : "none")};

  .ico {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    height: 18px;
    font-size: 12px;
    font-weight: 700;
    line-height: 1;
  }
  small {
    font-size: 9.5px;
    font-weight: 700;
    line-height: 1.1;
    white-space: nowrap;
  }

  @media (max-width: 480px) {
    height: 40px;
    min-width: 40px;
    padding: 0 3px;
    small {
      font-size: 9px;
    }
  }
`;
