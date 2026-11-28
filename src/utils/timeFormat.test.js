import { formatTime, formatHourShort } from "./timeFormat.js";

describe("формат часу", () => {
  test("12-годинний: північ і полудень — 12, текст довкола не міняється", () => {
    expect(formatTime("00:00", true)).toBe("12:00 AM");
    expect(formatTime("12:05", true)).toBe("12:05 PM");
    expect(formatTime("Дощ о 15:00 (60%)", true)).toBe("Дощ о 3:00 PM (60%)");
    expect(formatTime("3:00 PM", true)).toBe("3:00 PM");
    expect(formatTime("2026-11-28", true)).toBe("2026-11-28");
  });

  test("24-годинний лишає як є", () => {
    expect(formatTime("00:00", false)).toBe("00:00");
    expect(formatHourShort("09", false)).toBe("09");
    expect(formatHourShort("00", true)).toBe("12 AM");
  });
});
