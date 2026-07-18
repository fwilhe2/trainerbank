# Football Manager Game

A browser-based football management simulation: run the whole club — squad,
tactics, transfers, tickets, stadium — with matches played out as live text
commentary. All clubs, players, and leagues are fictional and procedurally
generated. See [PLAN.md](PLAN.md) for the roadmap.

No runtime dependencies; TypeScript, Vite, and Vitest as dev tooling only.

## Development

```bash
npm install
npm run dev     # dev server at http://localhost:5173/
npm test        # engine test suite
npm run build   # typecheck + production build to dist/
```

Current state: **Phase 2** — the interactive match. Pick a club to manage,
set your formation, tactic and starting XI, then play your fixtures live: a
minute-by-minute text ticker with pause/speed control, tactic changes and up
to three substitutions mid-match. Yellow/red cards, fatigue, home advantage
and out-of-position penalties all feed the simulation; every other match in
the league is simulated instantly around yours. Spectator mode (Phase 1)
still works — quick-sim any matchday or whole seasons.
