import { getWindDirectionText, getWindDirectionShort } from "../../../utils/windUtils";
import {
  convertTemp, convertWind, convertPrecip, convertPressure,
} from "../../../utils/units.js";

// Числа для вигляду «Рядки» в одиницях картки
export const createRowFormat = ({ fmt }) => {
  /* ---------- Режим «Рядки» (як на метеосайтах) ---------- */
  const rowsNum = (v) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : null;
  };
  const rowsTemp = (c) => {
    const v = convertTemp(c, fmt.units.temp);
    return v === null ? "—" : `${Math.round(v)}°`;
  };
  const rowsWind = (ms) => {
    const v = convertWind(ms, fmt.units.wind);
    return v === null ? "—" : String(Math.round(v));
  };
  const rowsPrecip = (mm) => {
    const v = convertPrecip(mm, fmt.units.precip);
    if (v === null) return "—";
    if (v === 0) return "0";
    return fmt.units.precip === "in" ? v.toFixed(2) : String(Math.round(v * 10) / 10);
  };
  const rowsPressure = (hpa) => {
    const v = convertPressure(hpa, fmt.units.pressure);
    if (v === null) return "—";
    const d = fmt.units.pressure === "inhg" ? 2 : fmt.units.pressure === "kpa" ? 1 : 0;
    return v.toFixed(d);
  };
  const rowsPercent = (v) => (rowsNum(v) === null ? "—" : `${Math.round(rowsNum(v))}`);
  const windDirCell = (deg) =>
    deg == null
      ? { deg: null, label: "" }
      : // Стрілка показує, КУДИ дме вітер (напрям «звідки» + 180°)
        { deg: (Number(deg) + 180) % 360, label: getWindDirectionShort(deg), title: `${getWindDirectionText(deg)} (${Math.round(deg)}°)` };

  return { rowsNum, rowsTemp, rowsWind, rowsPrecip, rowsPressure, rowsPercent, windDirCell };
};
