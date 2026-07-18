---
name: verify
description: How to build, launch, and drive Fumaga for runtime verification.
---

# Verifying Fumaga

Browser-based game, no backend. Surface = the page served by Vite.

## Launch

```bash
npm install        # first time only; dev deps only
npm run dev        # serves http://localhost:5173/ (run in background)
```

## Drive

No Playwright in the project (zero runtime deps is a project rule — keep it
that way). Install it in the session scratchpad instead:

```bash
cd $SCRATCHPAD && npm init -y && npm install playwright
npx playwright install chromium-headless-shell   # once per machine
```

Then a plain node script with `chromium.launch()` against
`http://localhost:5173/`. Useful selectors:

- `button.tab` — Season/World tab switch (avoid `:has-text('World')`, it also
  matches the "New world" button)
- `.status` — season/matchday indicator on the Season screen
- `button:has-text('Play matchday')` / `('Play season')` — replaced by
  `('Start next season')` once the season is finished
- `.result-line` — matchday results; `p:has-text('won the title')` — history
- World tab: `tr.clickable` club rows → `h3:has-text('Squad')` squad panel
- `input` + `button:has-text('New world')` — seed field / regenerate

Worth checking every time: same seed twice → identical world (determinism is
a core invariant); page has no console/pageerror output.

## Gotchas

- `NODE_PATH` does not work for ESM imports — playwright must be in a
  `node_modules` reachable from the script's directory.
