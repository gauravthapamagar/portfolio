# The Climb

The portfolio of Gaurav Thapa, software engineer, with a playable 3D game inside it. The home page shows his work first. In the game, The Climb, visitors walk a realistic Himalayan trail in the morning sun, and each stop is a piece of his work.

Audience, both equally: companies hiring for remote roles, and clients who need a website or app built. A visitor must understand who he is and reach the resume or contact within 10 seconds, without playing.

## Home page (approved by Gaurav on 29 Dec 2026, use it word for word)
- Header: "Gaurav Thapa"
- Bold line: "Software engineer. I take ideas all the way to launch."
- Buttons: "View my work" and "Play The Climb". Links in the top corner: "Work", "Resume", "Contact".
- Browser tab title: "Gaurav Thapa | Software Engineer", so his name is what search engines show.
- The top of "Selected work" shows at the bottom of the first screen. Below it: four pieces of work with real pictures, more projects, experience, contact.

## Humour
Light and dry, inside the game only. One short joke per stop at most, never hiding what the stop shows, and it must make sense to someone who is not a developer. Joke about bugs, servers and trekking. Never joke about clients, employers, health or Gaurav's skill. The resume, contact and CareGene parts stay serious.
- Loading: "Packing noodles and a backup server..."
- Falling off: "Rolled back to the last stable version."
- Bridge breaks: "It worked on my mountain."
- Retry works: "Paid once. Even the yak checked."
- Tent falls: "Tent down. Kubernetes already pitched another."
- Standing still: "Taking a tea break? Fair."
- Trail sign: "Summit: 2 hours. Developer estimate: 2 weeks."
- 404 page: "You left the trail. Even the yak is confused."

## Look
Natural and realistic, chosen by Gaurav on 29 Dec 2026. Phases 11 to 17 in PLAN.md get us there. The quality to aim for is set by these, picked by Gaurav. Open the pictures before any visual work and compare every result with them:

| Picture in `reference/look/` | From | Learn from it | Phases |
| --- | --- | --- | --- |
| `1-path-in-low-sun.jpg` **closest to our trail** | https://www.instagram.com/p/DhfmPpGgkrW/ | A dirt path through soft grass and flowers, long shadows, sun rays past a hazy mountain | 12, 13, all |
| `5-snow-rally.jpg` **a three.js game, like ours** | https://www.instagram.com/p/DhbFapateJF/ | Thin, uneven pines with snow on them, soft snow with blue shadows, broken ridges, haze between trees | 12, 13, 15 |
| `2-car-drift.jpg` | https://www.instagram.com/p/DhgBoAOhNxM/ | Its left half is what to avoid: cone trees and flat boxes. Its right half: real materials, contact shadows, smoke with body. Made in C++, so not all of it fits a browser | 13, 14, 15 |
| `4-night-city.jpg` | https://www.instagram.com/p/DhdsIP4JTkJ/ | Lit windows with depth, warm lamps against cool air, moving cloth, wet ground | 14, 15 |
| No picture: Instagram hides it | https://www.instagram.com/p/Dhei67tytqh/ | Not seen. By Gaurav's list, an old bike game remade: Verlet physics, real models, reflections, colour grading | 14 |
| `6-yatra.jpg` | https://yatrakathmandu.com | Nepali buildings, stupa and trees in natural light | 12, 14 |
| `7-himalayan-town.jpg` **same subject as ours, also three.js** | https://www.instagram.com/p/DhhOq-TS5Ju/ | Sharp ridges with snow lying in the gullies, warm sun on one side and blue shade on the other, mist rising at the foot of the peaks, stacked houses with deep lit windows. Ours stays in morning sun | 13, 14 |
| `8-movement.jpg` | https://www.instagram.com/p/DhibK6mTDEv/ | Movement only: weight, lean, and cloth that follows late. Its method list is in PLAN.md | 15 |
| `9-snow-road.jpg` | https://www.instagram.com/p/DhdtP5HztwM/ | Top half: packed snow with tracks, soft banks, blowing snow lit by the light, a scarf and coat pulled by the wind. Bottom half is what to avoid. Rendered in Blender, not live, so a browser gets near it, not level | 13, 14, 15, 16 |

