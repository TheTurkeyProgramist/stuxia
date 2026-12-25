import styled, { keyframes } from "styled-components";
import { BsLightningChargeFill } from "react-icons/bs";
import i18n from "../../i18n/i18n.js";

/* ⚡ біля міста, погоду для якого готує сервер Стихії (як у пошуку міст у Hero) */
const serverBoltGlow = keyframes`
  0%, 100% { box-shadow: 0 0 3px rgba(250, 204, 21, 0.35); }
  50% { box-shadow: 0 0 9px rgba(250, 204, 21, 0.9); }
`;
const ServerBoltMark = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 19px;
  height: 19px;
  margin-left: 7px;
  vertical-align: -4px;
  border-radius: 50%;
  border: 1px solid #ffd60a;
  background: #14110a;
  color: #ffd60a;
  animation: ${serverBoltGlow} 2.4s ease-in-out infinite;
  svg {
    width: 11px;
    height: 11px;
  }
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;
export const ServerBolt = () => (
  <ServerBoltMark title={i18n.t("hero.server.hint")} aria-label={i18n.t("hero.server.hint")} role="img">
    <BsLightningChargeFill aria-hidden="true" />
  </ServerBoltMark>
);
