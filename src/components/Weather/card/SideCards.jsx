import daynight from "../../../media/thumbs/day-night-clock.webp";
import daysthunders from "../../../media/thumbs/night-river-burnt-tree.webp?format=webp&quality=45";
import archiveThumb from "../../../media/thumbs/asium-winter-forest.webp?w=480&format=webp&quality=32";
import astroThumb from "../../../media/backgrounds/scenes/black-hole.webp?w=480&format=webp&quality=40";
import smartThumb from "../../../media/backgrounds/asium/sakura-field.webp?w=480&format=webp&quality=40";
import {
  BiEdit, BiImageAlt, BiLineChart, BiCurrentLocation, BiGridAlt, BiPalette, BiHistory, BiSidebar,
} from "react-icons/bi";
import { FiPlus, FiMinus } from "react-icons/fi";
import { CITY_SIDEBAR_HIDDEN_KEY } from "../../../utils/betaFeatures";
import { setPref } from "../../../utils/prefsStore";
import { FaCalendarPlus } from "react-icons/fa6";
import { tempLabel, windLabel } from "../../../utils/units.js";
import { MoonPhaseIcon } from "../BlockAstroIcons.jsx";
import { WeatherIcon } from "../WeatherConditionIcon.jsx";
import {
  MdStraighten, MdNotificationsActive, MdNotificationsOff, MdAutorenew, MdWbTwilight, MdSwapHoriz,
  MdFormatListNumbered,
} from "react-icons/md";
import { MORNING_BRIEF_HOUR } from "../../../utils/emergencyAlerts";
import i18n from "../../../i18n/i18n.js";
import {
  SIDE_CARD_INNER_STYLE, SIDE_CARD_ICON_STYLE, SIDE_CARD_TEXT_STYLE, SideCardsColumn,
} from "./styles/cardLayoutStyles.js";
import { NOW_TILE_OPTIONS } from "./nowTileOptions.js";
import { SideCardItem, NameCardItem, SubNameCardItem } from "./styles/tileStyles.js";
import { SpreadNote } from "./styles/tabStyles.js";
import { SettingsTileContent } from "./SettingsTileContent.jsx";

