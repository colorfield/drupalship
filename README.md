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

`public/ship/ship.webp` is a picture of the ship for browsers that cannot draw it. Take a new one when the
model changes.

Corrections are welcome, as an issue or a pull request.
