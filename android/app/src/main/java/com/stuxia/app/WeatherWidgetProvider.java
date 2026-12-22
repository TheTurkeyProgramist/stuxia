package com.stuxia.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.TimeZone;

/**
 * Віджет «Погода зараз»: місто з застосунку, температура, відчувається, мін/макс, вітер,
 * а на великому розмірі — ще й погодинно. Три вигляди одного віджета:
 *   малий (≈2×1)   — іконка, температура, місто;
 *   середній (≈3×2) — поточна погода повністю;
 *   великий (≈4×3) — середній + найближчі години.
 * Android 12+ сам перемикає вигляд при зміні розміру (RemoteViews з мапою розмірів),
 * на старших — вибираємо в onAppWidgetOptionsChanged.
 * Дані — Open-Meteo (без ключа), кеш у SharedPreferences, щоб офлайн показувати останні значення.
 * Іконки — ті самі react-icons, що на сайті (drawable/ic_w_*, генерує scripts/build-widget-icons.mjs).
 */
public class WeatherWidgetProvider extends AppWidgetProvider {
    static final String PREFS = "stuxia_widget";
    static final String ACTION_REFRESH = "com.stuxia.app.WIDGET_REFRESH";

    private static final int SMALL = 0;
    private static final int MEDIUM = 1;
    private static final int LARGE = 2;
    /** Скільки годин показує великий віджет. */
    private static final int HOURS_SHOWN = 5;

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        render(context, manager, ids);
        fetchAsync(context, goAsync());
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        render(context, manager, new int[]{id});
    }

    @Override
    public void onEnabled(Context context) {
        fetchAsync(context, null);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (ACTION_REFRESH.equals(intent.getAction())) {
            fetchAsync(context, goAsync());
        }
    }

    /** Оновити всі віджети (викликає міст після зміни міста). */
    static void refreshAll(Context context) {
        fetchAsync(context.getApplicationContext(), null);
    }

    private static void fetchAsync(final Context context, final PendingResult pending) {
        new Thread(() -> {
            try {
                fetch(context);
            } catch (Exception ignored) {
                // без мережі лишаємо кеш
            } finally {
                AppWidgetManager manager = AppWidgetManager.getInstance(context);
                int[] ids = manager.getAppWidgetIds(new ComponentName(context, WeatherWidgetProvider.class));
                render(context, manager, ids);
                if (pending != null) pending.finish();
            }
        }).start();
    }

    private static void fetch(Context context) throws Exception {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        if (!prefs.contains("lat") || !prefs.contains("lon")) return;
        double lat = prefs.getFloat("lat", 0f);
        double lon = prefs.getFloat("lon", 0f);
        // forecast_hours з запасом: якщо кеш постаріє на кілька годин, у віджеті все одно будуть майбутні години
        String url = String.format(Locale.US,
                "https://api.open-meteo.com/v1/forecast?latitude=%.4f&longitude=%.4f"
                        + "&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day"
                        + "&hourly=temperature_2m,weather_code,is_day&forecast_hours=12"
                        + "&daily=temperature_2m_max,temperature_2m_min&wind_speed_unit=ms&timezone=auto&forecast_days=1",
                lat, lon);
        HttpURLConnection conn = (HttpURLConnection) new URL(url).openConnection();
        conn.setConnectTimeout(10000);
        conn.setReadTimeout(10000);
        try {
            if (conn.getResponseCode() != 200) return;
            StringBuilder sb = new StringBuilder();
            try (BufferedReader r = new BufferedReader(new InputStreamReader(conn.getInputStream(), "UTF-8"))) {
                String line;
                while ((line = r.readLine()) != null) sb.append(line);
            }
            JSONObject json = new JSONObject(sb.toString());
            JSONObject cur = json.getJSONObject("current");
            JSONObject daily = json.getJSONObject("daily");
            prefs.edit()
                    .putFloat("temp", (float) cur.getDouble("temperature_2m"))
                    .putFloat("feels", (float) cur.getDouble("apparent_temperature"))
                    .putInt("code", cur.getInt("weather_code"))
                    .putInt("isDay", cur.optInt("is_day", 1))
                    .putFloat("wind", (float) cur.getDouble("wind_speed_10m"))
                    .putFloat("max", (float) daily.getJSONArray("temperature_2m_max").getDouble(0))
                    .putFloat("min", (float) daily.getJSONArray("temperature_2m_min").getDouble(0))
                    .putString("hours", parseHours(json).toString())
                    .putLong("updatedAt", System.currentTimeMillis())
                    .apply();
        } finally {
            conn.disconnect();
        }
    }

    /**
     * Погодинні дані → [{e: мітка часу UTC (мс), t: "15:00" за часом міста, c: код, d: день?, v: °C}].
     * Час Open-Meteo віддає місцевий для міста, тож мітку рахуємо через utc_offset_seconds —
     * інакше в іншому часовому поясі віджет показував би вже минулі години.
     */
    private static JSONArray parseHours(JSONObject json) {
        JSONArray out = new JSONArray();
        try {
            JSONObject hourly = json.getJSONObject("hourly");
            JSONArray time = hourly.getJSONArray("time");
            JSONArray temp = hourly.getJSONArray("temperature_2m");
            JSONArray code = hourly.getJSONArray("weather_code");
            JSONArray isDay = hourly.optJSONArray("is_day");
            long offsetMs = json.optLong("utc_offset_seconds", 0L) * 1000L;
            SimpleDateFormat iso = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm", Locale.US);
            iso.setTimeZone(TimeZone.getTimeZone("UTC"));
            for (int i = 0; i < time.length(); i++) {
                if (temp.isNull(i) || code.isNull(i)) continue;
                String t = time.getString(i);
                Date local = iso.parse(t);
                if (local == null) continue;
                JSONObject h = new JSONObject();
                h.put("e", local.getTime() - offsetMs);
                h.put("t", t.length() >= 16 ? t.substring(11, 16) : t);
                h.put("c", code.getInt(i));
                h.put("d", isDay == null ? 1 : isDay.optInt(i, 1));
                h.put("v", temp.getDouble(i));
                out.put(h);
            }
        } catch (Exception ignored) {
            // без погодинних даних великий віджет просто покаже поточну погоду
        }
        return out;
    }

    private static void render(Context context, AppWidgetManager manager, int[] ids) {
        if (ids == null || ids.length == 0) return;
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        for (int id : ids) {
            RemoteViews views;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                // Система бере найбільший вигляд, що влазить у поточний розмір віджета
                Map<SizeF, RemoteViews> bySize = new HashMap<>();
                bySize.put(new SizeF(100f, 40f), build(context, prefs, SMALL));
                bySize.put(new SizeF(170f, 100f), build(context, prefs, MEDIUM));
                bySize.put(new SizeF(250f, 170f), build(context, prefs, LARGE));
                views = new RemoteViews(bySize);
            } else {
                views = build(context, prefs, sizeFor(manager.getAppWidgetOptions(id)));
            }
            manager.updateAppWidget(id, views);
        }
    }

    /** До Android 12: розмір з опцій віджета (у портреті — мінімальна ширина × максимальна висота). */
    private static int sizeFor(Bundle options) {
        if (options == null) return MEDIUM;
        int w = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
        int h = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        if (w == 0 || h == 0) return MEDIUM;
        if (w >= 250 && h >= 170) return LARGE;
        if (w >= 170 && h >= 100) return MEDIUM;
        return SMALL;
    }

    private static RemoteViews build(Context context, SharedPreferences prefs, int size) {
        int layout = size == SMALL ? R.layout.widget_weather_small
                : size == LARGE ? R.layout.widget_weather_large
                : R.layout.widget_weather;
        RemoteViews v = new RemoteViews(context.getPackageName(), layout);

        Intent open = new Intent(context, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        v.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(context, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        if (size != SMALL) {
            Intent refresh = new Intent(context, WeatherWidgetProvider.class).setAction(ACTION_REFRESH);
            v.setOnClickPendingIntent(R.id.widget_refresh, PendingIntent.getBroadcast(context, 1, refresh,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }

        if (!prefs.contains("updatedAt")) {
            v.setViewVisibility(R.id.widget_data, View.GONE);
            v.setViewVisibility(R.id.widget_empty, View.VISIBLE);
            v.setTextViewText(R.id.widget_empty, context.getString(
                    prefs.contains("lat") ? R.string.widget_loading : R.string.widget_pick_city));
            return v;
        }

        String unit = prefs.getString("unit", "C");
        int code = prefs.getInt("code", 0);
        boolean day = prefs.getInt("isDay", 1) == 1;
        String name = prefs.getString("name", "");
        String desc = describe(context, code);
        v.setViewVisibility(R.id.widget_data, View.VISIBLE);
        v.setViewVisibility(R.id.widget_empty, View.GONE);
        v.setTextViewText(R.id.widget_city, name.isEmpty() ? context.getString(R.string.app_name) : name);
        v.setImageViewResource(R.id.widget_icon, icon(code, day));
        v.setContentDescription(R.id.widget_icon, desc);
        v.setTextViewText(R.id.widget_temp, temp(prefs.getFloat("temp", 0f), unit));
        if (size == SMALL) return v;

        v.setTextViewText(R.id.widget_desc, desc);
        v.setTextViewText(R.id.widget_feels, context.getString(R.string.widget_feels,
                temp(prefs.getFloat("feels", 0f), unit)));
        v.setTextViewText(R.id.widget_range, "↑ " + temp(prefs.getFloat("max", 0f), unit)
                + "  ↓ " + temp(prefs.getFloat("min", 0f), unit));
        v.setTextViewText(R.id.widget_wind, context.getString(R.string.widget_wind,
                Math.round(prefs.getFloat("wind", 0f) * 10f) / 10f));
        v.setTextViewText(R.id.widget_updated, new SimpleDateFormat("HH:mm", Locale.getDefault())
                .format(new Date(prefs.getLong("updatedAt", 0L))));
        if (size == LARGE) fillHours(context, v, prefs.getString("hours", "[]"), unit);
        return v;
    }

    private static void fillHours(Context context, RemoteViews v, String hoursJson, String unit) {
        v.removeAllViews(R.id.widget_hours);
        try {
            JSONArray hours = new JSONArray(hoursJson);
            // Пропускаємо поточну й минулі години (кеш міг постаріти)
            long from = System.currentTimeMillis() + 30 * 60 * 1000L;
            int shown = 0;
            for (int i = 0; i < hours.length() && shown < HOURS_SHOWN; i++) {
                JSONObject h = hours.getJSONObject(i);
                if (h.optLong("e", 0L) < from) continue;
                RemoteViews cell = new RemoteViews(context.getPackageName(), R.layout.widget_hour_cell);
                cell.setTextViewText(R.id.hour_time, h.optString("t"));
                cell.setImageViewResource(R.id.hour_icon, icon(h.optInt("c"), h.optInt("d", 1) == 1));
                cell.setContentDescription(R.id.hour_icon, describe(context, h.optInt("c")));
                cell.setTextViewText(R.id.hour_temp, temp((float) h.optDouble("v", 0), unit));
                v.addView(R.id.widget_hours, cell);
                shown++;
            }
        } catch (Exception ignored) {
            // зіпсований кеш — лишаємо рядок годин порожнім до наступного оновлення
        }
    }

    private static String temp(float celsius, String unit) {
        double v = celsius;
        String suffix = "°C";
        if ("F".equals(unit)) {
            v = celsius * 9.0 / 5.0 + 32.0;
            suffix = "°F";
        } else if ("K".equals(unit)) {
            v = celsius + 273.15;
            suffix = " K";
        }
        return Math.round(v) + suffix;
    }

    /** Та сама відповідність кодів WMO іконкам, що й getWeatherIconSymbol на сайті. */
    private static int icon(int code, boolean day) {
        if (code == 0) return day ? R.drawable.ic_w_sun : R.drawable.ic_w_moon;
        if (code >= 1 && code <= 3) return day ? R.drawable.ic_w_cloud_sun : R.drawable.ic_w_cloud_moon;
        if (code == 45 || code == 48) return R.drawable.ic_w_fog;
        if (code >= 51 && code <= 57) return R.drawable.ic_w_drizzle;
        if (code >= 61 && code <= 67) return day ? R.drawable.ic_w_rain_day : R.drawable.ic_w_rain_night;
        if ((code >= 71 && code <= 77) || code == 85 || code == 86) return R.drawable.ic_w_snow;
        if (code >= 80 && code <= 82) return day ? R.drawable.ic_w_rain_day : R.drawable.ic_w_showers_night;
        if (code >= 95) return R.drawable.ic_w_storm;
        return R.drawable.ic_w_fog;
    }

    private static String describe(Context c, int code) {
        if (code == 0) return c.getString(R.string.wmo_clear);
        if (code <= 3) return c.getString(R.string.wmo_cloudy);
        if (code == 45 || code == 48) return c.getString(R.string.wmo_fog);
        if (code >= 51 && code <= 57) return c.getString(R.string.wmo_drizzle);
        if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return c.getString(R.string.wmo_rain);
        if ((code >= 71 && code <= 77) || code == 85 || code == 86) return c.getString(R.string.wmo_snow);
        if (code >= 95) return c.getString(R.string.wmo_storm);
        return "";
    }
}
