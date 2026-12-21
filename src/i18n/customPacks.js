// Власні мовні пакети сайту: людина бере одну з 26 мов за основу й перекладає рядки по-своєму.
// Пакет накладається поверх мови-основи: що не перекладено, лишається її мовою, а дати,
// напрям письма й шрифти — теж від основи. Зберігається лише в цьому браузері (prefs),
// тому пакет можна скачати файлом і завантажити назад — навіть після скидання сайту.
import { getPref, setPref, removePref } from "../utils/prefsStore.js";

export const PACKS_KEY = "customLangPacks";
export const ACTIVE_KEY = "customLangActive";
export const PACK_FORMAT = "stykhiia-lang-pack";

// Ліміти: щоб сховище браузера не розпухало, а чужий файл не зламав сайт
export const LIMITS = {
  packs: 5, // пакетів на браузер
  nameLength: 40, // символів у назві
  textLength: 1000, // символів в одному рядку перекладу
  fileBytes: 1024 * 1024, // розмір файлу для імпорту
};

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

/** { a: { b: "x" } } → { "a.b": "x" } */
export const flatten = (obj, prefix = "", out = {}) => {
  for (const [k, v] of Object.entries(obj || {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (isObj(v)) flatten(v, key, out);
    else if (typeof v === "string") out[key] = v;
  }
  return out;
};

// Підстановки {{city}} і теги <1>…</1>, <br/> мають збігатися з оригіналом —
// інакше рядок ламає інтерфейс, тож такий переклад не застосовуємо
const tokens = (s) => [...String(s).matchAll(/\{\{\s*[\w.-]+\s*\}\}|<\/?\w+\s*\/?>/g)].map((m) => m[0].replace(/\s+/g, "")).sort().join("|");
export const tokensMatch = (original, translated) => tokens(original) === tokens(translated);

/** Перевірка одного рядка перекладу: null — гаразд, інакше код проблеми. */
export const checkString = (original, translated) => {
  if (typeof translated !== "string") return "type";
  if (translated.length > LIMITS.textLength) return "long";
  if (!tokensMatch(original, translated)) return "tokens";
  return null;
};

/** Мовний файл основи з перекладами поверх (новий об'єкт, оригінал модуля не змінюємо). */
export const applyStrings = (base, strings) => {
  const out = structuredClone(base);
  const flat = flatten(base);
  for (const [key, value] of Object.entries(strings || {})) {
    if (!(key in flat) || !value || checkString(flat[key], value)) continue;
    const path = key.split(".");
    let node = out;
    for (const p of path.slice(0, -1)) node = node[p];
    node[path[path.length - 1]] = value;
  }
  return out;
};

const read = () => {
  try {
    const list = JSON.parse(getPref(PACKS_KEY) || "[]");
    return Array.isArray(list) ? list.filter((p) => p && p.id && p.base) : [];
  } catch {
    return [];
  }
};

export const listPacks = () => read();
export const getPack = (id) => read().find((p) => p.id === id) || null;
export const getActivePack = () => {
  const id = getPref(ACTIVE_KEY);
  return id ? getPack(id) : null;
};

const write = (list) => setPref(PACKS_KEY, JSON.stringify(list));

const cleanName = (name) => String(name || "").replace(/\s+/g, " ").trim().slice(0, LIMITS.nameLength);

/** Зберегти (створити чи оновити) пакет. Повертає збережений пакет або кидає помилку "limit". */
export const savePack = (pack) => {
  const list = read();
  const i = list.findIndex((p) => p.id === pack.id);
  if (i < 0 && list.length >= LIMITS.packs) throw new Error("limit");
  const strings = {};
  for (const [k, v] of Object.entries(pack.strings || {})) if (typeof v === "string" && v.trim()) strings[k] = v.slice(0, LIMITS.textLength);
  const next = {
    id: pack.id || `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName(pack.name) || "My language",
    base: pack.base,
    strings,
    updated: Date.now(),
  };
  if (i < 0) list.push(next);
  else list[i] = next;
  write(list);
  return next;
};

export const deletePack = (id) => {
  write(read().filter((p) => p.id !== id));
  if (getPref(ACTIVE_KEY) === id) removePref(ACTIVE_KEY);
};

/**
 * Увімкнути пакет (або вимкнути — id = null) і перемалювати сайт.
 * Мову-основу перезавантажуємо, бо переклади накладаються під час її завантаження (i18n.js).
 */
export const activatePack = async (i18n, id) => {
  const prevBase = getActivePack()?.base;
  const base = id ? getPack(id)?.base : null;
  if (id) {
    setPref(ACTIVE_KEY, id);
    // Після перезавантаження сайт має відкритися мовою-основою пакета (як вибір у вікні мов)
    setPref("i18nextLng", base);
    setPref("i18nLangChosen", "1");
  } else removePref(ACTIVE_KEY);
  const langs = [...new Set([prevBase, base].filter(Boolean))];
  if (langs.length) await i18n.reloadResources(langs);
  await i18n.changeLanguage(base || i18n.language);
};

/** Переклади для мови, яку зараз вантажить i18n (якщо активний пакет саме на ній). */
export const overridesFor = (lng) => {
  const p = getActivePack();
  return p && p.base === lng ? p.strings : null;
};

// ───────── Файли ─────────

export const packToFile = (pack) => ({
  format: PACK_FORMAT,
  version: 1,
  name: pack.name,
  base: pack.base,
  exported: new Date().toISOString(),
  strings: pack.strings,
});

const download = (data, filename) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const slug = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "pack";

export const downloadPack = (pack) => download(packToFile(pack), `stykhiia-${slug(pack.name)}.json`);

/** Усі пакети одним файлом — перед скиданням сайту. */
export const downloadAllPacks = () => {
  const list = read();
  if (!list.length) return false;
  download({ format: PACK_FORMAT, version: 1, packs: list.map(packToFile) }, "stykhiia-language-packs.json");
  return true;
};

/**
 * Розібрати файл (один пакет або кілька) → масив чернеток { name, base, strings }.
 * supported — коди мов, які можуть бути основою.
 */
export const parsePackFile = (text, supported) => {
  if (text.length > LIMITS.fileBytes) throw new Error("big");
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("json");
  }
  const items = Array.isArray(data?.packs) ? data.packs : [data];
  const out = [];
  for (const it of items) {
    if (it?.format !== PACK_FORMAT || !supported.includes(it.base) || !isObj(it.strings)) continue;
    const strings = {};
    for (const [k, v] of Object.entries(it.strings)) if (typeof v === "string" && k.length < 200) strings[k] = v.slice(0, LIMITS.textLength);
    out.push({ name: cleanName(it.name), base: it.base, strings });
  }
  if (!out.length) throw new Error("format");
  return out;
};
