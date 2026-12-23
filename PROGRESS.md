# Progress

| Phase | Status |
| --- | --- |
| Setup: upgrade, 3D stack, movement proof, plan | Done, 23 Dec 2026 |
| 1. Start screen and resume page | Not started, waiting for Gaurav's go |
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

## Decisions, 23 Dec 2026

- Confirmed facts are in `src/content/profile.ts`.
- "Hire me" and "Start a project" open a ready-to-send email. No form, no server.
- The resume PDF is held back until Gaurav makes a new one. Hide the download while `resumePdf` is null.
- Shramsansar is shown without a link because its site was offline. Check it again before launch.
- CareGene screenshots for the teahouse still need Gaurav's confirmed permission (phase 9).
