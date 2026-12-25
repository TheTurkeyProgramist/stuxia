// Значення з % (дані можуть уже містити знак %)
export const formatPercent = (val) =>
  val === undefined || val === null || val === "" ? "—" : `${String(val).replace(/%/g, "")}%`;
