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
| 7. Phones and speed | Built, 23 Dec 2026. Gaurav still has to try it on his Android phone and read the frame rate there |
| 8. Launch check | Built, 23 Dec 2026. Not deployed. Gaurav still has to confirm the new wording, turn on analytics in Vercel and do the hand checks |
| Look and leaves: real surfaces, a new trekker, an old leaf to open at each stop | Built, 23 Dec 2026. Gaurav still has to confirm the leaf wording and read the frame rate on his laptop and phone |
| 9. After launch: teahouse, base camp, Candeo camp | Moved into phase 16 |
| 10. Portfolio home page | Built, 29 Dec 2026. Committed, not live. Gaurav still has to confirm the new words |
| 11. Light and air | Built, 29 Dec 2026. Committed, not live. Gaurav still has to look at it and read the frame rate on his laptop and phone |
| 12. Trees, flowers and grass | Built, 29 Dec 2026. Committed, not live. Gaurav still has to look at it and read the frame rate on his laptop and phone |
| 13. Rock, ground, peaks and water | Built, 29 Dec 2026. Committed, not live. Gaurav still has to look at it and read the frame rate on his laptop and phone |
| 14. Buildings, bridge and cloth | Built, 30 Dec 2026. Committed, not live. Gaurav still has to look at it and read the frame rate on his laptop and phone |
| 15 to 17. The realistic mountain, see PLAN.md | Not started. Next: 15, trekker and camera |

## Next session, start here (30 Dec 2026)

Paste this:

```
/climb-phase 15

Trekker and camera, from "Second round" in PLAN.md. Read "Learned so far" there first, and every row marked 15 in both tables of "Where each technique goes".
Open the pictures in reference/look/. Match 8-movement.jpg (weight, lean, cloth that follows late), 9-snow-road.jpg (a scarf and coat pulled by the wind), 5-snow-rally.jpg (weight on snow) and the right half of 2-car-drift.jpg (a camera that eases and leans). Movement cannot be judged from one picture: compare rows of frames from a walk, a run, a turn, a jump and a stop. Copy nothing from them, and never commit them. We stay in morning sun.
Keep a production build of today's game before you change anything, to compare with.
Then: a better body, face and clothes, a scarf, jacket hem and backpack that follow a moment late (use the ropes in rope.ts, do not write a second physics), leaning into turns, starts and stops, a quick crouch before a jump and knees that take the landing, boots that tilt to the stone or slope under them and do not slide, and a camera that eases and leans. Slight motion blur only in a run and the bell sweep, on the high level only. With reduced motion on: no camera lean, shake or blur.
The jump must still answer the key at once, and the walk, run and jump speeds stay as they are. No new light, ground, trees or buildings.
Do not go above today's frame time at any stop, 300,000 triangles and 150 draw calls on a laptop, 120,000 and 80 on a phone, or 15 MB and 6 MB before play. Phones have about 12,000 triangles and 5 draw calls left. Show me the trekker and all six stops before and after. Do not commit or push without asking. When phase 15 is done, stop and write the prompt for phase 16.
```

Waiting for Gaurav: confirm the new words in `profile.ts` (`home` and `featured`). Phases 10 to 14 and the visitor counting are committed on `the-climb`, not pushed.

Phase 10 numbers, production build: the home page weighs 681 KB at 1440x900 and 584 KB at 390x844 with every picture seen. The home page pictures of the game, the first screen picture and the share picture still show the old look, and are taken again in phase 17.

## Phase 14 numbers

Time the graphics card needs for a frame, in ms on Gaurav's laptop, high level, 1440x900. Phase 13 and phase 14 builds open together, taking turns, middle of 30 turns of 8 frames. The phase 13 build against itself gave gaps of -0.45 and -0.77, so read nothing into gaps under about 0.8.

| | Trailhead | Teahouse | Bridge | Base camp | Candeo camp | Summit |
| --- | --- | --- | --- | --- | --- | --- |
| Before | 6.32 | 8.26 | 7.67 | 8.31 | 6.95 | 7.32 |
| Now | 6.26 | 7.25 | 7.32 | 7.88 | 7.72 | 7.20 |
| Gap | -0.06 | -1.01 | -0.35 | -0.43 | +0.77 | -0.13 |
| Medium, gap | +0.13 | | +0.22 | | | +0.11 |

