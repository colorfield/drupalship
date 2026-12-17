# Drupalship Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Nextra site with an Astro site whose home page is the flight plan and whose content is 19 short guides for two roles.

**Architecture:** A static Astro site replaces the Next.js app in place. Guides are a typed MDX collection; each holds both readings, and a small script shows the one of the selected role. The flight plan is the only React island, on top of a pure rules module. Figures from drupal.org live in one committed JSON file that a weekly job refreshes.

**Tech Stack:** Node 24, pnpm, Astro 7, MDX, React 19 (flight plan only), TypeScript 6 (strict), Pagefind, Vitest 5 + Testing Library, ESLint, Prettier, Vercel (static).

**Spec:** `docs/superpowers/specs/2026-12-17-drupalship-redesign-design.md`. Visual reference: concept A of `docs/superpowers/specs/2026-12-17-drupalship-redesign-mockup.html`; open it in a browser before any visual task.

## Global Constraints

- Work on branch `redesign`. Commit after each task. Nothing is merged into `main` before gate 3.
- Open source first: the site never recommends or names a closed source alternative. Named alternatives are exactly WordPress, Medusa, Payload, Laravel, plus Drupal Commerce inside the Drupal world. For AI providers and hosting, explain how to choose, name no brand, mention local and open models.
- Core and Drupal CMS answer two different needs. Never tie either to having a developer or to a level of seriousness.
- Announced features are never presented as existing. Every claim about a product, version or date has a source, official first.
- Copy is in English, direct, not promotional. The space metaphor stays on the home page, in illustrations and in a few titles; menus and labels are plain.
- No version, date or usage figure is typed in MDX when `src/data/drupal.json` holds it.
- At most 600 words per role in a guide. No prices.
- Tokens, light: paper `#F6FAFF`, sky `#BFE0FF` to `#EAF5FF`, ink `#14234B`, blue `#0B5CAD`, flame `#FF7A2F` (never small text on light), sun `#FFC93C`. Typeface Gabarito, self-hosted.
- WCAG AA in both modes, full keyboard use with visible focus, usable from 360px, no motion under `prefers-reduced-motion: reduce`.
- Guides are readable without JavaScript. No third-party request at runtime except `plausible.colorfield.dev`.
- TypeScript stays on 6.x: `@astrojs/check` does not accept 7. Plain CSS, no Tailwind, no documentation theme.
- Canonical host `https://www.drupalship.org`, no trailing slash, no `.html` in URLs.

## Review Focus

1. **A partial or damaged plan URL** (`/?needs=ai,foo&size=huge`): unknown values are dropped, missing ones take the example's value, nothing crashes. Test in Task 4.
2. **A shared link whose role differs from the visitor's remembered role**: the URL wins. Test in Task 3.
3. **drupal.org answers 200 with a challenge page or a changed table**: the last known values stay, the run fails visibly. Test in Task 6.
4. **Storage blocked** (private window): role and theme switches still work for the page. Test in Task 3.
5. **An "I decide" visitor opens a developer-only guide**: the whole guide shows, with a notice, never an empty page. Test in Task 3.

## File Structure

```
astro.config.mjs  tsconfig.json  vitest.config.ts  eslint.config.js  .prettierrc  vercel.json
.github/workflows/ci.yml  refresh-data.yml
public/                          favicons (kept), og.png, robots.txt
scripts/refresh-data.ts          fetch, merge, write drupal.json, report
scripts/write-vercel-json.ts     vercel.json from src/redirects.ts
src/content.config.ts            schema of the guides
src/content/guides/en/<section>/<slug>.mdx
src/i18n/en.ts                   interface strings; src/i18n/en.plan.ts  texts of the flight plan
src/lib/guides.ts                sections, order, URLs
src/lib/role.ts                  role from URL and storage (pure)
src/lib/plausible.ts             URL stripping, event names
src/data/drupal.json  src/data/drupal.ts      typed access, maturity()
src/data/refresh.ts              parsers and merge (pure)
src/plan/rules.ts                opinion and reading list (pure)
src/plan/url.ts                  parse and serialize (pure)
src/plan/FlightPlan.tsx  Ship.tsx  flight-plan.css
src/redirects.ts
src/layouts/Base.astro
src/components/Header.astro  Footer.astro  RoleSwitch.astro  ThemeSwitch.astro  Search.astro
  Reading.astro  Maturity.astro  Version.astro  EndOfLife.astro  Helpful.astro  GuideList.astro  DrupalSystem.astro
src/pages/index.astro  about.astro  404.astro  [section]/index.astro  [section]/[slug].astro
src/styles/tokens.css  global.css
```

Tests sit beside the file they test. Checks on the built site live in `tests/dist.test.ts`.

---

# Stage 1 — Home page and one guide

