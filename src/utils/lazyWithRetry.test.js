import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { retryImport } from "./lazyWithRetry.js";

const realNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
const realWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
let online = true;

beforeEach(() => {
  online = true;
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { get onLine() { return online; } } });
  Object.defineProperty(globalThis, "window", { configurable: true, writable: true, value: new EventTarget() });
});

afterEach(() => {
  for (const [key, original] of [["navigator", realNavigator], ["window", realWindow]]) {
    if (original) Object.defineProperty(globalThis, key, original);
    else delete globalThis[key];
  }
});

describe("retryImport", () => {
  test("без мережі збережений файл відкривається одразу", async () => {
    online = false;
    expect(await retryImport(async () => "вікно")).toBe("вікно");
  });

  test("без мережі незбережений файл чекає на зв'язок і не витрачає спроб", async () => {
    online = false;
    let calls = 0;
    let done = false;
    const result = retryImport(async () => {
      calls += 1;
      if (!online) throw new Error("Failed to fetch dynamically imported module");
      return "вікно";
    }, 0).then((value) => {
      done = true;
      return value;
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(calls).toBe(1);
    expect(done).toBe(false);
    online = true;
    window.dispatchEvent(new Event("online"));
    expect(await result).toBe("вікно");
    expect(calls).toBe(2);
  });

  test("з мережею помилка після всіх спроб доходить до запобіжника", async () => {
    let calls = 0;
    const failing = async () => {
      calls += 1;
      throw new Error("Failed to fetch");
    };
    await expect(retryImport(failing, 2, 1)).rejects.toThrow("Failed to fetch");
    expect(calls).toBe(3);
  });
});
