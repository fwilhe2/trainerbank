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

Current state: **Phase 1** — spectator mode. Deterministic world generation
(seeded RNG, fictional names, clubs with full squads), double round-robin
fixtures, Poisson-based instant results, league tables, and a season loop with
promotion/relegation and champions history. Play matchday by matchday or
simulate whole seasons from the browser.
