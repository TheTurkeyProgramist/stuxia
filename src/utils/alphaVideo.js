// Safari (і всі браузери на iPhone/iPad) не вміє прозорість у WebM — малював би чорне тло.
// Там замість відео показуємо картинку.
export const detectAlphaWebm = (ua) => {
  const isIos = /iP(hone|ad|od)/.test(ua);
  const isSafari = /safari/i.test(ua) && !/chrome|chromium|crios|edg|android/i.test(ua);
  return !isIos && !isSafari;
};

export const canPlayAlphaWebm = typeof navigator !== "undefined" && detectAlphaWebm(navigator.userAgent);
