// Міста для тесту: Дубай (>30°C), Якутськ (<-30°C), Кейптаун (вітер >10 м/с). Графік have погодинну перевірку вітру та деталізовані причини небезпеки в підказках.
import { useState, useEffect, useCallback, Suspense, useRef, lazy } from "react";
import { setHour12 } from "./utils/timeFormat.js";
import localforage from "localforage";
import { getPref } from "./utils/prefsStore.js";
import { initPushNotifications, setPushPlaces } from "./utils/pushNotifications.js";
import {
  claimPendingReferral,
  trackInviteeActivity,
  BADGES,
  INVITE_ACTIVE_DAYS,
} from "./utils/referral.js";
import WeatherViewOffer from "./components/DominoTutorial/WeatherViewOffer.jsx";
import fogBackground from "./media/backgrounds/scenes/foggy-forest-loader.webp";
import userDefault from "./media/ui/user-placeholder.webp";
import turkeys from "./media/turkeys/kate.webp";
// Ресурси для фонового завантаження кат-сцени
import startImage from "./media/backgrounds/scenes/foggy-forest-loader.webp";
import { DEFAULT_SITE_SECTIONS } from "./components/Header/Menu.jsx";
import { useBgMusicSuspended } from "./utils/bgMusicSuspend";
import "./App.css";
import Header from "./components/Header/Header.jsx";
import SupportBanner from "./components/Support/SupportBanner.jsx";
import Hero from "./components/Hero/Hero.jsx";
import HeroClock from "./components/Hero/HeroClock.jsx";
import { DecoratorProvider } from "./components/Decorator/DecoratorContext.jsx";
import DecoratorOverlay from "./components/Decorator/DecoratorOverlay.jsx";
import SiteContextMenu from "./components/SiteContextMenu.jsx";
import { syncClock } from "./utils/serverClock";
import { useLanguageEffect } from "./i18n/useI18nHelpers.js";
import i18n from "./i18n/i18n.js";
import toast from "react-hot-toast";
import { MotionConfig } from "framer-motion";
import { useAnimationsDisabled } from "./utils/animationsPref";
import MapScrollButton from "./components/MapScrollButton";
import { useBeta } from "./utils/betaFeatures";
import DominoTutorial from "./components/DominoTutorial/DominoTutorial";
import SingleDeviceGuard from "./components/SingleDeviceGuard";
import { TutorialProvider } from "./components/DominoTutorial/TutorialContext.jsx";
import { maxCustomCardsFor, MAX_DAILY_CARD_ADDITIONS } from "./app/weather/cardLimits.js";
import { StyledSectionContainer, GlobalFilterLock, ThemeWrapper } from "./app/appStyles.js";
import AppFooter from "./app/AppFooter.jsx";
import { SectionContent } from "./app/SectionContent.jsx";
import { useHeroBgState } from "./app/hooks/useHeroBgState.js";
import { useSiteModals } from "./app/hooks/useSiteModals.js";
import { useBgMusicState } from "./app/hooks/useBgMusicState.js";
import { useAppHydration } from "./app/hooks/useAppHydration.js";
import { usePersistPlaybackPrefs } from "./app/hooks/usePersistPlaybackPrefs.js";
import { useLoadingPhrase } from "./app/hooks/useLoadingPhrase.js";
import { useSiteFont } from "./app/hooks/useSiteFont.js";
import { useWeatherCardsUpkeep } from "./app/hooks/useWeatherCardsUpkeep.js";
import { useFetchWeather } from "./app/weather/useFetchWeather.jsx";
import { useWeatherDangerCheck } from "./app/weather/useWeatherDangerCheck.js";
import { useInitialLocation } from "./app/weather/useInitialLocation.js";
import { useCloudSync } from "./app/hooks/useCloudSync.js";
import { useBgMusicPlayer } from "./app/hooks/useBgMusicPlayer.js";
import { usePersistAppearance } from "./app/hooks/usePersistAppearance.js";
import { useWeatherRefresh } from "./app/weather/useWeatherRefresh.js";
import { useWeatherCardActions } from "./app/weather/useWeatherCardActions.js";
import { useSiteAppearanceActions } from "./app/hooks/useSiteAppearanceActions.js";
import { useSiteCommands } from "./app/hooks/useSiteCommands.js";
import { useQuickWeather } from "./app/weather/useQuickWeather.js";
import AppModals from "./app/AppModals.jsx";

