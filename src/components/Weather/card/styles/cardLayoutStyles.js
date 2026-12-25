import styled, { keyframes } from "styled-components";

// Анімація для модалки деталей (плавне розгортання зверху вниз)
const expandDown = keyframes`
  from {
    clip-path: inset(0 0 100% 0);
    opacity: 0.5;
  }
  to {
    clip-path: inset(0 0 0 0);
    opacity: 1;
  }
`;

export const WeatherCard = styled.div`
  background: ${(props) => (props.$isDarkMode ? "#0000009e" : "#f5f5f5aa")};
  position: relative;
  color: #fff;
  border-radius: 5px;
  padding: 3px;
  width: 100%;
  min-width: 0;
  z-index: 100;
  max-width: 100%;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
  border: ${(props) =>
    props.$isMain ? "1.5px solid #004cff" : "1.5px solid #00fbff"};
  transition: all 0.3s ease;
  @media (min-width: 768px) {
    border-radius: 8px;
    padding: 0;
    overflow: hidden;
  }
`;
//
export const CardHeader = styled.div`
  position: relative;
  z-index: 300;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid rgb(0, 238, 255);
  overflow: visible;
  h3 {
    margin: 0;
    font-size: 13px;
    color: ${(props) => (props.$isMain ? "#008cff" : "skyblue")};
  }
`;

/* Кнопки в шапці картки — у стилі кнопок шапки сайту: прозорі, іконка + підпис під нею */
export const ActionButtons = styled.div`
  position: relative;
  display: flex;
  align-self: center;
  align-items: center;
  gap: 2px;
  button {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1px;
    min-width: 44px;
    height: 40px;
    padding: 2px 4px;
    box-sizing: border-box;
    background: transparent;
    color: ${(props) => (props.$isDarkMode === false ? "#1a1a1a" : "#fff")};
    border: none;
    border-radius: 8px;
    cursor: pointer;
    font-size: 13px;
    transition: background-color 0.15s ease;
    &:hover,
    &[aria-expanded="true"] {
      background-color: ${(props) => (props.$isDarkMode === false ? "rgba(0, 0, 0, 0.06)" : "rgba(255, 255, 255, 0.1)")};
    }
    &:focus-visible {
      outline: 2px solid var(--brand-cyan);
      outline-offset: 2px;
    }
  }
  /* Висота кнопок і підписи змінюються плавно — в обидва боки (згортання й розгортання) */
  button {
    transition: background-color 0.15s ease, height 0.28s ease, min-width 0.28s ease;
  }
  /* Згорнута шапка: лише іконки, нижчі кнопки */
  ${(p) =>
    p.$compact &&
    `
    button {
      height: 32px;
      min-width: 38px;
    }
    button > span:last-child {
      max-height: 0;
      opacity: 0;
    }
  `}
  @media (prefers-reduced-motion: reduce) {
    button,
    button > span:last-child {
      transition: none;
    }
  }
`;


/* Права частина шапки картки: Доміно й «Опції». На дуже вузьких екранах Доміно стоїть під
   шестернею — так назві міста й підказці лишається вся ширина */
export const CardHeaderRight = styled.div`
  position: relative;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 4px;
  flex: 0 0 auto;

  /* Кнопку «Згорнути» перенесено до назви — тепер індик уміщається в ряд із кнопками
     і на телефоні; під шестерню стає лише на зовсім вузьких екранах */
  @media (max-width: 340px) {
    flex-direction: column-reverse;
    gap: 0;
  }
`;

/* Підказка й координати під назвою — плавно ховаються, коли шапку згорнуто (телефон) */
export const HeaderDetails = styled.div`
  display: grid;
  grid-template-rows: ${(p) => (p.$hidden ? "0fr" : "1fr")};
  opacity: ${(p) => (p.$hidden ? 0 : 1)};
  transition: grid-template-rows 0.28s ease, opacity 0.2s ease;
  > div {
    min-height: 0;
    overflow: hidden;
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/* Підпис під іконкою, як у шапці сайту */
export const ActionLabel = styled.span`
  display: block;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.1;
  white-space: nowrap;
  opacity: 0.85;
  /* Для плавного згортання шапки: ховається через висоту, а не display */
  max-height: 14px;
  overflow: hidden;
  transition: max-height 0.28s ease, opacity 0.2s ease;