### Task 1: Toolchain and empty site

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `eslint.config.js`, `.prettierrc`, `.github/workflows/ci.yml`, `src/pages/index.astro`, `src/layouts/Base.astro`, `src/styles/tokens.css`, `src/styles/global.css`, `tests/dist.test.ts`, `public/robots.txt`
- Delete: `pages/`, `components/`, `example-pages/`, `middleware.ts`, `next.config.js`, `next-env.d.ts`, `theme.config.tsx`, `style.css`, `tailwind.config.js`, `postcss.config.js`, `.eslintrc.cjs`, `public/assets/`, `public/logo.svg`
- Modify: `.nvmrc` (`24`), `.gitignore` (add `.astro`, `.superpowers`, `.remember`), `.prettierignore`

**Interfaces:**
- Produces: scripts `dev`, `build` (`astro check && astro build && pagefind --site dist`), `preview`, `test` (`vitest run --exclude tests/dist.test.ts`), `test:dist` (`vitest run tests/dist.test.ts`), `lint`, `format`. `Base.astro` props `{ title: string; description: string; canonical?: string; noindex?: boolean }`.

- [ ] **Step 1: Clear the old app.** `git rm` the files above. The old texts stay readable with `git show main:pages/...`; guide tasks use them as raw material only.
- [ ] **Step 2: Install.** Runtime: `astro @astrojs/mdx @astrojs/react @astrojs/sitemap react react-dom @fontsource-variable/gabarito`. Dev: `@astrojs/check typescript@^6 vitest jsdom @vitejs/plugin-react @testing-library/{react,user-event,jest-dom} eslint typescript-eslint eslint-plugin-astro eslint-plugin-react-hooks prettier prettier-plugin-astro tsx pagefind fast-xml-parser node-html-parser linkinator @types/react @types/react-dom @types/node`. `package.json`: name `drupalship`, private, `type: module`, `packageManager` pnpm 10, `engines.node: "24.x"`, license as in `LICENSE`.
- [ ] **Step 3: Configure.** Astro: `site: 'https://www.drupalship.org'`, `output: 'static'`, `trailingSlash: 'never'`, `build.format: 'file'`, integrations mdx, react, sitemap. Prettier: `{ "semi": false, "singleQuote": true, "printWidth": 110 }` plus the Astro plugin. ESLint: as in drupal-earth, plus the Astro plugin.
- [ ] **Step 4: Write the failing test** in `tests/dist.test.ts`. It reads every `.html` of `dist/` once and checks them with `node-html-parser`:

```ts
test('every page has one h1, a title, a description and a canonical on www', ...)
test('no page loads a script, style, font or image from another host', () => {
  // allowed host: plausible.colorfield.dev
})
```

- [ ] **Step 5: Run** `pnpm build && pnpm test:dist`. Expected: FAIL, the pages do not exist yet.
- [ ] **Step 6: Implement** `Base.astro` (lang `en`, meta, Open Graph, favicons, font import, the two stylesheets) and a placeholder home page with an `h1`. `tokens.css` holds the light tokens on `:root` and the dark ones twice: under `@media (prefers-color-scheme: dark)` guarded by `:root:not([data-theme=light])`, and under `:root[data-theme=dark]`. Dark starting values: paper `#0D1733`, sky `#101D44` to `#24407E`, ink (text) `#E6EFFF`, blue (links) `#8CC4FF`; adjust until AA passes.
- [ ] **Step 7: Verify.** `pnpm lint && pnpm test && pnpm build && pnpm test:dist` pass. `ci.yml` runs the same on push and pull request.
- [ ] **Step 8: Commit** `build: replace Next.js and Nextra with Astro`.

### Task 2: Guides collection, pages and navigation

**Files:**
- Create: `src/content.config.ts`, `src/lib/guides.ts`, `src/i18n/en.ts`, `src/components/{Header,Footer,GuideList,Reading}.astro`, `src/pages/[section]/index.astro`, `src/pages/[section]/[slug].astro`, `src/pages/404.astro`, `src/content/guides/en/decide/drupal-cms-or-core.mdx` (short placeholder text, written for real in Task 7)
- Test: `src/lib/guides.test.ts`, `src/content/guides.test.ts`

**Interfaces:**
- Produces:

```ts
// src/lib/guides.ts
export type Role = 'decide' | 'build'
export const SECTIONS = ['decide', 'understand', 'ai', 'try'] as const
export type Section = (typeof SECTIONS)[number]
export const GUIDE_IDS: readonly string[]            // the 19 ids '<section>/<slug>', in reading order
export function guideUrl(id: string, locale?: 'en'): string   // 'decide/hosting' -> '/decide/hosting'
export function published(ids: string[]): Promise<string[]>   // those whose file exists
```

- Frontmatter: `title`, `menu` (label of 30 characters at most), `short` (the short answer), `roles` (default both), `sources: { label, url, vendor?: boolean }[]` (min 1), `related: string[]` (2 or 3), `projects: string[]` (drupal.org machine names the guide depends on, may be empty), `checked: date`.
- `<Reading for="decide|build">` wraps a reading: a `section[data-for]` with a heading `h2.reading-title` ("If you decide", "If you build").

- [ ] **Step 1: Write the failing tests.**

