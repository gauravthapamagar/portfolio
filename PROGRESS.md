# Progress

| Phase | Status |
| --- | --- |
| Setup: upgrade, 3D stack, movement proof, plan | Done, 23 Dec 2026 |
| 1. Start screen and resume page | Done, 23 Dec 2026. Hand checks on a real laptop and Android still open |
| 2. Grey world | Built, 23 Dec 2026. Gaurav still has to say if the walk is fun, and read the frame rate on his laptop and phone |
| 3. Trailhead village | Not started |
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
- The grey world has no peaks or clouds, so views are empty beyond the mountain. Phase 3 adds them.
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
