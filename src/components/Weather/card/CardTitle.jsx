import { motion } from "framer-motion";
import { BiCheck, BiX, BiChevronUp } from "react-icons/bi";
import { Tooltip } from "../../Tooltip/Tooltip";
import i18n from "../../../i18n/i18n.js";
import { displayPlace } from "../../../utils/placeName.js";
import { CityNameEdit, CityTitle } from "./styles/tabStyles.js";

// Назва міста: перейменування і згортання шапки на телефоні
const CardTitle = ({
  isEditing, newName, isDarkMode, handleRenameSubmit, index, card, shortNames, isNarrowScreen,
  isCapturing, toggleHeaderCollapsed, headerCompact, setNewName, setIsEditing,
}) => (
  <CityNameEdit>
  <div style={{ minWidth: 0 }}>
  {isEditing ? (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -10 }}
      style={{ display: "flex", alignItems: "center", gap: "6px" }}
    >
      <input
        type="text"
        value={newName}
        onChange={(e) => setNewName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            handleRenameSubmit();
          } else if (e.key === "Escape") {
            setIsEditing(false);
          }
        }}
        autoFocus
        style={{
          padding: "4px 10px",
          fontSize: "13px",
          fontWeight: "600",
          borderRadius: "8px",
          border: "1.5px solid #00eeff",
          background: isDarkMode ? "rgba(10, 15, 25, 0.9)" : "#ffffff",
          color: isDarkMode ? "#ffffff" : "#1a1a1a",
          outline: "none",
          boxShadow: "0 0 12px rgba(0, 238, 255, 0.4)",
        }}
      />
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={handleRenameSubmit}
        title={i18n.t("newsWeather.Weather.zberehtyEnter")}
        aria-label={i18n.t("newsWeather.Weather.zberehty")}
        style={{
          background: "linear-gradient(135deg, #00eeff 0%, #008cff 100%)",
          color: "#000000",
          border: "none",
          borderRadius: "8px",
          cursor: "pointer",
          fontSize: "14px",
          padding: "5px 8px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 2px 8px rgba(0, 238, 255, 0.4)",
        }}
      >
        <BiCheck size={18} />
      </motion.button>
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsEditing(false)}
        title={i18n.t("newsWeather.Weather.skasuvatyEsc")}
        aria-label={i18n.t("newsWeather.Weather.skasuvaty")}
        style={{
          background: "linear-gradient(135deg, #ff416c 0%, #ff4b2b 100%)",
          color: "#ffffff",
          border: "none",
          borderRadius: "8px",
          cursor: "pointer",
          fontSize: "14px",
          padding: "5px 8px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 2px 8px rgba(255, 65, 108, 0.4)",
        }}
      >
        <BiX size={18} />
      </motion.button>
    </motion.div>
  ) : (
    <Tooltip content={i18n.t("newsWeather.Weather.dvichiKlatsnitShchobZminyty")} isDarkMode={isDarkMode}>
      <CityTitle
        onDoubleClick={() => setIsEditing(true)}
      >
        <span style={{ color: isDarkMode ? "white" : "black", fontWeight: 900 }}>
          #{index + 1}
        </span>
        <span style={{ color: isDarkMode ? "white" : "black", fontWeight: 900 }}>{displayPlace(card.locationName, shortNames)}</span>
      </CityTitle>
    </Tooltip>
  )}
  </div>
  {isNarrowScreen && !isCapturing && !isEditing && (
    <button
      type="button"
      onClick={toggleHeaderCollapsed}
      aria-expanded={!headerCompact}
      aria-label={headerCompact ? i18n.t("newsWeather.ChartTools.expand") : i18n.t("newsWeather.ChartTools.collapse")}
      title={headerCompact ? i18n.t("newsWeather.ChartTools.expand") : i18n.t("newsWeather.ChartTools.collapse")}
      style={{
        flexShrink: 0,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: "32px",
        height: "32px",
        padding: 0,
        border: "none",
        borderRadius: "8px",
        background: "transparent",
        color: isDarkMode ? "#ffffff" : "#1a1a1a",
        cursor: "pointer",
      }}
    >
      <BiChevronUp
        aria-hidden="true"
        style={{ fontSize: "22px", transition: "transform 0.25s ease", transform: headerCompact ? "rotate(180deg)" : "none" }}
      />
    </button>
  )}
  </CityNameEdit>
);

export default CardTitle;
