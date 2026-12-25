import React, { useState, useEffect, useCallback, useRef } from "react";
import styled, { css, keyframes } from "styled-components";
import { FaCheck } from "react-icons/fa";
import { MdFormatColorReset, MdAdd, MdClose, MdColorize } from "react-icons/md";
import { getPref, removePref, setPref, subscribePrefs } from "../../utils/prefsStore.js";

import i18n from "../../i18n/i18n.js";
// Кольори веселки + "без накладення"
export const ACCENT_COLORS = [
  { id: "none",   get label() { return i18n.t("ui.AccentColorPicker.bezNakladennia"); }, color: null },
  { id: "red",    get label() { return i18n.t("ui.AccentColorPicker.chervonyi"); },       color: "#FF3B30" },
  { id: "orange", get label() { return i18n.t("ui.AccentColorPicker.oranzhevyi"); },      color: "#FF9500" },
  { id: "yellow", get label() { return i18n.t("ui.AccentColorPicker.zhovtyi"); },         color: "#FFD60A" },
  { id: "green",  get label() { return i18n.t("ui.AccentColorPicker.zelenyi"); },        color: "#30D158" },
  { id: "cyan",   get label() { return i18n.t("ui.AccentColorPicker.blakytnyi"); },      color: "#00C7BE" },
  { id: "blue",   get label() { return i18n.t("ui.AccentColorPicker.synii"); },          color: "#0A84FF" },
  { id: "violet", get label() { return i18n.t("ui.AccentColorPicker.fioletovyi"); },     color: "#BF5AF2" },
];

const STORAGE_KEY = "headerAccentColor";
const CUSTOM_KEY = "headerAccentCustom"; // «Власні кольори», як у Paint
const CUSTOM_MAX = 5; // шостий витісняє найстаріший
const CHANGE_EVENT = "accent-color-change";
const PRESETS = new Set(ACCENT_COLORS.map((c) => c.color).filter(Boolean));
const HEX_RE = /^#[0-9a-f]{6}$/i;