```ts
// src/lib/guides.test.ts
test('19 guides in four sections', () => {
  expect(GUIDE_IDS).toHaveLength(19)
  expect(SECTIONS.map((s) => GUIDE_IDS.filter((id) => id.startsWith(`${s}/`)).length)).toEqual([5, 7, 3, 4])
})
test('guideUrl has no locale prefix in English', () => expect(guideUrl('decide/hosting')).toBe('/decide/hosting'))

// src/content/guides.test.ts — reads the MDX files, so it guards every guide written later
test('each file matches an id of GUIDE_IDS')
test('related and links between guides point to ids of GUIDE_IDS, never to the guide itself')
test('a guide for both roles has exactly one Reading per role; a guide for one role has none')
test('600 words at most per reading, or in the body of a one-role guide')
test('no banned name in any guide', () => { /* Shopify, Squarespace, Wix, Contentful, Sitecore, Adobe Experience Manager */ })
```

- [ ] **Step 2: Run** `pnpm test`. Expected: FAIL, modules missing.
- [ ] **Step 3: Implement.** `GUIDE_IDS` follows the table of the spec's Structure section, in its order. The collection uses the `glob` loader on `src/content/guides`, ids `en/<section>/<slug>`. Section pages list published guides with their short answer. Links to guides that do not exist yet are left out by `published()`; Task 13 turns a missing guide into a failure.
- [ ] **Step 4: Implement the guide page** in the spec's order: title, short answer, readings, sources (a vendor source is labeled "vendor"), related, date checked. Header: logo, four sections, slots for search, role and theme. Footer: about, GitHub, Mastodon `https://drupal.community/@drupalship` (`rel="me"`), Slack channel; Task 6 adds the date of the last data update.
- [ ] **Step 5: Verify.** `pnpm test && pnpm build && pnpm test:dist` pass; `/decide` and `/decide/drupal-cms-or-core` render, menu usable at 360px.
- [ ] **Step 6: Commit** `feat: guides collection, pages and navigation`.

### Task 3: Role and theme switches

**Files:**
- Create: `src/lib/role.ts`, `src/components/RoleSwitch.astro`, `src/components/ThemeSwitch.astro`
- Modify: `src/layouts/Base.astro` (inline head script), `src/components/Header.astro`, `src/styles/global.css`
- Test: `src/lib/role.test.ts`, `tests/dist.test.ts`

**Interfaces:**
- Produces:

```ts
export function readRole(search: string, store: () => Storage): Role        // default 'decide'
export function applyRole(role: Role, win: Window): void
// sets html[data-role], stores it, replaces ?role= in the URL, dispatches CustomEvent('rolechange', { detail: role })
```

- `<html>` carries `class="js"`, `data-role` and, when chosen, `data-theme`, all set before first paint.

- [ ] **Step 1: Write the failing tests.**

```ts
const stored = (v: string | null) => () => ({ getItem: () => v }) as unknown as Storage
const blocked = () => { throw new DOMException('denied', 'SecurityError') }
test('the URL wins over the stored role', () => expect(readRole('?role=build', stored('decide'))).toBe('build'))
test('falls back to the stored role, then to decide', () => {
  expect(readRole('', stored('build'))).toBe('build')
  expect(readRole('?role=boss', stored(null))).toBe('decide')
})
test('blocked storage does not break anything', () => {
  expect(readRole('', blocked)).toBe('decide')
  expect(() => applyRole('build', windowWithBlockedStorage)).not.toThrow()
})
test('applyRole keeps the other parameters and the hash', ...) // '/?size=few&role=decide#x' -> '/?size=few&role=build#x'
// tests/dist.test.ts
test('both readings are in the HTML of a two-role guide')
test('a one-role guide has no section[data-for] and shows the "Written for developers" notice')
```

- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.** CSS does the hiding: `html.js[data-role=decide] [data-for=build] { display: none }` and the reverse; `.reading-title` is visually hidden when `html.js` is set. Switches are button groups with `aria-pressed`, shown only under `html.js`. Labels: "I decide", "I build". Theme: light, dark, following the system until a choice is made.
- [ ] **Step 4: Verify.** Tests pass. In a browser: no flash of the wrong role on reload; with JavaScript off both readings show under their headings.
- [ ] **Step 5: Commit** `feat: role and theme switches`.

### Task 4: Flight plan rules

**Files:**
- Create: `src/plan/rules.ts`, `src/plan/url.ts`
- Test: `src/plan/rules.test.ts`, `src/plan/url.test.ts`

**Interfaces:**
- Consumes: `Role`, `GUIDE_IDS`.
- Produces:

```ts
export const SIZES = ['few', 'editorial', 'platform'] as const
export const NEEDS = ['languages', 'review', 'headless', 'integrations', 'ai', 'visual', 'shop'] as const
export const STARTS = ['ready', 'custom'] as const
export const ORIGINS = ['scratch', 'existing', 'drupal7'] as const
export interface Plan { size: Size; needs: Need[]; start: Start; from: Origin }
export type Opinion = 'medusa' | 'wordpress' | 'headless' | 'cms' | 'core'
export const EXAMPLE: Plan  // { size: 'editorial', needs: ['languages', 'review', 'ai'], start: 'ready', from: 'scratch' }
export function opinionFor(plan: Plan): Opinion
export function readingList(plan: Plan, role: Role): string[]      // 3 to 5 guide ids
export function parsePlan(search: string): { plan: Plan; isExample: boolean }
export function serializePlan(plan: Plan, role: Role): string
```

