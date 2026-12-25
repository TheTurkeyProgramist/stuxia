import { Suspense } from "react";
import styled, { keyframes, css } from "styled-components";
import i18n from "../i18n/i18n.js";
import { PixelFestiveFooter, SiteFooter } from "./lazyComponents.jsx";

const phraseFlyOut = keyframes`
  0% { opacity: 0; transform: translate(calc(var(--x) * 0.1), calc(var(--y) * 0.1)) scale(0.5); }
  20% { opacity: 1; }
  80% { opacity: 0.8; }
  100% { opacity: 0; transform: translate(var(--x), var(--y)) scale(1.2); }
`;

const ParticleSymbol = styled.span`
  position: absolute;
  top: 50%;
  left: 50%;
  /* Середина іскри — на середині фрази, інакше вона звисає на копірайт */
  margin: -10px 0 0 -7px;
  line-height: 20px;
  pointer-events: none;
  color: ${(props) => (props.$isNew ? "#94fffa" : "#ffb36c")};
  font-size: 14px;
  z-index: 10001;
  animation: ${phraseFlyOut} 3s ease-out infinite;
  animation-delay: ${(props) => props.$delay}s;
  --x: ${(props) => props.$x}px;
  --y: ${(props) => props.$y}px;
`;

const LoadingPhraseWrapper = styled.div`
  position: relative;
  display: inline-block;
  transition: all 0.5s ease;
  ${(props) =>
    props.$isNew &&
    css`
      color: #94fffa;
      text-shadow: 0 0 12px rgba(148, 255, 250, 0.9);
      font-weight: bold;
      &::before {
        /* Підпис мовою сайту — з атрибута data-new-label */
        content: attr(data-new-label) ": ";
        font-size: 0.8em;
        color: orange;
      }
    `}
`;

// Назва угоди у faqData.json — за нею довідка знаходить питання
const AGREEMENT_QUESTION = "Угода користувача";

const AppFooter = ({
  isDarkMode, loadingPhraseText, phraseData, phraseParticles, setHelpQuestion, setIsUserSearchOpen,
}) => (
  <Suspense fallback={null}>
    <PixelFestiveFooter />
    <SiteFooter
      isDarkMode={isDarkMode}
      onOpenAgreement={() => {
        setHelpQuestion(AGREEMENT_QUESTION);
        setIsUserSearchOpen(true);
      }}
      onOpenHelp={() => setIsUserSearchOpen(true)}
      phrase={
        loadingPhraseText && (
          <LoadingPhraseWrapper
            $isNew={phraseData.isNew}
            data-new-label={i18n.t("newsWeather.News.nove")}
          >
            {loadingPhraseText}
            {phraseParticles.map((p) => (
              <ParticleSymbol
                key={p.id}
                $x={p.x}
                $y={p.y}
                $delay={p.delay}
                $isNew={phraseData.isNew}
              >
                ✧
              </ParticleSymbol>
            ))}
          </LoadingPhraseWrapper>
        )
      }
    />
  </Suspense>
);

export default AppFooter;
