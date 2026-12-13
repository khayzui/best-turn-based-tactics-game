# DORONG SUNGAI — Shove Tactics: 24 missions, 16 classes, 32 skills, 72 stars

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/khayzui/best-turn-based-tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/khayzui/best-turn-based-tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**24 missions · 16 classes · 32 skills · 72 stars · 9 terrains · 4 named bosses — a turn-based tactics game whose one verb is DORONG (shove): push raiders into rivers, cliffs and fire, read the red telegraphs where enemy blows will land, then twist those telegraphs onto empty ground. Hold the river forts of Tirtawangi until the harvest fleet arrives, or the rice never reaches the capital.**

![Mid-battle on Mission 9: forecast math, shove arrow into the river, red telegraphs](screenshots/1-battle.jpg)
![Campaign map: 24 missions in 4 regions, stars earned](screenshots/2-campaign.jpg)
![Roster: 16 classes with stats and skills](screenshots/3-roster.jpg)
![Boss fight: Panglima Batu and his wide telegraph](screenshots/4-boss.jpg)

## How it plays

- **Turn order by speed.** Every unit acts in speed order, shown on the turn-order bar at the top. On your unit's turn: move over terrain (blue tiles), then use one skill or Wait.
- **Forecast before you commit.** Pick a skill and hover a target — the forecast box spells out the math: `6 dmg → LETHAL · hit 85% = 70 base +15 skill +15 hill −20 forest cover`, plus where a shove would send the target and what the hazard adds. Click again to strike. Misses explain themselves ("Missed — forest cover −20%").
- **DORONG (shove) is the signature mechanic.** Shove skills push enemies 1–2 tiles. River +6 damage and slowed, fire +5 and burning, cliff +10 fall damage, slamming into a unit or rock +2 to both. The map is your biggest weapon.
- **Telegraphs you can twist.** Enemies mark their next attack on red tiles with the damage printed on them; the blow lands at the start of that enemy's next turn. Move away, shove the attacker out of line, **twist** the telegraph 90°/180°, or **swap** two enemies so their own aim betrays them. Bosses telegraph crosses and 2×2 blocks.
- **Terrain changes the plan.** 9 terrains: forest +2 DEF and −20 to be hit, hill +15 hit and +1 ranged range, sawah (rice paddy) slow but +1 DEF, fort +3 DEF, river/fire/cliff hazards, rock blocks shoves.
- **A campaign that remembers.** 24 missions in 4 regions (Sungai Tirtawangi, Sawah Panen, Hutan Gelap, Benteng Gunung), objectives to rout, hold, seize forts and slay 4 named bosses. 3 stars per mission (win · no unit down · fast win) = 72 stars, medals on every result card. Units gain XP and levels between missions; a downed unit is wounded and sits out the next mission. Progress saves in the browser.

## Content

| | Count |
|---|---|
| Missions | 24 (4 regions × 6) |
| Unit classes | 16 — Prajurit Tombak, Pemanah, Penunggang Kuda, Perisai Besi, Dukun Perang, Penyembuh, Pemburu, Prajurit Keris, Pemanah Api, Penjaga Benteng, Penari Perang, Pengintai, Pendekar, Penunggang Kerbau, Penombak Panjang, Ratu Sungai |
| Skills | 32 named (2 per class) |
| Stars | 72 (3 per mission) |
| Terrains | 9 with real effects |
| Bosses | 4 — Kapten Bajak Rawa, Ibu Api Sawah, Raja Hutan Gelap, Panglima Batu |
| Maps | 8 hand-drawn 11×8 grids |

## Controls

- Mouse: click a blue tile to move · click a skill, hover a target to read the forecast, click again to strike · right-click cancels.
- Keyboard: `1`/`2` arm skills · `W` wait · arrow keys + `Enter` · `Esc` cancel · `M` mute.

## Run it

```
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests — everything is under `game/`. Headless proof: open `?autotest=1` and the game plays Mission 1 to a win with its own AI while checking forecast, shove-hazard and star math.

## Source layout

- `game/src/data-skills.js` — the 32 skills as data rows
- `game/src/data-classes.js` — the 16 classes, silhouettes, levelling
- `game/src/data-missions.js` — 9 terrains, 8 maps, 24 missions, 4 bosses
- `game/src/world.js` — turn order, movement, forecasts, shove, telegraphs, enemy AI, stars, save
- `game/src/render.js` — board, overlays, telegraphs, unit silhouettes
- `game/src/screens.js` — campaign map, roster, turn-order bar, forecast panel, results
- `game/src/input.js` — mouse + keyboard
- `game/src/sound.js` — WebAudio synth effects (no audio files)
- `game/src/shots.js` — deterministic screenshot staging + autotest
- `game/src/main.js` — screen flow and the battle loop

MIT licensed. An original game: kingdom, classes, bosses, art and sounds are all made for this entry.