// Будь-який колір #rrggbb (шапка дописує до нього прозорість: `${color}66`)
const normalizeHex = (v) => {
  if (typeof v !== "string") return null;
  let s = v.trim();
  if (!s.startsWith("#")) s = `#${s}`;
  if (/^#[0-9a-f]{3}$/i.test(s)) s = `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
  if (!HEX_RE.test(s)) return null;
  // готові кольори зберігаємо так, як вони записані в ACCENT_COLORS
  const upper = s.toUpperCase();
  return PRESETS.has(upper) ? upper : s.toLowerCase();
};

const readStored = () => {
  try {
    return normalizeHex(getPref(STORAGE_KEY));
  } catch {
    return null;
  }
};

const readCustom = () => {
  try {
    const list = JSON.parse(getPref(CUSTOM_KEY) || "[]");
    return Array.isArray(list) ? list.map(normalizeHex).filter(Boolean).slice(0, CUSTOM_MAX) : [];
  } catch {
    return [];
  }
};

// Спільний стан акцентного кольору: синхронізується між шапкою та налаштуваннями
export const useAccentColor = () => {
  const [accentColor, setState] = useState(readStored);

  useEffect(() => {
    const sync = () => setState(readStored());
    window.addEventListener(CHANGE_EVENT, sync);
    const unsubscribePrefs = subscribePrefs(sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      unsubscribePrefs();
    };
  }, []);

  const setAccentColor = useCallback((color) => {
    const next = normalizeHex(color);
    try {
      if (next) setPref(STORAGE_KEY, next);
      else removePref(STORAGE_KEY);
    } catch { /* ignore */ }
    setState(next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  return [accentColor, setAccentColor];
};

// Власні кольори (до 5; новий — на початок і витісняє найстаріший, повтор не дублюється)
const useCustomColors = () => {
  const [list, setList] = useState(readCustom);
  useEffect(() => subscribePrefs(() => setList(readCustom())), []);
  const save = (next) => {
    if (next.length) setPref(CUSTOM_KEY, JSON.stringify(next));
    else removePref(CUSTOM_KEY);
    setList(next);
  };
  const add = (hex) => save([hex, ...readCustom().filter((c) => c !== hex)].slice(0, CUSTOM_MAX));
  const remove = (hex) => save(readCustom().filter((c) => c !== hex));
  return [list, add, remove];
};

export const getAccentLabel = (color) => {
  if (!color) return i18n.t("ui.AccentColorPicker.bezNakladennia");
  const preset = ACCENT_COLORS.find((a) => a.color === color);
  return preset ? preset.label : i18n.t("ui.AccentColorPicker.vlasnyi", { v0: color.toUpperCase() });
};

// ── Колірна математика ─────────────────────────────────────────────────────
const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const rgbToHex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;

const hexToHsv = (hex) => {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  return { h: (h * 60 + 360) % 360, s: max ? d / max : 0, v: max };
};

const hsvToHex = ({ h, s, v }) => {
  const f = (n) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return rgbToHex([f(5), f(3), f(1)].map((x) => x * 255));
};

// Галочка на кружечку — темна на світлих кольорах, біла на темних
const isLight = (hex) => {
  const [r, g, b] = hexToRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b > 160;
};

// ── Вигляд ──────────────────────────────────────────────────────────────────
const DOT = 28;

// Нове коло «вискакує», галочка — з пружинкою
const popIn = keyframes`
  0%   { transform: scale(0.4); opacity: 0; }
  70%  { transform: scale(1.12); opacity: 1; }
  100% { transform: scale(1); }
`;
// Редактор розгортається / згортається
const editorIn = keyframes`
  from { opacity: 0; transform: translateY(-8px) scale(0.98); max-height: 0; }
  to   { opacity: 1; transform: none; max-height: 420px; }
`;
const editorOut = keyframes`
  from { opacity: 1; transform: none; max-height: 420px; }
  to   { opacity: 0; transform: translateY(-8px) scale(0.98); max-height: 0; }
`;

const noMotion = css`
  @media (prefers-reduced-motion: reduce) {
    animation-duration: 0.01s !important;
    transition-duration: 0.01s !important;
  }
  html[data-animations-off] & {
    animation-duration: 0.01s !important;
    transition-duration: 0.01s !important;
  }
`;

const Wrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
`;

// Готові кольори — завжди одним рядком (8 кружечків задають ширину вікна «Тема»)
const AccentRow = styled.div`
  display: flex;
  flex-wrap: nowrap;
  gap: ${(p) => p.$gap}px;
  /* місце під кільце вибраного кольору (4px), щоб його не обрізало */
  padding: 5px;
`;

const SubLabel = styled.div`
  display: flex;
  align-items: baseline;
  gap: 6px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  opacity: 0.6;
  padding: 2px 5px 0;
`;

// Лічильник «2/5»: повний — підсвічується, бо наступний колір витіснить найстаріший
const Counter = styled.span`
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  background: ${(p) =>
    p.$full ? "rgba(255, 179, 108, 0.22)" : p.$isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.07)"};
  color: ${(p) => (p.$full ? (p.$isDarkMode ? "#ffc58f" : "#9a4d00") : "inherit")};
  transition: background 0.2s ease, color 0.2s ease;
`;

const LimitNote = styled.div`
  font-size: 11px;
  line-height: 1.35;
  opacity: 0.55;
  padding: 0 5px;
  max-width: 260px;
`;

const activeRing = (p) =>
  `0 0 0 2px ${p.$isDarkMode ? "#1a1b21" : "#fff"}, 0 0 0 4px ${p.$isDarkMode ? "#fff" : "#111"}`;

// data-skin-raw і --skin-raw: зразок кольору готові теми не перефарбовують
const AccentDot = styled.button.attrs({ "data-skin-raw": "" })`
  --skin-raw: 1;
  position: relative;
  flex: 0 0 auto;
  width: ${DOT}px;
  height: ${DOT}px;
  padding: 0;
  border-radius: 50%;
  border: none;
  background: ${(p) => p.$color};
  /* Кільце вибраного — контрастне до тла (а не того ж кольору, що й кружечок) */
  box-shadow: ${(p) =>
    p.$active
      ? activeRing(p)
      : `inset 0 0 0 1px ${p.$isDarkMode ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.15)"}`};
  color: ${(p) => p.$iconColor};
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  cursor: pointer;
  transition: transform 0.18s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s ease;
  ${(p) =>
    p.$pop &&
    css`
      animation: ${popIn} 0.35s var(--ease-out) both;
    `}
  &:hover { transform: scale(1.12); }
  &:active { transform: scale(0.94); }
  &:focus-visible {
    outline: 2px solid var(--brand-cyan);
    outline-offset: 4px;
  }
  & > svg {
    animation: ${popIn} 0.3s var(--ease-out) both;
  }
  ${noMotion}
`;

// «Без накладення» — пунктирне коло, щоб не плутати з темним кольором
const NoneDot = styled(AccentDot)`
  background: transparent;
  box-shadow: ${(p) => (p.$active ? activeRing(p) : "none")};
  border: 1.5px dashed ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.4)")};
  font-size: 15px;
`;

// «+» — веселкове коло, як «Змінити кольори» в Paint; відкритий редактор — «+» повертається на «×»
const AddDot = styled(AccentDot)`
  background: conic-gradient(#ff3b30, #ffd60a, #30d158, #00c7be, #0a84ff, #bf5af2, #ff3b30);
  color: #fff;
  font-size: 19px;
  & > svg {
    animation: none;
    filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.7));
    transform: rotate(${(p) => (p.$active ? "45deg" : "0deg")});
    transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  }
`;

// Хрестик «прибрати» на власному кольорі: видно при наведенні/фокусі, на дотику — завжди
const RemoveBadge = styled.span`
  position: absolute;
  top: -5px;
  right: -5px;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 11px;
  background: ${(p) => (p.$isDarkMode ? "#2a2c34" : "#fff")};
  color: ${(p) => (p.$isDarkMode ? "#fff" : "#111")};
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
  opacity: 0;
  transform: scale(0.6);
  transition: opacity 0.15s, transform 0.15s;
  cursor: pointer;

  ${AccentDot}:hover &,
  ${AccentDot}:focus-visible & {
    opacity: 1;
    transform: scale(1);
  }
  @media (hover: none) {
    opacity: 1;
    transform: scale(1);
  }
`;

const Editor = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  margin-top: 2px;
  overflow: hidden;
  border-radius: 14px;
  background: ${(p) =>
    p.$isDarkMode
      ? "linear-gradient(160deg, rgba(255,255,255,0.07), rgba(255,255,255,0.03))"
      : "linear-gradient(160deg, rgba(0,0,0,0.035), rgba(0,0,0,0.015))"};
  border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)")};
  box-shadow: ${(p) => (p.$isDarkMode ? "inset 0 1px 0 rgba(255,255,255,0.05)" : "none")};
  color: ${(p) => (p.$isDarkMode ? "#e8eaf0" : "#111")};
  animation: ${(p) =>
    p.$closing
      ? css`${editorOut} 0.2s ease-in forwards`
      : css`${editorIn} 0.28s var(--ease-out) both`};
  ${noMotion}
`;

const SvArea = styled.div`
  position: relative;
  width: 100%;
  height: 132px;
  flex: 0 0 auto;
  border-radius: 10px;
  cursor: crosshair;
  touch-action: none;
  background:
    linear-gradient(to top, #000, transparent),
    linear-gradient(to right, #fff, transparent),
    hsl(${(p) => p.$hue}, 100%, 50%);
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.25);
  &:focus-visible {
    outline: 2px solid var(--brand-cyan);
    outline-offset: 2px;
  }
`;

const SvThumb = styled.span`
  position: absolute;
  width: 16px;
  height: 16px;
  margin: -8px 0 0 -8px;
  border-radius: 50%;
  border: 2.5px solid #fff;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.45), 0 2px 6px rgba(0, 0, 0, 0.45);
  pointer-events: none;
  transition: transform 0.15s ease;
  ${SvArea}:active & {
    transform: scale(1.25);
  }
`;

const rangeThumb = css`
  width: 18px;
  height: 18px;
  border-radius: 50%;
  border: 2.5px solid #fff;
  background: transparent;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.45), 0 2px 6px rgba(0, 0, 0, 0.45);
  cursor: pointer;
`;

const HueRange = styled.input`
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 12px;
  margin: 3px 0;
  border-radius: 6px;
  background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00);
  cursor: pointer;
  &::-webkit-slider-thumb {
    -webkit-appearance: none;
    ${rangeThumb}
  }
  &::-moz-range-thumb {
    ${rangeThumb}
  }
  &:focus-visible {
    outline: 2px solid var(--brand-cyan);
    outline-offset: 3px;
  }
`;

const EditorRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const Preview = styled.span`
  flex: 0 0 auto;
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: ${(p) => p.$color};
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.2), 0 2px 8px ${(p) => p.$color}66;
  transition: background 0.12s ease, box-shadow 0.12s ease;
`;

const HexInput = styled.input`
  flex: 1 1 auto;
  min-width: 0;
  height: 34px;
  padding: 0 10px;
  border-radius: 10px;
  border: 1px solid ${(p) => (p.$invalid ? "#ff6b6b" : p.$isDarkMode ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.16)")};
  background: ${(p) => (p.$isDarkMode ? "#14151a" : "#fff")};
  color: ${(p) => (p.$isDarkMode ? "#fff" : "#111")};
  font-family: ui-monospace, Consolas, monospace;
  font-size: 13px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  transition: border-color 0.15s ease;
  &:focus-visible {
    outline: 2px solid var(--brand-cyan);
    outline-offset: 1px;
  }
`;

const EditorBtn = styled.button`
  height: 34px;
  padding: 0 12px;
  border-radius: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 0;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
  border: 1px solid ${(p) => (p.$primary ? "transparent" : p.$isDarkMode ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.14)")};
  background: ${(p) =>
    p.$primary ? p.$color : p.$isDarkMode ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)"};
  color: ${(p) => (p.$primary ? (isLight(p.$color) ? "#111" : "#fff") : "inherit")};
  box-shadow: ${(p) => (p.$primary ? `0 4px 14px ${p.$color}55` : "none")};
  transition: background 0.12s ease, box-shadow 0.15s ease, transform 0.12s ease, filter 0.15s ease;
  ${(p) => p.$grow && "flex: 1 1 0;"}
  svg {
    font-size: 16px;
    flex: 0 0 auto;
  }
  &:hover {
    filter: brightness(1.08);
    transform: translateY(-1px);
  }
  &:active {
    transform: translateY(0);
  }
  &:focus-visible {
    outline: 2px solid var(--brand-cyan);
    outline-offset: 2px;
  }
  ${noMotion}
`;

const clamp01 = (x) => Math.min(1, Math.max(0, x));

// Редактор кольору, як «Змінити кольори» в Paint: квадрат насиченості/яскравості,
// смуга відтінку, HEX і піпетка (де браузер її підтримує)
const ColorEditor = ({ isDarkMode, initial, closing, onClosed, onApply, onCancel }) => {
  const [hsv, setHsv] = useState(() => hexToHsv(initial));
  const [text, setText] = useState(initial.toUpperCase());
  const areaRef = useRef(null);
  const rootRef = useRef(null);
  const hex = hsvToHex(hsv);
  const textValid = Boolean(normalizeHex(text));

  // Відкрили — прокручуємо вікно так, щоб редактор було видно повністю
  useEffect(() => {
    const t = setTimeout(() => rootRef.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" }), 120);
    return () => clearTimeout(t);
  }, []);

  const update = (next) => {
    setHsv(next);
    setText(hsvToHex(next).toUpperCase());
  };

  const pickAt = (e) => {
    const r = areaRef.current.getBoundingClientRect();
    update({ h: hsv.h, s: clamp01((e.clientX - r.left) / r.width), v: clamp01(1 - (e.clientY - r.top) / r.height) });
  };

  const onAreaKey = (e) => {
    const step = e.shiftKey ? 0.1 : 0.02;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    update({ h: hsv.h, s: clamp01(hsv.s + d[0]), v: clamp01(hsv.v + d[1]) });
  };

  const hasEyeDropper = typeof window !== "undefined" && "EyeDropper" in window;
  const eyeDrop = async () => {
    try {
      const { sRGBHex } = await new window.EyeDropper().open();
      const picked = normalizeHex(sRGBHex);
      if (picked) update(hexToHsv(picked));
    } catch { /* людина скасувала */ }
  };

  return (
    <Editor
      ref={rootRef}
      $isDarkMode={isDarkMode}
      $closing={closing}
      onAnimationEnd={(e) => {
        if (closing && e.target === e.currentTarget) onClosed();
      }}
    >
      <SvArea
        ref={areaRef}
        $hue={hsv.h}
        role="slider"
        tabIndex={0}
        aria-label={i18n.t("ui.AccentColorPicker.nasychenistIaskravist")}
        aria-valuetext={hex.toUpperCase()}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          pickAt(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture?.(e.pointerId)) pickAt(e);
        }}
        onKeyDown={onAreaKey}
      >
        <SvThumb style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: hex }} />
      </SvArea>

      <HueRange
        type="range"
        min="0"
        max="359"
        value={Math.round(hsv.h)}
        aria-label={i18n.t("ui.AccentColorPicker.vidtinok")}
        onChange={(e) => update({ ...hsv, h: Number(e.target.value) })}
        onKeyDown={(e) => { if (e.key !== "Escape") e.stopPropagation(); }}
      />

      <EditorRow>
        <Preview $color={hex} aria-hidden="true" />
        <HexInput
          value={text}
          maxLength={7}
          spellCheck={false}
          aria-label="HEX"
          aria-invalid={!textValid}
          $invalid={!textValid}
          $isDarkMode={isDarkMode}
          onChange={(e) => {
            setText(e.target.value);
            const v = normalizeHex(e.target.value);
            if (v && v.length === 7) setHsv(hexToHsv(v));
          }}
          onKeyDown={(e) => {
            // стрілки й літери — для поля (не для навігації вікна «Тема»); Escape — далі, щоб закрити
            if (e.key !== "Escape") e.stopPropagation();
            if (e.key === "Enter" && textValid) onApply(hex);
          }}
        />
        {hasEyeDropper && (
          <EditorBtn
            type="button"
            $isDarkMode={isDarkMode}
            onClick={eyeDrop}
            aria-label={i18n.t("ui.AccentColorPicker.pipetka")}
            title={i18n.t("ui.AccentColorPicker.pipetka")}
            style={{ padding: 0, width: 34 }}
          >
            <MdColorize aria-hidden="true" />
          </EditorBtn>
        )}
      </EditorRow>

      <EditorRow>
        <EditorBtn type="button" $isDarkMode={isDarkMode} $grow onClick={onCancel}>
          {i18n.t("ui.AccentColorPicker.skasuvaty")}
        </EditorBtn>
        <EditorBtn type="button" $isDarkMode={isDarkMode} $primary $grow $color={hex} onClick={() => onApply(hex)}>
          <FaCheck aria-hidden="true" /> {i18n.t("ui.AccentColorPicker.dodatyIVybraty")}
        </EditorBtn>
      </EditorRow>
    </Editor>
  );
};

