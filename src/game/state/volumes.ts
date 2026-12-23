/** From 0 to 1. */
export type Volumes = { music: number; effects: number }

const fair = (value: unknown, otherwise: number) => (typeof value === 'number' && value >= 0 && value <= 1 ? value : otherwise)
/** Reads saved volumes. Anything missing or odd gets the normal level. */
export function parseVolumes(raw: string | null): Volumes {
  let saved: Partial<Volumes> | null = null
  try { saved = JSON.parse(raw ?? 'null') } catch {}
  return { music: fair(saved?.music, 0.7), effects: fair(saved?.effects, 0.8) }
}
