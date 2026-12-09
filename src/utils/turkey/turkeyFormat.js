// Формат .turkey — власний формат Стихії: «живий звук».
// .turkey — це СПРАВЖНІЙ АУДІОФАЙЛ (Ogg Opus, лише з іншим розширенням): його відтворює будь-який плеєр.
// Правила, як звук змінюється за порою доби, року та фазою Місяця, лежать усередині як тег
// метаданих TURKEY=<JSON> (звичайні плеєри його ігнорують, а Стихія читає).
// Один і той самий звук звучить по-різному залежно від часу. Докладний опис — у TURKEY_FORMAT.md.
import { DAYPARTS, SEASONS, MOON_PHASES } from "./turkeyContext.js";
import { PARAM_LIMITS } from "./turkeyMix.js";

export const TURKEY_VERSION = 1;
export const TURKEY_EXTENSION = ".turkey";
export const TURKEY_TAG = "TURKEY";
// Файл-аудіо: Ogg Opus; відтворюється як audio/ogg
export const TURKEY_AUDIO_MIME = "audio/ogg";
// Правила (JSON усередині тегу) невеликі
export const MAX_RULES_BYTES = 64 * 1024;
// Увесь файл із аудіо — до 40 МБ
export const MAX_TURKEY_FILE_BYTES = 40 * 1024 * 1024;

const DIMENSIONS = { daypart: DAYPARTS, season: SEASONS, moon: MOON_PHASES };
const TRACK_RE = /^[a-z0-9-]{1,40}$/;

const isObject = (v) => v && typeof v === "object" && !Array.isArray(v);
// Керувальні символи (код < 32) замінюємо пробілом; без регулярного виразу, щоб лінтер не скаржився
const text = (v, max) =>
  typeof v === "string"
    ? [...v].map((ch) => (ch.charCodeAt(0) < 32 ? " " : ch)).join("").trim().slice(0, max)
    : "";

const normalizeBlock = (raw, path, warnings) => {
  const out = {};
  if (!isObject(raw)) return out;
  for (const [key, value] of Object.entries(raw)) {
    if (!PARAM_LIMITS[key]) {
      warnings.push(`${path}.${key}: невідомий параметр, пропущено`);
      continue;
    }
    if (typeof value !== "number" || !Number.isFinite(value)) {
      warnings.push(`${path}.${key}: має бути число, пропущено`);
      continue;
    }
    const [lo, hi] = PARAM_LIMITS[key];
    if (value < lo || value > hi) warnings.push(`${path}.${key}: ${value} поза межами ${lo}…${hi}, обрізано`);
    out[key] = Math.min(hi, Math.max(lo, value));
  }
  return out;
};

const normalizeSound = (raw, errors) => {
  if (raw === undefined || raw === null) return null;
  if (!isObject(raw)) {
    errors.push("sound має бути об'єктом");
    return null;
  }
  if (typeof raw.track === "string") {
    if (!TRACK_RE.test(raw.track)) {
      errors.push("sound.track: лише малі латинські літери, цифри й дефіс (до 40 символів)");
      return null;
    }
    return { track: raw.track };
  }
  if (typeof raw.url === "string") {
    if (!/^https:\/\//i.test(raw.url) || raw.url.length > 2000) {
      errors.push("sound.url: дозволено лише https-посилання");
      return null;
    }
    return { url: raw.url };
  }
  errors.push("sound має містити track або url (звук файлу .turkey — це сам файл)");
  return null;
};

// Перевіряє й нормалізує вже розібраний об'єкт. Нічого не кидає: повертає { ok, value, errors, warnings }
export const normalizeTurkey = (raw) => {
  const errors = [];
  const warnings = [];
  if (!isObject(raw)) return { ok: false, value: null, errors: ["Файл має бути JSON-об'єктом"], warnings };
  if (raw.turkey !== TURKEY_VERSION) {
    return { ok: false, value: null, errors: [`Невідома версія формату: очікується "turkey": ${TURKEY_VERSION}`], warnings };
  }

  const value = {
    turkey: TURKEY_VERSION,
    name: text(raw.name, 80) || "Без назви",
    author: text(raw.author, 80),
    description: text(raw.description, 400),
    intensity: 1,
  };
  if (raw.intensity !== undefined) {
    if (typeof raw.intensity === "number" && Number.isFinite(raw.intensity)) value.intensity = Math.min(1, Math.max(0, raw.intensity));
    else warnings.push("intensity: має бути число 0…1, використано 1");
  }

  const sound = normalizeSound(raw.sound, errors);
  if (sound) value.sound = sound;

  for (const [dimension, names] of Object.entries(DIMENSIONS)) {
    const rules = raw[dimension];
    if (rules === undefined) continue;
    if (!isObject(rules)) {
      warnings.push(`${dimension}: має бути об'єктом, пропущено`);
      continue;
    }
    value[dimension] = {};
    for (const [name, block] of Object.entries(rules)) {
      if (!names.includes(name)) {
        warnings.push(`${dimension}.${name}: невідома назва, пропущено (дозволено: ${names.join(", ")})`);
        continue;
      }
      value[dimension][name] = normalizeBlock(block, `${dimension}.${name}`, warnings);
    }
  }

  return { ok: errors.length === 0, value: errors.length ? null : value, errors, warnings };
};

