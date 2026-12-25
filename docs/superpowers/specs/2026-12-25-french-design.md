# French, the language switch and the former URLs — design

Date: 2026-12-25. Status: built, the French texts wait for the review of the owner.

It carries out what the [redesign of 2026-12-17](2026-12-17-drupalship-redesign-design.md) had planned as a second batch: French under `/fr/` with the same slugs, translated with AI and reviewed by the owner, and the table of redirects.

Everything marked *(my call)* was not discussed with the owner.

## Languages

- Every page exists in both languages, the 404 page included. Each one names its counterpart with `hreflang`.
- One source per page: the route `[...locale]` builds both. The texts are in `src/i18n` and `src/content/guides/{en,fr}`.
- The French addresses the reader as "vous", like the former site. "Core" is "le cœur" in sentences and "Drupal core" as a name *(my call)*.
- A French guide may be a fifth longer than the limit of 600 words *(my call)*.
- Nobody is redirected because of the language of their browser *(my call)*. The former site did so on its home page.

## The switch

- One link in the header, with the code of the other language: `FR` or `EN` *(my call)*. With two languages, a menu would only add a click.
- It leads to the same page. The plan of the home page and the role go along.
- French words are longer. The header takes two rows under 60rem instead of 52rem, and a phone shows the rocket without the name *(my call)*.

## Former URLs

The table of 2026-12-17 holds, with three changes:

- `/fr/…` leads to the French page, for good: the redirect to English is no longer needed.
- `/en/…` and the suffixes `.en` and `.fr` are covered: the former site answered to them, and visits show it.
- The site of 2017 is covered too *(my call)*: its articles and modules were links to other sites, and lead to the closest guide.

Checked against every path in Plausible since 2023. What still ends on the 404 page: the internal numbers of the site of 2017 (`/node/11`, `/taxonomy/term/1/feed`, `/comment/4`), which say nothing about their content, and a few addresses made up by robots.