`;
export const CurrentWeatherBanner = styled.div`
  gap: 4px;
  padding: 1px;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: transparent;
  /* Телефон: без власної рамки й поля — плитки впритул до рамки картки */
  @media (max-width: 767px) {
    padding: 0;
    border: none;
  }
  @media (min-width: 768px) {
    /* Заповнює рівно доступну висоту вкладки, без прокрутки */
    height: 100%;
    min-height: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
`;
export const DesktopLayoutWrapper = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;

  @media (min-width: 768px) {
    display: grid;
    /* Права колонка меню вузька: іконки стоять над заголовками, а не збоку */
    /* Планшет: вузька права колонка, щоб графіку лишалось більше місця */
    grid-template-columns: minmax(0, 1fr) 150px;
    gap: 8px;
    padding: 10px;
    height: 570px;
    box-sizing: border-box;
    background: ${(props) => (props.$isDarkMode ? "rgba(10, 10, 18, 0.6)" : "rgba(240, 244, 248, 0.8)")};
  }

  @media (min-width: 1024px) {
    grid-template-columns: minmax(0, 1fr) 190px;
    height: 595px;
  }
`;

export const MainBannerArea = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  position: relative;
  padding: 8px;
  box-sizing: border-box;
  background: ${(props) =>
    props.$image
      ? `linear-gradient(rgba(10, 10, 10, 0.55), rgba(10, 10, 10, 0.55)), url(${props.$image}) center/cover no-repeat`
      : "transparent"};
  /* Телефон: однакова висота для всіх карток і вкладок; поля тонші — більше місця прогнозу */
  @media (max-width: 767px) {
    height: 380px;
    padding: 2px;
    transition: height 0.3s ease;
    /* Номери під карткою (52px, WeatherCarousel/carouselStyles.js) сховано — картка плавно займає їхнє місце */
    [data-numbers-hidden] & {
      height: 432px;
    }
  }
  @media (min-width: 768px) {
    height: 542px;
    padding: 0;
    overflow: hidden;
    transition:
      padding-bottom 0.3s ease,
      height 0.3s ease;
    /* Номери карток 1, 2, 3… стоять у низу цієї частини (WeatherCarousel.jsx) — лишаємо під них смугу,
       інакше вони лягають на нижній ряд плиток («Повітря», «Сніг на машині»…) */
    [data-card-numbers] & {
      padding-bottom: 40px;
    }
    /* Номери сховано — вся висота DesktopLayoutWrapper без його полів, смуга внизу не порожня */
    [data-numbers-hidden] & {
      height: 550px;
    }
  }
  @media (min-width: 1024px) {
    /* ПК: номери вміщаються в смугу під основною частиною — всередині місце не потрібне */
    [data-card-numbers] & {
      padding-bottom: 0;
    }
    [data-numbers-hidden] & {
      height: 575px;
    }
  }
  [data-no-anim] & {
    transition: none;
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/* Вміст вкладки займає решту висоти картки; на телефоні зайве прокручується всередині */
export const TabContentArea = styled.div`
  display: flex;
  flex-direction: column;
  /* Власний вертикальний скролбар стоїть на темному фото-фоні картки — завжди білий.
     Вкладеним (горизонтальні в білих картках) — колір під тему з App.css */
  scrollbar-color: rgba(255, 255, 255, 0.85) transparent;
  & > * {
    scrollbar-color: var(--inner-scroll-thumb) transparent;
  }
  @media (max-width: 767px) {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    /* Активна вкладка розтягується на всю висоту і не стискається */
    & > * {
      flex: 1 0 auto;
    }
  }
  /* Планшет і комп'ютер: вміст вкладки не обрізається, а прокручується вертикально */
  @media (min-width: 768px) {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    /* Стрілка гортання ◀ висить над лівим краєм картки — відсуваємо вміст, щоб не закривала текст */
    ${(props) => props.$arrowsGap && "padding-left: 34px;"}
  }
`;

export const SideCardsColumn = styled.div`
  display: none;
  @media (min-width: 768px) {
    display: flex;
    flex-direction: column;
    gap: 5px;
    justify-content: space-between;
    height: 542px;
    transition: height 0.3s ease;
    /* Разом з основною частиною (MainBannerArea) */
    [data-numbers-hidden] & {
      height: 550px;
    }
  }
  @media (min-width: 1024px) {
    [data-numbers-hidden] & {
      height: 575px;
    }
  }
  [data-no-anim] & {
    transition: none;
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;
/* Плитка меню праворуч: іконка зверху посередині, під нею заголовок і підпис (колонка вузька) */
export const SIDE_CARD_INNER_STYLE = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  textAlign: "center",
  justifyContent: "center",
  gap: "1px",
  width: "100%",
  minWidth: 0,
};
export const SIDE_CARD_ICON_STYLE = { fontSize: "20px", lineHeight: 1, display: "inline-flex" };
export const SIDE_CARD_TEXT_STYLE = {
  color: "#fff",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  width: "100%",
  minWidth: 0,
};
