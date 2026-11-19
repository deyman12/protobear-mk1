# Arcade games guide

Five fully offline sims live in the **// 04 — TRAINING SIMS** sector. Everything runs in
your browser on a Canvas 2D engine — no downloads, no accounts, no network. High scores
persist per browser via `localStorage`.

All games share conventions:

- **P** (or the PAUSE button) freezes a run; nothing decays while held. **ESC pauses**
an  active run and **ESC again exits** — the second press is the confirmation.
- Leaving the tab pauses automatically; returning never costs a run.
- Click/tap to dismiss game-over screens and restart.
- Difficulty ramps internally over time unless a game offers explicit levels.
- Every sim is playable with the keyboard alone. FIREWALL ROUTING uses **arrows** to
  move the tile cursor and **Space/Enter** to rotate.

## Mastery ladder

Each sim tracks completed runs and the best score, and pays XP once per mastery tier.
Both time and skill are required: five runs with no medal does not make you adept.

| Tier | Requirement | XP |
|---|---|---|
| CLEARED | 1 completed run | 60 |
| ADEPT | 5 runs **and** a bronze medal or better | 150 |
| ELITE | 15 runs **and** a silver medal or better | 400 |

Progress shows as three pips on each cabinet (`MK ▮▮▯`) and in the Sentinel Archive's
service record. Reaching ELITE in any sim unlocks the ELITE OPERATOR commendation.

Scores, XP and mastery are stored in this browser's `localStorage`. They are yours —
they are not signed, ranked or cheat-proof, and the site never claims otherwise. Clearing
site data resets the operative.

## Reading the manual

The **Field Manual** app carries twelve dossiers on the Grid, the sentinels, the sectors,
the hostiles and these five protocols. Opening a dossier for the first time pays 10 XP;
reading all twelve unlocks ARCHIVIST. It is in the OS dock and on the scroll page.

---

## PACKET STORM

- **Genre:** arcade defense / target interception
- **Premise:** hostile packets converge on your datacore. You are the perimeter.

**Know your target** — three silhouettes, readable at a glance: **standard** packets are
glitchy rhombuses with a pulsing data core, **fast** packets are darts that fly nose-first
with a flickering thruster, and **tanks** are armored hexagons with plating and HP pips.
Kills detonate with a shockwave ring; the turret flashes on every shot and sparks where
the beam connects.

**Objective** — destroy packets before they touch the core. The core has 100 HP; the run
ends when it reaches zero.

**Controls** — aim with the mouse (or finger); **hold** to auto-fire tracer beams from the
core turret (150 ms cadence). Beams hit the first packet on their ray.

**Mechanics**

- Packets spawn from the top and upper side edges and home toward the core with a wobbling
  drift. Three types: **standard** (red, 1 HP), **fast** (amber, small, quicker), and
  **tank** (deep red, 2 HP, slower, hits hard).
- Waves: each wave spawns `5 + 3 × wave` packets with shortening gaps; clearing a wave
  pays `25 × wave` bonus points; a 2-second breather announces the next wave.
- Packets that reach the core deal 5–16 damage, shake the screen and reset your combo.

**Scoring** — kills pay the packet's base value (10 / 15 / 30) multiplied by your **combo**.
Chaining kills within 1.6 s raises the combo (up to ×8); taking core damage resets it.

**Losing** — core HP reaches 0 ("CORE BREACHED"). Click/tap to redeploy.

**Tips** — lead your target: beams are instant but packets drift sideways. Hold fire and
sweep the ray through a cluster rather than clicking single shots. Tanks need two hits —
tag them early.

---

## GRIDRUNNER

- **Genre:** one-touch hover-dodger
- **Premise:** pilot the MK1 recon jet down the neon grid at full burn.

**Objective** — survive as long as possible. Distance is the score.

**Know your target** — firewall gates carry hazard chevrons on both faces; when the jet
goes down it breaks into a glowing debris burst with shockwaves before the re-run prompt.

**Controls** — **tap / click / Space / ↑ / W** to bank upward (each press is a thrust
impulse). **Holding** input re-fires the impulse for sustained thrust, so both tap-rhythm
and hold styles work. Release and gravity takes over.

**Mechanics**

- Firewall gates (amber walls with a gap) scroll toward you; the gap shrinks as you go
  faster. Passing a gate pays 10.
- Cyan **data shards** float in the gaps — each is worth 25.
- Red **mines** bob in the lane between gates. Touching a gate, mine, the floor or the
  ceiling destroys the jet.
- Speed starts at pace and climbs continuously with distance (195 → 520 px/s).

