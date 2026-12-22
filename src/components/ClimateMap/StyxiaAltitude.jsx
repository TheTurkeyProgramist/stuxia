// Вибір висоти — випадаючий список праворуч, як у Ventusky, з плавним розгортанням.
import React, { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { FiChevronDown } from "react-icons/fi";
import { LuMountain } from "react-icons/lu";
import { altitudeText } from "./styxiaDays.js";

const EASE = [0.22, 1, 0.36, 1];

// Стоїть у ряду швидких кнопок (усередині Dock): на планшеті й ПК — після «Сховати»,
// на телефоні — поверх місця, залишеного для нього в першому ряду (праворуч, біля «Місто»)
const Box = styled(motion.div)`
  position: relative;
  flex-shrink: 0;
  z-index: ${(p) => (p.$open ? 5 : 2)};

  @container (max-width: 600px) {
    position: absolute;
    top: 0;
    right: 0;
  }
`;

const surface = `
  border: 1px solid rgba(255, 214, 130, 0.4);
  background: rgba(14, 17, 30, 0.94);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  color: #fff;
  font-weight: 700;
  font-family: var(--font-family);
`;

const Toggle = styled.button`
  ${surface}
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 0 10px;
  border-radius: 4px;
  font-size: 11px;
  white-space: nowrap;
  cursor: pointer;

  /* Іконка висоти над значенням, як у швидких кнопок */
  .alt-icon {
    font-size: 16px;
    color: #ffd88a;
    flex-shrink: 0;
  }

  .alt-value {
    display: flex;
    align-items: center;
    gap: 3px;
    line-height: 1.1;
  }

  .alt-chevron {
    color: #ffd88a;
    transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  }

  &[aria-expanded="true"] .alt-chevron {
    transform: rotate(180deg);
  }

  &:focus-visible {
    outline: 2px solid #ffd166;
  }

  /* висота — як у швидких кнопок ліворуч */
  box-sizing: border-box;
  height: 40px;

  @container (max-width: 600px) {
    flex-direction: row;
    gap: 4px;
    height: 32px;
    width: 64px;
    padding: 0 4px;
    font-size: 10px;
    overflow: hidden;

    .alt-icon {
      font-size: 14px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .alt-chevron {
      transition: none;
    }
  }
`;

// Рамка анімує висоту, а гортається вкладений список; випадає під кнопкою, не зсуваючи ряд
const Drop = styled(motion.div)`
  ${surface}
  position: absolute;
  top: calc(100% + 4px);
  right: 0;
  display: flex;
  flex-direction: column;
  max-height: min(60vh, 420px);
  overflow: hidden;
  border-radius: 6px;
`;

const List = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-height: 0;
  padding: 4px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
`;

const Item = styled.button`
  flex-shrink: 0;
  padding: 6px 10px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 12px;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.2s;

  &:hover {
    background: rgba(255, 255, 255, 0.12);
  }

  &[aria-pressed="true"] {
    background: linear-gradient(135deg, #ffe29a 0%, #ffb02e 48%, #f07a00 100%);
    color: #2a1500;
  }

  &:focus-visible {
    outline: 2px solid #ffd166;
    outline-offset: -2px;
  }
`;

const StyxiaAltitude = ({ levels, value, onChange, lang, distance, label, motionProps }) => {
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  const toggleRef = useRef(null);
  const reduced = useReducedMotion();

  const text = (meters) => altitudeText(meters, lang, distance);

  const close = () => {
    setOpen(false);
    toggleRef.current.focus({ preventScroll: true });
  };

  // Список закривається кліком повз нього та клавішею Esc
  useEffect(() => {
    if (!open) return undefined;
    const doc = boxRef.current.ownerDocument;
    const onDown = (e) => {
      if (!boxRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    doc.addEventListener("pointerdown", onDown);
    doc.addEventListener("keydown", onKey);
    return () => {
      doc.removeEventListener("pointerdown", onDown);
      doc.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <Box {...motionProps} ref={boxRef} $open={open}>
      <Toggle ref={toggleRef} type="button" aria-expanded={open} aria-label={`${label}: ${text(value)}`} title={label} onClick={() => setOpen((shown) => !shown)}>
        <LuMountain className="alt-icon" aria-hidden="true" />
        <span className="alt-value">
          {text(value)}
          <FiChevronDown className="alt-chevron" aria-hidden="true" />
        </span>
      </Toggle>
      <AnimatePresence>
        {open && (
          <Drop
            role="group"
            aria-label={label}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.3, ease: EASE }}
          >
            <List>
              {levels.map((meters) => (
                <Item
                  key={meters}
                  type="button"
                  aria-pressed={meters === value}
                  onClick={() => {
                    onChange(meters);
                    close();
                  }}
                >
                  {text(meters)}
                </Item>
              ))}
            </List>
          </Drop>
        )}
      </AnimatePresence>
    </Box>
  );
};

export default StyxiaAltitude;
