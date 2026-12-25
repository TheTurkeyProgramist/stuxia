import { Suspense } from "react";
import { BsMoonStarsFill } from "react-icons/bs";
import { FaSun } from "react-icons/fa";
import i18n from "../../../../i18n/i18n.js";
import { CHART_PLUGINS } from "./chartSetup.js";
import { AxisStrip, ChartFrame } from "../styles/tabStyles.js";
import { ArchiveRecords } from "../lazyCardParts.js";
import { ChartScrollWrapper, ChartInnerContainer } from "../styles/tileStyles.js";
import { Line } from "./LineChart.jsx";

const ArchiveChart = ({
  chartPanels, chartFullscreen, archiveChart, chartControls, isDarkMode, fmt, formatTemp,
  defaultChartHeight, renderColorScales,
}) => {
  const {
    fullscreenChart, archiveHeaderRef, archiveHeaderWrapped, archiveChartPanelRef, isCapturing,
    archiveFsHeaderRef, archiveFsHeaderWrapped, archiveChartRef, archiveChartInstanceRef,
    archiveRightOn, lineStyles, archiveRightMetric, setArchiveRightOn,
  } = chartPanels;
  const { wrapFs, pseudoPanelStyle, fsChartHeight } = chartFullscreen;
  const {
    archiveMetricCtx, archiveMonths, archiveChartWidth, archiveChartOptions, archiveChartData,
    archiveMeta, archiveConv, archivePercent,
  } = archiveChart;
  const {
    chartHeaderRowStyle, renderChartLegend, renderTrendButton, renderChartHeaderTools,
    renderChartHeader,
  } = chartControls;

  const isFs = fullscreenChart === "archive";
  const legendItems = (gradient) => [
    { key: "day", label: i18n.t("newsWeather.Weather.den4"), color: "#ffb36c", icon: <FaSun />, gradient },
    { key: "night", label: i18n.t("newsWeather.Weather.nich4"), color: "#ff1493", icon: <BsMoonStarsFill />, gradient },
    { key: "wind", label: archiveMeta.label, color: archiveMeta.color, icon: archiveMeta.icon, on: archiveRightOn, onToggle: () => setArchiveRightOn((v) => !v) },
  ];
  const axisOverlay = (side) => (
    <div
      style={{
        position: "absolute",
        top: 0,
        [side]: 0,
        width: "50px",
        height: "calc(100% - 29px)",
        background: isDarkMode ? "#000" : "#f5f5f5",
        overflow: "hidden",
        pointerEvents: "none",
        display: isFs || (side === "right" && !archiveRightOn) ? "none" : "block",
      }}
    >
      <AxisStrip data-axis-strip={side} aria-hidden="true" />
    </div>
  );
  return (
    <>
      <div ref={archiveHeaderRef} style={{
        ...chartHeaderRowStyle,
        position: "sticky",
        top: 0,
        padding: "6px 8px",
        background: isDarkMode ? "rgba(0, 0, 0, 0.7)" : "rgba(255, 255, 255, 0.7)",
        backdropFilter: "blur(4px)",
        borderBottom: "1px solid #ffb36c",
        zIndex: 10,
      }}>
        {renderChartLegend(legendItems(false), archiveHeaderWrapped ? renderTrendButton("archive") : null, archiveMetricCtx)}
        {/* Рекорди за весь архів — у вільному місці шапки між легендою та кнопками */}
        <Suspense fallback={null}>
          <ArchiveRecords compact months={archiveMonths} fmt={fmt} formatTemp={formatTemp} isDarkMode={isDarkMode} />
        </Suspense>
        {renderChartHeaderTools("archive", archiveChartPanelRef, null, archiveHeaderWrapped)}
      </div>
      {wrapFs("archive", (
        <div
          ref={archiveChartPanelRef}
          style={{
            position: "relative",
            width: "100%",
            minHeight: isFs ? (isCapturing ? `${window.innerHeight}px` : "100vh") : undefined,
            ...(isFs ? pseudoPanelStyle : null),
            padding: isFs ? "16px" : undefined,
            boxSizing: "border-box",
            background: isFs ? (isDarkMode ? "#000" : "#f5f5f5") : "transparent",
          }}
        >
          {isFs && renderChartHeader("archive", archiveChartPanelRef, legendItems(true), null, archiveFsHeaderRef, archiveFsHeaderWrapped)}
          <ChartFrame>
            <ChartScrollWrapper ref={archiveChartRef}>
              <ChartInnerContainer
                $width={isFs ? `max(100%, ${archiveChartWidth}px)` : archiveChartWidth}
                $height={isFs ? fsChartHeight(170) : defaultChartHeight}
              >
                <Line
                  key={`archive-${isFs ? "fs" : "normal"}`}
                  ref={archiveChartInstanceRef}
                  options={archiveChartOptions}
                  data={archiveChartData}
                  plugins={CHART_PLUGINS}
                />
              </ChartInnerContainer>
            </ChartScrollWrapper>
            {axisOverlay("left")}
            {axisOverlay("right")}
          </ChartFrame>
          {renderColorScales(archiveRightOn ? lineStyles.archive.right : { dangerColor: false }, { meta: archiveMeta, metric: archiveRightMetric, conv: archiveConv, percent: archivePercent })}
          {archiveRightOn && archiveRightMetric === "uv" && (
            <div style={{ padding: "4px 52px 0", fontSize: "11px", color: isDarkMode ? "#bbb" : "#555" }}>
              {i18n.t("newsWeather.WeatherArchive.uvNote")}
            </div>
          )}
        </div>
      ))}
    </>
  );
};

export default ArchiveChart;
