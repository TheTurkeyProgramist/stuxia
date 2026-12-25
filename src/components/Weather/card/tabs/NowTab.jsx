import { BiSlider } from "react-icons/bi";
import { HolidayTile } from "../../HolidayStatus.jsx";
import { getWindDirectionText, getWindDirectionShort } from "../../../../utils/windUtils";
import { getYesterdayDiff } from "../../../../utils/yesterdayDiff";
import {
  HumidityGlass, TempThermometer, PressureGauge, VisibilityFog, UvSun, CloudWithTrend, WindArrow,
  getCloudTrend, getSnowStyle,
} from "../../AnimatedWeatherIcons.jsx";
import { WeatherIcon, stripEmoji } from "../../WeatherConditionIcon.jsx";
import DailyTips from "../../DailyTips.jsx";
import { GiGrassMushroom, GiWaterRecycling, GiIceCube } from "react-icons/gi";
import { FaSnowflake } from "react-icons/fa";
import { Tooltip } from "../../../Tooltip/Tooltip";
import i18n from "../../../../i18n/i18n.js";
import { NOW_TILE_OPTIONS } from "../nowTileOptions.js";
import {
  IndicatorCard, IconBox, TextContent, SubText, CurrentWeatherBanne, DesktopTwoRowIndicators,
} from "../styles/tileStyles.js";
import { CurrentWeatherBanner } from "../styles/cardLayoutStyles.js";
import { SpreadHint } from "../styles/tabStyles.js";

