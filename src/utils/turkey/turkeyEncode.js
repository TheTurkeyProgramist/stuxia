// Перекодувальник у .turkey: будь-яке аудіо, яке вміє розкодувати браузер → Opus (WebCodecs) → Ogg
// з тегом TURKEY. Усе робиться на пристрої, без сервера; у десктопному застосунку працює так само.
import { PRESETS, serializeTurkey, parseTurkeyFile, TURKEY_TAG, TURKEY_AUDIO_MIME } from "./turkeyFormat.js";

const SAMPLE_RATE = 48000;
const FRAME = 960; // 20 мс
const PRE_SKIP = 312; // затримка кодувальника libopus на 48 кГц
const MAX_ENCODE_MIN = 10;

// ---- Ogg ----
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let r = i << 24;
    for (let k = 0; k < 8; k++) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1;
    t[i] = r >>> 0;
  }
  return t;
})();

const oggCrc = (bytes) => {
  let crc = 0;
  for (let i = 0; i < bytes.length; i++) crc = ((crc << 8) ^ crcTable[((crc >>> 24) ^ bytes[i]) & 0xff]) >>> 0;
  return crc >>> 0;
};

const makePage = ({ packets, headerType, granule, serial, seq, lastContinued = false }) => {
  const lacing = [];
  packets.forEach((p, i) => {
    let n = p.length;
    while (n >= 255) { lacing.push(255); n -= 255; }
    // останній пакет сторінки, що продовжується на наступній, не закриваємо коротким сегментом
    if (!(lastContinued && i === packets.length - 1)) lacing.push(n);
  });
  const body = packets.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(27 + lacing.length + body);
  const dv = new DataView(out.buffer);
  out.set([0x4f, 0x67, 0x67, 0x53, 0, headerType]);
  dv.setUint32(6, Number(BigInt.asUintN(64, BigInt(granule)) & 0xffffffffn), true);
  dv.setUint32(10, Number(BigInt.asUintN(64, BigInt(granule)) >> 32n), true);
  dv.setUint32(14, serial, true);
  dv.setUint32(18, seq, true);
  out[26] = lacing.length;
  out.set(lacing, 27);
  let o = 27 + lacing.length;
  packets.forEach((p) => { out.set(p, o); o += p.length; });
  dv.setUint32(22, oggCrc(out), true);
  return out;
};

const utf8 = (s) => new TextEncoder().encode(s);

export const buildOpusHead = (channels, sampleRate = SAMPLE_RATE) => {
  const h = new Uint8Array(19);
  const dv = new DataView(h.buffer);
  h.set(utf8("OpusHead"));
  h[8] = 1;
  h[9] = channels;
  dv.setUint16(10, PRE_SKIP, true);
  dv.setUint32(12, sampleRate, true);
  dv.setUint16(16, 0, true);
  h[18] = 0;
  return h;
};

export const buildOpusTags = (comments, vendor = "Stuxia") => {
  const parts = [utf8("OpusTags")];
  const u32 = (n) => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n, true); return b; };
  const v = utf8(vendor);
  parts.push(u32(v.length), v);
  const list = Object.entries(comments).map(([k, val]) => utf8(`${k}=${val}`));
  parts.push(u32(list.length));
  list.forEach((c) => parts.push(u32(c.length), c));
  const total = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  parts.forEach((p) => { out.set(p, o); o += p.length; });
  return out;
};

/** Збирає Ogg Opus з готових пакетів Opus (по 20 мс). Повертає Uint8Array. */
export const muxOggOpus = ({ packets, channels, comments, serial = 0x7475726b }) => {
  const pages = [];
  let seq = 0;
  pages.push(makePage({ packets: [buildOpusHead(channels)], headerType: 2, granule: 0, serial, seq: seq++ }));
  const tags = buildOpusTags(comments);
  // теги можуть бути великими (до 64 КБ правил): одна сторінка вміщує до 255 сегментів ≈ 65 КБ,
  // тож довші теги розкладаємо на кілька сторінок-продовжень
  const PAGE_MAX = 255 * 255 - 255;
  if (tags.length <= PAGE_MAX) {
    pages.push(makePage({ packets: [tags], headerType: 0, granule: 0, serial, seq: seq++ }));
  } else {
    for (let off = 0; off < tags.length; off += PAGE_MAX) {
      const chunk = tags.subarray(off, off + PAGE_MAX);
      const last = off + PAGE_MAX >= tags.length;
      pages.push(makePage({ packets: [chunk], headerType: off === 0 ? 0 : 1, granule: last ? 0 : -1, serial, seq: seq++, lastContinued: !last }));
    }
  }
  const PER_PAGE = 50;
  for (let i = 0; i < packets.length; i += PER_PAGE) {
    const slice = packets.slice(i, i + PER_PAGE);
    const end = i + slice.length;
    const isLast = end >= packets.length;
    pages.push(makePage({
      packets: slice,
      headerType: isLast ? 4 : 0,
      granule: PRE_SKIP + end * FRAME,
      serial,
      seq: seq++,
    }));
  }
  const total = pages.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  pages.forEach((p) => { out.set(p, o); o += p.length; });
  return out;
};


