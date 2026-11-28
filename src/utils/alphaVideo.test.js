import { detectAlphaWebm } from "./alphaVideo.js";

test("прозорий WebM: ні в Safari, ні на iPhone", () => {
  const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
  const iosChrome = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0 Mobile/15E148 Safari/604.1";
  const chrome = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
  const android = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36";
  expect(detectAlphaWebm(mac)).toBe(false);
  expect(detectAlphaWebm(iosChrome)).toBe(false);
  expect(detectAlphaWebm(chrome)).toBe(true);
  expect(detectAlphaWebm(android)).toBe(true);
});
