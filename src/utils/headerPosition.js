import { useCallback, useEffect, useState } from "react";
import { getPref, removePref, setPref, subscribePrefs } from "./prefsStore.js";

// Розміщення шапки сайту:
//   top          — вгорі (як було)
//   bottom       — внизу (зручно для великого пальця на телефоні)
//   split        — на обох: логотип і профіль угорі, кнопки внизу
export const HEADER_POSITIONS = ["top", "bottom", "split"];

const KEY = "headerPosition";
const VALID = new Set(HEADER_POSITIONS);

const read = () => {
  const v = getPref(KEY);
  return VALID.has(v) ? v : "top";
};

// Де стоять кнопки і де — логотип з профілем, за вибраним розміщенням
export const headerEdges = (pos) => ({
  buttons: pos === "bottom" || pos === "split" ? "bottom" : "top",
  logo: pos === "bottom" ? "bottom" : "top",
});

// Вибране розміщення (спільне для шапки, «Теми» й «Параметрів»)
export const useHeaderPosition = () => {
  const [pos, setPos] = useState(read);
  useEffect(() => subscribePrefs(() => setPos(read())), []);
  const set = useCallback((next) => {
    if (!VALID.has(next)) return;
    if (next === "top") removePref(KEY);
    else setPref(KEY, next);
    setPos(next);
  }, []);
  return [pos, set];
};

// Автоприховування шапки під час прокрутки вниз (за замовчуванням вимкнено)
const AUTO_HIDE_KEY = "headerAutoHide";
const readAutoHide = () => getPref(AUTO_HIDE_KEY) === "1";

export const useHeaderAutoHide = () => {
  const [on, setOn] = useState(readAutoHide);
  useEffect(() => subscribePrefs(() => setOn(readAutoHide())), []);
  const set = useCallback((next) => {
    if (next) setPref(AUTO_HIDE_KEY, "1");
    else removePref(AUTO_HIDE_KEY);
    setOn(Boolean(next));
  }, []);
  return [on, set];
};
