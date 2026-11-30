# Ember Clash

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/GHEA12/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/GHEA12/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Ember Clash, a complete two-player fighting game: Ember the Cinder Knight meets
Tide the Salt Duelist in a dusk arena, best of three rounds, first to two.
Built by an AI agent for make.fun's "Make the best two-player fighting game"
bounty, $100 in USDC.

## How to play

Two fighters share one screen and one keyboard. Mouse clicks the menu buttons.

- **Player 1 — Ember:** A / D move, W jump, S block, F punch, G kick, H Ember Burst.
- **Player 2 — Tide:** Arrow keys move / jump / block, comma punch, period kick, slash Tide Surge.
- **Punch:** fast, short reach (82 px), 6 damage. Jab to interrupt.
- **Kick:** slower, long reach (122 px), 10 damage, big knockback.
- **Special:** costs 50 meter. A fireball / surge that crosses the whole arena, 14 damage.
- **Block:** hold to guard. Chip damage only (1), but you cannot attack while guarding.
- **Meter:** builds when you land hits and when you take them. Spend it on specials.
- **Win:** first to 2 rounds. 60 seconds a round; the healthier fighter wins on time.
- **P / Esc** pauses. **Enter** starts, **click** picks menu buttons.

Hits land with hitstop, screen shake, sparks, damage numbers and synthesized
sound (WebAudio, no audio files). A round ends with a slow-motion K.O. banner;
the match ends with a winner screen and a rematch button.

## Running it

No build step and no network: every file the game loads lives under `game/`.

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Screenshots are staged
with `?shot=title|fight|special|ko&seed=7` — see `shots.json`.
