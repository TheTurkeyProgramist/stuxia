import { useState, useEffect, useMemo } from "react";
import { useCardPick, setCardPick, legacyLocal } from "../../../../utils/cardPicks.js";
import i18n from "../../../../i18n/i18n.js";

// Що саме показує картка: вибраний день, вигляд вкладок, згорнута шапка, сховані показники
export const useCardViewModes = ({ card }) => {
  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedHourlyDay, setSelectedHourlyDay] = useState(0);
  const [hourlyViewMode, setHourlyViewMode] = useState("charts");
  const [dailyViewMode, setDailyViewMode] = useState("charts");
  // Телефон, «Рядки»: розгорнутий список показників (кнопка в рядку перемикачів)
  const [rowsPickerOpen, setRowsPickerOpen] = useState(false);
  // Телефон: згорнута шапка картки — лише назва й кнопки в один рядок (пам'ятається)
  const [headerCollapsed, setHeaderCollapsed] = useState(() => {
    try {
      return localStorage.getItem("weatherCard.headerCollapsed") === "1";
    } catch {
      return false;
    }
  });
  const toggleHeaderCollapsed = () =>
    setHeaderCollapsed((v) => {
      try {
        localStorage.setItem("weatherCard.headerCollapsed", v ? "0" : "1");
      } catch {
        /* приватний режим */
      }
      return !v;
    });
  const [archiveViewMode, setArchiveViewMode] = useState("charts");
  const [isNarrowScreen, setIsNarrowScreen] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 768
  );
  useEffect(() => {
    const onResize = () => setIsNarrowScreen(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  // «Блоки» годин: які плитки сховані (ключ — назва плитки), свій вибір у кожної картки;
  // «Застосувати до всіх карток» робить його загальним.
  // Телефон (година на всю ширину, плитки по 3) — окремий вибір: типово видно перші 6
  // (вітер, пориви, градус вітру, вологість, точка роси, опади), решта — у «Показниках».
  // ПК — як було: сховані лише ґрунт, випаровування, рівень 0°C
  const BLOCKS_PICK_KEY = isNarrowScreen ? "weatherBlocks.v3.hidden.hourly" : "weatherBlocks.v2.hidden.hourly";
  const blocksHiddenRaw = useCardPick(BLOCKS_PICK_KEY, card.id, isNarrowScreen ? undefined : legacyLocal(BLOCKS_PICK_KEY));
  const blocksHidden = useMemo(() => {
    try {
      const v = blocksHiddenRaw ? JSON.parse(blocksHiddenRaw) : null;
      if (Array.isArray(v)) return v;
    } catch {
      /* зіпсоване значення — беремо типове */
    }
    const keys = isNarrowScreen
      ? ["snihovyiPokryv", "grunt", "riven0C", "vyparovuvannia", "tysk"]
      : ["grunt", "vyparovuvannia", "riven0C"];
    return keys.map((k) => i18n.t(`newsWeather.Weather.${k}`));
  }, [blocksHiddenRaw, isNarrowScreen]);
  const setBlocksHidden = (update) =>
    setCardPick(BLOCKS_PICK_KEY, card.id, JSON.stringify(typeof update === "function" ? update(blocksHidden) : update));
  // «Блоки» днів: які плитки сховані (ключ — назва плитки), свій вибір у кожної картки.
  // Телефон — окремий вибір: типово видно перші 6 (вітер, градус вітру, УФ, ймовірність опадів,
  // дощ, сніг), решта — у «Показниках». На ПК типово видно все
  const DAILY_BLOCKS_PICK_KEY = isNarrowScreen ? "weatherBlocks.v1.hidden.daily" : "weatherBlocks.v1.hidden.daily.wide";
  const dailyBlocksHiddenRaw = useCardPick(DAILY_BLOCKS_PICK_KEY, card.id);
  const dailyBlocksHidden = useMemo(() => {
    try {
      const v = dailyBlocksHiddenRaw ? JSON.parse(dailyBlocksHiddenRaw) : null;
      if (Array.isArray(v)) return v;
    } catch {
      /* зіпсоване значення — беремо типове */
    }
    if (!isNarrowScreen) return [];
    return [
      "khmarnist",
      "vydymist",
      "vyparovuvannia",
      "tsyvilniSutinky",
      "navihatsiiniSutinky",
      "astronomichniSutinky",
    ].map((k) => i18n.t(`newsWeather.Weather.${k}`));
  }, [dailyBlocksHiddenRaw, isNarrowScreen]);
  const setDailyBlocksHidden = (update) =>
    setCardPick(
      DAILY_BLOCKS_PICK_KEY,
      card.id,
      JSON.stringify(typeof update === "function" ? update(dailyBlocksHidden) : update),
    );

  return {
    selectedDay, setSelectedDay, selectedHourlyDay, setSelectedHourlyDay, hourlyViewMode,
    setHourlyViewMode, dailyViewMode, setDailyViewMode, rowsPickerOpen, setRowsPickerOpen,
    headerCollapsed, toggleHeaderCollapsed, archiveViewMode, setArchiveViewMode, isNarrowScreen,
    BLOCKS_PICK_KEY, blocksHidden, setBlocksHidden, DAILY_BLOCKS_PICK_KEY, dailyBlocksHidden,
    setDailyBlocksHidden,
  };
};
