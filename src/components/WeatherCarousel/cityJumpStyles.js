import styled, { keyframes, css } from "styled-components";

export const CityJumpWrapper = styled.div`
  position: relative;
  display: flex;
  gap: 5px;
  width: min(460px, calc(100% - 12px));
  margin: 0 auto 10px;
  z-index: 9500;
  /* Телефон: «Погода», пошук міста й перемикачі — суцільною смугою, без зазорів і заокруглень;
     впритул над карткою й тієї ж ширини */
  @media (max-width: 767px) {
    gap: 0;
    width: calc(100% - 8px);
    margin-bottom: 0;
    & > h2,
    & > button {
      border-radius: 0;
    }
  }
`;

/* Бета «Перетягування карток»: кнопка біля пошуку й список, який можна сортувати */
export const ReorderToggle = styled.button`
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 4px 5px;
  border-radius: 5px;
  border: 1px solid ${(props) => (props.$active ? "#00ffe5" : "rgba(0, 255, 229, 0.4)")};
  background: ${(props) =>
    props.$active
      ? props.$isDarkMode
        ? /* Темна основа під бірюзовим відтінком — світле тло не просвічує */
          "linear-gradient(rgba(0, 255, 229, 0.16), rgba(0, 255, 229, 0.16)), rgba(6, 18, 22, 0.92)"
        : "linear-gradient(rgba(0, 191, 168, 0.22), rgba(0, 191, 168, 0.22)), rgba(255, 255, 255, 0.95)"
      : props.$isDarkMode
        ? "rgba(6, 18, 22, 0.92)"
        : "rgba(255, 255, 255, 0.95)"};
  color: ${(props) => (props.$isDarkMode ? (props.$active ? "#00ffe5" : "rgba(214, 255, 250, 0.65)") : "#006b61")};
  font-size: 14px;
  font-weight: bold;
  cursor: pointer;
  box-shadow: ${(props) => (props.$active ? "0 0 10px rgba(0, 255, 229, 0.35)" : "none")};

  &:hover {
    box-shadow: 0 0 16px rgba(0, 255, 229, 0.5);
  }
`;

export const CityJumpToggle = styled.button`
  width: 100%;
  container-type: inline-size;

  /* Дуже вузько: стрілка ▼ поступається місцем тексту */
  @container (max-width: 140px) {
    & > span:last-child {
      display: none;
    }
  }
  box-sizing: border-box;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 40px;
  padding: 4px 8px;

  /* Лупа й стрілка не стискаються, текст обрізається трьома крапками */
  & > svg,
  & > span:last-child {
    flex-shrink: 0;
  }
  & > span:first-of-type {
    flex: 1;
    min-width: 0;
    text-align: left;
  }
  border-radius: 5px;
  border: 1px solid rgba(0, 255, 229, 0.55);
  background: ${(props) => (props.$isDarkMode ? "rgba(6, 18, 22, 0.92)" : "rgba(255, 255, 255, 0.95)")};
  color: ${(props) => (props.$isDarkMode ? "#00ffe5" : "#006b61")};
  font-size: 15px;
  font-weight: bold;
  cursor: pointer;
  box-shadow: inset 0 0 12px rgba(0, 255, 229, 0.12);

  & > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &:hover {
    box-shadow: 0 0 16px rgba(0, 255, 229, 0.5);
  }
`;

/* Пошук міста: назва дії і під нею — скільки міст створено */
export const CityJumpLabel = styled.span`
  display: flex;
  flex-direction: column;
  line-height: 1.2;

  & > span {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  & > small {
    font-size: 12px;
    font-weight: 500;
    opacity: 0.95;
  }
`;

/* Телефон: заголовок «Погода» в одному ряду з пошуком і перемикачами */
export const CityJumpTitle = styled.h2`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  margin: 0;
  justify-content: center;
  padding: 3px 8px;
  border-radius: 5px;
  border: 1px solid rgba(0, 255, 229, 0.4);
  background: ${(props) =>
    props.$isDarkMode
      ? "linear-gradient(135deg, rgba(0, 150, 136, 0.55), rgba(6, 18, 22, 0.95))"
      : "linear-gradient(135deg, rgba(0, 255, 229, 0.3), rgba(255, 255, 255, 0.95))"};
  color: ${(props) => (props.$isDarkMode ? "#fff" : "#00453e")};
  font-family: var(--font-family);
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
`;

const cityDeleteAsk = keyframes`
  0% { transform: scale(0.8); }
  60% { transform: scale(1.08); }
  100% { transform: scale(1); }
`;

// Поява міста в списку й «виліт» при видаленні: вправо, а рядки нижче плавно підтягуються
export const cityRowMotion = (disabled) =>
  disabled
    ? {}
    : {
        initial: { opacity: 0, height: 0 },
        animate: { opacity: 1, height: "auto" },
        exit: { opacity: 0, x: 80, height: 0, marginBottom: 0, overflow: "hidden" },
        transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] },
      };

export const CityJumpDropdown = styled.div`
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  padding: 8px;
  border-radius: 5px;
  border: 2px solid var(--brand-aqua);
  background: ${(props) => (props.$isDarkMode ? "#0a0a0a" : "#fff")};
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  transform-origin: top center;
`;

