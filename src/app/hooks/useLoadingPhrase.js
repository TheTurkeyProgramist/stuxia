import { useState, useEffect, useMemo } from "react";
import localforage from "localforage";
import { LOADING_PHRASES } from "../../utils/funPhrases";
import { useFunPhrases } from "../../i18n/useFunPhrases.js";

export const useLoadingPhrase = () => {
  // Фраза дня, що раніше була на заставці завантаження, — тепер у блоці «Працює на базі» на головній
  // index — номер фрази; текст береться мовою сайту, «вже бачили» — за українським текстом
  const [phraseData, setPhraseData] = useState({ index: -1, isNew: false });
  const funPhrases = useFunPhrases();
  const loadingPhraseText = (phraseData.index >= 0 && funPhrases?.LOADING[phraseData.index]) || "";

  // Логіка вибору фрази та перевірки на новизну
  useEffect(() => {
    const initPhrase = async () => {
      const seen = (await localforage.getItem("seen_loading_phrases")) || [];
      const randomIndex = Math.floor(Math.random() * LOADING_PHRASES.length);
      const selectedText = LOADING_PHRASES[randomIndex];
      const isNew = !seen.includes(selectedText);

      if (isNew) {
        const updatedSeen = [...seen, selectedText];
        // Зберігаємо історію останніх 100 фраз
        await localforage.setItem(
          "seen_loading_phrases",
          updatedSeen.slice(-100),
        );
      }

      setPhraseData({ index: randomIndex, isNew });
    };
    initPhrase();
  }, []);

  const phraseParticles = useMemo(() => {
    const count = phraseData.isNew ? 12 : 6;
    return Array.from({ length: count }).map((_, i) => ({
      id: i,
      // вздовж фрази, а не вгору-вниз: інакше іскри налазять на копірайт і кнопки футера
      x: (Math.random() - 0.5) * 300,
      y: (Math.random() - 0.5) * 16,
      delay: Math.random() * 2,
    }));
  }, [phraseData]);

  return { phraseData, loadingPhraseText, phraseParticles };
};