Candeo camp was measured twice more: +0.79, and with the two pages the other way round the new build was 0.13 slower. So it may be a few tenths slower there. Hiding any new part at Candeo changed nothing beyond the noise. The game's own code takes 0 to 0.26 ms more a frame on high and up to 0.38 on medium, for the ropes and smoke. Phase 13's table timed something else, so do not compare the two.

| Start to summit, real keys | 1440x900, high | 390x844, medium | 844x390, medium | Limit, laptop / phone |
| --- | --- | --- | --- | --- |
| Most triangles | 182,655 | 99,192 | 107,542 | 300,000 / 120,000 |
| Most draw calls | 79 | 69 | 75 | 150 / 80 |
| Download before play | 6.29 MB | 2.85 MB | 2.92 MB | 15 MB / 6 MB |

Open after phase 14:
- The game starts about 0.7 s later on a slow phone (processor slowed 4 times, middle of four runs: 5.8 s before, 6.5 s now). Not measured on a real phone.
- The far village is boxes with painted windows. It holds up in the haze, not close.
- The rooms behind the windows are painted by one rule: a lamp, a curtain, a shelf. From very near they repeat.
- Houses have clean, straight edges. The town in `7-himalayan-town.jpg` is more crooked and worn.
- Before the bell rings, the summit flags are rolled so thin that they look like coloured rope.
- `scripts/stills.mjs` still looks for the old smoke and flags. Mend it in phase 17, before new pictures are taken.

## Phase 13 numbers

Frame time in ms on Gaurav's laptop, measured as in phase 12: phase 12 and phase 13 builds open together, taking turns. Below zero is faster, swings of 0.5 ms are noise. The laptop was warmer than in phase 12, so do not compare these with the table below.

| | Trailhead | Teahouse | Bridge | Base camp | Candeo camp | Summit |
| --- | --- | --- | --- | --- | --- | --- |
| High, before | 13.5 | 14.3 | 14.2 | 16.8 | 13.6 | 12.1 |
| High, now | 13.2 | 15.7 | 13.9 | 16.5 | 13.4 | 11.9 |
| High, gap | -0.07 | +0.07 | +0.13 | +0.01 | -0.08 | -0.28 |
| Medium, gap | -0.18 | | | about +0.5 | | |

Base camp on medium gave gaps from -0.09 to +1.47 in six runs, +0.5 in the middle, and the same build against itself gave -0.18 to +0.60. So it is probably a little slower there, and too close to the noise to say by how much.

| Start to summit, real keys | 1440x900, high | 390x844, medium | 844x390, medium | Limit, laptop / phone |
| --- | --- | --- | --- | --- |
| Most triangles | 172,260 | 91,322 | 100,327 | 300,000 / 120,000 |
| Most draw calls | 75 | 62 | 69 | 150 / 80 |
| Download before play | 4.59 MB | 2.34 MB | 2.53 MB | 15 MB / 6 MB |

Open after phase 13:
- The game starts 0.5 to 0.7 s later on a slow phone (processor slowed 4 times, middle of five runs: 6.9 s before, 7.4 s now, best run 6.5 s and 7.2 s). Not measured on a real phone.
- Next to `7-himalayan-town.jpg` our peaks have the ridges, gullies, mist and warm and blue sides, but fewer fine ridges, and one round peak stands alone. Next to `9-snow-road.jpg` our banks are lower and smoother.
- The river and its reflection are not seen from the normal game camera on the bridge. Water that parts round stones was left out for that reason.
- Shadows close to lamp posts show a dotted pattern on snow. It was there before phase 13.

## Phase 12 numbers

Frame time in ms on Gaurav's laptop, 1440x900, no frame cap, phase 11 and phase 12 builds open together and taking turns. "Gap" is new minus old, compared in pairs: below zero is faster. Swings of 0.5 ms are noise. Only compare inside a column pair, because the laptop slows as it warms up.

| | Trailhead | Teahouse | Bridge | Base camp | Candeo camp | Summit |
| --- | --- | --- | --- | --- | --- | --- |
| High, before | 12.0 | 11.5 | 9.7 | 14.2 | 10.2 | 9.8 |
| High, now | 11.8 | 11.2 | 9.6 | 14.2 | 10.5 | 9.1 |
| High, gap | -0.23 | -0.03 | -0.16 | -0.36 | +0.20 | -0.23 |
| Medium, before | 10.7 | | | 9.5 | | |
| Medium, now | 9.4 | | | 9.7 | | |
| Medium, gap | -1.13 | | | +0.16 | | |

