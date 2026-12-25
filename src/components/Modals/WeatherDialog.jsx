// Вікно для «Поділитися погодою»
import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { BiX } from "react-icons/bi";
import i18n from "../../i18n/i18n.js";

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.65);
  z-index: 3000;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 12px;
`;

const Content = styled.div`
  background: ${(p) => (p.$isDarkMode ? "#1c1c1f" : "#fff")};
  color: ${(p) => (p.$isDarkMode ? "#fff" : "#000")};
  border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)")};
  border-radius: 14px;
  width: 100%;
  max-width: ${(p) => p.$width}px;
  max-height: 94vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  overflow: hidden;
`;

const Head = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  border-bottom: 1px solid rgba(128, 128, 128, 0.25);

  h2 {
    margin: 0;
    font-size: 17px;
  }

  button {
    display: inline-flex;
    background: transparent;
    border: none;
    color: inherit;
    font-size: 26px;
    cursor: pointer;
  }
`;

const Body = styled.div`
  min-height: 0;
  overflow-y: auto;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

export const DialogButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: none;
  border-radius: 8px;
  padding: 10px 18px;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  color: #222;
  background: linear-gradient(135deg, var(--brand-amber), #ff9a3d);
  &:disabled {
    opacity: 0.5;
    cursor: default;
  }
`;

const WeatherDialog = ({ title, isDarkMode, onClose, width = 520, children }) => {
  useEffect(() => {
    const onKeyDown = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return createPortal(
    <Overlay onClick={(e) => e.target === e.currentTarget && onClose()}>
      <Content $isDarkMode={isDarkMode} $width={width} role="dialog" aria-modal="true" aria-label={title}>
        <Head>
          <h2>{title}</h2>
          <button type="button" onClick={onClose} aria-label={i18n.t("newsWeather.ShareCompare.close")}>
            <BiX />
          </button>
        </Head>
        <Body>{children}</Body>
      </Content>
    </Overlay>,
    document.body,
  );
};

export default WeatherDialog;
