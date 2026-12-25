import { execFileSync } from 'node:child_process';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react-swc';
import { VitePWA } from 'vite-plugin-pwa';
import { UKRAINE_CITIES_40, getCitySlug, getCitySeo, CITY_PAGE_LANGS } from './src/utils/citiesDatabase.js';
import {
  buildLocalizedCityPage,
  buildHreflangLinks,
  buildLanguageLinks,
  loadSeoStrings,
  RTL_LANGS,
  OG_LOCALE,
} from './scripts/cityPageI18n.mjs';
import {
  REGIONS,
  buildCitySection,
  buildCityJsonLd,
  buildRegionPage,
} from './scripts/cityPageContent.mjs';
import { CITY_SEO_CSS, CITY_SEO_CSS_FILE } from './scripts/cityPageStyles.mjs';
import { ViteImageOptimizer } from 'vite-plugin-image-optimizer';
import { imagetools } from 'vite-imagetools';
import reactIconsSplit from './vite-plugins/reactIconsSplit.mjs';
import { visualizer } from 'rollup-plugin-visualizer';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { loadAirAlerts } from './src/utils/airAlertsSource.js';
import { DATA_VERSION } from './src/components/ClimateMap/styxiaLayers.js';

const SIZE_GROUPS = [
  ['JS', /\.m?js$/i],
  ['Sourcemap (.map)', /\.map$/i],
  ['CSS', /\.css$/i],
  ['Зображення', /\.(webp|png|jpe?g|gif|svg|ico|avif)$/i],
  ['Відео', /\.(webm|mp4)$/i],
  ['Аудіо', /\.(mp3|ogg|opus|wav)$/i],
  ['Стиснені (.gz/.br)', /\.(gz|br)$/i],
];

function buildSizeSummaryPlugin() {
  let outDir = 'dist';
  const walk = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = path.join(dir, e.name);
      return e.isDirectory() ? walk(p) : [p];
    });
  const fmt = (b) => `${(b / 1024 / 1024).toFixed(2)} МБ`;

  return {
    name: 'build-size-summary',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle: {
      order: 'post',
      handler() {
        if (!fs.existsSync(outDir)) return;
        const totals = new Map(SIZE_GROUPS.map(([name]) => [name, 0]));
        let other = 0;
        let all = 0;
        for (const file of walk(outDir)) {
          const size = fs.statSync(file).size;
          all += size;
          const group = SIZE_GROUPS.find(([, re]) => re.test(file));
          if (group) totals.set(group[0], totals.get(group[0]) + size);
          else other += size;
        }
        console.log('\n📦 Розмір збірки:', outDir);
        for (const [name, size] of totals) {
          if (size) console.log(`   ${name.padEnd(20)} ${fmt(size)}`);
        }
        if (other) console.log(`   ${'Інше'.padEnd(20)} ${fmt(other)}`);
        console.log(`   ${'РАЗОМ'.padEnd(20)} ${fmt(all)}\n`);
      },
    },
  };
}

function newsFeedPlugin() {
  const handlerMiddleware = async (req, res, next) => {
    if (!req.url || !req.url.startsWith('/api/news-feed')) {
      return next();
    }
    const url = new URL(req.url, 'http://localhost');
    const query = Object.fromEntries(url.searchParams.entries());

    const adaptedReq = {
      method: req.method,
      query,
    };

    const adaptedRes = {
      setHeader: (k, v) => res.setHeader(k, v),
      status: (code) => {
        res.statusCode = code;
        return {
          json: (data) => {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.end(JSON.stringify(data));
          },
          end: () => res.end(),
        };
      },
      end: () => res.end(),
    };

    try {
      const { default: handler } = await import('./api/news-feed.js');
      await handler(adaptedReq, adaptedRes);
    } catch (err) {
      res.statusCode = 502;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: err.message }));
    }
  };

  return {
    name: 'vite-plugin-news-feed',
    configureServer(server) {
      server.middlewares.use(handlerMiddleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handlerMiddleware);
    },
  };
}

