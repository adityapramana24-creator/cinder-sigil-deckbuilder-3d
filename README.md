# Cinder Sigil 3D — Roguelike Deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261211-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/adityapramana24-creator/cinder-sigil-deckbuilder-3d/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/adityapramana24-creator/cinder-sigil-deckbuilder-3d/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)

A complete, original roguelike deckbuilder rendered in **real 3D** (three.js /
WebGL, vendored locally — no network): a 3D table, nine characters extruded
in 3D from a user-approved concept sheet (flame Wisp, red Hound, horned Imp +
trident, cracked stone Golem, purple Cultist, coiled Serpent, pale Phantom,
grey Rat, armored Cinder King) — the front of each character shows the
concept art pixel-for-pixel, but the object has real thickness, casts a real
shadow, and sways in 3D — 3D card planes that lift on hover, a 3D diorama
map of rooms, and a full run that ends at the boss, The Cinder King. Bright
warm ember lighting throughout — every screenshot reads clearly even at
small size.

## Story

The last ember that keeps the world warm is dying. The Cinder King hoards
its light behind a wall of ash, and every village fire has gone cold. Climb
the mountain, forge a deck from the embers, and take the light back. The
title screen tells it in three sentences; each stage of the map gets one
story beat; all five events carry their own atmosphere; the King greets you
with one line before the final fight; victory and defeat each close the tale
(one encourages another climb — never a taunt). Every enemy has a one-line
flavor shown on its tag while selected.

## What makes it different — the Sigil Chain

**Burn. Oil. Detonate. — the only deckbuilder where every card feeds one
chain reaction.** Set things on fire (Burn), oil them so Burn hits +2, then
Detonate for 2× Burn. Sigil charges feed Sigil Burst. The chain is the
game's identity: it is named on the title screen, drawn as a legend on the
combat HUD, counted as physical Sigil tokens on the table, and Detonate is
the signature moment — the biggest flash, the biggest shake, the biggest
number on screen.

## How to play

- **Start** a run, pick a glowing node on the map, fight through 15 rooms.
- **Combat:** you have 3 energy per turn and a hand of 5. Click a card (or press
  1–9) to play it on the selected enemy; click an enemy to target it. End your
  turn with the button or Space / E. M mutes.
- **Purge (once per turn):** right-click a card, press P, or hit the PURGE
  button to discard it for +1 energy.
- **Read intents:** every enemy shows its next move (⚔ ATTACK n, 🛡 BLOCK,
  🔥 BURN, ▲ STRENGTH, ▼ WEAK) before it acts — the attack number is the
  FINAL damage that will land, with Strength/Weak/Vulnerable already baked
  in. Plan around it. Attackers also telegraph a glowing lane on the table
  and lean toward you.
- **Build the deck:** after each combat, choose 1 of 3 cards. Buy cards and
  relics at the Ember Market, rest at campfires (heal 30% or upgrade a card),
  survive 5 events.
- **Combos:** Ember → Burn. Oil Flask makes Burn hit +2. Detonate deals 2×
  Burn. Sigil Burst scales with Sigil charges. Ashen Edge hits +4 on Burning
  targets. Relics (Iron Plate, Ember Charm, Phoenix Feather…) change every run.
- **One more run:** victory and defeat both show a run summary (floor,
  cards played, biggest Detonate, relics) and a RUN AGAIN button — or press
  R. Instant restart, no reload. Your best climb (floor / biggest Detonate /
  score) is kept on the title screen. Every run shuffles the map's room
  types, the events, the shop relic, and the reward cards, so no two climbs
  play the same.

## Systems

- 31 original cards (13 attack / 12 skill / 6 power), 8 enemies + 1 boss
  (The Cinder King, 90 HP, 6-intent pattern), 8 relics, 5 events, 15-node
  branching map (room types shuffled per run), gold + shop + card removal,
  rest, victory + score + instant restart.
- Seeded deterministic RNG (seed 1337 for screenshots; `?seed=` overrides).
- WebAudio synth sound effects, no audio files. System fonts only.

## Play it

Serve this directory with any static server and open `game/index.html`
(`node serve.ts` serves it on http://localhost:8322/ for local testing).

## Tests

- `node tests/playtest-logic.mjs` — 116 checks, pure-logic (cards, combat math,
  burn, Purge, run stats, extrude shapes JSON + sprites, story text,
  randomization across seeds, map, events, determinism).
- `node tests/playtest-browser.mjs` — 45 checks, real Chromium (WebGL live, extruded
  assets load, click-through title → map → combat → reward, Purge via P,
  boss flow → victory → instant restart, defeat flow → Run Again + R key,
  all 4 screenshot modes), 45 passed, 0 failed, 0 console/page error.
- `node tests/shots.mjs` — captures the 4 screenshots (1280×720 JPEG ≤256 KiB).

## Brightness

Screenshot brightness is measured (mean / % of pixels under 30) and all four
shots pass mean ≥50: cover 83.9, map 59.8, shop 55.1, boss 81.9. Enemies are
extruded 3D characters from the approved concept sheet. See BUILD-REPORT.md
for the before/after tables.

## V2-POLISH (12 Dec 2026) — cards, arena, map matched to approved concepts

User verdict on the previous screenshots ("cards still ugly, arena empty")
led to three approved concept images (cards / arena / map) being rebuilt
into the game as closely as the tools and size caps allow:

- **Cards** — layered ornate frames in five rarity palettes (bronze, silver,
  gold, purple, fire-orange), illustrated art in the upper half (5 cut from
  the approved card concept sheet, 6 more from a generated sheet: heal,
  draw, strength, sigil, smoke, heart — 11 JPGs, 152,517 B total in
  `game/img/cards/`), glowing energy orb with the cost at top-left, name
  banner, parchment rules area, type/rarity ribbon. All 31 cards mapped to
  art + rarity. Shop/reward mini-cards use the same design in HTML/CSS.
- **Arena** — forge diorama behind every combat (and title/shop/rest/event
  backdrops): stone arch + red banners, glowing forge + anvil left, barrels
  + crates right, hanging paper lanterns, braziers, rune pillars, patterned
  rug, rocks and plants. No empty brown table in frame.
- **Map** — stepped grass terraces, glowing roads with stepping stones,
  per-type monuments (crossed swords, horned skull, market stall, campfire,
  "?" obelisk, crowned boss castle), gold start crystals, red route flags,
  pine trees, distant snow peaks.

Verification (builder-run): logic 116 passed 0 failed; browser playtest
45/0, 0 console/page errors; screenshots 1280×720, brightness mean/dark%:
cover 89.2/7.1, map 63.5/5.4, shop 65.3/16.6, boss 92.3/5.6 (all pass
mean ≥50, dark ≤65%); dossier 855,867 B (≤1.5 MB), sha256
d1de808ce668c5724176f3c0c36f59cc2028e548f91992e5a1d4fe5c57d02fba, two runs
byte-identical; game/ 1,789,619 B / 36 files; no network calls in own
source (only the existing local fetch of data/enemy-shapes.json).
A full manual click-through (title → map → combat → reward → event →
rest → elite → boss → victory, mouse card plays + keyboard) reached the
victory screen with the RUN AGAIN button visible; shop was not on that
run's path, so shop buy/leave was proven separately with real clicks
(teleport to a shop node, buy: gold 500→440, deck 12→13, leave → map,
0 errors). Perf fixes in this pass: arena group + card textures cached,
static shadow pass, screenshot-ready after 6 frames (shot 1 ready in
~9.8s fresh in SwiftShader; the browser playtest closes its main page
before the shot pages so they do not compete for CPU).
