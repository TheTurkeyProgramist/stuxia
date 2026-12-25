import styled from "styled-components";
import { BiCog } from "react-icons/bi";
import i18n from "../../../i18n/i18n.js";

/* Підказка під назвою головної картки, коли показано Київ замість GPS-локації */
/* Звичайний текст з іконкою всередині рядка — переноситься словами, а не стовпчиком */
const LocationHintText = styled.p`
  margin: 2px 0 0;
  font-size: 11px;
  line-height: 1.3;
  color: ${(props) => (props.$isDarkMode ? "#fcfcfc" : "#555")};
  opacity: 0.85;
  /* inline-block: загальні стилі роблять svg блоком, і шестерня падала на окремий рядок */
  svg {
    display: inline-block;
    font-size: 13px;
    vertical-align: -2px;
  }
  @media (max-width: 767px) {
    font-size: 9px;
    svg {
      font-size: 11px;
    }
  }
`;
export const LocationHint = ({ isDarkMode }) => (
  <LocationHintText $isDarkMode={isDarkMode}>
    {i18n.t("newsWeather.Weather.natysnit")} <BiCog aria-label={i18n.t("newsWeather.Weather.shesterniu")} /> {i18n.t("newsWeather.Weather.dliaSvoieiLokatsii")}
  </LocationHintText>
);
