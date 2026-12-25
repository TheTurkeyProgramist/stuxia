import React, { useState, useEffect, useCallback, useRef } from "react";
import { useHoldReorder } from "../../utils/useHoldReorder.js";
import { swapIds } from "../ClimateMap/sourceDockOrder.js";
import i18n from "../../i18n/i18n.js";
import { useAnimationsDisabled } from "../../utils/animationsPref";
import { displayPlace, useShortPlaceNames } from "../../utils/placeName.js";
import {
  usePrefValue, CITY_SIDEBAR_HIDDEN_KEY, CAROUSEL_ARROWS_HIDDEN_KEY, CAROUSEL_NUMBERS_HIDDEN_KEY,
} from "../../utils/betaFeatures";
import { useMediaQuery, WIDE_WEATHER_ROW_QUERY } from "./useMediaQuery.js";
import {
  setLastActiveWeatherCardId, WEATHER_ACTIVE_CARD_EVENT,
} from "./weatherCarouselEvents.js";
import {
  WeatherCarouselWrapper, WeatherCarouselLayout, CarouselMain, WeatherCardsContainer, CarouselNav,
  CarouselNumberArrow, CarouselNumberTrack, CarouselSideButton,
} from "./carouselStyles.js";
import { useCarouselArrowY } from "./useCarouselArrowY.js";
import { useCarouselScroll } from "./useCarouselScroll.js";
import { useCityDelete } from "./useCityDelete.jsx";
import { usePageNumbers } from "./usePageNumbers.jsx";
import { useSidebarBox } from "./useSidebarBox.js";
import { useSidebarCardBgs } from "./useSidebarCardBgs.js";
import CityJump from "./CityJump.jsx";
import CitySidebarPanel from "./CitySidebarPanel.jsx";

// Скільки карток ліворуч і праворуч від видимої тримати змонтованими
const CAROUSEL_MOUNT_RADIUS = 1;

