import i18n from "../i18n/i18n.js";

// Відкрити модалку «Інформер» з будь-якого місця (банер унизу, «Меню» в шапці, «Підтримайте нас»).
// tab: "script" — «Швидко і зручно», "react" — npm
export const OPEN_INFORMER_EVENT = "stykhiia:open-informer";

export const openInformer = (tab = "script") =>
  window.dispatchEvent(new CustomEvent(OPEN_INFORMER_EVENT, { detail: { tab } }));

// Підписи без i18n-ключів: розділ поки лише українською й англійською
export const informerLabels = () =>
  (i18n.language || "uk").startsWith("uk")
    ? {
        title: "Погодний інформер",
        menu: "Інформер для сайту",
        text: "Бажаєте, щоб на вашому сайті показувалася погода?",
        fast: "Швидко і зручно",
        npm: "npm-пакет",
        shop: "Розкажіть про Стихію на своєму сайті: безкоштовний інформер погоди без реклами — це теж підтримка.",
      }
    : {
        title: "Weather widget",
        menu: "Widget for your site",
        text: "Want the weather on your website?",
        fast: "Quick & easy",
        npm: "npm package",
        shop: "Tell people about Stykhiia on your site: a free, ad-free weather widget is support too.",
      };
