import { useState, useEffect } from "react";
import i18n from "../../i18n/i18n.js";
import { motion } from "framer-motion";
import { FaTrashCan, FaXmark } from "react-icons/fa6";
import { CityDeleteButton } from "./cityJumpStyles.js";
import { CitySidebarConfirm } from "./citySidebarStyles.js";

// Видалення міста з пошуку й бокової панелі — з підтвердженням
export const useCityDelete = ({
  isCityJumpOpen, childCount, setIsCityJumpOpen, items, activeIndex, pendingActiveIdRef, onDelete,
  animationsDisabled,
}) => {
  // Яке місто чекає на підтвердження видалення (id картки)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  useEffect(() => {
    if (confirmDeleteId === null) return undefined;
    const timer = setTimeout(() => setConfirmDeleteId(null), 6000);
    return () => clearTimeout(timer);
  }, [confirmDeleteId]);
  useEffect(() => {
    setConfirmDeleteId(null);
  }, [isCityJumpOpen]);
  useEffect(() => {
    if (childCount < 2) setIsCityJumpOpen(false);
  }, [childCount]);

  const deleteCityAt = (index) => {
    const item = items[index];
    if (!item) return;
    setConfirmDeleteId(null);
    // Лишаємо на екрані ту саму картку (або сусідню, якщо видаляють поточну)
    const neighbor = items[index + 1] ? index + 1 : index - 1;
    const stayIndex = index === activeIndex ? neighbor : activeIndex;
    pendingActiveIdRef.current = items[stayIndex]?.id ?? null;
    onDelete(item.id);
  };

  // Панель: замість кутової кнопки — розмита плитка з «Видалити» і «Скасувати»
  const renderSidebarDeleteConfirm = (index) => {
    const deleteText = i18n.t("newsWeather.Weather.vydalyty");
    const cancelText = i18n.t("newsWeather.Weather.skasuvaty");
    const yesText = i18n.t("ui.App.tak");
    const noText = i18n.t("ui.App.ni");
    return (
      <CitySidebarConfirm
        key="confirm"
        as={motion.div}
        role="group"
        aria-label={`${deleteText}: ${items[index]?.label}?`}
        initial={animationsDisabled ? false : { opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={animationsDisabled ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
      >
        <span>{deleteText}?</span>
        <div>
          <button type="button" data-kind="delete" title={deleteText} onClick={() => deleteCityAt(index)}>
            <FaTrashCan aria-hidden="true" />
            <span>{yesText}</span>
          </button>
          <button type="button" data-kind="cancel" title={cancelText} autoFocus onClick={() => setConfirmDeleteId(null)}>
            <FaXmark aria-hidden="true" />
            <span>{noText}</span>
          </button>
        </div>
      </CitySidebarConfirm>
    );
  };

  // GPS-картку не видаляють — у неї кнопки немає
  // plain: у панелі підтвердження показує окремий шар, а кнопка в куті лишається кошиком
  const renderDeleteButton = (index, { plain = false } = {}) => {
    const item = items[index];
    if (!onDelete || !item || item.isMain) return null;
    const isConfirm = !plain && confirmDeleteId === item.id;
    const deleteText = i18n.t("newsWeather.Weather.vydalyty");
    const hint = `${deleteText}: ${item.label}`;
    return (
      <CityDeleteButton
        type="button"
        data-city-delete=""
        $confirm={isConfirm}
        title={hint}
        aria-label={isConfirm ? `${hint}?` : hint}
        onClick={() => {
          if (!isConfirm) {
            setConfirmDeleteId(item.id);
            return;
          }
          deleteCityAt(index);
        }}
      >
        {isConfirm ? (
          <>
            <FaTrashCan aria-hidden="true" />
            {`${deleteText}?`}
          </>
        ) : (
          <FaTrashCan aria-hidden="true" />
        )}
      </CityDeleteButton>
    );
  };

  return { confirmDeleteId, renderSidebarDeleteConfirm, renderDeleteButton };
};
