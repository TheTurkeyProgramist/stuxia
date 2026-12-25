import React, { useEffect, useState, useRef, useCallback } from 'react';
import styled, { keyframes } from 'styled-components';
import { useTutorial } from './TutorialContext.jsx';
import dominoStill from '../../media/characters/kate-and-domino-still.webp?w=240&format=webp&quality=78';
import { getPageScroller } from '../../utils/siteMirror';
import { useTurkeyScene } from '../../utils/turkeyScene.js';

import i18n from "../../i18n/i18n.js";
const ACCENT = '#ffb36c';
const TOTAL_STEPS = 7;

const fadeIn = keyframes`
  from { opacity: 0; transform: scale(0.9); }
  to { opacity: 1; transform: scale(1); }
`;

const fadeOut = keyframes`
  from { opacity: 1; transform: scale(1); }
  to { opacity: 0; transform: scale(0.9); }
`;

const bob = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
`;

const pulse = keyframes`
  0%, 100% { box-shadow: 0 0 0 9999px rgba(0,0,0,0.62), 0 0 0 0 rgba(255,179,108,0.55); }
  50% { box-shadow: 0 0 0 9999px rgba(0,0,0,0.62), 0 0 0 8px rgba(255,179,108,0); }
`;

const panelSurface = `
  background: linear-gradient(160deg, rgba(28, 20, 12, 0.95) 0%, rgba(10, 10, 16, 0.97) 100%);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 179, 108, 0.55);
  box-shadow: 0 14px 36px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.06);
  color: #fff;
