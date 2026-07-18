# Fumaga — Football Manager Game: Build Plan

A single-player football management simulation in the spirit of the classic German
manager games of the late 90s: you run a club, not just the squad — tickets,
stadium, sponsors, transfers, tactics — and matches play out as live text
commentary. Modern, browser-based, minimal dependencies.

---

## 1. Legal ground rules (design constraints, not afterthoughts)

Game *mechanics* are not protected by copyright — anyone may build a football
management sim. What gets people in trouble is protected *content and branding*.
So, from day one:

| Avoid | Use instead |
|---|---|
| Real player names/likenesses (licensed collectively) | Procedurally generated fictional players |
| Real club names, crests, kits | Fictional clubs with generated names, colors, crests |
| Real league/competition names (these are trademarks) | Fictional leagues ("National League", "Premier Division", or invented names) |
| Real sponsor brands | Invented sponsor companies |
| Any prior game's title, logo, UI art, screenshots, sounds, text | Original name ("Fumaga"), original art and copy |
| Cloning a specific game's distinctive visual layout pixel-for-pixel | Same *genre conventions* (menus, tables, text commentary) with our own design |

Notes:
- Common human first/last names are not copyrightable; a name generator combining
  real-world common names per nationality is fine. What's licensed is the *database
  of real footballers tied to real clubs* — never ship that.
- An "office" as a navigation hub is a general idea and fine to use; just design
  our own look.
- No nostalgic references to any existing game in-game, in marketing, or in the
  repo (no "inspired by X" in the README).

## 2. Product vision

- **Single-player, offline-capable, browser-based.** Static hosting (GitHub Pages),
  no backend, no accounts. Saves live in the browser with JSON export/import.
- **Depth over graphics.** The fun is in decisions: lineup, tactics, transfers,
  ticket prices, stadium expansion — then watching a tense text-commentary match.
- **A career arc**: start at a small club, get promoted, win titles, get hired by
  bigger clubs, optionally national team at the end. Career length configurable
  (e.g. 10 seasons "classic mode" or endless).

## 3. Tech stack — few dependencies, seriously

**Runtime dependencies: zero.**

- **TypeScript** — type safety pays off massively in a stats-heavy sim.
- **Vite** — dev server + bundler (dev dependency only). Could even be dropped
  later for plain ES modules, but Vite keeps DX good and output tiny.
- **Vitest** — unit tests for the simulation engine (dev dependency).
- **UI: plain DOM + CSS.** A manager game is tables, forms, and text — the DOM is
  the *right* renderer for that, no framework needed. A tiny (~100 line) own
  view helper (`h()` element builder or template literals + event delegation)
  instead of React/Vue.
- **Canvas** only later, for optional extras (match visualization, crest renderer).
- **Persistence:** `localStorage` for settings, `IndexedDB` for save games
  (they'll be a few hundred KB of JSON), plus download/upload of saves as JSON.
- **Web Workers** (optional, later): simulate the rest of the league's matchday
  in parallel so the UI never blocks.
- **Seeded RNG** (e.g. mulberry32, ~10 lines): every career has a seed; the whole
  sim is deterministic given seed + player inputs. Crucial for testing and bug
  reports.

## 4. Architecture

Strict split between **engine** (pure TypeScript, no DOM, fully testable) and
**UI** (renders engine state, sends commands).

```
src/
  engine/            # pure logic, no imports from ui/
    rng.ts           # seeded RNG
    names.ts         # player/club/city name generators
    player.ts        # attributes, development, aging
    club.ts          # squad, finances, stadium, staff
    league.ts        # fixtures, tables, promotion/relegation, cup
    match/
      engine.ts      # minute-by-minute event simulation
      commentary.ts  # event -> text lines
      tactics.ts     # formations, instructions, their effects
    economy.ts       # tickets, sponsors, salaries, transfers, merch
    transfer.ts      # market, AI club behavior, negotiations
    season.ts        # the master loop: week ticks, matchdays, season end
    world.ts         # world generation from a seed
    save.ts          # (de)serialization, versioned save format
  ui/
    app.ts           # router between screens
    screens/         # office, squad, tactics, match-live, finances, ...
    components/      # table, dialog, form helpers
  main.ts
```

**Core loop:** time advances in week ticks. Each tick: training effects, finances,
news events, then matchday. The player's match runs interactively (text commentary,
pausable for substitutions/tactic changes); all other matches simulate instantly.

