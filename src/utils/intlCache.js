// Створення Intl.DateTimeFormat (і кожен toLocaleDateString) коштує в десятки разів більше за саме
// форматування, а картка погоди підписує дні при кожному рендері. Тому форматувальники — одні на всіх.
const formats = new Map();

export const dateFormat = (locale, options) => {
  const key = `${locale}|${JSON.stringify(options)}`;
  let format = formats.get(key);
  if (!format) formats.set(key, (format = new Intl.DateTimeFormat(locale, options)));
  return format;
};

/** Те саме, що date.toLocaleDateString(locale, options); у options має бути хоча б одне поле дати. */
export const formatDate = (date, locale, options) =>
  Number.isNaN(date.getTime()) ? "Invalid Date" : dateFormat(locale, options).format(date);