// Планшет і ПК: плитки вкладок праворуч
const SideCards = ({
  activeTab, cityImage, card, isDarkMode, formatTemp, tempSpreadLabel, tempSpreadTitle,
  smartTileSteps, moonToday, isDropdownOpen, isDropdownClosing, units, cardAlertsOn, isAiAttached,
  isSimpleView, shownNowTilesCount, isLocationEnabled, totalCards, isNarrowScreen, carouselArrowsOn,
  carouselNumbersOn, tabAutoplaySeconds, isMorningCard, isCitySidebarHidden, setActiveTab,
  handleCloseDropdown, setIsDropdownOpen,
}) => (
  <SideCardsColumn>
    <SideCardItem
      data-skin-btn={activeTab === "current" ? "on" : ""}
      $active={activeTab === "current"}
      $bgImg={cityImage || card.cityImage}
      onClick={() => setActiveTab("current")}
    >
      <div style={SIDE_CARD_INNER_STYLE}>
        {/* Погодна іконка трохи більша, щоб на око була як інші;
            від'ємний відступ не дає плитці вирости */}
        <div style={{ ...SIDE_CARD_ICON_STYLE, fontSize: "26px", margin: "-3px 0" }}>
          <WeatherIcon isDarkMode={isDarkMode} item={card.current} />
        </div>
        <div style={SIDE_CARD_TEXT_STYLE}>
          <NameCardItem $active={activeTab === "current"}>{i18n.t("newsWeather.Weather.zaraz2")} {formatTemp(card.current?.temp)}{tempSpreadLabel && (<SpreadNote title={tempSpreadTitle}>({tempSpreadLabel})</SpreadNote>)}</NameCardItem>
          <SubNameCardItem $active={activeTab === "current"}>{i18n.t("newsWeather.Weather.vidchuvaietsia")} {formatTemp(card.current?.feels_like)}</SubNameCardItem>
        </div>
      </div>
    </SideCardItem>
    <SideCardItem
      data-skin-btn={activeTab === "hourly" ? "on" : ""}
      $active={activeTab === "hourly"}
       $bgImg={daynight}
      onClick={() => setActiveTab("hourly")}
    >
      <div style={SIDE_CARD_INNER_STYLE}>
        <div style={{ ...SIDE_CARD_ICON_STYLE, color: "#ffb36c" }}><BiLineChart /></div>
        <div style={SIDE_CARD_TEXT_STYLE}>
          <NameCardItem $active={activeTab === "hourly"}>{i18n.t("newsWeather.Weather.hodynna72h")}</NameCardItem>
          <SubNameCardItem $active={activeTab === "hourly"}>{i18n.t("newsWeather.Weather.detalno72hDaliDo")}</SubNameCardItem>
        </div>
      </div>
    </SideCardItem>

    <SideCardItem
      data-skin-btn={activeTab === "daily" ? "on" : ""}
      $active={activeTab === "daily"}
      onClick={() => setActiveTab("daily")}
      $bgImg={daysthunders}
    >
      <div style={SIDE_CARD_INNER_STYLE}>
        <div style={{ ...SIDE_CARD_ICON_STYLE, color: "#ff1493" }}><FaCalendarPlus /></div>
        <div style={SIDE_CARD_TEXT_STYLE}>
          <NameCardItem $active={activeTab === "daily"}>{i18n.t("newsWeather.Weather.prohnozNa16Dniv2")}</NameCardItem>
          <SubNameCardItem $active={activeTab === "daily"}>{i18n.t("newsWeather.Weather.bundiuchyiHrafik")}</SubNameCardItem>
        </div>
      </div>
    </SideCardItem>

    <SideCardItem
      data-skin-btn={activeTab === "ai" ? "on" : ""}
      $active={activeTab === "ai"}
      $bgImg={smartThumb}
      onClick={() => setActiveTab("ai")}
    >
      {/* Як «Налаштування»: іконка по черзі стає іконкою розділу Смарт-прогнозу,
          а підпис — коротким фактом із нього (дані вже є в картці, без важкого модуля правил) */}
      <SettingsTileContent
        active={activeTab === "ai"}
        title={i18n.t("newsWeather.Weather.smartProhnoz")}
        idleIcon={BiLineChart}
        idleColor="#00eeff"
        idleText={i18n.t("newsWeather.Weather.ekspertniPravyla")}
        steps={smartTileSteps}
      />
    </SideCardItem>

    <SideCardItem data-skin-btn={activeTab === "astro" ? "on" : ""} $active={activeTab === "astro"} $bgImg={astroThumb} onClick={() => setActiveTab("astro")}>
      <div style={SIDE_CARD_INNER_STYLE}>
        <div style={SIDE_CARD_ICON_STYLE}><MoonPhaseIcon phase={moonToday?.phase} size={20} /></div>
        <div style={SIDE_CARD_TEXT_STYLE}>
          <NameCardItem $active={activeTab === "astro"}>{i18n.t("astro.calendarTitle")}</NameCardItem>
          <SubNameCardItem $active={activeTab === "astro"}>{moonToday?.name}</SubNameCardItem>
        </div>
      </div>
    </SideCardItem>

    <SideCardItem
      data-skin-btn={activeTab === "archive" ? "on" : ""}
      $active={activeTab === "archive"}
      $bgImg={archiveThumb}
      onClick={() => setActiveTab("archive")}
    >
      <div style={SIDE_CARD_INNER_STYLE}>
        <div style={{ ...SIDE_CARD_ICON_STYLE, color: "#a3e635" }}><BiHistory /></div>
        <div style={SIDE_CARD_TEXT_STYLE}>
          <NameCardItem $active={activeTab === "archive"}>{i18n.t("newsWeather.WeatherArchive.sideTitle")}</NameCardItem>
          <SubNameCardItem $active={activeTab === "archive"}>{i18n.t("newsWeather.WeatherArchive.sideSub")}</SubNameCardItem>
        </div>
      </div>
    </SideCardItem>

    {/* Налаштування — відкриває те саме меню, що й шестерня вгорі */}
    <SideCardItem
      data-skin-btn={isDropdownOpen && !isDropdownClosing ? "on" : ""}
      $active={isDropdownOpen && !isDropdownClosing}
      role="button"
      aria-label={i18n.t("newsWeather.Weather.nalashtuvanniaKartky")}
      onClick={() => {
        if (isDropdownOpen) handleCloseDropdown();
        else setIsDropdownOpen(true);
      }}
    >
      <SettingsTileContent
        active={isDropdownOpen && !isDropdownClosing}
        steps={[
          {
            Icon: MdStraighten,
            color: "#ffb36c",
            text: i18n.t("newsWeather.Weather.odynytsi", { v0: tempLabel(units.temp), v1: windLabel(units.wind) }),
          },
          { Icon: BiImageAlt, color: "#7dd3fc", text: i18n.t("newsWeather.Weather.zminytyFon") },
          { Icon: FaCalendarPlus, color: "#ff1493", text: i18n.t("newsWeather.Weather.svoiDatyISviata") },
          { Icon: BiEdit, color: "#a3e635", text: i18n.t("newsWeather.Weather.zminytyNazvu") },
          {
            Icon: cardAlertsOn ? MdNotificationsActive : MdNotificationsOff,
            color: "#facc15",
            text: i18n.t("newsWeather.Weather.spovishchennia", { v0: cardAlertsOn ? i18n.t("newsWeather.Weather.uvimk") : i18n.t("newsWeather.Weather.vymk") }),
          },
          // Решта пунктів меню ⚙ — у тому ж порядку, що й у вкладках меню, зі станом
          {
            Icon: isAiAttached ? FiMinus : FiPlus,
            color: "#f472b6",
            text: isAiAttached ? i18n.t("ui.aiAttachments.vidkripytyVidShi") : i18n.t("newsWeather.Weather.prykripytyDoShi"),
          },
          {
            Icon: BiGridAlt,
            color: "#00eeff",
            text: `${i18n.t("newsWeather.Weather.vyhliadZaraz")} ${isSimpleView ? i18n.t("newsWeather.Weather.vyhliadProstyi") : i18n.t("newsWeather.Weather.vyhliadDokladnyi")}`,
          },
          {
            Icon: BiGridAlt,
            color: "#7dd3fc",
            text: i18n.t("newsWeather.Weather.nowTilesTitle", { n: shownNowTilesCount, total: NOW_TILE_OPTIONS.length }),
          },
          ...(card.isMain
            ? [{
                Icon: BiCurrentLocation,
                color: isLocationEnabled ? "#22c55e" : "#9ca3af",
                text: isLocationEnabled ? i18n.t("newsWeather.Weather.gpsUvimk") : i18n.t("newsWeather.Weather.gpsVymk"),
              }]
            : []),
          { Icon: BiPalette, color: "#c084fc", text: i18n.t("newsWeather.Weather.stylHrafika") },
          ...(totalCards > 1 && !isNarrowScreen
            ? [{
                Icon: MdSwapHoriz,
                color: "#38bdf8",
                text: `${i18n.t("newsWeather.Weather.strilkyHortannia")} ${carouselArrowsOn ? i18n.t("newsWeather.Weather.uvimk") : i18n.t("newsWeather.Weather.vymk")}`,
              }]
            : []),
          ...(totalCards > 1
            ? [{
                Icon: MdFormatListNumbered,
                color: "#a3e635",
                text: `${i18n.t("newsWeather.Weather.nomeryKartok")} ${carouselNumbersOn ? i18n.t("newsWeather.Weather.uvimk") : i18n.t("newsWeather.Weather.vymk")}`,
              }]
            : []),
          {
            Icon: MdAutorenew,
            color: "#00eeff",
            text: `${i18n.t("newsWeather.Weather.avtoperemykanniaVkladok")}: ${tabAutoplaySeconds > 0 ? i18n.t("newsWeather.Weather.uvimk") : i18n.t("newsWeather.Weather.vymk")}`,
          },
          {
            Icon: MdWbTwilight,
            color: "#fb923c",
            text: `${i18n.t("newsWeather.Weather.rankovyiProhnozO")} ${MORNING_BRIEF_HOUR}:00${isMorningCard ? " ✓" : ""}`,
          },
        ]}
      />
    </SideCardItem>

    {/* Сховати/показати бокову панель міст (з планшета вона є завжди) */}
    {(
      <SideCardItem
        data-skin-btn={!isCitySidebarHidden ? "on" : ""}
        $active={!isCitySidebarHidden}
        role="button"
        aria-pressed={!isCitySidebarHidden}
        aria-label={isCitySidebarHidden ? i18n.t("newsWeather.Weather.pokazatyPanelMist") : i18n.t("newsWeather.Weather.skhovatyPanelMist")}
        onClick={() =>
          setPref(CITY_SIDEBAR_HIDDEN_KEY, isCitySidebarHidden ? "false" : "true")
        }
      >
        <div style={SIDE_CARD_INNER_STYLE}>
          <div style={{ ...SIDE_CARD_ICON_STYLE, color: "#fc7a00" }}>
            <BiSidebar />
          </div>
          <div style={SIDE_CARD_TEXT_STYLE}>
            <NameCardItem $active={!isCitySidebarHidden}>
              {isCitySidebarHidden ? i18n.t("newsWeather.Weather.pokazatyPanel") : i18n.t("newsWeather.Weather.skhovatyPanel")}
            </NameCardItem>
            <SubNameCardItem $active={!isCitySidebarHidden}>
              {i18n.t("newsWeather.Weather.spysokMistZliva")}
            </SubNameCardItem>
          </div>
        </div>
      </SideCardItem>
    )}
  </SideCardsColumn>
);

export default SideCards;
