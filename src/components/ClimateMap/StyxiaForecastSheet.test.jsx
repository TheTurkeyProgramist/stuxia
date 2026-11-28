import React from "react";
import { renderToString } from "react-dom/server";
import StyxiaForecastSheet from "./StyxiaForecastSheet.jsx";

// Білд не помічає звертання до змінної до оголошення — ловить лише справжній рендер
test("панель прогнозу рендериться", () => {
  const realWindow = globalThis.window;
  const noop = () => {};
  globalThis.window = { matchMedia: () => ({ matches: true, addEventListener: noop, addListener: noop }), addEventListener: noop, removeEventListener: noop, dispatchEvent: noop };
  try {
    const html = renderToString(
      <StyxiaForecastSheet
        point={{ lat: 50.45, lon: 30.52, name: "Київ" }}
        units={{ temp: "C", wind: "ms", precip: "mm" }}
        lang="uk"
        t={(key) => key}
        isDarkMode
        onClose={() => {}}
      />,
    );
    expect(html).toContain("Київ");
  } finally {
    globalThis.window = realWindow;
  }
});
