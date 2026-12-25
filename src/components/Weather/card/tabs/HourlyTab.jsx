import { BiLineChart, BiGridAlt, BiListUl } from "react-icons/bi";
import { HolidayStrip } from "../../HolidayStatus.jsx";
import { FaCalendarDays } from "react-icons/fa6";
import i18n from "../../../../i18n/i18n.js";
import { CHART_PLUGINS } from "../charts/chartSetup.js";
import { HourlyToolbar, DaySelect, DaySelectWrap } from "../styles/forecastToolbarStyles.js";
import { ChartTabs, ChartFrame, AxisStrip } from "../styles/tabStyles.js";
import { ViewToggleGroup, ViewToggleButton } from "../styles/chartButtonStyles.js";
import { ChartScrollWrapper, ChartInnerContainer } from "../styles/tileStyles.js";
import { Line } from "../charts/LineChart.jsx";

// Вкладка «Погодинно»
const HourlyTab = ({
  viewModes, chartPanels, chartFullscreen, hourlyBlocksFitArea, rowsFit, effectiveHourlyViewMode,
  hourlyHeaderInline, isDarkMode, hourlyDayGroups, renderChartLegend, hourlyLegendItems,
  renderChartActions, visibleHourly, renderHourlyPager, renderRowsPickerButton, canShowHourlyChart,
  hourlyChartAvailable, hourlyDayIso, astroToday, renderHourlyChartHeader, hourlyChartWidth,
  hourlyChartHeight, chartOptions, hourlyChartData, renderColorScales, renderHourlyRows,
  renderHourlyBlocks, hourlyLeftRef, holidayNameOn, groupIso,
}) => {
  const { selectedHourlyDay, isNarrowScreen, setSelectedHourlyDay, setHourlyViewMode } = viewModes;
  const { isCapturing, hourlyChartPanelRef, fullscreenChart, hourlyChartInstanceRef, lineStyles } = chartPanels;
  const { wrapFs, pseudoPanelStyle, fsChartHeight, pickChartsMode } = chartFullscreen;

  return (
    <div style={hourlyBlocksFitArea || rowsFit(effectiveHourlyViewMode) ? { flex: "1 1 auto", minHeight: 0, display: "flex", flexDirection: "column" } : undefined}>
      <HourlyToolbar className={hourlyHeaderInline ? "with-chart-head" : undefined} $isDarkMode={isDarkMode} $inline={effectiveHourlyViewMode !== "blocks"} $sticky={effectiveHourlyViewMode === "blocks" && !isCapturing}>
        {((left) => (hourlyHeaderInline ? <div className="hourly-left" ref={hourlyLeftRef}>{left}</div> : left))(<>
        {/* Вибір дня зліва, перемикач вигляду справа — в одному рядку */}
        {hourlyDayGroups.length > 1 && (() => {
          const daySelect = (
            <DaySelect
              className="themed-picker day-picker"
              $isDarkMode={isDarkMode}
              value={selectedHourlyDay}
              onChange={(event) => setSelectedHourlyDay(Number(event.target.value))}
              aria-label={i18n.t("newsWeather.Weather.denPohodynnohoProhnozu")}
            >
              {hourlyDayGroups.map((group, index) => (
                // Святкові дні — червоні, як дати в місячному прогнозі
                <option key={group.label} value={index} style={holidayNameOn(groupIso(group)) ? { color: "#e5484d" } : undefined}>
                  {(isNarrowScreen && group.short) || group.title || group.label}
                </option>
              ))}
            </DaySelect>
          );
          // Телефон — як було (там свої правила для select у ряду)
          if (isNarrowScreen) return daySelect;
          return (
            <DaySelectWrap $isDarkMode={isDarkMode}>
              <span className="day-ico" aria-hidden="true"><FaCalendarDays /></span>
              {daySelect}
            </DaySelectWrap>
          );
        })()}
        {/* ПК: шапка графіка в тому ж потоці */}
        {hourlyHeaderInline && renderChartLegend(hourlyLegendItems)}
        {hourlyHeaderInline && (
          <div className="hourly-chart-tools">
            {renderChartActions("hourly", hourlyChartPanelRef)}
          </div>
        )}
        </>)}
        {/* Блоки — гортання годин парами, як у 16 днях */}
        {effectiveHourlyViewMode === "blocks" && visibleHourly.length > 0 && (
          <div className="hourly-pager">{renderHourlyPager()}</div>
        )}
        <ChartTabs className="hourly-views">
          {(effectiveHourlyViewMode === "rows" || effectiveHourlyViewMode === "blocks") && renderRowsPickerButton()}
          <ViewToggleGroup $isDarkMode={isDarkMode}>
            <ViewToggleButton
              $active={effectiveHourlyViewMode === "charts"}
              $isDarkMode={isDarkMode}
              onClick={() => canShowHourlyChart && pickChartsMode("hourly")}
              disabled={!canShowHourlyChart}
              aria-label={i18n.t("newsWeather.Weather.hrafiky")}
              style={!canShowHourlyChart ? { opacity: 0.35, cursor: "not-allowed" } : undefined}
              title={
                hourlyChartAvailable
                  ? i18n.t("newsWeather.Weather.hrafiky")
                  : i18n.t("newsWeather.Weather.hrafikDostupnyiLysheNa")
              }
            >
              <span className="ico"><BiLineChart size={18} /></span>
              <small>{i18n.t("newsWeather.Weather.hrafiky")}</small>
            </ViewToggleButton>
            <ViewToggleButton
              $active={effectiveHourlyViewMode === "blocks"}
              $isDarkMode={isDarkMode}
              onClick={() => setHourlyViewMode("blocks")}
              aria-label={i18n.t("newsWeather.Weather.bloky")}
              title={i18n.t("newsWeather.Weather.bloky")}
            >
              <span className="ico"><BiGridAlt size={18} /></span>
              <small>{i18n.t("newsWeather.Weather.bloky")}</small>
            </ViewToggleButton>
            <ViewToggleButton
              $active={effectiveHourlyViewMode === "rows"}
              $isDarkMode={isDarkMode}
              onClick={() => setHourlyViewMode("rows")}
              aria-label={i18n.t("newsWeather.Weather.riadky")}
              title={i18n.t("newsWeather.Weather.riadky")}
            >
              <span className="ico"><BiListUl size={18} /></span>
              <small>{i18n.t("newsWeather.Weather.riadky")}</small>
            </ViewToggleButton>
          </ViewToggleGroup>
        </ChartTabs>
      </HourlyToolbar>
      {/* Статус вибраного дня: свято, піст або коли наступне свято */}
      {hourlyDayIso && <HolidayStrip day={hourlyDayIso} todayIso={astroToday} isDarkMode={isDarkMode} />}

      {effectiveHourlyViewMode === "charts" ? (
        visibleHourly && visibleHourly.length > 0 && wrapFs("hourly", (
          <div
            ref={hourlyChartPanelRef}
            style={{
              position: "relative",
              width: "100%",
              minHeight: fullscreenChart === "hourly" ? (isCapturing ? `${window.innerHeight}px` : "100vh") : undefined,
              ...(fullscreenChart === "hourly" ? pseudoPanelStyle : null),
              padding: fullscreenChart === "hourly" ? "16px" : undefined,
              boxSizing: "border-box",
              background: fullscreenChart === "hourly"
                ? isDarkMode ? "#000" : "#f5f5f5"
                : "transparent",
            }}
          >
            {!hourlyHeaderInline && renderHourlyChartHeader()}
            <ChartFrame>
              <ChartScrollWrapper>
                <ChartInnerContainer
                  $width={fullscreenChart === "hourly" ? `max(100%, ${hourlyChartWidth}px)` : hourlyChartWidth}
                  $height={fullscreenChart === "hourly" ? fsChartHeight(140) : hourlyChartHeight}
                >
                  <Line
                    showLoading
                    key={`hourly-${fullscreenChart || "normal"}`}
                    ref={hourlyChartInstanceRef}
                    options={chartOptions}
                    data={hourlyChartData}
                    plugins={CHART_PLUGINS}
                  />
                </ChartInnerContainer>
              </ChartScrollWrapper>
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "50px",
                  height: "calc(100% - 29px)",
                  background: isDarkMode ? "#000" : "#f5f5f5",
                  overflow: "hidden",
                  pointerEvents: "none",
                  display: fullscreenChart === "hourly" ? "none" : "block",
                }}
              >
                <AxisStrip data-axis-strip="left" aria-hidden="true" />
              </div>
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  right: 0,
                  width: "50px",
                  height: "calc(100% - 29px)",
                  background: isDarkMode ? "#000" : "#f5f5f5",
                  overflow: "hidden",
                  pointerEvents: "none",
                  display: fullscreenChart === "hourly" ? "none" : "block",
                }}
              >
                <AxisStrip data-axis-strip="right" aria-hidden="true" />
              </div>
            </ChartFrame>
            {renderColorScales(lineStyles.hourly.right)}
          </div>
        ))
      ) : effectiveHourlyViewMode === "rows" ? (
        renderHourlyRows()
      ) : (
        renderHourlyBlocks()
      )}
    </div>
  );
};

export default HourlyTab;
