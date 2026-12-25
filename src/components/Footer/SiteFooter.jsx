// Футер сайту під піксельною сценою: посилання, випадкова фраза, копірайт і версія з індиком.
// Раніше фраза й версія кілька секунд висіли поверх сайту під час відкриття (HeroCredits).
import styled from "styled-components";
import { useTranslation } from "react-i18next";
import { FaCircleQuestion, FaCommentDots, FaFileLines } from "react-icons/fa6";
import { TurkeyDot } from "../Loader/TurkeyDot.jsx";
import { MONTH_SCENES } from "../PixelFestive/monthScenes.js";
import { APP_VERSION } from "../../utils/appVersion.js";
import { useToday } from "../PixelFestive/useToday.js";

const FEEDBACK_EMAIL = "theturkeystudio@gmail.com";
const CASTLE_FLOOR = "#5c3d27"; // дубова підлога замку в піксельній сцені
const CASTLE_SHADE = "#3f2a1b";
const FADE = "72px";

const Foot = styled.footer`
  --base: ${(p) => (p.$dark ? "#0f1724" : "#ececec")};
  position: relative;
  /* Як і піксельна сцена: фон hero (position: fixed) живе в шарі z-index: 1 */
  z-index: 2;
  box-sizing: border-box;
  width: 100%;
  padding: calc(${FADE} * 0.7) 16px 16px;
  color: ${(p) => (p.$dark ? "#cbd5e1" : "#4b5563")};
  /* Земля сцени плавно, через колір її пагорбів, переходить у колір футера; по боках — м'які кольорові плями */
  background:
    linear-gradient(
      to bottom,
      ${(p) => p.$ground},
      color-mix(in srgb, ${(p) => p.$ground} 45%, ${(p) => p.$shade}) calc(${FADE} * 0.22),
      color-mix(in srgb, ${(p) => p.$shade} 65%, transparent) calc(${FADE} * 0.5),
      color-mix(in srgb, ${(p) => p.$shade} 22%, transparent) calc(${FADE} * 0.78),
      transparent ${FADE}
    ),
    radial-gradient(420px 170px at 16% 74%, ${(p) => (p.$dark ? "rgba(56,130,246,0.2)" : "rgba(147,197,253,0.5)")}, transparent),
    radial-gradient(420px 170px at 50% 62%, ${(p) => (p.$dark ? "rgba(250,204,21,0.09)" : "rgba(253,224,130,0.42)")}, transparent),
    radial-gradient(420px 170px at 84% 74%, ${(p) => (p.$dark ? "rgba(74,222,128,0.13)" : "rgba(190,242,140,0.45)")}, transparent),
    var(--base);
  font-size: 15px;
  line-height: 1.45;
  text-align: center;
  /* Поза екраном футер не малюється — індик і зірочки фрази не крутяться даремно */
  content-visibility: auto;
  contain-intrinsic-size: auto 215px;

  @media (max-width: 767px) {
    padding: calc(${FADE} * 0.55) 8px calc(12px + env(safe-area-inset-bottom, 0px));
  }
`;

/* Одна суцільна панель: іконка над підписом, як кнопки прогнозу */
const Links = styled.nav`
  /* Над іскрами фрази */
  position: relative;
  z-index: 1;
  display: flex;
  gap: 1px;
  max-width: 560px;
  margin: 0 auto;
  overflow: hidden;
  border: 1px solid ${(p) => (p.$dark ? "rgba(255,255,255,0.22)" : "rgba(63,42,27,0.28)")};
  border-radius: 12px;
  background: ${(p) => (p.$dark ? "rgba(255,255,255,0.22)" : "rgba(63,42,27,0.28)")};

  a,
  button {
    flex: 1 1 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-width: 0;
    min-height: 58px;
    padding: 7px 6px;
    border: 0;
    background: ${(p) => (p.$dark ? "#172136" : "#fbf8f4")};
    color: ${(p) => (p.$dark ? "#e2e8f0" : "#1f2937")};
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.2;
    text-decoration: none;
    overflow-wrap: anywhere;
    cursor: pointer;
    transition: background 0.2s ease;
  }
  svg {
    flex: none;
    font-size: 18px;
    color: ${(p) => (p.$dark ? "#ffb36c" : "#5c3d27")};
  }
  a:hover,
  button:hover {
    background: ${(p) => (p.$dark ? "#22304d" : "#f0e6da")};
  }
  a:focus-visible,
  button:focus-visible {
    outline: 2px solid ${(p) => (p.$dark ? "#ffb36c" : "#5c3d27")};
    outline-offset: -3px;
  }
`;

const Phrase = styled.div`
  isolation: isolate;
  /* Фраза вантажується мовою сайту трохи пізніше — місце під неї є одразу */
  min-height: 1.45em;
  margin: 12px auto 10px;
  max-width: 760px;
  text-wrap: balance;
  font-style: italic;
  font-weight: 600;
  color: ${(p) => (p.$dark ? "#7dd3fc" : "#075985")};

  /* Іскри — за текстом, а не поверх літер */
  > div > span {
    z-index: -1;
  }
  /* Нова фраза світиться бірюзовим — на світлому футері його не прочитати */
  > div {
    ${(p) => !p.$dark && "color: inherit; text-shadow: none;"}
  }
  > div::before {
    ${(p) => !p.$dark && "color: #b45309;"}
  }
`;

const Bottom = styled.div`
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px 18px;
  font-size: 13px;
  text-wrap: balance;

  p {
    margin: 0;
  }
`;

const Version = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 8px 3px 12px;
  border-radius: 10px;
  background: ${(p) => (p.$dark ? "rgba(255,255,255,0.1)" : "#1f2937")};
  color: #fff;
  font-weight: 600;
`;

export default function SiteFooter({ isDarkMode, phrase, onOpenAgreement, onOpenHelp }) {
  const { t } = useTranslation();
  const scene = MONTH_SCENES[useToday().getMonth()];

  return (
    <>
    <div className="skin-panda" aria-hidden="true" />
    <Foot $dark={isDarkMode} $ground={scene.castle ? CASTLE_FLOOR : scene.ground} $shade={scene.castle ? CASTLE_SHADE : scene.hillFar}>
      <Links $dark={isDarkMode} aria-label={t("ui.SiteFooter.links")}>
        <button type="button" onClick={onOpenAgreement}>
          <FaFileLines aria-hidden="true" />
          {t("ui.SiteFooter.agreement")}
        </button>
        <button type="button" onClick={onOpenHelp}>
          <FaCircleQuestion aria-hidden="true" />
          {t("ui.Header.dovidka")}
        </button>
        <a href={`mailto:${FEEDBACK_EMAIL}`} data-skin-btn="">
          <FaCommentDots aria-hidden="true" />
          {t("ui.SiteFooter.feedback")}
        </a>
      </Links>
      <Phrase $dark={isDarkMode}>{phrase}</Phrase>
      <Bottom>
        <p>{`© ${t("ui.HeroCredits.2026StuxiaVsiPrava", { year: new Date().getFullYear() })}`}</p>
        <Version $dark={isDarkMode}>
          {t("ui.HeroCredits.v100", { version: APP_VERSION })}
          <TurkeyDot />
        </Version>
      </Bottom>
    </Foot>
    </>
  );
}