const App = () => {
  useLanguageEffect();
  const [isDarkMode, setIsDarkMode] = useState(true);
  // Тема скролбара на <html> (App.css: світлий повзунок у темній темі, темний у світлій).
  // Окремий атрибут, а не data-theme — той вмикає color-scheme: dark для всіх полів форм.
  useEffect(() => {
    document.documentElement.dataset.scrollTheme = isDarkMode ? "dark" : "light";
  }, [isDarkMode]);
  // Липкий фон за замовчуванням: на планшеті й комп'ютері увімкнений, на телефоні вимкнений
  const [isStickyBgMode, setIsStickyBgMode] = useState(
    () => window.matchMedia?.("(min-width: 768px)").matches ?? false,
  );
  const [hiddenSections, setHiddenSections] = useState([]);
  const [sectionThemes, setSectionThemes] = useState({}); // { weather: false, aihelp: true, ... }
  const [user, setUser] = useState(null);
  // Формат часу з налаштувань діє на всьому сайті, не лише в годиннику головної
  useEffect(() => {
    // Лише коли в акаунті є свій вибір — інакше не затираємо вибраний на цьому пристрої
    if (typeof user?.hour12 === "boolean") setHour12(user.hour12);
  }, [user?.hour12]);
  const userRef = useRef(null);

  useEffect(() => {
    const theme = isDarkMode ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    document.body.dataset.theme = theme;
  }, [isDarkMode]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const heroBgState = useHeroBgState();
  const {
    heroBg, setHeroBg, isHeroBgHydrated, customHeroBgs, setCustomHeroBgs, heroBg2, setHeroBg2,
    heroBg3, setHeroBg3, heroBgMode, setHeroBgMode, bgRatings, setBgRatings, slideshowInterval,
    setSlideshowInterval, heroBgFilterCategory, setHeroBgFilterCategory, heroBgBlur, setHeroBgBlur,
    heroBgPixelation, setHeroBgPixelation, heroBgFocal1, setHeroBgFocal1, heroBgFocal2,
    setHeroBgFocal2, heroBgFocal3, setHeroBgFocal3,
  } = heroBgState;

  const [weatherCardLayout, setWeatherCardLayout] = useState([
    { key: "current", visible: true },
    { key: "ai", visible: true },
    { key: "hourly", visible: true },
    { key: "daily", visible: true },
  ]);

  const [customHolidayName, setCustomHolidayName] = useState("");

  const [currentAvatar, setCurrentAvatar] = useState(userDefault);
  const siteModals = useSiteModals();
  const {
    setIsModalOpen, setIsSettingsModalOpen, setIsVipModalOpen, setIsShopOpen, setIsAchivmentsOpen,
    setIsUserSearchOpen, setHelpQuestion, isInfoOpen, setIsInfoOpen, setIsAuthorsDirectoryOpen,
    isFirstTimeHelpOpen, setIsFirstTimeHelpOpen,
  } = siteModals;
  const [loadingStrategy, setLoadingStrategy] = useState("eager"); // eager, lazy, delayed
  const bgMusicState = useBgMusicState();
  const { sfxVolume } = bgMusicState;
  const [lockFiltersInFs, setLockFiltersInFs] = useState(false);
  const [isFsActive, setIsFsActive] = useState(false);

  // Функція для розрахунку секунд до початку наступної години
  const calculateSecondsUntilNextHour = useCallback(() => {
    const now = new Date();
    const secondsRemaining = 3600 - (now.getMinutes() * 60 + now.getSeconds());
    return secondsRemaining <= 0 ? 3600 : secondsRemaining;
  }, []);

  const weatherCardsRef = useRef([]);
  const appHiddenAtRef = useRef(null);
  const bgAudioRef = useRef(null);
  const bgAudioRef2 = useRef(null); // Для Crossfade
  // Титри та інші сцени можуть тимчасово «відпустити» фонову музику (плавне затихання)
  const bgMusicSuspended = useBgMusicSuspended();
  const [initialBgPosition, setInitialBgPosition] = useState(0);
  const bgPositionApplied = useRef(false);

  const [hasInteracted, setHasInteracted] = useState(false);
  const [isUpdatePending, setIsUpdatePending] = useState(false);
  const [timerFinished, setTimerFinished] = useState(false);
  const [selectedTimezone, setSelectedTimezone] = useState("UTC");
  const [isHydrated, setIsHydrated] = useState(false);

  const [isLocationEnabled, setIsLocationEnabled] = useState(false);
  const [weatherCards, setWeatherCards] = useState([]);
  const hadCardsBeforeRef = useRef(getPref("weather_cards_seen") === "true");

  const [hideDeleteModalUntil, setHideDeleteModalUntil] = useState(0);
  const [siteSections, setSiteSections] = useState([...DEFAULT_SITE_SECTIONS]);

  useAppHydration({
    heroBgState, bgMusicState, setIsDarkMode, setIsStickyBgMode, setSectionThemes,
    setHiddenSections, setUser, setCurrentAvatar, setSelectedTimezone, setLockFiltersInFs,
    setInitialBgPosition, setIsLocationEnabled, hadCardsBeforeRef, setWeatherCards,
    setHideDeleteModalUntil, setCustomHolidayName, setWeatherCardLayout, setIsHydrated,
    setSiteSections, setIsUpdatePending,
  });

  usePersistPlaybackPrefs({ bgMusicState, lockFiltersInFs, isHydrated, isStickyBgMode });
  const { phraseData, loadingPhraseText, phraseParticles } = useLoadingPhrase();

  // Лише те, що видно одразу. Модалки (ШІ, магазин, вхід, налаштування) вантажаться
  // при відкритті: інакше разом з ними на старті тягнулись Firebase (~200 КБ gzip),
  // UserSettingsModal (~45 КБ) і freeWebSearch (~41 КБ).
  const preloadComponents = useCallback(async () => {
    await Promise.all([
      import("./components/News/News.jsx"),
      import("./components/Modals/UserSearchModal.jsx"),
    ]);
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    preloadComponents().catch((error) => {
      console.error("Помилка попереднього завантаження модулів:", error);
    });
  }, [isHydrated, preloadComponents]);

  // Таймер на 8 секунд після старту
  useEffect(() => {
    const timer = setTimeout(() => setTimerFinished(true), 8000);
    return () => clearTimeout(timer);
  }, []);

  useSiteFont({ user });

  // Відстеження взаємодії (клік або скрол)
  useEffect(() => {
    const handleInteraction = () => {
      setHasInteracted(true);
      window.removeEventListener("mousedown", handleInteraction);
      window.removeEventListener("scroll", handleInteraction, true);
      window.removeEventListener("touchstart", handleInteraction);
    };
    window.addEventListener("mousedown", handleInteraction);
    window.addEventListener("scroll", handleInteraction, true);
    window.addEventListener("touchstart", handleInteraction);
    return () => {
      window.removeEventListener("mousedown", handleInteraction);
      window.removeEventListener("scroll", handleInteraction, true);
      window.removeEventListener("touchstart", handleInteraction);
    };
  }, []);

  useEffect(() => {
    if (
      isUpdatePending &&
      timerFinished &&
      hasInteracted &&
      !isFirstTimeHelpOpen
    ) {
      setIsInfoOpen(true);
      setIsUpdatePending(false);
      setIsFirstTimeHelpOpen(true);
      localforage.setItem(
        "last_deployed_version",
        import.meta.env.VITE_DEPLOY_ID,
      );
    }
  }, [isUpdatePending, timerFinished, hasInteracted, isFirstTimeHelpOpen]);

  const { isViewOfferOpen, setIsViewOfferOpen, requestViewOffer } = useWeatherCardsUpkeep({
    weatherCards, isHydrated, hadCardsBeforeRef, setWeatherCards,
  });
  // Бета-функції «Вимкнути GPS-картку» та «Перетягування карток»
  const hideGpsCard = useBeta("hideGpsCard");
  const isDragCardsBeta = useBeta("dragCards");
  const hideGpsCardRef = useRef(hideGpsCard);
  hideGpsCardRef.current = hideGpsCard;
  const maxCustomCards = maxCustomCardsFor(hideGpsCard);
  // { cards, removeCount } — діалог вибору картки, яку прибрати при поверненні GPS-картки
  const [gpsReturnRequest, setGpsReturnRequest] = useState(null);

  // GPS-картку вимкнено — прибираємо її, звідки б вона не з'явилась (кеш, хмара, старий запит)
  useEffect(() => {
    if (hideGpsCard && weatherCards.some((card) => card.isMain)) {
      setWeatherCards((prev) => prev.filter((card) => !card.isMain));
    }
  }, [hideGpsCard, weatherCards]);
  // Скільки карток створено сьогодні (лише для акаунта; лічильник живе у Firestore)
  const [dailyCardAdditions, setDailyCardAdditions] = useState(0);
  useEffect(() => {
    if (!hasInteracted) return undefined;
    const preloadKatScene = async () => {
      const assets = [...new Set([startImage, fogBackground, turkeys])];
      try {
        await Promise.all(assets.map((url) => fetch(url, { cache: "force-cache" })));
      } catch (err) {
        console.warn("Failed to preload KatScene assets:", err);
      }
    };
    const timer = setTimeout(preloadKatScene, 4000);
    return () => clearTimeout(timer);
  }, [hasInteracted]);

  const { fetchWeather } = useFetchWeather({
    hideGpsCardRef, weatherCardsRef, setWeatherCards, userRef, setDailyCardAdditions,
  });

  const { checkWeatherDanger } = useWeatherDangerCheck();

  const { getInitialLocation } = useInitialLocation({
    fetchWeather, isLocationEnabled, hideGpsCard,
  });
  useCloudSync({
    heroBgState, weatherCards, isHydrated, user, isLocationEnabled, siteSections, hiddenSections,
    weatherCardLayout, isStickyBgMode, sectionThemes, isDarkMode, userRef, setDailyCardAdditions,
    weatherCardsRef, getInitialLocation, fetchWeather, setIsDarkMode, setHiddenSections,
    setWeatherCardLayout, setIsStickyBgMode, setSectionThemes, setSiteSections, setWeatherCards,
  });

  const { handleResetBgPosition, skipToNextBgTrack, handleBgMusicEnded } = useBgMusicPlayer({
    bgMusicState, isFsActive, initialBgPosition, bgMusicSuspended, bgAudioRef, bgAudioRef2,
    weatherCardsRef, bgPositionApplied, setInitialBgPosition,
  });

  usePersistAppearance({
    heroBgState, isHydrated, isDarkMode, sectionThemes, hiddenSections, customHolidayName,
    selectedTimezone, weatherCardLayout, loadingStrategy, user, currentAvatar, setCurrentAvatar,
  });

  // Push-сповіщення: щотижневе підтвердження токена й синхронізація налаштувань
  useEffect(() => initPushNotifications(), []);

  // «Запроси друга»: новий акаунт, що прийшов за посиланням, записується як запрошений,
  // а далі раз на добу зараховується день активності (потрібно 3 різні дні, без строку)
  useEffect(() => {
    if (!user?.uid) return;
    const uid = user.uid;
    (async () => {
      const claimed = await claimPendingReferral(user);
      if (claimed) {
        toast.success(
          i18n.t("ui.App.vitaiemoUStykhiiVas", { INVITE_ACTIVE_DAYS: INVITE_ACTIVE_DAYS, INVITE_ACTIVE_DAYS2: INVITE_ACTIVE_DAYS }),
          { duration: 7000 },
        );
        return;
      }
      const res = await trackInviteeActivity(user);
      if (!res?.justCounted) return;
      if (res.justDone) {
        setUser((prev) => (prev?.uid === uid ? { ...prev, isInvitee: true } : prev));
        toast.success(i18n.t("ui.App.znachokVashVashDruh", { emoji: BADGES.invitee.emoji, name: BADGES.invitee.name }), { duration: 7000 });
      } else {
        toast.success(i18n.t("ui.App.denZUStykhii", { activeDays: res.activeDays, INVITE_ACTIVE_DAYS: INVITE_ACTIVE_DAYS }));
      }
    })();
  }, [user?.uid]); // лише при зміні акаунта

  // Дозвіл на системні сповіщення НЕ питаємо при відкритті: якщо людина натисне «Блокувати»,
  // push до неї вже не дійде. Браузер питає лише після кліку на перемикач у налаштуваннях.

  useEffect(() => {
    weatherCardsRef.current = weatherCards;
    // Сервер стереже ці місця від небезпечної погоди (лише якщо пристрій підписаний на push;
    // профіль записується, тільки коли список місць справді змінився)
    setPushPlaces(weatherCards);
  }, [weatherCards]);

  const { handleRefreshCard, quickWeatherCardIdRef, refreshIfStale } = useWeatherRefresh({
    getInitialLocation, fetchWeather, isHydrated, calculateSecondsUntilNextHour, setWeatherCards,
    weatherCardsRef, appHiddenAtRef,
  });

  const {
    handleDeleteCard, scrollToWeatherCard, findCardForCity, handleAddCityFromHero, handleRenameCard,
    reorderWeatherCards, handleToggleHideGpsCard, confirmGpsCardReturn, cancelGpsCardReturn,
  } = useWeatherCardActions({
    weatherCards, fetchWeather, requestViewOffer, setWeatherCards, weatherCardsRef, hideGpsCardRef,
    setGpsReturnRequest,
  });

  useEffect(() => {
    syncClock();
  }, []);
  const {
    handleLogout, toggleTheme, toggleSectionTheme, resetSectionThemes, toggleSectionVisibility,
    moveSiteSection,
  } = useSiteAppearanceActions({
    setUser, setCurrentAvatar, setIsSettingsModalOpen, setIsDarkMode, setSectionThemes,
    setHiddenSections, setSiteSections,
  });

  useSiteCommands({
    siteModals, bgMusicState, handleDeleteCard, user, setHasInteracted, weatherCardsRef,
    handleAddCityFromHero, isDarkMode, toggleTheme,
  });

  const {
    quickWeatherCard, quickWeatherCities, handleSelectQuickWeatherCity, handleOpenQuickWeather,
    handleRetryQuickWeather,
  } = useQuickWeather({
    weatherCards, isHydrated, refreshIfStale, getInitialLocation, handleRefreshCard,
    quickWeatherCardIdRef, weatherCardsRef,
  });
  // Годинник оновлює себе сам, щоб не перерендерювати весь App щосекунди
  const heroDateString = <HeroClock user={user} timeZone={selectedTimezone} />;

  // Перша видима секція під Hero (зазвичай погода) — без верхнього відступу, впритул до кнопок новин
  const firstVisibleSectionKey = siteSections.find(
    (section) => section.key !== "hero" && !hiddenSections.includes(section.key),
  )?.key;

  const LandingPage = (
    <>
      <div id="hero">
        <Hero
          quickWeatherCard={quickWeatherCard}
          quickWeatherCities={quickWeatherCities}
          onSelectQuickWeatherCity={handleSelectQuickWeatherCity}
          hideQuickWeather={hideGpsCard && weatherCards.length === 0}
          onOpenQuickWeather={handleOpenQuickWeather}
          onRetryQuickWeather={handleRetryQuickWeather}
          heroDateString={heroDateString}
          onAddCity={handleAddCityFromHero}
          findCardForCity={findCardForCity}
          onOpenCard={scrollToWeatherCard}
          cardLimits={{
            custom: weatherCards.filter((c) => !c.isMain).length,
            maxCustom: maxCustomCards,
            // Денний ліміт рахується лише для акаунта
            daily: user ? dailyCardAdditions : null,
            maxDaily: MAX_DAILY_CARD_ADDITIONS,
          }}
          startAnimation
          bgReady={isHeroBgHydrated}
          user={user}
          isDarkMode={isDarkMode}
          checkWeatherDanger={checkWeatherDanger}
          heroBg={heroBg}
          setHeroBg={setHeroBg}
          heroBg2={heroBg2}
          setHeroBg2={setHeroBg2}
          heroBg3={heroBg3}
          setHeroBg3={setHeroBg3} 
          customHeroBgs={customHeroBgs}
          setCustomHeroBgs={setCustomHeroBgs}
          heroBgMode={heroBgMode}
          setHeroBgMode={setHeroBgMode}
          bgRatings={bgRatings}
          setBgRatings={setBgRatings}
          slideshowInterval={slideshowInterval}
          setSlideshowInterval={setSlideshowInterval}
          filterCategory={heroBgFilterCategory}
          setFilterCategory={setHeroBgFilterCategory}
          heroBgBlur={heroBgBlur}
          setHeroBgBlur={setHeroBgBlur}
          heroBgPixelation={heroBgPixelation}
          setHeroBgPixelation={setHeroBgPixelation}
          heroBgFocal1={heroBgFocal1}
          setHeroBgFocal1={setHeroBgFocal1}
          heroBgFocal2={heroBgFocal2}
          setHeroBgFocal2={setHeroBgFocal2}
          heroBgFocal3={heroBgFocal3}
          setHeroBgFocal3={setHeroBgFocal3}
          selectedTimezone={selectedTimezone}
          setSelectedTimezone={setSelectedTimezone}
          customHolidayName={customHolidayName}
          isStickyBgMode={isStickyBgMode}
          setCustomHolidayName={setCustomHolidayName}
        />
      </div>
      <div className="container">
        {siteSections.map(
          (section) =>
            section.key !== "hero" && (
              <StyledSectionContainer
                $isDarkMode={sectionThemes[section.key] ?? isDarkMode}
                $isStickyBgMode={isStickyBgMode}
                $isHidden={hiddenSections.includes(section.key)}
                $isFirst={section.key === firstVisibleSectionKey}
                key={section.key}
              >
                <SectionContent
                  section={section}
                  weatherCards={weatherCards}
                  cardsHydrated={isHydrated}
                  isDarkMode={sectionThemes[section.key] ?? isDarkMode}
                  isLocationEnabled={isLocationEnabled}
                  handleRefreshCard={handleRefreshCard}
                  handleDeleteCard={handleDeleteCard}
                  handleRenameCard={handleRenameCard}
                  setIsLocationEnabled={setIsLocationEnabled}
                  user={user}
                  customHolidayName={customHolidayName}
                  isStickyBgMode={isStickyBgMode}
                  weatherCardLayout={weatherCardLayout}
                  heroDateString={heroDateString}
                  hideGpsCard={hideGpsCard}
                  onReorderCards={isDragCardsBeta ? reorderWeatherCards : undefined}
                  onSwapCards={reorderWeatherCards}
                  onRetryWeather={handleRetryQuickWeather}
                />
              </StyledSectionContainer>
            ),
        )}
      </div>
    </>
  );

  return (
    <DecoratorProvider isDarkMode={isDarkMode}>
      <SiteContextMenu isDarkMode={isDarkMode} onToggleTheme={toggleTheme}>
      <DominoTutorial user={user} />
      <SingleDeviceGuard signedIn={Boolean(user)} />
      <WeatherViewOffer open={isViewOfferOpen} onClose={() => setIsViewOfferOpen(false)} />
      <GlobalFilterLock $locked={isFsActive && lockFiltersInFs} />
      <ThemeWrapper $isDarkMode={isDarkMode} $isStickyBgMode={isStickyBgMode}>
        <div className="App">
          <audio ref={bgAudioRef} onEnded={handleBgMusicEnded} preload="auto" />
          <audio
            ref={bgAudioRef2}
            onEnded={handleBgMusicEnded}
            preload="auto"
          />
          {isHydrated && <MapScrollButton />}
          <div className="container">
            <Header
              sfxVolume={sfxVolume}
              onOpenRegister={() => setIsModalOpen(true)}
              onOpenSettings={() => setIsSettingsModalOpen(true)}
              onOpenVip={() => setIsVipModalOpen(true)}
              onOpenShop={() => setIsShopOpen(true)}
              onOpenAchievements={() => setIsAchivmentsOpen(true)}
              onOpenHelp={() => setIsUserSearchOpen(true)}
              onOpenInfo={() => setIsInfoOpen(true)}
              onOpenAuthorsDirectory={() => setIsAuthorsDirectoryOpen(true)}
              onOpenOtherOptions={() => setIsSettingsModalOpen(true)}
              onCloseInfo={() => setIsInfoOpen(false)}
              isInfoOpen={isInfoOpen}
              user={user}
              isDarkMode={isDarkMode}
              toggleTheme={toggleTheme}
              currentAvatar={currentAvatar}
              onLogout={handleLogout}
              loadingStrategy={loadingStrategy}
              onSetLoadingStrategy={setLoadingStrategy}
              setIsFsActive={setIsFsActive}
              isStickyBgMode={isStickyBgMode}
              setIsStickyBgMode={setIsStickyBgMode}
            />
          </div>
          <main>
            <Suspense fallback={null}>
              {LandingPage}
            </Suspense>
          </main>
          {isHydrated && (
            <AppFooter
              isDarkMode={isDarkMode}
              loadingPhraseText={loadingPhraseText}
              phraseData={phraseData}
              phraseParticles={phraseParticles}
              setHelpQuestion={setHelpQuestion}
              setIsUserSearchOpen={setIsUserSearchOpen}
            />
          )}
          <AppModals
            siteModals={siteModals}
            bgMusicState={bgMusicState}
            isDarkMode={isDarkMode}
            user={user}
            setUser={setUser}
            handleLogout={handleLogout}
            weatherCardLayout={weatherCardLayout}
            setWeatherCardLayout={setWeatherCardLayout}
            handleResetBgPosition={handleResetBgPosition}
            skipToNextBgTrack={skipToNextBgTrack}
            bgAudioRef={bgAudioRef}
            bgAudioRef2={bgAudioRef2}
            toggleTheme={toggleTheme}
            siteSections={siteSections}
            moveSiteSection={moveSiteSection}
            sectionThemes={sectionThemes}
            hiddenSections={hiddenSections}
            toggleSectionVisibility={toggleSectionVisibility}
            toggleSectionTheme={toggleSectionTheme}
            resetSectionThemes={resetSectionThemes}
            loadingStrategy={loadingStrategy}
            setLoadingStrategy={setLoadingStrategy}
            isStickyBgMode={isStickyBgMode}
            handleToggleHideGpsCard={handleToggleHideGpsCard}
            gpsReturnRequest={gpsReturnRequest}
            confirmGpsCardReturn={confirmGpsCardReturn}
            cancelGpsCardReturn={cancelGpsCardReturn}
            setSiteSections={setSiteSections}
            setIsStickyBgMode={setIsStickyBgMode}
          />
          <DecoratorOverlay isStickyBgMode={isStickyBgMode} />
          <SupportBanner
            isDarkMode={isDarkMode}
            user={user}
            onOpenDetails={() => setIsShopOpen(true)}
          />
        </div>
      </ThemeWrapper>
      </SiteContextMenu>
    </DecoratorProvider>
  );
};

// Програвач .turkey: десктопна Стихія, відкрита подвійним кліком по файлу, або адреса #turkey-player
const TurkeyPlayer = lazy(() => import("./components/TurkeyPlayer/TurkeyPlayer.jsx"));
const tauriInvoke = typeof window !== "undefined" ? window.__TAURI__?.core?.invoke : undefined;

export default function AppWrapper() {
  // «Вимкнути анімації та розмиття» з налаштувань (або авто на слабких пристроях):
  // CSS гасить animationsPref.css, framer-motion — MotionConfig
  const animationsDisabled = useAnimationsDisabled();
  const [turkeyPlayer, setTurkeyPlayer] = useState(() =>
    typeof window !== "undefined" && window.location.hash === "#turkey-player" ? { file: null } : null,
  );
  const [checkingLaunchFile, setCheckingLaunchFile] = useState(!!tauriInvoke);
  // Кнопка «Програвач .turkey» у налаштуваннях просто ставить #turkey-player
  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === "#turkey-player") setTurkeyPlayer((p) => p || { file: null });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    if (!tauriInvoke) return;
    (async () => {
      try {
        const name = await tauriInvoke("opened_turkey_name");
        if (name) {
          const buf = await tauriInvoke("opened_turkey_bytes");
          setTurkeyPlayer({ file: { name, bytes: new Uint8Array(buf) } });
        }
      } catch {
        // старіша збірка без цих команд — просто відкриваємо Стихію
      } finally {
        setCheckingLaunchFile(false);
      }
    })();
  }, []);

  if (checkingLaunchFile) return null;
  if (turkeyPlayer) {
    const openStuxia = () => {
      if (window.location.hash === "#turkey-player") {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      setTurkeyPlayer(null);
    };
    return (
      <Suspense fallback={null}>
        <TurkeyPlayer initialFile={turkeyPlayer.file} onOpenStuxia={openStuxia} />
      </Suspense>
    );
  }
  return (
    <MotionConfig reducedMotion={animationsDisabled ? "always" : "user"}>
      <TutorialProvider>
        <App />
      </TutorialProvider>
    </MotionConfig>
  );
}
