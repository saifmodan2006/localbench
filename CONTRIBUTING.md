# Contributing to LocalBench

Thanks for helping make private browser tools better.

## Ground rules

1. **Local only.** Every tool must run fully in the browser. No uploads, no tracking, no accounts.
2. **Honest limits.** If a tool estimates or approximates, say so in its UI copy.
3. **Original work.** Do not copy code, text or assets from other tool sites.
4. **No build step.** Vanilla HTML/CSS/JS so GitHub Pages and `file://` keep working.

## Adding a tool

1. Add pure logic to `js/logic.js` when the tool has testable logic, and cover it in `tests/logic.test.js`.
2. Register the tool in the `TOOLS` list in `js/app.js` (id, category, icon, name, one-line description).
3. Add a renderer in `RENDERERS` with the same id: clean panel, honest error states, copy/download where sensible.
4. Run `node tests/logic.test.js` and `node --check js/app.js`.
5. Update the tool list and count in `README.md` and `index.html`.

## Style

- Plain, concrete UI text. Short sentences. No filler.
- Accessible labels, keyboard focus states, `prefers-reduced-motion` respected.
- Works at phone width with no sideways scrolling.