- [ ] **Step 1: Write the failing tests for the opinion**, one per row and one per conflict between rows:

```ts
const p = (o: Partial<Plan>): Plan => ({ size: 'editorial', needs: [], start: 'ready', from: 'scratch', ...o })
test.each([
  ['shop alone', p({ needs: ['shop'] }), 'medusa'],
  ['shop alone, whatever the size', p({ size: 'platform', start: 'custom', needs: ['shop'] }), 'medusa'],
  ['shop with another need is Drupal', p({ needs: ['shop', 'languages'] }), 'cms'],
  ['few pages, no need', p({ size: 'few' }), 'wordpress'],
  ['few pages, visual only', p({ size: 'few', needs: ['visual'], start: 'custom' }), 'wordpress'],
  ['few pages with a real need', p({ size: 'few', needs: ['visual', 'languages'] }), 'cms'],
  ['headless beats the starting point', p({ needs: ['headless', 'ai'], start: 'ready' }), 'headless'],
  ['ready to use', p({}), 'cms'],
  ['ready to use stays CMS for a platform', p({ size: 'platform' }), 'cms'],
  ['made to measure', p({ start: 'custom' }), 'core'],
])('%s', (_, plan, expected) => expect(opinionFor(plan)).toBe(expected))
```

- [ ] **Step 2: Write the failing tests for the reading list and the URL.**

```ts
test('3 to 5 distinct known guides for every possible plan and role')   // loops over all combinations
test('developer-only guides are never suggested to "decide"')           // same loop
test('drupal7 with few needs includes versions-and-security and content-modeling')
test('damaged URL', () => {
  expect(parsePlan('?needs=ai,foo,ai&size=huge').plan).toEqual({ ...EXAMPLE, needs: ['ai'] })
})
test('a plan parameter other than needs means no needs unless given', () => {
  expect(parsePlan('?size=few').plan.needs).toEqual([])
})
test('role or utm parameters alone still give the example', () => {
  expect(parsePlan('?role=build&utm_source=x')).toEqual({ plan: EXAMPLE, isExample: true })
})
test('round trip', () => {
  expect(serializePlan({ ...EXAMPLE, needs: ['ai', 'languages'] }, 'decide'))
    .toBe('?size=editorial&needs=languages,ai&start=ready&from=scratch&role=decide')
})
```

- [ ] **Step 3: Run them.** Expected: FAIL.
- [ ] **Step 4: Implement.** The reading list is built in this order, without duplicates, cut at 5, filled up to 3:
  1. by opinion — `medusa`: `decide/is-drupal-right-for-me`, `understand/headless-and-integrations`; `wordpress`: `decide/is-drupal-right-for-me`, `decide/drupal-cms-or-core`; `headless`: `understand/headless-and-integrations`, `understand/content-modeling`; `cms`: `decide/drupal-cms-or-core`, `try/try-drupal`; `core`: `decide/drupal-cms-or-core`, `understand/modules-and-project-browser`;
  2. by origin — `existing`: `understand/content-modeling`; `drupal7`: `decide/versions-and-security`, `understand/content-modeling`;
  3. by need, in the order of `NEEDS` — languages and review: `understand/languages-and-review`; headless and integrations: `understand/headless-and-integrations`; ai: `ai/ai-in-drupal`; visual: `understand/canvas`; shop: `understand/modules-and-project-browser`;
  4. filler — "build": `try/developer-tools`, `decide/versions-and-security`; "decide": `decide/cost-and-team`, `decide/versions-and-security`, `try/try-drupal`.
- [ ] **Step 5: Run the tests.** Expected: PASS.
- [ ] **Step 6: Commit** `feat: flight plan rules and shareable URL`.

### Task 5: Flight plan interface

**Files:**
- Create: `src/i18n/en.plan.ts`, `src/plan/FlightPlan.tsx`, `src/plan/Ship.tsx`, `src/plan/flight-plan.css`
- Modify: `src/pages/index.astro`
- Test: `src/plan/FlightPlan.test.tsx`, `src/i18n/en.plan.test.ts`

**Interfaces:**
- Consumes: everything of Task 4, the `rolechange` event, `GuideList`.
- Produces: `FlightPlan` props `{ guides: { id: string; title: string; url: string }[] }` (published guides only); `Ship` props `{ size: Size; needs: Need[]; launching: boolean }`; events on `window`: `plancompleted`, `planguide` with `detail: guideId`, and `planchange` with `detail: string[]` (the reading list), used by the home page to mark guides.
- `en.plan.ts` exports `labels`, `opinions: Record<Opinion, { title: string; also?: string }>`, `why(plan): string`, `expect(plan): string[]`, `gains: Record<Need, Record<Role, string>>`.

- [ ] **Step 1: Write the failing tests.**

