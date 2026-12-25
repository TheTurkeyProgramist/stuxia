// Вкладка «Смарт-прогноз» картки погоди: прогноз за експертними правилами й народні прикмети.
// Окремий файл — довантажується, лише коли вкладку чи повний звіт відкривають.
import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";
import styled from "styled-components";
import { BiLineChart, BiCheck, BiChevronDown, BiLowVision } from "react-icons/bi";
import { generateRuleBasedForecast, badgeHas } from "../../utils/ruleBasedForecast";
import { getFolkSigns } from "../../utils/folkSigns";
import { localNowKey } from "../../utils/dailyTips";
import { dateLocale } from "../../utils/weatherText.js";
import { FaDroplet, FaCloudRain, FaUmbrella, FaShirt, FaCar, FaPersonWalking, FaHouse, FaLightbulb, FaGaugeHigh } from "react-icons/fa6";
import { PiThermometerFill } from "react-icons/pi";
import { BsThermometerSnow, BsMoonStarsFill, BsClockHistory } from "react-icons/bs";
import { BiWind } from "react-icons/bi";
import { MdHourglassEmpty } from "react-icons/md";
import { FaSnowflake, FaExclamationTriangle } from "react-icons/fa";
import { GiSunRadiations, GiIceCube, GiWheat } from "react-icons/gi";
import i18n from "../../i18n/i18n.js";
import ForecastReportModal from "../Modals/ForecastReportModal";

