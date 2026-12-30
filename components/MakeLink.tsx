"use client";
import { useActionState, useState } from "react";
import { makeLink } from "@/app/actions";
export default function MakeLink({ client, status }: { client: string; status: string | null }) {
  const [r, go, busy] = useActionState(makeLink, null), [copied, setCopied] = useState(false);
  const full = r?.link ? location.origin + r.link : "";
  return <form action={go} className="stack"><input type="hidden" name="client" value={client} />
    {full && <div className="stack"><p><strong>Copy this link now.</strong> For privacy it is shown only once. It works for 30 days.</p><code className="copy">{full}</code><button type="button" className="btn" onClick={async () => { try { await navigator.clipboard.writeText(full); setCopied(true); } catch { setCopied(false); } }}>{copied ? "Copied" : "Copy link"}</button></div>}
    <button className={"btn " + (full || status ? "ghost" : "")} disabled={busy}>{status ? "Create a new link" : "Create check-in link"}</button>
    {status && status !== "done" && !full && <p className="note">A new link turns off the current one.</p>}</form>;
}
