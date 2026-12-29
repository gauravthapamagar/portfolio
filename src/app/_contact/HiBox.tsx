"use client";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { X } from "lucide-react";
import { profile } from "@/content/profile";

const { hi } = profile;
const HIDDEN = "hi-hidden";
const never = () => () => {};
const isHidden = () => { try { return localStorage.getItem(HIDDEN) === "1"; } catch { return false; } };

const FIELD = "mt-1 block w-full rounded-lg border-2 border-lilac/60 bg-transparent px-3 py-2 text-white";

export default function HiBox() {
  // Not in the server's HTML: it cannot send anything until JavaScript runs
  const hiddenBefore = useSyncExternalStore(never, isHidden, () => true);
  const [dismissed, setDismissed] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed" | "tooMany">("idle");
  if (hiddenBefore || dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    try { localStorage.setItem(HIDDEN, "1"); } catch {}
  };
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)));
    setState("sending");
    try {
      const res = await fetch("/api/hi", { method: "POST", body });
      setState(res.ok ? "sent" : res.status === 429 ? "tooMany" : "failed");
    } catch { setState("failed"); }
  };

  return (
    <section aria-labelledby="hi" className="relative mt-10 max-w-md rounded-xl border-2 border-lilac/40 p-5">
      <button type="button" onClick={dismiss} aria-label={hi.dismiss} className="absolute top-2 right-2 grid size-11 cursor-pointer place-items-center"><X size={18} aria-hidden /></button>
      <h3 id="hi" className="text-xl font-bold">{hi.title}</h3>
      {state !== "sent" && (
        <form onSubmit={submit} className="mt-1 space-y-4">
          <p className="pr-8 text-lilac">{hi.text}</p>
          <label className="block font-medium">{hi.name}<input name="name" required maxLength={60} autoComplete="off" className={FIELD} /></label>
          <label className="block font-medium">{hi.message}<textarea name="message" maxLength={500} rows={2} className={FIELD} /></label>
          <div hidden><input name="website" tabIndex={-1} autoComplete="off" aria-hidden /></div>
          <button disabled={state === "sending"} className="btn cursor-pointer">{state === "sending" ? hi.sending : hi.send}</button>
        </form>
      )}
      <p role="status" className="mt-3 font-medium empty:hidden">{state === "idle" || state === "sending" ? null : hi[state]}</p>
    </section>
  );
}
