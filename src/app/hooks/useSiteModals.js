import { useState, useEffect, useCallback } from "react";
import { OPEN_INFORMER_EVENT } from "../../utils/informerEvents.js";
import { OPEN_HOLIDAY_PICKER_EVENT } from "../../utils/holidayPrefs.js";

// Які вікна сайту відкриті, і події, що їх відкривають
export const useSiteModals = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  // Вкладка, з якої відкрити налаштування (напр. секція новин → «Секції та новини»)
  const [settingsInitialTab, setSettingsInitialTab] = useState(null);
  useEffect(() => {
    const open = (e) => {
      setSettingsInitialTab(e.detail?.tab || null);
      setIsSettingsModalOpen(true);
    };
    window.addEventListener("stykhiia:open-settings", open);
    return () => window.removeEventListener("stykhiia:open-settings", open);
  }, []);
  const [isVipModalOpen, setIsVipModalOpen] = useState(false);
  const [isShopOpen, setIsShopOpen] = useState(false);
  // Модалка «Інформер»: null — закрита, інакше обраний спосіб ("script" | "react")
  const [informerTab, setInformerTab] = useState(null);
  useEffect(() => {
    const open = (e) => setInformerTab(e.detail?.tab === "react" ? "react" : "script");
    window.addEventListener(OPEN_INFORMER_EVENT, open);
    return () => window.removeEventListener(OPEN_INFORMER_EVENT, open);
  }, []);
  const [isAchivmentsOpen, setIsAchivmentsOpen] = useState(false);
  const [isUserSearchOpen, setIsUserSearchOpen] = useState(false);
  // Питання, на якому одразу відкрити довідку (угода — з футера)
  const [helpQuestion, setHelpQuestion] = useState(null);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  // «Які свята показувати»: відкривають прогноз на місяць, прикраса лого й Параметри
  const [isHolidayPickerOpen, setIsHolidayPickerOpen] = useState(false);
  useEffect(() => {
    const open = () => setIsHolidayPickerOpen(true);
    window.addEventListener(OPEN_HOLIDAY_PICKER_EVENT, open);
    return () => window.removeEventListener(OPEN_HOLIDAY_PICKER_EVENT, open);
  }, []);
  const [isAuthorsDirectoryOpen, setIsAuthorsDirectoryOpen] = useState(false);
  // Після першого відкриття лишається змонтованим (пам'ятає сторінку книги)
  const [authorsDirectoryMounted, setAuthorsDirectoryMounted] = useState(false);
  if (isAuthorsDirectoryOpen && !authorsDirectoryMounted) setAuthorsDirectoryMounted(true);
  const [isFirstTimeHelpOpen, setIsFirstTimeHelpOpen] = useState(false);
  const [isOtherOptionsOpen, setIsOtherOptionsOpen] = useState(false);

  // Плашка «Доміно й Кейт», поки вантажиться файл модалки: показуємо, лише коли модалка справді відкрита
  const isAnyModalOpen =
    isModalOpen ||
    isSettingsModalOpen ||
    isOtherOptionsOpen ||
    isVipModalOpen ||
    isShopOpen ||
    informerTab !== null ||
    isAchivmentsOpen ||
    isUserSearchOpen ||
    isFirstTimeHelpOpen ||
    isInfoOpen ||
    isAuthorsDirectoryOpen;
  // «Закрити» на плашці — людина не хоче чекати: закриваємо все, що вантажилось
  const closeAllModals = useCallback(() => {
    setIsModalOpen(false);
    setIsSettingsModalOpen(false);
    setIsOtherOptionsOpen(false);
    setSettingsInitialTab(null);
    setIsVipModalOpen(false);
    setIsShopOpen(false);
    setInformerTab(null);
    setIsAchivmentsOpen(false);
    setIsUserSearchOpen(false);
    setIsFirstTimeHelpOpen(false);
    setIsInfoOpen(false);
    setIsAuthorsDirectoryOpen(false);
  }, []);

  return {
    isModalOpen, setIsModalOpen, isSettingsModalOpen, setIsSettingsModalOpen, settingsInitialTab,
    setSettingsInitialTab, isVipModalOpen, setIsVipModalOpen, isShopOpen, setIsShopOpen,
    informerTab, setInformerTab, isAchivmentsOpen, setIsAchivmentsOpen, isUserSearchOpen,
    setIsUserSearchOpen, helpQuestion, setHelpQuestion, isInfoOpen, setIsInfoOpen,
    isHolidayPickerOpen, setIsHolidayPickerOpen, isAuthorsDirectoryOpen, setIsAuthorsDirectoryOpen,
    authorsDirectoryMounted, isFirstTimeHelpOpen, setIsFirstTimeHelpOpen, isOtherOptionsOpen,
    setIsOtherOptionsOpen, isAnyModalOpen, closeAllModals,
  };
};
