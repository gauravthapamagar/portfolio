/** Runs commands in one request to Upstash. Vercel's integration names the variables KV_*. */
export async function redis(...commands: (string | number)[][]): Promise<unknown[]> {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN
  if (!url || !token) throw new Error('Redis is not set up: see .env.example')
  const res = await fetch(`${url}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(commands),
    cache: 'no-store',
    signal: AbortSignal.timeout(5000),
  })
  if (!res.ok) throw new Error(`Redis answered ${res.status}`)
  const replies = (await res.json()) as { result?: unknown; error?: string }[]
  const failed = replies.find((r) => r.error)
  if (failed) throw new Error(failed.error)
  return replies.map((r) => r.result)
}
