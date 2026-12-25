import CardBgThumb from "../Weather/CardBgThumb";
import { MdDragIndicator } from "react-icons/md";
import { DEFAULT_CARD_BG } from "../Weather/weatherShared.js";
import { FaCloudSun } from "react-icons/fa";
import i18n from "../../i18n/i18n.js";
import { AnimatePresence, Reorder } from "framer-motion";
import {
  togglePrefFlag, CAROUSEL_ARROWS_HIDDEN_KEY, CAROUSEL_NUMBERS_HIDDEN_KEY,
} from "../../utils/betaFeatures";
import { FaArrowsUpDown, FaEyeSlash } from "react-icons/fa6";
import { cityRowMotion, CityJumpInput, CityJumpEmpty } from "./cityJumpStyles.js";
import {
  sidebarReorderGroupStyle, CitySidebarShell, CitySidebar, CitySidebarTop, CitySidebarTitle,
  CitySidebarHeader, CitySidebarIconButton, CitySidebarList, CitySidebarTile, CitySidebarTileName,
  CitySidebarTileSub, CitySidebarDragHandle, CitySidebarFooterTitle, CitySidebarFooter,
} from "./citySidebarStyles.js";
import { SwitchGlyph, SwitchCaption } from "./carouselStyles.js";
import { WeatherTitleContent } from "./WeatherTitle.jsx";
import { ReorderHint, ReorderRow } from "./ReorderRow.jsx";
import { ServerBolt } from "./ServerBolt.jsx";
import { SidebarReorderItem } from "./SidebarReorderItem.jsx";

