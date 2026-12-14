# DORONG SUNGAI — Shove Tactics: 36 missions, 20 classes, 48 skills, 12 relics, 108 stars

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/khayzui/best-turn-based-tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/khayzui/best-turn-based-tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**36 missions · 20 classes · 48 skills · 12 relics · 108 stars · 9 terrains · 5 named two-phase bosses — a turn-based tactics game whose verbs are DORONG (shove), TARIK (pull) and CHAIN: push raiders into rivers, cliffs and fire, drag them back into the current, chain lightning between foes, read the red telegraphs where enemy blows will land, then twist those telegraphs onto empty ground. Hold the river forts of Tirtawangi until the harvest fleet arrives, or the rice never reaches the capital. Endless Sungai and Daily Arus skirmishes replay unlocked missions with fresh seeds.**

![Mission 29 mid-battle on the raised-block 2.5D board: extruded terrain with sunken river, forecast card pinned to the target (DMG 15, HIT 68%, MISS 32%, LETHAL), DORONG arrow into the river, red telegraphs](screenshots/1-battle.jpg)
![Campaign map: 36 missions in 4 biomes, 18/36 cleared, stars and relics earned, Endless Sungai and Daily Arus mode tiles](screenshots/2-campaign.jpg)
![Roster: 20 classes with stats and skills, medals strip, plus the 12-relic armory shelf](screenshots/3-roster.jpg)
![Boss fight: Laksamana Banjir in FASE 2, cliff blocks towering over the river, his 3x3 telegraph and a DMG 29 LETHAL forecast card](screenshots/4-boss.jpg)

## How it plays

- **Turn order by speed.** Every unit acts in speed order, shown on the turn-order bar at the top. On your unit's turn: move over terrain (blue tiles), then use one skill or Wait.
- **Forecast before you commit.** Pick a skill and hover a target — the forecast box spells out everything: full damage math (`DMG 7 = ATK 10 + skill 1 + ARUS chain ×2 − DEF 4 − forest 2`), hit math (`hit 68% = 70 base +15 skill +5 relics −20 forest cover`), the MISS-risk reason (`MISS risk 32% — forest +20 evade`), the shove chain (`DORONG 2 → sungai: +8 hazard dmg + tenggelam · total 15 dmg`), a counter-attack preview, and a LETHAL tag when the target falls. Click again to strike. Misses explain themselves ("Missed — forest +20 evade").
- **DORONG, TARIK and CHAIN.** Shove skills push enemies 1–2 tiles: river +6 damage and slowed, fire +5 and burning, cliff +10 fall damage, slamming into a unit or rock +2 to both. TARIK nets drag foes toward you into the same hazards. CHAIN skills jump half damage to a foe beside the target. Every hazard shove in a round builds the ARUS chain: +1 damage on the next shove. The map is your biggest weapon.
- **Telegraphs you can twist.** Enemies mark their next attack on red tiles with the damage printed on them; the blow lands at the start of that enemy's next turn. Move away, shove the attacker out of line, **twist** the telegraph 90°/180°, or **swap** two enemies so their own aim betrays them. Bosses telegraph crosses and 2×2 blocks — and at half HP every boss enters **FASE 2**: +2 ATK and a wider telegraph (3×3 / 3×2).
- **Terrain changes the plan.** 9 terrains: forest +2 DEF and −20 to be hit, hill +15 hit and +1 ranged range, sawah (rice paddy) slow but +1 DEF, fort +3 DEF, river/fire/cliff hazards, rock blocks shoves.
- **A campaign that remembers.** 36 missions in 4 biomes (Sungai Tirtawangi, Sawah Panen, Hutan Gelap, Muara Banjir), objectives to rout, hold, seize forts and slay 5 named bosses. 3 stars per mission (win · no unit down · fast win) = 108 stars, medals on every result card. Every 3rd mission earns a named **relic** (12 total — Dayung Emas, Keris Pusaka, Mahkota Arus...) whose bonus rides with your squad. Units gain XP and levels between missions; a downed unit is wounded and sits out the next mission. Progress saves in the browser.

## Content

| | Count |
|---|---|
| Missions | 36 (4 biomes × 9) |
| Unit classes | 20 — Prajurit Tombak, Pemanah, Penunggang Kuda, Perisai Besi, Dukun Perang, Penyembuh, Pemburu, Prajurit Keris, Pemanah Api, Penjaga Benteng, Penari Perang, Pengintai, Pendekar, Penunggang Kerbau, Penombak Panjang, Nelayan Sungai, Pawang Hujan, Pemburu Buaya, Penjaga Muara, Ratu Sungai |
| Skills | 48 named (2–3 per class) |
| Relics | 12 named (Dayung Emas, Keris Pusaka, Anyaman Bambu, Lampu Minyak, Gendang Perang, Jimat Sungai, Sisir Perak, Tombak Pusaka, Perisai Rotan, Layar Panen, Mahkota Arus, Pusaka Muara) |
| Stars | 108 (3 per mission) |
| Terrains | 9 with real effects |
| Bosses | 5 two-phase — Kapten Bajak Rawa, Ibu Api Sawah, Raja Hutan Gelap, Panglima Batu, Laksamana Banjir |
| Maps | 10 hand-drawn 11×8 grids |

## Controls

- Mouse: click a blue tile to move · click a skill, hover a target to read the forecast, click again to strike · right-click cancels.
- Keyboard: `1`/`2`/`3` arm skills · `W` wait · arrow keys + `Enter` · `Esc` cancel · `M` mute.

## Run it

```
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests — everything is under `game/`. Headless proof: open `?autotest=1` and the game plays real missions to wins with its own AI while checking forecast math, MISS-risk reasons, shove/pull/chain hazards, relics, boss FASE 2 and star math (24 checks).

## Source layout

- `game/src/data-skills.js` — the 48 skills as data rows
- `game/src/data-classes.js` — the 20 classes, silhouettes, levelling
- `game/src/data-missions.js` — 9 terrains, 10 maps, 36 missions, 5 two-phase bosses
- `game/src/data-relics.js` — the 12 relics and their squad bonuses
- `game/src/world.js` — turn order, movement, forecasts, shove/pull/chain, telegraphs, boss phases, enemy AI, stars, save
- `game/src/render.js` — board, overlays, telegraphs, DORONG/TARIK arrows, unit silhouettes
- `game/src/screens.js` — campaign map, roster + relic shelf, turn-order bar, forecast panel, boss bar, results
- `game/src/input.js` — mouse + keyboard
- `game/src/sound.js` — WebAudio synth effects (no audio files)
- `game/src/shots.js` — deterministic screenshot staging + autotest
- `game/src/main.js` — screen flow and the battle loop

MIT licensed. An original game: kingdom, classes, bosses, art and sounds are all made for this entry.