// ── Обкладинка: блок FLAC PICTURE у base64, тег METADATA_BLOCK_PICTURE ──
export const buildPictureComment = (imageBytes, mime, width = 0, height = 0) => {
  const enc = new TextEncoder();
  const m = enc.encode(mime);
  const out = new Uint8Array(32 + m.length + imageBytes.length);
  const dv = new DataView(out.buffer);
  let p = 0;
  dv.setUint32(p, 3); p += 4; // 3 = передня обкладинка
  dv.setUint32(p, m.length); p += 4; out.set(m, p); p += m.length;
  dv.setUint32(p, 0); p += 4; // опис
  dv.setUint32(p, width); dv.setUint32(p + 4, height); dv.setUint32(p + 8, 24); dv.setUint32(p + 12, 0); p += 16;
  dv.setUint32(p, imageBytes.length); p += 4; out.set(imageBytes, p);
  let bin = "";
  for (let i = 0; i < out.length; i += 0x8000) bin += String.fromCharCode(...out.subarray(i, i + 0x8000));
  return btoa(bin);
};

// Зменшує картинку до 600×600 (JPEG), щоб файл не роздувався
const prepareCover = async (file) => {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 600 / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  canvas.getContext("2d").drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.85));
  if (!blob) throw new Error("cover");
  return buildPictureComment(new Uint8Array(await blob.arrayBuffer()), "image/jpeg", w, h);
};

export const canEncodeTurkey = () =>
  typeof window !== "undefined" && typeof window.AudioEncoder === "function" && typeof window.AudioData === "function" &&
  (typeof window.AudioContext === "function" || typeof window.webkitAudioContext === "function");

const decodeFile = async (blob) => {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC({ sampleRate: SAMPLE_RATE });
  try {
    return await ctx.decodeAudioData(await blob.arrayBuffer());
  } finally {
    ctx.close().catch(() => {});
  }
};

/** AudioBuffer (48 кГц) → пакети Opus через WebCodecs */
const encodeBufferToOpus = async (decoded, onProgress) => {
  const channels = Math.min(2, decoded.numberOfChannels);
  const data = Array.from({ length: channels }, (_, c) => decoded.getChannelData(c));
  const frames = Math.ceil(decoded.length / FRAME);
  const packets = [];
  let encodeError = null;

  const encoder = new window.AudioEncoder({
    output: (chunk) => {
      const b = new Uint8Array(chunk.byteLength);
      chunk.copyTo(b);
      packets.push(b);
    },
    error: (e) => { encodeError = e; },
  });
  encoder.configure({ codec: "opus", sampleRate: SAMPLE_RATE, numberOfChannels: channels, bitrate: channels === 1 ? 64000 : 96000 });

  for (let f = 0; f < frames; f++) {
    if (encodeError) break;
    const buf = new Float32Array(FRAME * channels);
    for (let i = 0; i < FRAME; i++) {
      const idx = f * FRAME + i;
      for (let c = 0; c < channels; c++) buf[i * channels + c] = idx < decoded.length ? data[c][idx] : 0;
    }
    const ad = new window.AudioData({
      format: "f32", sampleRate: SAMPLE_RATE, numberOfFrames: FRAME, numberOfChannels: channels,
      timestamp: Math.round((f * FRAME * 1e6) / SAMPLE_RATE), data: buf,
    });
    encoder.encode(ad);
    ad.close();
    if (f % 200 === 0) {
      if (onProgress) onProgress(f / frames);
      // віддаємо потік інтерфейсу й не даємо черзі кодувальника розростися
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  await encoder.flush();
  encoder.close();
  if (encodeError) throw encodeError;
  if (!packets.length) throw new Error("empty");
  return { packets, channels };
};

/**
 * Перекодовує аудіофайл у .turkey.
 * @returns {Promise<{blob: Blob, name: string}>} — кидає Error з поясненням, якщо не вийшло
 */
export const encodeToTurkey = async (file, { preset = "zhyvyi-zvuk", title, cover, onProgress } = {}) => {
  if (!canEncodeTurkey()) throw new Error("unsupported");
  const rules = PRESETS[preset];
  if (!rules) throw new Error("unknown preset");
  const rulesJson = serializeTurkey(rules);
  const pictureB64 = cover ? await prepareCover(cover) : null;

  const decoded = await decodeFile(file);
  if (decoded.duration > MAX_ENCODE_MIN * 60) throw new Error("too long");
  const { packets, channels } = await encodeBufferToOpus(decoded, onProgress);

  const name = String(title || file.name.replace(/\.[^.]+$/, "")).slice(0, 60);
  const bytes = muxOggOpus({
    packets, channels,
    comments: {
      TITLE: name,
      ARTIST: rules.author || "Stuxia",
      [TURKEY_TAG]: rulesJson,
      // обкладинка останньою: правила лишаються на самому початку файлу
      ...(pictureB64 ? { METADATA_BLOCK_PICTURE: pictureB64 } : {}),
    },
  });
  const check = parseTurkeyFile(bytes);
  if (!check.ok) throw new Error(check.errors.join("; "));
  if (onProgress) onProgress(1);
  return { blob: new Blob([bytes], { type: TURKEY_AUDIO_MIME }), name };
};

// ── «Запечений» живий звук: звичайний файл, який звучить так, як .turkey зараз ──

/** AudioBuffer → WAV (16 біт) — запасний варіант, якщо немає WebCodecs */
const bufferToWav = (buf) => {
  const ch = Math.min(2, buf.numberOfChannels);
  const len = buf.length;
  const out = new DataView(new ArrayBuffer(44 + len * ch * 2));
  const str = (o, v) => { for (let i = 0; i < v.length; i++) out.setUint8(o + i, v.charCodeAt(i)); };
  str(0, "RIFF"); out.setUint32(4, 36 + len * ch * 2, true); str(8, "WAVE");
  str(12, "fmt "); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true);
  out.setUint32(24, buf.sampleRate, true); out.setUint32(28, buf.sampleRate * ch * 2, true);
  out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true);
  str(36, "data"); out.setUint32(40, len * ch * 2, true);
  const data = Array.from({ length: ch }, (_, c) => buf.getChannelData(c));
  let o = 44;
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < ch; c++) {
      const v = Math.max(-1, Math.min(1, data[c][i]));
      out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true);
      o += 2;
    }
  }
  return new Blob([out.buffer], { type: "audio/wav" });
};

