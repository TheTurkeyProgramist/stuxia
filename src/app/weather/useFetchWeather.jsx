import { useCallback } from "react";
import localforage from "localforage";
import { notifyWeatherHazardsLocal } from "../../utils/emergencyAlerts.js";
import { buildForecastUrl, buildSeasonalUrl } from "../../utils/openMeteoUrls.js";
import { findServerCity } from "../../utils/serverCities.js";
import { fetchServerForecast } from "../../utils/serverWeather.js";
import { isPushSubscribed } from "../../utils/pushNotifications.js";
import { MdPlace, MdWarning } from "react-icons/md";
import { buildYesterdayTemps } from "../../utils/yesterdayDiff.js";
import { loadFirebase } from "../../firebaseLazy.js";
import axios from "axios";
import { findCityInDatabase } from "../../utils/citiesDatabase.js";
import i18n from "../../i18n/i18n.js";
import {
  getWeatherIcon, getWeatherSummaryText, formatShortDate, formatWeekdayShort, formatDayMonth,
} from "../../utils/weatherText.js";
import toast from "react-hot-toast";
import { getTodayKey } from "../../utils/settingsSync";
import {
  CLOUD_LIMITS, usedTodayFromCloud, writeWithDailyCounter,
} from "../../utils/cloudCounter";
import { aggregateHourlyByDay } from "../../utils/dailyAggregates";
import { blendWithConsensus } from "../../utils/weatherConsensus";
import { deriveFromHourly } from "../../utils/openMeteoDerive";
import {
  fetchWeatherConsensus, consensusCacheKey, WEATHER_CACHE_TTL_MS, fetchSeasonalCached,
} from "./weatherSources.js";
import { notifyWeatherSummary, getWeatherIconSymbol } from "./weatherSummary.jsx";
import { findDuplicateCityCard } from "./savedCards.js";
import {
  maxCustomCardsFor, SOFT_CUSTOM_WEATHER_CARDS, cardLimitMessage, MAX_DAILY_CARD_ADDITIONS,
  MAX_URL_SEARCH_CARDS,
} from "./cardLimits.js";

