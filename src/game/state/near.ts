// Which stops are built right now. A stop exists while the camera could see any of it, so nothing appears before your eyes.

/** Stretches of the trail, in metres, where each place is built: from a little before it shows until after it is gone. game.test.ts has what was measured. */
const BUILT = {
  village: [[0, 28], [126, 150]],
  teahouse: [[0, 38], [124, 140]],
  bridge: [[0, 115], [152, 184]],
  tents: [[82, 143], [152, 178]],
  candeo: [[82, 155], [192, 999]], // seen from the summit while the camera sweeps
  stupa: [[42, 114]],
  summit: [[147, 999]],
} satisfies Record<string, [number, number][]>

export type Area = keyof typeof BUILT
export type Near = Record<Area, boolean>
const areas = Object.keys(BUILT) as Area[]

const KEEP = 4 // metres further before a place goes away, so standing on a border does not build it again and again
/** Returns `now` itself when nothing changed. */
export function nearAt(progress: number, now?: Near): Near {
  const next = Object.fromEntries(areas.map((area) => {
    const room = now?.[area] ? KEEP : 0
    return [area, BUILT[area].some(([from, to]) => progress >= from - room && progress <= to + room)]
  })) as Near
  return now && areas.every((area) => now[area] === next[area]) ? now : next
}