/**
 * Готові кольори одним рядком + «Власні кольори» (до 5) з редактором.
 * wrapItem(ac, node) — необов'язкова обгортка (наприклад, Tooltip).
 * columns лишився для сумісності зі старими викликами.
 */
// eslint-disable-next-line no-unused-vars
export const AccentSwatches = ({ isDarkMode, accentColor, onPick, columns, gap = 4, wrapItem }) => {
  const [custom, addCustom, removeCustom] = useCustomColors();
  // closed → open → closing → closed (поки грає анімація згортання, редактор ще в DOM)
  const [editor, setEditor] = useState("closed");
  const editing = editor === "open";
  const closeEditor = () => setEditor((s) => (s === "open" ? "closing" : s));
  const wrap = (item, node) => (wrapItem ? wrapItem(item, node) : node);

  return (
    <Wrap>
      <AccentRow $gap={gap}>
        {ACCENT_COLORS.map((ac) => {
          const active = accentColor === ac.color;
          const common = {
            key: ac.id,
            type: "button",
            $active: active,
            $isDarkMode: isDarkMode,
            "aria-label": ac.label,
            "aria-pressed": active,
            title: wrapItem ? undefined : ac.label,
            onClick: () => onPick(ac.color),
          };
          const dot =
            ac.id === "none" ? (
              <NoneDot {...common} $iconColor={isDarkMode ? "rgba(255,255,255,0.75)" : "rgba(0,0,0,0.6)"}>
                <MdFormatColorReset />
              </NoneDot>
            ) : (
              <AccentDot {...common} $color={ac.color} $iconColor={isLight(ac.color) ? "#111" : "#fff"}>
                {active && <FaCheck />}
              </AccentDot>
            );
          return wrap(ac, dot);
        })}
      </AccentRow>

      <SubLabel>
        {i18n.t("ui.AccentColorPicker.vlasni")}
        <Counter $isDarkMode={isDarkMode} $full={custom.length >= CUSTOM_MAX}>
          {custom.length}/{CUSTOM_MAX}
        </Counter>
      </SubLabel>
      <AccentRow $gap={gap}>
        {wrap(
          { id: "add", label: i18n.t("ui.AccentColorPicker.vlasnyiKolir") },
          <AddDot
            key="add"
            type="button"
            $isDarkMode={isDarkMode}
            $active={editing}
            aria-label={i18n.t("ui.AccentColorPicker.vlasnyiKolir")}
            aria-expanded={editing}
            title={wrapItem ? undefined : i18n.t("ui.AccentColorPicker.vlasnyiKolir")}
            onClick={() => (editing ? closeEditor() : setEditor("open"))}
          >
            <MdAdd />
          </AddDot>,
        )}
        {custom.map((hex) => {
          const active = accentColor === hex;
          const label = hex.toUpperCase();
          return wrap(
            { id: hex, label },
            <AccentDot
              key={hex}
              type="button"
              $pop
              $color={hex}
              $active={active}
              $isDarkMode={isDarkMode}
              $iconColor={isLight(hex) ? "#111" : "#fff"}
              aria-label={label}
              aria-pressed={active}
              title={wrapItem ? undefined : label}
              onClick={() => onPick(hex)}
              onKeyDown={(e) => {
                if (e.key === "Delete" || e.key === "Backspace") {
                  e.preventDefault();
                  removeCustom(hex);
                }
              }}
            >
              {active && <FaCheck />}
              <RemoveBadge
                role="button"
                aria-label={i18n.t("ui.AccentColorPicker.prybraty", { v0: label })}
                title={i18n.t("ui.AccentColorPicker.prybraty", { v0: label })}
                $isDarkMode={isDarkMode}
                onClick={(e) => {
                  e.stopPropagation();
                  removeCustom(hex);
                }}
              >
                <MdClose aria-hidden="true" />
              </RemoveBadge>
            </AccentDot>,
          );
        })}
      </AccentRow>

      <LimitNote>{i18n.t("ui.AccentColorPicker.limitNote", { v0: CUSTOM_MAX })}</LimitNote>

      {editor !== "closed" && (
        <ColorEditor
          isDarkMode={isDarkMode}
          initial={accentColor || custom[0] || "#00afce"}
          closing={editor === "closing"}
          onClosed={() => setEditor("closed")}
          onCancel={closeEditor}
          onApply={(hex) => {
            addCustom(hex);
            onPick(hex);
            closeEditor();
          }}
        />
      )}
    </Wrap>
  );
};
