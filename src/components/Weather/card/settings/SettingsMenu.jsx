import { BiPalette, BiHome, BiBell } from "react-icons/bi";
import i18n from "../../../../i18n/i18n.js";
import { SettingsDropdownMenu, SettingsTabs } from "../styles/settingsMenuStyles.js";
import MainSettings from "./MainSettings.jsx";
import ViewSettings from "./ViewSettings.jsx";
import AlertSettings from "./AlertSettings.jsx";

// Меню ⚙ картки: «Основне», «Вигляд», «Сповіщення»
const SettingsMenu = ({
  nowTiles, tabAutoplayState, isDarkMode, isDropdownClosing, menuTab, isAiAttached, isSimpleView,
  isEditing, card, handleGpsToggle, isLocationEnabled, gpsColor, totalCards, isNarrowScreen,
  carouselArrowsOn, carouselNumbersOn, cardAlertsOn, toggleCardAlerts, isMorningCard, morningPrefs,
  setMenuTab, setIsUnitsModalOpen, units, handleCloseDropdown, setIsBgModalOpen, setIsEditing,
  handleDeleteCard, setStyleModalChart, setIsCustomDatesModalOpen,
}) => {
  return (
    <SettingsDropdownMenu
      $isDarkMode={isDarkMode}
      $isClosing={isDropdownClosing}
    >
        <SettingsTabs className="wide-mobile" role="tablist">
          {[
            { key: "main", label: i18n.t("newsWeather.CardMenu.tabMain"), Icon: BiHome },
            { key: "view", label: i18n.t("newsWeather.CardMenu.tabView"), Icon: BiPalette },
            { key: "alerts", label: i18n.t("newsWeather.CardMenu.tabAlerts"), Icon: BiBell },
          ].map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={menuTab === key}
              onClick={() => setMenuTab(key)}
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </SettingsTabs>
        {menuTab === "main" && (
          <MainSettings
            isDarkMode={isDarkMode}
            isAiAttached={isAiAttached}
            isSimpleView={isSimpleView}
            isEditing={isEditing}
            card={card}
            handleGpsToggle={handleGpsToggle}
            isLocationEnabled={isLocationEnabled}
            gpsColor={gpsColor}
            setIsUnitsModalOpen={setIsUnitsModalOpen}
            units={units}
            handleCloseDropdown={handleCloseDropdown}
            setIsBgModalOpen={setIsBgModalOpen}
            setIsEditing={setIsEditing}
            handleDeleteCard={handleDeleteCard}
          />
        )}
        {menuTab === "view" && (
          <ViewSettings
            nowTiles={nowTiles}
            tabAutoplayState={tabAutoplayState}
            totalCards={totalCards}
            isNarrowScreen={isNarrowScreen}
            isDarkMode={isDarkMode}
            carouselArrowsOn={carouselArrowsOn}
            carouselNumbersOn={carouselNumbersOn}
            setStyleModalChart={setStyleModalChart}
            handleCloseDropdown={handleCloseDropdown}
          />
        )}
        {menuTab === "alerts" && (
          <AlertSettings
            isDarkMode={isDarkMode}
            cardAlertsOn={cardAlertsOn}
            toggleCardAlerts={toggleCardAlerts}
            isMorningCard={isMorningCard}
            morningPrefs={morningPrefs}
            card={card}
            setIsCustomDatesModalOpen={setIsCustomDatesModalOpen}
            handleCloseDropdown={handleCloseDropdown}
          />
        )}
      </SettingsDropdownMenu>
  );
};

export default SettingsMenu;