**Scoring** — `distance + shards × 25 + gates × 10`.

**Losing** — any collision ("JET DOWN"). Click/tap to re-run.

**Tips** — short rhythmic taps hold an altitude line better than long holds. Save a
double-tap in reserve for mine clusters; shards are placed where the gap is — read the gap
before committing.

---

## PURGE PROTOCOL

- **Genre:** typing defense
- **Premise:** hostile payloads crawl toward your shield. Type them out of existence.

**Objective** — purge payloads before any of them crosses the shield line. The shield
survives 3 breaches.

**Controls** — your keyboard. The **first keystroke** locks the nearest word whose next
letter matches; subsequent correct letters strip it. Wrong keys break your combo (and the
word flashes red). On mobile, tap the input field at the bottom to summon the keyboard.
Press any non-number key or click to jack in.

**Difficulty levels** (selected on the title screen with **1 / 2 / 3** or by clicking the
boxes; your choice persists). Each level also ships a different pool of unique payload
signatures — 256, 512 or 1024 — so higher levels throw longer, stranger words at you:

| Level | Word speed | Spawn rate |
|-------|-----------|------------|
| 1 — CALM | ×0.65 | slower | 256 unique signatures |
| 2 — STANDARD | ×1.0 | baseline | 512 unique signatures |
| 3 — OVERCLOCK | ×1.5 | faster | 1024 unique signatures |

**Mechanics**

- Payloads spawn on lanes from the right and accelerate over time (more words, more
  speed, up to 5 concurrent).
- Purging a word scatters its letters as particles and pays `length × 10 × combo`.
- Each purged word raises the combo (up to ×9); miskeys and shield hits reset it.
- A breach costs one integrity pip, red-flashes the screen and resets the combo.

**Scoring / stats** — the game-over screen shows score, **WPM** (correct characters ÷ 5
per minute) and **accuracy** (correct ÷ total keystrokes).

**Losing** — third breach ("SHIELD COLLAPSED"). Click/tap to re-engage.

**Tips** — lock the word closest to the shield first; the bracket shows your target.
Accuracy beats speed: one miskey costs your whole multiplier.

---

## VOID SWEEPER

- **Genre:** horizontal shooter (full arcade build)
- **Premise:** ten hostile archetypes and their bosses are sweeping in from the east.
  Sweep them back.

**Objective** — survive and score. Your hull takes 3 hits (the AEGIS pickup absorbs one).

**Controls** — the jet follows your **pointer** (or **WASD / arrows**) with smoothing;
**hold** pointer / **Space** to fire. Works fully on touch.

**Enemies — ten archetypes**, unlocked wave by wave, each with its own sprite, movement
and fire pattern (full stats scale with wave):

| Enemy | Behavior |
|-------|----------|
| SIGNAL DRONE | weaves on a sine wave, single bolts |
| TALON DIVER | homes in on your altitude |
| WEAVER | fast sine weave, 3-way spread |
| IRON HUSK | slow zigzag, 4 HP, aimed shots |
| SPLITTER | drifts; splits into two divers on death |
| ORBITER | shadows your altitude, radial burst on death |
| NULLSNIPER | holds position, telegraphs, fires a fast bolt |
| RIGHOOK | arms, then dashes straight at you |
| BULWARK | 8 HP wall, slow heavy orbs |
| PHANTOM | flickers invulnerable on a cycle |

**Bosses — every fifth wave.** BROODKEEPER (fan barrage + spawns drones) and
SIEGEBREAKER (telegraphed lance columns aimed at your position + escorts), with HP bars
and escalating health per cycle.

**Pickups — ten distinct glyphs**, each a different effect: TRI-SHOT (3-way fire),
OVERDRIVE (double fire rate), LANCE (piercing beam), SEEKER (homing bolts), SENTRIES
(two orbiting damage drones), TRACTOR (cells drift to you), TAR PIT (enemies slow), AEGIS
(absorbs one hit), FIELD KIT (+1 hull), PURGE CHARGE (damages everything on screen).
Weapon mods occupy one slot — a new mod replaces the old one; support effects run on
their own timers.

**Scoring** — kill points scale with wave, plus 40 per pickup and large boss bonuses.

**Losing** — third hull hit ("JET LOST"). Click/tap to re-scramble.

**Tips** — read the glyph before grabbing a cell (TAR PIT helps, but it slows you too).
Save PURGE CHARGE for a boss wave. LANCE melts slow walls like BULWARK — hold the beam
and sweep the column.

## FIREWALL ROUTING

- **Genre:** puzzle defense (tile rotation)
- **Premise:** the Grid's routing matrix is scrambled. Reconnect it before the rot wins.

