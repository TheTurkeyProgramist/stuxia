import styled from "styled-components";
import { CityJumpInput, thinScrollbarFor, CityJumpList } from "./cityJumpStyles.js";
import { ReorderRowItem, DragHandle } from "./ReorderRow.jsx";

/* Межа «ПК» для бокової панелі міст (планшет — вузька панель) */
const CITY_SIDEBAR_DESKTOP_MEDIA = "@media (min-width: 1200px)";

/* У боковій панелі кнопка видалення лежить у куті плитки міста.
   Відступ між плитками — у самого рядка, тож підтвердження накриває плитку рівно до низу */
export const CitySidebarItem = styled.li`
  position: relative;
  margin-bottom: 6px;
  border-radius: 5px;

  /* Кошик і ручка ⠿ — однакові: темний напівпрозорий квадратик без рамки, біла іконка */
  & > [data-city-delete] {
    position: absolute;
    top: 4px;
    right: 4px;
    width: 26px;
    min-width: 26px;
    height: 26px;
    padding: 0;
    border: none;
    border-radius: 6px;
    background: rgba(0, 0, 0, 0.6);
    color: #fff;
    font-size: 13px;
    box-shadow: none;

    &:hover {
      background: rgba(0, 0, 0, 0.85);
      box-shadow: none;
    }
  }
`;

/* Підтвердження видалення в панелі: плитка розмивається, питання і дві кнопки — «Видалити» й «Скасувати».
   На вузькій планшетній панелі кнопки лише з іконками, на ПК — з підписами */
export const CitySidebarConfirm = styled.div`
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  /* На планшеті плитка низька (58px) — тісніше, щоб питання й кнопки вмістились */
  gap: 3px;
  padding: 2px 6px;
  box-sizing: border-box;
  border-radius: 5px;
  border: none;
  background: rgba(10, 6, 6, 0.5);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  color: #fff;

  & > span {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12px;
    font-weight: 700;
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
  }

  & > div {
    display: flex;
    gap: 6px;
  }

  /* Кнопки «Так» / «Ні»: без рамок, іконка над текстом */
  button {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    /* Прямокутники, а не квадрати: на вузькій планшетній панелі (120px) — скільки влазить */
    min-width: 48px;
    padding: 4px 8px;
    border: none;
    border-radius: 8px;
    font-size: 11px;
    font-weight: 700;
    line-height: 1.1;
    white-space: nowrap;
    cursor: pointer;
    transition: transform 0.15s ease, filter 0.15s ease;

    &:hover {
      filter: brightness(1.12);
    }
    &:active {
      transform: scale(0.93);
    }
    /* Глобальне svg { max-width: 100%; height: auto } (App.css) стискало іконку до нуля */
    & > svg {
      flex: none;
      width: 14px;
      height: 14px;
      max-width: none;
    }
  }

  /* Без червоного — темний дуб (коричневий для Діми — це дерево, не рудий) з білим текстом */
  button[data-kind="delete"] {
    background: linear-gradient(180deg, #5c3d27, #3f2a1b);
    color: #fff;
  }
  button[data-kind="cancel"] {
    background: rgba(255, 255, 255, 0.16);
    color: #fff;

    /* Хрестик тонший за кошик — трохи більший, щоб виглядали однаково */
    & > svg {
      width: 17px;
      height: 17px;
      margin: -1px 0 -2px;
    }
  }

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    gap: 6px;

    & > span {
      font-size: 13px;
    }
    button {
      min-width: 72px;
      font-size: 12px;
    }
  }

`;

/* Ручка ⠿ у лівому верхньому куті плитки — тягне одразу (як у картках джерел на карті) */
export const CitySidebarDragHandle = styled.button`
  position: absolute;
  top: 4px;
  left: 4px;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  min-width: 0;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  cursor: grab;
  touch-action: none;
  transition: background 0.18s ease;

  &:hover {
    background: rgba(0, 0, 0, 0.85);
  }
  &:active {
    cursor: grabbing;
  }
  & > svg {
    flex: none;
    width: 18px;
    height: 18px;
    max-width: none;
  }
`;

const CITY_SIDEBAR_TRANSITION = "0.35s cubic-bezier(0.4, 0, 0.2, 1)";

/* Обгортка панелі: її ширина плавно їде 120/210px ↔ 0, і картки так само плавно
   розширюються/звужуються. Від'ємний відступ «з'їдає» проміжок між панеллю й картками.
   overflow: clip з запасом — щоб не обрізати світіння рамки панелі */