// Повне завантаження погоди для картки: сервер Стихії або Open-Meteo, консенсус моделей, сезонний прогноз
export const useFetchWeather = ({
  hideGpsCardRef, weatherCardsRef, setWeatherCards, userRef, setDailyCardAdditions,
}) => {
  const fetchWeather = useCallback(
    async (cityData, isMain, lat = null, lon = null, insertAtFirst = false, notify = null) => {
      // notify(text) — куди повідомити про відмову (консоль команд); без нього — alert/toast як завжди
      const report = notify || ((text) => alert(text));
      // GPS-картку вимкнено в бета-функціях — не робимо зайвих запитів
      if (isMain && hideGpsCardRef.current) return;
      try {
        let targetLat = lat;
        let targetLon = lon;
        let displayName =
          typeof cityData === "string"
            ? cityData
            : cityData?.fullName || i18n.t("ui.App.vashaLokatsiia");

        if (cityData && typeof cityData === "object" && cityData.lat) {
          targetLat = cityData.lat;
          targetLon = cityData.lon;
          displayName = cityData.fullName || displayName;
        } else if (typeof cityData === "string") {
          const dbMatch = findCityInDatabase(cityData);
          if (dbMatch) {
            targetLat = dbMatch.lat;
            targetLon = dbMatch.lon;
            displayName = dbMatch.fullName;
            cityData = { id: `search-${dbMatch.name.toLowerCase()}` };
          } else {
            const geo = await axios.get(
              `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityData)}&count=1&language=uk`,
              { timeout: 8000 }
            );
            if (geo.data.results && geo.data.results[0]) {
              targetLat = geo.data.results[0].latitude;
              targetLon = geo.data.results[0].longitude;
              displayName = geo.data.results[0].name;
              cityData = { id: Date.now() }; // Створюємо об'єкт для нової картки
            } else {
              report(i18n.t("ui.App.mistoNeZnaidenoV"));
              return false;
            }
          }
        }

        const id = isMain ? "main-card" : cityData?.id || Date.now();
        const isNewCard =
          !isMain && !weatherCardsRef.current.find((c) => c.id === id);

        if (isNewCard) {
          // Те саме місто вже є серед власних карток — другу не створюємо
          const duplicateCard = findDuplicateCityCard(
            weatherCardsRef.current,
            targetLat,
            targetLon,
          );
          if (duplicateCard) {
            if (notify) {
              notify(i18n.t("ui.App.vzheIeSeredVashykh", { locationName: duplicateCard.locationName }));
              return false;
            }
            toast(i18n.t("ui.App.vzheIeSeredVashykh", { locationName: duplicateCard.locationName }), {
              id: "duplicate-city-card",
              icon: <MdPlace style={{ color: "#00ffe5", fontSize: "18px" }} />,
            });
            return false;
          }

          const customCardsCount = weatherCardsRef.current.filter(
            (card) => !card.isMain,
          ).length;
          if (customCardsCount >= maxCustomCardsFor(hideGpsCardRef.current)) {
            report(cardLimitMessage(hideGpsCardRef.current));
            return false;
          }
          if (customCardsCount >= SOFT_CUSTOM_WEATHER_CARDS) {
            toast(i18n.t("ui.App.bilsheKartokSprychyniaieNavantazhennia", { SOFT_CUSTOM_WEATHER_CARDS: SOFT_CUSTOM_WEATHER_CARDS }), { icon: <MdWarning style={{ color: "#ffb300", fontSize: "18px" }} />, duration: 4000 });
          }

          // Незареєстровані користувачі не мають ліміту на 3 картки/тиждень
          if (userRef.current) {
            try {
              const { db, doc, getDoc } = await loadFirebase();
              const uid = userRef.current.uid;
              const userDoc = await getDoc(doc(db, "config", uid));
              // Доба за UTC, як у правилах Firestore (час запису ставить сервер)
              const counterRef = {
                current: {
                  date: getTodayKey(),
                  count: usedTodayFromCloud(
                    userDoc.exists() ? userDoc.data() : {},
                    CLOUD_LIMITS.cardAdditions,
                  ),
                },
              };

              setDailyCardAdditions(counterRef.current.count);
              const result = await writeWithDailyCounter({
                uid,
                data: {},
                limitConfig: CLOUD_LIMITS.cardAdditions,
                counterRef,
              });
              setDailyCardAdditions(counterRef.current.count);
              if (!result.ok) {
                report(i18n.t("ui.App.vyDosiahlyLimituV", { MAX_DAILY_CARD_ADDITIONS: MAX_DAILY_CARD_ADDITIONS }));
                return false;
              }
            } catch (e) {
              console.error("Помилка перевірки ліміту Firestore:", e);
            }
          }
        }

        const url = buildForecastUrl(targetLat, targetLon);
        // Кеш відповіді Open-Meteo: 10 хв на пару координат
        // v2: вітер у м/с (раніше API віддавав км/год)
        const cacheKey = `om_cache_v2_${Number(targetLat).toFixed(2)},${Number(targetLon).toFixed(2)}`;
        // Серверне місто (усі міста бази, а GPS — у межах 5 км від них): прогноз і консенсус
        // готує сервер Стихії, ліміт Open-Meteo відвідувача не витрачається.
        // Сервер недоступний — далі звичайний шлях напряму до Open-Meteo.
        const serverCity = findServerCity(targetLat, targetLon);
        const serverData = serverCity ? await fetchServerForecast(serverCity.slug) : null;
        if (serverData?.consensus?.hourly) {
          // Легке оновлення «зараз» змішує з консенсусом із цього кешу
          localforage
            .setItem(consensusCacheKey(targetLat, targetLon), { time: Date.now(), data: serverData.consensus })
            .catch(() => {});
        }
        // Звірка з іншими моделями йде паралельно й ніколи не кидає помилку
        const consensusPromise = serverData
          ? Promise.resolve(serverData.consensus?.hourly ? serverData.consensus : null)
          : fetchWeatherConsensus(targetLat, targetLon);
        let d = serverData?.main || null;
        // Коли отримано повний прогноз — від цього рахуємо наступне повне оновлення (weatherRefresh.js).
        // Для серверних — момент отримання: сервер сам стежить за свіжістю, а час його даних
        // не має змушувати картку перепитувати щохвилини
        let fetchedAt = Date.now();
        if (!d) {
          try {
            const cached = await localforage.getItem(cacheKey);
            if (cached?.data && Date.now() - cached.time < WEATHER_CACHE_TTL_MS) {
              d = cached.data;
              fetchedAt = cached.time;
            }
          } catch {
            d = null;
          }
        }

        if (!d) {
          let res;
          let lastRequestError;
          for (let attempt = 0; attempt < 2; attempt += 1) {
            try {
              res = await axios.get(url, { timeout: 20000 });
              break;
            } catch (error) {
              lastRequestError = error;
              if (attempt === 0) {
                await new Promise((resolve) => setTimeout(resolve, 1000));
              }
            }
          }
          if (!res) throw lastRequestError;
          d = res.data;
          localforage
            .setItem(cacheKey, { time: Date.now(), data: d })
            .catch(() => {});
        }

        // Денні дані й повільні величини «зараз» — з погодинного ряду
        d = deriveFromHourly(d);

        // Медіана 4 моделей замість однієї; сирий best_match лишаємо для попереджень
        // про небезпеку — там краще перестрахуватися, ніж згладити пік пориву
        const rawData = d;
        const { data: blendedData, accuracy: forecastAccuracy } = blendWithConsensus(
          d,
          await consensusPromise,
        );
        d = blendedData;
        if (forecastAccuracy) {
          console.log(
            `🎯 Консенсус ${forecastAccuracy.models.length} моделей для ${displayName}, розкид ±${forecastAccuracy.tempSpread ?? "?"}°C`,
          );
        }

        // СИРИЙ лог для перевірки що повертає API
        console.log("💾 RAW API RESPONSE for", displayName, d);

        // Детальне логування для діагностики
        console.log("API Response raw data:", {
          hasResponse: !!d,
          currentData: d.current,
          hourlyData: d.hourly
            ? {
                time: d.hourly.time?.slice(0, 2),
                wind: d.hourly.wind_speed_10m?.slice(0, 2),
              }
            : null,
          dailyData: d.daily
            ? {
                time: d.daily.time?.slice(0, 2),
                uv_index_max: d.daily.uv_index_max?.slice(0, 2),
                wind_speed_10m_max: d.daily.wind_speed_10m_max?.slice(0, 2),
              }
            : null,
        });

        // Попередження за відсутність даних
        if (!d.current || d.current.wind_speed_10m === undefined) {
          console.error("❌ Wind speed data missing from current!", {
            hasCurrentData: !!d.current,
            currentKeys: d.current ? Object.keys(d.current) : [],
            windSpeed: d.current?.wind_speed_10m,
          });
        }
        if (!d.daily?.uv_index_max || d.daily.uv_index_max.length === 0) {
          console.error("❌ UV index data missing from daily!", {
            hasDailyData: !!d.daily,
            dailyKeys: d.daily ? Object.keys(d.daily) : [],
            uvIndex: d.daily?.uv_index_max,
            uvLength: d.daily?.uv_index_max?.length,
          });
        }
        if (!d.hourly?.wind_speed_10m) {
          console.error("❌ Hourly wind data missing!", {
            hasHourlyData: !!d.hourly,
            hourlyKeys: d.hourly ? Object.keys(d.hourly) : [],
            wind: d.hourly?.wind_speed_10m,
          });
        }

        // Один короткий огляд погоди на годину без спаму (спільне з легким оновленням)
        notifyWeatherSummary(displayName, d.current);
        // Гроза, ураган, ожеледь… у найближчі години — поки Стихія відкрита.
        // Якщо пристрій підписаний на push, цю картку стереже сервер — не дублюємо.
        notifyWeatherHazardsLocal({
          cardId: id,
          placeName: displayName,
          hourly: rawData.hourly,
          utcOffsetSeconds: rawData.utc_offset_seconds,
          skip: isPushSubscribed(),
        }).catch(() => {});
        const nowLocal = new Date();
        let targetHour = nowLocal.getHours();
        if (targetHour >= 18) {
          targetHour = 18;
        }
        const localHourStr = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, "0")}-${String(nowLocal.getDate()).padStart(2, "0")}T${String(targetHour).padStart(2, "0")}:00`;
        let hStartIndex = (d.hourly?.time || []).findIndex((t) =>
          t.startsWith(localHourStr),
        );
        if (hStartIndex === -1) hStartIndex = 0;


        const hourlyForecastLimit = 7 * 24;

        setWeatherCards((prev) => {
          // Поки йшов запит, GPS-картку вимкнули
          if (isMain && hideGpsCardRef.current) return prev;
          const existingCard = prev.find((c) => c.id === id);

          // Логування перед створенням карти
          console.log(`Creating weather card for ${displayName}`, {
            windSpeedCurrent: d.current?.wind_speed_10m,
            windSpeedHourly: d.hourly?.wind_speed_10m?.slice(0, 3),
            uvIndexDaily: d.daily?.uv_index_max?.slice(0, 3),
          });

          const hourlyByDay = aggregateHourlyByDay(d.hourly);

          const newCardData = {
            id: id,
            isMain: isMain,
            windUnit: "ms",
            // Температура вчорашніх 24 годин — для рядка «Порівняно з учора»
            yesterdayTemps: buildYesterdayTemps(d.hourly, d.daily?.time?.[0]),
            fetchedAt,
            updatedAt: fetchedAt,
            // Серверне місто (slug) — дані з нашого сервера, а не з ліміту відвідувача
            serverCity: serverData ? serverCity.slug : null,
            // Київ за замовчуванням, коли GPS вимкнено або недоступний — картка покаже підказку
            isFallbackLocation: isMain && !!cityData?.isFallback,
            locationName:
              isMain && !cityData?.fullName
                ? i18n.t("ui.App.vashaLokatsiia")
                : isMain && cityData?.isFallback
                  ? displayName
                  : existingCard
                  ? existingCard.locationName
                  : displayName,
            lat: targetLat,
            lon: targetLon,
            // Зсув часового поясу міста — щоб знати, яке «вчора» там (див. ефект №2)
            utcOffsetSeconds: Number.isFinite(d.utc_offset_seconds) ? d.utc_offset_seconds : null,
            // Назва поясу (Europe/Kyiv): астрокалендар дивиться на рік уперед, а зсув міняється влітку й узимку
            timeZone: d.timezone || null,
            // Скільки моделей звірено і наскільки вони розходяться (null — лише best_match)
            accuracy: forecastAccuracy,
            current: {
              temp: `${Math.round(d.current.temperature_2m)}°C`,
              tempNum: Math.round(d.current.temperature_2m),
              feels_like: `${Math.round(d.current.apparent_temperature)}°C`,
              humidity: `${d.current.relative_humidity_2m}%`,
              // Тиск на рівні моря — як у погодинному списку (зі старого кешу — біля поверхні)
              pressure: `${Math.round(d.current.pressure_msl ?? d.current.surface_pressure)} hPa`,
              wind_speed: `${d.current.wind_speed_10m ?? 0} м/с`,
              windNum: d.current.wind_speed_10m ?? 0,
              wind_direction_10m: d.current.wind_direction_10m ?? 0,
              wind_gusts_10m: d.current.wind_gusts_10m ?? 0,
              uv_index: d.daily?.uv_index_max?.[0] ?? 0,
              cloud_cover: d.current.cloud_cover ?? 0,
              visibility: d.current.visibility ?? 0,
              dew_point_2m: d.current.dew_point_2m ?? 0,
              snow_depth: d.current.snow_depth ?? 0,
              evapotranspiration: d.current.et0_fao_evapotranspiration ?? 0,
              freezing_level_height: d.current.freezing_level_height ?? 0,
              soil_temperature_0cm: d.current.soil_temperature_0cm ?? 0,
              description: i18n.t("newsWeather.weatherRefresh.zaKodom", { v0: d.current.weather_code }),
              weather_code: d.current.weather_code,
              is_day: d.current.is_day,
              iconPlaceholder: getWeatherIcon(d.current.weather_code, d.current.is_day),
              iconSymbol: getWeatherIconSymbol(d.current.weather_code, d.current.is_day),
            },
            hourly: (d.hourly?.time || [])
              .slice(hStartIndex, hStartIndex + hourlyForecastLimit)
              .map((t, i) => {
                const dataIdx = hStartIndex + i;
                const timestamp = new Date(t);
                const dateStr = t.slice(0, 10);
                const dayIdx = (d.daily?.time || []).indexOf(dateStr);
                let hourIsDay;
                if (dayIdx !== -1 && d.daily?.sunrise?.[dayIdx] && d.daily?.sunset?.[dayIdx]) {
                  hourIsDay = (t >= d.daily.sunrise[dayIdx] && t <= d.daily.sunset[dayIdx]) ? 1 : 0;
                } else {
                  const hr = timestamp.getHours();
                  hourIsDay = (hr >= 6 && hr < 21) ? 1 : 0;
                }
                return {
                  time: `${String(timestamp.getHours()).padStart(2, "0")}:00`,
                  dateLabel: formatDayMonth(timestamp),
                  fullTime: t,
                  temp: `${Math.round(d.hourly?.temperature_2m?.[dataIdx] ?? 0)}°C`,
                  tempNum: Math.round(d.hourly?.temperature_2m?.[dataIdx] ?? 0),
                  feels_like: `${Math.round(d.hourly?.apparent_temperature?.[dataIdx] ?? 0)}°C`,
                  windNum: d.hourly?.wind_speed_10m?.[dataIdx] ?? 0,
                  wind_direction_10m:
                    d.hourly?.wind_direction_10m?.[dataIdx] ?? 0,
                  wind_gusts_10m: d.hourly?.wind_gusts_10m?.[dataIdx] ?? 0,
                  relative_humidity_2m:
                    d.hourly?.relative_humidity_2m?.[dataIdx] ?? null,
                  dew_point_2m: d.hourly?.dew_point_2m?.[dataIdx] ?? null,
                  precipitation: d.hourly?.precipitation?.[dataIdx] ?? null,
                  precipitation_probability:
                    d.hourly?.precipitation_probability?.[dataIdx] ?? 0,
                  uv_index: d.hourly?.uv_index?.[dataIdx] ?? 0,
                  rain: d.hourly?.rain?.[dataIdx] ?? null,
                  pressure_msl: d.hourly?.pressure_msl?.[dataIdx] ?? null,
                  cloud_cover: d.hourly?.cloud_cover?.[dataIdx] ?? null,
                  visibility: d.hourly?.visibility?.[dataIdx] ?? 0,
                  snow_depth: d.hourly?.snow_depth?.[dataIdx] ?? null,
                  evapotranspiration: d.hourly?.et0_fao_evapotranspiration?.[dataIdx] ?? 0,
                  freezing_level_height: d.hourly?.freezing_level_height?.[dataIdx] ?? null,
                  soil_temperature_0cm: d.hourly?.soil_temperature_0cm?.[dataIdx] ?? null,
                  weather_code: d.hourly?.weather_code?.[dataIdx] ?? 0,
                  is_day: hourIsDay,
                  iconPlaceholder: getWeatherIcon(
                    d.hourly?.weather_code?.[dataIdx] ?? 0,
                    hourIsDay
                  ),
                  iconSymbol: getWeatherIconSymbol(
                    d.hourly?.weather_code?.[dataIdx] ?? 0,
                    hourIsDay
                  ),
                  description: getWeatherSummaryText(
                    d.hourly?.weather_code?.[dataIdx] ?? 0,
                    hourIsDay,
                  ),
                };
              }),
            daily16: (d.daily?.time || []).map((t, i) => ({
              date: formatShortDate(t),
              fullDate: t,
              day: formatWeekdayShort(t),
              temp_day: `${Math.round(d.daily.temperature_2m_max[i] ?? 0)}°C`,
              temp_night: `${Math.round(d.daily.temperature_2m_min[i] ?? 0)}°C`,
              uv_index: d.daily.uv_index_max?.[i] ?? 0,
              wind_speed: `${d.daily.wind_speed_10m_max?.[i] ?? 0} м/с`,
              wind_direction_10m:
                d.daily.wind_direction_10m_dominant?.[i] ?? 0,
              precipitation_probability_max:
                d.daily.precipitation_probability_max?.[i] ?? 0,
              rain_sum: d.daily.rain_sum?.[i] ?? 0,
              precipitation_sum: d.daily.precipitation_sum?.[i] ?? 0,
              evapotranspiration: d.daily.et0_fao_evapotranspiration?.[i] ?? 0,
              sunrise: d.daily.sunrise?.[i] ?? null,
              sunset: d.daily.sunset?.[i] ?? null,
              wind_gusts_max: d.daily.wind_gusts_10m_max?.[i] ?? null,
              feels_like_max: d.daily.apparent_temperature_max?.[i] ?? null,
              feels_like_min: d.daily.apparent_temperature_min?.[i] ?? null,
              snowfall_sum: d.daily.snowfall_sum?.[i] ?? null,
              // Середня хмарність і найгірша видимість за день — з погодинних даних
              cloud_cover_mean: hourlyByDay[t]?.cloudCoverMean ?? null,
              visibility_min: hourlyByDay[t]?.visibilityMin ?? null,
              // Середні за добу з погодинних даних — для правої осі графіка «16 днів»
              pressure_mean: hourlyByDay[t]?.pressureMean ?? null,
              humidity_mean: hourlyByDay[t]?.humidityMean ?? null,
              dew_point_mean: hourlyByDay[t]?.dewPointMean ?? null,
              snow_depth_max: hourlyByDay[t]?.snowDepthMax ?? null,
              freezing_mean: hourlyByDay[t]?.freezingMean ?? null,
              soil_mean: hourlyByDay[t]?.soilMean ?? null,
              weather_code: d.daily.weather_code[i] ?? 0,
              is_day: 1,
              iconPlaceholder: getWeatherIcon(d.daily.weather_code[i] ?? 0, 1),
              iconSymbol: getWeatherIconSymbol(d.daily.weather_code[i] ?? 0, 1),
              description: getWeatherSummaryText(d.daily.weather_code[i] ?? 0, 1),
            })),
          };

          console.log(`Card data created for ${displayName}:`, {
            windSpeedStored: newCardData.current.windNum,
            uvIndexStored: newCardData.current.uv_index,
            hourlyWindSample: newCardData.hourly
              ?.slice(0, 2)
              .map((h) => h.windNum),
            dailyWindSample: newCardData.daily16
              ?.slice(0, 2)
              .map((d) => d.wind_speed),
          });

          if (insertAtFirst) {
            const wasManual = prev.some((c) => c.id === id && !c.isMain && !c.fromUrl);
            const filtered = prev.filter((c) => c.id !== id);
            // Пошукові картки (з адреси) — не більше 4; найстарша з них випадає.
            // Власні картки, додані вручну, ніколи не видаляються.
            const urlCard = wasManual ? newCardData : { ...newCardData, fromUrl: true };
            let urlKept = urlCard.fromUrl ? 1 : 0;
            let customTotal = 1; // нова картка вже займає одне місце
            const limit = maxCustomCardsFor(hideGpsCardRef.current);
            const kept = [];
            for (const c of filtered) {
              if (c.isMain) { kept.push(c); continue; }
              customTotal += 1;
              if (c.fromUrl) {
                urlKept += 1;
                if (urlKept > MAX_URL_SEARCH_CARDS) { customTotal -= 1; continue; }
              }
              kept.push(c);
            }
            // Понад загальний ліміт — прибираємо з кінця лише ті, що з адреси
            for (let i = kept.length - 1; i >= 0 && customTotal > limit; i--) {
              if (kept[i].fromUrl) { kept.splice(i, 1); customTotal -= 1; }
            }
            return [urlCard, ...kept];
          }

          if (isMain) {
            const hasMain = prev.some((c) => c.isMain);
            if (hasMain) return prev.map((c) => (c.isMain ? newCardData : c));
            return [newCardData, ...prev];
          } else {
            return existingCard
              ? prev.map((c) => (c.id === id ? newCardData : c))
              : prev.filter((c) => !c.isMain).length >=
                  maxCustomCardsFor(hideGpsCardRef.current)
                ? prev
                : [...prev, newCardData];
          }
        });

        // Сезонний прогноз (до ~210 днів) — окремий запит, не блокує основний
        try {
          const sd = await fetchSeasonalCached(
            targetLat,
            targetLon,
            buildSeasonalUrl(targetLat, targetLon),
            serverCity?.slug,
          );
          if (sd?.daily?.time?.length) {
            const seasonalData = sd.daily.time.map((t, i) => ({
              fullDate: t,
              date: formatShortDate(t),
              day: formatWeekdayShort(t),
              // Seasonal API returns ensemble means (arrays of arrays) — take index 0 (mean)
              temp_day: `${Math.round(
                Array.isArray(sd.daily.temperature_2m_max?.[0])
                  ? sd.daily.temperature_2m_max[0][i] ?? 0
                  : sd.daily.temperature_2m_max?.[i] ?? 0
              )}°C`,
              temp_night: `${Math.round(
                Array.isArray(sd.daily.temperature_2m_min?.[0])
                  ? sd.daily.temperature_2m_min[0][i] ?? 0
                  : sd.daily.temperature_2m_min?.[i] ?? 0
              )}°C`,
              wind_speed: `${Math.round(
                Array.isArray(sd.daily.wind_speed_10m_max?.[0])
                  ? sd.daily.wind_speed_10m_max[0][i] ?? 0
                  : sd.daily.wind_speed_10m_max?.[i] ?? 0
              )} м/с`,
              precipitation_sum:
                Array.isArray(sd.daily.precipitation_sum?.[0])
                  ? sd.daily.precipitation_sum[0][i] ?? 0
                  : sd.daily.precipitation_sum?.[i] ?? 0,
              isSeasonal: true,
            }));
            setWeatherCards((prev) =>
              prev.map((c) =>
                c.id === id ? { ...c, seasonal: seasonalData } : c
              )
            );
          }
        } catch (sErr) {
          console.warn("Seasonal forecast unavailable:", sErr.message);
        }
      } catch (error) {
        console.error("Помилка завантаження погоди", error);
        if (notify) {
          notify(i18n.t("ui.App.neVdalosiaZavantazhytyPohodu"));
          return false;
        }
      }
    },
    [],
  );

  return { fetchWeather };
};
