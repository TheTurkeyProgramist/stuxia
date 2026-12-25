import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import styled, { css, keyframes } from "styled-components";
import { FiCamera, FiCheck, FiChevronDown, FiEdit2, FiX } from "react-icons/fi";
import { useDecorator } from "./DecoratorContext";
import { fitText, textMeasurer } from "../../utils/fitText.js";
import i18n from "../../i18n/i18n.js";
import { getPref, setPref, subscribePrefs } from "../../utils/prefsStore.js";
import { SKINS, findSkin } from "../../skins/skinStore.js";
import inkThumb from "../../media/skins/ink-thumb.webp";
import sakuraThumb from "../../media/skins/sakura-thumb.webp";

const SKIN_THUMBS = { ink: inkThumb, sakura: sakuraThumb };

// Вибір вигляду сайту: «Оригінал», три шаблони Декоратора й готові теми. Спільний для «Параметрів» і бокової
// панелі DecoratorModal. Кольори — токени «Параметрів» (--s-*); Декоратор підставляє туди свої --d-*.
const EMBEDDED_ROW_BP = 760;

const DECORATOR_PRESETS = [
  { id: "original", get label() { return i18n.t("modals.UserSettingsModal.oryhinal"); }, get hint() { return i18n.t("modals.UserSettingsModal.bezZmin"); } },
  { id: 0, get label() { return i18n.t("modals.UserSettingsModal.dekoratyvnyiShablon1"); }, accent: "#d946ef", rounded: 4, variant: 0 },
  { id: 1, get label() { return i18n.t("modals.UserSettingsModal.dekoratyvnyiShablon2"); }, accent: "#f59e0b", rounded: 7, variant: 1 },
  { id: 2, get label() { return i18n.t("modals.UserSettingsModal.dekoratyvnyiShablon3"); }, accent: "#14b8a6", rounded: 1, variant: 2 },
];

const DecoratorPresetList = styled.div`
  display: flex; flex-direction: column; gap: 2px;
  width: 100%; max-width: 320px; box-sizing: border-box;
  padding: 12px; border-radius: 10px;
  background: var(--s-panel); border: 1px solid rgba(var(--s-ink),0.08);
  @media (max-width: 600px) { max-width: none; padding: 8px; }
  /* У боковій панелі Декоратора рамка вже є, а на вузькому екрані розділи там стають рядом «пігулок» */
  ${(p) => p.$embedded && css`
    max-width: none; padding: 0; border: none; border-radius: 0; background: none;
    @media (max-width: ${EMBEDDED_ROW_BP}px) {
      flex-direction: row; gap: 6px; width: auto; padding: 0 12px 2px; margin: 0 -12px;
      overflow-x: auto; scrollbar-width: none;
      &::-webkit-scrollbar { display: none; }
    }
  `}
`;
// Заголовок розділу з дашком: згортає розділ. На телефоні все стає одним рядком, і заголовки там зайві
export const GroupLabel = styled.button.attrs({ type: "button", "data-skin-raw": "", "data-decorator-ignore": "true" })`
  display: flex; align-items: center; gap: 8px; width: 100%; min-height: 26px; box-sizing: border-box;
  margin: 0; padding: 2px 10px 2px 12px; border: none; border-radius: 7px; background: none; cursor: pointer;
  font: inherit; font-size: 11px; font-weight: 600; line-height: 1.4; text-align: left; color: var(--d-muted, var(--s-muted));
  transition: background 0.15s, color 0.15s;
  svg { flex-shrink: 0; margin-left: auto; font-size: 14px; transition: transform 0.22s ease; }
  &[aria-expanded="true"] svg { transform: rotate(180deg); }
  &:hover { background: rgba(var(--d-ink, var(--s-ink)),0.06); color: var(--d-text, var(--s-text)); }
  &:focus-visible { outline: 2px solid var(--d-accent, var(--s-accent)); outline-offset: -2px; }
  ${(p) => p.$embedded && css`@media (max-width: ${EMBEDDED_ROW_BP}px) { display: none; }`}
`;
// Що вибрано в згорнутому розділі
const GroupValue = styled.span`
  min-width: 0; font-weight: 500; color: var(--d-text-2, var(--s-text-2));
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
`;
const GroupBox = styled.div`
  flex-shrink: 0; min-width: 0;
  & + & { margin-top: 8px; }
  ${(p) => p.$embedded && css`@media (max-width: ${EMBEDDED_ROW_BP}px) { display: contents; }`}
`;
export const GroupFold = styled.div`
  display: grid; grid-template-rows: ${(p) => (p.$open ? "1fr" : "0fr")};
  visibility: ${(p) => (p.$open ? "visible" : "hidden")};
  transition: grid-template-rows 0.22s ease, visibility 0.22s;
  /* Відступи з від'ємними полями — запас, щоб лічильники й рвані краї не обрізалися */
  > div {
    display: flex; flex-direction: column; gap: 2px;
    min-width: 0; min-height: 0; overflow: hidden; margin: -6px -8px; padding: 6px 8px;
  }
  html[data-animations-off] & { transition: none; }
  @media (prefers-reduced-motion: reduce) { transition: none; }
  ${(p) => p.$embedded && css`@media (max-width: ${EMBEDDED_ROW_BP}px) { &, > div { display: contents; visibility: visible; } }`}
`;

