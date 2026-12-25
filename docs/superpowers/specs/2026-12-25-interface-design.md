# The interface around the ship — design

Date: 2026-12-25. Status: built, approved by the owner on 2026-12-25 with a few remarks, applied since.

It replaces the "Visual system" of the [redesign of 2026-12-17](2026-12-17-drupalship-redesign-design.md), and gives the [ship in 3D](2026-12-25-ship-3d-design.md) a site to match. The questions, the rules, the opinions, the texts and the anti-goals do not change.

## Request

Once the ship was there, the owner asked for:

- a sharing image that shows the ship and a planet, with the former logo;
- a favicon without its blue background, in one colour that works on dark and on light;
- another design, since the one in place looked dated next to the ship. The choice was left open.

Everything below was decided without a discussion with the owner. No other site was studied: the direction comes from the ship.

The remarks of the owner on the first version:

- the underlines weigh the pages down: a change of colour under the pointer is enough;
- the choices side by side have double borders: they should form one group, round at both ends;
- on the home page, the texts pass under the opinion while one scrolls. A header of glass that stays at the top would be welcome.

And on the second:

- all the type looks alike: the titles should stand out, in a pale blue on dark and in a deep blue on light.

And later:

- the label "in your plan", beside some guides of the home page, makes one think of a pricing plan. It is gone.

## Idea

**The page is made of the same matter as the ship.** By day, the painted hull: white panels, thin seams, blue paint. By night, its dark deck and lit windows. Every page starts in the sky where the ship flies.

## What the visitor sees

- **Home.** It works like the page where one configures a car: the ship is large, on the left, under the title. The opinion is at its feet, the options are on the right. On a laptop, all of this fits in the first screen.
- **Options.** Each one shows the part that it adds to the ship: grey, then painted and lit once chosen. What the plan brings is told again below, with the same pictures.
- **Sections and guides.** Each section has its own view of the ship. The guides keep a narrow column of text on a plain background, for reading.
- **"How does Drupal fit together?"** The ship taken apart, with a number for each part of Drupal.
- **About and 404.** Both take place at night, near the planet or with the robot on its own.

## Rules

| Element | Rule |
|---|---|
| Blue | What is chosen, and every title: deep by day, pale in the dark. A title that is a link keeps the colour of the text, like the other links |
| Links | Never underlined. The text takes the colour of links under the pointer: blue by day, by night the cyan of the ship's core. Among words, it has that colour from the start and more weight |
| Arrow | On a link that nothing else gives away: up to another site, or ahead in this one |
| Choices side by side | One outline, round at both ends, filled where the choice is |
| Header | It stays at the top, as a pane of glass that comes with the scroll. On a phone, only the menu stays |
| Yellow | What is lit: a ticked box, a number |
| Orange | The focus, and the one button that leads on |
| Stripes | The livery of the ship, on the corner of one dark panel per page |
| Panels | A thin seam and one corner cut off. No shadow |
| Titles, buttons | Saira, a little wider than usual |
| Text | Encode Sans, at its normal width |
| Code | Spline Sans Mono |
| Pictures | Only the ship, always taken from the model |

`src/styles/tokens.css` holds the values. The space theme stays in the pictures: menus, labels and buttons keep plain words, "Lift off" aside.

B612 Mono, drawn for the screens of Airbus cockpits, was the first choice for code. It was set aside because `config:import` read as two words.

## Approaches

1. **A cockpit at night**: dark screens and glowing lines everywhere. Immersive, but tiring for 19 guides made to be read, and a cliché. Set aside.
2. **The former layout with new colours.** Quick, but the ship would stay a picture in the middle of an ordinary page. Set aside.
3. **The hull.** Chosen: bright enough to read, and the ship and the page look like one object.

## Constraints kept

- Text has a contrast of 4.5 or more, on pictures too, by day and by night.
- The page works from 320 pixels wide, with a keyboard, with reduced motion, without a graphics card, and without scripts.
- What stays in place while one scrolls never hides the focus, and stops before the next part of the page. In a low window, such as a phone on its side, nothing stays.
- The opinion, what to expect and what the visitor gets are always there. Only the reading list waits for "Lift off".
- Nothing loads from another host. A picture loads once it comes near.

## Logo, favicon and sharing image

- The logo is the former one, the rocket drawn in lines.
- The favicon is the same rocket, in the blue `#1a90ff`, on a transparent background.
- The sharing image shows the ship on its way to a planet, signed with the logo.
