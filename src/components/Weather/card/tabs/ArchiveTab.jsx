import { BiLineChart, BiTable, BiListUl } from "react-icons/bi";
import i18n from "../../../../i18n/i18n.js";
import { ChartToolbar } from "../styles/tabStyles.js";
import { ViewToggleGroup, ViewToggleButton } from "../styles/chartButtonStyles.js";
import {
  ArchiveRecords, ArchiveStatus, WeatherArchive, HolidayWeather,
} from "../lazyCardParts.js";

// Вкладка «Архів»
const ArchiveTab = ({
  isDarkMode, archiveMonths, effectiveArchiveViewMode, fmt, formatTemp, archiveState,
  renderArchiveChart, card, pickChartsMode, setArchiveViewMode,
}) => (
  <div>
    <ChartToolbar>
      <ViewToggleGroup $isDarkMode={isDarkMode}>
        {[
          { key: "charts", icon: <BiLineChart size={18} />, title: i18n.t("newsWeather.Weather.hrafiky") },
          { key: "table", icon: <BiTable size={18} />, title: i18n.t("newsWeather.Weather.tablytsia") },
          { key: "rows", icon: <BiListUl size={18} />, title: i18n.t("newsWeather.Weather.riadky") },
        ].map((m) => (
          <ViewToggleButton
            key={m.key}
            $active={effectiveArchiveViewMode === m.key}
            $isDarkMode={isDarkMode}
            onClick={() => (m.key === "charts" ? pickChartsMode("archive") : setArchiveViewMode(m.key))}
            title={m.title}
          >
            <span className="ico">{m.icon}</span>
            <small>{m.title}</small>
          </ViewToggleButton>
        ))}
      </ViewToggleGroup>
    </ChartToolbar>
    {/* У графіках рекорди стоять у шапці графіка, тут — для таблиці й рядків */}
    {archiveMonths && effectiveArchiveViewMode !== "charts" && (
      <div style={{ marginBottom: "6px" }}>
        <ArchiveRecords months={archiveMonths} fmt={fmt} formatTemp={formatTemp} isDarkMode={isDarkMode} />
      </div>
    )}
    {!archiveMonths ? (
      <ArchiveStatus error={archiveState.error} retry={archiveState.retry} isDarkMode={isDarkMode} />
    ) : effectiveArchiveViewMode === "charts" ? (
      renderArchiveChart()
    ) : (
      <WeatherArchive months={archiveMonths} viewMode={effectiveArchiveViewMode} fmt={fmt} formatTemp={formatTemp} isDarkMode={isDarkMode} />
    )}
    {/* Погода на свята (Новий рік, Різдво, Великдень) за останні роки — окремий запит до архіву */}
    <div style={{ marginTop: "6px" }}>
      <HolidayWeather lat={card.lat} lon={card.lon} fmt={fmt} formatTemp={formatTemp} isDarkMode={isDarkMode} />
    </div>
  </div>
);

export default ArchiveTab;