// Які розділи згорнуто — пам'ятаємо між відкриттями: "templates,style"
const FOLDED_KEY = "decorator_folded";
const getFolded = () => getPref(FOLDED_KEY) || "";
const toggleFolded = (id) => {
  const list = getFolded().split(",").filter(Boolean);
  setPref(FOLDED_KEY, (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]).join(","));
};

export const PanelGroup = ({ id, title, value, embedded, children }) => {
  const open = !useSyncExternalStore(subscribePrefs, getFolded).split(",").includes(id);
  return (
    <GroupBox $embedded={embedded}>
      <GroupLabel $embedded={embedded} aria-expanded={open} onClick={() => toggleFolded(id)}>
        <span>{title}</span>
        {!open && value && <GroupValue title={value}>{value}</GroupValue>}
        <FiChevronDown aria-hidden="true" />
      </GroupLabel>
      <GroupFold $open={open} $embedded={embedded}>
        <div>{children}</div>
      </GroupFold>
    </GroupBox>
  );
};
const PresetRow = styled.div`
  position: relative; display: flex; min-width: 0;
  ${(p) => p.$embedded && css`@media (max-width: ${EMBEDDED_ROW_BP}px) { flex: 0 0 auto; }`}
`;
const DecoratorPresetMeta = styled.span`
  font-size: 11px; font-weight: 500; color: var(--s-muted);
`;
// Мініатюра: малюнок або власне фото; лічильник змін сидить на її куті
const ThumbBox = styled.span`
  position: relative; flex-shrink: 0; display: block;
  width: ${(p) => (p.$embedded ? 40 : 50)}px; height: ${(p) => (p.$embedded ? 24 : 30)}px;
  > svg[viewBox="0 0 160 96"], > img {
    display: block; width: 100%; height: 100%; object-fit: cover; border-radius: 5px;
    box-shadow: 0 0 0 1px rgba(var(--s-ink),0.12);
  }
`;
const DecoratorPresetBtn = styled.button`
  position: relative;
  display: flex; align-items: center; gap: 12px;
  width: 100%; min-width: 0; padding: 9px ${(p) => (p.$editable ? 40 : 10)}px 9px 12px;
  border: none; border-radius: 8px; cursor: pointer; text-align: left;
  background: ${(p) => (p.$active ? "rgba(var(--s-ink),0.08)" : "transparent")};
  color: ${(p) => (p.$active ? "var(--s-text)" : "var(--s-text-2)")};
  font-size: 13px; font-weight: ${(p) => (p.$active ? 600 : 500)};
  transition: background 0.15s, color 0.15s;
  /* Акцентна смужка зліва в активного шаблону */
  &::before {
    content: ""; position: absolute; left: 0; top: 50%;
    width: 3px; height: ${(p) => (p.$active ? "18px" : "0")}; border-radius: 3px;
    background: var(--s-accent); transform: translateY(-50%);
    transition: height 0.2s ease;
  }
  &:hover { background: rgba(var(--s-ink),${(p) => (p.$active ? 0.1 : 0.05)}); color: var(--s-text); }
  &:focus-visible { outline: 2px solid var(--s-accent); outline-offset: -2px; }
  ${(p) => p.$embedded && css`
    ${DecoratorPresetMeta} { display: none; }
    @media (max-width: ${EMBEDDED_ROW_BP}px) {
      width: auto; gap: 8px; padding: 6px ${p.$editable ? 38 : 14}px 6px 10px;
      border-radius: 999px; white-space: nowrap;
      border: 1px solid ${p.$active ? "var(--s-accent)" : "rgba(var(--s-ink),0.12)"};
      background: ${p.$active ? "rgba(var(--s-accent-rgb),0.14)" : "transparent"};
      &::before { display: none; }
    }
  `}
`;
const DecoratorPresetText = styled.span`
  flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px;
`;
const DecoratorPresetName = styled.span`
  line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
`;
const DecoratorPresetCount = styled.span`
  position: absolute; top: -6px; right: -6px;
  min-width: 16px; height: 16px; padding: 0 4px; box-sizing: border-box;
  border-radius: 999px; display: grid; place-items: center;
  font-size: 10px; font-weight: 700; line-height: 1;
  background: var(--s-accent); color: var(--s-on-accent);
`;
const SmallBtn = styled.button`
  flex-shrink: 0; display: grid; place-items: center;
  width: 28px; height: 28px; padding: 0;
  border: none; border-radius: 7px; cursor: pointer;
  font-size: 14px; background: transparent; color: var(--s-muted);
  transition: background 0.15s, color 0.15s;
  &:hover { background: rgba(var(--s-ink),0.1); color: var(--s-text); }
  &:focus-visible { outline: 2px solid var(--s-accent); outline-offset: -1px; }
`;
const RenameBtn = styled(SmallBtn)`
  position: absolute; right: 6px; top: 50%; margin-top: -14px; font-size: 13px;
`;
const formIn = keyframes`
  from { opacity: 0; transform: translateY(-4px); }
  to { opacity: 1; transform: none; }
`;
// Форма стоїть на місці рядка: фото, назва, ✓ і ✕ в один ряд
const EditForm = styled.div`
  width: 100%; min-width: 0; box-sizing: border-box;
  display: flex; flex-wrap: wrap; align-items: center; gap: 2px;
  padding: 9px 4px 9px 12px; border-radius: 8px;
  background: rgba(var(--s-ink),0.06);
  box-shadow: inset 0 0 0 1px rgba(var(--s-ink),0.14);
  transition: box-shadow 0.15s;
  &:focus-within { box-shadow: inset 0 0 0 1px var(--s-accent); }
  > :not(:first-child) { animation: ${formIn} 0.22s var(--ease-out) backwards; }
  > :nth-child(3) { animation-delay: 0.04s; }
  ${(p) => p.$embedded && css`@media (max-width: ${EMBEDDED_ROW_BP}px) { width: min(300px, 82vw); padding: 6px 6px 6px 10px; border-radius: 999px; }`}
`;
const NameInput = styled.input`
  flex: 1 1 0; min-width: 0; height: 24px; box-sizing: border-box;
  margin: 0 0 0 6px; padding: 0; border: none; background: none;
  color: var(--s-text); font: inherit; font-size: 13px; font-weight: 600; text-overflow: ellipsis;
  &:focus { outline: none; }
`;
const PhotoBox = styled.span`
  position: relative; flex-shrink: 0; display: block;
`;
// Прибрати своє фото — на куті мініатюри; зона натискання більша за сам кружок
const PhotoRemove = styled.button`
  position: absolute; top: -7px; right: -7px;
  display: grid; place-items: center; width: 16px; height: 16px; padding: 0;
  border: none; border-radius: 50%; cursor: pointer; font-size: 10px;
  background: var(--s-text); color: var(--s-bg);
  &::after { content: ""; position: absolute; inset: -5px; }
  &:focus-visible { outline: 2px solid var(--s-accent); outline-offset: 1px; }
`;
const PhotoLabel = styled.label`
  position: relative; display: block; cursor: pointer; border-radius: 5px;
  &:focus-within { outline: 2px solid var(--s-accent); outline-offset: 2px; }
  input { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
`;
const CameraMark = styled.span`
  position: absolute; inset: 0; display: grid; place-items: center;
  border-radius: 5px; font-size: 13px; color: #fff; background: rgba(0,0,0,0.5);
  transition: background 0.15s;
  label:hover > & { background: rgba(0,0,0,0.3); }
`;
const EditActions = styled.span`
  flex-shrink: 0; display: flex;
  button { width: 24px; height: 24px; }
`;
const EditError = styled.span`
  flex: 1 1 100%; font-size: 11px; line-height: 1.35; color: var(--s-text-2);
`;