// Повітряні тривоги для «Карти Стихії» на localhost: той самий модуль, що й у проді
// (functions/api/air-alerts.js). Токен — рядок ALERTS_TOKEN у .env.local (без VITE_); без нього — ubilling
function airAlertsPlugin() {
  let cached = null;
  let retryAt = 0;
  let inflight = null;
  return {
    name: 'vite-plugin-air-alerts',
    configureServer(server) {
      const token = loadEnv(server.config.mode, process.cwd(), 'ALERTS_').ALERTS_TOKEN;
      server.middlewares.use('/api/air-alerts', async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        try {
          if (!cached || (Date.now() - cached.time > 30_000 && Date.now() >= retryAt)) {
            const recent = cached && Date.now() - cached.time < 5 * 60_000 ? cached : null;
            inflight ||= loadAirAlerts(token, recent)
              .then((fresh) => {
                cached = { time: Date.now(), ...fresh };
              })
              .catch((error) => {
                // Після помилки джерело не смикаємо ще 30 с
                retryAt = Date.now() + 30_000;
                throw error;
              })
              .finally(() => {
                inflight = null;
              });
            await inflight;
          }
          if (Date.now() - cached.time >= 5 * 60_000) throw new Error('Тривоги застаріли');
          res.end(cached.body);
        } catch (err) {
          // Старі дані краще за порожнечу, але лише якщо вони не застарілі зовсім
          if (cached && Date.now() - cached.time < 5 * 60_000) {
            res.end(cached.body);
            return;
          }
          res.statusCode = 502;
          res.end(JSON.stringify({ error: String(err.message || err) }));
        }
      });
    },
  };
}

// Дані «Карти Стихії» на localhost: dev-сервер сам запускає weather:build у тлі, коли їх немає,
// вони старші за 6 годин або іншої версії. Збирає в weather-data.next і копіює вже готове, тож
// карта під час оновлення працює на старих даних. У проді це робить cloudflare.yml за розкладом
function weatherDataPlugin() {
  const meta = path.resolve('weather-data/meta.txt');
  const isStale = () => {
    try {
      if (Date.now() - fs.statSync(meta).mtimeMs > 6 * 3600_000) return true;
      return JSON.parse(fs.readFileSync(meta, 'utf8')).version !== DATA_VERSION;
    } catch {
      return true;
    }
  };
  return {
    name: 'vite-plugin-weather-data',
    apply: 'serve',
    configureServer(server) {
      if (!server.httpServer || process.env.CI || process.env.VITEST) return;
      let child = null;
      const refresh = () => {
        if (child || !isStale()) return;
        server.config.logger.info('Карта Стихії: збираю свіжі дані GFS у тлі (кілька хвилин)…');
        child = spawn('bun', ['scripts/weather-map/build.mjs'], { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, WEATHER_OUT: 'weather-data.next' } });
        child.on('error', (error) => {
          child = null;
          server.config.logger.warn(`Карта Стихії: не вдалося запустити збірку — ${error.message}`);
        });
        child.on('exit', (code) => {
          child = null;
          if (code === 0) {
            // meta.txt — останнім: за ним карта дізнається про нові дані
            fs.cpSync('weather-data.next', 'weather-data', { recursive: true, filter: (file) => !file.endsWith('meta.txt') });
            fs.copyFileSync('weather-data.next/meta.txt', meta);
          }
          server.config.logger.info(code === 0 ? 'Карта Стихії: дані оновлено, перезавантажте сторінку' : `Карта Стихії: збірка даних не вдалася (код ${code})`);
        });
      };
      let timer = null;
      server.httpServer.once('listening', () => {
        refresh();
        timer = setInterval(refresh, 15 * 60_000);
      });
      server.httpServer.once('close', () => {
        clearInterval(timer);
        child?.kill();
      });
    },
  };
}