| Start to summit, real keys | 1440x900, high | 390x844, medium | 844x390, medium | Limit, laptop / phone |
| --- | --- | --- | --- | --- |
| Most triangles | 170,416 | 96,387 | 115,081 | 300,000 / 120,000 |
| Most draw calls | 74 | 61 | 67 | 150 / 80 |
| Download before play | 1.95 MB | 1.75 MB | 1.94 MB | 15 MB / 6 MB |

Speckle, pixels that jump when the camera moves a quarter of a pixel: base camp 2.25% before and 0.38% now, teahouse 0.36% and 0.13%.

Open after phase 12:
- The game starts about 0.5 s later on a slow phone (processor slowed 4 times: 4.9 to 5.0 s before, 5.5 s now), because the leaf pictures are drawn at the start. Not measured on a real phone.
- Next to `1-path-in-low-sun.jpg` our grass is shorter and more even, the dry grass is too yellow, and the flowers are small. Next to `5-snow-rally.jpg` our forest is thinner, and very close snowy boughs show a repeated herringbone pattern.

## Phase 11 numbers

Frame time in ms on Gaurav's laptop, 1440x900, no frame cap, old and new production builds in turns, middle of nine. 16.7 ms is 60 frames a second.

| | Trailhead | Teahouse | Bridge | Base camp | Candeo camp | Summit |
| --- | --- | --- | --- | --- | --- | --- |
| High, before | 15.1 | 15.2 | 12.4 | 14.4 | 12.4 | 9.7 |
| High, now | 13.1 | 13.0 | 10.4 | 15.2 | 11.3 | 9.6 |
| Medium, before | 14.5 | | | 12.7 | | 9.4 |
| Medium, now | 11.7 | | | 11.0 | | 7.1 |

These swing by 1 to 2 ms between runs. Base camp was 0.8 to 1 ms slower in both of the last two runs: it looks at the sun and has the most trees.

| Start to summit, real keys | 1440x900, high | 390x844, medium | Limit, laptop / phone |
| --- | --- | --- | --- |
| Most triangles | 265,538 | 108,359 | 300,000 / 120,000 |
| Most draw calls | 74 | 61 | 150 / 80 |
| Download before play | 1.94 MB | 1.74 MB | 15 MB / 6 MB |

What paid for it: the glow at half size, no copy of the depth, shapes that share corners, shadows drawn every second frame, and ground drawn after houses.

Open after phase 11:
- Contact shadows and sun shafts are for laptops at the high level only.
- Pebbles still speckle close up. Phase 13 replaces them.
- The home page pictures, the start screen and the loading screen still show the old violet look until phase 17.

## Before that (24 Dec 2026)

Done on 24 Dec 2026: the short resume page top with a PDF button, Experience first, the resume PDF in the layout of Gaurav's own resume, and all start screen, loading, 404, resume and share pictures photographed from the real game.

Waiting for Gaurav: read the resume PDF, confirm the leaf wording, try the joystick and `?debug` on an Android phone, and listen to the sounds. Then phase 9.

Live since 24 Dec 2026 at https://www.gaurav-thapa.com.np. A push to `main` goes live, a push to `the-climb` makes a private preview. Work on `the-climb` and ask before each push to `main`.

## Checks

`pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm test:e2e`

## Not verified yet

- Frame rate on a real phone, and on the laptop in normal use.
- The joystick, tap to walk, the Jump button, the quality level it settles on and the frame rate on a real Android phone.
- Phase 1 on a real Android phone, in Safari or Firefox, and with a screen reader.
- "Hire me" and "Start a project" opening a real mail app.

## Look and leaves numbers

Same run as phase 8. Phones now draw simpler shapes than laptops at every level (`phone()` in `quality.ts`).

| | 1440x900, high | 390x844, medium / high | 844x390, medium / high |
| --- | --- | --- | --- |
| Most triangles | 254,141 (limit 300,000) | 98,295 / 98,575 (limit 120,000) | 115,261 / 115,301 (limit 120,000) |
| Most draw calls | 71 (limit 150) | 62 / 62 (limit 80) | 67 / 67 (limit 80) |
| Download, start screen and game | 1.9 MB | 1.8 MB | 1.8 MB |

Frames a second at the teahouse, 1440x900, no frame cap, this laptop while warm, old and new builds in turn: high 74 before and 59 now, medium 84 and 64, low 103 and 84.