// Мініатюра сторінки: шапка, банер і три картки. accent — колір шаблону (без нього — оригінал)
const DecoratorPresetThumb = ({ accent, rounded = 2, variant = 0 }) => {
  const ink = (a) => `rgba(var(--s-ink),${a})`;
  const tint = accent || ink(0.22);
  return (
    <svg viewBox="0 0 160 96" aria-hidden="true" focusable="false">
      <rect width="160" height="96" fill="var(--s-bg)" />
      <rect width="160" height="96" fill={accent || "transparent"} opacity={accent ? 0.08 : 0} />
      <rect x="0" y="0" width="160" height="14" fill={accent ? tint : ink(0.1)} opacity={accent ? 0.85 : 1} />
      <circle cx="9" cy="7" r="3" fill={accent ? "#fff" : ink(0.35)} opacity="0.9" />
      <rect x="16" y="5" width="30" height="4" rx="2" fill={accent ? "#fff" : ink(0.3)} opacity="0.8" />
      <rect
        x="8" y="20" width="144" height="28" rx={rounded * 2}
        fill={accent ? tint : ink(0.08)} opacity={accent ? (variant ? 0.35 : 0.22) : 1}
      />
      <rect x="16" y="28" width="56" height="5" rx="2.5" fill={accent || ink(0.35)} />
      <rect x="16" y="37" width="36" height="4" rx="2" fill={ink(0.25)} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect
            x={8 + i * 49} y="54" width="46" height="34" rx={rounded * 2}
            fill={ink(0.06)}
            stroke={accent ? tint : ink(0.14)} strokeWidth={accent ? 1.5 : 1}
          />
          <rect x={14 + i * 49} y="61" width={variant && i === 1 ? 20 : 28} height="4" rx="2" fill={accent && i === variant ? tint : ink(0.3)} />
          <rect x={14 + i * 49} y="69" width="22" height="3" rx="1.5" fill={ink(0.2)} />
          <rect x={14 + i * 49} y="76" width="16" height="6" rx={accent ? 3 : 1} fill={accent || ink(0.18)} opacity={accent ? 0.8 : 1} />
        </g>
      ))}
    </svg>
  );
};

