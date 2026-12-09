// Підключення «живого звуку» .turkey до фонової музики.
// Джерело — адреса бібліотечного треку або файл користувача (Blob). Якщо це справжній .turkey,
// правила беруться з тегу TURKEY; звичайне аудіо лишається як є.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getPref, setPref, subscribePrefs } from "../prefsStore.js";
import { parseTurkeyFile } from "./turkeyFormat.js";
import { startTurkeyLive } from "./turkeyAudio.js";

export const TURKEY_LIVE_PREF = "turkey_live_enabled";

export const isTurkeyLiveOn = () => getPref(TURKEY_LIVE_PREF) !== "false";
export const setTurkeyLiveOn = (on) => setPref(TURKEY_LIVE_PREF, on ? "true" : "false");
export const useTurkeyLiveEnabled = () =>
  useSyncExternalStore(subscribePrefs, isTurkeyLiveOn, () => true);

const HEAD_BYTES = 256 * 1024; // теги Opus лежать на самому початку файлу
const urlCache = new Map();

const isTurkeyUrl = (s) => typeof s === "string" && /\.turkey([?#]|$)/i.test(s);

/** Повертає нормалізовані правила .turkey або null, якщо це не .turkey. */
export const loadTurkeyRules = async (source) => {
  try {
    if (source instanceof Blob) {
      const parsed = parseTurkeyFile(await source.slice(0, HEAD_BYTES).arrayBuffer());
      return parsed.ok ? parsed.value : null;
    }
    if (!isTurkeyUrl(source)) return null;
    if (urlCache.has(source)) return urlCache.get(source);
    const res = await fetch(source);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const parsed = parseTurkeyFile(new Uint8Array(buf, 0, Math.min(buf.byteLength, HEAD_BYTES)));
    const value = parsed.ok ? parsed.value : null;
    urlCache.set(source, value);
    return value;
  } catch {
    return null;
  }
};

/**
 * @returns ref з множником швидкості (його треба підставляти в playbackRate разом зі швидкістю користувача)
 */
export const useTurkeyLive = ({ source, enabled, getElements, getLocation, getBaseRate }) => {
  const rateRef = useRef(1);
  const [rules, setRules] = useState(null);
  const fnsRef = useRef({});
  fnsRef.current = { getElements, getLocation, getBaseRate };

  useEffect(() => {
    let cancelled = false;
    if (!enabled || !source) {
      setRules(null);
      return undefined;
    }
    loadTurkeyRules(source).then((value) => {
      if (!cancelled) setRules(value);
    });
    return () => {
      cancelled = true;
    };
  }, [source, enabled]);

  useEffect(() => {
    if (!enabled || !rules) {
      rateRef.current = 1;
      return undefined;
    }
    const live = startTurkeyLive({
      turkey: rules,
      getElements: () => fnsRef.current.getElements(),
      getLocation: () => fnsRef.current.getLocation(),
      getBaseRate: () => fnsRef.current.getBaseRate(),
      onUpdate: ({ params }) => {
        rateRef.current = params.rate;
      },
    });
    return () => {
      live.stop();
      rateRef.current = 1;
    };
  }, [rules, enabled]);

  return rateRef;
};
