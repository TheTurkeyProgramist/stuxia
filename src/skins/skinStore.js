import { useSyncExternalStore } from "react";
import i18n from "../i18n/i18n.js";
import { getPref, setPref, removePref, subscribePrefs } from "../utils/prefsStore.js";

// Готові теми всього сайту. Самі теми незмінні: олівець бере тему за основу шаблону Декоратора,
// і правлять уже шаблон.
export const SKINS = [
  { id: "ink", get label() { return i18n.t("skins.ink"); }, get hint() { return i18n.t("skins.inkHint"); } },
  { id: "sakura", get label() { return i18n.t("skins.sakura"); }, get hint() { return i18n.t("skins.sakuraHint"); } },
];

const SKIN_KEY = "site_skin";
const VOLUME_KEY = "skin_sound_volume";
export const DEFAULT_SKIN_VOLUME = 0.4;

export const findSkin = (id) => SKINS.find((s) => s.id === id) || null;

export const getSkin = () => findSkin(getPref(SKIN_KEY))?.id || "";
export const setSkin = (id) => {
  if (findSkin(id)) setPref(SKIN_KEY, id);
  else if (getPref(SKIN_KEY) !== null) removePref(SKIN_KEY);
};
export const useSkin = () => useSyncExternalStore(subscribePrefs, getSkin);

// Шаблони, що взяли готову тему за основу: { [номер шаблону]: "ink" }
const TEMPLATE_SKINS_KEY = "template_skins";
let templateCache = { raw: null, value: {} };
const getTemplateSkins = () => {
  const raw = getPref(TEMPLATE_SKINS_KEY);
  if (raw === templateCache.raw) return templateCache.value;
  let value = {};
  try {
    value = Object.fromEntries(Object.entries(JSON.parse(raw) || {}).filter(([, id]) => findSkin(id)));
  } catch {
    // Зіпсований запис — шаблони без основи
  }
  templateCache = { raw, value };
  return value;
};
export const setTemplateSkin = (index, id) => {
  const next = { ...getTemplateSkins() };
  if (findSkin(id)) next[index] = id;
  else delete next[index];
  setPref(TEMPLATE_SKINS_KEY, JSON.stringify(next));
};
export const useTemplateSkins = () => useSyncExternalStore(subscribePrefs, getTemplateSkins);

// Який шаблон відкрити для правок теми: той, що вже на ній (спершу поточний), далі перший порожній.
// Коли всі зайняті — поточний: його правки лишаються, міняється лише основа
export const pickTemplate = (id, { skins, counts, active }) => {
  if (skins[active] === id) return active;
  const same = counts.findIndex((_, i) => skins[i] === id);
  if (same >= 0) return same;
  const free = counts.findIndex((count, i) => !count && !skins[i]);
  return free >= 0 ? free : active;
};

// Останній вибір у Декораторі. Читається до першого кадру, тож тема шаблону не блимає під час завантаження
const CHOICE_KEY = "decorator_choice";
export const getChoice = () => {
  const [, original, index] = /^(o?)(\d+)$/.exec(getPref(CHOICE_KEY) || "") || [];
  return { original: original === "o", index: Number(index) || 0 };
};
export const saveChoice = (index, original) => {
  const value = `${original ? "o" : ""}${index}`;
  if (getPref(CHOICE_KEY) !== value) setPref(CHOICE_KEY, value);
};

// Тема, яку сайт показує просто зараз: готова або основа активного шаблону
let activeSkin = "";
const activeListeners = new Set();
export const setActiveSkin = (id) => {
  if (id === activeSkin) return;
  activeSkin = id;
  activeListeners.forEach((fn) => fn());
};
const subscribeActive = (fn) => {
  activeListeners.add(fn);
  return () => activeListeners.delete(fn);
};
export const useActiveSkin = () => useSyncExternalStore(subscribeActive, () => activeSkin);

export const getSkinVolume = () => {
  const raw = getPref(VOLUME_KEY);
  const value = raw === null ? NaN : Number(raw);
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : DEFAULT_SKIN_VOLUME;
};
export const setSkinVolume = (value) => setPref(VOLUME_KEY, String(value));
export const useSkinVolume = () => useSyncExternalStore(subscribePrefs, getSkinVolume);

// Чому поля Декоратора заблоковані: «Оригінал» або готова тема
export const lockedText = (skin) =>
  skin
    ? i18n.t("skins.locked", { name: findSkin(skin)?.label })
    : i18n.t("ui.DecoratorModal.oryhinalNeZminiuietsia");
