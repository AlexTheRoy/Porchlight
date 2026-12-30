"use client";
import { useActionState, type ReactNode } from "react";
import type { Result } from "@/app/actions";
export default function Form({ action, children, button, className = "fields", kind = "" }: { action: (p: Result, f: FormData) => Promise<Result>; children?: ReactNode; button: string; className?: string; kind?: string }) {
  const [r, go, busy] = useActionState(action, null);
  if (r?.ok && className.includes("once")) return <p className="good" role="status">{r.ok}</p>;
  return <form action={go} className={className}>{children}
    <button className={"btn full " + kind} disabled={busy}>{busy ? "One moment" : button}</button>
    {(r?.error || r?.ok) && <p className={"full " + (r.error ? "err" : "good")} role={r.error ? "alert" : "status"}>{r.error ?? r.ok}</p>}
  </form>;
}
