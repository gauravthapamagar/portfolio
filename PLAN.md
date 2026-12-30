# The Climb: plan

Rules live in [CLAUDE.md](CLAUDE.md). Status lives in [PROGRESS.md](PROGRESS.md). Build one phase per session with `/climb-phase N`; review with `/climb-critic`.

## Keep, replace, delete

| | |
| --- | --- |
| Keep | Next.js App Router, React, TypeScript 5, Tailwind 4, pnpm, ESLint 9, `src/` layout, page metadata, `icon.svg`, lucide-react, react-icons |
| Replace | `src/app/page.tsx`, `src/app/layout.tsx` (fonts, metadata), `src/app/globals.css` (dark green and cyan theme) |
| Delete in phase 1, after confirming nothing imports them | All sections in `src/components/`, `src/components/effects/`, `skills/`, unused `ui/`, `src/hooks/`, `components.json`; packages framer-motion, geist, shadcn, tw-animate-css, and Base UI, class-variance-authority, clsx, tailwind-merge if unused |
| Deleted in phase 8 | `reference/`, `src/app/dev/movement/` |

The old site stays live from `main` until launch.

## Folders

```
src/
  app/
    page.tsx            start screen, server-rendered HTML
    _start/             the still, its CSS movement, stop labels and loading screen
    not-found.tsx       404 page
    opengraph-image.jpg share picture for every page
    resume/page.tsx     resume, projects, contact; works without JavaScript
    credits/page.tsx    asset credits; a test compares it with ASSETS.md
  content/profile.ts    every personal fact and line of copy
  game/
    Game.tsx            Canvas, physics, lights; the only entry point
    world/              height function, trail curve, terrain, sky, instanced props
    player/             input, trekker, camera
    stops/              one folder per stop: its scene, plus plain rules where it has any
    ui/                 panels, prompts, trail map, pause menu (HTML over the canvas)
    audio/              what is heard (rules), and the one file that plays it
    state/              store, checkpoints, quality levels, and which stops are built
tests/                  Playwright; unit tests sit beside the code they test
```

## How game state flows

1. Keys and taps go into one input ref. `useFrame` reads it and calls ecctrl's `setMovement()`.
2. Fast values (position, speed, camera) stay in refs. They never enter React state.
3. Slow values (mode, current stop, last checkpoint, open panel, settings) live in one zustand store. It is written only when something changes, such as entering a checkpoint.
4. The HTML panels read the store. Buttons and the E, R, M and Esc keys call store actions, so keyboard, mouse and touch share one path.
5. The bridge has its own plain TypeScript state machine. 3D code sends it events and draws its state; it never decides whether money moved.
6. Last checkpoint and settings are saved in `localStorage`. If that is missing or blocked, the game starts at the Trailhead.

## How stops load

- The start screen and resume page ship no 3D code. "Start the climb" loads the game with `next/dynamic` and `ssr: false`.
- The base trail (terrain, trail, sky, colliders) loads first, so there is always ground under the trekker.
- Each stop is built shortly before it can be seen, or when picked on the trail map, and thrown away when out of sight (`state/near.ts`). Its colliders and rules always exist, so nobody falls through a stop that is not built yet. The code for the stops is not split into separate downloads: it is about 10 KB of 1.7 MB, and a failed download halfway up would end the game.
- No WebGL, a failed load or a crash goes to `/resume` through one error boundary around the game.

## Three riskiest parts

| Risk | What we know | Early test |
| --- | --- | --- |
| 1. The climb is steep and coils round the mountain, so the trekker may slide and the camera may end up inside rock | Measured on the concept curve: 207 m long, about 1:45 walking or 0:40 running, steepest 39° just below the summit, 11% of it over 25° | Phase 2, first task, on the grey terrain: a Playwright run holds real keys from start to summit, and fails if the trekker falls, stalls, or loses line of sight to the camera |
| 2. Too heavy for a mid-range Android | The concept scene spends 171,000 triangles on clouds and 105,800 on terrain, before trees and shadows; the phone limit is 120,000. Code is fine: all static JS is about 1.4 MB gzipped, including three and the physics engine | Phase 2: a test reads the renderer's triangle and draw call counts at every checkpoint and fails above the CLAUDE.md limits. Gaurav reads the frame rate from the debug panel on his phone before any art is built |
| 3. The bridge: planks fall under a moving trekker while the payment story must stay exact through falls, resets and repeated retries | ecctrl's grounding on planks that disappear is untested | Phase 4, first task, before any art: unit tests for the state machine, including ten retries moving the money once, then a grey bridge that drops its planks under the trekker and returns them to the checkpoint |

