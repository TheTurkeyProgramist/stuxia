import React from "react";
import styled from "styled-components";
import { TECH_STACK } from "../Hero/HeroCredits.jsx";
import i18n from "../../i18n/i18n.js";

// Розділ «Працює на базі» в довідці: сервіси, на яких зроблена Стихія (раніше — картка внизу Hero)
const Wrap = styled.section`
  box-sizing: border-box;
  margin: 10px auto 6px;
  width: 100%;
  max-width: 1500px;
  padding: clamp(10px, 1.2vw, 16px);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 0;
  background:
    radial-gradient(900px 260px at 0% 0%, rgba(127, 243, 230, 0.12), transparent 70%),
    #0e2227;
  color: #ffffff;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);

  h3 { margin: 0 0 10px; font-size: clamp(16px, 1.5vw, 19px); }
`;
const Icons = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;

  img,
  svg {
    width: 28px;
    height: 28px;
    object-fit: contain;
    filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.5));
    transition: transform 0.2s ease;
  }
  img:hover,
  svg:hover { transform: scale(1.15); }
`;

const PoweredBySection = () => (
  <Wrap aria-label={i18n.t("ui.HeroCredits.pratsiuieNaBazi")}>
    <h3>{i18n.t("ui.HeroCredits.pratsiuieNaBazi").replace(/:$/, "")}</h3>
    <Icons>
      {TECH_STACK.map(({ Icon, src, color, title }) =>
        src ? (
          <img key={title} src={src} alt={title} title={title} />
        ) : (
          <Icon key={title} style={{ color }} title={title} aria-label={title} />
        ),
      )}
    </Icons>
  </Wrap>
);

export default PoweredBySection;
