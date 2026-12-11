# Stykhiia (stuxia.com)

## Desktop and Android releases

Push a version tag such as `v1.1.0` to build and attach Windows installers,
Linux AppImage/DEB packages, and an installable Android APK to the GitHub
release. The Android APK is a debug-signed build intended for direct testing
and installation; publishing on Google Play should use a separately
configured release signing key.

There is no iOS project or App Store build in the repository yet. iOS builds
require a Mac with Xcode; App Store/TestFlight distribution also requires an
Apple Developer account and signing credentials. Once those are available,
add Capacitor's iOS platform and configure signing in the macOS release
workflow. In the meantime, iPhone and iPad users can open https://stuxia.com
in Safari and choose Share > Add to Home Screen to install the web app without
the App Store; this is the website, not a native iOS app.

## News feeds

The built-in news feeds use the Vercel function in `api/news-feed.js` to fetch
and convert feeds server-side, returning up to 10 items per source. Deploy the
app to Vercel for the built-in feeds to work; static-only deployments do not
run this function.

## Available Scripts

The project uses [Vite](https://vite.dev) and the [bun](https://bun.sh) package manager.

- `bun install` — install dependencies.
- `bun run dev` — development server with hot reload.
- `bun run build` — production build into `dist/`. The `city-pages` plugin also generates static SEO pages
  (`dist/pohoda/<city>/`, `dist/<lang>/<city>/`) with their own title, canonical, hreflang and H1, plus `sitemap.xml`.
- `bun run preview` — serve the built `dist/` locally.
- `bun run lint` — ESLint.
- `bun run deploy:cloudflare` — build and deploy to Cloudflare Pages.

## Ліцензія / License

### Українською

Код «Стихії» відкритий за ліцензією **[GNU AGPL-3.0](LICENSE)**.

- ✅ Код можна вільно використовувати, змінювати й поширювати.
- 🔓 **Ваш проєкт теж має лишатися відкритим.** Якщо ви використовуєте цей код, похідний проєкт треба відкрити за AGPL-3.0, навіть якщо це лише сайт чи сервіс, а не програма для завантаження.
- ✅ Зберігайте файли `LICENSE` і `NOTICE` та посилання на цей репозиторій.
- ❌ Назва **«Стихія» / Stuxia**, логотип та індики **Кейт** і **Доміно** під ліцензію **не підпадають**, усі права на них застережено. У форках їх треба прибрати або замінити.
- ✅ **Музика й зображення Стихії відкриті.** Мої треки, а також фони й зображення з підписом «TheTurkeyStudio» можна використовувати для будь-яких цілей, окрім привласнення: не видавайте їх за свої. Автора можна не вказувати, **крім зображень з індиками**: це мої власні фото справжніх індиків Кейт і Доміно, тож їх — лише з указанням автора. Деталі — у [NOTICE](NOTICE).
- ❌ **«Динофроз»** — це не моя робота, усі права належать Mondo TV. Будь ласка, не використовуйте ці кадри повторно.
- 🖼️ **Медіафайли інших авторів.** Частина зображень, музики та артів (наприклад, з Pixabay і Unsplash, обкладинки треків, фан-арти) створена не мною й належить їхнім авторам. Я не претендую на права на них. Якщо ви автор і хочете, щоб авторство вказали інакше або файл прибрали, напишіть мені.

🙏 **Прохання:** будь ласка, напишіть мені, якщо використовуєте мої розробки. Це не обов'язок, але мені буде дуже приємно знати. Відкрийте [issue на GitHub](https://github.com/TheTurkeyProgramist/stuxia/issues) або напишіть на пошту **theturkeystudio@gmail.com**.

Деталі: [LICENSE](LICENSE) (повний текст), [NOTICE](NOTICE) (застережені матеріали та сторонні компоненти).

### English

Stuxia's code is open source under the **[GNU AGPL-3.0](LICENSE)**.

- ✅ You may freely use, modify and distribute the code.
- 🔓 **Your project must stay open too.** If you use this code, your derived project must also be released under AGPL-3.0, even if it is only a website or online service.
- ✅ Keep the `LICENSE` and `NOTICE` files and a link to this repository.
- ❌ The **Stuxia / «Стихія»** name, logo and the turkeys **Kate** and **Domino** are **not** covered by the license. All rights to them are reserved, and forks must remove or replace them.
- ✅ **Stuxia's music and images are open.** My tracks, and the backgrounds and images credited to "TheTurkeyStudio", may be used for any purpose except claiming them as your own. Credit is optional, **except for images with the turkeys**: they are my own photos of the real turkeys Kate and Domino, so use them only with credit. Details are in [NOTICE](NOTICE).
- ❌ **"Dinofroz"** is not my work; all rights belong to Mondo TV. Please don't reuse those frames.
- 🖼️ **Third-party media.** Some images, music and artwork (for example from Pixabay and Unsplash, track covers, fan art) were not made by me and belong to their respective owners. I don't claim ownership of them. If you're the owner and want them credited differently or removed, please contact me.

🙏 **A request:** please let me know if you use my work. It's not required, but I'd love to hear about it. Open a [GitHub issue](https://github.com/TheTurkeyProgramist/stuxia/issues) or email **theturkeystudio@gmail.com**.

Details: [LICENSE](LICENSE) (full text), [NOTICE](NOTICE) (reserved materials and third-party components).
