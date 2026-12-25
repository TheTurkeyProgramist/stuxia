import { useEffect } from "react";
import localforage from "localforage";
import {
  loadCardUnits, isUnitsEventForCard, cardUnitsKey, UNITS_GLOBAL_KEY, UNITS_USE_GLOBAL_KEY,
} from "../../../../utils/unitsStorage";
import { DEFAULT_UNITS } from "../../../../utils/units.js";

// Одиниці виміру картки: спільні для всіх або свої
export const useCardUnitsSync = ({ card, setUnitsGlobal, setUnits, unitsGlobal, units }) => {
  useEffect(() => {
    loadCardUnits(card.id).then(({ useGlobal, units: loaded }) => {
      setUnitsGlobal(useGlobal);
      setUnits(loaded);
    });
    const handleUnitsChange = (e) => {
      const detail = e.detail;
      if (!isUnitsEventForCard(detail, card.id)) return;
      const next = { ...DEFAULT_UNITS, ...detail.units };
      setUnits(next);
      setUnitsGlobal(detail.useGlobal);
      // Вимкнули "для всіх карток": кожна картка зберігає поточні одиниці як власні
      if (!detail.useGlobal && detail.cardId === undefined) {
        localforage.setItem(cardUnitsKey(card.id), next);
      }
    };
    window.addEventListener("unitsChanged", handleUnitsChange);
    return () => window.removeEventListener("unitsChanged", handleUnitsChange);
  }, [card.id]);

  const changeUnits = (next) => {
    if (unitsGlobal) {
      localforage.setItem(UNITS_GLOBAL_KEY, next);
      window.dispatchEvent(new CustomEvent("unitsChanged", { detail: { units: next, useGlobal: true } }));
      return;
    }
    localforage.setItem(cardUnitsKey(card.id), next);
    window.dispatchEvent(
      new CustomEvent("unitsChanged", { detail: { units: next, useGlobal: false, cardId: card.id } }),
    );
  };

  // Увімкнення: одиниці цієї картки стають спільними для всіх
  const toggleUnitsGlobal = (enabled) => {
    localforage.setItem(UNITS_USE_GLOBAL_KEY, enabled);
    if (enabled) localforage.setItem(UNITS_GLOBAL_KEY, units);
    window.dispatchEvent(new CustomEvent("unitsChanged", { detail: { units, useGlobal: enabled } }));
  };

  return { changeUnits, toggleUnitsGlobal };
};
