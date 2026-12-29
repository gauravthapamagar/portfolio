import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { isAdmin } from "@/analytics/auth";
import { loadEvents } from "@/analytics/events";
import { loadMessages } from "@/analytics/messages";
import { summarize, type Count } from "@/analytics/stats";
import { DAY, KEEP_DAYS, TIME_ZONE, dayOf, parseRange, type Range } from "@/analytics/time";
import { DeleteMessage, ExcludeDevice, SignIn, SignOut } from "./Controls";

export const metadata: Metadata = { title: "Analytics", description: null, robots: { index: false, follow: false } };

const PAGE = "/admin/analytics";
const CARD = "min-w-0 rounded-xl border border-lilac bg-white p-5";
const TAB = "grid min-h-11 place-items-center rounded-lg px-4 font-semibold aria-[current]:bg-ink aria-[current]:text-white";
const time = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit" });
const date = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, month: "short", day: "numeric" });
const RANGES = [["today", "Today"], ["7", "7 days"], ["30", "30 days"]] as const;

function Shell({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="min-h-svh bg-paper text-ink">
      <header className="bg-ink text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <h1 className="text-2xl font-extrabold tracking-tight">Analytics</h1>
          {action}
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  if (!(await isAdmin())) {
    return (
      <Shell>
        <p>This page is private.</p>
        {query.error && <p role="alert" className="font-semibold text-seal">Sign in did not work, or that GitHub account has no access.</p>}
        <SignIn />
      </Shell>
    );
  }

  const now = new Date().getTime();
  const range = parseRange(query, now);
  const instagramOnly = query.instagram === "1";
  const [from, to] = [range.days[0], range.days[range.days.length - 1]];
  const link = (name: string, instagram: boolean) =>
    `${PAGE}?${new URLSearchParams({ range: name, ...(name === "custom" && { from, to }), ...(instagram && { instagram: "1" }) })}`;

  return (
    <Shell action={<SignOut />}>
      <nav aria-label="Filters" className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex rounded-lg border border-lilac bg-white">
          {RANGES.map(([name, label]) => (
            <Link key={name} href={link(name, instagramOnly)} prefetch={false} aria-current={range.name === name ? "true" : undefined} className={TAB}>{label}</Link>
          ))}
        </div>
        <form action={PAGE} key={`${from}${to}`} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="range" value="custom" />
          {instagramOnly && <input type="hidden" name="instagram" value="1" />}
          {([["from", "From", from], ["to", "To", to]] as const).map(([name, label, value]) => (
            <input key={name} type="date" name={name} aria-label={label} required defaultValue={value} min={dayOf(now - (KEEP_DAYS - 1) * DAY)} max={dayOf(now)} className="min-h-11 rounded-lg border border-lilac bg-white px-2" />
          ))}
          <button className={`${TAB} cursor-pointer border border-lilac bg-white`} aria-current={range.name === "custom" ? "true" : undefined}>Show</button>
        </form>
        <Link href={link(range.name, !instagramOnly)} prefetch={false} role="switch" aria-checked={instagramOnly} className={`${TAB} border border-lilac bg-white aria-checked:bg-ink aria-checked:text-white`}>Instagram only</Link>
      </nav>

      <Suspense key={`${from}${to}${instagramOnly}`} fallback={<Loading />}>
        <Report range={range} instagramOnly={instagramOnly} />
      </Suspense>
      <Suspense fallback={<Loading />}><Messages /></Suspense>
      <ExcludeDevice />
    </Shell>
  );
}

const Loading = () => <p role="status" className={`${CARD} animate-pulse py-12 text-center text-muted motion-reduce:animate-none`}>Loading...</p>;

function Failed({ what }: { what: string }) {
  return (
    <div role="alert" className={CARD}>
      <p className="font-semibold">{what} did not load.</p>
      <p className="mt-1 text-muted">Check the Redis settings in Vercel, then <a href={PAGE} className="font-semibold underline underline-offset-4">try again</a>.</p>
    </div>
  );
}

/** Null when the store cannot be read. The reason goes to the server log. */
const orNull = <T,>(work: Promise<T>) => work.catch((e: unknown) => { console.error(e); return null; });

async function Report({ range, instagramOnly }: { range: Range; instagramOnly: boolean }) {
  const events = await orNull(loadEvents(range.days));
  if (!events) return <Failed what="The numbers" />;
  const s = summarize(events, range.days, instagramOnly);

  return (
    <>
      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Tile label="Total views" value={s.views} />
        <Tile label="Unique visitors" value={s.visitors}>
          <details>
            <summary className="cursor-pointer underline decoration-dotted underline-offset-4">estimated</summary>
            Visitors are counted per day, so one person who comes back on another day counts again.
          </details>
        </Tile>
        <Tile label="Instagram visitors" value={s.instagram} beside={`${s.instagramShare}% of all visitors`}>
          Minimum count. Some Instagram visits may appear as Direct/unknown.
        </Tile>
      </dl>

      {s.visits === 0 ? (
        <p className={`${CARD} py-12 text-center`}>No {instagramOnly ? "Instagram " : ""}visits in these dates yet.</p>
      ) : (
        <>
          <OverTime slots={s.overTime} />
          <div className="grid gap-4 md:grid-cols-2">
            <Bars title="Sources" unit="visits" rows={s.sources} />
            <Bars title="Top pages" unit="views" rows={s.pages} />
            <Bars title="Top clicks" unit="clicks" rows={s.clicks} />
            <Bars title="Devices" unit="visits" rows={s.devices} />
            <Bars title="Browsers" unit="visits" rows={s.browsers} />
            <Bars title="Countries" unit="visits" rows={s.countries} />
          </div>
          <section className={CARD}>
            <h2 className="text-lg font-bold">Recent visits</h2>
            <ul className="mt-2 divide-y divide-lilac">
              {s.recent.map((v) => (
                <li key={v.id} className="py-2.5 wrap-anywhere">
                  {v.text}, <time dateTime={new Date(v.time).toISOString()} className="whitespace-nowrap text-muted">{range.days.length > 1 && `${date.format(v.time)}, `}{time.format(v.time)}</time>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </>
  );
}

function Tile({ label, value, beside, children }: { label: string; value: number; beside?: string; children?: ReactNode }) {
  return (
    <div className={CARD}>
      <dt className="font-semibold">{label}</dt>
      <dd>
        <span className="text-4xl font-extrabold">{value.toLocaleString("en-US")}</span>
        {beside && <span className="ml-2 font-medium">{beside}</span>}
        {children && <div className="mt-1 text-sm text-muted">{children}</div>}
      </dd>
    </div>
  );
}

function OverTime({ slots }: { slots: Count[] }) {
  const most = Math.max(1, ...slots.map((s) => s.count));
  const label = (name: string) => (name.includes(":") ? name : date.format(new Date(`${name}T00:00:00Z`)));
  return (
    <section className={CARD}>
      <h2 className="text-lg font-bold">Visits over time</h2>
      <p className="text-sm text-muted">Most: {most}</p>
      <div aria-hidden className="mt-3 flex h-40 gap-px border-b border-muted sm:gap-0.5">
        {slots.map((s, i) => (
          <div key={s.name} className="group relative flex h-full flex-1 items-end hover:bg-lilac/40">
            <div className="mx-auto w-full max-w-8 rounded-t bg-[#6b4a86]" style={{ height: `${(s.count / most) * 100}%` }} />
            <span className={`pointer-events-none absolute top-0 z-10 hidden rounded bg-ink px-2 py-1 text-sm whitespace-nowrap text-white group-hover:block ${i < slots.length / 2 ? "left-0" : "right-0"}`}>{label(s.name)}: {s.count}</span>
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-1 flex justify-between text-sm text-muted"><span>{label(slots[0].name)}</span><span>{label(slots[slots.length - 1].name)}</span></div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-semibold">Show as a table</summary>
        <table className="mt-2 w-full max-w-xs text-left">
          <thead><tr><th scope="col">Time</th><th scope="col">Visits</th></tr></thead>
          <tbody>{slots.map((s) => <tr key={s.name}><td>{label(s.name)}</td><td>{s.count}</td></tr>)}</tbody>
        </table>
      </details>
    </section>
  );
}

function Bars({ title, unit, rows }: { title: string; unit: string; rows: Count[] }) {
  const most = rows[0]?.count ?? 1;
  return (
    <section className={CARD}>
      <h2 className="flex justify-between text-lg font-bold">{title}<span className="text-sm font-medium text-muted">{unit}</span></h2>
      {rows.length === 0 && <p className="mt-2 text-muted">None yet.</p>}
      <ul className="mt-2 space-y-2.5">
        {rows.map((r) => (
          <li key={r.name}>
            <div className="flex justify-between gap-4"><span className="wrap-anywhere">{r.name}</span><b>{r.count}</b></div>
            <div aria-hidden className="mt-1 h-2 rounded-r bg-[#6b4a86]" style={{ width: `${(r.count / most) * 100}%` }} />
          </li>
        ))}
      </ul>
    </section>
  );
}

async function Messages() {
  const messages = await orNull(loadMessages());
  if (!messages) return <Failed what="The messages" />;
  return (
    <section className={CARD}>
      <h2 className="text-lg font-bold">Say hi messages</h2>
      <p className="text-sm text-muted">Self-reported, unverified. Not linked to any visit.</p>
      {messages.length === 0 && <p className="mt-3">No messages yet.</p>}
      <ul className="mt-2 divide-y divide-lilac">
        {messages.map((m) => (
          <li key={m.id} className="flex items-start justify-between gap-4 py-2.5">
            <div className="min-w-0 wrap-anywhere">
              <b>{m.name}</b> <span className="text-sm text-muted">{date.format(new Date(`${m.day}T00:00:00Z`))}</span>
              {m.message && <p className="whitespace-pre-line">{m.message}</p>}
            </div>
            <DeleteMessage id={m.id} name={m.name} />
          </li>
        ))}
      </ul>
    </section>
  );
}
