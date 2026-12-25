import { useState, useEffect, useRef } from "react";
import styled, { keyframes } from "styled-components";
import { BiCog } from "react-icons/bi";
import { useAnimationsDisabled } from "../../../utils/animationsPref";
import i18n from "../../../i18n/i18n.js";
import {
  SIDE_CARD_INNER_STYLE, SIDE_CARD_ICON_STYLE, SIDE_CARD_TEXT_STYLE,
} from "./styles/cardLayoutStyles.js";
import { NameCardItem, SubNameCardItem } from "./styles/tileStyles.js";

/* Плитка «Налаштування»: шестерня різко обертається і перетворюється на іконку одного
   з налаштувань (підпис теж міняється), потім так само повертається в шестерню */
const settingsSpinIn = keyframes`
  0% { transform: rotate(-300deg) scale(0.3); opacity: 0; }
  70% { transform: rotate(15deg) scale(1.12); opacity: 1; }
  100% { transform: rotate(0deg) scale(1); opacity: 1; }
`;
const settingsTextIn = keyframes`
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: none; }
`;
const SettingsCycleIcon = styled.span`
  display: inline-flex;
  animation: ${settingsSpinIn} 0.55s cubic-bezier(0.2, 0.9, 0.3, 1) both;
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;
export const SettingsCycleText = styled.span`
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  animation: ${settingsTextIn} 0.35s ease both;
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// Скільки стоїть шестерня і скільки — іконка налаштування
const SETTINGS_GEAR_MS = 3500;
const SETTINGS_STEP_MS = 2200;

/** Вміст плитки «Налаштування». Окремий компонент: таймер перемальовує лише плитку,
    а не всю картку. Крутиться, тільки поки плитку видно і меню закрите.
    title / idleIcon / idleColor / idleText — щоб так само «оживити» й інші плитки (Смарт-прогноз) */
export const SettingsTileContent = ({ active, steps, title, idleIcon, idleColor = "#a78bfa", idleText }) => {
  const animationsDisabled = useAnimationsDisabled();
  const iconRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  // -1 — шестерня, інакше номер налаштування в steps
  const [stepIndex, setStepIndex] = useState(-1);
  const nextStepRef = useRef(0);

  useEffect(() => {
    const el = iconRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const isCycling = isVisible && !active && !animationsDisabled && !reducedMotion && steps.length > 0;

  useEffect(() => {
    if (!isCycling) {
      setStepIndex(-1);
      return undefined;
    }
    const timer = setTimeout(
      () => {
        if (stepIndex === -1) {
          const next = nextStepRef.current % steps.length;
          nextStepRef.current = next + 1;
          setStepIndex(next);
        } else {
          setStepIndex(-1);
        }
      },
      stepIndex === -1 ? SETTINGS_GEAR_MS : SETTINGS_STEP_MS,
    );
    return () => clearTimeout(timer);
  }, [isCycling, stepIndex, steps.length]);

  const step = stepIndex >= 0 ? steps[stepIndex] : null;
  const Icon = step ? step.Icon : idleIcon || BiCog;

  return (
    <div style={SIDE_CARD_INNER_STYLE}>
      <div ref={iconRef} style={{ ...SIDE_CARD_ICON_STYLE, color: step ? step.color : idleColor }}>
        <SettingsCycleIcon key={stepIndex}>
          <Icon />
        </SettingsCycleIcon>
      </div>
      <div style={SIDE_CARD_TEXT_STYLE}>
        <NameCardItem $active={active}>{title ?? i18n.t("newsWeather.Weather.nalashtuvannia")}</NameCardItem>
        <SubNameCardItem $active={active}>
          <SettingsCycleText key={stepIndex}>{step ? step.text : idleText ?? i18n.t("newsWeather.Weather.usiNalashtuvanniaKartky")}</SettingsCycleText>
        </SubNameCardItem>
      </div>
    </div>
  );
};
