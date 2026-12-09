// Формат .turkey: відтворення. Один ланцюг Web Audio для фонової музики:
//   <audio> → highpass → lowShelf → highShelf → lowpass → gain → вихід.
// Параметри (див. turkeyMix.js) плавно змінюються раз на кілька десятків секунд за suncalc.
// Працює однаково в браузері, у встановленому PWA та в десктопному застосунку (Tauri) — це той самий вебкод.
//
// Увага: після createMediaElementSource звук <audio> йде ЛИШЕ через цей ланцюг,
// тому AudioContext обов'язково має бути запущений (resume), інакше буде тиша.
import { computeTurkeyContext } from "./turkeyContext.js";
import { NEUTRAL, resolveParams } from "./turkeyMix.js";

let ctx = null;
let chain = null;
const attached = new WeakSet();

const ensureChain = () => {
  if (typeof window === "undefined") return null;
  if (chain) return chain;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  const filter = (type, frequency) => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    return f;
  };
  const hp = filter("highpass", NEUTRAL.highpass);
  const lowShelf = filter("lowshelf", 200);
  const highShelf = filter("highshelf", 4000);
  const lp = filter("lowpass", NEUTRAL.lowpass);
  const gain = ctx.createGain();
  hp.connect(lowShelf).connect(highShelf).connect(lp).connect(gain).connect(ctx.destination);
  chain = { input: hp, hp, lowShelf, highShelf, lp, gain };
  return chain;
};

const attach = (el) => {
  if (!el || attached.has(el) || !chain) return;
  try {
    ctx.createMediaElementSource(el).connect(chain.input);
    attached.add(el);
  } catch {
    // елемент уже підключено деінде: тоді просто не чіпаємо його звук
  }
};

const resume = () => {
  if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
};

const setParam = (param, value, rampSec) => {
  const now = ctx.currentTime;
  param.cancelScheduledValues(now);
  param.setTargetAtTime(value, now, Math.max(0.01, rampSec / 3));
};

export const applyTurkeyParams = (params, { rampSec = 6 } = {}) => {
  if (!chain) return;
  setParam(chain.hp.frequency, params.highpass, rampSec);
  setParam(chain.lowShelf.gain, params.lowShelf, rampSec);
  setParam(chain.highShelf.gain, params.highShelf, rampSec);
  setParam(chain.lp.frequency, params.lowpass, rampSec);
  setParam(chain.gain.gain, 10 ** (params.gain / 20), rampSec);
};

// Швидкість міняє й тон (як стрічка), тому preservesPitch вимикаємо
export const applyTurkeyRate = (elements, baseRate, multiplier) => {
  elements.forEach((el) => {
    if (!el) return;
    el.preservesPitch = false;
    el.mozPreservesPitch = false;
    el.webkitPreservesPitch = false;
    el.playbackRate = baseRate * multiplier;
  });
};

/**
 * Запускає «живий звук».
 * @param getElements  () => [HTMLAudioElement…] — поточні <audio> фонової музики
 * @param turkey       нормалізований об'єкт .turkey
 * @param getLocation  () => { lat, lon } — місце користувача (без нього — Київ)
 * @param getBaseRate  () => число — звичайна швидкість музики (налаштування користувача)
 * @returns { supported, stop, tick }
 */
export const startTurkeyLive = ({ getElements, turkey, getLocation, getBaseRate = () => 1, getDate, intervalMs = 30000, onUpdate }) => {
  if (!ensureChain()) return { supported: false, stop() {}, tick() {} };

  const wake = () => resume();
  window.addEventListener("pointerdown", wake, { once: true });

  const tick = (rampSec = 6) => {
    const elements = getElements().filter(Boolean);
    elements.forEach((el) => {
      attach(el);
      el.addEventListener("play", wake);
    });
    const loc = (getLocation && getLocation()) || {};
    const context = computeTurkeyContext({ date: (getDate && getDate()) || new Date(), lat: loc.lat, lon: loc.lon });
    const params = resolveParams(turkey, context);
    applyTurkeyParams(params, { rampSec });
    applyTurkeyRate(elements, getBaseRate(), params.rate);
    resume();
    if (onUpdate) onUpdate({ context, params });
  };

  tick(0.5);
  const timer = setInterval(() => tick(), intervalMs);

  return {
    supported: true,
    tick,
    stop() {
      clearInterval(timer);
      window.removeEventListener("pointerdown", wake);
      const elements = getElements().filter(Boolean);
      elements.forEach((el) => el.removeEventListener("play", wake));
      applyTurkeyParams(NEUTRAL, { rampSec: 1 });
      applyTurkeyRate(elements, getBaseRate(), 1);
      resume(); // елементи вже йдуть через ланцюг: без resume була б тиша
    },
  };
};
