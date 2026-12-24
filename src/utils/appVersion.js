// Версія сайту — номер останнього релізу (тег v1.0.<номер>), її підставляє vite.config.mjs під час збірки.
export const APP_VERSION = import.meta.env?.VITE_APP_VERSION || "1.0";
