# Drupalship redesign — design

Date: 2026-12-17. Status: approved by the owner on 2026-12-17.

Visual reference: [`2026-12-17-drupalship-redesign-mockup.html`](2026-12-17-drupalship-redesign-mockup.html). It shows three concepts. **A, the flight plan, is the approved one**: it is the home page and sets the look. C is the format of the guides. B survives only as an illustration in one guide. The mockup is a throwaway sketch: its texts, questions and rules are examples, and this document wins where they differ. In particular, the question about having a developer is gone.

Decisions marked *(my call)* were not discussed with the owner and are the ones to check first.

## Intent

Drupalship helps people who evaluate Drupal understand it quickly. The purpose still holds, but the content dates from 2023 and early 2024, and the site looks like any documentation theme. Since then Drupal 12, Drupal CMS, Canvas, recipes, Project Browser and the AI initiative have changed what an evaluator should look at first.

The visitor should leave with **a decision**: Drupal suits my project or it does not, and here is why. Understanding the concepts is the way to get there. A directory of links is not the goal.

## Open source first

Set by the owner on 2026-12-17: the site stays away from closed source products. They do not need the visibility, and the point here is to promote diversity.

- Every alternative to Drupal that the site names is open source: **WordPress** for a small site, **Medusa** for a shop, **Payload** for headless, **Laravel** for an application.
- The same rule guides the other recommendations, for example development tools *(my call)*. Where a closed product cannot be ignored, as with AI providers or hosting companies, the guide explains how to choose and does not recommend a brand; local and open models are always mentioned *(my call)*.
- The license of each named alternative is checked when its text is written. Medusa is MIT except for its Enterprise Edition parts, which are under a commercial license: the site says so.

## Audience

Two personas, offered everywhere as a switch:

- **I decide**: project manager or client. Wants fit, cost drivers, risk, what authors will experience.
- **I build**: developer. Wants architecture, tools, what is in core and what is not. Frontend and backend are nuances inside this role, not separate roles.

## Goals

- Replace the app with a new site whose home page is the flight plan.
- 19 short guides replace 29 pages.
- A dedicated AI section.
- Every piece of information reachable through the flight plan is also reachable by search, by menu and by direct URL.
- One to two hours of maintenance per month.

## Non-goals

- Tutorials, code snippets and exhaustive lists of modules, blogs or books. The site links to the best source.
- A feature comparison table with other products.
- Statistics about Drupal as a subject. A few figures may support an argument.
- Accounts, a backend, a CMS.
- A prototype test with evaluators. The owner has no direct access to them and prefers to collect feedback on a finished first version.
- French at launch. The structure is bilingual from day one and the texts follow in a second batch.

## Anti-goals

The redesign fails, even if it works, when:

- The answer is always "Drupal".
- It presents Drupal CMS as the version for people without a developer, or core as the "serious" one.
- The playful layer stands between the visitor and an answer.
- It announces planned features as if they existed.
- The copy reads as promotion.
- The space metaphor leaks into menus and labels. A module is a "module", not "cargo".

## Structure

| Section | Guides |
|---|---|
| **Decide** | `/decide/is-drupal-right-for-me` · `/decide/drupal-cms-or-core` · `/decide/cost-and-team` · `/decide/versions-and-security` · `/decide/hosting` |
| **Understand** | `/understand/how-drupal-fits-together` · `/understand/content-modeling` · `/understand/canvas` · `/understand/recipes-and-site-templates` · `/understand/modules-and-project-browser` · `/understand/languages-and-review` · `/understand/headless-and-integrations` |
| **AI** | `/ai/ai-in-drupal` · `/ai/staying-in-control` · `/ai/building-with-ai` |
| **Try** | `/try/try-drupal` · `/try/developer-tools` · `/try/development-concepts` · `/try/going-further` |

Plus the home page, `/about`, a 404 page, and one index page per section (`/decide`, `/understand`, `/ai`, `/try`) that lists its guides *(my call)*.

**Header**: logo, the four sections, search, role switch, light/dark switch. **Footer**: about, GitHub, Mastodon, the Slack channel, the date of the last data update. The Twitter link is dropped *(my call)*. The language switch appears with the French version.

French pages will live under `/fr/` with the same slugs, so each page has an obvious counterpart *(my call)*.

