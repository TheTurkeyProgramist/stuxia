import { useState, useEffect, useRef, useMemo } from "react";
import { NOW_TILES_HIDDEN_KEY } from "../../../../utils/betaFeatures";
import { useCardPick, setCardPick, applyPickToAll } from "../../../../utils/cardPicks.js";
import { MetricPicker } from "../../WeatherRows.jsx";
import i18n from "../../../../i18n/i18n.js";
import { NOW_TILE_OPTIONS, nowTileLabel } from "../nowTileOptions.js";

// Які плитки «Зараз» показувати, і список для їх вибору
export const useNowTiles = ({ card, isDarkMode }) => {
  // Свій вибір у кожної картки (порожньо — усі показано); загальний — після «Застосувати до всіх»
  const nowTilesHiddenRaw = useCardPick(NOW_TILES_HIDDEN_KEY, card.id) ?? "";
  const hiddenNowTiles = useMemo(() => new Set(nowTilesHiddenRaw.split(",").filter(Boolean)), [nowTilesHiddenRaw]);
  const showNowTile = (key) => !hiddenNowTiles.has(key);
  const [isNowTilesOpen, setIsNowTilesOpen] = useState(false);
  const toggleNowTile = (key) => {
    const next = new Set(hiddenNowTiles);
    if (next.has(key)) next.delete(key);
    else {
      // Хоч одна плитка лишається, інакше вкладка була б порожня
      if (NOW_TILE_OPTIONS.filter((o) => !next.has(o.key)).length <= 1) return;
      next.add(key);
    }
    setCardPick(NOW_TILES_HIDDEN_KEY, card.id, [...next].join(","));
  };
  const shownNowTilesCount = NOW_TILE_OPTIONS.filter((o) => !hiddenNowTiles.has(o.key)).length;
  // Кнопка «Показники» прямо у вкладці «Зараз» (як у «Годинній») — свій стан, окремо від меню ⚙
  const [isNowPickerOpen, setIsNowPickerOpen] = useState(false);
  // Список лягає поверх плиток і може накрити саму плитку «Показники» — тож закривається
  // і тапом поза ним, і клавішею Esc
  const nowPickerRef = useRef(null);
  const nowPickerTileRef = useRef(null);
  useEffect(() => {
    if (!isNowPickerOpen) return undefined;
    const onDown = (e) => {
      if (nowPickerRef.current?.contains(e.target) || nowPickerTileRef.current?.contains(e.target)) return;
      setIsNowPickerOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setIsNowPickerOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [isNowPickerOpen]);
  // Той самий вибір, що «Показники» в погодинному: 2 колонки, іконка, галочка; «Авто» — усі плитки
  const renderNowTilesPicker = (open) => (
    <MetricPicker
      open={open}
      dark={isDarkMode}
      count={i18n.t("newsWeather.Weather.pokaznykyZ", { shown: shownNowTilesCount, total: NOW_TILE_OPTIONS.length })}
      items={NOW_TILE_OPTIONS.map(({ key, label, Icon, color }) => ({
        key,
        title: nowTileLabel(label),
        icon: <Icon style={{ color }} />,
      }))}
      isOn={(key) => !hiddenNowTiles.has(key)}
      onToggle={toggleNowTile}
      auto={hiddenNowTiles.size === 0}
      onAuto={() => setCardPick(NOW_TILES_HIDDEN_KEY, card.id, "")}
      onApplyAll={() => applyPickToAll(NOW_TILES_HIDDEN_KEY, nowTilesHiddenRaw)}
    />
  );

  return {
    hiddenNowTiles, showNowTile, isNowTilesOpen, setIsNowTilesOpen, shownNowTilesCount,
    isNowPickerOpen, setIsNowPickerOpen, nowPickerRef, nowPickerTileRef, renderNowTilesPicker,
  };
};