## Open after look and leaves

- Gaurav to confirm the new words in `profile.ts`: `leaves` (five leaves) and `game.leaf`.
- The laptop limit is 60 fps. High sits right at it on a warm laptop, and below 50 the game steps down to medium by itself.
- The base camp leaf says the tent scene is still being built. Change it in phase 9.

## Phase 8 numbers

Run from start to summit with one fall, one retry and the bell, shadows included, in Chrome with a GPU, on the production build. Laptop on high, phones on medium.

| | 1440x900 | 390x844 | 844x390, sideways | Phone limit |
| --- | --- | --- | --- | --- |
| Most triangles | 111,549 | 86,072 | 110,353 | 120,000 |
| Most draw calls | 71 | 62 | 70 | 80 |
| Download, start screen and game | 1.8 MB | 1.8 MB | 1.8 MB | 3 MB |

The share picture is 113 KB.

## Before launch

- Vercel dashboard, this project, Analytics, Enable. Until then the live site asks for a script that is not there and shows one console error.
- Gaurav to confirm the new words in `profile.ts`: `creditsPage`, `resumePage.description` and the page titles for credits and 404.
- After the first deploy, share the link in WhatsApp or LinkedIn and look at the picture.
- Shramsansar was checked again on 23 Dec 2026: still 404, so it stays without a link. The other project links answer.

## Phase 7 numbers

Run from start to summit with one fall, one retry and the bell, shadows included, in Chrome with a GPU, on the production build. "Before" is the end of phase 6, which had one level. A phone starts on medium, a laptop on high.

| | 1440x900 | 390x844 | 844x390, sideways | Phone limit |
| --- | --- | --- | --- | --- |
| Most triangles | 114,277 to 112,324 | 99,195 to 89,665 | 117,290 to 109,685 | 120,000 |
| Most draw calls | 75 to 71 | 68 to 60 | 76 to 70 | 80 |
| Download, start screen and game | 1.9 MB, the same | 1.7 MB, the same | 1.9 MB, the same | 3 MB |

- From pressing "Start the climb" to standing on the trail, phone size, processor slowed 4 times: 4.9 and 5.7 s before (two runs), 3.2 s after (three runs).
- Drawing one frame at the Trailhead at 1440x900, best of three on the laptop's own graphics: high 13.9 ms, the settings of medium 9.0 ms, low 5.5 ms. Single readings swing by half, and this is no frame rate for a real screen or phone.
- A phone that holds 55 fps moves up to high: sideways that is at most 117,205 triangles and 75 calls. Low, sideways, lower half of the trail: 99,100 and 55, before its shadow distance was set to none.

## Open after phase 7

- The quality level is only proven on this laptop: an oversized 4K window stepped down from high to low by itself.
- Picking a level by hand is not offered to visitors. `?quality=0`, `1` or `2` in the address holds one, for testing.
- A step between levels takes a moment while the picture is set up again.
- On an upright phone, tapping behind the trekker right after the start can put them at the edge of the screen for a moment, while the first view turns.
- The bridge post still passes in front of the trekker for about a second, on phones too (open since phase 4).
- The tents (seen from the village) and the teahouse (from 93 m) no longer show as small spots between the trees. This keeps the heaviest places light.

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
- The music needs a credit ("Swaraj_Sonavane", CC BY 4.0). `/credits` shows it since phase 8. Never remove it.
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
- Decided in phase 8: visitors do not see the debug panel. Add `?debug` to the address to show it.
- M (trail map) is left out of the controls list until it does something.

## Open after phase 1

- Gaurav to confirm two new lines in `profile.ts`: "For a remote software engineering role." and "For a website or app you need built."
- `public/avatar.jpg` is no longer used. It was not on the delete list, so it is still there.
- The start screen and share pictures come from `scripts/stills.mjs`, which photographs the real game. Run it after the look of the mountain changes. `smoke`, `stops` and `trail` in `positions.json` are kept as they are.

## Decisions, 23 Dec 2026

- Confirmed facts are in `src/content/profile.ts`.
- "Hire me" and "Start a project" open a ready-to-send email. No form, no server.
- The resume PDF follows the layout and wording of Gaurav's own resume. The phone number and places are left out on purpose.
- Shramsansar is shown without a link because its site was offline. Check it again before launch.
- CareGene screenshots for the teahouse still need Gaurav's confirmed permission (phase 9).
