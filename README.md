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

## Screenshots

![Ranking with the current coffee, stats, rating distribution and tasting timeline](docs/screenshots/classifica.png)

![Archive with filters and coffee cards](docs/screenshots/archivio.png)

## Product import

The local editor can import a product page from a public HTTPS URL, using JSON-LD, Shopify data, metadata, and specification tables when available. Results are best on shops that expose origin, process, variety, and tasting notes; some pages still need manual corrections. The importer only accepts public pages and is not included in the public build.

## Site configuration

The home page and the default theme are configured in `data/site.json`. **Difonzo** is the default palette; the alternatives are **Paolo** and **Lorenzo**:

| Theme       | Character                     |
| ----------- | ----------------------------- |
| **Difonzo** | Warm espresso and amber       |
| **Paolo**   | Electric green and dark green |
| **Lorenzo** | Deep red and saffron          |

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
- `home.now` — slug of the “Now in the grinder” coffee; `null` uses the most recent tasting.
- `home.stats` — visible stats, in display order: `coffees`, `roasteries`, `origins`, `averageRating`, `filter`, `espresso`, `decaf`, `lightRoasts`, `topRoastery`, `topOrigin`, `topProcess`, `topNote`.
- `home.ranking.slugs` — optional manual ranking by slug; an empty list uses ratings.
- `home.ranking.limit` and `home.recent.limit` — number of rows/cards; `0` hides the section.

Read at build time; in development it can be edited from the local Editor, under **Site settings**.

## Data

Records are stored in `data/coffees/*.json`. The filename is the coffee slug, and the JSON files are the only data source.

- `description` — general coffee description, editable from the Editor.
- `producer` — agricultural producer, farm or washing station, when known.
- `myNotes` — personal tasting notes.
- `packageNotes` — aromatic notes from the packaging.
- `price` — purchase price, kept as a personal reference.

The local Editor writes directly to the data folder: review changes with Git before committing them.

## Development

Requires **Node.js 20 or newer**. Install once with `npm ci`, then:

```bash
npm run dev      # local dev server at localhost:5173
npm run build    # static build in dist/
npm test         # unit tests (Vitest)
npm run test:e2e # browser tests (Playwright)
```

The browser suite starts Vite on port `4173` and never writes to `data/`; install its browser once with `npx playwright install chromium`. Pushes to `main` publish `dist/` to GitHub Pages via Actions.

## License

Released under the [MIT license](LICENSE): you can use, modify, and redistribute it while keeping the copyright and license notice.
