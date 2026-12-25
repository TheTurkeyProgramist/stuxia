import { FaCalendarPlus } from "react-icons/fa6";
import { MdNotificationsActive, MdNotificationsOff, MdWbTwilight } from "react-icons/md";
import {
  isWeatherAlertsEnabled, setMorningCardId, MORNING_BRIEF_HOUR,
} from "../../../../utils/emergencyAlerts";
import i18n from "../../../../i18n/i18n.js";
import { SettingsDropdownItem, SettingsItemHint } from "../styles/settingsMenuStyles.js";

const AlertSettings = ({
  isDarkMode, cardAlertsOn, toggleCardAlerts, isMorningCard, morningPrefs, card,
  setIsCustomDatesModalOpen, handleCloseDropdown,
}) => (
  <>
    <SettingsDropdownItem
      isDarkMode={isDarkMode}
      role="switch"
      aria-checked={cardAlertsOn}
      onClick={toggleCardAlerts}
    >
      {cardAlertsOn ? (
        <MdNotificationsActive style={{ color: "#facc15" }} />
      ) : (
        <MdNotificationsOff style={{ opacity: 0.6 }} />
      )}
      {i18n.t("newsWeather.Weather.spovishchenniaProNebezpeku")} {cardAlertsOn ? i18n.t("newsWeather.Weather.uvimk") : i18n.t("newsWeather.Weather.vymk")}
      <SettingsItemHint>
        {isWeatherAlertsEnabled()
          ? i18n.t("newsWeather.Weather.hrozaUrahanZlyvaOzheled")
          : i18n.t("newsWeather.Weather.spershuUvimknitUNalashtuvanniakh")}
      </SettingsItemHint>
    </SettingsDropdownItem>
    <SettingsDropdownItem
      isDarkMode={isDarkMode}
      role="radio"
      aria-checked={isMorningCard}
      onClick={() => setMorningCardId(card.id)}
    >
      <MdWbTwilight style={{ color: "#fb923c", opacity: isMorningCard ? 1 : 0.6 }} />
      {i18n.t("newsWeather.Weather.rankovyiProhnozO")} {MORNING_BRIEF_HOUR}:00: {isMorningCard ? i18n.t("newsWeather.Weather.tsiaKartka") : i18n.t("newsWeather.Weather.obratyTsiu")}
      <SettingsItemHint>
        {morningPrefs.on
          ? i18n.t("newsWeather.Weather.shchorankuTemperaturaOpadyI")
          : i18n.t("newsWeather.Weather.spershuUvimknitUNalashtuvanniakh")}
      </SettingsItemHint>
    </SettingsDropdownItem>
    <SettingsDropdownItem
      isDarkMode={isDarkMode}
      onClick={() => {
        setIsCustomDatesModalOpen(true);
        handleCloseDropdown();
      }}
    >
      <FaCalendarPlus /> {i18n.t("newsWeather.Weather.vstanovytyDaty")}
      <SettingsItemHint>{i18n.t("newsWeather.Weather.svoiSviataIPodii")}</SettingsItemHint>
    </SettingsDropdownItem>
  </>
);

export default AlertSettings;
