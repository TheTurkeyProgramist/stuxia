import { useSyncExternalStore } from "react";
import { getPref, setPref, removePref, getPrefKeys, subscribePrefs } from "./prefsStore.js";

// Вибір показників/плиток картки погоди: у кожної картки свій, а кнопка
// «Застосувати до всіх карток» робить його загальним.
// Загальне значення лежить під base, своє для картки — під base__card_<id>.
// Картка без свого значення бере загальне; якщо й його немає — legacy (старе сховище) або null.

const cardKey = (base, cardId) => `${base}__card_${cardId}`;

const read = (base, cardId, legacy) => {
  const own = cardId != null ? getPref(cardKey(base, cardId)) : null;
  if (own !== null) return own;
  const common = getPref(base);
  if (common !== null) return common;
  return legacy ? legacy() : null;
};

/** Значення вибору для картки (рядок або null), оновлюється в усіх картках одразу. */
export const useCardPick = (base, cardId, legacy) =>
  useSyncExternalStore(
    subscribePrefs,
    () => read(base, cardId, legacy),
    () => null,
  );

/** Змінити вибір лише цієї картки. */
export const setCardPick = (base, cardId, value) => {
  if (cardId == null) setPref(base, value);
  else setPref(cardKey(base, cardId), value);
};

/** «Застосувати до всіх карток»: значення стає загальним, свої значення карток прибираємо. */
export const applyPickToAll = (base, value) => {
  setPref(base, value);
  const prefix = `${base}__card_`;
  getPrefKeys()
    .filter((k) => k.startsWith(prefix))
    .forEach((k) => removePref(k));
};

/** Старе значення з localStorage (до переходу на окремий вибір для кожної картки). */
export const legacyLocal = (key) => () => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
