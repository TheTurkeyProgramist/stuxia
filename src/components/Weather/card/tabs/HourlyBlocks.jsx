import { formatTime } from "../../../../utils/timeFormat.js";
import { applyPickToAll } from "../../../../utils/cardPicks.js";
import { getWindDirectionText, getWindDirectionShort } from "../../../../utils/windUtils";
import { FaClock, FaDroplet, FaCloudRain, FaCloud } from "react-icons/fa6";
import { MetricPicker } from "../../WeatherRows.jsx";
import { PiThermometerFill } from "react-icons/pi";
import { BsMoonStarsFill, BsCompass } from "react-icons/bs";
import { AnimWind } from "../../BlockAstroIcons.jsx";
import { WeatherIcon, stripEmoji, ICON_HALO_FILTER } from "../../WeatherConditionIcon.jsx";
import { BiWind } from "react-icons/bi";
import { GiGrassMushroom, GiWaterRecycling, GiIceCube } from "react-icons/gi";
import { MdOutlineSpeed } from "react-icons/md";
import { FaSnowflake, FaSun } from "react-icons/fa";
import i18n from "../../../../i18n/i18n.js";
import { HOURLY_PER_PAGE_PHONE } from "../cardConstants.js";
import { CompactHourStats, CompactHourTile } from "../styles/forecastBlockStyles.js";
import { formatPercent } from "../formatPercent.js";