const SITE_URL = 'https://stuxia.com';

// Після збірки: статична сторінка на кожне місто з бази (dist/pohoda/<slug>/index.html)
// з назвою міста в title/description/og — щоб Google показував «погода Конотоп».
// Міста з кліматом (src/data/cityClimate.json) отримують унікальний вміст: клімат по місяцях,
// рекорди, світловий день, найближчі міста (scripts/cityPageContent.mjs). Плюс сторінки областей
// (/pohoda/sumska-oblast/) і свіжий sitemap.xml.
// Застосунок сам читає /pohoda/<slug>/ і відкриває погоду цього міста.
function cityPagesPlugin() {
  let outDir = 'dist';
  const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const setMeta = (html, attr, key, value) =>
    html.replace(
      new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`),
      `$1${escapeHtml(value)}$2`,
    );
  // Заголовок, опис, og/twitter, canonical і JSON-LD — однаково для міст і областей
  const renderPage = (base, { url, title, shortTitle, description, section, jsonLd, lang = 'uk', hreflang = '' }) => {
    let html = base.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`);
    // Мова сторінки: <html lang/dir> і og:locale (застосунок потім бере ту саму мову з адреси)
    html = html.replace(/<html lang="[^"]*"/, `<html lang="${lang}"${RTL_LANGS.has(lang) ? ' dir="rtl"' : ''}`);
    html = setMeta(html, 'property', 'og:locale', OG_LOCALE[lang] || 'uk_UA');
    html = setMeta(html, 'name', 'description', description);
    html = setMeta(html, 'property', 'og:url', url);
    html = setMeta(html, 'property', 'og:title', shortTitle);
    html = setMeta(html, 'property', 'og:description', description);
    html = setMeta(html, 'name', 'twitter:title', shortTitle);
    html = setMeta(html, 'name', 'twitter:description', description);
    // Видимий текст поза #root: React його не перемальовує, тож Google бачить H1 і клімат
    // і в сирому HTML, і після виконання JS (внизу сторінки)
    html = html.replace('</main>', `</main>\n    ${section}`);
    html = html.replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/, `$1${url}$2`);
    const ld = jsonLd
      .map((item) => `<script type="application/ld+json">${JSON.stringify(item).replace(/</g, '\\u003c')}</script>`)
      .join('\n  ');
    const css = `<link rel="stylesheet" href="/${CITY_SEO_CSS_FILE}">`;
    return html.replace('</head>', `${hreflang ? `${hreflang}\n    ` : ''}${ld}\n    ${css}\n  </head>`);
  };
  // slug — шлях усередині dist: «pohoda/konotop» або «en/konotop»
  const writePage = (slug, html) => {
    const dir = path.join(outDir, ...slug.split('/'));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), html);
  };

  return {
    name: 'city-pages',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle: {
      order: 'pre',
      handler() {
        const indexPath = path.join(outDir, 'index.html');
        if (!fs.existsSync(indexPath)) return;
        const base = fs.readFileSync(indexPath, 'utf8');
        // Один спільний файл стилів для всіх сторінок міст (замість style="…" на кожному тезі)
        fs.writeFileSync(path.join(outDir, CITY_SEO_CSS_FILE), CITY_SEO_CSS);
        const today = new Date().toISOString().slice(0, 10);
        const urls = [{ loc: `${SITE_URL}/`, priority: '1.0' }];
        const climatePath = path.resolve('src/data/cityClimate.json');
        const climate = fs.existsSync(climatePath) ? JSON.parse(fs.readFileSync(climatePath, 'utf8')) : {};
        const seoStrings = Object.fromEntries(CITY_PAGE_LANGS.map((l) => [l, loadSeoStrings(l)]));
        let localizedCount = 0;

        for (const city of UKRAINE_CITIES_40) {
          const slug = getCitySlug(city);
          if (!slug) continue;
          const url = `${SITE_URL}/pohoda/${slug}/`;
          // Ті самі тексти ставить і застосунок (App.jsx), тож після JS заголовок не зміниться
          const seo = getCitySeo(city);
          const hreflang = buildHreflangLinks(city);
          const ukSection = buildCitySection(city, UKRAINE_CITIES_40, climate).replace(
            /\s*<\/section>$/,
            `\n      ${buildLanguageLinks(city, 'uk', 'Іншими мовами')}\n    </section>`,
          );
          writePage(
            `pohoda/${slug}`,
            renderPage(base, {
              url,
              title: seo.title,
              shortTitle: seo.shortTitle,
              description: seo.description,
              section: ukSection,
              jsonLd: buildCityJsonLd(city, url),
              hreflang,
            }),
          );
          // Сторінки з кліматом повніші — трохи вищий пріоритет
          urls.push({ loc: url, priority: climate[slug] ? '0.9' : '0.8' });

          // Та сама сторінка 25 іншими мовами: /en/konotop/, /de/konotop/ …
          for (const lang of CITY_PAGE_LANGS) {
            const page = buildLocalizedCityPage(city, lang, UKRAINE_CITIES_40, climate, seoStrings[lang]);
            writePage(`${lang}/${slug}`, renderPage(base, { ...page, lang, hreflang }));
            urls.push({ loc: page.url, priority: climate[slug] ? '0.7' : '0.6' });
            localizedCount += 1;
          }
        }

        for (const region of REGIONS) {
          const page = buildRegionPage(region, UKRAINE_CITIES_40, climate);
          const url = `${SITE_URL}/pohoda/${region.slug}/`;
          writePage(
            `pohoda/${region.slug}`,
            renderPage(base, {
              url,
              title: page.title,
              shortTitle: page.shortTitle,
              description: page.description,
              section: page.section,
              jsonLd: [
                {
                  '@context': 'https://schema.org',
                  '@type': 'ItemList',
                  name: `Погода ${region.inRegion}`,
                  itemListElement: page.cities.map((c, i) => ({
                    '@type': 'ListItem',
                    position: i + 1,
                    name: c.name,
                    url: `${SITE_URL}/pohoda/${getCitySlug(c)}/`,
                  })),
                },
              ],
            }),
          );
          urls.push({ loc: url, priority: '0.9' });
        }

        const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;
        fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemap);
        const withClimate = UKRAINE_CITIES_40.filter((c) => climate[getCitySlug(c)]).length;
        console.log(
          `\n🏙️  Сторінки міст: ${urls.length - 1 - REGIONS.length - localizedCount} (з кліматом: ${withClimate}), ` +
            `іншими мовами: ${localizedCount}, ` +
            `областей: ${REGIONS.length}; sitemap.xml оновлено`,
        );
      },
    },
  };
}