// Розбирає ТЕКСТ правил (JSON): саме він лежить у тезі TURKEY усередині аудіофайлу
export const parseTurkey = (source) => {
  if (typeof source !== "string") return { ok: false, value: null, errors: ["Порожні правила"], warnings: [] };
  const body = source.charCodeAt(0) === 0xfeff ? source.slice(1) : source; // BOM на початку
  if (body.length > MAX_RULES_BYTES) return { ok: false, value: null, errors: ["Правила завеликі (понад 64 КБ)"], warnings: [] };
  let raw;
  try {
    raw = JSON.parse(body);
  } catch {
    return { ok: false, value: null, errors: ["Правила .turkey не вдалося прочитати: це не JSON"], warnings: [] };
  }
  return normalizeTurkey(raw);
};

export const serializeTurkey = (turkey) => {
  const { ok, value, errors } = normalizeTurkey({ ...turkey, turkey: TURKEY_VERSION });
  if (!ok) throw new Error(errors.join("; "));
  // Компактний JSON: він лежить у тезі метаданих аудіофайлу
  return JSON.stringify(value);
};

export const turkeyFileName = (name) => {
  const slug = String(name || "turkey")
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 40);
  return `${slug || "turkey"}${TURKEY_EXTENSION}`;
};

// ── Читання .turkey (аудіофайл Ogg Opus + тег TURKEY) ─────────────────────────────

const asciiAt = (bytes, offset, text) => {
  for (let i = 0; i < text.length; i++) if (bytes[offset + i] !== text.charCodeAt(i)) return false;
  return true;
};

// Знаходить блок "OpusTags" і повертає список рядків "КЛЮЧ=значення"
// Один коментар (обкладинка в METADATA_BLOCK_PICTURE) може бути великим, правила TURKEY — до 64 КБ
const MAX_COMMENT_BYTES = 4 * 1024 * 1024;

// Збирає перші пакети логічного потоку Ogg (OpusHead, OpusTags), склеюючи сегменти через межі сторінок.
// Якщо файл обрізаний (читаємо лише початок), повертає те, що встигли зібрати.
const readOggHeaderPackets = (bytes, count = 2) => {
  const packets = [];
  let current = [];
  let pos = 0;
  const flush = () => {
    const total = current.reduce((n, c) => n + c.length, 0);
    const out = new Uint8Array(total);
    let o = 0;
    current.forEach((c) => { out.set(c, o); o += c.length; });
    current = [];
    return out;
  };
  while (pos + 27 <= bytes.length && packets.length < count) {
    if (!asciiAt(bytes, pos, "OggS")) return null;
    const segs = bytes[pos + 26];
    let data = pos + 27 + segs;
    for (let i = 0; i < segs && packets.length < count; i++) {
      const len = bytes[pos + 27 + i];
      current.push(bytes.subarray(Math.min(data, bytes.length), Math.min(data + len, bytes.length)));
      data += len;
      if (len < 255) packets.push(flush());
    }
    pos = data;
  }
  if (packets.length < count && current.length) packets.push(flush());
  return packets;
};

const parseCommentPacket = (pkt) => {
  if (!pkt || pkt.length < 16 || !asciiAt(pkt, 0, "OpusTags")) return null;
  const view = new DataView(pkt.buffer, pkt.byteOffset, pkt.byteLength);
  const decoder = new TextDecoder("utf-8");
  let p = 8;
  p += 4 + view.getUint32(p, true); // назва кодера (vendor)
  if (p + 4 > pkt.length) return [];
  const count = view.getUint32(p, true);
  p += 4;
  const comments = [];
  for (let i = 0; i < count && i < 256; i++) {
    if (p + 4 > pkt.length) break;
    const len = view.getUint32(p, true);
    p += 4;
    if (len > MAX_COMMENT_BYTES || p + len > pkt.length) break;
    comments.push(decoder.decode(pkt.subarray(p, p + len)));
    p += len;
  }
  return comments;
};

export const readOpusComments = (bytes) => {
  if (bytes.length > 4 && asciiAt(bytes, 0, "OggS")) {
    const packets = readOggHeaderPackets(bytes, 2);
    const comments = packets && parseCommentPacket(packets[1]);
    if (comments) return comments;
  }
  // Запасний шлях: шукаємо мітку OpusTags напряму
  const limit = Math.min(bytes.length - 8, 256 * 1024);
  for (let i = 0; i < limit; i++) {
    if (bytes[i] === 0x4f && asciiAt(bytes, i, "OpusTags")) return parseCommentPacket(bytes.subarray(i));
  }
  return null;
};

// Теги файлу як об'єкт { TITLE, ARTIST, ... } (ключі великими літерами; великі значення на кшталт обкладинки — окремо)
export const readTurkeyTags = (bytes) => {
  const tags = {};
  (readOpusComments(bytes) || []).forEach((c) => {
    const eq = c.indexOf("=");
    if (eq > 0) {
      const key = c.slice(0, eq).toUpperCase();
      if (!(key in tags)) tags[key] = c.slice(eq + 1);
    }
  });
  return tags;
};