const AiSummaryBox = styled(motion.div)`
  /* Під тему: темна — чорний фон, світла — білий; рамка нейтральна */
  background: ${(props) => (props.$isDarkMode ? "rgba(0, 0, 0, 0.88)" : "rgba(255, 255, 255, 0.92)")};
  border: 2px solid ${(props) => (props.$isDarkMode ? "rgba(255, 255, 255, 0.15)" : "rgba(0, 0, 0, 0.12)")};
  padding: 8px;
  font-size: 15px;
  line-height: 1.6;
  color: ${(props) => (props.$isDarkMode ? "#efefff" : "#2a2a2a")};
  width: 100%;
  height: 497px;
  overflow-y: auto;
  box-sizing: border-box;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);

  /* Телефон: без власної прокрутки — прокручується вся вкладка */
  @media (max-width: 767px) {
    padding: 0 3px 3px;
    height: auto;
    overflow: visible;
  }
`;
/* Верхня панель «Смарт» */
const SmartTopBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid
    ${(props) => (props.$isDarkMode ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.1)")};
  @media (max-width: 767px) {
    margin-bottom: 10px;
    padding-top: 8px;
  }
`;
/* Кнопки «Скопіювати» / «Повний звіт»; «Повний звіт» лише на планшеті й комп'ютері */
const SmartTopActions = styled.div`
  display: flex;
  gap: 6px;
  @media (max-width: 767px) {
    .smart-full-report {
      display: none;
    }
  }
`;
/* Стрілка розгортання розділу «Смарт» на телефоні */
const RuleChevron = styled(BiChevronDown)`
  margin-left: auto;
  font-size: 18px;
  flex-shrink: 0;
  transition: transform 0.2s ease;
  transform: rotate(${(props) => (props.$open ? "180deg" : "0deg")});
`;
const RuleBadge = styled.span`
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 600;
  background: ${(props) => (props.$isDarkMode ? "rgba(0, 238, 255, 0.12)" : "rgba(0, 180, 220, 0.15)")};
  color: ${(props) => (props.$isDarkMode ? "#00eeff" : "#007a99")};
  border: 1px solid ${(props) => (props.$isDarkMode ? "rgba(0, 238, 255, 0.35)" : "rgba(0, 180, 220, 0.35)")};
`;
/* Колонка секцій смарт-прогнозу. На телефоні «розчиняється» (display: contents),
   і блоки йдуть одним списком; на планшеті/ПК — окремий стовпчик, де останній
   блок розтягується до низу, щоб обидві колонки закінчувались на одному рівні */
const RuleSectionsColumn = styled.div`
  display: contents;
  @media (min-width: 768px) {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    & > :last-child {
      flex: 1 1 auto;
    }
  }
`;
/* Список секцій смарт-прогнозу: телефон — одна колонка, планшет/ПК — дві явні
   колонки однакової висоти (без порожнечі під коротшою). Усе, що не колонка
   (заголовок із бейджами), — на всю ширину */
const RuleSectionsGrid = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
  @media (min-width: 768px) {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    align-items: stretch;
    gap: 6px;
    & > :not(${RuleSectionsColumn}) {
      grid-column: 1 / -1;
    }
  }
`;
const RuleSectionCard = styled.div`
  background: ${(props) =>
    props.$isDarkMode ? "rgba(255, 255, 255, 0.06)" : "rgba(245, 248, 252, 0.85)"};
  border: 1px solid ${(props) =>
    props.$isDarkMode ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)"};
  border-left: 3.5px solid ${(props) => props.$accent || "#00eeff"};
  border-radius: 8px;
  padding: 7px 9px;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
  @media (max-width: 767px) {
    padding: 6px 8px;
    margin-bottom: 0;
    /* На телефоні зберігаємо початковий порядок блоків */
    order: ${(props) => (props.$mobileLast ? 1 : 0)};
  }
`;
const RuleSectionHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  color: ${(props) => (props.$isDarkMode ? "#fff" : "#111")};
  @media (max-width: 767px) {
    font-size: 12px;
    line-height: 1.25;
    gap: 8px;
    user-select: none;
    /* Іконка розділу більша, текст компактніший */
    & > svg:first-child {
      font-size: 20px !important;
      flex-shrink: 0;
    }
  }
`;
const RuleSectionBody = styled.div`
  font-size: 12px;
  line-height: 1.5;
  color: ${(props) => (props.$isDarkMode ? "#ddd" : "#333")};
  white-space: pre-line;
  @media (max-width: 767px) {
    font-size: 12px;
    line-height: 1.4;
  }
`;

const RuleBadges = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 8px;
`;
const TipRow = styled.div`
  display: flex;
  gap: 6px;
  align-items: flex-start;
`;
const TipRowSpaced = styled.div`
  display: flex;
  gap: 6px;
  align-items: flex-start;
  margin-top: 4px;
`;
const TipLabel = styled.div`
  font-size: 10px;
  font-weight: 700;
  opacity: 0.65;
  text-transform: uppercase;
  letter-spacing: 0.03em;
`;
const PendingNote = styled.div`
  display: flex;
  gap: 6px;
  align-items: flex-start;
  margin-top: 2px;
  font-size: 11px;
`;
const IntroNote = styled.div`
  margin-top: 8px;
  font-size: 10px;
  opacity: 0.6;
`;

const SmartForecastTab = ({
  card,
  unit,
  fmt,
  isDarkMode,
  isNarrowScreen,
  forecastTimeString,
  openSections,
  setOpenSections,
  onOpenReport,
}) => {
  const [copiedForecast, setCopiedForecast] = useState(false);
  const isRuleSectionOpen = (key) => !isNarrowScreen || openSections.includes(key);
  const toggleRuleSection = (key) =>
    setOpenSections((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  const ruleHeaderProps = (key) =>
    isNarrowScreen
      ? {
          role: "button",
          tabIndex: 0,
          "aria-expanded": isRuleSectionOpen(key),
          onClick: () => toggleRuleSection(key),
          onKeyDown: (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              toggleRuleSection(key);
            }
          },
          style: { cursor: "pointer" },
        }
      : {};
  const renderRuleChevron = (key) =>
    isNarrowScreen ? <RuleChevron $open={isRuleSectionOpen(key)} /> : null;
  const ruleForecast = useMemo(() => {
    return generateRuleBasedForecast(card, { unit, currentTimeString: forecastTimeString });
  }, [card, unit, forecastTimeString]);

  // Народні прикмети: «сьогодні так → завтра так» + звірка з моделями.
  // Час — місцевий для міста картки, оновлюється разом із forecastTimeString
  const folkSigns = useMemo(
    () => getFolkSigns(card, localNowKey(card?.utcOffsetSeconds)),
    [card, forecastTimeString],
  );
  const folkDetailText = (detail) => {
    if (!detail) return "";
    const ft = (k, o) => i18n.t(`newsWeather.folkSigns.${k}`, o);
    if (detail.kind === "temp") {
      const v = Math.round((unit === "F" ? detail.delta * 1.8 : detail.delta) * 10) / 10;
      const label = unit === "F" ? "°F" : unit === "K" ? " K" : "°C";
      return ft("detail_temp", { delta: `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}${label}` });
    }
    if (detail.kind === "precip") return ft("detail_precip", { mm: fmt.precip(detail.mm), prob: detail.prob });
    if (detail.kind === "snow") return ft("detail_snow", { n: detail.n });
    if (detail.kind === "range") return ft("detail_range", { min: fmt.temp(detail.min), max: fmt.temp(detail.max) });
    if (detail.kind === "storm") return ft("detail_storm", { n: detail.n, gust: fmt.wind(detail.gust) });
    if (detail.kind === "cloud") return ft("detail_cloud", { c: detail.c });
    if (detail.kind === "compare") {
      const date = new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "long", timeZone: "UTC" }).format(
        new Date(`${detail.date}T12:00:00Z`),
      );
      return ft("detail_compare", {
        date,
        desc: detail.desc,
        max: detail.max === null ? "—" : fmt.temp(detail.max),
        min: detail.min === null ? "—" : fmt.temp(detail.min),
      });
    }
    return "";
  };

  return (
    <AiSummaryBox $isDarkMode={isDarkMode} layout>
      <SmartTopBar $isDarkMode={isDarkMode}>
        <div
          style={{ display: "flex", gap: "6px", alignItems: "center", fontSize: "12px", fontWeight: 700, color: isDarkMode ? "#00eeff" : "#0066aa" }}
          title={i18n.t("newsWeather.Weather.analizNaBaziUmov")}
        >
          <BiLineChart style={{ fontSize: "14px" }} />
          <span>{i18n.t("newsWeather.Weather.systemniPovidomlennia")}</span>
        </div>

        <SmartTopActions>
            <button
              onClick={() => {
                if (ruleForecast?.fullText) {
                  navigator.clipboard?.writeText(ruleForecast.fullText);
                  setCopiedForecast(true);
                  setTimeout(() => setCopiedForecast(false), 2000);
                }
              }}
              style={{
                background: copiedForecast
                  ? "rgba(0, 255, 150, 0.25)"
                  : isDarkMode
                    ? "rgba(255, 255, 255, 0.1)"
                    : "rgba(0, 0, 0, 0.08)",
                border: copiedForecast
                  ? "1px solid #00ff96"
                  : isDarkMode
                    ? "1px solid rgba(255, 255, 255, 0.2)"
                    : "1px solid rgba(0, 0, 0, 0.15)",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: 600,
                fontSize: "11px",
                color: copiedForecast
                  ? "#00ff96"
                  : isDarkMode
                    ? "#fff"
                    : "#222",
                padding: "4px 8px",
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                transition: "all 0.2s",
              }}
              title={i18n.t("newsWeather.Weather.skopiiuvatyTekstProhnozu")}
            >
              <BiCheck style={{ fontSize: "14px" }} />
              <span>{copiedForecast ? i18n.t("newsWeather.Weather.skopiiovano") : i18n.t("newsWeather.Weather.skopiiuvaty")}</span>
            </button>
            <button
              className="smart-full-report"
              onClick={onOpenReport}
              style={{
                background: "rgba(0, 238, 255, 0.15)",
                border: "1px solid rgba(0, 238, 255, 0.5)",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: 600,
                fontSize: "11px",
                color: isDarkMode ? "#00eeff" : "#007a99",
                padding: "4px 8px",
                transition: "all 0.2s",
              }}
            >
              {i18n.t("newsWeather.Weather.povnyiZvit")}
            </button>
          </SmartTopActions>
      </SmartTopBar>

      {/* Експертні правила без ШІ */}
        <RuleSectionsGrid>
          {/* Головний статус та бейджі збігів */}
          <div>
            <div
              style={{
                fontSize: "14px",
                fontWeight: 800,
                color: isDarkMode ? "#00eeff" : "#0066aa",
                marginBottom: "6px",
              }}
            >
              {ruleForecast?.headline}
            </div>
            {ruleForecast?.allBadges && ruleForecast.allBadges.length > 0 && (
              <RuleBadges>
                {ruleForecast.allBadges.map((badge, bIdx) => (
                  <RuleBadge key={bIdx} $isDarkMode={isDarkMode}>
                    {badgeHas(badge, "rain") && <FaCloudRain style={{ marginRight: "4px" }} />}
                    {badgeHas(badge, "wind") && <BiWind style={{ marginRight: "4px" }} />}
                    {badgeHas(badge, "rise") && <BiLineChart style={{ marginRight: "4px" }} />}
                    {badgeHas(badge, "drop") && <BsThermometerSnow style={{ marginRight: "4px" }} />}
                    {badgeHas(badge, "night") && (
                      <BsMoonStarsFill style={{ marginRight: "4px" }} />
                    )}
                    <span>{badge}</span>
                  </RuleBadge>
                ))}
              </RuleBadges>
            )}
          </div>

          {/* Ліва колонка */}
          <RuleSectionsColumn>
          {/* 1. Блок: Добовий хід (день / ніч) */}
          <RuleSectionCard $isDarkMode={isDarkMode} $accent="#ffb300">
            <RuleSectionHeader $isDarkMode={isDarkMode} {...ruleHeaderProps("dayNight")}>
              <BsMoonStarsFill style={{ color: "#facc15", fontSize: "14px" }} />
              <span>{i18n.t("newsWeather.Weather.dobovyiKontrastDenVs")}</span>
              {renderRuleChevron("dayNight")}
            </RuleSectionHeader>
            {isRuleSectionOpen("dayNight") && (
              <RuleSectionBody $isDarkMode={isDarkMode}>
                {ruleForecast?.dayNight?.message}
              </RuleSectionBody>
            )}
          </RuleSectionCard>

          {/* 2. Блок: Погодинні події, опади у 2-й половині дня, пік тепла */}
          <RuleSectionCard $isDarkMode={isDarkMode} $accent="#00bfff">
            <RuleSectionHeader $isDarkMode={isDarkMode} {...ruleHeaderProps("hourly")}>
              <BsClockHistory style={{ color: "#00bfff", fontSize: "14px" }} />
              <span>{i18n.t("newsWeather.Weather.dynamikaDobyOpadyPik")}</span>
              {renderRuleChevron("hourly")}
            </RuleSectionHeader>
            {isRuleSectionOpen("hourly") && (
            <RuleSectionBody $isDarkMode={isDarkMode}>
              <TipRow>
                <FaCloudRain style={{ color: "#38bdf8", fontSize: "14px", flexShrink: 0, marginTop: "2px" }} />
                <span>{ruleForecast?.hourlyData?.rainWindowText}</span>
              </TipRow>
              <TipRowSpaced>
                <PiThermometerFill style={{ color: "#f97316", fontSize: "14px", flexShrink: 0, marginTop: "2px" }} />
                <span>{ruleForecast?.hourlyData?.peakTempText}</span>
              </TipRowSpaced>
              <TipRowSpaced>
                <BiWind style={{ color: "#00eeff", fontSize: "14px", flexShrink: 0, marginTop: "2px" }} />
                <span>{ruleForecast?.hourlyData?.windTrendText}</span>
              </TipRowSpaced>
            </RuleSectionBody>
            )}
          </RuleSectionCard>

          {/* 5. Блок: Атмосфера та самопочуття */}
          {ruleForecast?.atmosphereNotes && ruleForecast.atmosphereNotes.length > 0 && (
            <RuleSectionCard $isDarkMode={isDarkMode} $accent="#ec4899" $mobileLast>
              <RuleSectionHeader $isDarkMode={isDarkMode} {...ruleHeaderProps("atmosphere")}>
                <FaGaugeHigh style={{ color: "#ec4899", fontSize: "14px" }} />
                <span>{i18n.t("newsWeather.Weather.atmosfernyiTyskTaFaktory")}</span>
                {renderRuleChevron("atmosphere")}
              </RuleSectionHeader>
              {isRuleSectionOpen("atmosphere") && (
              <RuleSectionBody $isDarkMode={isDarkMode}>
                {ruleForecast.atmosphereNotes.map((note, nIdx) => (
                  <div
                    key={nIdx}
                    style={{
                      display: "flex",
                      gap: "8px",
                      alignItems: "flex-start",
                      marginTop: nIdx > 0 ? "4px" : 0,
                    }}
                  >
                    {(note.type === "pressure_low" || note.type === "pressure_high") && (
                      <FaGaugeHigh style={{ color: "#ec4899", fontSize: "14px", flexShrink: 0, marginTop: "2px" }} />
                    )}
                    {note.type === "humidity" && (
                      <FaDroplet style={{ color: "#38bdf8", fontSize: "14px", flexShrink: 0, marginTop: "2px" }} />
                    )}
                    {note.type === "uvi" && (
                      <GiSunRadiations style={{ color: "#eab308", fontSize: "14px", flexShrink: 0, marginTop: "2px" }} />
                    )}
                    <div>
                      <strong>{note.title}:</strong> {note.text}
                    </div>
                  </div>
                ))}
              </RuleSectionBody>
              )}
            </RuleSectionCard>
          )}
          {/* 5. Блок: Народні прикмети зі звіркою з моделями — у лівій колонці, де під «Динамікою доби» було порожньо */}
          <RuleSectionCard $isDarkMode={isDarkMode} $accent="#d97706">
            <RuleSectionHeader $isDarkMode={isDarkMode} {...ruleHeaderProps("folk")}>
              <GiWheat style={{ color: "#d97706", fontSize: "14px" }} />
              <span>{i18n.t("newsWeather.folkSigns.title")}</span>
              {renderRuleChevron("folk")}
            </RuleSectionHeader>
            {isRuleSectionOpen("folk") && (
              <RuleSectionBody $isDarkMode={isDarkMode} style={{ whiteSpace: "normal" }}>
                {[...folkSigns.calendar, ...folkSigns.weather].length === 0 ? (
                  <div style={{ opacity: 0.85 }}>
                    {i18n.t("newsWeather.folkSigns.none", { n: folkSigns.checked })}
                  </div>
                ) : (
                  [...folkSigns.calendar, ...folkSigns.weather].map((sign, sIdx) => {
                    const color = {
                      agree: "#10b981",
                      disagree: "#ef4444",
                      neutral: isDarkMode ? "#9ca3af" : "#6b7280",
                      far: "#a78bfa",
                    }[sign.verdict];
                    const detail = folkDetailText(sign.detail);
                    const label =
                      sign.type === "calendar"
                        ? i18n.t("newsWeather.folkSigns.calendarLabel", {
                            date: new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "long", timeZone: "UTC" }).format(
                              new Date(`${folkSigns.today}T12:00:00Z`),
                            ),
                          })
                        : i18n.t("newsWeather.folkSigns.weatherLabel");
                    return (
                      <div key={sign.id} style={{ marginTop: sIdx > 0 ? "8px" : 0 }}>
                        <TipLabel>
                          {label}
                        </TipLabel>
                        <div style={{ fontStyle: "italic" }}>
                          «{i18n.t(`newsWeather.folkSigns.${sign.type === "calendar" ? "c" : "s"}_${sign.id}`)}»
                        </div>
                        <PendingNote>
                          <span style={{ color, fontWeight: 700, flexShrink: 0 }}>
                            {sign.verdict === "agree" ? "✓" : sign.verdict === "disagree" ? "✗" : sign.verdict === "far" ? <MdHourglassEmpty aria-hidden="true" style={{ verticalAlign: "-2px" }} /> : "≈"}
                          </span>
                          <span>
                            <strong style={{ color }}>{i18n.t(`newsWeather.folkSigns.verdict_${sign.verdict}`)}</strong>
                            {detail ? ` · ${detail}` : ""}
                          </span>
                        </PendingNote>
                      </div>
                    );
                  })
                )}
                <IntroNote>
                  {i18n.t("newsWeather.folkSigns.intro")}
                </IntroNote>
              </RuleSectionBody>
            )}
          </RuleSectionCard>
          </RuleSectionsColumn>

          {/* Права колонка */}
          <RuleSectionsColumn>
          {/* 3. Блок: Тижневий тренд (різкий підйом або спад) */}
          <RuleSectionCard $isDarkMode={isDarkMode} $accent="#a855f7">
            <RuleSectionHeader $isDarkMode={isDarkMode} {...ruleHeaderProps("weekly")}>
              <BiLineChart style={{ color: "#a855f7", fontSize: "14px" }} />
              <span>{i18n.t("newsWeather.Weather.tyzhnevyiTrendTaDynamika")}</span>
              {renderRuleChevron("weekly")}
            </RuleSectionHeader>
            {isRuleSectionOpen("weekly") && (
              <RuleSectionBody $isDarkMode={isDarkMode}>
                <div>{ruleForecast?.weeklyData?.trendText}</div>
                <div style={{ marginTop: "4px", opacity: 0.9 }}>
                  {ruleForecast?.weeklyData?.weekSummaryText}
                </div>
              </RuleSectionBody>
            )}
          </RuleSectionCard>

          {/* 4. Блок: Рекомендації та гардероб */}
          {ruleForecast?.lifestyleAdvice && ruleForecast.lifestyleAdvice.length > 0 && (
            <RuleSectionCard $isDarkMode={isDarkMode} $accent="#10b981">
              <RuleSectionHeader $isDarkMode={isDarkMode} {...ruleHeaderProps("advice")}>
                <FaLightbulb style={{ color: "#10b981", fontSize: "14px" }} />
                <span>{i18n.t("newsWeather.Weather.poradyTaHarderob")}</span>
                {renderRuleChevron("advice")}
              </RuleSectionHeader>
              {isRuleSectionOpen("advice") && (
              <RuleSectionBody $isDarkMode={isDarkMode}>
                {ruleForecast.lifestyleAdvice.map((adv, aIdx) => {
                  if (adv.type === "wind_warning") {
                    return (
                      <div
                        key={aIdx}
                        style={{
                          display: "flex",
                          gap: "8px",
                          alignItems: "flex-start",
                          background: isDarkMode ? "rgba(255, 179, 0, 0.15)" : "rgba(255, 179, 0, 0.12)",
                          border: "1px solid rgba(255, 179, 0, 0.45)",
                          borderRadius: "8px",
                          padding: "8px 10px",
                          marginTop: aIdx > 0 ? "5px" : 0,
                        }}
                      >
                        <FaExclamationTriangle
                          style={{ color: "#ffb300", fontSize: "16px", flexShrink: 0, marginTop: "2px" }}
                        />
                        <div style={{ fontSize: "12px", lineHeight: "1.5" }}>
                          <strong style={{ color: isDarkMode ? "#ffd166" : "#b45309" }}>{adv.title}</strong>{" "}
                          <span>{adv.text}</span>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={aIdx}
                      style={{
                        display: "flex",
                        gap: "8px",
                        alignItems: "flex-start",
                        marginTop: aIdx > 0 ? "4px" : 0,
                      }}
                    >
                      {adv.type === "cloth" && (
                        <FaShirt style={{ color: "#10b981", fontSize: "14px", flexShrink: 0, marginTop: "2px" }} />
                      )}
                      {adv.type === "umbrella" && (
                        <FaUmbrella style={{ color: "#00bfff", fontSize: "14px", flexShrink: 0, marginTop: "2px" }} />
                      )}
                      {adv.type === "car" && (
                        <FaCar style={{ color: "#f59e0b", fontSize: "14px", flexShrink: 0, marginTop: "2px" }} />
                      )}
                      {adv.type === "sport" && (
                        <FaPersonWalking style={{ color: "#10b981", fontSize: "14px", flexShrink: 0, marginTop: "2px" }} />
                      )}
                      {adv.type === "home" && (
                        <FaHouse style={{ color: "#a3a3a3", fontSize: "14px", flexShrink: 0, marginTop: "2px" }} />
                      )}
                      {adv.type === "ice" && (
                        <GiIceCube style={{ color: "#7dd3fc", fontSize: "14px", flexShrink: 0, marginTop: "2px" }} />
                      )}
                      {adv.type === "snow" && (
                        <FaSnowflake style={{ color: "#80d4ff", fontSize: "14px", flexShrink: 0, marginTop: "2px" }} />
                      )}
                      {adv.type === "frost" && (
                        <BsThermometerSnow style={{ color: "#4da6ff", fontSize: "14px", flexShrink: 0, marginTop: "2px" }} />
                      )}
                      {adv.type === "fog" && (
                        <BiLowVision style={{ color: "#9fb3c8", fontSize: "14px", flexShrink: 0, marginTop: "2px" }} />
                      )}
                      <div>
                        <strong>{adv.title}:</strong> {adv.text}
                      </div>
                    </div>
                  );
                })}
              </RuleSectionBody>
              )}
            </RuleSectionCard>
          )}

          </RuleSectionsColumn>
        </RuleSectionsGrid>
    </AiSummaryBox>
  );
};

/** Повний звіт Смарт-прогнозу: той самий прогноз, що й у вкладці. */
export const SmartReport = ({ card, unit, forecastTimeString, ...modalProps }) => {
  const ruleForecast = useMemo(
    () => generateRuleBasedForecast(card, { unit, currentTimeString: forecastTimeString }),
    [card, unit, forecastTimeString],
  );
  return <ForecastReportModal ruleForecast={ruleForecast} forecastTimeString={forecastTimeString} {...modalProps} />;
};

export default SmartForecastTab;