export const WeatherCarousel = ({ children, labels = [], items = [], onReorder, onSwap, onDelete, isDarkMode, title }) => {
  // З 768px (планшет/ПК) пошук міст — бокова панель зліва, на телефоні — випадаючий список
  const isWideRow = useMediaQuery(WIDE_WEATHER_ROW_QUERY);
  const [isSidebarReorder, setIsSidebarReorder] = useState(false);
  // Назви в списках міст: короткі чи повні (пошук іде за повною)
  const shortNames = useShortPlaceNames();
  const shownName = (label) => displayPlace(label, shortNames, labels);
  const sidebarListRef = useRef(null);
  const scrollRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [cityQuery, setCityQuery] = useState("");
  const [isCityJumpOpen, setIsCityJumpOpen] = useState(false);
  const [isReorderOpen, setIsReorderOpen] = useState(false);
  // Порядок у списку під час перетягування; у картки застосовується, коли палець/мишу відпустили
  const [reorderIds, setReorderIds] = useState([]);
  const reorderIdsRef = useRef([]);
  const pendingActiveIdRef = useRef(null);
  const cityJumpRef = useRef(null);
  const itemsKey = items.map((item) => item.id).join("|");

  useEffect(() => {
    const ids = items.map((item) => item.id);
    reorderIdsRef.current = ids;
    setReorderIds(ids);
    // Лише коли змінився склад/порядок карток, а не на кожен рендер
  }, [itemsKey]);

  // Бету вимкнули, поки список був відкритий
  useEffect(() => {
    if (!onReorder) {
      setIsReorderOpen(false);
      setIsSidebarReorder(false);
    }
  }, [onReorder]);

  useEffect(() => {
    if (!isCityJumpOpen && !isReorderOpen) return undefined;
    const closeAll = () => {
      setIsCityJumpOpen(false);
      setIsReorderOpen(false);
    };
    const handleOutside = (e) => {
      if (cityJumpRef.current && !cityJumpRef.current.contains(e.target)) {
        closeAll();
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") closeAll();
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isCityJumpOpen, isReorderOpen]);

  const childrenArray = React.Children.toArray(children);
  const childCount = childrenArray.length;
  const animationsDisabled = useAnimationsDisabled();

  const { carouselMainRef } = useCarouselArrowY({ childCount, scrollRef });

  const activeItemId = items[activeIndex]?.id ?? null;
  useEffect(() => {
    setLastActiveWeatherCardId(activeItemId);
    window.dispatchEvent(new CustomEvent(WEATHER_ACTIVE_CARD_EVENT, { detail: { id: activeItemId } }));
  }, [activeItemId]);

  const { scrollToIndex, changeSlide, jumpTo } = useCarouselScroll({
    activeIndex, childCount, animationsDisabled, items, scrollRef, setActiveIndex,
    setIsCityJumpOpen, setCityQuery,
  });

  const handleReorderPreview = (ids) => {
    reorderIdsRef.current = ids;
    setReorderIds(ids);
  };

  // Відпустили картку в списку — переставляємо самі картки, а на екрані лишаємо ту, що була
  const commitReorder = () => {
    const nextIds = reorderIdsRef.current;
    if (!onReorder || nextIds.join("|") === itemsKey) return;
    pendingActiveIdRef.current = items[activeIndex]?.id ?? null;
    onReorder(nextIds);
  };

  useEffect(() => {
    const activeId = pendingActiveIdRef.current;
    if (activeId === null) return;
    pendingActiveIdRef.current = null;
    const nextIndex = items.findIndex((item) => item.id === activeId);
    if (nextIndex === -1) return;
    setActiveIndex(nextIndex);
    requestAnimationFrame(() => {
      const container = scrollRef.current;
      const card = container?.children[nextIndex];
      if (card) container.scrollTo({ left: card.offsetLeft, behavior: "auto" });
    });
    // Спрацьовує, коли App застосував новий порядок карток
  }, [itemsKey]);

  const { confirmDeleteId, renderSidebarDeleteConfirm, renderDeleteButton } = useCityDelete({
    isCityJumpOpen, childCount, setIsCityJumpOpen, items, activeIndex, pendingActiveIdRef, onDelete,
    animationsDisabled,
  });

  // Номери карток під каруселлю: затиснув і перетягнув — картки міняються місцями
  const pageIds = items.map((item) => String(item.id));
  const pageDrag = useHoldReorder(pageIds, (next) => {
    if (!onSwap) return;
    pendingActiveIdRef.current = items[activeIndex]?.id ?? null;
    onSwap(next.map((id) => items[pageIds.indexOf(id)].id));
  });

  // Плитки міст у боковій панелі: тягнуть за ручку ⠿. З клавіатури — Alt + стрілки вгору/вниз.
  // Поки тягнуть — порядок лише в панелі; відпустили — переставляємо самі картки
  const pageIdsKey = pageIds.join("|");
  const [sidebarOrder, setSidebarOrder] = useState(null);
  const sidebarOrderRef = useRef(null);
  useEffect(() => {
    sidebarOrderRef.current = null;
    setSidebarOrder(null);
  }, [pageIdsKey]);
  const handleSidebarReorder = (next) => {
    sidebarOrderRef.current = next;
    setSidebarOrder(next);
  };
  const commitSidebarOrder = () => {
    const next = sidebarOrderRef.current;
    sidebarOrderRef.current = null;
    if (!onSwap || !next || next.join("|") === pageIdsKey) {
      setSidebarOrder(null);
      return;
    }
    // Новий порядок лишається на екрані, доки картки не переставляться (без стрибка назад)
    pendingActiveIdRef.current = items[activeIndex]?.id ?? null;
    onSwap(next.map((id) => items[pageIds.indexOf(id)].id));
  };
  const setSidebarList = useCallback((node) => {
    sidebarListRef.current = node;
  }, []);
  const moveTile = (index, dir) => {
    const target = index + dir;
    if (!onSwap || target < 0 || target >= items.length) return;
    pendingActiveIdRef.current = items[activeIndex]?.id ?? null;
    onSwap(swapIds(pageIds, pageIds[index], pageIds[target]).map((id) => items[pageIds.indexOf(id)].id));
  };

  const { setNumberTrack, renderPageButtons } = usePageNumbers({
    pageDrag, activeIndex, childCount, isWideRow, pageIds, items, setActiveIndex, scrollToIndex,
  });

  const reorderLabelById = Object.fromEntries(items.map((item) => [item.id, item]));

  const normalizedQuery = cityQuery.trim().toLowerCase();
  const matchingCities = labels
    .map((label, index) => ({ label: label || i18n.t("ui.App.kartka", { v0: index + 1 }), index }))
    .filter(({ label }) => !normalizedQuery || label.toLowerCase().includes(normalizedQuery));

  const showArrows = usePrefValue(CAROUSEL_ARROWS_HIDDEN_KEY, "false") !== "true";
  const showNumbers = usePrefValue(CAROUSEL_NUMBERS_HIDDEN_KEY, "false") !== "true";

  const cityJumpBlock = childCount > 1 && (
        <CityJump
          cityJumpRef={cityJumpRef}
          title={title}
          isDarkMode={isDarkMode}
          isCityJumpOpen={isCityJumpOpen}
          childCount={childCount}
          onReorder={onReorder}
          isReorderOpen={isReorderOpen}
          showArrows={showArrows}
          showNumbers={showNumbers}
          animationsDisabled={animationsDisabled}
          reorderIds={reorderIds}
          handleReorderPreview={handleReorderPreview}
          cityQuery={cityQuery}
          matchingCities={matchingCities}
          setIsReorderOpen={setIsReorderOpen}
          setIsCityJumpOpen={setIsCityJumpOpen}
          reorderLabelById={reorderLabelById}
          shownName={shownName}
          commitReorder={commitReorder}
          setCityQuery={setCityQuery}
          jumpTo={jumpTo}
          items={items}
          activeIndex={activeIndex}
          renderDeleteButton={renderDeleteButton}
        />
      );

  // Сховати/показати — плитка «Сховати панель» у меню картки.
  // Схована панель лишається в розмітці згорнутою (ширина 0) — так згортання й розгортання плавні
  const isCitySidebarHidden = usePrefValue(CITY_SIDEBAR_HIDDEN_KEY, "false") === "true";
  // З планшета панель є завжди — навіть з однією карткою чи поки картки вантажаться
  const hasCitySidebar = isWideRow;

  // Після згортання/розгортання ширина карток змінилась — ставимо поточну точно на місце
  const handleSidebarTransitionEnd = (e) => {
    if (e.target !== e.currentTarget || e.propertyName !== "flex-basis") return;
    const container = scrollRef.current;
    const card = container?.children[activeIndex];
    if (card) container.scrollTo({ left: card.offsetLeft, behavior: "auto" });
  };

  const { sidebarBox, numbersInCard, numbersCenterY } = useSidebarBox({
    isWideRow, activeIndex, childCount, scrollRef,
  });

  const { cardBgs } = useSidebarCardBgs({ itemsKey, hasCitySidebar, items });

  // Поточне місто в панелі завжди видно: підкручуємо лише сам список, а не сторінку
  useEffect(() => {
    const list = sidebarListRef.current;
    if (!list) return;
    const activeItem = list.querySelector('[data-active="true"]');
    if (!activeItem) return;
    const itemTop = activeItem.offsetTop;
    const itemBottom = itemTop + activeItem.offsetHeight;
    if (itemTop < list.scrollTop) {
      list.scrollTop = itemTop;
    } else if (itemBottom > list.scrollTop + list.clientHeight) {
      list.scrollTop = itemBottom - list.clientHeight;
    }
  }, [activeIndex, hasCitySidebar, isSidebarReorder]);

  // Рядки панелі: з пошуком — знайдені, інакше — у порядку, який зараз тягнуть
  const sidebarRows = cityQuery.trim()
    ? matchingCities
    : (sidebarOrder || pageIds)
        .map((id) => matchingCities.find((city) => pageIds[city.index] === id))
        .filter(Boolean);

  const citySidebar = hasCitySidebar && (
    <CitySidebarPanel
      isCitySidebarHidden={isCitySidebarHidden}
      animationsDisabled={animationsDisabled}
      sidebarBox={sidebarBox}
      handleSidebarTransitionEnd={handleSidebarTransitionEnd}
      isDarkMode={isDarkMode}
      title={title}
      childCount={childCount}
      onReorder={onReorder}
      isSidebarReorder={isSidebarReorder}
      reorderIds={reorderIds}
      handleReorderPreview={handleReorderPreview}
      cityQuery={cityQuery}
      setSidebarList={setSidebarList}
      sidebarRows={sidebarRows}
      handleSidebarReorder={handleSidebarReorder}
      matchingCities={matchingCities}
      labels={labels}
      showArrows={showArrows}
      showNumbers={showNumbers}
      setIsSidebarReorder={setIsSidebarReorder}
      reorderLabelById={reorderLabelById}
      shownName={shownName}
      commitReorder={commitReorder}
      setCityQuery={setCityQuery}
      jumpTo={jumpTo}
      pageIds={pageIds}
      activeIndex={activeIndex}
      items={items}
      commitSidebarOrder={commitSidebarOrder}
      confirmDeleteId={confirmDeleteId}
      cardBgs={cardBgs}
      onSwap={onSwap}
      renderDeleteButton={renderDeleteButton}
      renderSidebarDeleteConfirm={renderSidebarDeleteConfirm}
      moveTile={moveTile}
    />
  );

  return (
    <WeatherCarouselWrapper>
      <WeatherCarouselLayout>
      {citySidebar}
      <CarouselMain ref={carouselMainRef}>
      {!isWideRow && cityJumpBlock}
      {/* data-card-numbers: номери 1, 2, 3… стоять у картці — вона лишає під них смугу внизу,
          щоб кнопки не лягали на плитки (див. MainBannerArea у card/styles/cardLayoutStyles.js) */}
      <WeatherCardsContainer
        ref={scrollRef}
        data-glued={childCount > 1 ? "" : undefined}
        data-numbers-hidden={childCount > 1 && !showNumbers ? "" : undefined}
        data-no-anim={animationsDisabled ? "" : undefined}
        data-card-numbers={isWideRow && showNumbers && childCount > 1 ? "" : undefined}
      >
        {/* Монтуємо лише видиму картку та сусідні; далекі — порожні заглушки тієї ж ширини, щоб не тримати їх у пам'яті */}
        {childrenArray.map((child, i) =>
          Math.abs(i - activeIndex) <= CAROUSEL_MOUNT_RADIUS ? (
            child
          ) : (
            <div key={child.key} aria-hidden="true" />
          ),
        )}
      </WeatherCardsContainer>
      {childCount > 1 && (
        <CarouselNav
          ref={numbersInCard ? pageDrag.containerRef : undefined}
          $inCard={numbersInCard}
          $hidden={!showNumbers}
          $noAnim={animationsDisabled}
          inert={!showNumbers}
          aria-hidden={!showNumbers || undefined}
          style={
            numbersInCard
              ? {
                  left: sidebarBox.mainLeft,
                  width: sidebarBox.mainWidth,
                  top: numbersCenterY,
                }
              : undefined
          }
        >
          {numbersInCard ? (
            renderPageButtons(false)
          ) : (
            <>
              <CarouselNumberArrow type="button" aria-label={i18n.t("ui.App.poperedniaKartka")} onClick={() => jumpTo((activeIndex - 1 + childCount) % childCount)}>
                ‹
              </CarouselNumberArrow>
              <CarouselNumberTrack ref={setNumberTrack}>{renderPageButtons(true)}</CarouselNumberTrack>
              <CarouselNumberArrow type="button" aria-label={i18n.t("ui.App.nastupnaKartka")} onClick={() => jumpTo((activeIndex + 1) % childCount)}>
                ›
              </CarouselNumberArrow>
            </>
          )}
        </CarouselNav>
      )}
      {childCount > 1 && (
        <>
          <CarouselSideButton
            type="button"
            $direction="previous"
            $hidden={!showArrows}
            $noAnim={animationsDisabled}
            inert={!showArrows}
            aria-hidden={!showArrows || undefined}
            aria-label={i18n.t("ui.App.poperedniaKartka")}
            onClick={() => changeSlide(-1)}
          >
            ◀
          </CarouselSideButton>
          <CarouselSideButton
            type="button"
            $direction="next"
            $hidden={!showArrows}
            $noAnim={animationsDisabled}
            inert={!showArrows}
            aria-hidden={!showArrows || undefined}
            aria-label={i18n.t("ui.App.nastupnaKartka")}
            onClick={() => changeSlide(1)}
          >
            ▶
          </CarouselSideButton>
        </>
      )}
      </CarouselMain>
      </WeatherCarouselLayout>
    </WeatherCarouselWrapper>
  );
};