```ts
// en.plan.test.ts, over all combinations
test('why() names the visitor\'s size or at least one need')
test('expect() is never empty; cms mentions contributed modules; headless mentions two applications')
test('drupal7 says migration and never says update is enough')
test('medusa also names Drupal Commerce; headless also names Payload; shop with other needs names both')
// FlightPlan.test.tsx
test('opens on the example, labeled "Example"')
test('choosing "A few pages" and clearing needs shows WordPress and updates the URL')
test('the opinion is visible before "Lift off"; the reading list appears after it')
test('changing a choice after "Lift off" keeps the list open and updates it')
test('going back in history restores the previous plan')
test('rolechange swaps the gains from benefit to module name')
test('the live region holds the opinion title only, and changes only when the opinion does')
test('under reduced motion "Lift off" shows the list at once')
```

- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Write the texts.** Titles: `medusa` "Another destination: Medusa", `wordpress` "Another destination: WordPress", `headless` "Heading for Drupal core, headless", `cms` "Heading for Drupal CMS", `core` "Heading for Drupal core". Gains for "build" name the real thing: Content Translation, Workflows and Content Moderation, JSON:API (core) or GraphQL (contributed), the AI module with a provider of your choice, Canvas, Drupal Commerce. The Medusa text says that its Enterprise Edition parts are under a commercial license.
- [ ] **Step 4: Implement the interface.** Questions are real fieldsets (radio and checkbox inputs, styled as chips). Each change writes the URL with `pushState`; a role change uses `replaceState`. The server renders the example; the URL is read after mount. The plan is hidden unless `html.js`; `<noscript>` links to `/decide/is-drupal-right-for-me`. Below it, `GuideList` shows all published guides by section, marking those in the plan.
- [ ] **Step 5: Draw the ship** as inline SVG from the mockup: drop-shaped hull; `few` small, `editorial` normal, `platform` with side boosters. Parts with `data-part`: languages = flags, review = row of lights, headless = detached capsule, integrations = solar panels, ai = orbiting companion, visual = painted hull, shop = cargo pod. One accessible sentence describes it. Launch lasts 1.6 s at most; at night the scene gets stars.
- [ ] **Step 6: Verify** tests, then in a browser at 360, 768 and 1280px in both modes, by keyboard only, and with all seven parts on.
- [ ] **Step 7: Commit** `feat: flight plan on the home page`.

### Task 6: Data from drupal.org

**Files:**
- Create: `src/data/refresh.ts`, `src/data/drupal.ts`, `src/data/drupal.json`, `scripts/refresh-data.ts`, `src/components/{Version,EndOfLife,Maturity}.astro`, `src/data/fixtures/` (trimmed real answers for `drupal`, `ai`, `mcp_server`, the usage of `webform`, the schedule page)
- Modify: `src/components/Footer.astro`
- Test: `src/data/refresh.test.ts`, `src/data/drupal.test.ts`

**Interfaces:**
- Produces:

```ts
export interface Release { version: string; date: string }                    // ISO day, UTC
export interface ProjectData { stable: Release | null; preview: Release | null; covered: boolean; branches: string[]; usage: number | null }
export interface DrupalData { updated: string; majors: { major: number; endOfLife: string }[]; projects: Record<string, ProjectData> }
// refresh.ts
export interface Fresh { majors: DrupalData['majors'] | Error; projects: Record<string, { releases: Omit<ProjectData, 'usage'> | Error; usage: number | null | Error }> }
export function parseReleases(xml: string): Omit<ProjectData, 'usage'>         // throws on anything but a project feed
export function parseUsage(json: string): number | null
export function parseMajors(html: string): DrupalData['majors']               // throws if the table is missing
export function merge(old: DrupalData, fresh: Fresh, today: string): { data: DrupalData; changed: boolean; problems: string[]; newMajors: string[] }
// drupal.ts
export function maturity(project: string): 'stable' | 'testing' | 'announced'
export function project(name: string): ProjectData                            // throws on an unknown name
```

- `<Version of="ai" />` prints the latest stable version, `<EndOfLife major={11} />` the words of the source, `<Maturity of="mcp_server" />` a label; `<Maturity level="announced" />` when no project backs the capability.

- [ ] **Step 1: Write the failing tests** on the fixtures:

```ts
test('drupal: stable 12.0.1 of 2026-12-16, branches 10.6. 11.4. 11.5. 12.0.')
test('ai: stable 1.5.4 and covered, preview 1.6.0-rc1, although the feed lists the candidate first')
test('mcp_server: no stable, preview 2.0.0-beta8, maturity testing')
test('versions sort by number (1.10.0 after 1.9.0), 8.x-1.23 is read as 1.23, dev releases are ignored')
test('usage sums numbers and strings', () => expect(parseUsage('{"list":[{"project_usage":{"1.0.x":71,"1.x":"1"}}]}')).toBe(72))
test('majors keep the words of the source: 11 -> "Early December 2028"')
test('an HTML challenge instead of the feed throws; a schedule without the "Major version" table throws')
test('merge keeps the old value and reports a problem when a source failed, when stable disappears or goes backwards, or when usage halves')
test('merge: same values -> changed false and updated untouched')
test('merge: drupal or cms moving to a new major fills newMajors')
```

- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement** `refresh.ts` and `drupal.ts`. `testing` covers alpha, beta, release candidates, and a stable release that is not covered by the security policy.
- [ ] **Step 4: Implement the script.** Projects: `drupal`, `cms`, `canvas`, `project_browser`, `ai`, `ai_agents`, `ai_context`, `mcp_server`, `commerce`, `graphql`, plus every name found in the guides' `projects`. Sources: the three URLs of the spec, one request at a time, generic User-Agent `drupalship-data`. It writes good values even when others failed, then exits 1 if there were problems. `NEW_MAJORS` and the titles of the guides citing that project go to `$GITHUB_OUTPUT` when it is set.
- [ ] **Step 5: Run** `pnpm data:refresh` (`tsx scripts/refresh-data.ts`) twice. Expected: the first run fills `drupal.json`, the second reports no change and leaves the file untouched.
- [ ] **Step 6: Commit** `feat: versions, usage and end of life from drupal.org`.

### Task 7: First real guide, then gate 1

**Files:**
- Modify: `src/content/guides/en/decide/drupal-cms-or-core.mdx`
- Create: `vercel.json` (`{ "framework": "astro", "cleanUrls": true, "trailingSlash": false }`)

- [ ] **Step 1: Check the facts** on drupal.org: which version of core the current Drupal CMS release requires (its `composer.json` on 17 December asked for `^11.5` on the development branch), what it installs, what can be removed afterwards.
- [ ] **Step 2: Write the guide** following the brief of Task 8. It sets the tone and length for the 18 others.
- [ ] **Step 3: Verify** lint, tests, build and dist tests.
- [ ] **Step 4: Commit** `feat: guide "Drupal CMS or Drupal core?"`, then push `redesign`. Check that Vercel builds it with Astro despite the project's Next.js preset, and that the preview URL asks for a login (401 or redirect when fetched anonymously). If it is public, tell the owner before sharing it.

> **GATE 1 — the owner approves the look, the rules, the texts of the plan and the format of a guide. Stop here until they do.**

---

# Stage 2 — The guides

Tasks 8 to 11 each write one section. Same steps for each:

- [ ] **Step 1: Collect sources** for every fact, official first, and open each page. A fact without a source is left out.
- [ ] **Step 2: Write the guides** from the briefs: title as given, short answer, one `Reading` per role, frontmatter complete, `projects` filled, `checked` set to the day of writing. Versions, end-of-life dates and maturity go through the components.
- [ ] **Step 3: Read them once as each persona** and cut what does not help that person decide or build. Remove promotional wording.
- [ ] **Step 4: Verify** `pnpm lint && pnpm test && pnpm build && pnpm test:dist`.
- [ ] **Step 5: Commit** `feat: guides of the <section> section`.

### Task 8: Decide

**Files:** Create `src/content/guides/en/decide/{is-drupal-right-for-me,cost-and-team,versions-and-security,hosting}.mdx`

| Guide and title | Both | I decide | I build |
|---|---|---|---|
| `is-drupal-right-for-me` — Is Drupal right for my project? | Yes when content is structured, shared between people, languages or systems; no for a few simple pages | Signs for and against; WordPress, Medusa, Payload, Laravel, one honest paragraph each | What Drupal gives that you would otherwise write; where it gets in the way |
| `drupal-cms-or-core` — Drupal CMS or Drupal core? *(Task 7)* | Two needs, not two levels | Ready features against a smaller set to maintain | Contributed modules that come along; core version it runs on; recipes applied once, then yours |
| `cost-and-team` — What does a Drupal project cost, and who do I need? | No license fee; the work is in design, build and upkeep | What raises or lowers the cost: content model, migration, integrations, languages, number of contributed modules | Skills needed, upkeep rhythm, when to bring an agency in |
| `versions-and-security` — How long is a version supported? | End of life per major (`EndOfLife`), regular security releases | What to plan in the budget; Drupal 7 means a migration | Upgrade path between majors, security windows, `composer audit`, Upgrade Status |
| `hosting` — Where can I host Drupal? | Criteria, no brand | Who handles updates, backups, staging; data location | PHP, database, Composer, Drush; from the old checklist only what decides a host: file permissions, cron, trusted hosts, caching |

### Task 9: Understand

**Files:** Create `src/content/guides/en/understand/*.mdx` (7), `src/components/DrupalSystem.astro`

`DrupalSystem` is the illustration of concept B as static SVG: core in the center, then Drupal CMS, recipes, Canvas, modules, themes, AI. It has a text list as its equivalent and stays legible at 360px.