Match their realism, not their subject: no cars, night city or neon here. Learn from them, never copy their models, pictures or code. The pictures belong to their makers and are only on Gaurav's laptop: git ignores the folder, so never commit or publish them.

The old concept pictures still set the layout of each stop, not the style. `reference/` was removed in phase 8. Bring it back with `git checkout d6ba717 -- reference`, and do not commit it again.

| Image in `reference/` | Shows |
| --- | --- |
| `1-start-screen.png` | Laptop start screen and the whole trail |
| `2-broken-bridge.png` | The bridge in play, with game panels |
| `3-trailhead.png` | Stop 1, the village up close |
| `4-summit.png` | The summit. In the game, keep the bell clear of the flags |
| `5-phone.png` | Phone start screen |

`reference/concept-scene.js` is the plain Three.js code that drew them, and `concept-screen.html` holds the panel styles and colours. Reuse the height function, trail curve, colours, buildings, bridge, flags and trekker rather than inventing new ones. The scene is unoptimised and still, so port it, don't paste it. ESLint should ignore `reference/`.

- Surfaces: photo textures under a free licence (CC0 first) for rock, bark, leaves, wood, brick and snow, mixed with the code-made ones in `src/game/world/surface.ts`. Every one goes in ASSETS.md first.
- Light: one warm low morning sun, a real sky for fill light, soft contact shadows, blue haze on far peaks, a sea of clouds below. Not pink or violet all over.
- Leaves and needles have real outlines and let light through. Nothing in view looks like a cone, a ball or a cut gem.
- Natural, slightly muted colours. Prayer flags and rhododendron are the bright spots. Every prop belongs in Nepal: prayer flags (blue, white, red, green, yellow, in that order), rhododendron, pine, pagoda temple, brick houses with carved windows, teahouse, stone steps, suspension bridge, stupa, Dhaka topi.
- Something always moves: flags, trees, clouds, smoke, lamps.
- Bloom only on lamps, windows and checkpoints, and never burnt to plain white.
- Never: neon grids, floating cubes, particle backgrounds, gradient text, glass cards, stock sci-fi, mismatched asset packs, heavy blur, lorem ipsum.

## Stack
This is an existing portfolio repo. We keep its base and replace its design.

| | |
| --- | --- |
| Keep | Next.js App Router, React, TypeScript 5, Tailwind CSS 4, pnpm, ESLint 9, `src/` layout, SEO metadata, lucide-react, react-icons for brand logos |
| Upgrade first | next and eslint-config-next 16.2.6 to 16.5.3, react and react-dom 19.2.4 to 19.3.1. ecctrl needs React 19.2.7 or newer |
| Add | three 0.187.0, @react-three/fiber 9.8.2, @react-three/drei 10.7.9, @react-three/rapier 2.2.0, @react-three/postprocessing 3.2.2, postprocessing 6.39.6, ecctrl 2.0.2, three-custom-shader-material 6.4.0, gsap 3.15.1, zustand 5.1.1, howler 2.2.4 |
| Add for development | @types/three 0.187.0, @types/howler 2.2.13, vitest, @playwright/test |
| Remove once nothing imports them | framer-motion, tw-animate-css, geist, shadcn, the unused card component, and Base UI, class-variance-authority or shadcn components the new design does not use |

The "Upgrade" and "Add" versions were installed together with pnpm on 23 Dec 2026, in a copy of this stack, and passed build, lint and a movement test. Use `pnpm add -E` so versions stay exact.

- Do not carry over the old look: no ParticleField, cursor glow, orbs, beams, morphing text, tilt cards, or dark green and cyan theme.
- One animation system: GSAP for camera and panels, CSS for small hovers. Do not mix in Framer Motion.
- Fonts: Bricolage Grotesque for text and JetBrains Mono for the trace panel, both through `next/font/google`.

