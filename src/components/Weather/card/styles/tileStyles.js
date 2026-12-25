import styled from "styled-components";

/* Довгий текст у вузькій плитці обрізається трьома крапками, а не ламає висоту */
export const NameCardItem = styled.div`
font-size: 15px;
font-weight: 700;
line-height: 1.2;
white-space: nowrap;
overflow: hidden;
text-overflow: ellipsis;
max-width: 100%;
color: ${(props) => (props.$active ? "#00eeff" : "#fff")};
/* Планшет: колонка вузька (150px) — дрібніший шрифт */
@media (min-width: 768px) and (max-width: 1023px) {
  font-size: 13px;
}
`;
export const SubNameCardItem = styled.div`
font-size: 13px;
line-height: 1.2;
white-space: nowrap;
overflow: hidden;
text-overflow: ellipsis;
max-width: 100%;
color: ${(props) => (props.$active ? "#00eeff" : "#fff")};
@media (min-width: 768px) and (max-width: 1023px) {
  font-size: 11px;
}
`;
export const SideCardItem = styled.div`
  position: relative;
  height: 70px;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  border: ${(props) => (props.$active ? "2px solid #00eeff" : "1px solid rgba(255, 255, 255, 0.15)")};
  box-shadow: ${(props) => (props.$active ? "0 0 12px rgba(0, 238, 255, 0.5)" : "0 2px 6px rgba(0, 0, 0, 0.3)")};
  background: ${(props) =>
    props.$bgImg
      ? `linear-gradient(rgba(0, 0, 0, 0.69), rgba(0,0,0,0.7)), url(${props.$bgImg}) center/cover no-repeat`
      : props.$active
        ? "linear-gradient(135deg, rgba(0, 238, 255, 0.25), rgba(15, 25, 45, 0.9))"
        : "rgba(20, 20, 30, 0.7)"};
  transition: all 0.25s ease;
  display: flex;
  align-items: center;
  padding: 8px 12px;

  @media (min-width: 768px) {
    /* Картки ділять висоту колонки порівну — скільки б їх не було */
    height: auto;
    flex: 1 1 0;
    min-height: 0;
    /* Менші відступи: іконка + заголовок + підпис мають влізти навіть коли плиток вісім */
    padding: 3px 10px;
  }
  @media (min-width: 768px) and (max-width: 1023px) {
    padding: 3px 6px;
  }

  &:hover {
    transform: translateY(-2px);
    border-color: ${(props) => (props.$active ? "#00eeff" : "rgba(0, 238, 255, 0.6)")};
  }
`;

export const DesktopTwoRowIndicators = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(8, minmax(0, 1fr));
  gap: 2px;
  width: 100%;
  height: 84%;
  padding: 1px;
  box-sizing: border-box;
  /* Телефон: кожен ряд — за вищою з двох своїх плиток (ряди різні, без порожнечі).
     1fr тут не годиться: при висоті «за вмістом» він робить УСІ ряди як найвищий у сітці */
  @media (max-width: 767px) {
    height: auto;
    padding: 0;
    grid-template-rows: none;
    /* Мінімум — щоб плитка з одним рядком тексту не сплющувалась */
    grid-auto-rows: minmax(52px, auto);
  }

  @media (min-width: 768px) {
    /* На всю висоту вкладки — без порожнечі під останнім рядом плиток */
    height: 100%;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    /* Рядів стільки, скільки треба плиткам (частину можна сховати в меню ⚙),
       і всі однакові — ділять висоту порівну */
    grid-template-rows: none;
    /* Мінімум — щоб при відкритих «Показниках» плитки не сплющувались (тоді вкладка гортається) */
    grid-auto-rows: minmax(56px, 1fr);
    gap: 3px;
    padding: 4px;
  }
  /* Телефон: сітка з 6 частин — плитка на 3 частини = 2 в ряд, на 2 частини = 3 в ряд.
     По 3 в ряд — короткі плитки 5–10 (точка роси, тиск, хмарність, видимість, УФ, сніг) */
  @media (max-width: 767px) {
    grid-template-columns: repeat(6, minmax(0, 1fr));
    & > * { grid-column: span 3; }
    & > :nth-child(n + 5):nth-child(-n + 10) { grid-column: span 2; }
    & > :nth-child(odd):last-child { grid-column: span 6; }
    /* Хвіст після 10-ї (ґрунт, випаровування, поради дня) іде парами; якщо лишається одна —
       останні ТРИ стають рядом по 3, а не 2 + одна на всю ширину */
    @media (max-width: 479px) {
      & > :nth-child(n + 11):nth-child(odd):last-child,
      & > :nth-child(n + 11):nth-child(even):nth-last-child(2),
      & > :nth-child(n + 11):nth-child(odd):nth-last-child(3) { grid-column: span 2; }
    }
  }
  /* Від 480px (широкий телефон, планшет, ПК): по 4 в ряд. Сітка з 12 частин, щоб неповний
     хвіст ділився рівно, а не лишалась одна плитка на весь ряд:
     +1 → останні 5 = 3 + 2;  +2 → 2 по половині;  +3 → 3 по третині */
  @media (min-width: 480px) {
    grid-template-columns: repeat(12, minmax(0, 1fr));
    & > *,
    & > :nth-child(n + 5):nth-child(-n + 10),
    & > :nth-child(odd):last-child { grid-column: span 3; }
    /* +3 */
    & > :nth-child(4n + 1):nth-last-child(3),
    & > :nth-child(4n + 1):nth-last-child(3) ~ * { grid-column: span 4; }
    /* +2 */
    & > :nth-child(4n + 1):nth-last-child(2),
    & > :nth-child(4n + 1):nth-last-child(2) ~ * { grid-column: span 6; }
    /* +1: останні 5 → 3 по третині + 2 по половині */
    & > :nth-child(4n + 1):nth-last-child(5),
    & > :nth-child(4n + 1):nth-last-child(5) ~ * { grid-column: span 4; }
    & > :nth-child(4n + 1):nth-last-child(5) ~ :nth-last-child(-n + 2) { grid-column: span 6; }
  }
