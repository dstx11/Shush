# SHUSH

Official SHUSH website. A static Vite + React + TypeScript experience focused on Valorant Premier, the public roster, creators and the history of the team.

The Player Select keeps seven real players, shareable URLs and native dossiers. The optional studio exports player cards and match posters to PNG. See the [design and verification log](docs/SHUSH-DESIGN-INTELLIGENCE.md) for the dated review history.

## Stack

- Vite
- React
- TypeScript
- Tailwind CSS v4
- React Router

There is no backend, authentication, checkout or payment integration.

## Local development

```powershell
pnpm install
pnpm run dev
```

## Validation

```powershell
pnpm run typecheck
pnpm run test:premier
pnpm run test:profiles
pnpm run test:drop
pnpm run check:assets
pnpm run check:links
pnpm run build
pnpm run validate:dist
pnpm run check:bundle
pnpm run preview
```

Use `pnpm run validate` for the full sequence. Premier tests cover runtime timezone independence, Lisbon DST boundaries, window edges, playoff outcomes and rejection of invalid static data. Pull requests to `master` run the same checks on Linux and Windows in GitHub Actions. TypeScript also rejects unused locals and parameters.

Browser QA runs separately in CI against the production build: Chromium at 320, 390, 768, 1024, 1366 and 1920px with selected additional coverage at 375, 430 and 1440px, mobile landscape 844×390, a 683×450 effective viewport representing desktop reflow at 200%, and mobile WebKit. It checks layout overflow, headings, images, metadata, focus containment, exact player accounts, clipboard/sharing recovery, calendar downloads, URL restoration, player cards, posters and brand downloads. Axe checks the five public routes and expanded mobile navigation against WCAG A/AA rules; this automated check complements visual and keyboard review and does not establish full WCAG conformance. Screenshots and reports are saved in the sharded `responsive-qa-*` artifacts; `design-review` additionally captures representative concepts, routes, seasonal covers and tree scenes before the full suite. To run locally after building: `pnpm exec playwright install --with-deps chromium webkit`, then `pnpm run test:browser`. Playwright and axe are development-only dependencies.

Same-repository PRs also run `check:preview`: CI waits for the current entry asset to reach the Cloudflare branch alias, then checks real HTTP route metadata, security headers, preview noindex, canonical redirect, entry asset and unknown-route 404. An immutable deploy can be audited with `pnpm run check:preview https://<deploy>.shush-4n1.pages.dev`. This remote check is separate from offline `validate`.

## Competitive profiles

The seven owner-confirmed account associations live in `src/data/competitive-profiles.ts`, independently of public player names. The roster displays each Riot ID and opens the corresponding Tracker.gg profile. Build and Node tests reject mismatched accounts, Unicode/URL encoding errors and incompatible season/queue metadata.

The site does not fetch live Tracker statistics. The dated public match records in `src/data/verified-matches.ts` are transcribed manually. Keep them separate from the older internal calendar in `src/data/season.ts`. [Research and the future authorization/snapshot requirements](docs/competitive-profiles.md) document this decision. The supplied DSTX link retains its selected Competitive season; the UI never presents it as the current season or compares it to Premier profiles.

## Public routes

- `/` — Home
- `/esports/valorant/premier` — Premier Match Center
- `/esports/valorant/roster` — Roster
- `/content` — Creators
- `/company` — About

The five destinations and their share images are defined in `src/data/routes.json`. Legacy creator URLs redirect to their respective sections on `/content`. The retired `/products/jersey` path must still return a real 404. Drop configuration fixtures remain in the test suite for historical compatibility.

### Editorial maintenance

Use `src/data/editorial.ts` for the team's public contact and optional creator picks. Leave `teamContact` as `null` until an official `mailto:` or HTTPS address is available. The old contact URL lands on `/company#contact`. Enter creator-approved picks under `highlights.more` or `highlights.th0maz7` with a title, an ISO date, a short note and a direct HTTPS URL. Without a pick, the page links to the channel's own collection of clips or videos. The site does not assume that a stream is live.

### Player links and social cards