### Structure
- `src/app/page.tsx`: home page as server-rendered HTML; the game loads only when asked for
- `src/app/_work/`: the work on the home page and its pictures. `src/app/_contact/`: the contact part, shared with the resume page
- `src/app/resume/page.tsx`: full resume, projects and contact
- `src/app/credits/page.tsx`: asset credits
- `src/game/`: `world/`, `player/`, `stops/`, `ui/`, `audio/`, `state/`
- `src/content/profile.ts`: every personal fact and line of copy

### Known traps
- Do not upgrade three to 0.188: `postprocessing` 6.39.6 requires a version below it. Do not force past peer dependency errors.
- ecctrl 2.0.2 does not read the keyboard itself. Call `setMovement()` every frame, as in `reference/movement-example.tsx.txt`, which is tested (it ends in .txt so the type check skips it).
- `PCFSoftShadowMap` was removed from three. Use `<Canvas shadows="percentage">`.
- WebGL renderer, not WebGPU. Load the game with `next/dynamic` and `ssr: false` from a client component.
- These libraries change often. Read the types in `node_modules` before using an API you are unsure of.

## Controls
| Action | Keyboard | Phone |
| --- | --- | --- |
| Walk | Arrow keys or WASD | Joystick, or tap the ground |
| Run | Hold Shift while walking | Push the joystick to its edge, or double-tap the ground |
| Jump | Space | Jump button |
| Use or talk | E or Enter | Tap the prompt |
| Back to checkpoint | R | Menu |
| Trail map | M | Map button |
| Pause and settings | Esc | Menu button |

Movement is relative to the camera. The trail gently pulls the player back; there are no invisible walls on it. Start at walk 2 m/s, run 5 m/s, jump about 1.7 m, then tune by feel. Game keys never scroll the page, never fire inside a form or dialog, and are cleared when the window loses focus. Show the controls once at the start and always in the pause menu.

## Code rules
- Never set React state or allocate objects inside `useFrame`. Use refs and reuse vectors.
- Smooth with `1 - Math.exp(-k * dt)` so it feels the same at 30 and 120 fps.
- Repeated things (trees, rocks, flags, lamps) are instanced. Dispose what you remove.
- Game rules live in plain TypeScript with unit tests, separate from 3D components.
- All personal facts and copy live in one file, `src/content/profile.ts`, used by both the resume page and the game.

## Limits
| | Laptop | Mid-range Android |
| --- | --- | --- |
| Frame rate | 60 fps | 30 fps or more |
| Download before play | under 15 MB | under 6 MB |
| Home and resume pages, without the game | under 1 MB | under 1 MB |
| Triangles in view | under 300,000 | under 120,000 |
| Draw calls | under 150 | under 80 |

A headless browser has no real GPU, so never report its frame rate as the result. Ask Gaurav to read the debug panel on his laptop and phone.

## Always true
- "View my work", "Play The Climb", "Work", "Resume" and "Contact" are real HTML and visible on the first screen. The work itself is on the home page, without playing. The resume page is server-rendered, works with JavaScript off, and is never blocked by 3D.
- No WebGL, a failed load or a crash in the game leads to the resume page, never to a blank screen.
- The work is always offered before the game. With reduced motion on, also remove camera sweeps, shake and motion blur.
- Everything can be reached by keyboard. Text is real text with good contrast.

## Truth
- Do not state where Gaurav is from or lives, anywhere on the site, unless he asks. The scenery is Nepali; stop 1 is called "Trailhead", not a real town.
- Never invent numbers, clients, reviews, dates or achievements. If a fact is missing, ask.
- Ekchoti is planned, not built. Its scene says "Concept, in development" and has no project link until Gaurav gives one.
- The bridge and base camp scenes carry a visible "Simulation" label.
- CareGene: only what its public App Store page shows, including its pictures (allowed, Gaurav said so on 29 Dec 2026). No internal architecture, names, code, screenshots of internal tools or patient data.

## Safety
- The old site stays live on the main branch until launch. Work only on the `the-climb` branch. Do not deploy, push, change DNS or delete existing files without a yes.
- Every model, font and sound goes in `ASSETS.md` with its source link, author and licence before it is used.
