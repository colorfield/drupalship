# Drupalship

[drupalship.org](https://www.drupalship.org) helps people decide whether Drupal suits their project, and
take their first steps with it. Built with [Astro](https://astro.build).

```sh
pnpm install
pnpm dev            # local server
pnpm test           # unit tests and checks on the guides
pnpm build          # writes dist/
pnpm test:dist      # checks on the built site
pnpm french         # no-break spaces and apostrophes of the French texts
pnpm redirects      # writes the redirects in vercel.json
pnpm data:refresh   # versions, usage and end of life from drupal.org
```

The guides are in `src/content/guides/en`, one file each. Versions, dates and maturity come from
`src/data/drupal.json`, through components such as `<Version of="drupal" />`: do not write them in the text.

A workflow refreshes that file every Monday, and publishes it when something changed and the tests pass. When a source
cannot be read, the last known value stays and the run fails. A new major version of Drupal core or Drupal CMS opens an
issue with the guides to reread.

## Two languages

English is at the root of the site and French under `/fr`, with the same addresses. English comes first: change a guide
there, then its translation in `src/content/guides/fr`. The tests compare the two, and fail when a source, a link, a
piece of code, a title or the date of the last check differs. The other texts are in `src/i18n`, side by side.

Type French with ordinary spaces and apostrophes, then run `pnpm french`.

## Former addresses

`src/redirects.ts` lists where the pages of the former sites went. After a change, run `pnpm redirects`.

## Statistics

`src/lib/plausible.ts` counts the pages seen in a [Plausible](https://plausible.io) of our own, on the real site only:
neither previews nor local servers are counted. It also counts the plans completed, and the guides opened from them.
The choices of a plan are in the address of the page, so they are taken out before anything is sent.

## The ship

The ship of the home page is a real model, built in [Blender](https://www.blender.org) by the scripts of
`assets/ship`, then drawn in the page with [three.js](https://threejs.org) by `src/ship`. Each need brings a
part of its own: `src/ship/rig.ts` moves the parts, `src/plan/places.ts` says what they stand for.

```sh
blender --background --factory-startup --python assets/ship/build.py    # 10 seconds
blender --background --factory-startup --python assets/ship/clouds.py   # a few minutes
```

The first command writes `public/ship/drupalship.glb.gz`, and `assets/ship/drupalship.blend` to open in
Blender. The second one draws the sea of clouds. Made with Blender 5.2; `build.py` also needs `npx`.

## Pictures

The pictures of the ship in `public/ship`, and the sharing image, are taken from the same model. The list is in
`scripts/pictures.ts`. Take them again when the model changes: it needs Google Chrome, and `pnpm dev` in another
terminal.

```sh
pnpm pictures           # all of them, 10 seconds
pnpm pictures og need-  # only those whose names start like this
```

`public/favicon.svg` is the source of the other icons.

## Film

A short film announces the site: 25 seconds, without sound, for LinkedIn (4 by 5) and Mastodon (16 by 9). It is made of
the same model, drawn one picture at a time in a page that only `pnpm dev` serves, at `/film`. `src/ship/film/shots.ts`
holds the shots: their camera, their words, what docks and when.

```sh
pnpm film               # everything, 5 minutes
pnpm film wide ai cms   # films two shots again, and puts the wide film back together
```

It needs Google Chrome, ffmpeg, and `pnpm dev` in another terminal. The films go to `../drupalship-promo`, with one file
for each shot in `rushes`: keep them to film a single shot again.

The clouds that the camera goes through are drawn by `assets/ship/puffs.py`, in half a minute.

## Look

`src/styles/tokens.css` holds the colours, the fonts and the sizes, by day and by night. The
[design notes](docs/superpowers/specs/2026-12-25-interface-design.md) say how to use them.

The two fonts in `src/fonts` are cut from [Fontsource](https://fontsource.org) packages with
[fontTools](https://github.com/fonttools/fonttools). Saira is a little wider than usual. Encode Sans keeps its normal
width but not its name, which its license reserves for the original.

```sh
fonttools varLib.instancer saira-latin-wdth-normal.woff2 wdth=118 wght=400:700
fonttools varLib.instancer encode-sans-latin-wdth-normal.woff2 wdth=100 wght=400:700
```

Corrections are welcome, as an issue or a pull request.
