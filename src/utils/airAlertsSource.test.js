import { REGION_BY_UID, raionsFromAlerts, statesFromAlerts, kyivStamp } from "./airAlertsSource.js";
import { REGION_NAMES } from "../components/ClimateMap/styxiaAlerts.js";

const alert = (extra) => ({ alert_type: "air_raid", alert_level: "red", finished_at: null, started_at: "2026-11-29T12:58:20.000Z", ...extra });

describe("тривоги alerts.in.ua", () => {
  test("назви областей збігаються з назвами на карті", () => {
    expect(Object.values(REGION_BY_UID).sort()).toEqual(Object.values(REGION_NAMES).sort());
  });

  test("час переводиться в київський", () => {
    expect(kyivStamp("2026-11-29T12:58:20.000Z")).toBe("2026-11-29 14:58:20");
  });

  test("райони: тривога в усьому районі важливіша за тривогу в його громаді", () => {
    const hromada = alert({ location_type: "hromada", location_oblast: "Сумська область", location_raion: "Сумський район" });
    const raion = alert({ location_type: "raion", location_title: "Сумський район", location_oblast: "Сумська область", alert_level: "yellow" });
    expect(raionsFromAlerts([hromada])["Сумська область|Сумський район"]).toMatchObject({ level: "red", part: true });
    expect(raionsFromAlerts([hromada, raion])["Сумська область|Сумський район"]).toMatchObject({ level: "yellow", part: false });
  });

  test("уся область, частина області, жовтий рівень і спокій", () => {
    const states = statesFromAlerts([
      alert({ location_uid: "14", location_oblast: "Київська область" }),
      alert({ location_uid: "999", location_type: "raion", location_oblast: "Сумська область" }),
      alert({ location_uid: "27", location_oblast: "Львівська область", alert_level: "yellow" }),
      alert({ location_uid: "18", location_oblast: "Одеська область", alert_type: "artillery_shelling" }),
    ]);
    expect(states["Київська область"]).toEqual({ alertnow: true, partial: false, yellow: false, partRed: false, changed: "2026-11-29 14:58:20" });
    expect(states["Сумська область"]).toMatchObject({ alertnow: false, partial: true });
    expect(states["Львівська область"]).toMatchObject({ alertnow: false, partial: true });
    expect(states["Одеська область"]).toEqual({ alertnow: false, partial: false, yellow: false, partRed: false, changed: "" });
    expect(states["м. Київ"].alertnow).toBe(false);
  });
});
