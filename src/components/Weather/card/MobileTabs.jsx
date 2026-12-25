import { BiLineChart, BiCurrentLocation, BiHistory } from "react-icons/bi";
import { FaCalendarPlus } from "react-icons/fa6";
import { BsMoonStarsFill, BsStars } from "react-icons/bs";
import i18n from "../../../i18n/i18n.js";
import { MobileTabBar } from "./styles/tileStyles.js";
import { TabIcon, TabLabel } from "./styles/tabStyles.js";

const MobileTabs = ({ isDarkMode, activeTab, setActiveTab }) => (
  <MobileTabBar $isDarkMode={isDarkMode}>
    {[
      { key: "current", label: i18n.t("newsWeather.Weather.zaraz"), icon: <BiCurrentLocation /> },
      { key: "hourly",  label: i18n.t("newsWeather.Weather.hodynna"), icon: <BiLineChart /> },
      { key: "daily",   label: i18n.t("newsWeather.Weather.misiachna"), icon: <FaCalendarPlus /> },
      { key: "ai",      label: i18n.t("newsWeather.Weather.smart"), icon: <BsStars /> },
      { key: "astro",   label: i18n.t("astro.calendarTab"), icon: <BsMoonStarsFill /> },
      { key: "archive", label: i18n.t("newsWeather.WeatherArchive.tab"), icon: <BiHistory /> },
    ].map((tab) => (
      <button
        key={tab.key}
        onClick={() =>
          setActiveTab(tab.key)
        }
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "2px",
          minWidth: 0,
          padding: "4px 1px",
          border: "none",
          borderBottom: activeTab === tab.key ? `2px solid ${isDarkMode ? "#00eeff" : "#006d75"}` : "2px solid transparent",
          background: "transparent",
          color: activeTab === tab.key ? (isDarkMode ? "#00eeff" : "#006d75") : isDarkMode ? "#fff" : "#1a1a1a",
          fontWeight: activeTab === tab.key ? 700 : 400,
          // 10px і трохи щільніше — «Годинна», «Місячна» вміщаються навіть на вузькому телефоні
          fontSize: "10px",
          letterSpacing: "-0.2px",
          cursor: "pointer",
          transition: "all 0.2s",
        }}
      >
        <TabIcon aria-hidden="true">{tab.icon}</TabIcon>
        {/* Підпис в один рядок: довгий — обрізається трикрапкою, а не рветься по літерах */}
        <TabLabel>
          {tab.label}
        </TabLabel>
      </button>
    ))}
  </MobileTabBar>
);

export default MobileTabs;
