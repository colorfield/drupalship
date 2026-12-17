# Drupalship

[drupalship.org](https://www.drupalship.org) helps people decide whether Drupal suits their project, and
take their first steps with it. Built with [Astro](https://astro.build).

```sh
pnpm install
pnpm dev            # local server
pnpm test           # unit tests and checks on the guides
pnpm build          # writes dist/
pnpm test:dist      # checks on the built site
pnpm data:refresh   # versions, usage and end of life from drupal.org
```

The guides are in `src/content/guides/en`, one file each. Versions, dates and maturity come from
`src/data/drupal.json`, through components such as `<Version of="drupal" />`: do not write them in the text.

Corrections are welcome, as an issue or a pull request.