`;
export const IndicatorCard = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: ${props => props.$pad || "2px"};
  background: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  overflow: hidden;
  /* Телефон: мінімальні поля — у рядах по 3 кожен піксель ширини на рахунку */
  @media (max-width: 767px) {
    padding: 3px 2px;
  }
`;

export const IconBox = styled.div`
  font-size: ${props => props.$size || "24px"};
  line-height: ${props => props.$lh || "normal"};
  color: ${props => props.$color || "inherit"};
  opacity: ${props => props.$opacity ?? 1};
  transform: ${props => props.$rotate ? `rotate(${props.$rotate}deg)` : "none"};
  display: ${props => props.$rotate ? "inline-block" : "block"};
  @media (min-width: 1200px) {
    font-size: 40px;
  }
       @media (min-width: 768px) {
    font-size: 28px;
  }
  /* Телефон: без зайвої висоти рядка під іконкою */
  @media (max-width: 767px) {
    line-height: 1;
  }
`;

export const TextContent = styled.div`
  margin-top: ${props => props.$mt || "5px"};
  font-size: ${props => props.$size || "12px"};
  font-weight: ${props => props.$weight || "bold"};
  text-align: center;
  line-height: ${props => props.$lh || "normal"};
    @media (min-width: 1200px) {
    font-size: 14px;
  }
       @media (min-width: 768px) {
    font-size: 12px;
  }
  /* Телефон: текст ближче до іконки */
  @media (max-width: 767px) {
    margin-top: 3px;
  }
`;

export const SubText = styled.div`
  font-size: ${props => props.$size || "10px"};
  font-weight: ${props => props.$weight || "normal"};
  opacity: ${props => props.$opacity || 0.8};
   @media (min-width: 1200px) {
    font-size: 12px;
  }
     @media (min-width: 768px) {
    font-size: 10px;
  }
`;
export const MobileTabBar = styled.div`
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  border-bottom: 1px solid rgb(0, 238, 255);
  width: 100%;
  /* Щільне тло під вкладками: чорне в темній темі, біле у світлій — інакше підписи губляться на фото */
  background: ${(p) => (p.$isDarkMode ? "rgba(0, 0, 0, 0.85)" : "rgba(255, 255, 255, 0.92)")};

  @media (min-width: 768px) {
    display: none;
  }
`;

export const CurrentWeatherBanne = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  height: 100%;
  width: 100%;
  min-width: 0;
  min-height: 0;
  box-sizing: border-box;
  align-self: stretch;
`;

export const ChartScrollWrapper = styled.div`
  width: 100%;
  overflow-x: auto;
  &::-webkit-scrollbar {
    height: 10px;
  }
`;

export const ChartInnerContainer = styled.div`
  width: ${(props) =>
    typeof props.$width === "number" ? `${props.$width}px` : props.$width};
  height: ${(props) => props.$height || "200px"};
`;
