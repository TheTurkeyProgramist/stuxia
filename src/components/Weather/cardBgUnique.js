// Ексклюзивні фони карток погоди: у кожної картки свій фон, без повторів.
// - Картка без обраного фону отримує перший вільний із пулу і зберігає його (порядок карток
//   потім не важить — фон «прикипає» до картки).
// - Збережені фони ніколи не перезаписуються й не міняються місцями.
import localforage from "localforage";
import { DEFAULT_BGS } from "../Hero/defaultBgs";
import { DEFAULT_CARD_BG, CARD_BG_CHANGE_EVENT } from "./weatherShared";

const isVideo = (src) => typeof src === "string" && /\.(webm|mp4)(\?|$)/i.test(src);

// Пул: спершу типовий «Туманний ліс», далі природа, фентезі, і лише потім темні/моторошні.
// Лише фото — плитки бокової панелі показують фон як картинку
const CATEGORY_ORDER = ["Природа та Стихії", "Фентезі та Легенди", "Темрява та Містика"];
const categoryRank = (bg) => {
  const i = CATEGORY_ORDER.indexOf(bg.category);
  return i === -1 ? CATEGORY_ORDER.length : i;
};
const POOL = [
  DEFAULT_CARD_BG,
  ...DEFAULT_BGS.filter((bg) => !isVideo(bg.src))
    .map((bg, i) => ({ bg, i }))
    .sort((a, b) => categoryRank(a.bg) - categoryRank(b.bg) || a.i - b.i)
    .map(({ bg }) => bg.src),
].filter((src, i, all) => all.indexOf(src) === i);

const KNOWN = new Set(DEFAULT_BGS.map((bg) => bg.src));

// Збережений шлях до вбудованого файлу, якого вже нема в списку фонів (його прибрали чи
// перейменували), — битий: картка лишалась би чорною. Власні файли (Blob, data:, blob:, http) живі.
const isStaleBuiltIn = (src) =>
  typeof src === "string" &&
  !KNOWN.has(src) &&
  /^\/(?!\/)/.test(src) &&
  /\.(webp|png|jpe?g|gif|avif|webm|mp4)(\?|$)/i.test(src);

const readBg = (id) =>
  localforage
    .getItem(`bgMode_${id}`)
    .then((src) => (src && src !== "wiki" && !isStaleBuiltIn(src) ? src : null))
    .catch(() => null);

// Спершу пишемо, потім повідомляємо — щоб картка, яка саме читає свій фон, не взяла старий
const writeBg = async (id, src) => {
  await localforage.setItem(`bgMode_${id}`, src).catch(() => {});
  window.dispatchEvent(
    new CustomEvent(CARD_BG_CHANGE_EVENT, { detail: { id, src, auto: true } }),
  );
};

const firstFree = (used) => POOL.find((src) => !used.has(src)) ?? POOL[0];

const keyOf = (src) => (typeof src === "string" ? src : null);

// Нічого збереженого не перезаписуємо: фон отримує лише картка, у якої його ще немає
export const ensureUniqueCardBgs = async (ids) => {
  const saved = await Promise.all(ids.map(readBg));
  const used = new Set(saved.map(keyOf).filter(Boolean));
  ids.forEach((id, i) => {
    if (saved[i]) return;
    const next = firstFree(used);
    used.add(next);
    writeBg(id, next);
  });
};

// Вибір людини не чіпає фони інших карток (раніше вони мінялися місцями й губились)
export const claimCardBg = async () => {};
