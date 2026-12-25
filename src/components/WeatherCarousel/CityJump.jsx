import { FaCloudSun } from "react-icons/fa";
import i18n from "../../i18n/i18n.js";
import { AnimatePresence, motion, Reorder } from "framer-motion";
import {
  togglePrefFlag, CAROUSEL_ARROWS_HIDDEN_KEY, CAROUSEL_NUMBERS_HIDDEN_KEY,
} from "../../utils/betaFeatures";
import { FaMagnifyingGlass, FaArrowsUpDown } from "react-icons/fa6";
import {
  cityDropdownMotion, cityRowMotion, CityJumpWrapper, CityJumpTitle, CityJumpToggle, CityJumpLabel,
  ReorderToggle, CityJumpDropdown, CityJumpSearchBox, CityJumpInput, CityJumpList, CityJumpItem,
  CityJumpEmpty,
} from "./cityJumpStyles.js";
import {
  ArrowsSwitchButton, SwitchGlyph, SwitchCaption, CarouselSwitchButton,
} from "./carouselStyles.js";
import { WeatherTitleContent } from "./WeatherTitle.jsx";
import { ReorderHint, ReorderRow } from "./ReorderRow.jsx";
import { ServerBolt } from "./ServerBolt.jsx";

// Телефон: заголовок «Погода» з пошуком міста й перестановкою карток
const CityJump = ({
  cityJumpRef, title, isDarkMode, isCityJumpOpen, childCount, onReorder, isReorderOpen, showArrows,
  showNumbers, animationsDisabled, reorderIds, handleReorderPreview, cityQuery, matchingCities,
  setIsReorderOpen, setIsCityJumpOpen, reorderLabelById, shownName, commitReorder, setCityQuery,
  jumpTo, items, activeIndex, renderDeleteButton,
}) => (
  <CityJumpWrapper ref={cityJumpRef}>
    {title && (
      <CityJumpTitle $isDarkMode={isDarkMode}>
        <WeatherTitleContent>
          <FaCloudSun aria-hidden="true" />
          {title}
        </WeatherTitleContent>
      </CityJumpTitle>
    )}
    <CityJumpToggle
      type="button"
      $isDarkMode={isDarkMode}
      aria-expanded={isCityJumpOpen}
      title={i18n.t("ui.App.znaitySeredStvorenykhKartok")}
      onClick={() => {
        setIsReorderOpen(false);
        setIsCityJumpOpen((open) => !open);
      }}
    >
      <FaMagnifyingGlass aria-hidden="true" />
      {/* Коротко, щоб влазило на вузькому телефоні; повне пояснення — у підказці */}
      <CityJumpLabel>
        <span>{i18n.t("ui.App.znaityMisto").replace(/\s*[(（]\s*$/, "")}</span>
        <small>{i18n.t("ui.App.stvorenoMist", { total: childCount })}</small>
      </CityJumpLabel>
      <span aria-hidden="true">{isCityJumpOpen ? "▲" : "▼"}</span>
    </CityJumpToggle>
    {onReorder && (
      <ReorderToggle
        type="button"
        $isDarkMode={isDarkMode}
        $active={isReorderOpen}
        aria-expanded={isReorderOpen}
        title={i18n.t("ui.App.zminytyPoriadokKartokBeta")}
        onClick={() => {
          setIsCityJumpOpen(false);
          setIsReorderOpen((open) => !open);
        }}
      >
        <FaArrowsUpDown aria-hidden="true" />
        <span>{i18n.t("ui.App.poriadok")}</span>
      </ReorderToggle>
    )}
    <ArrowsSwitchButton
      type="button"
      data-skin-btn=""
      role="switch"
      $isDarkMode={isDarkMode}
      $active={showArrows}
      aria-checked={showArrows}
      title={showArrows ? i18n.t("ui.App.skhovatyStrilky") : i18n.t("ui.App.pokazatyStrilky")}
      aria-label={i18n.t("ui.App.strilkyHortanniaKartok")}
      onClick={() => togglePrefFlag(CAROUSEL_ARROWS_HIDDEN_KEY)}
    >
      <SwitchGlyph $off={!showArrows}>◀▶</SwitchGlyph>
      <SwitchCaption>{i18n.t("ui.App.strilkyKorotko")}</SwitchCaption>
    </ArrowsSwitchButton>
    <CarouselSwitchButton
      type="button"
      role="switch"
      $isDarkMode={isDarkMode}
      $active={showNumbers}
      aria-checked={showNumbers}
      title={showNumbers ? i18n.t("ui.App.skhovatyNomeryKartok") : i18n.t("ui.App.pokazatyNomeryKartok")}
      aria-label={i18n.t("ui.App.nomeryKartok")}
      onClick={() => togglePrefFlag(CAROUSEL_NUMBERS_HIDDEN_KEY)}
    >
      <SwitchGlyph $off={!showNumbers}>123</SwitchGlyph>
      <SwitchCaption>{i18n.t("ui.App.nomeryKorotko")}</SwitchCaption>
    </CarouselSwitchButton>
    <AnimatePresence>
    {isReorderOpen && onReorder && (
      <CityJumpDropdown
        key="reorder"
        as={motion.div}
        {...cityDropdownMotion(animationsDisabled)}
        $isDarkMode={isDarkMode}
      >
        <ReorderHint $isDarkMode={isDarkMode}>
          {i18n.t("ui.App.potiahnitZaShchobZminyty")}
        </ReorderHint>
        <Reorder.Group
          as="ul"
          axis="y"
          values={reorderIds}
          onReorder={handleReorderPreview}
          layoutScroll
          style={{ margin: 0, padding: 0, maxHeight: 300, overflowY: "auto" }}
        >
          {reorderIds.map((id, index) =>
            reorderLabelById[id] ? (
              <ReorderRow
                key={id}
                item={{ ...reorderLabelById[id], label: shownName(reorderLabelById[id].label) }}
                index={index}
                isDarkMode={isDarkMode}
                onDragEnd={commitReorder}
              />
            ) : null,
          )}
        </Reorder.Group>
      </CityJumpDropdown>
    )}
    {isCityJumpOpen && (
      <CityJumpDropdown
        key="search"
        as={motion.div}
        {...cityDropdownMotion(animationsDisabled)}
        $isDarkMode={isDarkMode}
      >
        <CityJumpSearchBox $isDarkMode={isDarkMode}>
        <FaMagnifyingGlass aria-hidden="true" />
        <CityJumpInput
          type="search"
          autoFocus
          $isDarkMode={isDarkMode}
          value={cityQuery}
          placeholder={i18n.t("ui.App.nazvaMista")}
          aria-label={i18n.t("ui.App.poshukSeredStvorenykhKartok")}
          onChange={(e) => setCityQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && matchingCities.length > 0) {
              jumpTo(matchingCities[0].index);
            }
          }}
        />
        </CityJumpSearchBox>
        <CityJumpList>
          <AnimatePresence initial={false}>
          {matchingCities.map(({ label, index }) => (
            <CityJumpItem
              as={motion.li}
              {...cityRowMotion(animationsDisabled)}
              key={`city-jump-${items[index]?.id ?? index}`}
              $active={index === activeIndex}
              $isDarkMode={isDarkMode}
            >
              <button type="button" title={label} onClick={() => jumpTo(index)}>
                {index + 1}. {shownName(label)}
                {items[index]?.isServer && <ServerBolt />}
              </button>
              {renderDeleteButton(index)}
            </CityJumpItem>
          ))}
          </AnimatePresence>
        </CityJumpList>
        {matchingCities.length === 0 && (
          <CityJumpEmpty $isDarkMode={isDarkMode}>{i18n.t("ui.App.takohoMistaNemaieSered")}</CityJumpEmpty>
        )}
      </CityJumpDropdown>
    )}
    </AnimatePresence>
  </CityJumpWrapper>
);

export default CityJump;