// Статистика відвідувань GoatCounter (turkeyweather.goatcounter.com); лише у збірці — локальна розробка не рахується.
// Інший код можна задати через VITE_GOATCOUNTER_CODE у .env
// Великий коментар-малюнок з index.html живе лише в коді (GitHub). У зібраний сайт він не йде:
// інакше він копіювався б у кожну з ~4000 сторінок міст (≈70 МБ на Cloudflare й у десктопному інсталяторі).
// Прибираємо лише великі коментарі (понад 2 КБ) — короткі пояснення в HTML лишаються.
function stripBigHtmlCommentsPlugin() {
  return {
    name: 'strip-big-html-comments',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler: (html) => html.replace(/<!--[\s\S]*?-->/g, (c) => (c.length > 2048 ? '' : c)),
    },
  };
}

function analyticsPlugin(code) {
  return {
    name: 'goatcounter',
    apply: 'build',
    transformIndexHtml() {
      if (!code) return [];
      return [
        {
          tag: 'script',
          attrs: {
            'data-goatcounter': `https://${code}.goatcounter.com/count`,
            async: true,
            src: 'https://gc.zgo.at/count.js',
          },
          injectTo: 'head',
        },
      ];
    },
  };
}

// Версія у футері: на сервері її дає воркфлоу (STUXIA_VERSION), локально — останній тег, без git — package.json
const appVersion = () => {
  if (process.env.STUXIA_VERSION) return process.env.STUXIA_VERSION;
  try {
    const tag = execFileSync('git', ['tag', '--list', 'v*', '--sort=-v:refname'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n')[0].trim();
    if (tag) return tag.slice(1);
  } catch {
    // нема git — не біда
  }
  return JSON.parse(fs.readFileSync('package.json', 'utf8')).version;
};

// VS Code запускає збірку з «c:\\…», а ViteImageOptimizer шукає public за «C:/…»: шлях не збігався,
// і стиснуті картинки перезаписували оригінали в public/, а не копії в dist. Тож літера диска — завжди велика
const PUBLIC_DIR = path.resolve('public').replace(/^[a-z]:/, (drive) => drive.toUpperCase());

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
  ...(command === 'build' && { publicDir: PUBLIC_DIR }),
  define: { 'import.meta.env.VITE_APP_VERSION': JSON.stringify(appVersion()) },
  // Збірка десктопної Стихії (Tauri) пише тисячі файлів у Stuxia/src-tauri/target —
  // без цього dev-сервер перезавантажував би сторінку на кожен із них
  server: {
    // Лінива модалка фонів тягне ~45 картинок/відео: без прогріву перше відкриття в dev висить десятки секунд,
    // і плашка завантаження «лежить», доки не перезавантажиш сторінку
    warmup: { clientFiles: ["./src/components/Hero/BgModal.jsx", "./src/components/Hero/defaultBgs.js"] },
    watch: { ignored: ["**/Stuxia/src-tauri/target/**", "**/Stuxia/src-tauri/gen/**", "**/Stuxia/node_modules/**"] },
  },
  plugins: [
    newsFeedPlugin(),
    airAlertsPlugin(),
    stripBigHtmlCommentsPlugin(),
    weatherDataPlugin(),
    // Кожна іконка react-icons — окремий модуль, щоб іконки модалок не вантажились на старті
    reactIconsSplit(),
    react(),
    imagetools(),

    ViteImageOptimizer({
      // Анімовані webp (Доміно й Кейт) — sharp без animated залишив би лише перший кадр
      exclude: /-anim(-[\w-]+)?\.webp$/,
      jpg: { quality: 80 },
      jpeg: { quality: 80 },
      png: { quality: 80 },
      webp: { quality: 80 },
    }),

    // Стиснуті копії .gz/.br не робимо: Cloudflare стискає сам, а в десктопному застосунку вони зайві (≈27 МБ)

    // Карта розміру файлів — лише за `bun run analyze` (ANALYZE=1). Пишеться в корінь
    // проєкту (у .gitignore), а не в dist, щоб stats.html не потрапляв на сайт.
    process.env.ANALYZE &&
      visualizer({
        filename: './stats.html',
        open: true,
        gzipSize: true,
        brotliSize: true,
      }),

    // Офлайн: застосунок (js/css/html/іконки) зберігається при першому візиті,
    // відповіді Open-Meteo — NetworkFirst, щоб без зв'язку показати останній прогноз
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null, // /sw.js реєструє скрипт в index.html
      manifest: false, // лишаємо public/manifest.json
      workbox: {
        // Обробник натискання на сповіщення про термінові новини
        importScripts: ['sw-notifications.js', 'sw-widgets.js'], // + віджет панелі Windows 11 (лише Edge)
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        // Firebase (вхід, синхронізація) без мережі все одно не працює — не витрачаємо на нього трафік наперед
        globIgnores: [
          '**/stats.html', '**/pohoda/**', 'og-image.png', 'icons/new/**',
          // Сторінки міст 25 мовами (/en/konotop/index.html …) — ~3900 файлів, ще й із редиректом 308.
          // У precache вони роблять установку нового SW нескінченною — і люди застрягали на старій
          // збірці з ключами замість перекладів. Наперед кешуємо лише кореневий index.html
          '*/**/*.html',
          '**/vendor-firebase-*.js',
          // Офлайн-ШІ (WebLLM ~7 МБ) качаємо лише тим, хто його ввімкне
          '**/vendor-webllm-*.js', '**/offlineLlm.worker-*.js',
          // Мови (26 × переклади + фрази ≈ 4,8 МБ) наперед не качаємо: людині потрібна одна —
          // вона закешується правилом «i18n» у runtimeCaching, щойно її відкриють
          '**/assets/i18n/**',
          // Карта вибору місця (Leaflet) — окремий великий чанк, потрібен лише тим, хто відкриє карту
          '**/MapPicker-*',
          // Карта Стихії з MapLibre: без мережі вона все одно не працює
          '**/maplibre-gl*', '**/StyxiaMap-*',
          // Астрокалендар (~230 КБ) — лише тим, хто відкрив вкладку «Астро»: далі він у кеші «astro» (runtimeCaching)
          '**/AstroCalendar-*',
          // Інформер для чужих сайтів (widget.js ~90 КБ) і його конструктор (~130 КБ) потрібні рідко —
          // не тягнемо їх в офлайн-кеш кожного відвідувача
          'widget.js', 'widget-editor.js', '**/InformerModal-*', '**/InformerMapPicker-*',
          // Готові теми («Чорнило і папір», «Бамбук і сакура»): шрифти, стилі й малюнки ~480 КБ потрібні лише тим,
          // хто ввімкнув тему, — далі вони в кеші «skins» та «images» (runtimeCaching)
          '**/Caveat-*.woff2', '**/CormorantSC-*.woff2', '**/Kurale-*.woff2',
          '**/assets/skins-*.css', '**/assets/branch-*.svg', '**/assets/grove-*.svg',
          // Шаблон, іконки й зразок віджета панелі Windows бере сама панель з мережі
          'widgets/**',
        ],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: '/index.html',
        // Сторінки міст (/pohoda/<slug>/, /en/<slug>/) — власні статичні HTML з SEO-тегами,
        // не підміняти їх загальним index.html
        navigateFallbackDenylist: [/^\/api\//, /\.[a-z0-9]+$/i, /^\/pohoda\//, /^\/[a-z]{2}\/[a-z-]+\/?$/],
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        runtimeCaching: [
          {
            // Файли мов: імена з хешем, тож CacheFirst безпечний — нова збірка дасть нові імена
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/assets/i18n/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'i18n',
              expiration: { maxEntries: 12, maxAgeSeconds: 60 * 24 * 60 * 60 },
              // Неіснуючий файл Cloudflare віддає як index.html зі статусом 200 — такого не кешуємо
              cacheableResponse: { statuses: [200], headers: { 'content-type': 'application/javascript' } },
            },
          },
          {
            // Астрокалендар і дані затемнень: зберігаються після першого відкриття вкладки
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/assets\/AstroCalendar-/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'astro',
              expiration: { maxEntries: 3, maxAgeSeconds: 60 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [200], headers: { 'content-type': 'application/javascript' } },
            },
          },
          {
            // Шрифти й стилі готових тем: зберігаються, щойно тему ввімкнуть, — і працюють без мережі
            urlPattern: ({ url, sameOrigin }) =>
              sameOrigin && /^\/assets\/((Caveat|CormorantSC|Kurale)-.+\.woff2|skins-[^/]+\.css)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'skins',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [200] },
              // Неіснуючий файл приходить як index.html зі статусом 200 — такого не кешуємо
              plugins: [{
                cacheWillUpdate: async ({ response }) =>
                  (response.headers.get('content-type') || '').includes('text/html') ? null : response,
              }],
            },
          },
          {
            urlPattern: ({ url }) => url.hostname === 'api.open-meteo.com',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'weather-api',
              networkTimeoutSeconds: 6,
              expiration: { maxEntries: 40, maxAgeSeconds: 3 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ request, sameOrigin }) => sameOrigin && request.destination === 'image',
            handler: 'CacheFirst',
            options: {
              cacheName: 'images',
              expiration: { maxEntries: 200, maxAgeSeconds: 30 * 24 * 60 * 60 },
            },
          },
        ],
      },
    }),

    cityPagesPlugin(),
    analyticsPlugin(env.VITE_GOATCOUNTER_CODE || 'turkeyweather'),
    buildSizeSummaryPlugin(),
  ],

  base: '/',

  optimizeDeps: {
    include: ['react', 'react-dom', 'firebase/app', 'firebase/firestore'],
  },

  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 1000,
    minify: 'terser',
    terserOptions: {
      compress: {
        // console.error/warn лишаються — щоб бачити помилки на телефонах користувачів
        pure_funcs: ['console.log', 'console.info', 'console.debug'],
        drop_debugger: true,
      },
    },
    // Реальний мінімум задає CSS color-mix() (32 файли) та dvh/AbortSignal.timeout:
    // нижчі браузери все одно ламаються, тож не транспілюємо під них зайвого.
    // Заодно CSS-мініфікатор додасть -webkit-backdrop-filter для Safari < 18.
    target: ['chrome111', 'edge111', 'firefox114', 'safari16.4'],
    cssCodeSplit: true,
    modulePreload: {
      polyfill: true,
    },
    rollupOptions: {
  output: {
  // Мови — окремою текою assets/i18n/ (див. globIgnores і runtimeCaching у VitePWA)
  chunkFileNames: (chunk) =>
    /[\\/]src[\\/]i18n[\\/](locales|phrases)[\\/]/.test(chunk.facadeModuleId || '')
      ? 'assets/i18n/[name]-[hash].js'
      : 'assets/[name]-[hash].js',
  manualChunks(id) {
  if (id.includes('node_modules')) {
    if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) {
      return 'vendor-react';
    }
    // Самі іконки сюди вже не потрапляють: плагін reactIconsSplit робить кожну окремим модулем
    // (з префіксом «react-icon:», не з node_modules), і вони їдуть разом з кодом, якому потрібні.
    // Тут лишається лише спільне ядро react-icons/lib (GenIcon) та UI-бібліотеки.
    // @radix-ui тут немає навмисно: його тягне лише ліниве меню правої кнопки (SiteContextMenuPanel).
    if (/\/node_modules\/(react-icons|@floating-ui)\//.test(id)) {
      return 'vendor-ui';
    }
    // Markdown окремо не виділяємо: Rolldown затягує в групу й залежності (React),
    // і чанк ставав обов'язковим на старті. Без правила markdown іде разом з ліниво завантаженим ШІ.
    // Інтернаціоналізація (i18n)
    if (id.includes('i18next') || id.includes('react-i18next')) {
      return 'vendor-i18n';
    }
    // Мережа та утиліти
    if (id.includes('axios') || id.includes('localforage')) {
      return 'vendor-utils';
    }
    if (/\/node_modules\/(firebase|@firebase)\//.test(id)) {
      return 'vendor-firebase';
    }
    if (id.includes('html2canvas')) {
      return 'vendor-html2canvas';
    }
    if (id.includes('framer-motion')) {
      return 'vendor-motion';
    }
    if (id.includes('three')) {
      return 'vendor-three';
    }
    if (id.includes('chart.js') || id.includes('fabric')) {
      return 'vendor-graphics';
    }
    if (id.includes('@mlc-ai/web-llm')) {
      return 'vendor-webllm';
    }
    if (id.includes('@google/generative-ai')) {
      return 'vendor-ai';
    }
  }
}
  },
     },
  },
  };
});