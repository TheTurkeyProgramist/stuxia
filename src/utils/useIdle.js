// «Людина відійшла»: 6 хвилин без руху миші, дотиків, клавіш чи прокрутки. Один таймер на всю сторінку.
import { useSyncExternalStore } from "react";

export const IDLE_AFTER_MS = 6 * 60 * 1000;
const CHECK_MS = 15 * 1000;
const EVENTS = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"];

let idle = false;
let last = Date.now();
let stop = null;
const listeners = new Set();

const setIdle = (value) => {
  if (idle === value) return;
  idle = value;
  listeners.forEach((listener) => listener());
};

const touch = () => {
  last = Date.now();
  setIdle(false);
};

const start = () => {
  const options = { capture: true, passive: true };
  const onVisible = () => !document.hidden && touch();
  EVENTS.forEach((name) => window.addEventListener(name, touch, options));
  document.addEventListener("visibilitychange", onVisible);
  const timer = setInterval(() => setIdle(Date.now() - last >= IDLE_AFTER_MS), CHECK_MS);
  touch();
  return () => {
    EVENTS.forEach((name) => window.removeEventListener(name, touch, options));
    document.removeEventListener("visibilitychange", onVisible);
    clearInterval(timer);
  };
};

const subscribe = (listener) => {
  listeners.add(listener);
  stop ||= start();
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      stop?.();
      stop = null;
    }
  };
};

export const useIdle = () => useSyncExternalStore(subscribe, () => idle, () => false);
