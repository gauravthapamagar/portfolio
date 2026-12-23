# Progress

| Phase | Status |
| --- | --- |
| Setup: upgrade, 3D stack, movement proof, plan | Done, 23 Dec 2026 |
| 1. Start screen and resume page | Done, 23 Dec 2026. Hand checks on a real laptop and Android still open |
| 2. Grey world | Built, 23 Dec 2026. Gaurav still has to say if the walk is fun, and read the frame rate on his laptop and phone |
| 3. Trailhead village | Built, 23 Dec 2026. Gaurav still has to read the frame rate on his laptop and phone |
| 4. Broken bridge | Not started |
| 5. Summit and trail map | Not started |
| 6. Sound | Not started |
| 7. Phones and speed | Not started |
| 8. Launch check | Not started |
| 9. After launch: teahouse, base camp, Candeo camp | Not started |

## Checks

`pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm test:e2e`

## Not verified yet

- Frame rate on a real laptop or phone. Tests run without a GPU.
- Tap to walk, the Jump button and the frame rate on a real Android phone.
- Phase 1 on a real Android phone, in Safari or Firefox, and with a screen reader.
- "Hire me" and "Start a project" opening a real mail app.

## Phase 3 numbers

Run from start to summit, shadows included, in Chrome with a GPU. Download is from the production build.

| | 390x844 | 320x200, landscape | Phone limit |
| --- | --- | --- | --- |
| Most triangles | 104,322 | 117,003 | 120,000 |
| Most draw calls | 70 | 78 | 80 |
| Download, start screen and game | 1.9 MB | not measured | 3 MB |

At 1440x900 the download is also 1.9 MB. Triangles and calls there were not run again after the last savings; before them they were 129,619 and 85, against limits of 300,000 and 150.

Gaurav's laptop: 60 fps standing by the trail sign, 1536x748 at 1.25x, 98,334 triangles, 73 draw calls (23 Dec 2026). Phone not read yet.

## Open after phase 3

- Landscape phones have almost no room left: 2 draw calls and 3,000 triangles. Phase 4 must free some, or load stops only when near.
- The mountain past the village is still grey. Phase 4 colours the ground, woods and lamps; phase 5 finishes the remaining buildings.
- The controls panel covers the red bush in the opening view on a laptop. On a phone the trail sign is off screen until the trekker walks.
- The browser prints two deprecation warnings from inside the 3D libraries (`THREE.Clock` and the physics start-up). They are not errors, and our code cannot remove them.

## Phase 2 numbers

Run from start to summit, shadows included, in Chrome with a GPU.

| | 1440x900 | 390x844 |
| --- | --- | --- |
| Most triangles | 92,874 | 80,478 |
| Most draw calls | 57 | 48 |
| Download, start screen and game | 1.6 MB | 1.5 MB |

## Open after phase 2

- Tap to walk was planned for phase 7. A simple version is in now, because the phone cannot be tested without it.
- Jump has no use yet; the bridge in phase 4 is the first place that needs it.
- "Show debug panel" is in the pause menu for everyone. Decide in phase 8 whether visitors should see it.
- E (use or talk) and M (trail map) are left out of the controls list until they do something.

## Open after phase 1

- Gaurav to confirm two new lines in `profile.ts`: "For a remote software engineering role." and "For a website or app you need built."
- `public/avatar.jpg` is no longer used. It was not on the delete list, so it is still there.
- The start screen pictures come from `node reference/render-stills.mjs` (needs Chrome, about 12 seconds).

## Decisions, 23 Dec 2026

- Confirmed facts are in `src/content/profile.ts`.
- "Hire me" and "Start a project" open a ready-to-send email. No form, no server.
- The resume PDF is held back until Gaurav makes a new one. Hide the download while `resumePdf` is null.
- Shramsansar is shown without a link because its site was offline. Check it again before launch.
- CareGene screenshots for the teahouse still need Gaurav's confirmed permission (phase 9).
