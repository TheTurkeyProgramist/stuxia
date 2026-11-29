import { alertAt, placeAt } from "./cityAlert.js";

const square = (x, size) => ({ type: "Polygon", coordinates: [[[x, 0], [x + size, 0], [x + size, size], [x, size], [x, 0]]] });
const regions = {
  features: [
    { properties: { iso: "UA-32" }, geometry: square(0, 10) },
    { properties: { iso: "UA-30" }, geometry: square(1, 2) },
  ],
};
const raions = { features: [{ properties: { oblast: "Київська область", name: "Бучанський район" }, geometry: square(5, 4) }] };

describe("тривога в місті", () => {
  test("область і район за координатами; Київ — окремо; закордон — null", () => {
    expect(placeAt(2, 6, regions, raions)).toEqual({ oblast: "Київська область", raion: "Бучанський район" });
    expect(placeAt(1, 2, regions, raions)).toEqual({ oblast: "м. Київ", raion: "" });
    expect(placeAt(50, 50, regions, raions)).toBe(null);
  });

  test("тривога всієї області важливіша за районну, а чужий район не рахується", () => {
    const place = { oblast: "Київська область", raion: "Бучанський район" };
    const own = { level: "yellow", part: false, changed: "b", threats: ["drones"] };
    const data = { states: { "Київська область": { alertnow: false, partial: true } }, raions: { "Київська область|Бучанський район": own } };
    expect(alertAt(place, data)).toEqual({ level: "yellow", part: false, since: "b", threats: ["drones"] });
    expect(alertAt({ ...place, raion: "Інший район" }, data)).toBe(null);
    expect(alertAt(place, { states: { "Київська область": { alertnow: true, changed: "a" } } })).toMatchObject({ level: "red", since: "a" });
  });
});
