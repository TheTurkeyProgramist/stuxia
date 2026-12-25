import { BiGridAlt, BiPalette } from "react-icons/bi";
import {
  togglePrefFlag, CAROUSEL_ARROWS_HIDDEN_KEY, CAROUSEL_NUMBERS_HIDDEN_KEY,
} from "../../../../utils/betaFeatures";
import TabAutoplayControl from "../../TabAutoplayControl";
import { MdAutorenew } from "react-icons/md";
import i18n from "../../../../i18n/i18n.js";
import { NOW_TILE_OPTIONS } from "../nowTileOptions.js";
import { NowTilesBtn, TabRow, ResetLink } from "../styles/tabStyles.js";
import {
  SettingsDropdownItem, SettingsItemHint, ChartStyleChip, SpinningIcon,
} from "../styles/settingsMenuStyles.js";

const ViewSettings = ({
  nowTiles, tabAutoplayState, totalCards, isNarrowScreen, isDarkMode, carouselArrowsOn,
  carouselNumbersOn, setStyleModalChart, handleCloseDropdown,
}) => {
  const { shownNowTilesCount, isNowTilesOpen, renderNowTilesPicker, setIsNowTilesOpen } = nowTiles;
  const { tabAutoplaySeconds, tabAutoplay, setCardTabAutoplay, tabAutoplayCard, resetCardTabAutoplay } = tabAutoplayState;

  return (
    <>
      {/* Скільки плиток у докладному «Зараз»: натиснув назву — сховав/показав */}
      <SettingsDropdownItem as="div" className="wide-mobile" role="group" aria-label={i18n.t("newsWeather.Weather.nowTilesTitle", { n: shownNowTilesCount, total: NOW_TILE_OPTIONS.length })}>
        <NowTilesBtn
          type="button"
          aria-expanded={isNowTilesOpen}
          onClick={() => setIsNowTilesOpen((open) => !open)}
        >
          <BiGridAlt style={{ color: "#00eeff" }} />
          {i18n.t("newsWeather.Weather.nowTilesTitle", { n: shownNowTilesCount, total: NOW_TILE_OPTIONS.length })}
          <span aria-hidden="true">{isNowTilesOpen ? "▲" : "▼"}</span>
        </NowTilesBtn>
        {/* Той самий вибір, що «Показники» в погодинному: 2 колонки, іконка, галочка;
            «Авто» — показати всі плитки */}
        <div style={{ width: "100%", textAlign: "left", marginTop: isNowTilesOpen ? "4px" : 0 }}>
          {renderNowTilesPicker(isNowTilesOpen)}
        </div>
        <SettingsItemHint>{i18n.t("newsWeather.Weather.nowTilesHint")}</SettingsItemHint>
      </SettingsDropdownItem>
      {/* Стиль ліній графіка — у ряду з GPS / «Видалити»; два графіки на вибір */}
      <SettingsDropdownItem as="div" role="group" aria-label={i18n.t("newsWeather.Weather.stylHrafika")}>
        <BiPalette style={{ color: "#c084fc" }} /> {i18n.t("newsWeather.Weather.stylHrafika")}
        <TabRow>
          {[
            { key: "hourly", label: i18n.t("newsWeather.Weather.hodynnyi") },
            { key: "daily", label: i18n.t("newsWeather.Weather.16Dniv") },
          ].map(({ key, label }) => (
            <ChartStyleChip
              key={key}
              type="button"
              onClick={() => {
                setStyleModalChart(key);
                handleCloseDropdown();
              }}
            >
              {label}
            </ChartStyleChip>
          ))}
        </TabRow>
      </SettingsDropdownItem>
      {/* Кнопки гортання карток — спільні для всіх карток, вмикаються окремо */}
      {totalCards > 1 && (
        <>
          {/* На телефоні бічних стрілок немає — і перемикача теж */}
          {!isNarrowScreen && (
          <SettingsDropdownItem
            isDarkMode={isDarkMode}
            role="switch"
            aria-checked={carouselArrowsOn}
            onClick={() => togglePrefFlag(CAROUSEL_ARROWS_HIDDEN_KEY)}
          >
            <span aria-hidden="true" style={{ opacity: carouselArrowsOn ? 1 : 0.6 }}>
              ◀▶
            </span>
            {i18n.t("newsWeather.Weather.strilkyHortannia")} {carouselArrowsOn ? i18n.t("newsWeather.Weather.uvimk") : i18n.t("newsWeather.Weather.vymk")}
            <SettingsItemHint>{i18n.t("newsWeather.Weather.knopkyPoBokakhKartok")}</SettingsItemHint>
          </SettingsDropdownItem>
          )}
          <SettingsDropdownItem
            isDarkMode={isDarkMode}
            role="switch"
            aria-checked={carouselNumbersOn}
            onClick={() => togglePrefFlag(CAROUSEL_NUMBERS_HIDDEN_KEY)}
          >
            <span aria-hidden="true" style={{ opacity: carouselNumbersOn ? 1 : 0.6 }}>
              123
            </span>
            {i18n.t("newsWeather.Weather.nomeryKartok")} {carouselNumbersOn ? i18n.t("newsWeather.Weather.uvimk") : i18n.t("newsWeather.Weather.vymk")}
            <SettingsItemHint>{i18n.t("newsWeather.Weather.knopky123")}</SettingsItemHint>
          </SettingsDropdownItem>
        </>
      )}
      {/* Автоперемикання вкладок для цієї картки: перемикач + шкала 10 с – 5 хв */}
      <SettingsDropdownItem as="div" className="wide-mobile" role="group" aria-label={i18n.t("newsWeather.Weather.avtoperemykanniaVkladok")}>
        <SpinningIcon $on={tabAutoplaySeconds > 0} $seconds={tabAutoplay.seconds}>
          <MdAutorenew style={{ color: "#00eeff", opacity: tabAutoplaySeconds > 0 ? 1 : 0.6 }} />
        </SpinningIcon>
        <TabAutoplayControl
          title={i18n.t("newsWeather.Weather.avtoperemykanniaVkladok")}
          value={tabAutoplay}
          onChange={setCardTabAutoplay}
        />
        <SettingsItemHint>
          {tabAutoplayCard === null ? (
            i18n.t("newsWeather.Weather.iakUZahalnykhNalashtuvanniakh")
          ) : (
            <>
              {i18n.t("newsWeather.Weather.lysheDliaTsiieiKartky")}{" "}
              <ResetLink
                type="button"
                onClick={resetCardTabAutoplay}
              >
                {i18n.t("newsWeather.Weather.iakUZahalnykh")}
              </ResetLink>
            </>
          )}
        </SettingsItemHint>
      </SettingsDropdownItem>
    </>
  );
};

export default ViewSettings;
