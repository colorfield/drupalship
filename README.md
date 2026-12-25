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
