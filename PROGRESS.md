# Progress

| Phase | Status |
| --- | --- |
| Setup: upgrade, 3D stack, movement proof, plan | Done, 23 Dec 2026 |
| 1. Start screen and resume page | Done, 23 Dec 2026. Hand checks on a real laptop and Android still open |
| 2. Grey world | Built, 23 Dec 2026. Gaurav still has to say if the walk is fun, and read the frame rate on his laptop and phone |
| 3. Trailhead village | Built, 23 Dec 2026. Gaurav still has to read the frame rate on his laptop and phone |
| 4. Broken bridge | Built, 23 Dec 2026. Gaurav still has to confirm the new wording, and read the frame rate on his laptop and phone |
| 5. Summit and trail map | Built, 23 Dec 2026. Gaurav still has to confirm the new wording, and read the frame rate on his laptop and phone |
| 6. Sound | Built, 23 Dec 2026. Nobody has listened to it yet: Gaurav has to say if the music and the levels feel right |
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

## Phase 6 numbers

Run from start to summit with sound on, one jump, one fall, one retry and the bell, in Chrome with a GPU, on the production build.

| | 1440x900 | 390x844 | Phone limit |
| --- | --- | --- | --- |
| Most triangles | 115,213 | 99,427 | 120,000 |
| Most draw calls | 75 | 68 | 80 |
| Download, start screen and game | 1.8 MB | 1.6 MB | 3 MB |
| Sound, only after it is turned on | 1.9 MB | 1.9 MB | 3 MB |

The recorded mix: -24.7 LUFS at the normal volumes, loudest peak -4.1 dB. At full volume the peak is -2.2 dB, so nothing distorts. Footsteps stand out by 4 to 7 dB.

## Open after phase 6

- The levels were set by measuring, not by ear.
- The music needs a credit ("Swaraj_Sonavane", CC BY 4.0). It is in `ASSETS.md`; the credits page in phase 8 must show it. Do not launch without it.
- The music loop is 70 seconds.
- The sounds come from Freesound's 128 kbps previews, not the original recordings, which need a login.
- Sound starts off on every visit. Only the volumes are saved.
- Gaurav to confirm the new words in `profile.ts`: "Sound", "Music", "Effects", "The sound did not load."
- While the pause menu or trail map is open, the corner sound button is dimmed. The pause menu has its own; the map has to be closed first.
- The sideways phone was looked at, but its triangles and draw calls were not measured again.

## Phase 5 numbers

Run from start to summit with one fall, one retry and the bell, shadows included, in Chrome with a GPU, on the production build.

| | 1440x900 | 390x844 | 844x390, sideways | Phone limit |
| --- | --- | --- | --- | --- |
| Most triangles | 115,288 | 99,458 | 118,356 | 120,000 |
| Most draw calls | 75 | 68 | 77 | 80 |
| Download, start screen and game | 1.9 MB | 1.8 MB | 1.8 MB | 3 MB |

The busiest place is now the trail just after the bridge, 92 to 98 m along, not the village.

## Open after phase 5

- Gaurav to confirm the new words under `game` in `profile.ts`: "Ring the bell", "Skip", "Trail map", "Pick a stop to go straight there."
- A sideways phone has 3 draw calls and about 1,600 triangles to spare. Phase 7 should free more.
- On an upright phone the bell is off the right edge until it is rung. The "Ring the bell" button shows.
- Picking a stop on the map starts the payment story over and makes that stop the saved checkpoint, even further down.
- The flags are rolled up again after a page reload.

## Phase 4 numbers

Run from start to summit with one fall and one retry, shadows included, in Chrome with a GPU, on the production build.

| | 1440x900 | 390x844 | 844x390, sideways | Phone limit |
| --- | --- | --- | --- | --- |
| Most triangles | 111,011 | 96,708 | 115,573 | 120,000 |
| Most draw calls | 72 | 65 | 78 | 80 |
| Download, start screen and game | 1.8 MB | 1.9 MB | 1.9 MB | 3 MB |

The busiest place is still the village, 12 m along. The bridge itself needs at most 61 calls.

## Open after phase 4

- Gaurav to confirm the new lines under `game.bridge` in `profile.ts`, above all the closing one: "If a reply gets lost, people can safely try again. Nobody pays twice."
- A bridge post passes in front of the trekker for a moment as the camera swings out.
- The payment story is not saved. Reloading the page puts the parcel back at the start of the bridge.
- A visitor can jump the gap instead of retrying. "Retry payment" then works from the far side and the parcel arrives.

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
- "Show debug panel" is in the pause menu for everyone. Decide in phase 8 whether visitors should see it.
- M (trail map) is left out of the controls list until it does something.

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
