import { veteranStatus, VETERAN_DAYS } from "./referral.js";

const DAY = 86400000;
describe("«Дубок Стихії» за 20 днів", () => {
  const now = Date.UTC(2026, 11, 20, 12);
  test("19 днів — ще ні, 20 — так", () => {
    expect(veteranStatus(now - 19 * DAY, now)).toEqual({ days: 19, veteran: false });
    expect(veteranStatus(now - VETERAN_DAYS * DAY, now)).toEqual({ days: 20, veteran: true });
  });
  test("без дати — без значка", () => {
    expect(veteranStatus(null, now)).toEqual({ days: 0, veteran: false });
  });
});
