// Ексклюзивні фони карток погоди: у кожної картки свій фон, без повторів.
// - Картка без обраного фону отримує перший вільний із пулу і зберігає його (порядок карток
//   потім не важить — фон «прикипає» до картки).
// - Якщо фон збігся з фоном іншої картки (стара пам'ять, синхронізація), пізніша картка
//   отримує вільний.
// - Обрав для картки фон, що вже є в іншої, — картки міняються фонами.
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

const readBg = (id) =>
  localforage
    .getItem(`bgMode_${id}`)
    .then((src) => (src && src !== "wiki" ? src : null))
    .catch(() => null);

// Спершу пишемо, потім повідомляємо — щоб картка, яка саме читає свій фон, не взяла старий
const writeBg = async (id, src) => {
  await localforage.setItem(`bgMode_${id}`, src).catch(() => {});
  window.dispatchEvent(
    new CustomEvent(CARD_BG_CHANGE_EVENT, { detail: { id, src, auto: true } }),
  );
};

const firstFree = (used) => POOL.find((src) => !used.has(src)) ?? POOL[0];

// Останній відомий склад карток — для обміну фонами при ручному виборі
let knownIds = [];

export const ensureUniqueCardBgs = async (ids) => {
  knownIds = ids;
  const saved = await Promise.all(ids.map(readBg));
  if (knownIds !== ids) return; // склад змінився, поки читали — зробить наступний виклик
  const used = new Set();
  ids.forEach((id, i) => {
    const src = saved[i];
    if (src && !used.has(src)) {
      used.add(src);
      return;
    }
    const next = firstFree(used);
    used.add(next);
    writeBg(id, next);
  });
};

// Людина обрала фон для картки: якщо він уже в іншої — та бере попередній фон цієї картки
export const claimCardBg = async (id, src, prevSrc) => {
  const others = knownIds.filter((other) => other !== id);
  const saved = await Promise.all(others.map(readBg));
  const used = new Set([src, ...saved.filter(Boolean)]);
  others.forEach((other, i) => {
    if (saved[i] !== src) return;
    const swap = prevSrc && prevSrc !== src && !saved.includes(prevSrc) ? prevSrc : null;
    const next = swap || firstFree(used);
    used.add(next);
    writeBg(other, next);
  });
};