export const CitySidebarShell = styled.div`
  flex: 0 0 ${(props) => (props.$collapsed ? "0px" : "120px")};
  min-width: 0;
  margin-right: ${(props) => (props.$collapsed ? "-15px" : "0px")};
  overflow: hidden;
  overflow: clip;
  overflow-clip-margin: 12px;
  transition:
    flex-basis ${CITY_SIDEBAR_TRANSITION},
    margin-right ${CITY_SIDEBAR_TRANSITION};

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    flex-basis: ${(props) => (props.$collapsed ? "0px" : "210px")};
  }

  ${(props) => props.$noAnim && "transition: none;"}
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/* Панель стоїть на місці (не їде за прокруткою); верх і висота — точно як у рамки
   поточної картки (задаються з коду), зайві міста прокручуються всередині.
   Ширина фіксована — під час згортання панель не стискається, а виїжджає вліво й тьмяніє */
export const CitySidebar = styled.aside`
  width: 120px;
  box-sizing: border-box;
  max-height: min(520px, 75vh);
  opacity: ${(props) => (props.$collapsed ? 0 : 1)};
  transform: translateX(${(props) => (props.$collapsed ? "-24px" : "0")});
  transition:
    opacity ${CITY_SIDEBAR_TRANSITION},
    transform ${CITY_SIDEBAR_TRANSITION};
  ${(props) => props.$noAnim && "transition: none;"}
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 6px;
  border-radius: 5px;
  border: 2px solid var(--brand-aqua);
  background: ${(props) => (props.$isDarkMode ? "rgba(0, 0, 0, 0.93)" : "#fff")};
  color: ${(props) => (props.$isDarkMode ? "#00ffe5" : "#006b61")};
  box-shadow: 0 0 10px rgba(0, 255, 229, 0.25);
  z-index: 9500;

  /* Список міст і режим перетягування — теж тонка смужка без горизонтальної прокрутки */
  ul {
    overflow-x: hidden;
    ${(props) => thinScrollbarFor(props.$isDarkMode)}
  }

  ${CityJumpInput} {
    margin: 0;
    padding: 5px 6px;
    font-size: 12px;
  }

  ${ReorderRowItem} {
    gap: 4px;
    padding: 4px;
    font-size: 12px;
  }

  ${DragHandle} {
    width: 22px;
    height: 22px;
  }

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    width: 210px;
    padding: 8px;

    ${CityJumpInput} {
      padding: 7px 10px;
      font-size: 14px;
    }

    ${ReorderRowItem} {
      gap: 8px;
      padding: 6px 8px;
      font-size: 14px;
    }

    ${DragHandle} {
      width: 28px;
      height: 28px;
    }
  }
`;

/* Верх лівої панелі: «Погода» й «Міста (7)» в один ряд. Де не вміщаються (вузька панель
   планшета, довгі слова інших мов) — «Міста» самі переходять на другий рядок */
export const CitySidebarTop = styled.div`
  flex-shrink: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  padding: 2px 0 6px;
  border-bottom: 1px solid rgba(0, 255, 229, 0.4);
`;

export const CitySidebarTitle = styled.h2`
  flex: 1 1 auto;
  display: flex;
  justify-content: center;
  min-width: 0;
  margin: 0;
  text-align: center;

  /* Довга назва («Hava durumu») на вузькій панелі ділиться на два рядки, а не вилазить за рамку */
  & > span {
    min-width: 0;
    white-space: normal;
  }

  font-family: var(--font-family);
  font-size: 15px;
  font-weight: 700;

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    justify-content: flex-start;
    font-size: 16px;
  }
`;

export const CitySidebarHeader = styled.div`
  flex: 0 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  font-size: 12px;
  font-weight: bold;

  & > span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    font-size: 14px;
  }
`;

export const CitySidebarIconButton = styled.button`
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border-radius: 5px;
  border: 1.5px solid var(--brand-aqua);
  background: ${(props) => (props.$active ? "#00ffe5" : "transparent")};
  color: ${(props) => (props.$active ? "#000" : "inherit")};
  cursor: pointer;

  &:hover {
    box-shadow: 0 0 10px rgba(0, 255, 229, 0.5);
  }
