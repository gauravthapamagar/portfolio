"use client";
import { useRouter } from "next/navigation";
import { signIn, signOut } from "next-auth/react";
import { useState, useSyncExternalStore } from "react";
import { EXCLUDE } from "@/analytics/Tracker";

const PAGE = "/admin/analytics";

export function SignIn() {
  return <button type="button" className="btn btn-main cursor-pointer" onClick={() => signIn("github", { callbackUrl: PAGE })}>Sign in with GitHub</button>;
}

export function SignOut() {
  return <button type="button" className="min-h-11 cursor-pointer font-semibold underline underline-offset-4" onClick={() => signOut({ callbackUrl: PAGE })}>Sign out</button>;
}

const CHANGED = "exclude-changed";
const subscribe = (update: () => void) => {
  window.addEventListener(CHANGED, update);
  return () => window.removeEventListener(CHANGED, update);
};
const isExcluded = () => { try { return !!localStorage.getItem(EXCLUDE); } catch { return false; } };

export function ExcludeDevice() {
  const excluded = useSyncExternalStore(subscribe, isExcluded, () => false);
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 font-medium">
      <input type="checkbox" className="size-5 accent-ink" checked={excluded} onChange={(e) => {
        try {
          if (e.target.checked) localStorage.setItem(EXCLUDE, "1");
          else localStorage.removeItem(EXCLUDE);
        } catch {}
        window.dispatchEvent(new Event(CHANGED));
      }} />
      Do not count my visits from this browser
    </label>
  );
}

export function DeleteMessage({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "deleting" | "failed">("idle");
  const remove = async () => {
    if (!confirm(`Delete the message from ${name}?`)) return;
    setState("deleting");
    try {
      const res = await fetch("/api/admin/messages", { method: "DELETE", body: JSON.stringify({ id }) });
      if (!res.ok) throw new Error();
      router.refresh();
    } catch { setState("failed"); }
  };
  return (
    <button type="button" onClick={remove} disabled={state === "deleting"} aria-label={`Delete the message from ${name}`} className="min-h-11 shrink-0 cursor-pointer font-semibold text-seal underline underline-offset-4">
      {state === "deleting" ? "Deleting..." : state === "failed" ? "Failed, try again" : "Delete"}
    </button>
  );
}
