import { applyPickToAll } from "../../../../utils/cardPicks.js";
import { dateLocale } from "../../../../utils/weatherText.js";
import { getWindDirectionText, getWindDirectionShort } from "../../../../utils/windUtils";
import { FaDroplet, FaCloudRain, FaCalendarDays, FaCloud, FaSeedling } from "react-icons/fa6";
import { MetricPicker } from "../../WeatherRows.jsx";
import {
  BsMoonStarsFill, BsHourglassSplit, BsBuildings, BsCompass, BsStars,
} from "react-icons/bs";
import { formatClock, getDayLength, getScaleProgress } from "../../../../utils/astro";
import { isFoggy } from "../../../../utils/dailyAggregates";
import {
  AnimWind, AnimSpin, AnimHourglass, AnimTwinkle, AnimCompass, MoonPhaseIcon, AstroScale,
} from "../../BlockAstroIcons.jsx";
import { VisibilityFog } from "../../AnimatedWeatherIcons.jsx";
import { WeatherIcon, stripEmoji } from "../../WeatherConditionIcon.jsx";
import { BiWind } from "react-icons/bi";
import { FaSnowflake, FaSun, FaExclamationTriangle } from "react-icons/fa";
import { GiWaterRecycling } from "react-icons/gi";
import { Tooltip } from "../../../Tooltip/Tooltip";
import i18n from "../../../../i18n/i18n.js";
import { formatPercent } from "../formatPercent.js";