// Місце під назву в найвужчому списку — боковій панелі Декоратора: довша не влізла б в один рядок
const NAME_WIDTH = 150;
const measureName = (el) => textMeasurer(`600 13px ${getComputedStyle(el).fontFamily}`);

const noMotion = () =>
  document.documentElement.hasAttribute("data-animations-off") ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Рядок плавно змінює розмір, коли назва перетворюється на форму й назад
const AnimatedRow = ({ editing, embedded, children }) => {
  const ref = useRef(null);
  const last = useRef({ editing, size: null });
  const running = useRef(null);
  // Без списку залежностей: розмір «до» має бути свіжим, навіть якщо панель тим часом згортали
  useLayoutEffect(() => {
    const el = ref.current;
    const { editing: was, size: from } = last.current;
    const changed = was !== editing;
    if (changed) running.current?.cancel();
    const to = { width: el.offsetWidth, height: el.offsetHeight };
    last.current = { editing, size: to };
    if (!changed || !from?.height || noMotion()) return;
    const frame = (size) => ({ width: `${size.width}px`, height: `${size.height}px`, overflow: "hidden" });
    running.current = el.animate([frame(from), frame(to)], { duration: 220, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  });
  return <PresetRow ref={ref} $embedded={embedded}>{children}</PresetRow>;
};

// Фото обрізаємо по центру до пропорцій мініатюри й зменшуємо — у сховищі лежить кілька КБ
const toThumbnail = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement("canvas");
      canvas.width = 320;
      canvas.height = 192;
      // SVG без власних розмірів має нульову ширину
      const w = img.naturalWidth || canvas.width;
      const h = img.naturalHeight || canvas.height;
      const k = Math.max(canvas.width / w, canvas.height / h);
      canvas
        .getContext("2d")
        .drawImage(img, (canvas.width - w * k) / 2, (canvas.height - h * k) / 2, w * k, h * k);
      resolve(canvas.toDataURL("image/webp", 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image"));
    };
    img.src = url;
  });

const Thumb = ({ preset, image, base }) =>
  image || base ? (
    <img src={image || SKIN_THUMBS[base]} alt="" draggable="false" />
  ) : (
    <DecoratorPresetThumb accent={preset.accent} rounded={preset.rounded} variant={preset.variant} />
  );

// Назва й фото шаблону: Enter — зберегти, Esc — скасувати
const PresetEditForm = ({ preset, meta, base: savedBase, embedded, onSave, onClose }) => {
  const [name, setName] = useState(meta.name || preset.label);
  const [image, setImage] = useState(meta.image || "");
  const [base, setBase] = useState(savedBase);
  // Хрестик на мініатюрі: спершу прибирає своє фото, далі — тему, на якій стоїть шаблон
  const removeText = image ? i18n.t("ui.DecoratorModal.prybraty2") : i18n.t("skins.detach");
  const [error, setError] = useState("");
  const formRef = useRef(null);

  // На телефоні шаблони — ряд із прокруткою: показуємо форму цілою, разом із ✓ і ✕
  useLayoutEffect(() => {
    const row = formRef.current?.parentElement;
    const list = row?.closest("[role=radiogroup]");
    if (list) list.scrollLeft += row.getBoundingClientRect().left - list.getBoundingClientRect().left - 12;
  }, []);

  const handleName = (e) => {
    const el = e.target;
    const next = el.value;
    // Стерти можна завжди; під час набору ієрогліфів не втручаємося — обріжемо, коли слово готове
    if (next.length <= name.length || e.nativeEvent.isComposing) {
      setName(next);
      return;
    }
    const fitted = fitText(next, NAME_WIDTH, measureName(el));
    if (fitted === next) {
      setName(next);
      return;
    }
    // Літера посеред повного рядка не має виштовхувати останню; вставлений текст беремо, скільки влізе
    if (next.length - name.length > 1) setName(fitted);
    if (!noMotion()) {
      formRef.current?.animate(
        [0, -4, 4, -2, 0].map((x) => ({ transform: `translateX(${x}px)` })),
        { duration: 220, easing: "ease-out" },
      );
    }
  };

  const save = () => {
    const next = name.trim();
    // Порожня або стандартна назва — лишаємо стандартну, щоб вона перекладалася разом із сайтом
    onSave({ name: next === preset.label ? "" : next, image }, base);
    onClose();
  };
  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError(i18n.t("ui.DecoratorModal.oberitZobrazhenniaPngJpg"));
      return;
    }
    try {
      setImage(await toThumbnail(file));
      setError("");
    } catch {
      setError(i18n.t("ui.DecoratorModal.neVdalosiaProchytatyFail"));
    }
  };

  return (
    <EditForm
      ref={formRef}
      $embedded={embedded}
      data-decorator-ignore="true"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation(); // інакше Esc закрив би все вікно
          onClose();
        } else if (e.key === "Enter" && e.target.type === "text") {
          e.preventDefault();
          save();
        }
      }}
    >
      <PhotoBox>
        <PhotoLabel title={i18n.t("ui.DecoratorModal.oberitZobrazhenniaPngJpg")}>
          <ThumbBox $embedded={embedded}>
            <Thumb preset={preset} image={image} base={base} />
          </ThumbBox>
          <CameraMark><FiCamera aria-hidden="true" /></CameraMark>
          <input
            type="file"
            accept="image/*"
            aria-label={i18n.t("ui.DecoratorModal.oberitZobrazhenniaPngJpg")}
            onChange={handleFile}
          />
        </PhotoLabel>
        {(image || base) && (
          <PhotoRemove
            type="button"
            onClick={() => (image ? setImage("") : setBase(""))}
            title={removeText}
            aria-label={removeText}
          >
            <FiX />
          </PhotoRemove>
        )}
      </PhotoBox>
      <NameInput
        type="text"
        autoFocus
        value={name}
        placeholder={preset.label}
        aria-label={i18n.t("modals.UserSettingsModal.pereimenuvaty")}
        onFocus={(e) => e.target.select()}
        onChange={handleName}
        onCompositionEnd={(e) => setName(fitText(e.target.value, NAME_WIDTH, measureName(e.target)))}
      />
      <EditActions>
        <SmallBtn
          type="button"
          onClick={save}
          title={i18n.t("modals.UserSettingsModal.zberehty")}
          aria-label={i18n.t("modals.UserSettingsModal.zberehty")}
        >
          <FiCheck />
        </SmallBtn>
        <SmallBtn
          type="button"
          onClick={onClose}
          title={i18n.t("modals.UserSettingsModal.skasuvaty")}
          aria-label={i18n.t("modals.UserSettingsModal.skasuvaty")}
        >
          <FiX />
        </SmallBtn>
      </EditActions>
      {error && <EditError role="alert">{error}</EditError>}
    </EditForm>
  );
};

