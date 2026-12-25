# The ship in 3D — design

Date: 2026-12-25. Status: built, approved by the owner on 2026-12-25.

It replaces the drawing of the ship in the [redesign of 2026-12-17](2026-12-17-drupalship-redesign-design.md). Everything else in that document still holds: the questions, the rules, the opinions, the texts, the anti-goals.

## Request

The owner found the site good as it was, and asked for a more realistic ship in 3D, modelled in Blender, with its mechanisms, an exploded view and animation. The drop shape was free to go as long as the model stays plausible. An immersive and captivating experience comes first. Realistic means a ship that recalls science fiction films, without copying one, not realistic textures.

Everything below was decided without a discussion with the owner.

## What the visitor sees

- **A ship built around a visible core.** The core shines in the middle of three rings that turn like the movement of a watch. Everything else docks around it, as modules do around Drupal core.
- **Each need brings a real part**, which flies in and docks: dish antennas for languages, signal lights for review, arms and satellites for exchanges, containers for sales, a painted hull for pages composed visually, a robot for AI. A separate frontend sets the bow free, linked by a beam of light. The size changes the stern and adds side engines.
- **Look inside** takes the ship apart, full screen. Labels say in plain words what each part stands for, in the reading of the role. Picking a label flies to the part. The ship turns with a mouse, a finger or the arrow keys.
- **Lift off** takes the ship from the clouds to a planet that depends on the opinion.

## Constraints kept from the redesign

- The opinion is always there. The reading list appears at once: nothing waits for the animation.
- No space jargon in the labels.
- With reduced motion, each change shows its result without moving.
- Without a graphics card, or when the visitor saves data, a picture stands in for the ship and the page works the same.
- Text on the picture keeps a contrast of 4.5 or more, by day and by night.
- Nothing loads from another host.

## Approaches

1. **Films rendered in Blender**, one per state. The best light, but the needs combine freely: 128 ships for each size. Set aside.
2. **A model drawn in the page** with three.js. The visitor turns it, takes it apart and combines the parts. Chosen.
3. **three.js shapes without Blender.** Lighter, but no bevels, no baked shadows, and a ship that looks like a toy. Set aside.

## How it is built

- Blender runs without its interface, from Python scripts in `assets/ship`. The model can be rebuilt in ten seconds and reviewed like code.
- Objects carry their own instructions as custom properties: where they go when the ship is taken apart, how they dock. The page reads them, so the model and the animation stay in step.
- One material draws the whole ship. Colour, metal and light are stored in the vertices: there is no texture to load.
- The clouds are volumes rendered in Blender, kept as light from the sun and light from the sky, so that one picture serves the day and the night.
- The page loads three.js and the model after its own content.
- The pictures of the other pages are taken from the same model, by `scripts/pictures.ts`.

## Left out

- Sound.
- The name of the site on the hull. It was there at first, and the owner had it removed: its letters stood off the hull and cast a shadow on it.

The logo, the favicon, the sharing image and the look of the site came next: see [the interface](2026-12-25-interface-design.md).
