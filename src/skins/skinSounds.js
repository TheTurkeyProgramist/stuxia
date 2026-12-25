// Звуки тем: папір («Чорнило і папір») і бамбук із кото («Бамбук і сакура»).
// Синтезуємо самі — без аудіофайлів; кожен звук має кілька варіантів, щоб кліки не звучали однаково.
import { getAudioCtx } from "../components/Decorator/decoratorSounds.js";
import { getSkinVolume } from "./skinStore.js";

const TAU = Math.PI * 2;
const noise = () => Math.random() * 2 - 1;

const normalize = (data, peak) => {
  let max = 0;
  for (const v of data) max = Math.max(max, Math.abs(v));
  if (max) for (let i = 0; i < data.length; i++) data[i] = (data[i] / max) * peak;
  return data;
};

// Шурхіт: рівний шум, який то світлішає, то темнішає
const rustle = (rate, seconds, { from, to, shape }) => {
  const n = Math.floor(rate * seconds);
  const data = new Float32Array(n);
  let low = 0;
  let low2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const k = 1 - Math.exp((-TAU * (from + (to - from) * t)) / rate);
    low += k * (noise() - low);
    low2 += 0.09 * (low - low2); // різниця двох згладжувань прибирає гул
    data[i] = (low - low2) * shape(t);
  }
  return data;
};

// Хрускіт: короткі клацання волокон поверх шурхоту
const crackle = (rate, data, count, strength) => {
  const n = data.length;
  for (let c = 0; c < count; c++) {
    const at = Math.floor(Math.random() ** 1.4 * n * 0.85);
    const len = Math.floor(rate * (0.0008 + Math.random() * 0.004));
    const amp = strength * (0.25 + Math.random() * 0.75) * (1 - at / n);
    let prev = 0;
    for (let i = 0; i < len && at + i < n; i++) {
      const v = noise();
      data[at + i] += (v - prev) * amp * Math.exp((-4 * i) / len);
      prev = v;
    }
  }
  return data;
};

const paperPress = (rate) =>
  normalize(crackle(rate, rustle(rate, 0.17, { from: 5200, to: 2600, shape: (t) => Math.exp(-7 * t) * Math.min(1, t * 40) }), 34, 0.5), 0.8);
const paperFlip = (rate) =>
  normalize(crackle(rate, rustle(rate, 0.24, { from: 1800, to: 7500, shape: (t) => Math.sin(Math.PI * t ** 0.7) ** 2 }), 10, 0.22), 0.7);

// Порожнисте стебло: кілька швидко згасаючих тонів і м'який удар
const bambooKnock = (rate, index) => {
  const base = [520, 610, 690, 780][index % 4];
  const n = Math.floor(rate * 0.16);
  const data = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    data[i] =
      Math.sin(TAU * base * t) * Math.exp(-42 * t) +
      0.45 * Math.sin(TAU * base * 2.42 * t) * Math.exp(-70 * t) +
      0.2 * Math.sin(TAU * base * 4.1 * t) * Math.exp(-120 * t) +
      0.3 * noise() * Math.exp(-420 * t);
  }
  return normalize(data, 0.75);
};

// Струна кото (алгоритм Карплуса — Стронга), лад міяко-бусі: ре, мі♭, соль, ля, сі♭
const KOTO = [293.66, 311.13, 392, 440, 466.16, 587.33];
const kotoPluck = (rate, index) => {
  const period = Math.round(rate / KOTO[index % KOTO.length]);
  const n = Math.floor(rate * 0.9);
  const data = new Float32Array(n);
  for (let i = 0; i < period; i++) data[i] = noise();
  for (let i = period; i < n; i++) data[i] = 0.4975 * (data[i - period] + data[i - period + (i > period ? -1 : 0)]);
  for (let i = 0; i < n; i++) data[i] *= Math.min(1, (n - i) / (rate * 0.15));
  return normalize(data, 0.6);
};

const VOICES = {
  ink: { press: [paperPress, 5], flip: [paperFlip, 4] },
  sakura: { press: [bambooKnock, 4], flip: [kotoPluck, KOTO.length] },
};

const buffers = new Map();
const turn = new Map();

const bufferFor = (ctx, skin, kind) => {
  const [make, count] = VOICES[skin][kind];
  const key = `${skin}:${kind}`;
  const index = ((turn.get(key) ?? -1) + 1) % count;
  turn.set(key, index);
  const id = `${key}:${index}`;
  if (!buffers.has(id)) {
    const data = make(ctx.sampleRate, index);
    const buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
    buffer.copyToChannel(data, 0);
    buffers.set(id, buffer);
  }
  return buffers.get(id);
};

export const playSkinSound = (skin, kind = "press", volume = getSkinVolume()) => {
  if (!VOICES[skin] || volume <= 0) return;
  const ctx = getAudioCtx();
  if (!ctx) return;
  const source = ctx.createBufferSource();
  source.buffer = bufferFor(ctx, skin, kind);
  // Ноти мають лишатися чистими, а папір щоразу трохи інший
  if (VOICES[skin][kind][0] !== kotoPluck) source.playbackRate.value = 0.92 + Math.random() * 0.16;
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(gain).connect(ctx.destination);
  source.start();
};

const PRESSABLE = 'button, [role="button"], [role="tab"], [role="switch"], [role="radio"], [role="checkbox"], [role="menuitem"], [role="option"], a[href], summary, select, input[type="checkbox"], input[type="radio"], input[type="button"], input[type="submit"]';
const FLIP = '[role="tab"], [role="switch"], [role="radio"], [role="checkbox"], [role="option"], [aria-pressed], a[href], select, summary, input[type="checkbox"], input[type="radio"]';

// Який звук дає натиснутий елемент; null — це не кнопка
export const soundKindFor = (target) => {
  const el = target?.closest?.(PRESSABLE);
  if (el) {
    if (el.disabled || el.getAttribute("aria-disabled") === "true") return null;
    return el.matches(FLIP) ? "flip" : "press";
  }
  // Перемикачі, зроблені з <div>: їх видно за курсором-рукою
  return target instanceof Element && getComputedStyle(target).cursor === "pointer" ? "flip" : null;
};

// Click, а не pointerdown: так звучать і клавіатура, і дотик, а прокрутка пальцем — ні
export const listenSkinSounds = (skin) => {
  let last = 0;
  const onClick = (e) => {
    const kind = soundKindFor(e.target);
    // Клік по <label> браузер повторює на полі — другий звук зайвий
    if (!kind || e.timeStamp - last < 40) return;
    last = e.timeStamp;
    playSkinSound(skin, kind);
  };
  document.addEventListener("click", onClick, true);
  return () => document.removeEventListener("click", onClick, true);
};
