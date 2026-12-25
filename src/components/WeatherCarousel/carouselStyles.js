import styled, { css } from "styled-components";
import { levitate, pulseText } from "../../app/appStyles.js";

export const WeatherCardsContainer = styled.div`
  display: flex;
  /* Більше за бічний відступ (42px): сусідні картки не визирають, тож на першій/останній
     картці немає «порожнечі» замість сусіда — карусель виглядає однаково по колу */
  gap: 46px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  padding: 0 42px;
  /* Телефон: бічних стрілок немає — картка майже на всю ширину.
     Проміжок більший за поле, щоб сусідні картки не визирали */
  @media (max-width: 767px) {
    gap: 10px;
    padding: 0 4px;
    /* Кілька міст: пошук, картка й номери — один суцільний блок, без зазорів і заокруглень */
    &[data-glued] [data-weather-card] {
      border-radius: 0;
    }
  }
  /* Планшет/ПК: картки на всю ширину (під заголовком «Погода»), стрілки лежать на краях картки */
  @media (min-width: 768px) {
    padding: 0;
  }
  justify-content: flex-start;
  width: 100%;
  scroll-behavior: smooth;

  /* Без нижньої смужки прокрутки: гортають стрілки, номери, список міст і свайп/колесо */
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  > * {
    scroll-snap-align: center;
    flex: 0 0 100%;
    width: 100%;
    min-width: 100%;
    box-sizing: border-box;
  }
`;

/* Плавне зникнення/поява стрілок і номерів, коли їх вимикають у налаштуваннях */
const CAROUSEL_TOGGLE_TRANSITION = "0.3s ease";
// Висота основної частини картки на планшеті/ПК, коли номери показано (MainBannerArea, card/styles/cardLayoutStyles.js)
export const CARD_MAIN_HEIGHT = 542;

/* Номери карток: на телефоні — під картками; на планшеті/ПК ($inCard) — у нижній смузі
   картки, під її основною частиною (координати з коду). Проміжки між кнопками кліки не ловлять.
   $hidden — вимкнені в налаштуваннях: плавно тануть і зсуваються вниз */
export const CarouselNav = styled.div`
  position: relative;
  display: flex;
  justify-content: center;
  gap: 6px;
  flex-wrap: nowrap;
  @media (max-width: 480px) {
    gap: 3px;
    padding: 0 4px;
  }
  z-index: 9000;
  margin-top: 8px;
  /* Телефон: впритул під карткою, тієї ж ширини */
  @media (max-width: 767px) {
    gap: 0;
    margin-top: 0;
    padding: 0 4px;
  }
  max-height: 200px;
  /* Рівно висота ряду: згортається в лад із тим, як росте картка (MainBannerArea, card/styles/cardLayoutStyles.js) */
  @media (max-width: 767px) {
    max-height: ${(props) => (props.$hidden ? 0 : "52px")};
  }
  overflow: hidden;
  transition:
    opacity ${CAROUSEL_TOGGLE_TRANSITION},
    transform ${CAROUSEL_TOGGLE_TRANSITION},
    max-height ${CAROUSEL_TOGGLE_TRANSITION},
    margin-top ${CAROUSEL_TOGGLE_TRANSITION},
    visibility ${CAROUSEL_TOGGLE_TRANSITION};

  ${(props) =>
    props.$hidden &&
    css`
      opacity: 0;
      visibility: hidden;
      max-height: 0;
      margin-top: 0;
      pointer-events: none;
    `}

  ${(props) =>
    props.$inCard &&
    css`
      position: absolute;
      margin: 0;
      max-height: none;
      overflow: visible;
      padding: 0 10px;
      box-sizing: border-box;
      transform: translateY(${props.$hidden ? "calc(-50% + 12px)" : "-50%"});
      pointer-events: none;

      & > button {
        pointer-events: ${props.$hidden ? "none" : "auto"};
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
      }
    `}

  ${(props) => props.$noAnim && "transition: none;"}
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;
export const CarouselNumberTrack = styled.div`
  display: flex;
  flex: 1;
  gap: 6px;
  min-width: 0;
  padding: 4px 1px;
  overflow-x: auto;
  scrollbar-width: none;
  overscroll-behavior-x: contain;

  &::-webkit-scrollbar {
    display: none;
  }

  /* Телефон: плитки зліплені — між ними лише тонка лінія */
  @media (max-width: 767px) {
    gap: 1px;
    padding: 0;
    background: #000;
    /* Зупиняється рівно на плитці — половинок по краях немає */
    scroll-snap-type: x mandatory;
  }