## The flight plan

The home page. The visitor describes a project, the ship assembles, and the site gives a reasoned opinion that updates with every choice.

### Questions

1. **How big is it?** One choice: a few pages, an editorial site, a platform.
2. **What must it do?** Any number:
   - several languages
   - review before publishing
   - feed a separate frontend or an app (headless)
   - exchange data with other systems
   - help from AI
   - pages composed visually *(my call)*
   - sell online *(my call)*
3. **Which starting point suits you?** One choice *(my call, replaces the question about the team)*:
   - ready to use: common features already chosen and configured, with the contributed modules that come with them
   - made to measure: only what the project needs, chosen piece by piece
4. **Where do you come from?** Nothing, an existing site, a Drupal 7 site *(my call: Drupal 7 has reached end of life and its owners are evaluators too)*.

Each need adds a visible part to the ship, and size changes the ship itself. The page opens on an example, marked as such, so the result is never empty.

### Opinions

The first matching rule wins. **These rules are the heart of the site and need the owner's experience.**

| # | When | Opinion | Also named |
|---|---|---|---|
| 1 | Selling online is the only need | Another destination: **Medusa** | **Drupal Commerce**, still maintained, when content and shop belong together |
| 2 | A few pages, with no need or only visual pages | Another destination: **WordPress** | |
| 3 | Headless is among the needs | **Drupal core**, with JSON:API (in core) or GraphQL (contributed module) | **Payload**, for a team that works entirely in TypeScript |
| 4 | Ready to use | **Drupal CMS** | Drupal core, if the modules that come along are more than the project wants to maintain |
| 5 | Made to measure | **Drupal core**, extended with the recipes and modules the project needs | Drupal CMS, to see quickly what Drupal can do |

When selling online comes with other needs, the plan adds Drupal Commerce to "what you get" and still names Medusa.

**Core and Drupal CMS answer two different needs.** Neither is a beginner's version of the other, and having a developer or not does not decide between them. Drupal CMS brings many contributed modules that someone has to keep up to date, which does not suit every installation. The size of the project does not decide either: it only separates the very small site (rule 2) and adapts the wording. What a team needs is covered in `/decide/cost-and-team`.

Each opinion shows four things:

- **Why**, in one or two sentences that cite the visitor's own choices.
- **What to expect**: at least one honest cost or constraint. For Drupal CMS, the contributed modules to maintain. For core, the choices left to make. For headless, two applications to run.
- **What you get** for each need, in words that match the role (the benefit for "I decide", the module or API for "I build").
- **Which guides to read next**, three to five, in order.

Coming from an existing site adds content inventory and migration to "what to expect". Coming from Drupal 7 says that it is a migration to a new site and not an update.

The fourth alternative, an application framework such as Laravel, cannot be deduced from these questions. It is covered in `/decide/is-drupal-right-for-me`, which presents the four open source alternatives.

### Behavior

- The plan is stored in the URL (`/?size=editorial&needs=languages,ai&start=ready&from=scratch&role=decide`). It can be shared, bookmarked and reloaded. Unknown values are ignored.
- A "Lift off" button launches the ship and reveals the reading list *(my call)*. The opinion itself is always visible and never waits for the animation.
- Below the plan, all 19 guides are listed by section. Those in the plan were marked at first; the owner had the label removed on 2026-12-25.
- Without JavaScript the page shows the list of guides and a link to `/decide/is-drupal-right-for-me`.

The rules live in one pure module, separate from the interface, with a test for each row of the table and for the priority between rows.

## The guides

Each guide answers one question and holds, in this order:

1. the question as a title;
2. a short answer, one or two sentences, common to both roles;
3. the explanation for the selected role;
4. the sources, and two or three related guides;
5. the date the guide was last checked;
6. "Was this helpful?".

Rules:

