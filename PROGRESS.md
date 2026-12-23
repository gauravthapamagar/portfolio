# Progress

| Phase | Status |
| --- | --- |
| Setup: upgrade, 3D stack, movement proof, plan | Done, 23 Dec 2026 |
| 1. Start screen and resume page | Done, 23 Dec 2026. Hand checks on a real laptop and Android still open |
| 2. Grey world | Not started |
| 3. Trailhead village | Not started |
| 4. Broken bridge | Not started |
| 5. Summit and trail map | Not started |
| 6. Sound | Not started |
| 7. Phones and speed | Not started |
| 8. Launch check | Not started |
| 9. After launch: teahouse, base camp, Candeo camp | Not started |

## Checks

`pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm build`, `pnpm test:e2e`

## Not verified yet

- Frame rate on a real laptop or phone. Tests run without a GPU.
- Phase 1 on a real Android phone, in Safari or Firefox, and with a screen reader.
- "Hire me" and "Start a project" opening a real mail app.

## Open after phase 1

- "Start the climb" goes to `/resume` until phase 2 gives it a game to start. Keep `/resume` as its link for visitors without JavaScript.
- Gaurav to confirm two new lines in `profile.ts`: "For a remote software engineering role." and "For a website or app you need built."
- `public/avatar.jpg` is no longer used. It was not on the delete list, so it is still there.
- The start screen pictures come from `node reference/render-stills.mjs` (needs Chrome, about 12 seconds).

## Decisions, 23 Dec 2026

- Confirmed facts are in `src/content/profile.ts`.
- "Hire me" and "Start a project" open a ready-to-send email. No form, no server.
- The resume PDF is held back until Gaurav makes a new one. Hide the download while `resumePdf` is null.
- Shramsansar is shown without a link because its site was offline. Check it again before launch.
- CareGene screenshots for the teahouse still need Gaurav's confirmed permission (phase 9).