## Learned so far

- ecctrl 2.0.2 makes run a toggle by default. Set `enableToggleRun={false}` for "hold Shift". The copy in `reference/` does not have this.
- ecctrl's `moveSpeed` is horizontal only. Tests that wait for the trekker to stand still must also check height.
- `next dev` writes `AGENTS.md` and puts it back if removed. Our pinned versions in CLAUDE.md win over its upgrade reminders.
- `@types/node` is on 24 because vitest 5 needs 22 or newer.
- ecctrl pushes the body once per drawn frame, so physics must also step once per drawn frame (`Clock` in `Game.tsx`). With fixed steps the feel changes with the frame rate. One long frame can launch the trekker 20 m up, so a step is capped at 1/20 s: below 20 fps the game slows down.
- Direction goes to ecctrl through `useCustomForward` and `setForwardDir()`, so the trail can bend the walk (`steer` in `trail.ts`).
- The start screen must never import `src/game/state/store.ts` or anything in `world/`: they pull in three.
- The game draws through `EffectComposer`, so colours stay linear until its last step. Fog and sky need no colour fixes of their own. Only colours above 2 bloom; they are in `GLOW` (`build.ts`).
- Props come from `part()` and `merge()` in `src/game/world/build.ts`, drawn by `Prop.tsx`: one mesh per place, one draw call. Its material (`alive`) also lights windows and blows flags, so neither needs its own mesh. Plants, rocks and lamp posts go through `Plants` in `Woods.tsx`: one draw call per kind, off-screen ones skipped, and a simpler shape for shadows.
- The bridge's rules are in `stops/bridge/payment.ts`. `Bridge.tsx` only sends events and draws the step. Stops read the trekker's place from `state/trekker.ts`.
- ecctrl turns a standing trekker to the way it last walked. `lockForward` makes it face `setForwardDir()` instead.
- After a fall, the bridge notices the trekker one or two frames later. Tests must wait for `atBridge` before pressing E.
- Only one `next dev` can run per folder. A leftover one makes `pnpm test:e2e` fail with "not able to start".
- Draw calls are the tight limit (80 on phones), not triangles. More terrain pieces cost calls, fewer cost triangles; 6 x 6 is the balance.
- Vitest fails with "reading 'config'" when the terminal folder starts with a lowercase `c:\`. Open it as `C:\`.

- `reference/` left the project in phase 8. `git checkout d6ba717 -- reference` brings back the pictures, the concept scene and the scripts that make the stills and the sounds.
- The loading screen lives in `Play.tsx`, outside the game, so it does not restart when the game's code arrives. Its trail is short bars that only change opacity: the browser keeps those moving while the page is busy. Their places are `trail` in `positions.json`, in % of each picture.
- Vercel's analytics script only exists on Vercel, so `layout.tsx` adds it only when built there. The share picture's address also comes from Vercel (`VERCEL_PROJECT_PRODUCTION_URL`).
- `?debug` in the address shows the debug panel. It is no longer in the pause menu.
- Sound files are built by `reference/build-sounds.mjs` from the originals in `ASSETS.md`. Loops carry a quarter second extra on each side, because MP3 decoders shift files by some milliseconds.
- Howler opens an audio context, closes it and opens a second one. Anything that taps the output must follow the newest.
- Headless Chrome only runs audio in real time with `--disable-audio-output`.
- Windows treats `Sound.tsx` and `sound.ts` as one file. Do not name two files alike.
- Opening a dialog focuses its first button. "Keep climbing" must stay first in the pause menu.

- `?quality=0`, `1` or `2` in the address holds one level. Without it the level follows the measured frame rate, so tests that count triangles must hold it.
- Which stops can be seen from where was measured by painting each in one flat colour and counting pixels. Checking lines of sight against the terrain alone was wrong, because trees hide a lot.
- A tap goes to `tapTarget` in `trail.ts`, which keeps it within 2.2 m of the middle of the trail. An upright phone sees only 31 degrees across, so its camera follows the trekker more closely.
- The first frame used to freeze while the graphics driver prepared one material after another. `Warm` in `Game.tsx` prepares them side by side first. They must be prepared for a half-float target, or they are all made again.
- Frame timings on Gaurav's laptop swing by half. Repeat each setting in turn and compare the best of each.
- One shader paints every surface (`surface.ts`). Graphics cards run all its branches for every pixel, so `only()` keeps just the surfaces a shape uses.
- Far things draw last (`renderOrder`) and plants nearest first. Matte things use the Lambert material with `SKYLIGHT`. Together that took a frame from 20.5 to 17 ms.
- Compare speed only by running old, new, old, new. The laptop slows by a third as it warms up.
- The browser tests use the installed Chrome with the graphics card. On the processor the new scene is too slow for the timed checks.
- E on the bridge means retry while it is broken, then the panel nobody has read yet, then retry again (`retryFirst` in `store.ts`).
- Walking and running are foot paths in `pose.ts`; hips and knees bend to reach them. A run has each foot down for under half the cycle, so both feet leave the ground. `Object.values(bones)` is not in `JOINTS` order: build the skeleton from `JOINTS`.
- Every stop works the same way: E starts its action (`acting` in `store.ts`), `TAKES` says how long it lasts, then the panel opens. E again skips to the panel. With reduced motion the panel opens at once. The words and links are in `panels` in `profile.ts`, and the picture card is `_work/Card.tsx`, the same one the home page uses.
- Things with print on them (notice board, map, signs) use `world/Printed.tsx`. It draws them once at the start through `PrintsReady`, or the first look at a stop stutters.
- The falling tents are cloth physics in `stops/camps/tent.ts`. Bending threads that always push are stronger than gravity and hold the cloth up in a dome: let them push only when a fold is nearly shut.
- Snow blown over white ground is invisible in white. `world/Snow.tsx` gives each drift a warm top and a cool foot, and lifts it by its own height so it does not cut into the ground.
- The ground falls away beside the trail. Give each post and stone its own height with `beside()` in `terrain.ts`, or it hangs in the air.
- Two files whose names differ only in capitals are one file on Windows.
- The resume PDF is made by `node scripts/resume-pdf.mjs` from `profile.ts`. Run it after every change to the facts. It copies the layout of Gaurav's own resume, and leaves out the phone number and places on purpose.
- The trekker's face is Gaurav's, shaped in code in `Trekker.tsx` from his photo. The photo itself is not in the repo.
- Do not edit `src/` or measure anything while the browser tests run. The dev server reloads the page and tests fail for no reason.
- Light and air live in two files. `air.ts` has the sun, the sky picture and the haze: it replaces three's fog code, so every material gets it. `Finish.tsx` has contact shadows, sun shafts and colour grading.
- `<fog>` in `World.tsx` only switches the haze on. Its colour and distances are not used.
- Every solid surface writes its distance as alpha, and `Finish.tsx` reads it there. Reading the real depth costs 1 to 2 ms a frame on Gaurav's laptop. A new `ShaderMaterial` must write its distance too (see `Sky.tsx`). Alpha is coarse, so compare points 6 pixels apart, not 1.
- Soft effects are drawn at half size. Contact shadows at full size cost 2 to 4 ms.
- Set `luminancePass.resolution.scale` for a smaller glow. Overriding its `setSize` calls itself until nothing is left, and the glow disappears without an error.
- Draw order: houses and trekker, ground (0.3), trees and rocks (0.5), then the far things. Trees before ground is slower, because the hill hides many of them.
- `mergeVertices` on the finished shapes keeps their draw ranges, so the shadow shape still works.
- Compare speed with both builds open at once, in turns of 16 frames, and wait for the card once per turn. Waiting after every frame gives numbers that are up to twice too high.
- Leaves, needles and grass are cards cut out of one picture, drawn by code at the start (`leaves.ts`). Its smaller copies are made by hand so that leaves keep their size far away. three's own copies make trees thin out and speckle.
- Leaf edges use `alphaToCoverage`, but alpha also carries distance for `Finish.tsx`. So whole pixels write distance and only edge pixels write how much they cover.
- All light on leaves (sun, shadow, light through the leaf, sky, haze) is worked out per corner, not per pixel. That is what made real leaves as cheap as the old cones. Sharper picture lookups on snowy trees cost 0.6 to 1 ms, so only grass has them.
- Trees have real boughs only within `LEVELS[q].trees` metres (`quality.ts`). Beyond that they are flat pictures, photographed from the real trees at the start. `scripts/stills.mjs` looks from far away, so it raises that number while taking the pictures.
- Phones draw the leaf pictures at half size (`scale()` in `leaves.ts`). At full size a slow phone started a second later.
- The ground, boulders and far peaks are one shader family in `ground.ts`. `scripts/ground.mjs` packs the photo textures and `scripts/peaks.mjs` shapes the far peaks (bent ridge noise, then rain that cuts gullies). Run them by hand after a change. `HIGH` and `LOW` must match in `peaks.mjs` and `ground.ts`, or the tops are cut flat.
- What costs time on this laptop: 20,000 to 30,000 more triangles about 0.6 ms, haze per pixel about 1 ms (it is now per corner), anisotropy on array textures, and a second rock photo. Look up close detail only where it is near.
- On steep rock, choose the side a picture is laid from by the true side of the shape, not the smoothed one, or the picture stretches.
- A mask that looks full on screen can be 0.3 in the shader, because the screen brightens dark values. Test it with steps such as `x > .7`.
- For a dent such as a boot print, use a soft bowl. A flat bottom only shows its edge, as a ring.
- To try shader changes without a build, swap text in `gl.shaderSource` from the test browser.
- Ropes, flags and tents: `rope.ts` moves the ropes in plain TypeScript, `cloth.ts` writes them into one small picture, and the card bends every flag and rope from it. One draw call however many flags.
- A shader pays for every kind of surface it knows, on every pixel. So each mesh names the kinds it uses, and gold and lit windows are a mesh of their own (`Prop.tsx`). Walls use the plain Lambert light, which looked the same and was faster.
- `laid()` in `build.ts` gives walls and roofs their photo coordinates. The order of layers in `scripts/ground.mjs`, `ground.ts` and `surface.ts` must stay the same.
- Comparing frame times: ask the card itself (`EXT_disjoint_timer_query_webgl2`), always run the old build against itself first, and swap which page goes first. Page order alone gave 0.4 ms. Never end such a script with `timeout`: it leaves Chrome processes behind that spoil later runs. Give the script its own limit.
- The bell and summit flags are hidden while the trekker is below 20 m. A test camera that flies up alone sees neither.
- The trekker, in order each frame: `pose.ts` says where joints and feet would like to be, `feet.ts` holds each boot where it landed, tilts it to the ground and bends the leg to reach it, `apply` in `Trekker.tsx` moves the joints, then `follow` swings scarf, coat hem and pack. All of it is one skeleton and one draw call.
- Cloth on the trekker is a rope tied at one end (`newTail` and `tow` in `rope.ts`). Its tied end must be placed where it was at each physics step, not at each frame, or the scarf shakes at 144 fps. A point pushed out of the body must also lose its speed, or the scarf is thrown about.
- Ease the height of the ground under a boot on the map, not inside the falling body: eased in the body, boots sink 20 cm into the ground on landing.
- A boot rolls over the ball of the foot as the heel lifts. Turned about the ankle, the toe slides back 5 cm in every step.
- The face is painted in the skin part of `surface.ts` (eyes, brows, lips, stubble, hairline), around the same middle point that `skull()` in `Trekker.tsx` shapes. Move both together.
- In a test, after `setFrameloop('never')`, wait a moment and read `clock.elapsedTime` again before the first `advance`. The browser still owes one frame, and stepping from the old time makes the frame time negative: the trekker's numbers break, the trekker disappears and the frame looks far cheaper than it is. `Player.tsx` now never lets the frame time reach zero. Always check that the trekker is there before trusting a timing.
- Motion blur is in `Finish.tsx`: it works out from the distance in alpha how far each point moved since the last frame, and leaves out what is near the trekker. `shutter` in `state/trekker.ts` turns it on. The last shader exists twice, with and without the blur (`MOVING`): the blur code costs 0.7 ms a frame even where a test skips it.
- To see what a piece of shader code costs, cut it out in the test and check that the cut happened. The effects library renames variables (`blur` becomes `e0Blur`), so a cut by name can silently miss. Time two pages in both orders, because the page opened second is often slower.
- To film the trekker from the side in a test, put the game's own camera back before each frame. Otherwise "forward" follows the test camera and the trekker walks into a wall. Film with real keys and exact steps of a sixtieth of a second, or two builds cannot be compared.
- The graphics card finishes a shader only when it first draws with it, even after `compileAsync`. `Warm` in `Game.tsx` therefore draws the whole mountain once, unseen, behind the loading screen. Without it a building surface and the river held a frame 1 s and 2.8 s into the first run.
- `scripts/stills.mjs` takes every picture of the game: start screen, lamps, flags, trail, The Climb's card. Then build again and run it with `--share`, which photographs the finished home page. It raises `LEVELS` trees inside the test browser only, so `quality.ts` never changes. The far camera needs the haze moved back, or the whole mountain looks washed out.
- The cloud mask comes from two photos, one with a white cloud sea and one with a black one. Where they differ, the sea shows. The flags loop because the end of the film is faded into its start.
- White text over the bright sky needs the shade in `.start-shade`. Hide the text, photograph the page and take the brightest pixel behind each line: judging by eye missed 1.5 to 1.
- On Windows, a copy of `.next` cannot replace files that a running `next start` holds open, and says nothing. Stop the server and use a fresh folder, or you test the old build.
- Phones have the two moving tents 1.8 m further up the trail (`PLACES` in `Pods.tsx`), because an upright phone cut the first one in half.

## Phases, one per session

1. Start screen and resume page, without 3D. Move my confirmed facts into src/content/profile.ts. The start screen matches images 1 and 5 and uses a compressed still of the scene. The resume page has work, experience, skills, education and contact, with two clear paths: "Hire me" and "Start a project". Then delete the old sections, the effects folder, and every package nothing imports, such as framer-motion, geist and shadcn.
2. Grey world: the whole trail in plain grey, with camera, controls, checkpoints and a debug panel. Done when walking from start to summit is fun with no art.
3. The Trailhead village at final quality, matching image 3: pagoda temple, brick houses, signpost, lamps, pines, rhododendron, clouds, peaks, and the trekker with idle, walk, run and jump. Build the trekker from code-made parts moved by code. The rest stays grey.
4. The broken bridge, matching image 2. Pick up a payment of NPR 1,500 with key trek-0042. Halfway, the money moves but the server crashes before it replies, and planks fall. The trace shows "attempt 1: no reply". Back at the checkpoint, retry with the same key. Cyan planks appear, the trace shows "same key found, returning the first result", and the parcel arrives. The ledger shows one entry. One plain sentence explains why that matters. Label it "Simulation" and "Concept, in development". Keep the rules in a tested state machine separate from the 3D code. A test must prove that ten retries still move the money once. Also colour the whole mountain, so no ground, tree or lamp is grey: grass, rock, snow near the top, pines, rhododendron and lit lamps all the way up (`finished(x)` in `build.ts`). Stay inside the phone limits with the phone held sideways too: phase 3 left 2 draw calls and 3,000 triangles there, so free some first.
5. The summit, matching image 4. Ringing the bell unfurls the flags and starts a four-second camera sweep that can be skipped, then shows resume, GitHub, LinkedIn, email, "Hire me" and "Start a project". Add the trail map so any stop can be reached directly. Also give the teahouse, base camp, Candeo camp and the stupa simple finished buildings from the concept scene, so nothing is grey at launch. Their interactive parts stay in phase 9.
6. Sound, off until the visitor turns it on, with mute always visible. One calm Himalayan instrumental that loops cleanly. Wind, footsteps for grass, wood, stone and snow, jump, landing, flags, bridge creak, pickup, crash, retry success and bell. Separate music and effects volume. Load audio only after it is turned on. Under 3 MB in total. Tell me exactly which files to download, and record each source and licence in ASSETS.md.
7. Phones and speed: tap to walk, three automatic quality levels, areas loaded when near, rendering paused in hidden tabs. Show before and after numbers.
8. Launch check: a loading screen that draws the trail, share image, page titles and descriptions, credits page, and privacy-friendly analytics. Remove reference/ and /dev/movement. Ask before deploying.
9. Moved into phase 16. Teahouse (CareGene Health's public App Store screenshots, only once I confirm permission), base camp (a tent falls and another replaces it, like a Kubernetes pod), and Candeo camp (a map board that opens the trekking website).


## Second round: a clear portfolio and a realistic mountain (from 29 Dec 2026)

Decided by Gaurav: name first on the home page, a natural and realistic look, up to 15 MB on a laptop and 6 MB on a phone before play, and pictures of Candeo and CareGene Health on the site.

One phase per session. Every look phase ends the same way: pictures of all six stops before and after, frame time measured old, new, old, new, and the numbers written in PROGRESS.md.

**The main risk is speed, not art.** The game already runs at about 59 frames a second on Gaurav's laptop at the high level, with nothing to spare. So each phase first frees the time it wants to spend, and every costly effect is for the high level only, or for nobody.

10. **Portfolio home page.** Name first, work with real pictures, more projects, experience and contact on one page. The game is one click away.
11. **Light and air.** Real sky picture for light and reflections, warm sun, blue haze, contact shadows, soft shadow edges, fog in the valley with sun shafts, windows that glow without burning white, colour grading. No new shapes. This changes the most for the least work, so it comes first.
12. **Trees, flowers and grass.** Pines and rhododendron from leaf cards with cut-out outlines, light through the leaves, wind that moves branch and leaf apart, and flat pictures of trees far away.
13. **Rock, ground, peaks and water.** Photo textures with height and roughness, real bumps in the cliff, broken ridges on the far peaks, wet stones, snow that sits on ledges, and a river with moving ripples and one true reflection.
14. **Buildings, bridge and cloth.** Worn wood, brick and plaster, carved windows with rooms lit behind them, prayer flags and bridge ropes that hang and swing by simple physics, tents that breathe in the wind, chimney smoke.
15. **Trekker and camera.** Better body, cloth and face, weight in starts, stops and landings, feet that meet the slope, a camera that eases and leans. Slight motion blur in a run and the bell sweep, high level only.
16. **Stops that show the work.** The floating scrolls go. Each stop gets a real thing to do and a panel with the same pictures as the home page. Teahouse: CareGene Health on a phone on the table. Bridge: Ekchoti, as now. Base camp: a tent falls and another goes up, like a Kubernetes pod. Candeo camp: a map board that opens the trekking site. Village: who Gaurav is. Summit: contact.
17. **Phones, new pictures, launch check.** Quality levels tuned again on a real Android phone, all still pictures and the share picture taken again, the site's purple matched to the new light, all tests, then ask before going live.

### Where each technique goes

The pictures to compare with, and which phase uses which, are in the table under "Look" in CLAUDE.md.

| Technique from Gaurav's list | Phase | Used for |
| --- | --- | --- |
| HDRI sky, bounced lighting, soft shadows, ambient occlusion | 11 | Everything |
| Volumetric fog and light, colour grading, emissive bloom | 11 | Valley mist, sun shafts, lamps |
| Alpha-cut foliage, instancing, subsurface scattering | 12 | Trees, flowers, grass. Also flags, tents and skin in 14 and 15 |
| Displacement, procedural noise and textures, normal and roughness maps, PBR materials | 13, 14 | Cliffs, ground, then buildings |
| Planar reflections, animated normals | 13 | The river only. A reflection draws the scene again, so there is one |
| Verlet physics, cloth simulation | 14 | Flags, bridge ropes, tents |
| Emissive maps, smoke | 14 | Lit rooms, chimneys |
| Rigged character, camera, motion blur | 15 | The trekker already has a skeleton and foot paths |
| Real 3D models, particles | 13 to 16 | Only where code cannot do it, CC0 first. Rain becomes blowing snow near the summit |

Added from three more reels (29 Dec 2026). Look in the code first: what is marked "in" is there already, so improve it, do not build it twice.

| Technique | Phase | Used for |
| --- | --- | --- |
| Slope-based snow | 13 | In (`ground.ts`). Compare the far peaks with `7-himalayan-town.jpg`: snow in the gullies, bare rock on the ridges |
| Domain warping: bending one noise pattern with another | 13 | Far peaks and cliffs, so ridges branch and never repeat. Worked out once at build time, so it costs no frame time |
| Flow maps | 13 | Ripples already run downhill (`River.tsx`). Add water that parts round stones, with foam behind them, only if it shows from the bridge |
| Atmospheric scattering | 11, 13 | In, as a cheap version (`air.ts`). Check the new peaks still fade to blue |
| Volumetric clouds | 13 | True ones cost too much here. Keep the cloud sheet (`Sky.tsx`) and add a few soft mist cards at the foot of the peaks, inside the frame time |
| Tracks and soft banks in snow | 13 | The path near the summit, painted in the ground shader |
| Stacked village (their "wave function collapse") | 14 | One small far hillside village, instanced, houses stacked by a simple fixed rule. The full algorithm is not needed. First thing to drop if triangles or draw calls run short |
| Gait, foot locking, stride matched to speed, counter-rotation | 15 | In (`pose.ts`). Keep them, and check the feet do not slide |
| Overlapping action | 15 | Scarf, jacket hem and backpack follow the body a moment late |
| Additive lean | 15 | Leaning into turns, and into starts and stops |
| Anticipation, hang time, landing recovery | 15 | A quick crouch as the jump starts, a softer top, knees that take the landing. The jump must still answer the key at once |
| Feet set to the ground surface | 15 | Each boot tilts to the stone or slope under it, not only to the slope ahead |
| Blowing snow in the light | 16 | Near the summit |
| Not used: ragdoll, fight moves, wall tricks, motion capture | none | Nobody fights or climbs walls here, and the trekker is made in code |
