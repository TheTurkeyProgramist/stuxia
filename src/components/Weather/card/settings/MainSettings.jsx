import { BiEdit, BiImageAlt, BiCurrentLocation, BiTrash, BiGridAlt } from "react-icons/bi";
import { FiPlus, FiMinus } from "react-icons/fi";
import { WEATHER_VIEW_KEY } from "../../../../utils/betaFeatures";
import { setPref } from "../../../../utils/prefsStore";
import { UNIT_GROUPS } from "../../../../utils/units.js";
import { MdStraighten } from "react-icons/md";
import i18n from "../../../../i18n/i18n.js";
import { removeAiAttachmentById } from "../../../AiShared/aiAttachments.js";
import { UNIT_SHORT_TITLES, UnitsCycleHint } from "../UnitsCycleHint.jsx";
import { SettingsDropdownItem, SettingsItemHint } from "../styles/settingsMenuStyles.js";

const MainSettings = ({
  isDarkMode, isAiAttached, isSimpleView, isEditing, card, handleGpsToggle, isLocationEnabled,
  gpsColor, setIsUnitsModalOpen, units, handleCloseDropdown, setIsBgModalOpen, setIsEditing,
  handleDeleteCard,
}) => (
  <>
    <SettingsDropdownItem
      isDarkMode={isDarkMode}
      onClick={() => setIsUnitsModalOpen(true)}
      aria-label={i18n.t("newsWeather.Weather.zminytyOdynytsiVymiru")}
      style={{ padding: "4px 12px", gap: "0" }}
    >
      <MdStraighten style={{ color: "#ffb36c" }} />
      <span>{i18n.t("newsWeather.Weather.odynytsiVymiru")}</span>
      <UnitsCycleHint
        items={UNIT_GROUPS.map((group) => {
          const current =
            group.options.find((o) => o.key === units[group.key]) || group.options[0];
          return {
            title: UNIT_SHORT_TITLES[group.key] || group.title,
            current: current.label,
            others: group.options.filter((o) => o !== current).map((o) => o.label),
          };
        })}
      />
    </SettingsDropdownItem>
    {/* У першому ряду поруч з «Одиниці виміру» */}
    <SettingsDropdownItem
      onClick={() => {
        handleCloseDropdown();
        // Уже прикріплена — кнопка відкріплює. Ключ Gemini не потрібен:
        // у ШІ-чаті є офлайн-модель, провайдера людина обирає вже там
        if (isAiAttached) {
          removeAiAttachmentById(`weather-${card.id}`);
          return;
        }
        window.dispatchEvent(
          new CustomEvent("attachCardToAiHelp", {
            detail: {
              id: `weather-${card.id}`,
              type: "weather",
              title: card.locationName,
              details: i18n.t("newsWeather.Weather.mistoKoordynatyTemperaturaC", { locationName: card.locationName, v1: card.lat?.toFixed(2), v2: card.lon?.toFixed(2), v3: card.current?.temp, v4: card.current?.feels_like, v5: card.current?.wind_speed, v6: card.current?.humidity, v7: card.current?.pressure }),
            },
          })
        );
      }}
      style={{
        textAlign: "center",
        padding: "4px 12px",
        gap: "0",
        background: isAiAttached
          ? "linear-gradient(135deg, #3a3a46, #2c2c36)"
          : "linear-gradient(135deg, #5c1d3c, #62123d)",
        color: "#ffffff",
        cursor: "pointer",
      }}
    >
      {isAiAttached ? (
        <>
          <FiMinus style={{ transform: "scale(1.2)" }} /> {i18n.t("ui.aiAttachments.vidkripytyVidShi")}
          <SettingsItemHint>{i18n.t("ui.aiAttachments.prybratyZChatu")}</SettingsItemHint>
        </>
      ) : (
        <>
          <FiPlus style={{ transform: "scale(1.2)" }} /> {i18n.t("newsWeather.Weather.prykripytyDoShi")}
          <SettingsItemHint>{i18n.t("newsWeather.Weather.zapytatyShiProTsiu")}</SettingsItemHint>
        </>
      )}
    </SettingsDropdownItem>
    <SettingsDropdownItem
     isDarkMode={isDarkMode}
      onClick={() => {
        setIsBgModalOpen(true);
          handleCloseDropdown();
        }}
      >
        <BiImageAlt  /> {i18n.t("newsWeather.Weather.zminytyFon")}
        <SettingsItemHint>{i18n.t("newsWeather.Weather.kartynkaPozaduPohody")}</SettingsItemHint>
      </SettingsDropdownItem>
    {/* Простий / Докладний вигляд «Зараз» — те саме, що в Параметрах (для всіх карток) */}
    <SettingsDropdownItem
      isDarkMode={isDarkMode}
      role="switch"
      aria-checked={isSimpleView}
      onClick={() => setPref(WEATHER_VIEW_KEY, isSimpleView ? "detailed" : "simple")}
    >
      <BiGridAlt style={{ color: "#00eeff", opacity: isSimpleView ? 1 : 0.6 }} />
      {i18n.t("newsWeather.Weather.vyhliadZaraz")}{" "}
      {isSimpleView ? i18n.t("newsWeather.Weather.vyhliadProstyi") : i18n.t("newsWeather.Weather.vyhliadDokladnyi")}
      <SettingsItemHint>{i18n.t("newsWeather.Weather.vyhliadHint")}</SettingsItemHint>
    </SettingsDropdownItem>
    {!isEditing && (
      <SettingsDropdownItem
        isDarkMode={isDarkMode}
        onClick={() => {
          setIsEditing(true);
          handleCloseDropdown();
        }}
      >
        <BiEdit/> {i18n.t("newsWeather.Weather.zminytyNazvu")}
        <SettingsItemHint>{i18n.t("newsWeather.Weather.svoiaNazvaDliaTsiiei")}</SettingsItemHint>
      </SettingsDropdownItem>
    )}
    {card.isMain ? (
      <SettingsDropdownItem
        onClick={handleGpsToggle}
        onTouchEnd={(e) => {
          e.preventDefault();
          handleGpsToggle();
        }}
        title={isLocationEnabled ? i18n.t("newsWeather.Weather.vymknutyGpsZarazUvimkneno") : i18n.t("newsWeather.Weather.uvimknutyGpsZarazVymkneno")}
        style={{
          background: isLocationEnabled
            ? "rgba(0,200,80,0.12)"
            : "rgba(180,0,0,0.08)",
          border: `1px solid ${gpsColor}`,
          color: gpsColor,
          transition: "all 0.2s ease",
        }}
      >
        <BiCurrentLocation style={{ transform: "scale(1.12)" }} />{" "}
        {isLocationEnabled ? i18n.t("newsWeather.Weather.gpsUvimk") : i18n.t("newsWeather.Weather.gpsVymk")}
        <SettingsItemHint>
          {isLocationEnabled
            ? i18n.t("newsWeather.Weather.pohodaTamDeVy")
            : i18n.t("newsWeather.Weather.uvimknitShchobBachytySvoiu")}
        </SettingsItemHint>
      </SettingsDropdownItem>
    ) : (
      <SettingsDropdownItem
        onClick={() => {
          handleDeleteCard(card.id);
        }}
        style={{
          background: "transparent",
          color: "red",
        }}
      >
        <BiTrash style={{ transform: "scale(1.08)" }} /> {i18n.t("newsWeather.Weather.vydalyty")}
        <SettingsItemHint>{i18n.t("newsWeather.Weather.prybratyTsiuKartku")}</SettingsItemHint>
      </SettingsDropdownItem>
    )}
  </>
);

export default MainSettings;