// Планшет і ПК: бокова панель міст зліва від карток
const CitySidebarPanel = ({
  isCitySidebarHidden, animationsDisabled, sidebarBox, handleSidebarTransitionEnd, isDarkMode,
  title, childCount, onReorder, isSidebarReorder, reorderIds, handleReorderPreview, cityQuery,
  setSidebarList, sidebarRows, handleSidebarReorder, matchingCities, labels, showArrows,
  showNumbers, setIsSidebarReorder, reorderLabelById, shownName, commitReorder, setCityQuery,
  jumpTo, pageIds, activeIndex, items, commitSidebarOrder, confirmDeleteId, cardBgs, onSwap,
  renderDeleteButton, renderSidebarDeleteConfirm, moveTile,
}) => (
  <CitySidebarShell
    $collapsed={isCitySidebarHidden}
    $noAnim={animationsDisabled}
    style={sidebarBox ? { marginTop: sidebarBox.top, height: sidebarBox.height } : undefined}
    onTransitionEnd={handleSidebarTransitionEnd}
    inert={isCitySidebarHidden}
    aria-hidden={isCitySidebarHidden || undefined}
  >
  <CitySidebar
    $isDarkMode={isDarkMode}
    $collapsed={isCitySidebarHidden}
    $noAnim={animationsDisabled}
    aria-label={i18n.t("ui.App.moiMista")}
    style={sidebarBox ? { height: "100%", maxHeight: "none" } : undefined}
  >
    <CitySidebarTop>
    {title && (
      <CitySidebarTitle>
        <WeatherTitleContent>
          <FaCloudSun aria-hidden="true" />
          {title}
        </WeatherTitleContent>
      </CitySidebarTitle>
    )}
    <CitySidebarHeader>
      <span title={i18n.t("ui.App.moiMista2", { childCount: childCount })}>{i18n.t("ui.App.mista")}{childCount})</span>
      {onReorder && (
        <CitySidebarIconButton
          type="button"
          $active={isSidebarReorder}
          aria-pressed={isSidebarReorder}
          title={i18n.t("ui.App.zminytyPoriadokKartokBeta")}
          aria-label={i18n.t("ui.App.zminytyPoriadokKartokBeta")}
          onClick={() => setIsSidebarReorder((on) => !on)}
        >
          <FaArrowsUpDown aria-hidden="true" />
        </CitySidebarIconButton>
      )}
    </CitySidebarHeader>
    </CitySidebarTop>
    {isSidebarReorder && onReorder ? (
      <>
        <ReorderHint $isDarkMode={isDarkMode}>{i18n.t("ui.App.tiahnitZaBeta")}</ReorderHint>
        <Reorder.Group
          as="ul"
          axis="y"
          values={reorderIds}
          onReorder={handleReorderPreview}
          layoutScroll
          style={sidebarReorderGroupStyle}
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
      </>
    ) : (
      <>
        <CityJumpInput
          type="search"
          $isDarkMode={isDarkMode}
          value={cityQuery}
          placeholder={i18n.t("ui.App.poshuk")}
          aria-label={i18n.t("ui.App.poshukSeredStvorenykhKartok")}
          onChange={(e) => setCityQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && matchingCities.length > 0) {
              jumpTo(matchingCities[0].index);
            }
          }}
        />
        <CitySidebarList
          ref={setSidebarList}
          as={Reorder.Group}
          axis="y"
          layoutScroll
          values={sidebarRows.map(({ index }) => pageIds[index])}
          onReorder={handleSidebarReorder}
        >
          <AnimatePresence initial={false}>
          {sidebarRows.map(({ label, index }) => {
            const isActive = index === activeIndex;
            // «Жмеринка (Вінницька обл., Україна)» → назва + «Вінницька обл., Україна»;
            // без дужок — як раніше, по першій комі
            // (лише формат бази з областю; у «Попівка, … район, … область (UA)» дужки — код країни)
            const parenAll = label.match(/^(.*?)\s*\((.*)\)\s*$/);
            const paren = parenAll && /обл\.|Україна/.test(parenAll[2]) ? parenAll : null;
            const [cityName, ...rest] = paren ? [paren[1]] : label.split(",");
            // Короткий режим: лише назва; область показуємо, тільки щоб розрізнити однакові
            const isShort = shownName(label) !== label;
            const cityRest = isShort ? "" : paren ? paren[2].trim() : rest.join(",").trim();
            const cardId = items[index]?.id;
            return (
              <SidebarReorderItem
                {...cityRowMotion(animationsDisabled)}
                key={`city-sidebar-${cardId ?? index}`}
                value={pageIds[index]}
                onDragEnd={commitSidebarOrder}
                data-active={isActive ? "true" : undefined}
                $confirm={confirmDeleteId === cardId}
              >
                {(dragControls, isLifted) => (
                <>
                <CitySidebarTile
                  data-skin-photo=""
                  type="button"
                  title={label}
                  $active={isActive}
                  $lifted={isLifted}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => jumpTo(index)}
                  onKeyDown={(e) => {
                    if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
                    e.preventDefault();
                    moveTile(index, e.key === "ArrowUp" ? -1 : 1);
                  }}
                >
                  <CardBgThumb src={cardBgs[cardId] || DEFAULT_CARD_BG} />
                  <CitySidebarTileName>
                    <span className="city-name">{index + 1}. {isShort ? shownName(label) : cityName.trim()}</span>
                    {items[index]?.isServer && <ServerBolt />}
                  </CitySidebarTileName>
                  {cityRest && <CitySidebarTileSub>{cityRest}</CitySidebarTileSub>}
                </CitySidebarTile>
                {onSwap && !cityQuery.trim() && (
                  <CitySidebarDragHandle
                    type="button"
                    title={i18n.t("climateMap.dragHint")}
                    aria-label={i18n.t("climateMap.dragItem", { title: label })}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      dragControls.start(e);
                    }}
                  >
                    <MdDragIndicator aria-hidden="true" />
                  </CitySidebarDragHandle>
                )}
                {renderDeleteButton(index, { plain: true })}
                {/* Поява й зникнення (і «Ні», і самоскасування) — плавні */}
                <AnimatePresence>
                  {confirmDeleteId === cardId && cardId != null && renderSidebarDeleteConfirm(index)}
                </AnimatePresence>
                </>
                )}
              </SidebarReorderItem>
            );
          })}
          </AnimatePresence>
        </CitySidebarList>
        {matchingCities.length === 0 && labels.length > 0 && (
          <CityJumpEmpty $isDarkMode={isDarkMode}>{i18n.t("ui.App.nemaieTakohoMista")}</CityJumpEmpty>
        )}
      </>
    )}
    {/* Окремо вмикаємо/вимикаємо стрілки ◀ ▶ і номери 1, 2, 3… */}
    <CitySidebarFooterTitle>
      <FaEyeSlash aria-hidden="true" />
      {i18n.t("ui.App.prykhovatyElementy")}
    </CitySidebarFooterTitle>
    <CitySidebarFooter>
      <CitySidebarIconButton
        type="button"
        data-skin-btn=""
        role="switch"
        $active={showArrows}
        aria-checked={showArrows}
        title={showArrows ? i18n.t("ui.App.skhovatyStrilky") : i18n.t("ui.App.pokazatyStrilky")}
        aria-label={i18n.t("ui.App.strilkyHortanniaKartok")}
        onClick={() => togglePrefFlag(CAROUSEL_ARROWS_HIDDEN_KEY)}
      >
        <SwitchGlyph $off={!showArrows}>◀▶</SwitchGlyph>
        <SwitchCaption>{i18n.t("ui.App.strilkyKorotko")}</SwitchCaption>
      </CitySidebarIconButton>
      <CitySidebarIconButton
        type="button"
        data-skin-btn=""
        role="switch"
        $active={showNumbers}
        aria-checked={showNumbers}
        title={showNumbers ? i18n.t("ui.App.skhovatyNomeryKartok") : i18n.t("ui.App.pokazatyNomeryKartok")}
        aria-label={i18n.t("ui.App.nomeryKartok")}
        onClick={() => togglePrefFlag(CAROUSEL_NUMBERS_HIDDEN_KEY)}
      >
        <SwitchGlyph $off={!showNumbers}>123</SwitchGlyph>
        <SwitchCaption>{i18n.t("ui.App.nomeryKorotko")}</SwitchCaption>
      </CitySidebarIconButton>
    </CitySidebarFooter>
  </CitySidebar>
  </CitySidebarShell>
);

export default CitySidebarPanel;