- `/esports/valorant/roster?player=more` remains the interactive selection URL. Queries do not change the canonical URL of the roster.
- **Partilhar jogador** uses `/esports/valorant/roster/more`. Each of the seven player paths serves its own static title, canonical, Open Graph and Twitter image, structured data and selected portrait. After JavaScript starts, the router resumes the existing query form without an extra history entry. These seven share views stay outside the five-page sitemap.
- Keep the 11 JPEGs in `public/social/` in version control. The home page retains `/og-shush.png`. When a name, portrait, number, role or composition changes, regenerate the affected cards using `node --experimental-strip-types scripts/generate-social.mjs` with the optional editorial tool `@napi-rs/canvas` installed locally. Check the lettering, mask edges and face crops at 1200×630 and at thumbnail size before committing. Ordinary builds do not need a canvas library.
- After building, run `pnpm run validate:dist` and `pnpm exec playwright test seo.spec.ts --project=mobile-390`. The latter checks all seven unenhanced documents as well as browser selection and query preservation. Check the public HTTP responses separately after an authorised deployment.

## Deploy

- Build command: `pnpm run build`
- Output: `dist`
- Canonical routes get route-specific static metadata pages during the Vite build.
- `public/_redirects` contains canonical legacy/trailing-slash redirects.
- A top-level `404.html` gives unknown direct URLs a real 404 response.
- `scripts/prerender.mjs` renders complete route bodies at build time. Native links work before JavaScript, and controls that require React start disabled. React replaces the initial tree with `createRoot`.
- The build uses the Lisbon date at generation time. The client resolves the current edition and local override on entry. Test the previous build across an edition boundary, especially 26/27 December and 3/4 January. A static document cannot change its own date without another build or JavaScript.
- Node.js is pinned through `.node-version`.
- Target: Cloudflare Pages

## Product rules

The site only publishes information and assets that exist in the repository data. The LAB previews local editions and does not publish changes. Motion follows the system unless the visitor selects a manual override. The full-screen signature is available from the cover or via `/?intro=1`.

Premier filters use `result`, `map` and `order`. Sharing a search explicitly adds `q`. Direct links to a game use `#match-<id>`.

A closed calendar with incomplete results is labelled as a closed published phase with an unconfirmed outcome. Published points are not presented as a final score, and missing results never prove elimination. Confirmed playoff results determine placement and championships.

## Design direction

The current greenfield design, rendered alternatives, implementation decisions and dated release evidence are recorded in [docs/SHUSH-DESIGN-INTELLIGENCE.md](docs/SHUSH-DESIGN-INTELLIGENCE.md). The earlier [design evolution](docs/design-evolution.md) remains historical context. Roster selections can be shared through `?player=<player-id>` on the canonical roster route.

Nocturne Atelier uses a purple-black editorial identity with authentic portrait compositions, expressive serif/sans typography and tactile controls. Home, Roster, Premier, Creators and About each have a distinct layout; Solstice gives the Christmas campaign a related cover around its original single interactive tree. Three rendered alternatives live in [design explorations](docs/design-explorations/README.md). The calendar exports published Lisbon windows as tentative events, without implying confirmed fixtures or playoff participation.

Twelve active visual baselines protect the Home viewport, active player, About introduction and three Christmas scenes at desktop 1366px and mobile 390px. They use the pinned CI Linux Chromium environment, fonts-ready rendering and a fixed clock; macOS/Windows rendering may differ. Snapshot updates are disabled by default. For an intentional design change, generate candidates with `pnpm exec playwright test visual.spec.ts --update-snapshots`, inspect the diffs and commit the reviewed images. All five public route screenshots remain available separately at every QA width.

### Estúdio de cartazes

Em `/silencio/`, o retrato ou o plantel completo podem ser guardados num PNG de 1080 × 1350. O botão de luz percorre esquerda, centro, direita e automático. Um toque prolongado no retrato fixa uma escolha personalizada. Também estão disponíveis as setas e, com o seletor focado, as teclas 1 a 7. A ligação `/silencio/?player=th0maz7` abre o jogador indicado e o logótipo permite regressar ao plantel.

O estúdio é um documento auxiliar sem indexação, fora da navegação e do sitemap. Reutiliza `src/data/players.ts`, os sete recortes e a preferência de movimento. Para verificar a integração, corre `pnpm run validate` e `pnpm run test:browser silencio.spec.ts`.
