---
name: change-the-scene
description: How to change or add a figure in the 3D paper scene of the home page, and how to check it. Use for any work in src/stage.
---

# Change the scene

1. Each element with `data-part` on the home page stands for one figure, in the order of `FIGURES` in `src/stage/figures.ts`. A new part needs a new figure there, a function in `make`, and a line in `VIEW` in `scene.ts`.
2. A figure is a list of sheets. A sheet has a place, a turn, a size, a tone (paper, red, blue), a print and a bend. With `track` it travels along a line instead of lying still; add `closed: true` when the line is a loop, or the sheets fade at its seam. Use at most 1,500 sheets: phones have no more.
3. For a sheet that lies flat, turn it on the table with the second number of `turn`, not the third.
4. Sheet 0 is the large one: the invoice, and later the red question. Keep the most important sheet first.
5. Sheets shrink away before they reach the words or the menu (`keep` in the shader). Do not move words to make room for sheets. If a figure looks as if it melts at the bottom on a phone, make its `narrow` in `VIEW` smaller.
6. Check: `npm run build`, `ONLY=home node scripts/look.mjs <folder>`, look at every picture, then `npm run test:browser`. It also tests the page without a graphics chip and with reduced motion.
