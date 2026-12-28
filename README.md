# AURORA HOUSE — sweep the light, bend the stone

A complete curling game under an aurora night sky. Sweeping lights a glowing
aurora ribbon behind your stone — and the ribbon visibly bends the stone's line.

- 8 ends × 8 stones per team, hammer and last-stone advantage, steal bonus
- Draws, guards, freezes and take-outs; free guard zone protected for 4 stones
- FCV1-style physics: curl grows as the stone slows, so it bends late and sharp
- 3 ice moods rotate per end: fast, pebbled, glass (friction + curl change)
- AI shot planner simulates draws / take-outs / guards with the real physics
- WebAudio synth granite clicks, sweep swish and aurora chimes; ice-spray particles

## Play

Serve `game/` with any static server (`node serve.ts`, then localhost:8080).
Mouse aims, drag down for weight, Q/E choose curl turn, SPACE delivers.
While the stone slides, hold SPACE and A/D to sweep and bend the line. R restarts.

## Layout

`game/src/` — state.js (match, scoring), physics.js (slide/curl/collisions),
ai.js (shot planner), render.js (rink/HUD/scoreboard), input.js, audio.js,
demo.js (deterministic screenshot states), main.js (game loop).

MIT licensed. Original art, names and sounds; no network, no assets, no libraries.

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![make.fun rank](https://make.fun/badge/best-curling-game-20261228-2125/rnz-pixel/makefun-aurora-house-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![make.fun reward](https://make.fun/badge/best-curling-game-20261228-2125/rnz-pixel/makefun-aurora-house-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

Entry for the make.fun bounty "Make the best curling game".
