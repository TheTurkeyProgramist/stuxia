import { DEFAULT_SITE_SECTIONS } from "../components/Header/Menu.jsx";

export const SECTION_ORDER_STORAGE_KEY = "siteSectionsOrder";

// Збережений порядок розділів не знає про розділи, додані пізніше, — дописуємо їх у кінець
export const withNewSections = (list) => [
  ...list,
  ...DEFAULT_SITE_SECTIONS.filter((d) => !list.some((s) => s.key === d.key)),
];