`;

const primaryButton = `
  background: linear-gradient(135deg, #ffca91, #ff9d48);
  color: #1a0800;
  border: none;
  font-weight: 700;
  cursor: pointer;
  transition: filter 0.15s ease, transform 0.15s ease;
  &:hover:not(:disabled) { filter: brightness(1.06); transform: translateY(-1px); }
  &:disabled { opacity: 0.55; cursor: default; }
  &:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
`;

const CornerPrompt = styled.div`
  ${panelSurface}
  position: fixed;
  bottom: calc(70px + var(--header-float-bottom, 0px));
  right: 12px;
  width: 260px;
  box-sizing: border-box;
  padding: 12px 14px;
  border-radius: 16px;
  z-index: 10000;
  animation: ${(p) => (p.$closing ? fadeOut : fadeIn)} 0.3s ease-out forwards;
  pointer-events: ${(p) => (p.$closing ? 'none' : 'auto')};

  /* Телефон: під шапкою бейдж закривав пошук міста, а великий блок знизу — кнопку «Погода».
     Тому тут це низька смужка в один рядок біля нижнього краю */
  @media (max-width: 767px) {
    top: auto;
    bottom: calc(10px + max(env(safe-area-inset-bottom, 0px), var(--header-float-bottom, 0px)));
    left: 10px;
    right: 10px;
    width: auto;
    padding: 8px 8px 8px 10px;
    border-radius: 14px;
    display: flex;
    align-items: center;
    gap: 8px;

    /* Поки людина друкує в полі (клавіатура відкрита), смужка не заважає підказкам міст */
    :root:has(input:focus, textarea:focus) & { display: none; }
  }
`;

const CornerHead = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
  padding-right: 22px;

  @media (max-width: 767px) {
    flex: 1;
    min-width: 0;
    margin: 0;
    padding: 0;
    gap: 8px;
    & > div:first-child { width: 36px; height: 36px; }
  }
`;

const CornerTitle = styled.div`
  font-size: 14px;
  font-weight: 700;
  line-height: 1.3;
  span { display: block; font-size: 11px; font-weight: 500; color: rgba(255,255,255,0.65); }
`;

const CornerButton = styled.button`
  ${primaryButton}
  width: 100%;
  border-radius: 10px;
  padding: 9px 12px;
  font-size: 14px;

  @media (max-width: 767px) {
    width: auto;
    flex-shrink: 0;
    padding: 8px 12px;
    font-size: 13px;
  }
`;

const CornerHint = styled.div`
  margin-top: 8px;
  font-size: 11px;
  line-height: 1.35;
  color: rgba(255,255,255,0.6);

  @media (max-width: 767px) { display: none; }
`;

const CornerClose = styled.button`
  position: absolute;
  top: 8px;
  right: 8px;
  width: 26px;
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255,255,255,0.08);
  border: 1px solid rgba(255,255,255,0.18);
  border-radius: 50%;
  color: rgba(255,255,255,0.8);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
  transition: background 0.15s ease;
  &:hover { background: rgba(255,255,255,0.2); color: #fff; }

  @media (max-width: 767px) {
    position: static;
    flex-shrink: 0;
    order: 3;
  }
`;

// Маленький Доміно: кадр відео 16:9 з великими прозорими полями — обрізаємо до самого індика
const MascotFrame = styled.div`
  flex-shrink: 0;
  width: ${(p) => p.$size}px;
  height: ${(p) => p.$size}px;
  border-radius: 50%;
  overflow: hidden;
  position: relative;
  background: radial-gradient(circle at 50% 60%, rgba(255,179,108,0.35) 0%, rgba(255,179,108,0.08) 70%);
  border: 1px solid rgba(255,179,108,0.45);
  animation: ${bob} 2.6s ease-in-out infinite;

  img {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 170%;
    transform: translate(-50%, -50%);
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) { animation: none; }
`;

const PopoverContainer = styled.div`
  ${panelSurface}
  position: fixed;
  width: min(320px, calc(100vw - 20px));
  box-sizing: border-box;
  padding: 14px 14px 12px;
  border-radius: 16px;
  z-index: 10002;
  pointer-events: auto;
  transition: opacity 0.3s ease, top 0.3s ease, left 0.3s ease;
`;

const PopoverHead = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
`;

const PopoverMeta = styled.div`
  flex: 1;
  min-width: 0;
`;

const PopoverName = styled.div`
  font-size: 14px;
  font-weight: 700;
  color: ${ACCENT};
`;

const StepLabel = styled.div`
  font-size: 11px;
  color: rgba(255,255,255,0.6);
  margin: 2px 0 6px;
`;

const Progress = styled.div`
  display: flex;
  gap: 3px;
`;

const ProgressDot = styled.span`
  flex: 1;
  height: 4px;
  border-radius: 999px;
  background: ${(p) => (p.$done ? ACCENT : 'rgba(255,255,255,0.15)')};
  transition: background 0.3s ease;
`;

const PopoverText = styled.div`
  white-space: pre-wrap;
  font-size: 14px;
  line-height: 1.5;
  color: #f3eee8;
`;

const PopoverActions = styled.div`
  display: flex;
  gap: 8px;
  margin-top: 12px;
  align-items: center;
  justify-content: space-between;
`;

const NextButton = styled.button`
  ${primaryButton}
  padding: 7px 16px;
  border-radius: 9px;
  font-size: 13px;
`;

const SkipAllButton = styled.button`
  background: transparent;
  color: rgba(255,255,255,0.6);
  border: none;
  padding: 6px 4px;
  cursor: pointer;
  font-size: 12px;
  &:hover { color: #fff; text-decoration: underline; }
`;

const HighlightOutline = styled.div`
  position: fixed;
  border: 2px solid ${ACCENT};
  border-radius: 12px;
  pointer-events: none;
  z-index: 10001;
  transition: top 0.3s ease, left 0.3s ease, width 0.3s ease, height 0.3s ease;
  box-shadow: 0 0 0 9999px rgba(0,0,0,0.62);
  animation: ${pulse} 1.8s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) { animation: none; }
`;

// Пасхалка: у пошуку міста одна буква й тиша → Доміно жартує. Лише один раз на пристрої.
const QUIP_SEEN_KEY = 'domino_quip_speechless_seen';
const QUIP_IDLE_MS = 8000;
const QUIP_VISIBLE_MS = 6500;
const QUIP_TEXT = () => (i18n.t("ui.DominoTutorial.bachuStykhiiaTebeVrazyla"));

const QuipBubble = styled.div`
  ${panelSurface}
  position: fixed;
  z-index: 10000;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: min(320px, calc(100vw - 20px));
  box-sizing: border-box;
  padding: 8px 12px 8px 8px;
  border-radius: 14px;
  cursor: pointer;
  animation: ${fadeIn} 0.25s ease-out;

  /* Хвостик до поля пошуку */
  &::before {
    content: '';
    position: absolute;
    top: -6px;
    left: 22px;
    width: 10px;
    height: 10px;
    background: rgba(28, 20, 12, 0.95);
    border-left: 1px solid rgba(255, 179, 108, 0.55);
    border-top: 1px solid rgba(255, 179, 108, 0.55);
    transform: rotate(45deg);
  }

  b { display: block; font-size: 12px; color: ${ACCENT}; }
  span { font-size: 13px; line-height: 1.4; color: #f3eee8; }

  @media (prefers-reduced-motion: reduce) { animation: none; }
`;

const getHeroInput = () => document.querySelector('input[name="hero-city-search"]');

const DominoQuip = () => {
  const [pos, setPos] = useState(null);
  const doneRef = useRef(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(QUIP_SEEN_KEY) === '1') return;
    } catch { /* приватний режим — просто покажемо */ }

    let idleTimer;
    let hideTimer;
    const hide = () => {
      clearTimeout(hideTimer);
      setPos(null);
    };

    const show = () => {
      const input = getHeroInput();
      // Перевіряємо ще раз: значення могло змінитися без події (вибір підказки, очищення)
      if (!input || [...input.value.trim()].length !== 1) return;
      const rect = input.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      doneRef.current = true;
      try { localStorage.setItem(QUIP_SEEN_KEY, '1'); } catch { /* ignore */ }
      setPos({ top: rect.bottom + 10, left: Math.max(10, rect.left) });
      hideTimer = setTimeout(hide, QUIP_VISIBLE_MS);
    };

    const onInput = (e) => {
      clearTimeout(idleTimer);
      hide();
      if (doneRef.current) return;
      if ([...(e.detail?.value || '').trim()].length === 1) idleTimer = setTimeout(show, QUIP_IDLE_MS);
    };

    window.addEventListener('domino-hero-input-change', onInput);
    // capture — сторінка може гортатися не у window, а у власному контейнері
    document.addEventListener('scroll', hide, { capture: true, passive: true });
    window.addEventListener('resize', hide);
    return () => {
      clearTimeout(idleTimer);
      clearTimeout(hideTimer);
      window.removeEventListener('domino-hero-input-change', onInput);
      document.removeEventListener('scroll', hide, { capture: true });
      window.removeEventListener('resize', hide);
    };
  }, []);

  if (!pos) return null;
  return (
    <QuipBubble style={pos} role="status" aria-live="polite" onClick={() => setPos(null)}>
      <DominoMascot size={40} />
      <div>
        <b>{i18n.t("ui.DominoTutorial.domino")}</b>
        <span>{QUIP_TEXT()}</span>
      </div>
    </QuipBubble>
  );
};

// Кружечок замалий, щоб заради нього крутити відео — досить картинки (і працює в Safari)
const DominoMascot = ({ size }) => {
  const scene = useTurkeyScene();
  return (
    <MascotFrame $size={size} aria-hidden="true">
      <img src={scene?.still ?? dominoStill} alt="" />
    </MascotFrame>
  );
};

const DominoTutorial = ({ user }) => {
  const {
    isActive,
    currentStep,
    showInitialModal,
    startTutorial,
    skipTutorial,
    refs,
    nextStep,
    jumpToStep,
    closeTutorial
  } = useTutorial();

  const [popoverStyle, setPopoverStyle] = useState({});
  const [highlightStyle, setHighlightStyle] = useState({ display: 'none' });
  const [popoverVisible, setPopoverVisible] = useState(true);
  const [skipDisabled, setSkipDisabled] = useState(false);
  const showTimerRef = useRef(null);
  const currentTargetRef = useRef(null);
  // Тримаємо віконце змонтованим на час анімації зникнення.
  const [promptMounted, setPromptMounted] = useState(false);

  useEffect(() => {
    if (showInitialModal) {
      setPromptMounted(true);
      return undefined;
    }
    const t = setTimeout(() => setPromptMounted(false), 300);
    return () => clearTimeout(t);
  }, [showInitialModal]);

  // Телефон: смужка «Почати навчання» fixed унизу й закривала низ сторінки (підвал).
  // Поки вона показана, додаємо під сторінкою відступ її висоти — низ можна прокрутити над нею
  const promptRef = useRef(null);
  useEffect(() => {
    const el = promptRef.current;
    if (!showInitialModal || !el) return undefined;
    const mq = window.matchMedia('(max-width: 767px)');
    const body = document.body;
    const prev = body.style.paddingBottom;
    const apply = () => {
      if (!mq.matches || getComputedStyle(el).display === 'none') {
        body.style.paddingBottom = prev;
        return;
      }
      // висота смужки + її відступ від краю (не getBoundingClientRect: анімація появи масштабує смужку)
      const gap = el.offsetHeight + (parseFloat(getComputedStyle(el).bottom) || 0);
      body.style.paddingBottom = `${Math.ceil(gap) + 8}px`;
    };
    apply();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(apply);
    ro?.observe(el);
    mq.addEventListener?.('change', apply);
    window.addEventListener('resize', apply);
    return () => {
      ro?.disconnect();
      mq.removeEventListener?.('change', apply);
      window.removeEventListener('resize', apply);
      body.style.paddingBottom = prev;
    };
  }, [showInitialModal]);

  const recalcPosition = useCallback((targetEl) => {
    if (!targetEl) return;
    const rect = targetEl.getBoundingClientRect();
    const top = Math.max(2, rect.top - 5);
    const left = Math.max(2, rect.left - 5);
    const width = Math.min(rect.width + 10, window.innerWidth - left - 2);
    const height = Math.min(rect.height + 10, window.innerHeight - top - 2);
    setHighlightStyle({ top, left, width, height });

    const popW = Math.min(320, window.innerWidth - 20);
    const popH = 250;
    let popTop = rect.bottom + 15;
    let popLeft = rect.left;
    if (popTop + popH > window.innerHeight) popTop = rect.top - popH - 10;
    if (popTop < 5) popTop = 5;
    if (popLeft + popW > window.innerWidth) popLeft = window.innerWidth - popW - 10;
    if (popLeft < 5) popLeft = 5;
    setPopoverStyle({ top: popTop, left: popLeft });
  }, []);

  // Lock scroll during tutorial
  useEffect(() => {
    if (!isActive) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [isActive]);

  // Per-step setup
  useEffect(() => {
    if (!isActive) return;
    const stepData = steps.find(s => s.step === currentStep);
    if (!stepData) { closeTutorial(); return; }
    setPopoverVisible(true);
    setSkipDisabled(false);
    if (stepData.onEnter) stepData.onEnter();
    if (stepData.autoAction) stepData.autoAction();

    const targetEl = stepData.targetName
      ? refs.current[stepData.targetName]
      : stepData.targetId
        ? document.getElementById(stepData.targetId)
        : null;
    currentTargetRef.current = targetEl;

    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const onResize = () => recalcPosition(targetEl);
      // Прокрутка плавна, а сторінка ще довантажується й зсувається — перевіряємо місце кілька разів
      const timers = [500, 1000, 1800].map((ms) => setTimeout(onResize, ms));
      window.addEventListener('resize', onResize);
      return () => { timers.forEach(clearTimeout); window.removeEventListener('resize', onResize); };
    } else {
      setHighlightStyle({ display: 'none' });
      setPopoverStyle({ top: '50%', left: '50%', transform: 'translate(-50%, -50%)' });
    }
  }, [currentStep, isActive]);

  // Step 1: hide popover while typing, show after 5s idle
  useEffect(() => {
    if (!isActive || currentStep !== 1) return;
    const handleInputChange = (e) => {
      const hasValue = e.detail && e.detail.value && e.detail.value.trim().length > 0;
      if (hasValue) {
        setPopoverVisible(false);
        clearTimeout(showTimerRef.current);
        showTimerRef.current = setTimeout(() => setPopoverVisible(true), 5000);
      } else {
        clearTimeout(showTimerRef.current);
        setPopoverVisible(true);
      }
    };
    window.addEventListener('domino-hero-input-change', handleInputChange);
    return () => {
      window.removeEventListener('domino-hero-input-change', handleInputChange);
      clearTimeout(showTimerRef.current);
    };
  }, [isActive, currentStep]);

  // Listen for city added → advance step 1
  useEffect(() => {
    if (!isActive) return;
    const handleNextAuto = () => {
      if (currentStep === 1) nextStep();
    };
    window.addEventListener('domino-next-step-auto', handleNextAuto);
    return () => window.removeEventListener('domino-next-step-auto', handleNextAuto);
  }, [isActive, currentStep, nextStep]);

  // Listen for gear click → advance step 3
  useEffect(() => {
    if (!isActive) return;
    const handleGear = () => {
      if (currentStep === 3) nextStep();
    };
    window.addEventListener('domino-weather-gear-clicked', handleGear);
    return () => window.removeEventListener('domino-weather-gear-clicked', handleGear);
  }, [isActive, currentStep, nextStep]);

  const steps = [
    {
      step: 1,
      targetName: 'heroInput',
      text: i18n.t("ui.DominoTutorial.pryvitIaDominoDavai"),
    },
    {
      step: 2,
      targetName: null,
      text: i18n.t("ui.DominoTutorial.chudovoATeperDavai"),
      autoAction: () => {
        setTimeout(() => {
          document.body.style.overflow = '';
          getPageScroller().scrollTo({ top: window.innerHeight, behavior: 'smooth' });
          setTimeout(() => {
            document.body.style.overflow = 'hidden';
            nextStep();
          }, 1500);
        }, 2000);
      },
      noSkip: true
    },
    {
      step: 3,
      targetName: 'weatherGear',
      text: i18n.t("ui.DominoTutorial.uTsiiKarttsiPokazano"),
    },
    {
      step: 4,
      // Секція карт у App має id="map" — спускаємось до неї й підсвічуємо
      targetId: 'map',
      text: i18n.t("ui.DominoTutorial.tutUsiKartyV"),
      onEnter: () => {
        window.dispatchEvent(new CustomEvent('domino-close-weather-settings'));
        window.dispatchEvent(new CustomEvent('domino-close-search'));
      }
    },
    {
      step: 5,
      targetName: 'newsHeader',
      text: i18n.t("ui.DominoTutorial.dodavaiSvoiDzherelaNovyn")
    },
    {
      step: 6,
      targetName: 'headerBgTheme',
      text: i18n.t("ui.DominoTutorial.personalizuiSaitObyraiTematychni")
    },
    {
      step: 7,
      targetName: null,
      text: user ? i18n.t("ui.DominoTutorial.diakuiemoShchoTyZ") : i18n.t("ui.DominoTutorial.uviidyShchobOtrymatyPovnyi"),
      isLast: true,
    }
  ];

  const handleSkip = useCallback(() => {
    if (skipDisabled) return;
    setSkipDisabled(true);
    const sd = steps.find(s => s.step === currentStep);
    if (!sd) return;
    if (sd.isLast) { closeTutorial(); return; }

    if (currentStep === 1) {
      const heroInput = refs.current['heroInput'];
      const inputHasValue = heroInput && heroInput.value && heroInput.value.trim().length > 0;
      if (!inputHasValue) {
        // Insert Konotop only if user hasn't typed anything
        window.dispatchEvent(new CustomEvent('domino-auto-input-konotop'));
        setTimeout(() => nextStep(), 2500);
      } else {
        // User typed — don't force Konotop, just re-enable skip
        setTimeout(() => setSkipDisabled(false), 500);
        return;
      }
    } else {
      nextStep();
    }
    setTimeout(() => setSkipDisabled(false), 2000);
  }, [skipDisabled, currentStep, steps, closeTutorial, nextStep, refs]);

  const handleSkipAll = useCallback(() => {
    if (skipDisabled) return;
    window.dispatchEvent(new CustomEvent('domino-close-weather-settings'));
    jumpToStep(TOTAL_STEPS);
  }, [skipDisabled, jumpToStep]);

  if (promptMounted || showInitialModal) {
    return (
      <CornerPrompt ref={promptRef} $closing={!showInitialModal} role="dialog" aria-label={i18n.t("ui.DominoTutorial.navchanniaVidDomino")}>
        <CornerClose onClick={skipTutorial} aria-label={i18n.t("ui.DominoTutorial.zakryty")}>×</CornerClose>
        <CornerHead>
          <DominoMascot size={52} />
          <CornerTitle>
            {i18n.t("ui.DominoTutorial.iaDomino")}
            <span>{i18n.t("ui.DominoTutorial.pokazhuSaitZaKhvylynu")}</span>
          </CornerTitle>
        </CornerHead>
        <CornerButton onClick={startTutorial}>{i18n.t("ui.DominoTutorial.pochatyNavchannia")}</CornerButton>
        <CornerHint>{i18n.t("ui.DominoTutorial.zapustytyZnovuMozhnaV")}</CornerHint>
      </CornerPrompt>
    );
  }

  if (!isActive) return <DominoQuip />;
  const currentStepData = steps.find(s => s.step === currentStep);
  if (!currentStepData) return null;
  const showHighlight = highlightStyle.display !== 'none';
  const showSkipToEnd = !currentStepData.isLast && !currentStepData.noSkip && currentStep <= 5;

  return (
    <>
      {showHighlight && <HighlightOutline style={highlightStyle} />}
      <PopoverContainer
        role="dialog"
        aria-live="polite"
        style={{ ...popoverStyle, opacity: popoverVisible ? 1 : 0, pointerEvents: popoverVisible ? 'auto' : 'none' }}
      >
        <PopoverHead>
          <DominoMascot size={48} />
          <PopoverMeta>
            <PopoverName>{i18n.t("ui.DominoTutorial.domino")}</PopoverName>
            <StepLabel>{i18n.t("ui.DominoTutorial.krok")} {currentStep} {i18n.t("ui.DominoTutorial.z")} {TOTAL_STEPS}</StepLabel>
            <Progress aria-hidden="true">
              {Array.from({ length: TOTAL_STEPS }, (_, i) => (
                <ProgressDot key={i} $done={i < currentStep} />
              ))}
            </Progress>
          </PopoverMeta>
        </PopoverHead>
        <PopoverText>{currentStepData.text}</PopoverText>
        {!currentStepData.noSkip && (
          <PopoverActions>
            {showSkipToEnd ? (
              <SkipAllButton onClick={handleSkipAll} title={i18n.t("ui.DominoTutorial.propustytyDoKroku", { TOTAL_STEPS: TOTAL_STEPS })}>
                {i18n.t("ui.DominoTutorial.doKintsia")}
              </SkipAllButton>
            ) : <span />}
            <NextButton onClick={handleSkip} disabled={skipDisabled}>
              {currentStepData.isLast ? i18n.t("ui.DominoTutorial.zavershyty") : i18n.t("ui.DominoTutorial.propustyty")}
            </NextButton>
          </PopoverActions>
        )}
      </PopoverContainer>
    </>
  );
};

export default DominoTutorial;