/**
 * Пропускає звук через ті самі фільтри, що й «живий звук», і зберігає результат звичайним файлом.
 * @param audioBlob  аудіо .turkey (Ogg Opus)
 * @param params     { gain, rate, lowpass, highpass, lowShelf, highShelf } — з resolveParams
 * @returns {Promise<{blob: Blob, ext: ".opus" | ".wav"}>}
 */
export const renderLiveFile = async (audioBlob, params, { title = "", artist = "", onProgress } = {}) => {
  const decoded = await decodeFile(audioBlob);
  const rate = params.rate || 1;
  const channels = Math.min(2, decoded.numberOfChannels);
  const offline = new OfflineAudioContext(channels, Math.ceil(decoded.length / rate), SAMPLE_RATE);
  const src = offline.createBufferSource();
  src.buffer = decoded;
  src.playbackRate.value = rate; // швидкість разом із тоном, як у застосунку
  const filter = (type, frequency, gain = 0) => {
    const f = offline.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.gain.value = gain;
    return f;
  };
  const gain = offline.createGain();
  gain.gain.value = 10 ** (params.gain / 20);
  src
    .connect(filter("highpass", params.highpass))
    .connect(filter("lowshelf", 200, params.lowShelf))
    .connect(filter("highshelf", 4000, params.highShelf))
    .connect(filter("lowpass", params.lowpass))
    .connect(gain)
    .connect(offline.destination);
  src.start();
  if (onProgress) onProgress(0.05);
  const rendered = await offline.startRendering();

  // Підсилення може дати перевантаження — тоді м'яко опускаємо гучність усього треку
  let peak = 0;
  for (let c = 0; c < rendered.numberOfChannels; c++) {
    const d = rendered.getChannelData(c);
    for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  }
  if (peak > 0.98) {
    const k = 0.98 / peak;
    for (let c = 0; c < rendered.numberOfChannels; c++) {
      const d = rendered.getChannelData(c);
      for (let i = 0; i < d.length; i++) d[i] *= k;
    }
  }

  if (!canEncodeTurkey()) {
    if (onProgress) onProgress(1);
    return { blob: bufferToWav(rendered), ext: ".wav" };
  }
  const { packets, channels: ch } = await encodeBufferToOpus(rendered, (x) => onProgress && onProgress(0.1 + x * 0.9));
  const bytes = muxOggOpus({ packets, channels: ch, comments: { TITLE: title, ARTIST: artist || "Stuxia" } });
  if (onProgress) onProgress(1);
  return { blob: new Blob([bytes], { type: "audio/ogg" }), ext: ".opus" };
};
