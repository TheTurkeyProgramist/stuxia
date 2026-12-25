import { useEffect } from "react";
import localforage from "localforage";
import { CARD_BG_CHANGE_EVENT } from "../../weatherShared";
import { DEFAULT_DIM, mergeLineStyles } from "../../../../utils/chartLineStyles";

// Збережені налаштування картки: розкладка, фон, розмір легенди, стилі графіків
export const useSavedCardSettings = ({
  chartPanels, card, setUseGlobalLayout, setLocalLayout, setBgMode,
}) => {
  const { setLegendFontSize, setGlobalLineStyles, setLineStyles, setShowDailyTrend } = chartPanels;

  useEffect(() => {
    const loadCardLayoutSettings = async () => {
      const savedUseGlobal = await localforage.getItem(
        `useGlobalLayout_${card.id}`,
      );
      if (savedUseGlobal !== null) setUseGlobalLayout(savedUseGlobal);
      const savedLayout = await localforage.getItem(`localLayout_${card.id}`);
      if (savedLayout) setLocalLayout(savedLayout);
    };
    loadCardLayoutSettings();
  }, [card.id]);
  useEffect(() => {
    const loadBgMode = async () => {
      const savedBg = await localforage.getItem(`bgMode_${card.id}`);
      // Старе значення "wiki" (фото з Вікіпедії) більше не підтримується
      if (savedBg && savedBg !== "wiki") {
        setBgMode(savedBg);
      }
    };
    loadBgMode();
    // Ексклюзивні фони: картці призначили вільний фон або вона помінялась фоном з іншою
    const onAutoBg = (e) => {
      const { id, src, auto } = e.detail || {};
      if (auto && id === card.id && src) setBgMode(src);
    };
    window.addEventListener(CARD_BG_CHANGE_EVENT, onAutoBg);
    return () => window.removeEventListener(CARD_BG_CHANGE_EVENT, onAutoBg);
  }, [card.id]);

  useEffect(() => {
    const loadLegendSize = async () => {
      const savedSize = await localforage.getItem(`legendFontSize_${card.id}`);
      if (savedSize) {
        setLegendFontSize(savedSize);
      }
    };
    loadLegendSize();
  }, [card.id]);

  useEffect(() => {
    const loadChartStyle = async () => {
      const useGlobal = (await localforage.getItem("chartLineStyles_useGlobal")) === true;
      const savedStyles = await localforage.getItem(
        useGlobal ? "chartLineStyles_global" : `chartLineStyles_${card.id}`,
      );
      setGlobalLineStyles(useGlobal);
      let merged = mergeLineStyles(savedStyles);
      // Одноразова міграція: колишнє типове «70%» для вимкнених ліній зливалось з іншими —
      // тепер за замовчуванням вони повністю сховані (усі збережені значення скидаємо один раз)
      try {
        const flagKey = `dimOpacityResetV2_${useGlobal ? "global" : card.id}`;
        if (localStorage.getItem(flagKey) !== "1") {
          merged = Object.fromEntries(
            Object.entries(merged).map(([chartKey, lines]) => [
              chartKey,
              Object.fromEntries(
                Object.entries(lines).map(([k, s]) => [k, s.dimOpacity !== undefined ? { ...s, dimOpacity: DEFAULT_DIM } : s]),
              ),
            ]),
          );
          await localforage.setItem(useGlobal ? "chartLineStyles_global" : `chartLineStyles_${card.id}`, merged);
          localStorage.setItem(flagKey, "1");
        }
      } catch { /* localStorage недоступний — просто покажемо збережене */ }
      setLineStyles(merged);
      const savedTrend = await localforage.getItem(`dailyTrend_${card.id}`);
      if (savedTrend !== null) setShowDailyTrend(savedTrend);
    };
    loadChartStyle();

    const handleLineStylesChange = (e) => {
      const { useGlobal, styles } = e.detail || {};
      const merged = mergeLineStyles(styles);
      setGlobalLineStyles(useGlobal);
      setLineStyles(merged);
      if (!useGlobal) localforage.setItem(`chartLineStyles_${card.id}`, merged);
    };
    window.addEventListener("chartLineStylesChanged", handleLineStylesChange);
    return () => window.removeEventListener("chartLineStylesChanged", handleLineStylesChange);
  }, [card.id]);
};