// Докладне «Зараз»: сітка плиток
const NowTab = ({
  nowTiles, isNarrowScreen, isCapturing, card, isDarkMode, formatTemp, tempSpreadLabel,
  tempSpreadTitle, nowLabel, fmt, isExtremeWind, astroToday, units,
}) => {
  const {
    nowPickerRef, isNowPickerOpen, renderNowTilesPicker, nowPickerTileRef, shownNowTilesCount,
    showNowTile, hiddenNowTiles, setIsNowPickerOpen,
  } = nowTiles;

  return (
    <CurrentWeatherBanner
      style={{ borderRadius: 0 }}
    >
      <CurrentWeatherBanne
        style={{
          position: "relative",
          borderRadius: 0,
          padding: isNarrowScreen ? 0 : "2px",
          background: "rgba(0, 0, 0, 0.43)",
          flexDirection: "column",
          flexWrap: "nowrap",
        }}
      >
        {/* «Показники» — остання плитка сітки (нижче); список лягає поверх плиток зверху,
            а не штовхає їх — плитки не сплющуються */}
        {!isCapturing && (
          <div
            ref={nowPickerRef}
            style={{
              position: "absolute",
              top: isNarrowScreen ? "3px" : "4px",
              left: isNarrowScreen ? "3px" : "4px",
              right: isNarrowScreen ? "3px" : "4px",
              zIndex: 6,
              boxShadow: isNowPickerOpen ? "0 10px 28px rgba(0, 0, 0, 0.55)" : "none",
              pointerEvents: isNowPickerOpen ? "auto" : "none",
            }}
          >
            {renderNowTilesPicker(isNowPickerOpen)}
          </div>
        )}
        <DesktopTwoRowIndicators style={{ height: "auto", flex: "1 1 auto", minHeight: 0 }}>
{/* «Показники» — перша плитка сітки, а не окремий рядок над плитками */}
{!isCapturing && (
<IndicatorCard
as="button"
type="button"
ref={nowPickerTileRef}
aria-pressed={isNowPickerOpen}
aria-label={i18n.t("newsWeather.Weather.nowTilesTitle", { n: shownNowTilesCount, total: NOW_TILE_OPTIONS.length })}
title={i18n.t("newsWeather.Weather.nowTilesTitle", { n: shownNowTilesCount, total: NOW_TILE_OPTIONS.length })}
onClick={(e) => {
const opening = !isNowPickerOpen;
setIsNowPickerOpen(opening);
// Список відкривається вгорі вкладки — прокручуємо до нього, якщо вкладку прокручено вниз
if (opening) {
const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
e.currentTarget.closest("[data-tab-scroll]")?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
}
}}
style={{
color: "inherit",
font: "inherit",
cursor: "pointer",
border: `1px solid ${isNowPickerOpen ? "#a970ff" : "rgba(138, 43, 226, 0.55)"}`,
background: isNowPickerOpen ? "rgba(138, 43, 226, 0.4)" : "rgba(138, 43, 226, 0.14)",
}}
>
<IconBox $color="#c084fc"><BiSlider /></IconBox>
<TextContent $size="10px">{i18n.t("newsWeather.Weather.pokaznyky")}</TextContent>
<SubText>{shownNowTilesCount}/{NOW_TILE_OPTIONS.length}</SubText>
</IndicatorCard>
)}
{showNowTile("weather") && (
<IndicatorCard aria-label={stripEmoji(card.current.iconPlaceholder)}>
<IconBox $size="32px" $lh="1"><WeatherIcon isDarkMode={isDarkMode} item={card.current} /></IconBox>
<TextContent $size="11px" $lh="1.2">
{stripEmoji(card.current.iconPlaceholder) || i18n.t("newsWeather.Weather.minlyvaKhmarnist")}
</TextContent>
</IndicatorCard>
)}

{/* Вологість — поруч із погодою (обидві низькі), а температура — в ряд із вітром (обидві високі) */}
{showNowTile("humidity") && (
<IndicatorCard aria-label={i18n.t("newsWeather.Weather.vidnosnaVolohist")}>
<IconBox $color="#a8d8ff">
<HumidityGlass humidity={card.current.humidity} />
</IconBox>
<TextContent $mt="10px">{i18n.t("newsWeather.Weather.volohist2")} {card.current.humidity ?? "—"}</TextContent>
</IndicatorCard>
)}

{showNowTile("temp") && (
<IndicatorCard aria-label={i18n.t("newsWeather.Weather.temperaturaVidchuvaietsiaIak")}>
<IconBox $color={parseFloat(card.current.temp) < 5 ? "#4da6ff" : parseFloat(card.current.temp) > 25 ? "#ff4d4d" : "#ffb36c"}>
<TempThermometer
temp={card.current.temp}
mercuryColor={parseFloat(card.current.temp) < 5 ? "#4da6ff" : parseFloat(card.current.temp) > 25 ? "#ff4d4d" : "#ff9d3b"}
/>
</IconBox>
<TextContent $mt="0px">
{formatTemp(card.current.temp)}
{tempSpreadLabel && (
// Похибка прогнозу: розбіжність моделей — сірим у дужках біля температури; які моделі — у підказці
<SpreadHint title={tempSpreadTitle}>
  ({tempSpreadLabel})
</SpreadHint>
)}
<SubText $size="9px">{i18n.t("newsWeather.Weather.vidchuvaietsia")} {formatTemp(card.current.feels_like)}</SubText>
{(() => {
// «Порівняно з учора»: різниця з учорашньою температурою о цій же годині
const diffC = getYesterdayDiff(card);
if (diffC === null) return null;
const diff = Math.round(units.temp === "F" ? diffC * 1.8 : diffC);
const key = diff === 0 ? "vsYesterdaySame" : diff > 0 ? "vsYesterdayWarmer" : "vsYesterdayColder";
return <SubText $size="9px" $weight="bold">{i18n.t(`newsWeather.Weather.${key}`, { n: Math.abs(diff) })}</SubText>;
})()}
</TextContent>
</IndicatorCard>
)}

{showNowTile("wind") && (
<IndicatorCard aria-label={i18n.t("newsWeather.Weather.viterNapriamokPoryvyM", { wind_speed: card.current.wind_speed, wind_direction_10m: card.current.wind_direction_10m, v2: getWindDirectionText(card.current.wind_direction_10m), wind_gusts_10m: card.current.wind_gusts_10m })}>
<IconBox $size="28px" $color="#00eeff" $rotate={Math.round((card.current.wind_direction_10m || 0) / 45) * 45 % 360} style={{ lineHeight: 1 }}><WindArrow size={26} /></IconBox>
<TextContent $mt="0px" $lh="1.15">
{nowLabel("shvydkistVitru", "viter")} {fmt.wind(card.current.windNum ?? card.current.wind_speed)}
<SubText title={`${getWindDirectionText(card.current.wind_direction_10m)} (${card.current.wind_direction_10m}°)`} style={{ whiteSpace: "nowrap" }}>{card.current.wind_direction_10m}° {getWindDirectionShort(card.current.wind_direction_10m)}</SubText>
<SubText $weight="bold" $opacity={0.9} style={{ color: isExtremeWind ? "#ff4d4d" : "inherit" }}>
{i18n.t("newsWeather.Weather.poryvy2")} {fmt.wind(card.current.wind_gusts_10m)}
</SubText>
</TextContent>
</IndicatorCard>
)}

{showNowTile("dew") && (
<Tooltip content={i18n.t("newsWeather.Weather.tochkaRosyTemperaturaPry")} isDarkMode={isDarkMode}>
<IndicatorCard aria-label={i18n.t("newsWeather.Weather.tochkaRosyTemperaturaPry")}>
<IconBox $color="#00ffcc"><GiGrassMushroom /></IconBox>
<TextContent>{i18n.t("newsWeather.Weather.tochkaRosy2")} {formatTemp(card.current.dew_point_2m)}</TextContent>
</IndicatorCard>
</Tooltip>
)}

{showNowTile("pressure") && (
<IndicatorCard aria-label={i18n.t("newsWeather.Weather.atmosfernyiTysk")} $pad="10px">
<IconBox $color={parseFloat(card.current.pressure) < 1000 ? "#4da6ff" : parseFloat(card.current.pressure) > 1020 ? "#ff4d4d" : "#ffb36c"}>
<PressureGauge pressure={card.current.pressure} />
</IconBox>
<TextContent>{nowLabel("atmosfernyiTysk2", "tysk")} {fmt.pressure(card.current.pressure)}</TextContent>
</IndicatorCard>
)}

{showNowTile("cloud") && (
<IndicatorCard aria-label={i18n.t("newsWeather.Weather.khmarnist")}>
<IconBox $color="#c3cfdc">
<CloudWithTrend cloudCover={card.current.cloud_cover} trend={getCloudTrend(card.current.cloud_cover, card.hourly)} />
</IconBox>
<TextContent $size="11px">{i18n.t("newsWeather.Weather.khmarnist4")} {card.current.cloud_cover}%</TextContent>
</IndicatorCard>
)}

{showNowTile("visibility") && (
<IndicatorCard aria-label={i18n.t("newsWeather.Weather.vydymist")} $pad="0px">
<IconBox 
$opacity={Math.min(1, Math.max(0.3, (card.current.visibility || 10000) / 10000))}
$color={(card.current.visibility || 10000) < 2000 ? "#ff4d4d" : "#9fb3c8"}
>
<VisibilityFog />
</IconBox>
<TextContent $size="10px">{i18n.t("newsWeather.Weather.vydymist4")} {card.current.visibility !== undefined ? fmt.visibility(card.current.visibility / 1000) : "—"}</TextContent>
</IndicatorCard>
)}

{showNowTile("uv") && (
<IndicatorCard aria-label={i18n.t("newsWeather.Weather.ufIndeksSoniachnaRadiatsiia")} $pad="10px">
<IconBox $color={(card.current.uv_index || 0) > 5 ? "#ff4d4d" : (card.current.uv_index || 0) > 2 ? "#ff9900" : "#ffd700"}>
<UvSun uv={card.current.uv_index} />
</IconBox>
<TextContent $size="10px">{i18n.t("newsWeather.Weather.ufIndeks3")} {card.current.uv_index ?? 0}</TextContent>
</IndicatorCard>
)}

{showNowTile("snow") && (
<Tooltip content={i18n.t("newsWeather.Weather.tovshchynaSnihovohoPokryvuSm")} isDarkMode={isDarkMode}>
<IndicatorCard aria-label={i18n.t("newsWeather.Weather.snihovyiPokryv")}>
<IconBox $color={getSnowStyle((card.current.snow_depth || 0) * 100).color} $opacity={getSnowStyle((card.current.snow_depth || 0) * 100).opacity}>
<FaSnowflake />
</IconBox>
<TextContent $size="10px">
{i18n.t("newsWeather.Weather.snih2")} {fmt.snow((card.current.snow_depth || 0) * 100)}
</TextContent>
</IndicatorCard>
</Tooltip>
)}

{showNowTile("soil") && (
<Tooltip content={i18n.t("newsWeather.Weather.temperaturaGruntu0Sm")} isDarkMode={isDarkMode}>
<IndicatorCard aria-label={i18n.t("newsWeather.Weather.zamerzanniaTaTemperaturaGruntu")}>
<IconBox $color={card.current.soil_temperature_0cm <= 0 ? "#4da6ff" : "#00cdff"}>
<GiIceCube />
</IconBox>
<TextContent $size="10px">
{i18n.t("newsWeather.Weather.grunt2")} {card.current.soil_temperature_0cm !== undefined ? formatTemp(card.current.soil_temperature_0cm) : "—"}
<SubText $size="9px">{i18n.t("newsWeather.Weather.riven0C2")} {card.current.freezing_level_height != null ? fmt.height(card.current.freezing_level_height) : "—"}</SubText>
</TextContent>
</IndicatorCard>
</Tooltip>
)}

{showNowTile("evap") && (
<Tooltip content={i18n.t("newsWeather.Weather.vyparovuvanniaEt0MmPokazuie")} isDarkMode={isDarkMode}>
<IndicatorCard aria-label={i18n.t("newsWeather.Weather.vyparovuvannia")}>
<IconBox $color={card.current.evapotranspiration > 3 ? "#ff9900" : "#00eeff"}>
<GiWaterRecycling />
</IconBox>
<TextContent $size="10px">
{i18n.t("newsWeather.Weather.vyparovuvannia2")} {fmt.precip(card.current.evapotranspiration ?? 0, 2)}
</TextContent>
</IndicatorCard>
</Tooltip>
)}
{showNowTile("holiday") && (
<HolidayTile day={astroToday} isDarkMode={isDarkMode} ui={{ IndicatorCard, IconBox, TextContent, SubText }} />
)}
<DailyTips
hourly={card.hourly}
current={card.current}
lat={card.lat}
lon={card.lon}
utcOffsetSeconds={card.utcOffsetSeconds}
isDarkMode={isDarkMode}
ui={{ IndicatorCard, IconBox, TextContent, SubText }}
hidden={hiddenNowTiles}
/>
</DesktopTwoRowIndicators>
      </CurrentWeatherBanne>
    </CurrentWeatherBanner>
  );
};

export default NowTab;