- 600 words at most per role.
- Both readings are in the HTML. The switch shows one and hides the other, without JavaScript both are visible under their own heading. Search finds both.
- The role is carried by `?role=decide` or `?role=build`, so a developer can send the right reading to a project manager. The last choice is remembered in the browser. The canonical URL has no parameter.
- Three guides address "I build" only: `/ai/building-with-ai`, `/try/developer-tools`, `/try/development-concepts`. They say so, and the flight plan does not suggest them to "I decide".
- `/decide/cost-and-team` explains what makes costs vary and gives no prices.
- `/understand/headless-and-integrations` gives headless the larger share: when to separate the frontend, JSON:API or GraphQL, what editors lose or keep, and when Payload fits better.
- `/decide/drupal-cms-or-core` compares two needs, not two levels. It says which version of core Drupal CMS currently runs on: on 2026-12-17 its development branch requires core 11.5, while core 12.0 is out.
- `/understand/how-drupal-fits-together` carries the illustration from concept B, with a text equivalent.
- Every factual claim about a product, version or date has a source. Official sources first. A vendor's claim is presented as such.

### The AI section

- **AI in Drupal** — what works today and what is only announced: search, translation, suggestions, alternative texts, agents.
- **Staying in control** — choice of provider, where data goes, human review, costs, permissions.
- **Building with AI** — coding assistants, AI Best Practices, the Tool API, MCP Server.

Each capability carries a maturity label: **Stable** (a stable release covered by the security policy), **In testing** (alpha, beta or release candidate) or **Announced** (no release). When one project backs the capability, the label comes from its release data and not from a sentence someone has to remember to change.

On 2026-12-17 the release feeds gave: AI 1.5.4, AI Agents 1.3.6 and AI Context 1.0.0 as stable releases, MCP Server at 2.0.0-beta8.

## Data kept up to date

A script reads drupal.org and writes one JSON file in the repository. Pages read only that file, at build time.