### Key models (sketch)

- **Player**: id, generated name, nationality, age, position; attributes
  (~8–10: e.g. finishing, passing, tackling, pace, stamina, goalkeeping, ...);
  hidden potential; form, morale, fitness, injury state; contract (wage, years).
- **Club**: squad, finances (balance, wage bill, income streams), stadium
  (capacity by stand, expansion projects), staff (coaches, scouts, physio),
  fan mood, board expectations.
- **Match engine**: probabilistic minute-by-minute events. Team strength derived
  from selected XI attributes × tactic fit × form/morale/fatigue × home advantage.
  Each minute: chance-creation rolls → shot → save/goal/miss, plus fouls, cards,
  injuries, corners. Emits an event stream; commentary layer turns events into
  varied text. Deterministic per seed.
- **Economy**: ticket price sets attendance (demand curve vs. fan mood, opponent
  attractiveness, weather); sponsor offers scale with league + success; wages,
  transfers, stadium construction loans. Bankruptcy = sacked.
- **Transfer AI**: each AI club evaluates squad gaps, values players (attributes,
  age, contract), makes/accepts offers. Simple utility scoring is enough to feel
  alive.

### World generation

From one seed: N countries → league pyramids (e.g. 2–3 divisions of 18 clubs) →
clubs (name from city/suffix generator, colors, stadium size, budget tier) →
squads (age/position distribution, quality by club tier) → fictional national
cup. Name generators use syllable/frequency tables per fictional-but-flavored
nationality pools.

### Save format

Versioned JSON (`{ version: 3, seed, week, world, ... }`) with per-version
migration functions. Design this early — nothing kills a hobby sim like broken
saves after an update.

## 5. Phased roadmap

Each phase ends with something playable.

**Phase 0 — Foundation (a weekend)**
Vite + TS + Vitest scaffold, seeded RNG, name generators, world generation.
Debug screen that dumps a generated league and squads. CI later via GitHub
Actions (test + deploy to Pages).

**Phase 1 — The league lives**
Fixture generation (round-robin), instant match results from team strength,
league table, season loop with promotion/relegation. "Spectator mode": watch a
whole simulated season. Tests: table math, fixture fairness, result distributions
(goals/game should look like real football, ~2.5–3).

**Phase 2 — The match is an experience**
Minute-by-minute engine + text commentary with tension pacing (speed control,
key events highlighted). Lineup selection, formations, basic instructions
(attacking/defensive, pressing, man-marking), halftime and in-match subs and
tactic changes. This phase makes or breaks the game — budget time for tuning.

**Phase 3 — You run a club**
Finances ledger, ticket pricing + attendance model, sponsor offers, board
expectations and sacking, transfer market with AI clubs, contract negotiations.
Now it's a *manager* game.

**Phase 4 — Depth**
Training focus + player development/aging, youth academy intake, injuries and
fitness, morale system (playing time, wages, success), stadium expansion,
staff hiring, national cup, news/inbox system, end-of-season awards.

**Phase 5 — Polish & flavor**
Office-hub navigation screen (own design), generated club crests (canvas),
newspaper-style matchday reports, historical stats/records across seasons,
multiple save slots, achievements, difficulty settings, sound (optional),
mobile-friendly layout, PWA manifest for installable offline play.

**Later / stretch:** hot-seat multiplayer (multiple human managers, same
browser), 2D match visualization on canvas, mod support (world definition as
user-suppliable JSON), i18n (German + English from the start is cheap if
strings are centralized early).

## 6. Design tuning principles

- **Distributions over averages:** validate the sim statistically (goals per
  game, points of champions, upset frequency) with automated tests running
  1000 seasons headless.
- **Legibility:** the player must be able to form theories ("my old defense is
  too slow") — effects should be strong enough to notice.
- **Drama hooks:** last-minute goals, title races, derbies, giant-killings in
  the cup — the commentary and news layer should amplify these.

## 7. Risks

- **Match engine feel** is the hard part — mitigate by building the statistical
  harness early and tuning against it.
- **Scope creep** — the genre invites infinite features; the phase gates keep
  each stage shippable.
- **Save compatibility** — versioned saves from Phase 1 onward.
