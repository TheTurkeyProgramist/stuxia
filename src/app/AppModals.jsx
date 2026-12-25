import { ModalSuspense } from "../components/Loader/ModalLoading.jsx";
import { DEFAULT_SITE_SECTIONS } from "../components/Header/Menu.jsx";
import { MAX_CUSTOM_WEATHER_CARDS } from "../utils/ownLimits";
import GpsCardReturnDialog from "../components/Weather/GpsCardReturnDialog.jsx";
import {
  Modal, UserSettingsModal, ShopModal, TermsModal, HolidayPickerModal, InformerModal,
  AuthorsDirectoryModal,
} from "./lazyComponents.jsx";

// Усі вікна сайту, що відкриваються з шапки, меню й подій
const AppModals = ({
  siteModals, bgMusicState, isDarkMode, user, setUser, handleLogout, weatherCardLayout,
  setWeatherCardLayout, handleResetBgPosition, skipToNextBgTrack, bgAudioRef, bgAudioRef2,
  toggleTheme, siteSections, moveSiteSection, sectionThemes, hiddenSections,
  toggleSectionVisibility, toggleSectionTheme, resetSectionThemes, loadingStrategy,
  setLoadingStrategy, isStickyBgMode, handleToggleHideGpsCard, gpsReturnRequest,
  confirmGpsCardReturn, cancelGpsCardReturn, setSiteSections, setIsStickyBgMode,
}) => {
  const {
    isAnyModalOpen, closeAllModals, isModalOpen, isSettingsModalOpen, isOtherOptionsOpen,
    settingsInitialTab, isVipModalOpen, isShopOpen, isAchivmentsOpen, isUserSearchOpen,
    helpQuestion, isFirstTimeHelpOpen, isInfoOpen, isHolidayPickerOpen, informerTab, setInformerTab,
    authorsDirectoryMounted, isAuthorsDirectoryOpen, setIsModalOpen, setIsSettingsModalOpen,
    setIsOtherOptionsOpen, setSettingsInitialTab, setIsVipModalOpen, setIsShopOpen,
    setIsAchivmentsOpen, setIsUserSearchOpen, setHelpQuestion, setIsFirstTimeHelpOpen,
    setIsInfoOpen, setIsHolidayPickerOpen, setIsAuthorsDirectoryOpen,
  } = siteModals;
  const {
    bgMusicEnabled, setBgMusicEnabled, autoMuteBgMusic, setAutoMuteBgMusic, bgMusicSource,
    setBgMusicSource, customBgTracks, setCustomBgTracks, bgMusicVolume, setBgMusicVolume,
    bgMusicSpeed, setBgMusicSpeed, bgMusicMode, setBgMusicMode, bgMusicShuffle, setBgMusicShuffle,
    libraryBgSettings, setLibraryBgSettings, activeBgTrackId, setActiveBgTrackId, sfxVolume,
    setSfxVolume,
  } = bgMusicState;

  return (
    <ModalSuspense active={isAnyModalOpen} onCancel={closeAllModals}>
      {isModalOpen && (
        <Modal
          onClose={() => setIsModalOpen(false)}
          onRegister={(data) => {
            setUser(data);
            setIsModalOpen(false);
          }}
          isDarkMode={isDarkMode}
        />
      )}
      {(isSettingsModalOpen || isOtherOptionsOpen) && (
        <UserSettingsModal
          initialTab={settingsInitialTab}
          onClose={() => {
            setIsSettingsModalOpen(false);
            setIsOtherOptionsOpen(false);
            setSettingsInitialTab(null);
          }}
          user={user}
          onUpdate={setUser}
          onLogout={handleLogout}
          weatherCardLayout={weatherCardLayout}
          onUpdateLayout={setWeatherCardLayout}
          isDarkMode={isDarkMode}
          bgMusicEnabled={bgMusicEnabled}
          setBgMusicEnabled={setBgMusicEnabled}
          autoMuteBgMusic={autoMuteBgMusic}
          setAutoMuteBgMusic={setAutoMuteBgMusic}
          bgMusicSource={bgMusicSource}
          setBgMusicSource={setBgMusicSource}
          customBgTracks={customBgTracks}
          setCustomBgTracks={setCustomBgTracks}
          bgMusicVolume={bgMusicVolume}
          setBgMusicVolume={setBgMusicVolume}
          bgMusicSpeed={bgMusicSpeed}
          setBgMusicSpeed={setBgMusicSpeed}
          bgMusicMode={bgMusicMode}
          setBgMusicMode={setBgMusicMode}
          bgMusicShuffle={bgMusicShuffle}
          setBgMusicShuffle={setBgMusicShuffle}
          libraryBgSettings={libraryBgSettings}
          setLibraryBgSettings={setLibraryBgSettings}
          activeBgTrackId={activeBgTrackId}
          setActiveBgTrackId={setActiveBgTrackId}
          onResetBgPosition={handleResetBgPosition}
          onSkipBgTrack={skipToNextBgTrack}
          sfxVolume={sfxVolume}
          setSfxVolume={setSfxVolume}
          bgAudioRef={bgAudioRef}
          bgAudioRef2={bgAudioRef2}
          onToggleTheme={toggleTheme}
          siteSections={siteSections}
          moveSiteSection={moveSiteSection}
          resetSiteSections={() =>
            setSiteSections([...DEFAULT_SITE_SECTIONS])
          }
          sectionThemes={sectionThemes}
          hiddenSections={hiddenSections}
          onToggleSectionVisibility={toggleSectionVisibility}
          onToggleSectionTheme={toggleSectionTheme}
          onResetSectionThemes={resetSectionThemes}
          loadingStrategy={loadingStrategy}
          onSetLoadingStrategy={setLoadingStrategy}
          isStickyBgMode={isStickyBgMode}
          onToggleStickyBg={() => setIsStickyBgMode(!isStickyBgMode)}
          onToggleHideGpsCard={handleToggleHideGpsCard}
        />
      )}
      {gpsReturnRequest && (
        <GpsCardReturnDialog
          cards={gpsReturnRequest.cards}
          removeCount={gpsReturnRequest.removeCount}
          maxWithGps={MAX_CUSTOM_WEATHER_CARDS}
          onConfirm={confirmGpsCardReturn}
          onCancel={cancelGpsCardReturn}
        />
      )}
      {isVipModalOpen && (
        <VipModal onClose={() => setIsVipModalOpen(false)} />
      )}
      {isShopOpen && (
        <ShopModal onClose={() => setIsShopOpen(false)} hasVip={!!user} user={user} onUserUpdate={setUser} />
      )}
      {isAchivmentsOpen && (
        <AchivmentsModal
          onClose={() => setIsAchivmentsOpen(false)}
          isDarkMode={isDarkMode}
        />
      )}
      {isUserSearchOpen && (
        <TermsModal
          isDarkMode={isDarkMode}
          isOpen={isUserSearchOpen}
          initialFaqQuestion={helpQuestion}
          onClose={() => {
            setIsUserSearchOpen(false);
            setHelpQuestion(null);
          }}
        />
      )}
      {isFirstTimeHelpOpen && (
        <TermsModal
          isOpen={isFirstTimeHelpOpen}
          onClose={() => setIsFirstTimeHelpOpen(false)}
        />
      )}
      {isInfoOpen && <TermsModal onClose={() => setIsInfoOpen(false)} />}
      {isHolidayPickerOpen && (
        <HolidayPickerModal isDarkMode={isDarkMode} onClose={() => setIsHolidayPickerOpen(false)} />
      )}
      {informerTab !== null && (
        <InformerModal tab={informerTab} onTabChange={setInformerTab} onClose={() => setInformerTab(null)} />
      )}
      {authorsDirectoryMounted && (
        <AuthorsDirectoryModal
          isOpen={isAuthorsDirectoryOpen}
          onClose={() => setIsAuthorsDirectoryOpen(false)}
          isDarkMode={isDarkMode}
        />
      )}

    </ModalSuspense>
  );
};

export default AppModals;