`;

export const CarouselNumberArrow = styled.button`
  display: grid;
  place-items: center;
  flex: 0 0 36px;
  align-self: center;
  height: 52px;
  padding: 0;
  border: 1px solid rgba(0, 255, 229, 0.65);
  border-radius: 10px;
  background: #000;
  color: var(--brand-aqua);
  font-size: 22px;
  cursor: pointer;

  @media (max-width: 767px) {
    border-radius: 0;
  }

  &:active {
    background: rgba(0, 255, 229, 0.25);
  }
`;

export const CarouselSideButton = styled.button`
  position: absolute;
  /* Посередині видимої частини карток (--carousel-arrow-y рахує WeatherCarousel при прокрутці),
     а не посередині всієї картки, яка буває вища за екран */
  top: var(--carousel-arrow-y, 50%);
  ${(props) => (props.$direction === "previous" ? "left: 0;" : "right: 0;")}
  width: 44px;
  height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  z-index: 9000;
  
  border: 2px solid var(--brand-aqua);
  border-radius: 6px;
  background: #000;
  color: var(--brand-aqua);
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
  transform: translateY(-50%);
  box-shadow: 0 0 12px rgba(0, 255, 229, 0.3);
  transition:
    background 0.2s ease,
    box-shadow 0.2s ease,
    border-color 0.2s ease,
    opacity ${CAROUSEL_TOGGLE_TRANSITION},
    visibility ${CAROUSEL_TOGGLE_TRANSITION};

  /* Вимкнені в налаштуваннях — плавно тануть (transform зайнятий левітацією, тож лише прозорість) */
  ${(props) =>
    props.$hidden &&
    css`
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
    `}
  ${(props) =>
    props.$noAnim && "transition: background 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;"}
  @media (prefers-reduced-motion: reduce) {
    transition: background 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
  }

  /* Підключення анімації левітації */
  animation: ${levitate} 3s ease-in-out infinite;

  /* Пульсація для іконки/тексту всередині кнопки */
  & > * {
    display: inline-block;
    animation: ${pulseText} 2.5s ease-in-out infinite;
  }

  /* 1. Задня грань */
  &::before {
    content: '';
    position: absolute;
    top: -10px;
    left: -10px;
    width: 44px;
    height: 40px;
    border-top: 2px solid rgb(0, 255, 229);
    border-left: 2px solid rgb(0, 255, 229);
    border-right: none;
    border-bottom: none;
    border-top-left-radius: 6px;
    z-index: -2;
    pointer-events: none;
    transition: all 0.2s ease;
  }

  /* 2. З'єднувальні лінії */
  &::after {
    content: '';
    position: absolute;
    top: -10px;
    left: -10px;
    width: 54px;
    height: 54px;
    z-index: -1;
    pointer-events: none;
    
    background: 
      linear-gradient(45deg, transparent 42%, rgba(0, 255, 229, 0.7) 42%, rgba(0, 255, 229, 0.7) 58%, transparent 58%) 0 0 / 14px 14px no-repeat,
      linear-gradient(45deg, transparent 42%, rgba(0, 255, 229, 0.7) 42%, rgba(0, 255, 229, 0.7) 58%, transparent 58%) 100% 0 / 14px 14px no-repeat,
      linear-gradient(45deg, transparent 42%, rgba(0, 255, 229, 0.7) 42%, rgba(0, 255, 229, 0.7) 58%, transparent 58%) 0 100% / 14px 14px no-repeat;
    transition: all 0.2s ease;
  }

  &:hover {
    background: #000;
    animation-play-state: paused;
    box-shadow: 0 0 18px rgba(0, 255, 229, 0.6);
    
    &::before {
      border-color: rgba(0, 255, 229, 0.9);
      top: -12px;
      left: -12px;
    }

    &::after {
      top: -12px;
      left: -12px;
      width: 56px;
      height: 56px;
      background-size: 16px 16px;
    }

    & > * { animation-duration: 1.2s;
    }
  }

  &:active {
    transform: translateY(calc(-50% + 2px)) scale(0.96);
  }

  /* Телефон: бічних стрілок немає — гортають свайпом і номерами внизу */
  @media (max-width: 767px) {
    display: none;
  }
