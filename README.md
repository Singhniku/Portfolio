<div align="center">

<a href="https://singhniku.github.io/Portfolio/"><img src="docs/tour-4.webp" width="840" alt="A small 3D Nikita flying from her desk to a mountain trail with photos from her travels, a basketball court, her projects and a pit of skill balls while the sky goes from sunrise to night"></a>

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
<img src="docs/life-4.webp" alt="Nikita out hiking, next to three taped-up photos from her travels" width="49%">
<img src="docs/projects-4.webp" alt="Four animated project pictures around Nikita" width="49%">
<img src="docs/toolkit-4.webp" alt="A pit of basketballs, each named after a skill" width="49%">
<img src="docs/contact-4.webp" alt="Nikita waving next to an envelope" width="49%">
</p>

The little person on the page is me. Point at a hobby and she changes clothes and does it. The photos are from my travel reels, and pressing one plays the reel. Each project has a small drawing that acts it out, and every skill is a ball you can throw through the hoop.

I also hid five bows around the page. The sun, the clouds and the butterflies do something if you press them.

## Light, dark or your own

<p align="center"><img src="docs/themes-4.webp" alt="The same page by day, by moonlight, and in a custom theme with another color" width="840"></p>

The page follows your device, so a phone set to dark gets the night version. You can change that with the sun and moon switch at the top. Custom lets you pick your own color and text size.

## The projects

<p align="center"><img src="docs/pages-1.webp" alt="Four project pages: three small robots answer a question while an owl marks them, robots answer the phone, a woman signs the word doctor, and a toy train waits at a red signal" width="840"></p>

- dspy-rag: I let tools rewrite my prompts, then checked whether the answers got better. [Try it and see what I found](https://singhniku.github.io/dspy-rag/)
- Agent Reliability Lab: I gave three small AI models the same jobs, five times each. [Read how it works](https://singhniku.github.io/agent-reliability-lab/), or [watch the 1,395 real calls](https://singhniku.github.io/Portfolio/lab/)
- Speech to sign: you type or say a sentence, and it answers with one video in American Sign Language. [Try it](https://singhniku.github.io/Portfolio/projects/speech-to-sign.html)
- scholar-bot: it fills in job application forms and asks a person before sending them. [See it work](https://singhniku.github.io/Portfolio/projects/scholar-bot.html)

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

It works on phones held either way, and everything that opens with a mouse also opens with a tap or the keyboard. If you have reduced motion switched on, nothing moves. Without 3D support, you get a still picture of her instead.

<p align="center"><img src="docs/phone-4.webp" alt="The site on a phone" width="230"></p>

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
| `css/theme.css` | The font, the text sizes, the gap and the corners every page uses |
| `css/style.css` | Colors at the top, then one block per room |
| `js/theme.js` | Light, dark and custom, shared by every page |
| `js/main.js` | Rooms, sky and dock. `ROOMS` is the table to edit |
| `js/character.js` | Her outfits, scenes, moves and props |
| `js/model.js`, `assets/her/` | Her 3D model, made in Blender, and its painted cloth |
| `js/face.js` | Her face, drawn live so she can blink and smile |
| `js/sky.js`, `js/arcade.js` | The sky you can press, and the two games |
| `js/reels.js` | The travel photos, and the reels that open from them |
| `assets/reels/` | The photos |
| `js/reveal.js`, `js/pit.js` | Hover notes, and the ball pit's physics |
| `lab/` | Agent Reliability Lab, where you can watch the real calls |
| `projects/` | Full pages for speech to sign and scholar-bot, and the kit that every project page shares |
| `vendor/` | Pinned libraries |

</details>

<details>
<summary><b>Licenses</b></summary>

three.js and Lenis are MIT (`vendor/LICENSE-*.txt`). GSAP uses its
[standard "no charge" license](https://gsap.com/standard-license). The font is Cabin, from Google
Fonts, under the SIL Open Font License. The sign videos in
`projects/media/signs/` come from [ASL Signbank](https://aslsignbank.com) (Hochgesang, Crasborn and
Lillo-Martin) under CC BY-NC-SA 4.0, and so do the small pictures of them in `projects/sign/posters/`.

</details>
