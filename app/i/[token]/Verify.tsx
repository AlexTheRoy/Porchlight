"use client";
import { useActionState } from "react";
import { verify } from "./actions";
import { t, type Lang } from "@/lib/words";
export default function Verify({ token, lang, agency, phone }: { token: string; lang: Lang; agency: string; phone: string }) {
  const [r, go, busy] = useActionState(verify, null);
  if (r?.closed) return <div className="panel"><p>{t(lang, "closed")}</p></div>;
  return <form action={go} className="panel stack"><h1>{t(lang, "verifyTitle")}</h1><p>{t(lang, "verifyText", { agency })}</p><input type="hidden" name="token" value={token} />
    <div><label htmlFor="year">{t(lang, "birthYear")}</label><input id="year" name="year" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} required autoComplete="bday-year" /></div>{r?.error && <p className="err" role="alert">{r.error}</p>}<button className="btn" disabled={busy}>{t(lang, "continue")}</button>
    {phone && <p><a href={"tel:" + phone}>{t(lang, "call", { agency, phone })}</a></p>}</form>;
}