`;
export const CarouselPageButton = styled.button`
  /* стискаються, щоб усі номери вміщалися в один ряд навіть на вузькому телефоні */
  flex: 0 1 30px;
  min-width: 0;
  height: 30px;
  padding: 0;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  /* телефон: вищі, щоб пальцем було легко влучити */
  @media (max-width: 480px) {
    flex-basis: 30px;
    height: 42px;
    font-size: 15px;
  }
  /* Ряд зі стрілками (телефон): квадратні плитки під палець, не стискаються — ряд гортається */
  ${(props) =>
    props.$big &&
    css`
      && {
        flex: 0 0 52px;
        width: 52px;
        height: 52px;
        border-radius: 13px;
        font-size: 19px;
        /* Зліплений ряд: у ширину завжди вміщається ціле число плиток (--page-w рахує код) */
        @media (max-width: 767px) {
          flex: 1 0 var(--page-w, 52px);
          scroll-snap-align: start;
          border-radius: 0;
        }
      }
    `}
  /* «піднятий» номер, який зараз тягнуть */
  &[data-dragging="true"] {
    transform: scale(1.25);
    box-shadow: 0 6px 14px rgba(0, 0, 0, 0.55);
    z-index: 1;
  }
  background: ${(props) => (props.$active ? "#fc7a00" : "#00ffe5")};
  color: #000;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-weight: bold;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s ease;
  &:hover {
    background: ${(props) => (props.$active ? "#fdd9b6" : "#3095b7")};
  }
`;

export const WeatherCarouselWrapper = styled.div`
  position: relative;
  z-index: 1800;
  isolation: isolate;
`;

/* Телефон: перемикачі «◀▶» і «123» у рядку над картками — бічної панелі з ними там немає */
export const CarouselSwitchButton = styled.button`
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 46px;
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
  letter-spacing: -0.5px;
  cursor: pointer;
  box-shadow: ${(props) => (props.$active ? "0 0 10px rgba(0, 255, 229, 0.35)" : "none")};
  transition:
    background 0.2s ease,
    color 0.2s ease,
    box-shadow 0.2s ease;

  &:hover {
    box-shadow: 0 0 16px rgba(0, 255, 229, 0.5);
  }

  @media (max-width: 380px) {
    min-width: 40px;
    padding: 4px 2px;
    font-size: 12px;
  }
`;

/* Перемикач «Стрілки»: на телефоні бічних стрілок немає зовсім — і кнопки теж */
export const ArrowsSwitchButton = styled(CarouselSwitchButton)`
  @media (max-width: 767px) {
    display: none;
  }
`;

/* «◀▶» і «123» на перемикачах: вимкнено — перекреслені */
export const SwitchGlyph = styled.span`
  position: relative;

  &::after {
    content: "";
    position: absolute;
    top: 50%;
    left: -2px;
    right: -2px;
    height: 2px;
    margin-top: -1px;
    background: currentColor;
    /* Просвіт кольору кнопки обабіч лінії — щоб не зливалась із цифрами */
    box-shadow: 0 0 0 1.5px #fff;
    opacity: ${(props) => (props.$off ? 1 : 0)};
    transform: rotate(-32deg) scaleX(${(props) => (props.$off ? 1 : 0)});
    transition:
      transform 0.2s ease,
      opacity 0.2s ease;
  }
  html[data-theme="dark"] &::after {
    box-shadow: 0 0 0 1.5px #06121a;
  }
  @media (prefers-reduced-motion: reduce) {
    &::after {
      transition: none;
    }
  }
`;

/* Підпис під іконкою перемикача */
export const SwitchCaption = styled.span`
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0;
  line-height: 1.1;
  white-space: nowrap;
`;

/* Бокова панель міст зліва від карток: планшет — вузька (120px), ПК — ширша.
   На телефоні замість неї лишається випадаючий список над картками */
// (CITY_SIDEBAR_DESKTOP_MEDIA оголошено вище — біля CitySidebarItem)

export const WeatherCarouselLayout = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 15px;
`;

/* Колонка з картками; від неї рахуються стрілки ◀ ▶ і позиції карток при прокрутці */
export const CarouselMain = styled.div`
  position: relative;
  flex: 1;
  min-width: 0;
`;