| Guide and title | Both | I decide | I build |
|---|---|---|---|
| `how-drupal-fits-together` — How does Drupal fit together? | The illustration and one line per part | Who maintains what | Entities, configuration against content, hooks and events in a few lines |
| `content-modeling` — What makes content in Drupal different? | Types, fields, references, taxonomies, media | Why an hour on the model saves weeks | Content and configuration entities, reuse of fields, naming conventions in three rules |
| `canvas` — How do authors build pages? | Canvas for composed pages, fields for structured content | What authors can do alone, what stays under control | Components, theme, when Layout Builder or Paragraphs is still met |
| `recipes-and-site-templates` — What are recipes and site templates? | A recipe adds a feature once; a template starts a site | What is really ready, what remains to adapt | Applied then gone, no lasting dependency; difference with distributions |
| `modules-and-project-browser` — How do I find and choose modules? | Project Browser from the administration | Each module is upkeep; how to judge one | Composer, signs of health: coverage, releases, usage; ten modules at most, with their usage |
| `languages-and-review` — How does Drupal handle languages and review? | Both in core | Roles, drafts, schedule, who translates | Content, configuration and interface translation; Workflows, Content Moderation |
| `headless-and-integrations` — Is Drupal good for headless? | Yes, when the content is the hard part | Two applications to run, what preview and page building become; Payload when the team is all TypeScript | JSON:API in core or GraphQL contributed, authentication, other integrations in the last third |

### Task 10: AI

**Files:** Create `src/content/guides/en/ai/{ai-in-drupal,staying-in-control,building-with-ai}.mdx`

| Guide and title | Both | I decide | I build |
|---|---|---|---|
| `ai-in-drupal` — What can AI do in Drupal today? | A table of capabilities with `Maturity` | Useful today: alternative texts, translation, suggestions, search; what is only announced | Which module does what, what moves in the next versions (check AI Search and AI CKEditor, marked deprecated in 1.5) |
| `staying-in-control` — How do I keep control of AI? | Drupal does not impose a provider; someone stays responsible for the result | Questions to ask: where data goes, who approves, what usage costs | Provider abstraction, permissions, logging, cost limits, local models |
| `building-with-ai` — Can AI help me build with Drupal? *(build only)* | | | AI Best Practices, Tool API, MCP Server and their maturity; tool-neutral advice; what to review by hand |

Privacy and cost claims need particular care: the pages read on 17 December say nothing on data retention. State what is not documented.

### Task 11: Try, and the About page

**Files:** Create `src/content/guides/en/try/{try-drupal,developer-tools,development-concepts,going-further}.mdx`, `src/pages/about.astro`

| Guide and title | Both | I decide | I build |
|---|---|---|---|
| `try-drupal` — How do I try Drupal? | Shortest way first: the online demo at `drupal.org/drupal-cms/demo`; go through it and describe what really happens | What to look at in 30 minutes | Local install with DDEV, commands tested before publishing |
| `developer-tools` — Which tools do Drupal developers use? *(build only)* | | | DDEV, Composer, Drush, PHPStan, Coder, Xdebug; open source editors; applying a patch, with a link |
| `development-concepts` — What should I know before writing code? *(build only)* | | | Look for a module first; services, plugins, hooks, events, configuration, Twig and components; links to the best tutorial for a module and a theme |
| `going-further` — Where do I go from here? | A handful of links per topic, each with one line on why | Case studies, events, finding an agency | Learning, community, contributing, jobs |

`about.astro`: purpose, how it started (from the old page), how the site is kept up to date, open source first, credits, license.

> **GATE 2 — the owner reviews the 19 guides, above all "Is Drupal right for me?" and "Cost and team", and adds field experience. Apply their corrections before stage 3.**

---

# Stage 3 — The whole site

### Task 12: Redirects

**Files:** Create `src/redirects.ts`, `scripts/write-vercel-json.ts`; Modify `vercel.json`; Test `src/redirects.test.ts`