const DailyBlocks = ({
  viewModes, dailyPaging, dayMarks, dailyList, rowsPicker, isDarkMode, dailyBlocksFitArea,
  dailyAstro, fmt, isCapturing, card, isPastDay, formatTemp, renderBlockStats, relativeDayLabel,
}) => {
  const { rowsPickerOpen, dailyBlocksHidden, setDailyBlocksHidden, DAILY_BLOCKS_PICK_KEY, isNarrowScreen } = viewModes;
  const { dailyBlocksScrollRef, dailyBlocksPaging, handleDailyBlocksScroll, blocksGap } = dailyPaging;
  const { getDateType, fastMarks, getWeatherDescription } = dayMarks;

  const list = dailyList;
  if (!list || list.length === 0) {
    return (
      <div style={{ padding: "20px", textAlign: "center", color: isDarkMode ? "#aaa" : "#666" }}>
        {i18n.t("newsWeather.Weather.nemaieDanykh16Dennoho")}
      </div>
    );
  }

  // Плитки дня — одним списком: і для картки, і для вибору «Показники»
  const buildDayStats = (d, idx) => {
    const windDeg = d.wind_direction_10m || 0;
    const windText = getWindDirectionText(windDeg);
    const { twilight } = dailyAstro[idx] || {};
    const rainChance = Number(d.precipitation_probability_max ?? d.pop);
    return [
      {
        icon: <AnimWind><BiWind style={{ color: "#00eeff" }} /></AnimWind>,
        label: i18n.t("newsWeather.Weather.viter"),
        value: fmt.wind(d.wind_speed ?? 0),
        // Напрям — скорочено (Пд-Сх), повна назва в підказці
        sub: (
          <span title={d.wind_direction_10m != null ? windText : undefined}>
            {d.wind_direction_10m != null && getWindDirectionShort(windDeg)}
            {d.wind_gusts_max != null && (
              <span className="wx-day-sun-event">{i18n.t("newsWeather.Weather.por")} {fmt.wind(d.wind_gusts_max)}</span>
            )}
          </span>
        ),
      },
      // Градус вітру — точніше за назву напрямку (напрям лишається в плитці «Вітер»)
      ...(d.wind_direction_10m != null ? [{ icon: <BsCompass style={{ color: "#be90d4" }} />, label: i18n.t("newsWeather.Weather.hradusVitru"), value: `${Math.round(windDeg)}°` }] : []),
      { icon: <AnimSpin><FaSun style={{ color: "#ffd700" }} /></AnimSpin>, label: i18n.t("newsWeather.Weather.ufIndeks"), value: d.uv_index ?? "—" },
      {
        // Чим вища ймовірність опадів, тим насиченіша крапля
        icon: <FaDroplet style={{ color: "#4da6ff", opacity: isNaN(rainChance) ? 0.4 : 0.2 + 0.8 * Math.min(rainChance, 100) / 100 }} />,
        label: i18n.t("newsWeather.Weather.imovirnistOpadiv2"),
        value: formatPercent(d.precipitation_probability_max ?? d.pop),
      },
      { icon: <FaCloudRain style={{ color: "#3399ff" }} />, label: i18n.t("newsWeather.Weather.doshch"), value: fmt.precip(d.rain_sum ?? d.rain ?? 0) },
      { icon: <FaSnowflake style={{ color: "#80d4ff" }} />, label: i18n.t("newsWeather.Weather.snih"), value: d.snowfall_sum != null ? fmt.snow(d.snowfall_sum) : "—" },
      { icon: <FaCloud style={{ color: "#c3cfdc" }} />, label: i18n.t("newsWeather.Weather.khmarnist"), value: formatPercent(d.cloud_cover_mean) },
      {
        // Найгірша видимість за день; менше 1 км або код «туман» — це туман
        icon: (
          <span style={{ display: "inline-flex", color: isFoggy(d.visibility_min, d.weather_code) ? "#ff9900" : "#9fb3c8" }}>
            <VisibilityFog />
          </span>
        ),
        id: i18n.t("newsWeather.Weather.vydymist"),
        label: isFoggy(d.visibility_min, d.weather_code) ? i18n.t("newsWeather.Weather.tumanVydymist") : i18n.t("newsWeather.Weather.vydymist"),
        value: d.visibility_min != null ? fmt.visibility(d.visibility_min / 1000) : "—",
      },
      { icon: <GiWaterRecycling style={{ color: "#00eeff" }} />, label: i18n.t("newsWeather.Weather.vyparovuvannia"), value: d.evapotranspiration !== undefined ? fmt.precip(d.evapotranspiration, 2) : "—" },
      { icon: <BsBuildings style={{ color: "#ffb36c" }} />, label: i18n.t("newsWeather.Weather.tsyvilniSutinky"), value: twilight ? `${twilight.civilDawn}–${twilight.civilDusk}` : "—" },
      { icon: <AnimCompass><BsCompass style={{ color: "#be90d4" }} /></AnimCompass>, label: i18n.t("newsWeather.Weather.navihatsiiniSutinky"), value: twilight ? `${twilight.nauticalDawn}–${twilight.nauticalDusk}` : "—" },
      { icon: <AnimTwinkle><BsStars style={{ color: "#a855f7" }} /></AnimTwinkle>, label: i18n.t("newsWeather.Weather.astronomichniSutinky"), value: twilight ? `${twilight.astroDawn}–${twilight.astroDusk}` : "—" },
    ];
  };
  // Ключ плитки — її назва; у видимості назва міняється на «Туман» — ключ лишається «Видимість»
  const dayStatKey = (st) => st.id || st.label;
  // Сховані в «Показниках» плитки не показуємо (на скріншоті — усі)
  const filterDayStats = (stats) => (isCapturing ? stats : stats.filter((st) => !dailyBlocksHidden.includes(dayStatKey(st))));
  const dayStatItems = rowsPicker
    ? buildDayStats(list[0], 0).map((st) => ({ key: dayStatKey(st), title: dayStatKey(st), icon: st.icon }))
    : [];
  const toggleDayStat = (key) =>
    setDailyBlocksHidden((h) => {
      if (h.includes(key)) return h.filter((k) => k !== key);
      // Щонайменше 2 плитки лишаються
      if (dayStatItems.filter((it) => !h.includes(it.key)).length <= 2) return h;
      return [...h, key];
    });
  const dayStatsPicker = rowsPicker && (
    <MetricPicker
      open={rowsPickerOpen}
      dark={isDarkMode}
      count={i18n.t("newsWeather.Weather.pokaznykyZ", { shown: dayStatItems.filter((it) => !dailyBlocksHidden.includes(it.key)).length, total: dayStatItems.length })}
      items={dayStatItems}
      isOn={(key) => !dailyBlocksHidden.includes(key)}
      onToggle={toggleDayStat}
      onApplyAll={() => applyPickToAll(DAILY_BLOCKS_PICK_KEY, JSON.stringify(dailyBlocksHidden))}
    />
  );

  // Планшет і комп'ютер: ряд блоків займає рівно решту висоти вкладки й прокручується
  // всередині — горизонтальний скролбар завжди внизу видимої частини
  const fit = dailyBlocksFitArea ? { flex: "1 1 auto", minHeight: 0, display: "flex", flexDirection: "column" } : null;
  return (
    <div style={{ width: "100%", ...fit }}>
    {dayStatsPicker}
    <div
      ref={dailyBlocksScrollRef}
      onScroll={dailyBlocksPaging ? handleDailyBlocksScroll : undefined}
      style={{
        width: "100%",
        overflowX: "auto",
        ...(fit && { flex: "1 1 auto", minHeight: 0, overflowY: "auto" }),
        // «По 2 дні»: ряд притягується до пари днів і при прокрутці мишею/пальцем
        scrollSnapType: dailyBlocksPaging ? "x mandatory" : undefined,
      }}
    >
      <div style={{ display: "flex", gap: `${blocksGap}px`, paddingBottom: "2px" }}>
        {list.map((d, idx) => {
          const dateType = getDateType(d.date, d.day, d.fullDate);
          const isPolarNight = d.isPolarNight || card.current?.isPolarNight;
          const isPolarDay = d.isPolarDay || card.current?.isPolarDay;
          const isPolarEndDay = d.isPolarEndDay;
          const { moon, dayDiff, polar } = dailyAstro[idx] || {};
          const sunScale = getScaleProgress(d.sunrise, d.sunset);
          const moonScale = getScaleProgress(moon?.riseDate, moon?.setDate);
          // Полярна ніч/день: замість прочерків — скільки діб лишилось і коли Сонце повернеться
          const polarKey = polar ? (polar.type === "night" ? "Night" : "Day") : null;
          const polarEnd = polar?.endDate
            ? polar.endDate.toLocaleDateString(dateLocale(), { day: "numeric", month: "long" })
            : null;

          return (
            <div
              key={idx}
              style={{
                // «По 2 дні» — картка рівно пів ширини ряду (без max(210px…): разом із min-content
                // у ряду картка роздувалась ширше за екран);
                // «Усі»: планшет і комп'ютер — блок у 1.6 раза ширший за третину області (~1.9 блока видно)
                flex: dailyBlocksPaging
                  ? `0 0 calc((100% - ${blocksGap * (dailyBlocksPaging - 1)}px) / ${dailyBlocksPaging})`
                  : isNarrowScreen ? "0 0 210px" : "0 0 calc((100% - 20px) / 3 * 1.6)",
                minWidth: 0,
                // Точки притягування — початок кожної пари днів
                scrollSnapAlign: dailyBlocksPaging && idx % dailyBlocksPaging === 0 ? "start" : undefined,
                // Минулий день (вчора) — повністю чорно-білий
                filter: isPastDay(d) ? "grayscale(1)" : "none",
                boxSizing: "border-box",
                background: isDarkMode ? "rgba(25, 25, 38, 0.92)" : "rgba(255, 255, 255, 0.95)",
                backdropFilter: "blur(8px)",
                border: dateType.color ? `2px solid ${dateType.color}` : isDarkMode ? "1px solid rgba(255, 255, 255, 0.15)" : "1px solid rgba(0,0,0,0.1)",
                borderRadius: isNarrowScreen ? "10px" : "12px",
                padding: isNarrowScreen ? "7px" : "5px",
                display: "flex",
                flexDirection: "column",
                gap: isNarrowScreen ? "6px" : "3px",
                color: isDarkMode ? "#fff" : "#1a1a1a",
                boxShadow: "0 4px 14px rgba(0,0,0,0.15)",
                fontSize: "11px",
              }}
            >
              {/* Телефон (день на всю ширину): ліворуч велике «Сьогодні» і дрібно дата під ним,
                  праворуч значок і опис погоди в один рядок */}
              {isNarrowScreen ? (() => {
                const relLabel = relativeDayLabel(d.fullDate);
                const descr = d.description || getWeatherDescription(d.weather_code) || stripEmoji(d.iconPlaceholder) || i18n.t("newsWeather.Weather.pohoda");
                return (
                  <div className="wx-hour-row">
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", minWidth: 0, color: dateType.color || "inherit" }}>
                      <FaCalendarDays style={{ flexShrink: 0, fontSize: "18px" }} />
                      <div className="wx-hour-cell">
                        <div className="wx-day-label">{relLabel || d.date}</div>
                        <div className="wx-day-date">
                          {relLabel ? `${d.date} ${d.day}` : d.day}
                        </div>
                      </div>
                    </div>
                    <div className="wx-hour-icon-row">
                      <span className="wx-hour-icon"><WeatherIcon isDarkMode={isDarkMode} item={d} /></span>
                      <span title={descr} className="wx-hour-descr">
                        {descr}
                      </span>
                    </div>
                  </div>
                );
              })() : (
              /* Дата й опис погоди — в один ряд */
              <div className="wx-day-grid">
                {/* Вчора / Сьогодні / Завтра / Післязавтра — словом (дата в підказці), далі — дата й день тижня */}
                {(() => {
                  const relLabel = relativeDayLabel(d.fullDate);
                  return (
                    <div
                      title={relLabel ? `${d.date} ${d.day}` : undefined}
                      style={{ fontSize: "13px", fontWeight: "bold", color: dateType.color || "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: "5px", whiteSpace: "nowrap" }}
                    >
                      <FaCalendarDays style={{ flexShrink: 0 }} /> {relLabel || `${d.date} ${d.day}`}
                    </div>
                  );
                })()}
                {(() => {
                  const descr = d.description || getWeatherDescription(d.weather_code) || stripEmoji(d.iconPlaceholder) || i18n.t("newsWeather.Weather.pohoda");
                  return (
                    <div className="wx-day-icon-row">
                      <span className="wx-day-icon"><WeatherIcon isDarkMode={isDarkMode} item={d} /></span>
                      <span style={{ fontSize: "11px", fontWeight: "600" }}>{descr}</span>
                    </div>
                  );
                })()}
              </div>
              )}

              {/* Піст: назва в один рядок, а стиль і котрий день — у підказці */}
              {fastMarks(d.fullDate).map((m) => (
                <Tooltip key={m.name} content={m.details} isDarkMode={isDarkMode}>
                  <div tabIndex={0} aria-label={m.details} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "5px", padding: "2px 8px", borderRadius: "6px", background: `${m.color}2e`, color: m.color, fontSize: "11px", fontWeight: 700, cursor: "help" }}>
                    <FaSeedling aria-hidden="true" style={{ flexShrink: 0 }} />
                    <span className="wx-day-descr">{m.title}</span>
                  </div>
                </Tooltip>
              ))}

              {/* Телефон: день і ніч — дві однакові половинки з великою температурою й «відчувається»
                  під нею (полярні дні/ночі — звичайним блоком нижче) */}
              {isNarrowScreen && !isPolarNight && !isPolarDay && !isPolarEndDay ? (
                <div className="wx-hour-grid">
                  {[
                    { key: "day", Icon: FaSun, color: "#ff9d3b", label: i18n.t("newsWeather.Weather.den3"), temp: d.temp_day || d.temp, feels: d.feels_like_max },
                    { key: "night", Icon: BsMoonStarsFill, color: "#ff3399", label: i18n.t("newsWeather.Weather.nich3"), temp: d.temp_night || d.nightTemp, feels: d.feels_like_min },
                  ].map(({ key, Icon, color, label, temp, feels }) => (
                    <div
                      key={key}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        minWidth: 0,
                        padding: "5px 8px",
                        borderRadius: "8px",
                        background: `${color}1f`,
                        border: `1px solid ${color}55`,
                      }}
                    >
                      <Icon style={{ flexShrink: 0, fontSize: "22px", color }} />
                      <div className="wx-hour-cell">
                        <div style={{ fontSize: "11px", fontWeight: 700, color }}>{label}</div>
                        <div style={{ fontSize: "20px", fontWeight: 800, color, whiteSpace: "nowrap" }}>{formatTemp(temp)}</div>
                        {feels != null && (
                          <div className="wx-day-feels-note">
                            {i18n.t("newsWeather.Weather.vidch")} {formatTemp(Math.round(feels))})
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
              /* День і ніч — в один ряд; полярні примітки на всю ширину */
              <div style={{ background: "rgba(255,255,255,0.08)", borderRadius: "8px", padding: isNarrowScreen ? "4px 6px" : "3px 6px", display: "flex", flexWrap: "wrap", ...(isNarrowScreen && { flexDirection: "column", flexWrap: "nowrap", alignItems: "flex-start", gap: "2px" }), ...(!isNarrowScreen && { justifyContent: "space-around", alignItems: "center", gap: "2px 8px" }), fontSize: isNarrowScreen ? "12px" : "13px", lineHeight: 1.3 }}>
                {!isPolarNight && (
                  <div style={{ fontWeight: "800", color: "#ff9d3b", display: "flex", flexWrap: "wrap", alignItems: "center", gap: isNarrowScreen ? "0 3px" : "0 4px", whiteSpace: "nowrap" }}>
                    <FaSun style={{ flexShrink: 0 }} /> <span>{i18n.t("newsWeather.Weather.den3")} {formatTemp(d.temp_day || d.temp)}</span>
                    {d.feels_like_max != null && (
                      <span style={{ fontSize: isNarrowScreen ? "9px" : "10px", fontWeight: 600, opacity: 0.8 }}>
                        {i18n.t("newsWeather.Weather.vidch")} {formatTemp(Math.round(d.feels_like_max))})
                      </span>
                    )}
                  </div>
                )}
                {!isPolarDay && (
                  <div style={{ fontWeight: "700", color: "#ff3399", display: "flex", flexWrap: "wrap", alignItems: "center", gap: isNarrowScreen ? "0 3px" : "0 4px", whiteSpace: "nowrap" }}>
                    <BsMoonStarsFill style={{ flexShrink: 0 }} /> <span>{i18n.t("newsWeather.Weather.nich3")} {formatTemp(d.temp_night || d.nightTemp)}</span>
                    {d.feels_like_min != null && (
                      <span style={{ fontSize: isNarrowScreen ? "9px" : "10px", fontWeight: 600, opacity: 0.8 }}>
                        {i18n.t("newsWeather.Weather.vidch")} {formatTemp(Math.round(d.feels_like_min))})
                      </span>
                    )}
                  </div>
                )}
                {isPolarNight && (
                  <div className="wx-day-polar-night">
                    <BsMoonStarsFill /> {i18n.t("newsWeather.Weather.poliarnaNichDenNe")}
                  </div>
                )}
                {isPolarDay && (
                  <div className="wx-day-polar-day">
                    <FaSun /> {i18n.t("newsWeather.Weather.poliarnyiDenNichNe")}
                  </div>
                )}
                {isPolarEndDay && (
                  <div className="wx-day-polar-end">
                    <FaExclamationTriangle /> {i18n.t("newsWeather.Weather.zakinchenniaPoliarnohoPeriodu")}
                  </div>
                )}
              </div>
              )}

              {renderBlockStats(filterDayStats(buildDayStats(d, idx)), { three: isNarrowScreen })}
              <AstroScale
                icon={<AnimHourglass><BsHourglassSplit style={{ color: "#3498db" }} /></AnimHourglass>}
                title={polar
                  ? i18n.t(`astro.polar${polarKey}Title`, { n: polar.days ?? "200+" })
                  : i18n.t("newsWeather.Weather.tryvalistDnia", { v0: getDayLength(d.sunrise, d.sunset) })}
                riseLabel={polar ? i18n.t(polar.type === "night" ? "astro.noRise" : "astro.noSet") : formatClock(d.sunrise)}
                setLabel={polar ? i18n.t(polar.type === "night" ? "astro.noRise" : "astro.noSet") : formatClock(d.sunset)}
                progress={polar ? null : sunScale.progress}
                isActive={polar ? false : sunScale.isActive}
                color="#ffd700"
                footer={
                  polar
                    ? (polarEnd ? i18n.t(`astro.polar${polarKey}End`, { date: polarEnd }) : null)
                    : dayDiff === null || dayDiff === undefined
                    ? null
                    : dayDiff === 0
                      ? i18n.t("newsWeather.Weather.tryvalistDniaIakUchora")
                      : i18n.t(dayDiff > 0 ? "newsWeather.Weather.dayLonger" : "newsWeather.Weather.dayShorter", { Math: Math.abs(dayDiff) })
                }
              />
              {moon && (
                <AstroScale
                  icon={<MoonPhaseIcon phase={moon.phase} />}
                  title={`${moon.name}: ${(moon.fraction * 100).toFixed(1).replace(".", ",")}%`}
                  riseLabel={moon.rise}
                  setLabel={moon.set}
                  progress={moonScale.progress}
                  isActive={moonScale.isActive}
                  color="#9fb3c8"
                  footer={
                    moon.nextPhase
                      ? `${moon.nextPhase.name} — ${moon.nextPhase.date.toLocaleDateString(dateLocale(), { day: "numeric", month: "long" })}`
                      : null
                  }
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
    </div>
  );
};

export default DailyBlocks;
