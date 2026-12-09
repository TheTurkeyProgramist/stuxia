// Формат .turkey: з контексту (див. turkeyContext.js) і набору правил — у конкретні параметри звуку.
// Кожен блок правил описує, ЯК змінити один і той самий звук, а не який трек увімкнути.
//
// Параметри блока (усі необов'язкові):
//   gain       — гучність, дБ            (−36…+12)
//   rate       — множник швидкості/тону  (0.5…1.5)
//   lowpass    — зрізати верх вище, Гц   (200…20000; 20000 = вимкнено)
//   highpass   — зрізати низ нижче, Гц   (20…2000;   20 = вимкнено)
//   lowShelf   — підйом/спад низів, дБ   (−18…+18)
//   highShelf  — підйом/спад верхів, дБ  (−18…+18)

export const PARAM_LIMITS = {
  gain: [-36, 12],
  rate: [0.5, 1.5],
  lowpass: [200, 20000],
  highpass: [20, 2000],
  lowShelf: [-18, 18],
  highShelf: [-18, 18],
};

export const NEUTRAL = { gain: 0, rate: 1, lowpass: 20000, highpass: 20, lowShelf: 0, highShelf: 0 };

const clamp = (v, [lo, hi]) => Math.min(hi, Math.max(lo, v));

// Блок → ваги: gain і шельфи додаються (дБ лінійні), rate/lowpass/highpass усереднюються в логарифмі
const blendDimension = (blocks = {}, weights = {}) => {
  let gain = 0;
  let lowShelf = 0;
  let highShelf = 0;
  let logRate = 0;
  let logLow = 0;
  let logHigh = 0;
  const lnNeutralLow = Math.log(NEUTRAL.lowpass);
  const lnNeutralHigh = Math.log(NEUTRAL.highpass);
  for (const [name, w] of Object.entries(weights)) {
    if (!w) continue;
    const b = blocks[name] || {};
    gain += w * (b.gain ?? 0);
    lowShelf += w * (b.lowShelf ?? 0);
    highShelf += w * (b.highShelf ?? 0);
    logRate += w * Math.log(b.rate ?? 1);
    logLow += w * (b.lowpass !== undefined ? Math.log(b.lowpass) : lnNeutralLow);
    logHigh += w * (b.highpass !== undefined ? Math.log(b.highpass) : lnNeutralHigh);
  }
  return { gain, lowShelf, highShelf, rate: Math.exp(logRate), lowpass: Math.exp(logLow), highpass: Math.exp(logHigh) };
};

// Наскільки видно Місяць: уночі повністю, у сутінки частково, удень майже ні
const moonVisibility = (ctx) => {
  const day = ctx.dayWeights && Number.isFinite(ctx.dayWeights.day) ? ctx.dayWeights.day : 0;
  return 1 - day;
};

// Послабити блок до k (0…1): дБ масштабуються, швидкість і фільтри — у логарифмі
const scaleBlend = (p, k) => ({
  gain: p.gain * k,
  lowShelf: p.lowShelf * k,
  highShelf: p.highShelf * k,
  rate: p.rate ** k,
  lowpass: Math.exp(Math.log(NEUTRAL.lowpass) + k * (Math.log(p.lowpass) - Math.log(NEUTRAL.lowpass))),
  highpass: Math.exp(Math.log(NEUTRAL.highpass) + k * (Math.log(p.highpass) - Math.log(NEUTRAL.highpass))),
});

// Виміри (пора доби, сезон, Місяць) складаються: дБ додаються, швидкість множиться,
// фільтри вибирають суворіше значення (нижчий lowpass, вищий highpass)
export const resolveParams = (turkey, ctx) => {
  if (!turkey || !ctx) return { ...NEUTRAL };
  const parts = [
    blendDimension(turkey.daypart, ctx.dayWeights),
    blendDimension(turkey.season, ctx.seasonWeights),
    scaleBlend(blendDimension(turkey.moon, ctx.moonWeights), moonVisibility(ctx)),
  ];
  const sum = {
    gain: parts.reduce((s, p) => s + p.gain, 0),
    lowShelf: parts.reduce((s, p) => s + p.lowShelf, 0),
    highShelf: parts.reduce((s, p) => s + p.highShelf, 0),
    rate: parts.reduce((s, p) => s * p.rate, 1),
    lowpass: Math.min(...parts.map((p) => p.lowpass)),
    highpass: Math.max(...parts.map((p) => p.highpass)),
  };

  // intensity (0…1): наскільки сильно діють правила; 0 — звук без змін
  const k = clamp(Number.isFinite(turkey.intensity) ? turkey.intensity : 1, [0, 1]);
  const scaled = scaleBlend(sum, k);

  // Округлюємо, щоб не тягнути плаваючий шум (19999.99999…) і мінус-нуль
  const tidy = (v) => Math.round(v * 1e6) / 1e6 + 0;
  return Object.fromEntries(Object.entries(scaled).map(([key, v]) => [key, tidy(clamp(v, PARAM_LIMITS[key]))]));
};
