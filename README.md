<div align="center">
  <img src="public/favicon.svg" width="72" height="72" alt="whatsinmygrinder" />
  <h1>whatsinmygrinder</h1>
  <p><strong>A personal specialty coffee journal.</strong></p>
  <p>Rankings, stats, filters, and detailed coffee cards. All in JSON, with no database.</p>
  <p>
    <a href="https://svelte.dev/"><img src="https://img.shields.io/badge/Svelte-5-ff3e00?style=flat-square&logo=svelte&logoColor=white" alt="Svelte 5" /></a>
    <a href="https://vite.dev/"><img src="https://img.shields.io/badge/Vite-6-646cff?style=flat-square&logo=vite&logoColor=white" alt="Vite" /></a>
    <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2ea44f?style=flat-square" alt="MIT" /></a>
  </p>
</div>

---

## What's inside

- **Ranking** — a “now in the grinder” hero, essential stats, rating distribution, tasting timeline, favourite coffees, and recent tastings.
- **Archive** — search, combinable filters (including exact rating and tasting month), and sorting.
- **Coffee details** — description, personal notes, brews, and shop link.
- **Configurable home** — reorder the ranking, choose the stats, and set the default theme in `data/site.json`.
- **Themes** — three palettes, each with dark and light variants.
- **Local editor** — edit JSON and import a product page during development.

> [!IMPORTANT]
> Independent personal project. Not affiliated with, associated with, or endorsed by the brands mentioned.

> [!NOTE]
> The screenshots below are illustrations with **mock data**. They do not show the personal archive.

## Screenshots

### Ranking

![Illustrative ranking preview with mock data](docs/screenshots/classifica.svg)

### Archive

![Illustrative archive and filter preview with mock data](docs/screenshots/archivio.svg)

## Quick start

Requirements: **Node.js 20 or newer**.

```bash
npm ci
npm run dev
```

Open the address shown by Vite, usually [localhost:5173](http://localhost:5173).

## Product import

The local editor can read a product page from an HTTPS URL. The import is generic and uses, when available, JSON-LD structured data, Shopify pages, metadata, and specification tables. Results are best on shops that expose origin, process, variety, and tasting notes in a readable format; some sites still need manual corrections.

The importer only accepts public pages and does not follow internal or private URLs. It remains a local tool and is not included in the public build.

Multi-roaster retailers to try include Eight Ounce Coffee, Coffee Circle, Coffeedesk, Bean Bros, Singular Coffee, The Coffeevine, and Trade Coffee. Not every shop exposes the same data, so imports may need manual corrections.

## Site configuration

The home page and the default theme are configured in `data/site.json`:

```json
{
  "theme": {
    "defaultPalette": "difonzo",
    "defaultMode": "dark"
  },
  "home": {
    "now": null,
    "stats": {
      "coffees": true,
      "roasteries": true,
      "origins": true,
      "averageRating": true,
      "filter": true,
      "espresso": true,
      "decaf": true,
      "lightRoasts": true,
      "topRoastery": true,
      "topOrigin": true,
      "topProcess": true,
      "topNote": true
    },
    "ranking": {
      "limit": 10,
      "slugs": []
    },
    "recent": {
      "limit": 6
    }
  }
}
```

- `theme.defaultPalette` — `difonzo`, `paolo`, or `lorenzo`.
- `theme.defaultMode` — `dark` or `light`.
- `home.now` — slug of the coffee shown in the “Now in the grinder” hero. When `null` or not found, the coffee with the most recent tasting date is used.
- `home.stats` — a map of stat IDs to `true`/`false`. The key order is the display order; only entries set to `true` are shown. An empty object hides the whole stats block.
- `home.ranking.slugs` — optional manual ranking. When the list is not empty, those coffees are shown in that exact order (the slug is the JSON filename). Unknown slugs are skipped; an empty list keeps the automatic ranking by rating.
- `home.ranking.limit` and `home.recent.limit` — how many rows/cards to show. Set `0` to hide that section.

Available stat IDs:

`coffees`, `roasteries`, `origins`, `averageRating`, `filter`, `espresso`, `decaf`, `lightRoasts`, `topRoastery`, `topOrigin`, `topProcess`, `topNote`.

The configuration is read at build time. In development it can also be edited from the local Editor, in the **Site settings** section at the bottom of the page, where the “Now in the grinder” coffee has a dedicated select.

## Themes

Themes are selected from the menu in the top-right corner and the preference is remembered by the browser.

| Theme       | Character                     | Status  |
| ----------- | ----------------------------- | ------- |
| **Difonzo** | Warm espresso and amber       | Default |
| **Paolo**   | Electric green and dark green | Ready   |
| **Lorenzo** | Deep red and saffron          | Ready   |

The defaults come from `data/site.json` (`theme.defaultPalette` and `theme.defaultMode`), and the first paint uses the same values. Palettes are defined in `src/app.css` through the `data-palette` and `data-theme` attributes. If the browser has already saved a choice, it takes precedence over the repository default.

## Data

Records are stored in `data/coffees/*.json`. The filename is the coffee slug, and the JSON files are the only data source.

- `description` — general coffee description, editable from the Editor.
- `producer` — agricultural producer, farm or washing station, when known.
- `myNotes` — personal tasting notes.
- `packageNotes` — aromatic notes from the packaging.
- `price` — purchase price, kept as a personal reference.

The local Editor writes directly to the data folder: review changes with Git before committing them.

## Build

```bash
npm run build
```

Static assets are generated in `dist/`. The repository includes a GitHub Actions workflow to publish `dist/` to GitHub Pages on every push to `main`. To enable it, select **GitHub Actions** in **Settings → Pages → Build and deployment → Source**.

## Tests

```bash
npm test        # unit tests (Vitest)
npm run test:e2e # browser tests (Playwright)
```

The browser suite starts Vite on port `4173`, mocks every `/__local/**` request, and never writes to `data/`. Install the browser once with `npx playwright install chromium`. `npm run test:e2e:ui` opens the interactive runner.

## Stack

Vite · Svelte 5 · TypeScript

## License

Released under the [MIT license](LICENSE): you can use, modify, and redistribute it while keeping the copyright and license notice.