| Data | Source | Checked |
|---|---|---|
| Latest versions, release dates, supported branches, security coverage | `updates.drupal.org/release-history/{project}/current` | Yes, no key needed |
| Number of sites using a module | `www.drupal.org/api-d7/node.json?field_project_machine_name={project}` | Yes, no key needed |
| End of life of each major version | The "Major version" table of the [release schedule](https://classic.drupal.org/about/core/policies/core-release-cycles/schedule) | Yes, the table can be read by the script |

- A GitHub Action runs weekly and commits only when a value has changed, so Vercel deploys only when needed.
- If a source fails or returns something implausible, the last known value stays and the run is marked as failed.
- A new major version of Drupal core or Drupal CMS opens a GitHub issue listing the guides to reread.
- Usage figures arrive per branch, mixing numbers and strings. They are summed and shown rounded.
- The project list starts with: `drupal`, `cms`, `canvas`, `project_browser`, `ai`, `ai_agents`, `ai_context`, `mcp_server`, `commerce`, `graphql`, plus the modules named in the guides.

- End of life stays high level: major versions only, with the words of the source ("Early December 2028"). Minor versions and their support windows are not shown. Only that column is read from the schedule: release dates come from the release feed, because the two disagree on Drupal 12 (9 December in the schedule, 11 December in the feed).
- The schedule is a page and not a feed, so its table may change shape. The script then keeps the last known values and fails visibly, like any other source.

## Visual system

Starting point: mockup A. Flat shapes, a drop-shaped ship, a sky.

| Role | Light | Use |
|---|---|---|
| Paper | `#F6FAFF` | Page background |
| Sky | `#BFE0FF` to `#EAF5FF` | Flight plan scene |
| Ink | `#14234B` | Text, dark panels |
| Blue | `#0B5CAD` | Links, selected choices |
| Flame | `#FF7A2F` | Focus and accents, never small text on a light background |
| Sun | `#FFC93C` | Highlights, the guide accent |

- Typeface: Gabarito, self-hosted. If long paragraphs read poorly, body text moves to a second typeface.
- Dark mode is the same scene at night. It follows the system setting and can be switched.
- The family tie with Drupal Earth is the space theme and the care given to motion. The hologram look is not reused.
- Tone: direct, with a light nod to *The Hitchhiker's Guide to the Galaxy* on the home page, in illustrations and in a few titles. Answers stay plain.
- Motion stops under `prefers-reduced-motion`.

## Technology

- Astro with MDX, TypeScript in strict mode, pnpm, Node 24, in the same repository. No documentation theme.
- Guides are a typed content collection: section, order, roles, sources, related guides, date checked. A missing field fails the build.
- React only for the flight plan. The role switch, theme switch and feedback are small scripts.
- Search: Pagefind, built with the site.
- Plain CSS with custom properties. Tailwind is dropped *(my call)*.
- Static output on Vercel, in the existing project.
- No third-party request at runtime except Plausible.
- Vitest for the flight plan rules and the data script.
- Removed: Next.js, Nextra, `example-pages/`, the current components, unused images. The Affinity source files in `assets/` stay.
- `README.md` is rewritten and a `CLAUDE.md` added.

## Redirects

Permanent redirects for English URLs:

| From | To |
|---|---|
| `/index`, `/index.en` | `/` |
| `/build/when-to-use-drupal` | `/decide/is-drupal-right-for-me` |
| `/build/installation` | `/try/try-drupal` |
| `/build/update`, `/build/site-building/security-updates`, `/build/security-updates`, `/drupal-core-updates` | `/decide/versions-and-security` |
| `/build/concepts`, `/build/site-building` | `/understand/how-drupal-fits-together` |
| `/build/site-building/content-model`, `/build/content-model`, `/build/site-building/normalize-naming`, `/build/normalize-naming` | `/understand/content-modeling` |
| `/build/site-building/configuration`, `/build/common-site-building-tasks` | `/understand/how-drupal-fits-together` |
| `/build/modules-themes-distributions`, `/projects` | `/understand/modules-and-project-browser` |
| `/build/ai` | `/ai/ai-in-drupal` |
| `/develop/toolkit-for-drupal-developers`, `/develop/drupal-tools-developers`, `/develop/patch-a-drupal-project` | `/try/developer-tools` |
| `/develop/drupal-development-concepts`, `/develop/create-a-drupal-module`, `/develop/create-a-drupal-theme` | `/try/development-concepts` |
| `/deploy/drupal-hosting-for-evaluation-and-production`, `/host/drupal-hosting-for-evaluation-and-production`, `/deploy/production-checklist`, `/deploy/continuous-integration-and-delivery` | `/decide/hosting` |
| `/learn/drupal`, `/learn/php`, `/learn/learning-resources`, `/meet/events`, `/work/work-with-drupal`, `/contribute/contribute-to-drupal` | `/try/going-further` |
| `/credits`, `/roadmap`, `/drupal-ship-project-roadmap` | `/about` |

`/fr` and everything below it redirect **temporarily** to the English target until the French version is published. A test reads this list and checks that every current page has a target that exists.

## Measuring

Plausible, as today, in production only. Custom events:

- **Flight plan completed**: the visitor pressed "Lift off". The choices are not sent.
- **Guide opened from the plan**: with the guide.
- **Guide helpful**: with the guide, the role, and yes or no.

URL parameters describe the visitor's project, so they must be stripped from what is sent. The matching goals are created in Plausible when the site goes live.

Current statistics are not a baseline. Over twelve months, about 2,200 visitors were counted, close to 90% without a known source, with bounce rates of 89 to 100% on the main entry pages. Most of it looks like automated traffic. Events above will say more than page views.

After launch the owner announces the site on the Drupal Slack and to The Drop Times.

## Quality bar

- Every interaction works from the keyboard with visible focus. Changes of opinion are announced to screen readers without repeating the whole panel.
- Contrast meets WCAG AA in both modes.
- Usable from 360px wide.
- Guides are readable with JavaScript disabled.
- No dead link, internal or external, at launch.
- Done means: build and tests pass, the site has been checked in a browser in both modes at desktop and phone widths, and the owner has approved it.

## Delivery

One launch, prepared on a branch with a private preview. Claude writes the English texts from cited sources. The owner reviews them and adds field experience, above all to the flight plan rules, "Is Drupal right for me?" and "Cost and team".

1. **Home page and one guide** (`/decide/drupal-cms-or-core`): the owner approves the look, the rules and the format.
2. **The 19 guides**: the owner approves the texts.
3. **The whole site**: redirects, search, weekly update, events. The owner approves, then it goes live.

French follows as a second batch: translated with AI, reviewed by the owner.

## Left to the builder

- File layout and component boundaries.
- The drawing of the ship, its parts and the launch.
- Breakpoints, spacing, timings, and the dark palette within the contrast rule.
- Wording of questions and labels, within the tone above.
