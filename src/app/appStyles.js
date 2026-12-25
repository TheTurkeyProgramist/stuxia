import styled, { keyframes, css, createGlobalStyle } from "styled-components";

export const GlobalFilterLock = createGlobalStyle`
  ${(props) =>
    props.$locked &&
    css`
      html,
      body,
      #root,
      .App {
        filter: none !important;
        backdrop-filter: none !important;
      }
      /* Візуальні фільтри тепер живуть на окремому шарі (useVisualFilters) */
      #visual-filters-layer,
      #visual-filters-blends {
        display: none !important;
      }
    `}
`;
export const levitate = keyframes`
  0%, 100% {
    transform: translateY(-50%);
  }
  50% {
    transform: translateY(calc(-50% - 6px));
  }
`;
export const pulseText = keyframes`
  0%, 100% {
    opacity: 1;
    text-shadow: 0 0 4px rgba(0, 255, 229, 0.4);
  }
  50% {
    opacity: 0.6;
    text-shadow: 0 0 12px rgba(0, 255, 229, 0.9);
  }
`;
export const StyledSectionContainer = styled.div`
  background-color: ${(props) =>
    props.$isStickyBgMode
      ? "transparent"
      : props.$isDarkMode
        ? "#000000"
        : "#ffffff"};
  color: ${(props) => (props.$isDarkMode ? "#ffffff" : "#000000")};
  transition:
    background-color 0.5s ease,
    backdrop-filter 0.5s ease;
  border-radius: 20px;
  margin: ${(props) => (props.$isFirst ? "0 0 10px" : "10px 0")};
  display: ${(props) => (props.$isHidden ? "none" : "block")};
`;

export const ThemeWrapper = styled.div`
  background-color: ${(props) =>
    props.$isStickyBgMode
      ? "transparent"
      : props.$isDarkMode
        ? "#000000"
        : "transparent"};
  color: ${(props) => (props.$isDarkMode ? "#ffffff" : "inherit")};
  min-height: 100vh;
  transition:
    background-color 0.5s ease,
    background 0.5s ease,
    opacity 0.5s ease,
    filter 0.5s ease;
`;
