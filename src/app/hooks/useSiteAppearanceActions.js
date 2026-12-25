import { useCallback } from "react";
import localforage from "localforage";
import { loadFirebase } from "../../firebaseLazy.js";
import userDefault from "../../media/ui/user-placeholder.webp";
import { DEFAULT_SITE_SECTIONS } from "../../components/Header/Menu.jsx";

// Вихід з акаунта, тема сайту й розділів, порядок і видимість розділів
export const useSiteAppearanceActions = ({
  setUser, setCurrentAvatar, setIsSettingsModalOpen, setIsDarkMode, setSectionThemes,
  setHiddenSections, setSiteSections,
}) => {
  const handleLogout = () => {
    loadFirebase()
      .then(({ signOut, auth }) => signOut(auth))
      .catch((err) => console.warn("Firebase signOut:", err));
    setUser(null);
    setCurrentAvatar(userDefault);
    localforage.removeItem("currentAvatar");
    setIsSettingsModalOpen(false);
  };

  const toggleTheme = useCallback(() => {
    setIsDarkMode((prevMode) => {
      const nextMode = !prevMode;
      // При зміні глобальної теми скидаємо індивідуальні налаштування секцій,
      // щоб вони всі перейшли в новий глобальний режим
      setSectionThemes({});
      return nextMode;
    });
  }, []);

  const toggleSectionTheme = useCallback((key) => {
    setSectionThemes((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }, []);

  const resetSectionThemes = useCallback(() => {
    setSectionThemes({});
  }, []);

  const toggleSectionVisibility = useCallback((key) => {
    setHiddenSections((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      if (DEFAULT_SITE_SECTIONS.length - prev.length <= 2) return prev; // Мінімум 2 видимі
      return [...prev, key];
    });
  }, []);

  const moveSiteSection = (idx, dir) => {
    setSiteSections((prev) => {
      const arr = [...prev];
      const newIdx = idx + dir;
      if (newIdx < 0 || newIdx >= arr.length) return arr;
      [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
      return arr;
    });
  };

  return {
    handleLogout, toggleTheme, toggleSectionTheme, resetSectionThemes, toggleSectionVisibility,
    moveSiteSection,
  };
};