const HourlyBlocks = ({
  viewModes, hourlyPaging, visibleHourly, rowsPicker, isDarkMode, hourlyBlocksFitArea, blocksGap,
  fmt, formatTemp, card, isCapturing, getWeatherDescription, renderBlockStats,
}) => {
  const { isNarrowScreen, rowsPickerOpen, blocksHidden, setBlocksHidden, BLOCKS_PICK_KEY } = viewModes;
  const { hourlyBlocksPages, hourlyBlocksScrollRef, handleHourlyBlocksScroll, hourlyPerPage } = hourlyPaging;

  if (!visibleHourly || visibleHourly.length === 0) {
    return (
      <div style={{ padding: "20px", textAlign: "center", color: isDarkMode ? "#aaa" : "#666" }}>
        {i18n.t("newsWeather.Weather.nemaieDanykhHodynnohoProhnozu")}
      </div>
    );
  }

  const compact = !isNarrowScreen;
  // Стиснуті плитки: колір кружечка — з кольору самого значка
  const renderCompactStats = (stats) => (
    <CompactHourStats>
      {stats.map(({ icon, label, value, sub }) => {
        const tint = icon.props.style?.color ?? icon.props.children?.props?.style?.color ?? "#9fb3c8";
        return (
          <CompactHourTile key={label} $isDarkMode={isDarkMode} style={{ "--tint": tint }}>
            <span className="badge" aria-hidden="true">{icon}</span>
            <span className="label">{label}</span>
            <span className="value">{value}</span>
            {sub && <span className="label">{sub}</span>}
          </CompactHourTile>
        );
      })}
    </CompactHourStats>
  );
  // Плитки години — одним списком: і для карток, і для вибору «Показники» (телефон)
  const buildHourStats = (item) => {
    const windDeg = item.wind_direction_10m || 0;
    const windText = getWindDirectionText(windDeg);
    return [
      { icon: <AnimWind><BiWind style={{ color: "#00eeff" }} /></AnimWind>, label: i18n.t("newsWeather.Weather.viter"), value: fmt.wind(item.windNum ?? item.wind_speed ?? item.windSpeed ?? 0),
        // Складений напрям («Північно-східний») у вузьку плитку не влазить — тоді скорочено «Пн-Сх»
        sub: compact || windText.includes("-") || windText.length > 10 ? getWindDirectionShort(windDeg) : windText },
      { icon: <AnimWind><BiWind style={{ color: "#ff9900" }} /></AnimWind>, label: i18n.t("newsWeather.Weather.poryvy"), value: item.wind_gusts_10m ? fmt.wind(item.wind_gusts_10m) : "—" },
      // Градус вітру — точніше за назву напрямку (напрям лишається в плитці «Вітер»)
      ...(item.wind_direction_10m != null ? [{ icon: <BsCompass style={{ color: "#be90d4" }} />, label: i18n.t("newsWeather.Weather.hradusVitru"), value: `${Math.round(windDeg)}°` }] : []),
      { icon: <FaDroplet style={{ color: "#4da6ff" }} />, label: i18n.t("newsWeather.Weather.volohist"), value: formatPercent(item.relative_humidity_2m ?? item.humidity) },
      { icon: <GiGrassMushroom style={{ color: "#00ffcc" }} />, label: i18n.t("newsWeather.Weather.tochkaRosy"), value: item.dew_point_2m != null ? formatTemp(item.dew_point_2m) : "—" },
      { icon: <FaCloudRain style={{ color: "#3399ff" }} />, label: i18n.t("newsWeather.Weather.opady"), value: fmt.precip(item.precipitation ?? 0) },
      { icon: <FaSnowflake style={{ color: "#80d4ff" }} />, label: i18n.t("newsWeather.Weather.snihovyiPokryv"), value: fmt.snow((item.snow_depth ?? 0) * 100) },
      ...(compact ? [] : [{ icon: <GiIceCube style={{ color: "#00cdff" }} />, label: i18n.t("newsWeather.Weather.grunt"), value: item.soil_temperature_0cm != null ? formatTemp(item.soil_temperature_0cm) : "—" }]),
      { icon: <PiThermometerFill style={{ color: "#ff9d3b" }} />, label: i18n.t("newsWeather.Weather.riven0C"), value: item.freezing_level_height != null ? fmt.height(item.freezing_level_height) : "—" },
      ...(compact ? [] : [{ icon: <GiWaterRecycling style={{ color: "#00eeff" }} />, label: i18n.t("newsWeather.Weather.vyparovuvannia"), value: item.evapotranspiration !== undefined ? fmt.precip(item.evapotranspiration, 2) : "—" }]),
      { icon: <MdOutlineSpeed style={{ color: "#ffb36c" }} />, label: i18n.t("newsWeather.Weather.tysk"), value: fmt.pressure(item.pressure_msl ?? item.pressure ?? card.current?.pressure) },
      // Хмарність окремою плиткою не показуємо — вона в рядку опису (і на ПК, і на телефоні)
    ];
  };
  // Сховані у «Показниках» плитки не показуємо (телефон, планшет, ПК; на скріншоті — усі)
  const filterBlockStats = (list) => (isCapturing ? list : list.filter((st) => !blocksHidden.includes(st.label)));
  const blockItems = rowsPicker ? buildHourStats(visibleHourly[0]).map((st) => ({ key: st.label, title: st.label, icon: st.icon })) : [];
  const toggleBlockStat = (key) =>
    setBlocksHidden((h) => {
      if (h.includes(key)) return h.filter((k) => k !== key);
      // Щонайменше 2 плитки лишаються
      if (blockItems.filter((it) => !h.includes(it.key)).length <= 2) return h;
      return [...h, key];
    });
  const blocksPicker = rowsPicker && (
    <MetricPicker
      open={rowsPickerOpen}
      dark={isDarkMode}
      count={i18n.t("newsWeather.Weather.pokaznykyZ", { shown: blockItems.filter((it) => !blocksHidden.includes(it.key)).length, total: blockItems.length })}
      items={blockItems}
      isOn={(key) => !blocksHidden.includes(key)}
      onToggle={toggleBlockStat}
      onApplyAll={() => applyPickToAll(BLOCKS_PICK_KEY, JSON.stringify(blocksHidden))}
    />
  );
  const renderHourCard = (item, idx) => {
          const isPolarNight = card.current?.isPolarNight || item.isPolarNight;
          const isPolarDay = card.current?.isPolarDay || item.isPolarDay;

          return (
            <div
              key={idx}
              style={{
                // Висота — за власним вмістом, а не за найвищою карткою ряду (без порожнечі знизу)
                alignSelf: compact ? undefined : "flex-start",
                // По 2 години на «сторінку»: картка рівно пів ширини ряду (ряд = ширина вкладки).
                // Без max(200px…) і min-content у ряду — інакше картка роздувалась ширше за екран
                flex: compact ? undefined : `0 0 calc((100% - ${blocksGap * (HOURLY_PER_PAGE_PHONE - 1)}px) / ${HOURLY_PER_PAGE_PHONE})`,
                minWidth: 0,
                scrollSnapAlign: !compact && idx % HOURLY_PER_PAGE_PHONE === 0 ? "start" : undefined,
                boxSizing: "border-box",
                background: isDarkMode ? "rgba(20, 20, 30, 0.92)" : "rgba(255, 255, 255, 0.95)",
                backdropFilter: "blur(8px)",
                border: isDarkMode ? "1px solid rgba(0, 238, 255, 0.3)" : "1px solid rgba(0, 140, 255, 0.3)",
                borderRadius: "10px",
                padding: compact ? "6px" : "7px",
                display: "flex",
                flexDirection: "column",
                gap: compact ? "2px" : "6px",
                color: isDarkMode ? "#fff" : "#1a1a1a",
                boxShadow: "0 4px 14px rgba(0,0,0,0.2)",
                fontSize: "11px",
              }}
            >
              {compact ? (
                <div className="wx-hour-feels">
                  <strong className="wx-hour-time-badge">{formatTime(item.time || item.label || `${idx}:00`)}</strong>
                  <span style={{ fontSize: "24px", display: "inline-flex" }}><WeatherIcon isDarkMode={isDarkMode} item={item} /></span>
                  <strong className="wx-hour-temp">{formatTemp(item.tempNum ?? item.temp)}</strong>
                  {item.feels_like && (
                    <span style={{ fontSize: "10px", opacity: 0.8 }}>
                      {i18n.t("newsWeather.Weather.vidchuvaietsia")} {formatTemp(item.feels_like)}
                    </span>
                  )}
                  <span className="wx-hour-period">
                    {item.description || getWeatherDescription(item.weather_code) || stripEmoji(item.iconPlaceholder) || i18n.t("newsWeather.Weather.pohoda")}
                    {` · ${i18n.t("newsWeather.Weather.khmary")}: ${formatPercent(item.cloud_cover ?? card.current?.cloud_cover)}`}
                    {isPolarNight && ` · ${i18n.t("newsWeather.Weather.poliarnaNich")}`}
                    {isPolarDay && ` · ${i18n.t("newsWeather.Weather.poliarnyiDen")}`}
                  </span>
                </div>
              ) : (
                (() => {
                  const descr = item.description || getWeatherDescription(item.weather_code) || stripEmoji(item.iconPlaceholder) || i18n.t("newsWeather.Weather.pohoda");
                  // Півплитка з кольоровою рамкою — як «День / Ніч» у блоках днів
                  const half = (color) => ({
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    minWidth: 0,
                    padding: "5px 8px",
                    borderRadius: "8px",
                    background: `${color}1f`,
                    border: `1px solid ${color}55`,
                  });
                  return (
                    <>
                      {/* Телефон: ліворуч велика година, праворуч значок і опис погоди в один рядок */}
                      <div className="wx-hour-row">
                        <div className="wx-hour-time">
                          <FaClock style={{ flexShrink: 0, fontSize: "17px" }} /> {formatTime(item.time || item.label || `${idx}:00`)}
                        </div>
                        <div className="wx-hour-icon-row">
                          <span className="wx-hour-icon"><WeatherIcon isDarkMode={isDarkMode} item={item} /></span>
                          <span title={descr} className="wx-hour-descr">
                            {descr}
                          </span>
                        </div>
                      </div>

                      {/* Температура (з «відчувається») і хмари — дві однакові половинки */}
                      <div className="wx-hour-grid">
                        <div style={half("#ff9d3b")} title={i18n.t("newsWeather.Weather.temperatura4")}>
                          <PiThermometerFill aria-hidden="true" style={{ flexShrink: 0, fontSize: "22px", color: "#ff9d3b" }} />
                          <div className="wx-hour-cell">
                            {!isPolarNight && (
                              <div className="wx-hour-temp-value">
                                {/* Слово лише для екранних читалок (візуально приховане) */}
                                <span className="wx-sr-only">
                                  {i18n.t("newsWeather.Weather.temperatura4")}{" "}
                                </span>
                                {formatTemp(item.tempNum ?? item.temp)}
                              </div>
                            )}
                            {item.feels_like && (
                              <div className="wx-hour-feels-note">
                                {i18n.t("newsWeather.Weather.vidchuvaietsia")} {formatTemp(item.feels_like)}
                              </div>
                            )}
                            {isPolarNight && (
                              <div className="wx-hour-polar-night">
                                <BsMoonStarsFill /> {i18n.t("newsWeather.Weather.poliarnaNich")}
                              </div>
                            )}
                            {isPolarDay && (
                              <div className="wx-hour-polar-day">
                                <FaSun /> {i18n.t("newsWeather.Weather.poliarnyiDen")}
                              </div>
                            )}
                          </div>
                        </div>
                        <div style={half("#9fb3c8")}>
                          <FaCloud aria-hidden="true" style={{ flexShrink: 0, fontSize: "22px", color: "#9fb3c8", filter: isDarkMode ? "none" : ICON_HALO_FILTER }} />
                          <div className="wx-hour-cell">
                            <div className="wx-hour-cloud-note">{i18n.t("newsWeather.Weather.khmary")}</div>
                            <div className="wx-hour-percent">{formatPercent(item.cloud_cover ?? card.current?.cloud_cover)}</div>
                          </div>
                        </div>
                      </div>
                    </>
                  );
                })()
              )}

              {compact
                ? renderCompactStats(filterBlockStats(buildHourStats(item)))
                : renderBlockStats(filterBlockStats(buildHourStats(item)), { three: true })}
            </div>
          );
  };
  // ПК: ряд складається зі сторінок 2×2
  const pages = Array.from({ length: hourlyBlocksPages }, (_, p) => p);

  return (
    <>
    {blocksPicker}
    <div
      ref={hourlyBlocksScrollRef}
      onScroll={handleHourlyBlocksScroll}
      style={{
        width: "100%",
        overflowX: "auto",
        // Планшет і комп'ютер: ряд займає решту висоти вкладки — горизонтальний скролбар завжди видно
        ...(hourlyBlocksFitArea && { flex: "1 1 auto", minHeight: 0, overflowY: "auto" }),
        // Ряд притягується до пари годин і при прокрутці мишею/пальцем
        scrollSnapType: "x mandatory",
      }}
    >
      <div style={{ display: "flex", gap: `${blocksGap}px`, paddingBottom: "2px" }}>
        {compact
          ? pages.map((p) => (
              <div
                key={p}
                className="wx-hour-page"
              >
                {visibleHourly
                  .slice(p * hourlyPerPage, (p + 1) * hourlyPerPage)
                  .map((item, i) => renderHourCard(item, p * hourlyPerPage + i))}
              </div>
            ))
          : visibleHourly.map(renderHourCard)}
      </div>
    </div>
    </>
  );
};

export default HourlyBlocks;
