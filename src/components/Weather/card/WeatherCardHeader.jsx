import { Suspense } from "react";
import { BiCog, BiVolumeFull, BiStopCircle, BiShareAlt } from "react-icons/bi";
import MiniWeatherButton from "../../DesktopWidget/MiniWeatherButton";
import { MdClose } from "react-icons/md";
import { Tooltip } from "../../Tooltip/Tooltip";
import i18n from "../../../i18n/i18n.js";
import {
  CardHeader, HeaderDetails, CardHeaderRight, ActionButtons, ActionLabel,
} from "./styles/cardLayoutStyles.js";
import { LocationHint } from "./LocationHint.jsx";
import { WeatherTurkey } from "./lazyCardParts.js";
import { SettingsIconSwap } from "./styles/settingsMenuStyles.js";
import CardTitle from "./CardTitle.jsx";
import SettingsMenu from "./settings/SettingsMenu.jsx";

// Шапка картки: назва, індик, кнопки й меню ⚙
const WeatherCardHeader = ({
  nowTiles, tabAutoplayState, card, isDarkMode, isEditing, newName, handleRenameSubmit, index,
  shortNames, isNarrowScreen, isCapturing, toggleHeaderCollapsed, headerCompact, turkeyRef,
  isVoiceBeta, isSpeaking, handleSpeakForecast, unit, openShare, isDropdownOpen, isDropdownClosing,
  menuTab, isAiAttached, isSimpleView, handleGpsToggle, isLocationEnabled, gpsColor, totalCards,
  carouselArrowsOn, carouselNumbersOn, cardAlertsOn, toggleCardAlerts, isMorningCard, morningPrefs,
  setNewName, setIsEditing, registerRef, handleCloseDropdown, setIsDropdownOpen, setMenuTab,
  setIsUnitsModalOpen, units, setIsBgModalOpen, handleDeleteCard, setStyleModalChart,
  setIsCustomDatesModalOpen,
}) => {
  return (
    <CardHeader
      $isMain={card.isMain}
      style={{
        position: "relative",
        zIndex: 300,
        background: isDarkMode ? "#040404" : "rgb(246, 246, 246)",
      }}
    >
      {/* Назва може стискатись і переноситись — індик і «Опції» праворуч завжди вміщаються */}
      <div style={{ flex: "1 1 0%", minWidth: 0 }}>
        {/* Назва + шеврон «Згорнути/Розгорнути» (телефон) в одному рядку — праворуч лишається місце індику */}
        <CardTitle
          isEditing={isEditing}
          newName={newName}
          isDarkMode={isDarkMode}
          handleRenameSubmit={handleRenameSubmit}
          index={index}
          card={card}
          shortNames={shortNames}
          isNarrowScreen={isNarrowScreen}
          isCapturing={isCapturing}
          toggleHeaderCollapsed={toggleHeaderCollapsed}
          headerCompact={headerCompact}
          setNewName={setNewName}
          setIsEditing={setIsEditing}
        />
        <HeaderDetails $hidden={headerCompact} aria-hidden={headerCompact}>
          <div>
            {card.isMain && card.isFallbackLocation && <LocationHint isDarkMode={isDarkMode} />}
            <p style={{ fontSize: "10px", whiteSpace: "nowrap", color: isDarkMode ? "rgba(255, 255, 255, 0.7)" : "#555" }}>
              {/* Широта й довгота завжди в один ряд */}
              {/* У перекладі «Довгота» починається з коми — переносимо кому в кінець першого шматка */}
              <span>{i18n.t("newsWeather.Weather.shyrota")} {card.lat?.toFixed(2)},</span>{" "}
              <span>{i18n.t("newsWeather.Weather.dovhota").replace(/^\s*,\s*/, "")} {card.lon?.toFixed(2)}</span>
            </p>
          </div>
        </HeaderDetails>
      </div>
      <CardHeaderRight>
        {/* Згорнута шапка: індик лише схований (не знятий) — його бере картинка «Поділитися» */}
        {card.current && (
          <div
            ref={turkeyRef}
            aria-hidden={headerCompact || undefined}
            style={{
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              // Плавно в обидва боки: ширина й прозорість замість display: none
              width: headerCompact ? 0 : isNarrowScreen ? 36 : 46,
              height: headerCompact ? 0 : isNarrowScreen ? 36 : 46,
              opacity: headerCompact ? 0 : 1,
              overflow: "hidden",
              transition: "width 0.28s ease, height 0.28s ease, opacity 0.2s ease",
            }}
          >
            <Suspense fallback={null}>
              <WeatherTurkey item={card.current} isDarkMode={isDarkMode} size={isNarrowScreen ? 36 : 46} />
            </Suspense>
          </div>
        )}
        <ActionButtons $isDarkMode={isDarkMode} $compact={headerCompact} style={{ position: "relative", zIndex: 2 }}>
          {isVoiceBeta && (
            <Tooltip content={isSpeaking ? i18n.t("newsWeather.Weather.zupynytyOzvuchennia") : i18n.t("newsWeather.Weather.ozvuchytyProhnozBeta")} isDarkMode={isDarkMode}>
              <button
                type="button"
                onClick={handleSpeakForecast}
                aria-label={isSpeaking ? i18n.t("newsWeather.Weather.zupynytyOzvuchennia") : i18n.t("newsWeather.Weather.ozvuchytyProhnoz")}
                aria-pressed={isSpeaking}
                style={{
                  fontSize: "21px",
                  ...(isSpeaking && { color: "#facc15" }),
                }}
              >
                {isSpeaking ? <BiStopCircle /> : <BiVolumeFull />}
              </button>
            </Tooltip>
          )}
          {card.current && (
            <MiniWeatherButton
              lat={card.lat}
              lon={card.lon}
              name={card.locationName}
              unit={unit}
              isDarkMode={isDarkMode}
            />
          )}
          {card.current && (
            <button
              type="button"
              className="phone-share"
              onClick={openShare}
              aria-label={i18n.t("newsWeather.ShareCompare.menuShare")}
            >
              <BiShareAlt aria-hidden="true" style={{ fontSize: "21px" }} />
              <ActionLabel aria-hidden="true">{i18n.t("newsWeather.ShareCompare.share")}</ActionLabel>
            </button>
          )}
          <Tooltip content={i18n.t("newsWeather.Weather.nalashtuvanniaKartky")} isDarkMode={isDarkMode}>
          <button
            ref={(el) => { if (card.isMain && registerRef) registerRef('weatherGear', el); }}
            onClick={() => {
              window.dispatchEvent(new CustomEvent('domino-weather-gear-clicked'));
              if (isDropdownOpen) handleCloseDropdown();
              else setIsDropdownOpen(true);
            }}
            aria-label={i18n.t("newsWeather.Weather.nalashtuvanniaKartky")}
            aria-expanded={isDropdownOpen && !isDropdownClosing}
          >
            <SettingsIconSwap $open={isDropdownOpen && !isDropdownClosing}>
              <BiCog />
              <MdClose />
            </SettingsIconSwap>
            <ActionLabel aria-hidden="true">{i18n.t("ui.Header.parametry")}</ActionLabel>
          </button>
          </Tooltip>
        </ActionButtons>
      </CardHeaderRight>
      {(isDropdownOpen || isDropdownClosing) && (
        <SettingsMenu
          nowTiles={nowTiles}
          tabAutoplayState={tabAutoplayState}
          isDarkMode={isDarkMode}
          isDropdownClosing={isDropdownClosing}
          menuTab={menuTab}
          isAiAttached={isAiAttached}
          isSimpleView={isSimpleView}
          isEditing={isEditing}
          card={card}
          handleGpsToggle={handleGpsToggle}
          isLocationEnabled={isLocationEnabled}
          gpsColor={gpsColor}
          totalCards={totalCards}
          isNarrowScreen={isNarrowScreen}
          carouselArrowsOn={carouselArrowsOn}
          carouselNumbersOn={carouselNumbersOn}
          cardAlertsOn={cardAlertsOn}
          toggleCardAlerts={toggleCardAlerts}
          isMorningCard={isMorningCard}
          morningPrefs={morningPrefs}
          setMenuTab={setMenuTab}
          setIsUnitsModalOpen={setIsUnitsModalOpen}
          units={units}
          handleCloseDropdown={handleCloseDropdown}
          setIsBgModalOpen={setIsBgModalOpen}
          setIsEditing={setIsEditing}
          handleDeleteCard={handleDeleteCard}
          setStyleModalChart={setStyleModalChart}
          setIsCustomDatesModalOpen={setIsCustomDatesModalOpen}
        />
        )}
    </CardHeader>
  );
};

export default WeatherCardHeader;
