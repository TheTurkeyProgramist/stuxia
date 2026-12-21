// Мова, яку вибрав відвідувач (атрибут lang-menu), і його власні мовні пакети (lang-packs).
// Усе живе в localStorage сайту, де стоїть інформер: спільне для всіх інформерів цього сайту.
// Пакет = мова-основа + переклади поверх неї; скачаний файл — звичайний мовний пакет
// (як у LOCALES.md), тож його можна віддати програмісту й підключити через locale-url.
import { LANGUAGES, RTL, getLocale, hasLocale, loadLocale, registerLocale } from "./core.js";

export const VLIMITS = { packs: 3, nameLength: 40, textLength: 300, fileBytes: 200 * 1024 };
export const FILE_FORMAT = "stykhiia-widget-lang";
const LANG_KEY = "stykhiia-widget:vlang";
const PACKS_KEY = "stykhiia-widget:vpacks";
export const LANG_EVENT = "stykhiia-lang"; // інші інформери на сторінці міняють мову разом

const ls = () => {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
};
const readJson = (key, fallback) => {
  try {
    return JSON.parse(ls()?.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
};
const writeJson = (key, value) => {
  try {
    ls()?.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false; // приватний режим або переповнене сховище
  }
};

export const isOwnCode = (code) => /^x-[a-z0-9]+$/.test(String(code || ""));

// ───────── Плоский вигляд пакета для редактора: "ui.edit.add", "ui.dir.0" ─────────
export const flattenPack = (obj, prefix = "", out = {}) => {
  for (const [k, v] of Object.entries(obj || {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object") flattenPack(v, key, out);
    else if (typeof v === "string") out[key] = v;
  }
  return out;
};
const editable = (pack) => flattenPack({ ui: pack.ui, report: pack.report, folk: pack.folk });

const holes = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join();
/** null — рядок годиться; "tokens" — загублено {плейсхолдер}; "long" — задовгий. */
export const checkText = (original, text) => {
  if (text.length > VLIMITS.textLength) return "long";
  return holes(original) === holes(text) ? null : "tokens";
};

const setPath = (obj, path, value) => {
  const parts = path.split(".");
  let node = obj;
  for (const p of parts.slice(0, -1)) {
    if (node[p] == null || typeof node[p] !== "object") return;
    node = node[p];
  }
  node[parts[parts.length - 1]] = value;
};

/** Повний мовний пакет: основа + переклади (лише наявні ключі й лише справні рядки). */
export const buildPack = (stored, basePack = getLocale(stored.base)) => {
  const pack = JSON.parse(JSON.stringify({ ui: basePack.ui, report: basePack.report, folk: basePack.folk }));
  const flat = editable(basePack);
  for (const [k, v] of Object.entries(stored.strings || {})) {
    if (typeof v === "string" && v.trim() && k in flat && !checkText(flat[k], v)) setPath(pack, k, v);
  }
  return { code: stored.code, name: stored.name, dir: basePack.dir || (RTL.includes(stored.base) ? "rtl" : "ltr"), ...pack };
};

// ───────── Вибір відвідувача ─────────
export const visitorLang = () => {
  const v = ls()?.getItem(LANG_KEY);
  return v && (LANGUAGES[v] || isOwnCode(v)) ? v : null;
};
export const setVisitorLang = (code) => {
  try {
    if (code) ls()?.setItem(LANG_KEY, code);
    else ls()?.removeItem(LANG_KEY);
  } catch {
    /* без сховища — лише до перезавантаження */
  }
  globalThis.dispatchEvent?.(new CustomEvent(LANG_EVENT, { detail: { lang: code } }));
};

// ───────── Власні пакети ─────────
export const listOwnPacks = () => {
  const list = readJson(PACKS_KEY, []);
  return Array.isArray(list) ? list.filter((p) => p && isOwnCode(p.code) && LANGUAGES[p.base]) : [];
};
export const getOwnPack = (code) => listOwnPacks().find((p) => p.code === code) || null;

/** Мова для дат і назв міст: у власного пакета — його основа. */
export const intlLang = (code) => (isOwnCode(code) ? getOwnPack(code)?.base || "en" : code);

/** Основа має бути завантажена (uk/en вшиті, решта — файлом), потім реєструємо пакет. */
export const ensureOwnPack = async (code, localeUrl) => {
  const p = getOwnPack(code);
  if (!p) return false;
  if (!hasLocale(p.base)) await loadLocale(p.base, localeUrl);
  registerLocale(buildPack(p));
  return true;
};

const newCode = () => `x-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/** Зберегти пакет. Кидає "limit" (забагато пакетів) або "storage" (сховище недоступне). */
export const saveOwnPack = ({ code, name, base, strings }) => {
  const list = listOwnPacks();
  const i = list.findIndex((p) => p.code === code);
  if (i < 0 && list.length >= VLIMITS.packs) throw new Error("limit");
  const clean = {};
  for (const [k, v] of Object.entries(strings || {})) if (typeof v === "string" && v.trim()) clean[k] = v.slice(0, VLIMITS.textLength);
  const next = {
    code: i < 0 ? newCode() : code,
    name: String(name || "").replace(/\s+/g, " ").trim().slice(0, VLIMITS.nameLength) || "My language",
    base: LANGUAGES[base] ? base : "en",
    strings: clean,
  };
  if (i < 0) list.push(next);
  else list[i] = next;
  if (!writeJson(PACKS_KEY, list)) throw new Error("storage");
  return next;
};

export const deleteOwnPack = (code) => {
  writeJson(PACKS_KEY, listOwnPacks().filter((p) => p.code !== code));
  if (visitorLang() === code) setVisitorLang(null);
};

// ───────── Файли ─────────
export const packFile = (stored) => ({ format: FILE_FORMAT, version: 1, base: stored.base, ...buildPack(stored) });

export const downloadOwnPack = (stored) => {
  const blob = new Blob([JSON.stringify(packFile(stored), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${String(stored.name).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "language"}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/**
 * Файл → чернетка { name, base, strings }. Приймає і наш файл, і будь-який мовний пакет
 * з LOCALES.md: залишаємо лише рядки, які відрізняються від основи.
 */
export const parsePackFile = async (text, localeUrl) => {
  if (text.length > VLIMITS.fileBytes) throw new Error("big");
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("json");
  }
  if (!data || typeof data !== "object" || (!data.ui && !data.report && !data.folk)) throw new Error("format");
  const base = LANGUAGES[data.base] ? data.base : LANGUAGES[data.code] ? data.code : "en";
  if (!hasLocale(base)) await loadLocale(base, localeUrl);
  const orig = editable(getLocale(base));
  const strings = {};
  for (const [k, v] of Object.entries(editable(data))) {
    if (k in orig && v !== orig[k]) strings[k] = String(v).slice(0, VLIMITS.textLength);
  }
  return { name: String(data.name || "").slice(0, VLIMITS.nameLength), base, strings };
};

/** Рядки для редактора: [ключ, оригінал]. */
export const editableEntries = (base) => Object.entries(editable(getLocale(base)));
