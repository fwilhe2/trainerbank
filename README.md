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

Current state: **Phase 0** — deterministic world generation (seeded RNG, name
generators, clubs with full squads) plus a debug screen to inspect generated
worlds.
