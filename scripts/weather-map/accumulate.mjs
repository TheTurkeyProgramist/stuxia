// Накопичені опади й новий сніг від запуску моделі: інтегруємо інтенсивність (мм/год) між сусідніми кадрами.
// Без імпортів, щоб тестувати окремо від збирання.

/** Тепліше за це опади вважаємо дощем, °C */
export const SNOW_BELOW = 0.5;

/**
 * @param frames кадри за зростанням часу: { hour — години від початку шкали, rate — мм/год, temp — °C }
 * @param runHour година запуску моделі: раніше суми нульові
 * @returns для кожного кадру { rain — усі опади, мм; snow — новий сніг, см (1 мм води ≈ 1 см снігу) }
 */
export const accumulate = (frames, runHour) => {
  let rain = null;
  let snow = null;
  let previous = null;
  return frames.map((frame) => {
    rain = rain ? Float32Array.from(rain) : new Float32Array(frame.rate.length);
    snow = snow ? Float32Array.from(snow) : new Float32Array(frame.rate.length);
    if (previous && frame.hour > runHour) {
      const hours = frame.hour - Math.max(previous.hour, runHour);
      for (let i = 0; i < rain.length; i += 1) {
        const amount = ((previous.rate[i] || 0) + (frame.rate[i] || 0)) * 0.5 * hours;
        rain[i] += amount;
        if ((previous.temp[i] + frame.temp[i]) / 2 <= SNOW_BELOW) snow[i] += amount;
      }
    }
    previous = frame;
    return { hour: frame.hour, rain, snow };
  });
};
