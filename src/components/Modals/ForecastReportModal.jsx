import React, { useState } from "react";
import { createPortal } from "react-dom";
import { BiLineChart, BiCheck, BiX, BiCurrentLocation, BiWind } from "react-icons/bi";
import { FaClock, FaCloudRain, FaCalendarDays, FaCloud, FaGauge, FaLightbulb } from "react-icons/fa6";
import { FaSun, FaExclamationTriangle } from "react-icons/fa";
import { PiThermometerFill } from "react-icons/pi";
import { BsThermometerSun, BsClockHistory } from "react-icons/bs";
import { REPORT_ICONS, REPORT_COLORS, ReportSection, ReportLine } from "../Weather/ForecastReport.jsx";

import i18n from "../../i18n/i18n.js";
import styled from "styled-components";
import { Row6 } from "../shared/Layout.jsx";
const ReportBackdrop = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.75);
  backdrop-filter: blur(4px);
  z-index: 3000;
  display: flex;
  justify-content: center;
  align-items: center;
`;
const ReportHead = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
`;
const ReportBody = styled.div`
  white-space: normal;
  display: flex;
  flex-direction: column;
  gap: 16px;
`;
const ReportMeta = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px 20px;
  opacity: 0.85;
`;

// Повний звіт смарт-прогнозу (експертні правила)
const ForecastReportModal = ({ ruleForecast, forecastTimeString, isDarkMode, onClose }) => {
  const [copied, setCopied] = useState(false);
  const accent = "#00eeff";

  const copyText = () => {
    if (!ruleForecast?.fullText) return;
    navigator.clipboard?.writeText(ruleForecast.fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return createPortal(
    <ReportBackdrop
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={i18n.t("modals.ForecastReportModal.povnyiZvitProhnozu")}
        style={{
          background: isDarkMode ? "#0b0b0b" : "#fff",
          border: "1px solid rgba(0,238,255,0.6)",
          borderRadius: "12px",
          padding: "20px",
          width: "95%",
          maxWidth: "95vw",
          maxHeight: "92vh",
          overflowY: "auto",
          color: isDarkMode ? "#efefff" : "#222",
          fontSize: "14px",
          lineHeight: 1.6,
          whiteSpace: "pre-line",
          boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <ReportHead>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              fontWeight: 800,
              color: accent,
              fontSize: "14px",
              letterSpacing: "1px",
            }}
          >
            <BiLineChart size={22} />
            {i18n.t("modals.ForecastReportModal.smartProhnozOflainPravyla")}
          </span>
          <Row6>
            <button
                onClick={copyText}
                title={i18n.t("modals.ForecastReportModal.skopiiuvatyTekstProhnozu")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  background: copied ? "rgba(0,255,150,0.2)" : "rgba(0,238,255,0.12)",
                  border: `1px solid ${copied ? "#00ff96" : "rgba(0,238,255,0.5)"}`,
                  color: copied ? "#00ff96" : "#00eeff",
                  borderRadius: "6px",
                  padding: "4px 8px",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <BiCheck size={16} />
                {copied ? i18n.t("modals.ForecastReportModal.skopiiovano") : i18n.t("modals.ForecastReportModal.skopiiuvaty")}
              </button>
            <button
              onClick={onClose}
              aria-label={i18n.t("modals.ForecastReportModal.zakryty")}
              style={{
                background: "none",
                border: "none",
                color: accent,
                cursor: "pointer",
                display: "inline-flex",
                padding: "2px",
              }}
            >
              <BiX size={30} />
            </button>
          </Row6>
        </ReportHead>
        {ruleForecast ? (
            <ReportBody>
              <ReportMeta>
                <ReportLine icon={<BiCurrentLocation />} color="#00eeff">{i18n.t("modals.ForecastReportModal.prohnozDlia")} {ruleForecast.locationNameGenitive || ruleForecast.locationName}</ReportLine>
                <ReportLine icon={<FaClock />} color="#aaa">{i18n.t("modals.ForecastReportModal.chas")} {forecastTimeString || i18n.t("modals.ForecastReportModal.zaraz")}</ReportLine>
              </ReportMeta>

              <ReportSection title={i18n.t("modals.ForecastReportModal.dobovyiBalans")} icon={<FaSun />} color="#ffb36c">
                <ReportLine icon={<PiThermometerFill />} color="#ffb36c">{ruleForecast.dayNight?.message}</ReportLine>
              </ReportSection>

              <ReportSection title={i18n.t("modals.ForecastReportModal.pohodynniZminy")} icon={<BsClockHistory />} color="#00b7ff">
                <ReportLine icon={<FaCloudRain />} color="#14b8a6">{ruleForecast.hourlyData?.rainWindowText}</ReportLine>
                <ReportLine icon={<BsThermometerSun />} color="#ff9d3b">{ruleForecast.hourlyData?.peakTempText}</ReportLine>
                <ReportLine icon={<BiWind />} color="#00b7ff">{ruleForecast.hourlyData?.windTrendText}</ReportLine>
              </ReportSection>

              <ReportSection title={i18n.t("modals.ForecastReportModal.tyzhnevyiTrend")} icon={<FaCalendarDays />} color="#b362ff">
                <ReportLine icon={<BiLineChart />} color="#b362ff">{ruleForecast.weeklyData?.trendText}</ReportLine>
                <ReportLine icon={<FaCloud />} color="#aaa">{ruleForecast.weeklyData?.weekSummaryText}</ReportLine>
              </ReportSection>

              {ruleForecast.atmosphereNotes?.length > 0 && (
                <ReportSection title={i18n.t("modals.ForecastReportModal.atmosferniFaktory")} icon={<FaGauge />} color="#4da6ff">
                  {ruleForecast.atmosphereNotes.map((n, i) => (
                    <ReportLine key={i} icon={REPORT_ICONS[n.type] || <FaExclamationTriangle />} color={REPORT_COLORS[n.type] || "#4da6ff"}>
                      <b>{n.title}:</b> {n.text}
                    </ReportLine>
                  ))}
                </ReportSection>
              )}

              {ruleForecast.lifestyleAdvice?.length > 0 && (
                <ReportSection title={i18n.t("modals.ForecastReportModal.rekomendatsiiTaHarderob")} icon={<FaLightbulb />} color="#4ade80">
                  {ruleForecast.lifestyleAdvice.map((a, i) => (
                    <ReportLine key={i} icon={REPORT_ICONS[a.type] || <FaLightbulb />} color={REPORT_COLORS[a.type] || "#4ade80"}>
                      <b>{a.title}</b> {a.text}
                    </ReportLine>
                  ))}
                </ReportSection>
              )}
            </ReportBody>
          ) : i18n.t("modals.ForecastReportModal.daniFormuiutsia")}
      </div>
    </ReportBackdrop>,
    document.body
  );
};

export default ForecastReportModal;