`;


/* Низ панелі: перемикачі стрілок ◀ ▶ і номерів 1, 2, 3… */
/* Заголовок над перемикачами — як «Погода» вгорі панелі, лише менший */
export const CitySidebarFooterTitle = styled.h3`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  margin: 0;
  padding: 6px 0 4px;
  border-top: 1px solid rgba(0, 255, 229, 0.4);
  font-family: var(--font-family);
  font-size: 12px;
  font-weight: 700;
  text-align: center;
  line-height: 1.15;

  & > svg {
    flex: none;
    width: 13px;
    height: 13px;
    max-width: none;
  }

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    font-size: 14px;

    & > svg {
      width: 15px;
      height: 15px;
    }
  }
`;

export const CitySidebarFooter = styled.div`
  display: flex;
  gap: 4px;
  flex-shrink: 0;

  /* Як на телефоні: значок, під ним підпис «Стрілки» / «Номери» */
  & > button {
    flex: 1;
    flex-direction: column;
    gap: 1px;
    width: auto;
    min-width: 0;
    height: auto;
    min-height: 28px;
    padding: 3px 2px;
    font-size: 11px;
    font-weight: bold;
    letter-spacing: -0.5px;

    & > span {
      font-size: 11px;
    }
  }

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    gap: 6px;

    & > button {
      font-size: 13px;
    }
    & > button > span {
      font-size: 12px;
    }
  }
`;

/* Список міст у панелі: тягнеться на всю доступну висоту, прокручується сам */
export const CitySidebarList = styled(CityJumpList)`
  position: relative;
  flex: 1;
  min-height: 0;
  max-height: none;

  & > li {
    min-width: 0;
  }

  /* Плитку, яку тягнуть, видно */
  button[data-dragging="true"] {
    border-color: #fff;
    cursor: grabbing;
    opacity: 0.85;
  }
  button[data-hold-id] {
    user-select: none;
    -webkit-touch-callout: none;
  }
`;

/* Місто в панелі — плитка з фото фону цієї картки (як «Годинна» / «Прогноз на 16 днів») */
export const CitySidebarTile = styled.button`
  width: 100%;
  max-width: 100%;
  /* Глобальне button { min-width: fit-content } (i18n.css) розтягувало плитку
     під довжину назви — вона вилазила за список, і ⚡ та область обрізались */
  min-width: 0;
  min-height: 58px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  /* stretch, а не flex-start: рядки отримують рівно ширину плитки, тож довга назва
     стискається з трикрапкою, а ⚡ не вилазить за правий край */
  align-items: stretch;
  gap: 1px;
  margin-bottom: 0;
  padding: 6px;
  border-radius: 5px;
  border: 2px solid
    ${(props) => (props.$lifted ? "#00ffe5" : props.$active ? "#fc7a00" : "rgba(0, 255, 229, 0.35)")};
  position: relative;
  isolation: isolate;
  background: #111;
  box-shadow: ${(props) => (props.$active ? "0 0 12px rgba(252, 122, 0, 0.6)" : "none")};

  /* Фон (картинка або відео) — шар під затемненням і текстом */
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    background: linear-gradient(rgba(0, 0, 0, 0.35), rgba(0, 0, 0, 0.8));
  }
  & > * {
    position: relative;
    z-index: 1;
  }
  & > [data-bg-thumb] {
    position: absolute;
    z-index: -1;
  }
  color: #fff;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    border-color: ${(props) => (props.$active ? "#fdd9b6" : "#00ffe5")};
    box-shadow: 0 0 10px rgba(0, 255, 229, 0.45);
  }

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    min-height: 76px;
    padding: 8px 10px;
  }
`;

export const CitySidebarTileName = styled.span`
  display: flex;
  align-items: center;
  line-height: 1.15;
  max-width: 100%;
  min-width: 0;
  font-size: 13px;
  font-weight: bold;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);

  /* Довга назва стискається з трикрапкою, а ⚡ завжди лишається видимим */
  & > .city-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  & > span:not(.city-name) {
    flex: none;
  }

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    font-size: 16px;
  }
`;

/* Країна під назвою: на вузькій планшетній панелі ховаємо, щоб не тіснило */
export const CitySidebarTileSub = styled.span`
  display: none;
  line-height: 1.15;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  opacity: 0.95;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    display: block;
  }
`;

export const sidebarReorderGroupStyle = {
  position: "relative",
  flex: 1,
  minHeight: 0,
  margin: 0,
  padding: 0,
  overflowY: "auto",
  overflowX: "hidden",
};
