import { useEffect } from "react";
import {
  setCommandHost, OPEN_HERO_MODAL_EVENT,
} from "../../components/Commands/commandHost.js";

// Команди пошуку й голосу → дії застосунку (див. components/Commands/commandHost.js)
export const useSiteCommands = ({
  siteModals, bgMusicState, handleDeleteCard, user, setHasInteracted, weatherCardsRef,
  handleAddCityFromHero, isDarkMode, toggleTheme,
}) => {
  const {
    closeAllModals, setSettingsInitialTab, setIsSettingsModalOpen, setIsShopOpen, setInformerTab,
    setIsUserSearchOpen, setIsAuthorsDirectoryOpen, setIsModalOpen,
  } = siteModals;
  const { setBgMusicVolume, bgMusicEnabled, bgMusicVolume, setBgMusicEnabled } = bgMusicState;

  // Консоль команд у шапці (/open, /soundtrack, /create weather…) бере дії звідси.
  // Оновлюємо після кожного рендеру — замикання завжди бачать свіжий стан.
  useEffect(() => {
    setCommandHost({
      openModal: (name, { tab } = {}) => {
        switch (name) {
          case "settings":
            setSettingsInitialTab(tab || null);
            setIsSettingsModalOpen(true);
            return true;
          case "shop":
            setIsShopOpen(true);
            return true;
          case "informer":
            setInformerTab(tab === "react" ? "react" : "script");
            return true;
          case "help":
            setIsUserSearchOpen(true);
            return true;
          case "authors":
            setIsAuthorsDirectoryOpen(true);
            return true;
          case "account":
            if (user) {
              setSettingsInitialTab("security");
              setIsSettingsModalOpen(true);
            } else {
              setIsModalOpen(true);
            }
            return true;
          case "ai":
          case "language":
            window.dispatchEvent(new CustomEvent(OPEN_HERO_MODAL_EVENT, { detail: { name } }));
            return true;
          default:
            return false;
        }
      },
      closeModals: closeAllModals,
      getSoundtrack: () => ({ enabled: bgMusicEnabled, volume: bgMusicVolume }),
      setSoundtrack: (enabled) => {
        setHasInteracted(true);
        setBgMusicEnabled(enabled);
      },
      setSoundtrackVolume: setBgMusicVolume,
      getCards: () => weatherCardsRef.current,
      // Причина відмови — у консоль, а не системним alert
      addCity: async (name) => {
        let message = "";
        const added = await handleAddCityFromHero(name, (text) => {
          message = text;
        });
        return { added: !!added, message };
      },
      deleteCard: handleDeleteCard,
      isDarkMode: () => isDarkMode,
      setDarkMode: (dark) => {
        if (dark !== isDarkMode) toggleTheme();
      },
      scrollTo: (target) => {
        if (target === "top") window.scrollTo({ top: 0, behavior: "smooth" });
        else document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
      },
    });
  });
};