**Objective** — energize all **three servers** (right side) by connecting them to the
**core** (left hexagon) through the pipe matrix.

**Controls** — **click / tap a tile** to rotate it 90° clockwise. That's the whole verb.

**Mechanics**

- The 7×5 board is generated by carving valid routes from the core to every server, then
  scrambling tile rotations — a solution always exists.
- Data flows the instant a connection is valid: connected pipes glow cyan with flowing
  dashes; energized servers light up (you get a chime when one connects).
- A **corruption timer** drains constantly. When all three servers are online you bank
  `150 × level + remaining-seconds × 10`, and the next level scrambles harder with less
  time (56 s at level 1, four seconds less per level, floor 30 s).

**Scoring** — level clear bonuses; the game-over screen reports the deepest level.

**Losing** — the timer empties ("PERIMETER COLLAPSED"). Click/tap to rebuild.

**Tips** — trace from the servers backwards; elbows only connect on two sides, tees on
three. A tile that looks connected but isn't glowing is facing the wrong way. Leave tees
for last — they solve three-way junctions.

---

## What is planned but not implemented

- Online leaderboards (the project is offline-first; scores are local to your browser).
- Gamepad support.

Feature requests are welcome — see [Development](development.md) for how to build a game
into the existing engine.

---

## Arcade sound & music

Every sim ships its **own procedural music stem** — a 16-step sequencer pattern with a
distinct key, tempo and feel per game (techno pulse for PACKET STORM, pentatonic sprint
for GRIDRUNNER, tense minimal for PURGE PROTOCOL, dark ostinato for VOID SWEEPER, calm
puzzle pad for FIREWALL ROUTING). Music starts with the sim and stops on exit. It can be
toggled independently of SFX with the **[MUS ON/OFF]** control in the nav (preference
persists); the master **[SND ON/OFF]** still silences everything. Boss waves announce
with a dedicated industrial hit; new records and completed missions play a victory
fanfare.

---

## Missions, XP & clearance

The **MISSION BRIEFING** panel in the arcade connects the world to the sims: an active
mission names a sim, an objective (a metric threshold, e.g. `PURGED ≥ 60`) and an XP
reward. Finishing a run evaluates the objective from the sim's structured metrics —
cleared missions pay XP **once per mission id**.

Score itself earns XP too: each sim's **best run per session** converts at 10 score →
1 XP (capped at 300 per improvement), so replaying the same score pays nothing.

XP builds **clearance levels** (persisted). The Archive's **SERVICE RECORD** panel shows
your clearance bar, per-sim medals, commendation roster, and a **SERVICE CARD** button
that renders your operative card locally (downloadable PNG).

## Daily directive

Every UTC day the arcade posts one deterministic **DAILY DIRECTIVE** — a seeded pick of
sim + objective tier (RECON / ASSAULT / NIGHTMARE) worth 60/90/130 XP. Every browser
sees the same directive for the same date (the challenge is a pure function of the UTC
date; no backend, no rankings — your completion is local). Clearing it pays XP **once
per UTC day**; the strip shows the time to the 00:00 UTC reset.

## Medals & the hostile index

- **Commendations** — real-action achievements (boot, launch, mission clear, daily
  clear, 6 bestiary signatures, sentinel inspect, theme change, return visit). Earned
  and unearned are both inspectable in the SERVICE RECORD roster.
- **Medals** — each sim awards BRONZE / SILVER / GOLD from your persisted best score;
  thresholds and next-tier hints are shown in the SERVICE RECORD.
- **HOSTILE INDEX** — VOID SWEEPER kills feed the bestiary: the first confirmed kill of
  each of the 12 signatures (10 archetypes + 2 bosses) unlocks its intel card (sprite,
  pattern, HP/score) in the Archive. Undiscovered entries read SIGNAL LOST.

---

## Achievements

The Grid keeps score beyond the sims. Completing real actions unlocks
**secure-channel commendations** (bottom-right toast, with a chirp):

| Commendation | How to earn it |
|--------------|----------------|
| OPERATIVE ONLINE | Complete a cold boot |
| SIM OPERATOR | Launch any training sim |
| MISSION CLEAR | Complete the active mission |
| DAILY OPERATIVE | Clear the daily directive |
| XENOLOGIST | Catalog 6 hostile signatures |
| SENTINEL SCHOLAR | Inspect a guardian variant in the Archive |
| WORLD WALKER | Change the sector theme |
| REGULAR | Return to the Grid in a later session |

Earned commendations persist per browser (like high scores).
