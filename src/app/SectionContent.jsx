import { memo, Suspense } from "react";
import { findServerCity } from "../utils/serverCities.js";
import { AihelpTitle } from "../components/Weather/weatherShared.js";
import { FaCloudSun } from "react-icons/fa";
import i18n from "../i18n/i18n.js";
import {
  WeatherTitleRowSlot, WeatherTitleContent, EmptyWeatherNote,
} from "../components/WeatherCarousel/WeatherTitle.jsx";
import { WeatherCarousel } from "../components/WeatherCarousel/WeatherCarousel.jsx";
import { WeatherCardSkeleton } from "../components/WeatherCarousel/WeatherCardSkeleton.jsx";
import {
  WeatherCardComponent, OtherCitiesWeather, CityRecords, InformerBanner,
} from "./lazyComponents.jsx";
import { LazyClimateMap } from "../components/ClimateMap/LazyClimateMap.jsx";

export const SectionContent = memo(
  ({
    section,
    isDarkMode,
    isStickyBgMode,
    isLocationEnabled,
    handleRefreshCard,
    handleDeleteCard,
    handleRenameCard,
    setIsLocationEnabled,
    user,
    customHolidayName,
    weatherCards,
    cardsHydrated,
    weatherCardLayout,
    heroDateString,
    hideGpsCard,
    onReorderCards,
    onSwapCards,
    onRetryWeather,
  }) => {
    if (!section) return null;

    if (section.key === "weather") {
      return (
        <div id="weather">
          <WeatherTitleRowSlot cardsCount={weatherCards.length} cardsHydrated={cardsHydrated}>
            <AihelpTitle
              $isStickyBgMode={isStickyBgMode}
              $isDarkMode={isDarkMode}
            >
              <WeatherTitleContent>
                <FaCloudSun aria-hidden="true" />
                {i18n.t("ui.App.pohoda")}
              </WeatherTitleContent>
            </AihelpTitle>
          </WeatherTitleRowSlot>
          {hideGpsCard && weatherCards.length === 0 && (
            <EmptyWeatherNote $isDarkMode={isDarkMode}>
              {i18n.t("ui.App.gpsKartkuVymknenoV")}
              <button
                type="button"
                onClick={() =>
                  document.getElementById("hero")?.scrollIntoView({ behavior: "smooth" })
                }
              >
                {i18n.t("ui.App.dodatyMistoCherezPoshuk")}
              </button>
            </EmptyWeatherNote>
          )}
          <WeatherCarousel
            isDarkMode={isDarkMode}
            labels={weatherCards.map((card) => card.locationName)}
            items={weatherCards.map((card) => ({
              id: card.id,
              label: card.locationName || i18n.t("ui.App.kartka2"),
              isMain: !!card.isMain,
              // Блискавка: погоду для цього міста готує сервер Стихії
              isServer: !!findServerCity(card.lat, card.lon),
            }))}
            onReorder={onReorderCards}
            onSwap={onSwapCards}
            onDelete={handleDeleteCard}
            title={i18n.t("ui.App.pohoda")}
          >
            {weatherCards.length === 0 && !hideGpsCard && (
              <div key="weather-skeleton">
                <WeatherCardSkeleton isDarkMode={isDarkMode} onRetry={onRetryWeather} />
              </div>
            )}
            {weatherCards.map((card, index) => {
              const isExtremeTemp =
                card.current.tempNum > 30 || card.current.tempNum < -30;
              const isExtremeWind = card.current.windNum > 10;
              const isExtremeUV = card.current.uv_index > 7;
              return (
                <div key={card.id}>
                  <Suspense fallback={<WeatherCardSkeleton isDarkMode={isDarkMode} />}>
                  <WeatherCardComponent
                    isStickyBgMode={isStickyBgMode}
                    user={user}
                    card={card}
                    isDarkMode={isDarkMode}
                    isLocationEnabled={isLocationEnabled}
                    isExtremeTemp={isExtremeTemp}
                    isExtremeWind={isExtremeWind}
                    isExtremeUV={isExtremeUV}
                    index={index}
                    totalCards={weatherCards.length}
                    handleRefreshCard={handleRefreshCard}
                    handleDeleteCard={handleDeleteCard}
                    handleRenameCard={handleRenameCard}
                    setIsLocationEnabled={setIsLocationEnabled}
                    customHolidayName={customHolidayName}
                    layout={weatherCardLayout}
                    currentTimeString={heroDateString}
                  />
                  </Suspense>
                </div>
              );
            })}
          </WeatherCarousel>
          <Suspense fallback={null}>
            <OtherCitiesWeather isDarkMode={isDarkMode} isStickyBgMode={isStickyBgMode} />
          </Suspense>
          <Suspense fallback={null}>
            <CityRecords isDarkMode={isDarkMode} isStickyBgMode={isStickyBgMode} />
          </Suspense>
        </div>
      );
    }
    if (section.key === "informer") {
      return (
        // -5px: між розділами 10px, а банер стоїть щільніше — 5px до блоку над ним
        <div id="informer" style={{ marginTop: -5 }}>
          <Suspense fallback={null}>
            <InformerBanner isDarkMode={isDarkMode} isStickyBgMode={isStickyBgMode} />
          </Suspense>
        </div>
      );
    }
    //{section.key === "puzzles" && <Puzzles />}
    return (
      <div id={section.key}>
        {section.key === "map" && (
          <LazyClimateMap
            isDarkMode={isDarkMode}
            isStickyBgMode={isStickyBgMode}
            // Власні картки — точками на «Карті Стихії» (бета, лише localhost)
            weatherCards={import.meta.env.DEV ? weatherCards : undefined}
            // Поки GPS на картці вимкнено, головна картка — звичайна, без позначки GPS
            gpsEnabled={import.meta.env.DEV ? isLocationEnabled : undefined}
          />
        )}
        {section.key === "prison" && <Prison />}
      </div>
    );
  },
);