// Обкладинка: стандартний тег Vorbis/Opus METADATA_BLOCK_PICTURE (base64 блоку FLAC PICTURE).
// Її бачать і VLC, і Медіапрогравач Windows. Повертає Blob або null.
export const readTurkeyCover = (bytes) => {
  const b64 = readTurkeyTags(bytes).METADATA_BLOCK_PICTURE;
  if (!b64) return null;
  try {
    const bin = atob(b64.replace(/\s+/g, ""));
    const raw = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) raw[i] = bin.charCodeAt(i);
    const dv = new DataView(raw.buffer);
    let p = 4; // тип картинки
    const mimeLen = dv.getUint32(p); p += 4;
    const mime = new TextDecoder().decode(raw.subarray(p, p + mimeLen)); p += mimeLen;
    const descLen = dv.getUint32(p); p += 4 + descLen;
    p += 16; // ширина, висота, глибина кольору, кількість кольорів
    const dataLen = dv.getUint32(p); p += 4;
    if (!/^image\/(png|jpeg|webp|gif)$/i.test(mime) || p + dataLen > raw.length) return null;
    return new Blob([raw.subarray(p, p + dataLen)], { type: mime });
  } catch {
    return null;
  }
};

// Розбирає файл .turkey: { ok, value, errors, warnings, audio }, де audio — Blob для <audio>
export const parseTurkeyFile = (buffer) => {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const fail = (message) => ({ ok: false, value: null, errors: [message], warnings: [], audio: null });
  if (bytes.length > MAX_TURKEY_FILE_BYTES) return fail("Файл завеликий (понад 40 МБ)");
  if (!(bytes.length > 4 && asciiAt(bytes, 0, "OggS"))) return fail("Це не файл .turkey: очікується аудіо Ogg Opus");
  const comments = readOpusComments(bytes);
  if (!comments) return fail("Це аудіо без тегів Opus: не схоже на .turkey");
  const prefix = TURKEY_TAG + "=";
  const entry = comments.find((c) => c.toUpperCase().startsWith(prefix));
  if (!entry) return fail("У файлі немає правил TURKEY: це звичайне аудіо, не .turkey");
  const parsed = parseTurkey(entry.slice(prefix.length));
  return { ...parsed, audio: parsed.ok ? new Blob([bytes], { type: TURKEY_AUDIO_MIME }) : null };
};

export const readTurkeyFile = async (file) => {
  if (!file) return { ok: false, value: null, errors: ["Файл не вибрано"], warnings: [], audio: null };
  return parseTurkeyFile(await file.arrayBuffer());
};

// Скачування готового файлу .turkey на пристрій (браузер і десктопний застосунок)
export const downloadTurkeyFile = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = turkeyFileName(name);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// ── Вбудовані набори ───────────────────────────────────────────────────────────

export const PRESETS = {
  "zhyvyi-zvuk": {
    turkey: TURKEY_VERSION,
    name: "Живий звук",
    author: "TheTurkeyStudio",
    description: "Той самий звук, але вночі темніший і повільніший, ввечері теплий, удень світлий; взимку затишний, влітку яскравий; на повний місяць мерехтить, на новий затихає.",
    intensity: 1,
    daypart: {
      night: { gain: -3, rate: 0.97, lowpass: 4500, lowShelf: 1.5 },
      dawn: { gain: -1, highpass: 60, highShelf: 1 },
      day: { highShelf: 1.5 },
      dusk: { gain: -1, lowShelf: 2, lowpass: 9000 },
    },
    season: {
      winter: { rate: 0.98, lowpass: 7000, lowShelf: 1.5 },
      spring: { highShelf: 1 },
      summer: { rate: 1.01, highShelf: 2 },
      autumn: { gain: -1, lowShelf: 2, lowpass: 9000 },
    },
    moon: {
      new: { gain: -3, lowpass: 3500, highShelf: -2 },
      full: { gain: 1, highShelf: 3 },
      firstQuarter: { highShelf: 0.5 },
      lastQuarter: { lowShelf: 0.5 },
    },
  },
  "misiachnyi": {
    turkey: TURKEY_VERSION,
    name: "Місячний",
    author: "TheTurkeyStudio",
    description: "Сильніша залежність від Місяця: на новий — майже під водою, на повний — холодне срібне сяйво.",
    intensity: 1,
    daypart: {
      night: { gain: -2, lowpass: 6000 },
      day: {},
    },
    moon: {
      new: { gain: -5, lowpass: 1800, lowShelf: 3, rate: 0.96 },
      waxingCrescent: { gain: -3, lowpass: 3000 },
      firstQuarter: { gain: -1, lowpass: 6000 },
      waxingGibbous: { highShelf: 2 },
      full: { gain: 1.5, highShelf: 5, highpass: 120, rate: 1.02 },
      waningGibbous: { highShelf: 2 },
      lastQuarter: { gain: -1, lowpass: 6000 },
      waningCrescent: { gain: -3, lowpass: 3000 },
    },
  },
};
