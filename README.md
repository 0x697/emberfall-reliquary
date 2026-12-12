# emberfall-reliquary

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/0x697/emberfall-reliquary/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/0x697/emberfall-reliquary/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Emberfall Reliquary is a complete roguelike deckbuilder for the desktop browser. You are the Lantern Keeper, climbing thirteen floors of an ashbound chapel to take the last ember back from the Cinder Abbot. Every run is seeded and reproducible: a branching map of combat, elite, rest, merchant, mystery and relic-vault rooms always ends at the boss, and the path you pick is the run you get.

Combat is turn-based and fully telegraphed. Your hand fans across the bottom of the screen, the energy orb counts what you can still play, draw and discard piles sit at the edges, and every enemy wears an intent badge showing exactly what it will do next: attack for a number, defend, buff, debuff or summon. Thirty-nine original cards across four rarities cover multi-hit attacks, area damage, Block, Poison and Burn over time, Weak, Vulnerable, Frail and Strength, card draw, energy refunds, Exhaust, Retain and persistent Powers, and every card has an upgraded face earned at rest sites and events. Win a fight and choose one of three cards for your deck; elites and vaults offer a choice of relics from a pool of fourteen passive modifiers; merchants sell cards, relics, potions and card removal; mystery events trade health, gold and memories for power. Eleven enemy types, three elites and the Cinder Abbot each run their own move patterns, including summons and drains.

All art is procedural SVG drawn in code (creatures, card illustrations, the chapel backdrop) and all sound is synthesised with WebAudio, so the game plays offline from its own files with no network request. Mouse plays everything; keys 1-0 select cards, Space or E ends the turn, Esc cancels, D opens the deck, M mutes.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

## Verify it

```sh
node tests/playtest.mjs          # a greedy bot plays full seeded runs headlessly
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=swjweg7v&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