**Interfaces:** Produces `REDIRECTS: Record<string, string>` (the spec's table, one entry per old path) and `vercelRedirects(): { source: string; destination: string; permanent: boolean }[]`.

- [ ] **Step 1: Write the failing tests.**

```ts
test('every page of the former site has a target or is kept', () => { /* the 29 paths, listed in the test; only /about is kept */ })
test('every target is /, /about or an id of GUIDE_IDS')
test('no source is also a current page, and no redirect leads to another one')
test('each path also exists under /fr, temporary; /fr and unknown /fr paths go to /')
test('the /fr catch-all comes last')
test('vercel.json is up to date with vercelRedirects()')
```

- [ ] **Step 2: Run, implement, run again.** English entries have `permanent: true`, French ones `false`. `pnpm redirects` writes `vercel.json`, keeping its other keys.
- [ ] **Step 3: Commit** `feat: redirect the former URLs`. After the push, request all of them on the preview and check status and target.

### Task 13: Search

**Files:** Create `src/components/Search.astro`; Modify `Header.astro`, `[slug].astro`, `tests/dist.test.ts`, `src/content/guides.test.ts`

- [ ] **Step 1: Write the failing tests.** In `dist.test.ts`: `pagefind/pagefind.js` exists, and the 19 guide pages carry `data-pagefind-body`. In `guides.test.ts`: every id of `GUIDE_IDS` now has a file.
- [ ] **Step 2: Implement** a `<dialog>` opened by the header button, `/` or Ctrl/Cmd+K, loading `/pagefind/pagefind.js` on first opening. Results show title, section and excerpt; arrow keys move, Enter opens, Escape closes and gives focus back. States: nothing typed, no result (with a link to the four sections), index unavailable. Header, footer and reading headings are left out of the index.
- [ ] **Step 3: Verify** in `pnpm preview`: "headless", "recipe", "GraphQL" and "cost" each lead to the expected guide, in both roles.
- [ ] **Step 4: Commit** `feat: search`.

### Task 14: Measuring and feedback

**Files:** Create `src/lib/plausible.ts`, `src/components/Helpful.astro`; Modify `Base.astro`, `[slug].astro`; Test `src/lib/plausible.test.ts`

**Interfaces:** Produces `cleanUrl(url: string): string`, `track(event: 'Flight plan completed' | 'Guide opened from plan' | 'Guide helpful', props?: Record<string, string>): void`.

- [ ] **Step 1: Write the failing tests.**

```ts
test('the plan never leaves the page', () =>
  expect(cleanUrl('https://www.drupalship.org/?size=few&needs=ai&start=ready&from=drupal7&role=build&utm_source=x'))
    .toBe('https://www.drupalship.org/?utm_source=x'))
test('keeps only utm_*, ref and source')
test('track does nothing and does not throw when Plausible is absent or blocked')
```

- [ ] **Step 2: Implement.** Production builds on the canonical host only: script `https://plausible.colorfield.dev/js/pa-TRy4EfBitye_zTpNeuhNc.js`, with `plausible.init({ transformRequest })` passing `payload.u` (and `payload.r` when it is on our host) through `cleanUrl`. The flight plan's `replaceState` and `pushState` must not count as page views: check it in the network panel, and turn off automatic capture if they do.
- [ ] **Step 3: Implement `Helpful`**: "Was this helpful?", Yes, No, then a thank-you. One answer per page view; shown only with JavaScript. Props: `guide`, `role`, `answer`. Completed plans send no property.
- [ ] **Step 4: Verify** with a production build served locally, host check bypassed, requests intercepted: the body holds no plan parameter.
- [ ] **Step 5: Commit** `feat: privacy-friendly events`.

### Task 15: Weekly refresh

**Files:** Create `.github/workflows/refresh-data.yml`

- [ ] **Step 1: Write the workflow.** Mondays at 05:00 UTC and on demand; permissions `contents: write`, `issues: write`. Steps: install, `pnpm data:refresh` (`continue-on-error`), then, if `drupal.json` changed, `pnpm test && pnpm build`, commit `data: refresh from drupal.org` and push; for each new major, `gh issue create` titled "Drupal <project> <major>: guides to reread" with the list of guides, unless an open issue has that title; last, fail the job if the refresh reported problems.
- [ ] **Step 2: Verify** what can be before the merge: YAML validity, and the script run locally with `GITHUB_OUTPUT` pointing to a file and a `drupal.json` edited back to major 11.
- [ ] **Step 3: Commit** `ci: refresh data weekly`. A scheduled workflow only runs from `main`, so its first real run is part of the launch.

### Task 16: Final checks, then gate 3

**Files:** Create `public/og.png` (1200×630, the ship and "Is Drupal right for your project?"), `CLAUDE.md`; Rewrite `README.md`

- [ ] **Step 1: Links.** Serve the build with `pnpm preview` and run `linkinator http://localhost:4321 --recurse`. No broken internal link. drupal.org may refuse scripts: open those by hand instead of skipping them.
- [ ] **Step 2: Accessibility.** Run axe on the home page, a section page, a two-role guide, a developer guide and the search dialog, in both modes: no violation. Then go through the flight plan with the keyboard and with VoiceOver.
- [ ] **Step 3: Browser pass** at 360, 768 and 1280px in both modes, with reduced motion, and with JavaScript off.
- [ ] **Step 4: Documents.** `README.md`: what the site is, commands, how to add or update a guide, how data is refreshed. `CLAUDE.md`: the rules of Global Constraints that outlive the project, and where things are.
- [ ] **Step 5: Full verification** `pnpm lint && pnpm test && pnpm build && pnpm test:dist`, then commit `docs: readme and guidance for the new site` and push.

> **GATE 3 — the owner approves the whole site on the preview. Going live needs their explicit go-ahead.**

### Task 17: Launch

- [ ] **Step 1:** Tag the old site `nextra-final` on `main`, merge `redesign`, push.
- [ ] **Step 2:** On production: home page, one guide per section, search, ten redirects, sitemap, `robots.txt`, and one Plausible page view.
- [ ] **Step 3:** In Plausible (site 2, database on the VPS, backup of `goals` and `sites` first): create the three goals without property filters, and allow the properties `guide`, `role`, `answer`. Check that the conversions report opens.
- [ ] **Step 4:** Start the refresh workflow by hand. Check that it passes and that a commit by the workflow triggers a Vercel deployment when there is one.
- [ ] **Step 5:** Draft the announcement for the Drupal Slack and The Drop Times. The owner posts it.

French is a second batch with its own plan.
