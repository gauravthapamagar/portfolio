---
description: Build one phase of The Climb
argument-hint: <phase number>
---

Read CLAUDE.md, PLAN.md and PROGRESS.md. Open the pictures in reference/look/ that CLAUDE.md lists for this phase, and any matching layout images. Build phase $ARGUMENTS only. First tell me in five lines what you will build and how we will know it is done. Then loop:
1. Build it. Run the type check, lint, production build and all tests.
2. Play it in a real browser with real key presses. Take screenshots at 1440x900 and 390x844 of the start, the main moment and the end. Fix every console error.
3. Compare them side by side with those pictures, and name what still looks less real than they do. Score 1 to 10 for light, colour, composition, detail, motion and clarity. Judge motion from several frames.
4. If anything is under 8, fix the weakest and repeat. Stop after five rounds and tell me honestly what is still weak.
Finish with screenshots, real test output, download size, triangles and draw calls against the limits in CLAUDE.md, what I should test by hand on my laptop and Android phone, and what you could not verify. Never say something works unless you ran it. Update PROGRESS.md, commit, then stop.
