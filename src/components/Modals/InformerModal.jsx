import { useCallback, useEffect, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";
import { FiX } from "react-icons/fi";
import { FaBolt, FaNpm, FaPuzzlePiece } from "react-icons/fa6";
import { lockScroll } from "../../utils/scrollLock.js";
import {
  MODAL_HEADER_HEIGHT,
  ModalHeaderActions,
  ModalHeaderButton,
  ModalHeaderCloseButton,
} from "./modalHeaderButtons.js";
import InformerSection from "../Weather/InformerSection.jsx";
import i18n from "../../i18n/i18n.js";

// Модалка «Інформер для вашого сайту» — у стилі «Підтримайте нас» (колишній «Магазин»):
// на весь екран, липка шапка 48px, кнопки «іконка над підписом».
// Дві головні кнопки шапки — два способи підключення: «Швидко і зручно» (скрипт) і «npm».

const CLOSE_DURATION_MS = 400;

const slideIn = keyframes`
  0% { transform: translateY(100%) scale(0.5); opacity: 0; }
  100% { transform: translateY(0%) scale(1); opacity: 1; }
`;
const slideOut = keyframes`
  0% { transform: translateY(0%) scale(1); opacity: 1; }
  100% { transform: translateY(100%) scale(0.5); opacity: 0; }
`;

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(3px);
`;

const Container = styled.div`
  position: relative;
  width: 100%;
  height: 100%;
  overflow-y: auto;
  color: #fff;
  background: radial-gradient(120% 80% at 50% 0%, #0d2a3a 0%, #05080f 70%);
  animation: ${(p) => (p.$isClosing ? slideOut : slideIn)} ${CLOSE_DURATION_MS}ms ease-out forwards;

  &::-webkit-scrollbar {
    width: 8px;
  }
  &::-webkit-scrollbar-thumb {
    background: #00c2b0;
    border-radius: 10px;
  }
`;

const Header = styled.div`
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: ${MODAL_HEADER_HEIGHT}px;
  box-sizing: border-box;
  padding: 0 12px;
  background: rgba(5, 12, 20, 0.88);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border-bottom: 1px solid rgba(0, 255, 229, 0.4);
  --mhb-accent: var(--brand-aqua);
  --mhb-on-accent: #001014;
  --mhb-accent-hover: #6ffff0;
  --mhb-danger: #ff8a8a;

  @media (max-width: 560px) {
    padding: 0 6px;
  }
`;

const Title = styled.h2`
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  min-width: 0;
  font-size: 17px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  & > svg {
    color: var(--brand-aqua);
    flex: none;
  }
  @media (max-width: 560px) {
    display: none;
  }
`;

// Обрана кнопка способу — підсвічена акцентом
const ModeButton = styled(ModalHeaderButton)`
  ${(p) =>
    p.$active &&
    `
    color: var(--mhb-on-accent);
    background: var(--mhb-accent);
    border-color: var(--mhb-accent);
    &:hover { background: var(--mhb-accent-hover); }
  `}
  & > span {
    font-size: 10px;
    line-height: 1.1;
  }
`;

const Body = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 12px;
`;

const LABELS = {
  uk: { title: "Інформер для вашого сайту", fast: "Швидко і зручно", npm: "npm", close: "Закрити" },
  en: { title: "Weather widget for your site", fast: "Quick & easy", npm: "npm", close: "Close" },
};

const InformerModal = ({ tab = "script", onTabChange, onClose }) => {
  const [isClosing, setIsClosing] = useState(false);
  const timerRef = useRef(null);
  const lang = (i18n.language || "uk").startsWith("uk") ? "uk" : "en";
  const t = LABELS[lang];

  const handleClose = useCallback(() => {
    if (timerRef.current) return;
    setIsClosing(true);
    timerRef.current = setTimeout(onClose, CLOSE_DURATION_MS);
  }, [onClose]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") handleClose();
    };
    const unlock = lockScroll();
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      unlock();
    };
  }, [handleClose]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  return (
    <Overlay onClick={handleClose}>
      <Container role="dialog" aria-modal="true" aria-label={t.title} $isClosing={isClosing} onClick={(e) => e.stopPropagation()}>
        <Header>
          <Title>
            <FaPuzzlePiece aria-hidden="true" />
            {t.title}
          </Title>
          <ModalHeaderActions>
            <ModeButton type="button" $active={tab === "script"} aria-pressed={tab === "script"} onClick={() => onTabChange("script")}>
              <FaBolt aria-hidden="true" />
              <span>{t.fast}</span>
            </ModeButton>
            <ModeButton type="button" $active={tab !== "script"} aria-pressed={tab !== "script"} onClick={() => onTabChange("react")}>
              <FaNpm aria-hidden="true" />
              <span>{t.npm}</span>
            </ModeButton>
            <ModalHeaderCloseButton type="button" $thinIcon onClick={handleClose}>
              <FiX aria-hidden="true" />
              <span>{t.close}</span>
            </ModalHeaderCloseButton>
          </ModalHeaderActions>
        </Header>
        <Body>
          <InformerSection isDarkMode inModal tab={tab} onTabChange={onTabChange} />
        </Body>
      </Container>
    </Overlay>
  );
};

export default InformerModal;
