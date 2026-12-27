<div align="center">

<a href="https://singhniku.github.io/Portfolio/"><img src="docs/tour-2.webp" width="840" alt="A small 3D Nikita flying from her desk to a mountain trail with windows onto her travels, a basketball court, her projects and a pit of skill balls while the sky goes from sunrise to night, all in soft white, oat, sage and blue"></a>

# Nikita Singh's portfolio

**One day, scrolled through. Hover over anything to find out what it is.**

### [Open the live site →](https://singhniku.github.io/Portfolio/)

![three.js](https://img.shields.io/badge/three.js-0.187-7f9272?style=flat-square)
![GSAP](https://img.shields.io/badge/GSAP-3.15-b8606d?style=flat-square)
![Build step](https://img.shields.io/badge/build_step-none-c9a45c?style=flat-square)
![My character](https://img.shields.io/badge/my_character-made_in_Blender-6f8ea3?style=flat-square)

</div>

## The rooms

| | |
|:---:|:---:|
| <img src="docs/life-2.webp" alt="Nikita out hiking, next to three windows with pictures from her travels" width="410"><br>**Off the clock**<br>Point at something and she changes clothes and does it. Scroll through the travel windows and press one to watch the reel | <img src="docs/projects-2.webp" alt="Four animated project pictures around Nikita" width="410"><br>**Things I've built**<br>Little machines that act out each project |
| <img src="docs/toolkit-2.webp" alt="A pit of basketballs, each named after a skill" width="410"><br>**Toolkit**<br>Every skill is a ball. The hoop works | <img src="docs/contact-2.webp" alt="Nikita waving next to an envelope" width="410"><br>**Say hi**<br>An envelope with the ways to write |

There are also two small games, five bows hidden around the page, and a sky you can press: try the sun, the clouds and the butterflies.

## The projects

| Project | In a few words | Open |
|---|---|---|
| **dspy-rag** | Who grades the grader? | [Story](https://singhniku.github.io/dspy-rag/) · [Code](https://github.com/Singhniku/dspy-rag) |
| **Agent Reliability Lab** | Does it work twice? | [Lab](https://singhniku.github.io/Portfolio/lab/) · [How it works](https://singhniku.github.io/Portfolio/lab/guide.html) *(sample data for now)* |
| **Speech to sign** | From voice to hands | [Demo](https://singhniku.github.io/Portfolio/projects/speech-to-sign.html) |
| **scholar-bot** | Applies, but asks first | [Code](https://github.com/Singhniku/scholar-bot) |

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

<table>
<tr>
<td width="230"><img src="docs/phone-2.webp" alt="The site on a phone" width="210"></td>
<td>

**Made for everyone, not just a mouse**

- Every note also opens by tap and by keyboard, and Escape closes it.
- With reduced motion switched on, everything holds still.
- No 3D support? A still picture of her steps in.
- It stops drawing when the tab is hidden, and lowers its own sharpness on slower machines.

</td>
</tr>
</table>

## Run it

```bash
python3 -m http.server 4173 --directory .
```

Then open <http://localhost:4173>. Add `?still` to the address to see the reduced-motion version.

<details>
<summary><b>Where things live</b></summary>

| Path | What it is |
|---|---|
| `index.html` | All the words. Edit text here |
| `css/style.css` | Colours at the top, then one block per room |
| `js/main.js` | Rooms, sky and dock. `ROOMS` is the table to edit |
| `js/character.js` | Her outfits, scenes, moves and props |
| `js/model.js`, `assets/her/` | Her 3D model, made in Blender, and its painted cloth |
| `js/face.js` | Her face, drawn live so she can blink and smile |
| `js/sky.js`, `js/arcade.js` | The sky you can press, and the two games |
| `js/reels.js` | The travel windows, and the reels that open from them |
| `assets/reels/` | The pictures in those windows |
| `js/reveal.js`, `js/pit.js` | Hover notes, and the ball pit's physics |
| `lab/` | Agent Reliability Lab, with its own styles |
| `projects/` | Full pages for projects without a home of their own |
| `vendor/` | Pinned libraries |

</details>

<details>
<summary><b>Licences</b></summary>

three.js and Lenis are MIT (`vendor/LICENSE-*.txt`). GSAP uses its
[standard "no charge" licence](https://gsap.com/standard-license). Fredoka and Figtree come from Google
Fonts under the SIL Open Font Licence. The robot in `lab/` is RobotExpressive by Tomás Laulhé, modified
by Don McCurdy (CC0).

</details>
