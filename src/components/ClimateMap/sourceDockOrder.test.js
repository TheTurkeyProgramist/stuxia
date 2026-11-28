import { mergeRow, swapIds } from "./sourceDockOrder.js";

describe("порядок джерел у рядах", () => {
  test("обмін місцями", () => {
    expect(swapIds(["a", "b", "c"], "a", "c")).toEqual(["c", "b", "a"]);
    expect(swapIds(["a", "b"], "a", "x")).toEqual(["a", "b"]);
  });

  test("зміна в одному ряду не зсуває інший", () => {
    expect(mergeRow(["windy", "f1", "ventusky", "f2"], ["f2", "f1"])).toEqual(["windy", "f2", "ventusky", "f1"]);
    expect(mergeRow(["windy", "f1", "ventusky"], ["ventusky", "windy"])).toEqual(["ventusky", "f1", "windy"]);
  });
});