const DecoratorPresetPicker = ({ activePreset, showOriginal, counts = [], onOriginal, onPreset, skin = "", onSkin, onEditSkin, embedded = false }) => {
  const { presetMeta = {}, updatePresetMeta, templateSkins = {}, setTemplateSkin } = useDecorator() || {};
  const [editing, setEditing] = useState(null);
  const chosen = DECORATOR_PRESETS.find((p) => p.id === (showOriginal ? "original" : activePreset));
  const current = skin ? "" : presetMeta[chosen?.id]?.name || chosen?.label;

  return (
    <DecoratorPresetList
      role="radiogroup"
      aria-label={i18n.t("modals.UserSettingsModal.vyhliadSaituVDekoratori")}
      $embedded={embedded}
    >
      <PanelGroup id="templates" title={i18n.t("skins.groupTemplates")} value={current} embedded={embedded}>
      {DECORATOR_PRESETS.map((preset) => {
        const isOriginal = preset.id === "original";
        const active = isOriginal ? showOriginal && !skin : !showOriginal && activePreset === preset.id;
        const count = isOriginal ? 0 : counts[preset.id] || 0;
        const meta = (!isOriginal && presetMeta[preset.id]) || {};
        const label = meta.name || preset.label;
        const base = isOriginal ? "" : templateSkins[preset.id] || "";
        const changes = count ? i18n.t("modals.UserSettingsModal.zmin", { count: count }) : "";
        const hint = isOriginal
          ? preset.hint
          : [findSkin(base)?.label, changes].filter(Boolean).join(" · ") || i18n.t("modals.UserSettingsModal.porozhnii");
        return (
          <AnimatedRow key={preset.id} editing={editing === preset.id} embedded={embedded}>
            {editing === preset.id ? (
              <PresetEditForm
                preset={preset}
                meta={meta}
                base={base}
                embedded={embedded}
                onSave={(patch, nextBase) => {
                  updatePresetMeta?.(preset.id, patch);
                  if (nextBase !== base) setTemplateSkin?.(preset.id, nextBase);
                }}
                onClose={() => setEditing(null)}
              />
            ) : (
              <>
                <DecoratorPresetBtn
                  type="button"
                  role="radio"
                  aria-checked={active}
                  $active={active}
                  $embedded={embedded}
                  $editable={!isOriginal}
                  onClick={() => (isOriginal ? onOriginal() : onPreset(preset.id))}
                  data-decorator-ignore="true"
                >
                  <ThumbBox $embedded={embedded}>
                    <Thumb preset={preset} image={meta.image} base={base} />
                    {count > 0 && (
                      <DecoratorPresetCount role="img" aria-label={i18n.t("modals.UserSettingsModal.zmin", { count: count })}>
                        {count}
                      </DecoratorPresetCount>
                    )}
                  </ThumbBox>
                  <DecoratorPresetText>
                    <DecoratorPresetName title={label}>{label}</DecoratorPresetName>
                    <DecoratorPresetMeta>{hint}</DecoratorPresetMeta>
                  </DecoratorPresetText>
                </DecoratorPresetBtn>
                {!isOriginal && (
                  <RenameBtn
                    type="button"
                    onClick={() => setEditing(preset.id)}
                    title={i18n.t("modals.UserSettingsModal.pereimenuvaty")}
                    aria-label={`${i18n.t("modals.UserSettingsModal.pereimenuvaty")}: ${label}`}
                    data-decorator-ignore="true"
                  >
                    <FiEdit2 />
                  </RenameBtn>
                )}
              </>
            )}
          </AnimatedRow>
        );
      })}
      </PanelGroup>
      {onSkin && (
        <PanelGroup id="themes" title={i18n.t("skins.groupThemes")} value={findSkin(skin)?.label} embedded={embedded}>
        {SKINS.map((item) => (
          <PresetRow key={item.id} $embedded={embedded}>
            <DecoratorPresetBtn
              type="button"
              role="radio"
              aria-checked={skin === item.id}
              $active={skin === item.id}
              $embedded={embedded}
              $editable={Boolean(onEditSkin)}
              onClick={() => onSkin(item.id)}
              data-decorator-ignore="true"
            >
              <ThumbBox $embedded={embedded}>
                <img src={SKIN_THUMBS[item.id]} alt="" draggable="false" />
              </ThumbBox>
              <DecoratorPresetText>
                <DecoratorPresetName title={item.label}>{item.label}</DecoratorPresetName>
                <DecoratorPresetMeta>{item.hint}</DecoratorPresetMeta>
              </DecoratorPresetText>
            </DecoratorPresetBtn>
            {onEditSkin && (
              <RenameBtn
                type="button"
                onClick={() => onEditSkin(item.id)}
                title={i18n.t("skins.edit")}
                aria-label={`${i18n.t("skins.edit")}: ${item.label}`}
                data-decorator-ignore="true"
              >
                <FiEdit2 />
              </RenameBtn>
            )}
          </PresetRow>
        ))}
        </PanelGroup>
      )}
    </DecoratorPresetList>
  );
};

export default DecoratorPresetPicker;
