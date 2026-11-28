// Порядок джерел у рядах перемикача на телефоні

/** Міняє два елементи місцями; якщо когось немає — повертає той самий список. */
export const swapIds = (ids, a, b) => {
  const i = ids.indexOf(a);
  const j = ids.indexOf(b);
  if (i === -1 || j === -1 || i === j) return ids;
  const next = [...ids];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};

/** Новий порядок одного ряду вставляє в повний список на ті самі місця — інший ряд не зсувається. */
export const mergeRow = (allIds, rowIds) => {
  const inRow = new Set(rowIds);
  const queue = [...rowIds];
  return allIds.map((id) => (inRow.has(id) ? queue.shift() : id));
};