// Плавні відкриття й закриття випадаючих списків («Знайти місто» та «Порядок»)
export const cityDropdownMotion = (disabled) =>
  disabled
    ? {}
    : {
        initial: { opacity: 0, y: -8, scale: 0.97 },
        animate: { opacity: 1, y: 0, scale: 1 },
        // Список, що закривається, уже не ловить дотики
        exit: { opacity: 0, y: -8, scale: 0.97, pointerEvents: "none" },
        transition: { duration: 0.22, ease: [0.4, 0, 0.2, 1] },
      };

export const CityJumpInput = styled.input`
  width: 100%;
  box-sizing: border-box;
  padding: 9px 10px;
  margin-bottom: 8px;
  border-radius: 5px;
  border: 1.5px solid rgba(0, 255, 229, 0.6);
  background: ${(props) => (props.$isDarkMode ? "#000" : "#f5f8fc")};
  color: ${(props) => (props.$isDarkMode ? "#fff" : "#000")};
  font-size: 16px;
  outline: none;

  &::placeholder {
    color: ${(props) => (props.$isDarkMode ? "rgba(214, 255, 250, 0.7)" : "#4b5563")};
    opacity: 1;
  }

  &:focus {
    border-color: var(--brand-aqua);
    box-shadow: 0 0 0 3px rgba(0, 255, 229, 0.22);
  }
`;

/* Тонка смужка прокрутки в стилі панелі: без стрілок ▲▼ і товстої системної смуги.
   dark: true — темна панель, false — денна (темніший бірюзовий і підсвічена доріжка, щоб було видно на білому),
   без аргумента — для списків, що не знають теми */
export const thinScrollbarFor = (dark) => {
  const thumb = dark === false ? "#00a896" : dark ? "#00ffe5" : "#00bfa8";
  const hover = dark === false ? "#007f70" : "#8bdcff";
  const track = dark === false ? "rgba(0, 107, 97, 0.14)" : dark ? "rgba(0, 255, 229, 0.14)" : "rgba(0, 191, 168, 0.18)";
  return css`
    scrollbar-width: thin;
    scrollbar-color: ${thumb} ${track};

    &::-webkit-scrollbar {
      width: 8px;
    }

    &::-webkit-scrollbar-track {
      background: ${track};
      border-radius: 999px;
    }

    &::-webkit-scrollbar-thumb {
      background: ${thumb};
      border-radius: 999px;
    }

    &::-webkit-scrollbar-thumb:hover {
      background: ${hover};
    }

    &::-webkit-scrollbar-button {
      display: none;
      width: 0;
      height: 0;
    }
  `;
};

export const CityJumpList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 320px;
  overflow-y: auto;
  /* Лише вертикальна прокрутка: довга назва не розтягує список і не дає нижньої смужки */
  overflow-x: hidden;
  ${thinScrollbarFor()}
`;

export const CityJumpItem = styled.li`
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 3px;

  & > button:first-child {
    flex: 1;
    min-width: 0;
    min-height: 40px;
    text-align: left;
    padding: 8px 10px;
    border: none;
    border-radius: 5px;
    background: ${(props) => (props.$active ? "#fc7a00" : "transparent")};
    color: ${(props) => (props.$active ? "#000" : props.$isDarkMode ? "#fff" : "#111")};
    font-size: 16px;
    font-weight: ${(props) => (props.$active ? 700 : 500)};
    cursor: pointer;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  & > button:first-child:hover {
    background: ${(props) => (props.$active ? "#fdd9b6" : "rgba(0, 255, 229, 0.2)")};
  }
`;

/* Лупа всередині поля пошуку (випадаючий список на телефоні) */
export const CityJumpSearchBox = styled.div`
  position: relative;

  & > svg {
    position: absolute;
    left: 11px;
    top: calc(50% - 4px);
    transform: translateY(-50%);
    color: ${(props) => (props.$isDarkMode ? "#00ffe5" : "#006b61")};
    pointer-events: none;
  }
  & > input {
    padding-left: 34px;
  }
`;

/* Видалення міста зі списку: перший дотик — запит «Видалити?», другий — видаляє */
export const CityDeleteButton = styled.button`
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 40px;
  height: 40px;
  padding: 0 8px;
  border-radius: 5px;
  border: 1px solid ${(props) => (props.$confirm ? "#d32f2f" : "rgba(255, 82, 82, 0.6)")};
  background: ${(props) => (props.$confirm ? "#d32f2f" : "transparent")};
  color: ${(props) => (props.$confirm ? "#fff" : "#ff5252")};
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease, transform 0.15s ease, box-shadow 0.2s ease;
  ${(props) =>
    props.$confirm &&
    css`
      animation: ${cityDeleteAsk} 0.25s ease-out;
    `}

  &:hover {
    box-shadow: 0 0 10px rgba(255, 82, 82, 0.6);
  }
  &:active {
    transform: scale(0.9);
  }
  @media (prefers-reduced-motion: reduce) {
    animation: none;
    transition: none;
  }
`;

export const CityJumpEmpty = styled.div`
  padding: 7px 10px;
  font-size: 15px;
  opacity: 0.9;
  color: ${(props) => (props.$isDarkMode ? "#e6fffc" : "#111")};
`;
