import { openHolidayPicker } from "../../../../utils/holidayPrefs.js";
import {
  BiLineChart, BiTable, BiGridAlt, BiHistory, BiParty, BiCalendarPlus, BiListUl,
} from "react-icons/bi";
import { setPref } from "../../../../utils/prefsStore";
import { localNowKey } from "../../../../utils/dailyTips";
import SeasonalOutlook from "../../SeasonalOutlook";
import { BsMoonStarsFill } from "react-icons/bs";
import { FaSun } from "react-icons/fa";
import { Tooltip } from "../../../Tooltip/Tooltip";
import i18n from "../../../../i18n/i18n.js";
import { CHART_PLUGINS } from "../charts/chartSetup.js";
import { EXTENDED_DAYS_PREF } from "../cardConstants.js";
import { DailyViewsStrip } from "../styles/forecastToolbarStyles.js";
import { ViewToggleGroup, ViewToggleButton } from "../styles/chartButtonStyles.js";
import { ChartFrame, AxisStrip, DailyPane } from "../styles/tabStyles.js";
import { ChartScrollWrapper, ChartInnerContainer } from "../styles/tileStyles.js";
import { Line } from "../charts/LineChart.jsx";

// Вкладка «16 днів»
const DailyTab = ({
  chartPanels, chartFullscreen, chartControls, dailyBlocksFitArea, rowsFit, effectiveDailyViewMode,
  isNarrowScreen, dailyBlocksPaging, renderDailyPager, hasPastDay, showPastDay, isDarkMode,
  showExtended, renderRowsPickerButton, rightMeta, dailyChartWidth, defaultChartHeight,
  dailyChartOptions, dailyChartData, renderColorScales, renderDailyTable, renderDailyRows,
  renderDailyBlocks, card, units, setShowPastDay, setDailyViewMode,
}) => {
  const {
    isCapturing, dailyHeaderRef, dailyRightOn, dailyHeaderWrapped, dailyChartPanelRef,
    fullscreenChart, dailyFsHeaderRef, dailyFsHeaderWrapped, dailyChartRef, dailyChartInstanceRef,
    lineStyles, setDailyRightOn,
  } = chartPanels;
  const { wrapFs, pseudoPanelStyle, fsChartHeight, pickChartsMode } = chartFullscreen;
  const {
    chartHeaderRowStyle, renderChartLegend, renderTrendButton, renderChartHeaderTools,
    renderChartHeader,
  } = chartControls;

  return (
    <div style={dailyBlocksFitArea || rowsFit(effectiveDailyViewMode) ? { flex: "1 1 auto", minHeight: 0, display: "flex", flexDirection: "column" } : undefined}>
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
          gap: "8px",
          flexWrap: "wrap",
          // Телефон, блоки: картка дня — впритул під перемикачами, без проміжку
          marginBottom: isNarrowScreen && effectiveDailyViewMode === "blocks" ? 0 : "6px",
          flexShrink: 0,
          // Таблиця (і блоки на телефоні): перемикачі й гортання днів липнуть зверху при
          // прокрутці — картка дня вища за вкладку, а гортати треба й з її низу.
          // Фон темний в обох темах — кнопки розраховані на темне фото (світлий текст неактивних)
          ...((effectiveDailyViewMode === "table" || (isNarrowScreen && effectiveDailyViewMode === "blocks")) && !isCapturing && {
            position: "sticky",
            top: 0,
            zIndex: 5,
            // Телефон, блоки: знизу без поля — картка дня одразу під перемикачами
            padding: effectiveDailyViewMode === "blocks" ? "4px 4px 0" : "4px 6px",
            borderRadius: effectiveDailyViewMode === "blocks" ? 0 : "10px",
            background: "rgba(10, 10, 18, 0.72)",
            backdropFilter: "blur(6px)",
          }),
        }}
      >
        {/* «По 2 дні» — гортання ліворуч у тому ж рядку, щоб нижній скролбар блоків був видно */}
        {effectiveDailyViewMode === "blocks" && dailyBlocksPaging > 0 && (
          <div style={{ flex: "1 1 240px", minWidth: 0 }}>{renderDailyPager()}</div>
        )}
        <DailyViewsStrip>
          {/* Вчорашній день — маленький перемикач-іконка (замість великого чекбокса) */}
          {hasPastDay && (
            <Tooltip content={showPastDay ? i18n.t("newsWeather.Weather.skhovatyVchorashniiDen") : i18n.t("newsWeather.Weather.pokazatyVchorashniiDen")} isDarkMode={isDarkMode}>
              <ViewToggleGroup $isDarkMode={isDarkMode}>
                <ViewToggleButton
                  type="button"
                  $active={showPastDay}
                  $isDarkMode={isDarkMode}
                  aria-pressed={showPastDay}
                  aria-label={i18n.t("newsWeather.Weather.pokazatyVchorashniiDen")}
                  onClick={() => setShowPastDay((v) => !v)}
                >
                  <span className="ico"><BiHistory size={18} /></span>
                  <small>{i18n.t("newsWeather.ChartTools.yesterday")}</small>
                </ViewToggleButton>
              </ViewToggleGroup>
            </Tooltip>
          )}
          {/* Дні 17–28 (тенденція EC46) — спільний перемикач для всіх карток */}
          <Tooltip
            content={showExtended ? i18n.t("newsWeather.Weather.extendedHide") : i18n.t("newsWeather.Weather.extendedShow")}
            isDarkMode={isDarkMode}
          >
            <ViewToggleGroup $isDarkMode={isDarkMode}>
              <ViewToggleButton
                type="button"
                $active={showExtended}
                $isDarkMode={isDarkMode}
                aria-pressed={showExtended}
                aria-label={i18n.t("newsWeather.Weather.extendedShow")}
                onClick={() => setPref(EXTENDED_DAYS_PREF, showExtended ? "false" : "true")}
              >
                <span className="ico"><BiCalendarPlus size={16} />28</span>
                <small>{i18n.t("newsWeather.ChartTools.days")}</small>
              </ViewToggleButton>
            </ViewToggleGroup>
          </Tooltip>
          {/* Які свята показувати: за традицією та видом */}
          <ViewToggleGroup $isDarkMode={isDarkMode}>
            <ViewToggleButton
              type="button"
              $isDarkMode={isDarkMode}
              aria-haspopup="dialog"
              title={i18n.t("ui.HolidayPicker.title")}
              onClick={openHolidayPicker}
            >
              <span className="ico"><BiParty size={18} /></span>
              <small>{i18n.t("ui.HolidayPicker.open")}</small>
            </ViewToggleButton>
          </ViewToggleGroup>
          {(effectiveDailyViewMode === "rows" || effectiveDailyViewMode === "blocks") && renderRowsPickerButton()}
          <ViewToggleGroup $isDarkMode={isDarkMode}>
            <ViewToggleButton
              $active={effectiveDailyViewMode === "charts"}
              $isDarkMode={isDarkMode}
              onClick={() => pickChartsMode("daily")}
              title={i18n.t("newsWeather.Weather.hrafiky")}
            >
              <span className="ico"><BiLineChart size={18} /></span>
              <small>{i18n.t("newsWeather.Weather.hrafiky")}</small>
            </ViewToggleButton>
            <ViewToggleButton
              $active={effectiveDailyViewMode === "table"}
              $isDarkMode={isDarkMode}
              onClick={() => setDailyViewMode("table")}
              title={i18n.t("newsWeather.Weather.tablytsia")}
            >
              <span className="ico"><BiTable size={18} /></span>
              <small>{i18n.t("newsWeather.Weather.tablytsia")}</small>
            </ViewToggleButton>
            <ViewToggleButton
              $active={effectiveDailyViewMode === "blocks"}
              $isDarkMode={isDarkMode}
              onClick={() => setDailyViewMode("blocks")}
              title={i18n.t("newsWeather.Weather.bloky")}
            >
              <span className="ico"><BiGridAlt size={18} /></span>
              <small>{i18n.t("newsWeather.Weather.bloky")}</small>
            </ViewToggleButton>
            <ViewToggleButton
              $active={effectiveDailyViewMode === "rows"}
              $isDarkMode={isDarkMode}
              onClick={() => setDailyViewMode("rows")}
              title={i18n.t("newsWeather.Weather.riadky")}
            >
              <span className="ico"><BiListUl size={18} /></span>
              <small>{i18n.t("newsWeather.Weather.riadky")}</small>
            </ViewToggleButton>
          </ViewToggleGroup>
        </DailyViewsStrip>
      </div>

      {effectiveDailyViewMode === "charts" ? (
        <>
          <div ref={dailyHeaderRef} style={{
            ...chartHeaderRowStyle,
            position: "sticky",
            top: 0,
            padding: "6px 8px",
            background: isDarkMode ? "rgba(0, 0, 0, 0.7)" : "rgba(255, 255, 255, 0.7)",
            backdropFilter: "blur(4px)",
            borderBottom: "1px solid #ffb36c",
            zIndex: 10,
          }}>
            {renderChartLegend([
              { key: "day", label: i18n.t("newsWeather.Weather.den4"), color: "#ffb36c", icon: <FaSun /> },
              { key: "night", label: i18n.t("newsWeather.Weather.nich4"), color: "#ff1493", icon: <BsMoonStarsFill /> },
              { key: "wind", label: rightMeta.label, color: rightMeta.color, icon: rightMeta.icon, on: dailyRightOn, onToggle: () => setDailyRightOn((v) => !v) },
            ], dailyHeaderWrapped ? renderTrendButton() : null)}
            {renderChartHeaderTools("daily", dailyChartPanelRef, null, dailyHeaderWrapped)}
          </div>
          {wrapFs("daily", (
          <div
            ref={dailyChartPanelRef}
            style={{
              position: "relative",
              width: "100%",
              minHeight: fullscreenChart === "daily" ? (isCapturing ? `${window.innerHeight}px` : "100vh") : undefined,
              ...(fullscreenChart === "daily" ? pseudoPanelStyle : null),
              padding: fullscreenChart === "daily" ? "16px" : undefined,
              boxSizing: "border-box",
              background: fullscreenChart === "daily"
                ? isDarkMode ? "#000" : "#f5f5f5"
                : "transparent",
            }}
          >
            {fullscreenChart === "daily" && renderChartHeader("daily", dailyChartPanelRef, [
              { key: "day", label: i18n.t("newsWeather.Weather.den4"), color: "#ffb36c", icon: <FaSun />, gradient: true },
              { key: "night", label: i18n.t("newsWeather.Weather.nich4"), color: "#ff1493", icon: <BsMoonStarsFill />, gradient: true },
              { key: "wind", label: rightMeta.label, color: rightMeta.color, icon: rightMeta.icon, on: dailyRightOn, onToggle: () => setDailyRightOn((v) => !v) },
            ], null, dailyFsHeaderRef, dailyFsHeaderWrapped)}
            <ChartFrame>
              <ChartScrollWrapper ref={dailyChartRef}>
                <ChartInnerContainer
                  $width={fullscreenChart === "daily" ? `max(100%, ${dailyChartWidth}px)` : dailyChartWidth}
                  $height={fullscreenChart === "daily" ? fsChartHeight(170) : defaultChartHeight}
                >
                  <Line
                    key={`daily-${fullscreenChart || "normal"}`}
                    ref={dailyChartInstanceRef}
                    options={dailyChartOptions}
                    data={dailyChartData}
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
                  display: fullscreenChart === "daily" ? "none" : "block",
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
                  display: fullscreenChart === "daily" || !dailyRightOn ? "none" : "block",
                }}
              >
                <AxisStrip data-axis-strip="right" aria-hidden="true" />
              </div>
            </ChartFrame>
            {renderColorScales(dailyRightOn ? lineStyles.daily.right : { dangerColor: false })}
          </div>
          ))}
        </>
      ) : effectiveDailyViewMode === "table" ? (
        renderDailyTable()
      ) : showExtended && (dailyBlocksFitArea || rowsFit(effectiveDailyViewMode)) ? (
        // Сезонний огляд під 28 днями не стискає «Рядки» й «Блоки»: вони на всю вкладку, огляд — нижче, у прокрутці
        <DailyPane>
          {effectiveDailyViewMode === "rows" ? renderDailyRows() : renderDailyBlocks()}
        </DailyPane>
      ) : effectiveDailyViewMode === "rows" ? (
        renderDailyRows()
      ) : (
        renderDailyBlocks()
      )}
      {/* Разом із 28 днями — уявлення про пору року: цей місяць і 2 наступні */}
      {showExtended && (
        <SeasonalOutlook
          lat={card.lat}
          lon={card.lon}
          todayIso={localNowKey(card.utcOffsetSeconds).slice(0, 10)}
          units={units}
          isDarkMode={isDarkMode}
        />
      )}
    </div>
  );
};

export default DailyTab;
