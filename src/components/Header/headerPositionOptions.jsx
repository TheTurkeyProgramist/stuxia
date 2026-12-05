import {
  TbLayoutNavbar,
  TbLayoutBottombar,
  TbLayoutBottombarExpand,
} from "react-icons/tb";
import i18n from "../../i18n/i18n.js";

// Варіанти розміщення шапки — спільні для вікна «Тема» в шапці й «Параметрів»
export const HEADER_POSITION_OPTIONS = [
  { id: "top", Icon: TbLayoutNavbar, get label() { return i18n.t("ui.Header.headerPosTop"); } },
  { id: "bottom", Icon: TbLayoutBottombar, get label() { return i18n.t("ui.Header.headerPosBottom"); } },
  { id: "split", Icon: TbLayoutBottombarExpand, get label() { return i18n.t("ui.Header.headerPosSplit"); } },
];
