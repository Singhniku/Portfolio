<div align="center">

<a href="https://singhniku.github.io/Portfolio/"><img src="docs/tour-3.webp" width="840" alt="A small 3D Nikita flying from her desk to a mountain trail with windows onto her travels, a basketball court, her projects and a pit of skill balls while the sky goes from sunrise to night"></a>

# My portfolio

Hi, I'm Nikita. This is my website, with my projects, my travels and two small games.

### [Have a look](https://singhniku.github.io/Portfolio/)

![three.js](https://img.shields.io/badge/three.js-0.187-7f9272?style=flat-square)
![GSAP](https://img.shields.io/badge/GSAP-3.15-b8606d?style=flat-square)
![Build step](https://img.shields.io/badge/build_step-none-c9a45c?style=flat-square)
![My character](https://img.shields.io/badge/my_character-made_in_Blender-6f8ea3?style=flat-square)

</div>

## What's in it

<p align="center">
<img src="docs/life-3.webp" alt="Nikita out hiking, next to three taped-up photos from her travels" width="49%">
<img src="docs/projects-3.webp" alt="Four animated project pictures around Nikita" width="49%">
<img src="docs/toolkit-3.webp" alt="A pit of basketballs, each named after a skill" width="49%">
<img src="docs/contact-3.webp" alt="Nikita waving next to an envelope" width="49%">
</p>

The little person on the page is me. Point at a hobby and she changes clothes and does it. The photos are from my travel reels, and pressing one plays the reel. Each project has a small drawing that acts it out, and every skill is a ball you can throw through the hoop.

I also hid five bows around the page. The sun, the clouds and the butterflies do something if you press them.

## Light, dark or your own

<p align="center"><img src="docs/themes-3.webp" alt="The same page by day, by moonlight, and in a custom theme with another colour" width="840"></p>

The page follows your device, so a phone set to dark gets the night version. You can change that with the sun and moon switch at the top. Custom lets you pick your own colour, one of four letterings and the text size.

## The projects

- **dspy-rag**: does tuning a prompt really help? [What I found](https://singhniku.github.io/dspy-rag/)
- **Agent Reliability Lab**: I gave three small AI models the same jobs, five times each. [How it works](https://singhniku.github.io/agent-reliability-lab/) · [Lab](https://singhniku.github.io/Portfolio/lab/) *(the lab shows sample data for now)*
- **Speech to sign**: say it, then see it signed. [Try it](https://singhniku.github.io/Portfolio/projects/speech-to-sign.html)
- **scholar-bot**: fills in job forms, then asks before sending.

## How it works

```mermaid
flowchart LR
    scroll([You scroll]) --> main["main.js<br/>which room is this?"]
    main --> sky["sky.js<br/>sunrise to night"]
    main --> her["character.js<br/>fly there, change clothes,<br/>start doing something"]
    model["model.js<br/>her Blender model"] --> her
    face["face.js<br/>face painted on canvas"] --> her
    main --> pit["pit.js<br/>ball physics"]
    main --> arcade["arcade.js<br/>two small games"]
    hover([You hover, tap or tab]) --> reveal["reveal.js<br/>show the note"]
    reveal --> her

    classDef you fill:#a9625c,color:#fff,stroke:#5b4839
    classDef file fill:#fbf4ea,color:#5b4839,stroke:#a58a74
    class scroll,hover you
    class main,sky,her,model,face,pit,arcade,reveal file
```

It works on phones held either way, and everything that opens with a mouse also opens with a tap or the keyboard. If you have reduced motion switched on, nothing moves. Without 3D support you get a still picture of her instead.

<p align="center"><img src="docs/phone-3.webp" alt="The site on a phone" width="230"></p>

## Run it

```bash
python3 -m http.server 4173 --directory .
```

Then open <http://localhost:4173>. Add `?still` to the address to see it without the motion.

<details>
<summary><b>Where things live</b></summary>

| Path | What it is |
|---|---|
| `index.html` | All the words. Edit text here |
| `css/theme.css` | The two fonts, and the sizes, gaps and corners every page uses |
| `css/style.css` | Colours at the top, then one block per room |
| `js/theme.js` | Light, dark and custom, shared by every page |
| `js/main.js` | Rooms, sky and dock. `ROOMS` is the table to edit |
| `js/character.js` | Her outfits, scenes, moves and props |
| `js/model.js`, `assets/her/` | Her 3D model, made in Blender, and its painted cloth |
| `js/face.js` | Her face, drawn live so she can blink and smile |
| `js/sky.js`, `js/arcade.js` | The sky you can press, and the two games |
| `js/reels.js` | The travel photos, and the reels that open from them |
| `assets/reels/` | The photos |
| `js/reveal.js`, `js/pit.js` | Hover notes, and the ball pit's physics |
| `lab/` | Agent Reliability Lab, with its own styles |
| `projects/` | Full pages for projects without a home of their own |
| `vendor/` | Pinned libraries |

</details>

<details>
<summary><b>Licences</b></summary>

three.js and Lenis are MIT (`vendor/LICENSE-*.txt`). GSAP uses its
[standard "no charge" licence](https://gsap.com/standard-license). The lettering comes from Google
Fonts under the SIL Open Font Licence: Mynerve and Cabin (and Source Code Pro for code), plus Caprasimo,
Literata, Shantell Sans, Lexend and Atkinson Hyperlegible Next for the custom themes. The robot in `lab/` is RobotExpressive by Tomás Laulhé, modified
by Don McCurdy (CC0).

</details>
