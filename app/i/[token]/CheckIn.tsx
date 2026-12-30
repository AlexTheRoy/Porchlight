"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { agree, askForCall, edit, finish, reply, type Out } from "./actions";
import { progress, type State } from "@/lib/intake";
import { t, type Lang, type Word } from "@/lib/words";
export default function CheckIn({ token, lang, agency, phone, initial, done }: { token: string; lang: Lang; agency: string; phone: string; initial: State | null; done: boolean }) {
  const [s, set] = useState(initial), [over, setOver] = useState(done), [closed, setClosed] = useState(false), [err, setErr] = useState(""), [text, setText] = useState(""), [busy, go] = useTransition();
  const [products, setProducts] = useState<string[]>([]), [name, setName] = useState(""), [who, setWho] = useState("self");
  const end = useRef<HTMLDivElement>(null), box = useRef<HTMLTextAreaElement>(null), first = useRef(true);
  const w = (k: Word, v = {}) => t(lang, k, { agency, phone, ...v });
  useEffect(() => { if (first.current) { first.current = false; return; } if (s && s.step !== "review") { end.current?.scrollIntoView({ block: "nearest" }); box.current?.focus({ preventScroll: true }); } else window.scrollTo(0, 0); }, [s?.log.length, s?.step, over]);
  const run = (f: () => Promise<Out>) => go(async () => { setErr(""); try { const r = await f(); if (r.closed) setClosed(true); else if (r.error) setErr(r.error); else { if (r.state) set(r.state); if (r.done) setOver(true); } } catch { setErr(w("saveErr")); } });
  // Clear right away so anything typed while saving is kept. Put the answer back if saving fails.
  const send = (a: string) => { if (!a.trim() || busy) return; setText(""); let saved = false; run(async () => { try { const r = await reply(token, a); saved = !!r.state; return r; } finally { if (!saved) setText((now) => now || a); } }); };
  const at = over ? 5 : s ? progress(s) : -1;
  const head = <header><div className="in"><strong>{agency}</strong><ol className="steps">{w("steps").split("|").map((x, i) => <li key={x} className={(i <= at ? "on " : "") + (i === at ? "now" : "")} aria-current={i === at ? "step" : undefined}>{x}</li>)}</ol></div></header>;
  const foot = <p className="in note" style={{ padding: "0 16px 40px" }}>{phone && <><a href={"tel:" + phone}>{w("call")}</a>. </>}{w("emergency")}</p>;
  if (closed) return <>{head}<div className="panel"><p>{w("closed")}</p></div>{foot}</>;
  if (over) return <>{head}<div className="panel stack"><h1>{w("doneTitle")}</h1><p>{w("doneText")}</p></div>{foot}</>;
  if (!s) return <>{head}<div className="panel stack"><h1>{w("consentTitle")}</h1><ul className="plain">{(["consent1", "consent2", "consent3", "consent4"] as const).map((k) => <li key={k}>{w(k)}</li>)}</ul>{err && <p className="err" role="alert">{err}</p>}<button className="btn" disabled={busy} onClick={() => run(() => agree(token))}>{w("agree")}</button></div>{foot}</>;
  if (s.step === "review") {
    const list = (k: "doctors" | "meds") => <section className="sect"><h2>{w(k)}</h2><ul className="facts">{s[k].length ? s[k].map((i) => <li key={i.id}><span><strong>{i.name}</strong><br />{i.needs ? w("check") : i.detail}</span><button className="link" disabled={busy} aria-label={`${w("remove")} ${i.name}`} onClick={() => run(() => edit(token, { remove: [k, i.id] }))}>{w("remove")}</button></li>) : <li>{w("none")}</li>}</ul><button className="link" disabled={busy} onClick={() => run(() => edit(token, { go: k }))}>{w("addMore")}</button></section>;
    const one = (k: "pharmacy" | "move" | "worry", label: Word) => <section className="sect"><h2>{w(label)}</h2><p style={{ marginTop: 8, overflowWrap: "anywhere" }}>{s[k] || w("none")}</p><button className="link" disabled={busy} onClick={() => run(() => edit(token, { go: k }))}>{w("addMore")}</button></section>;
    return <>{head}<div className="panel"><h1>{w("askReview")}</h1>{list("doctors")}{list("meds")}{one("pharmacy", "pharmacy")}{one("move", "change")}{one("worry", "worry")}</div>
      <form className="panel stack" onSubmit={(e) => { e.preventDefault(); run(() => finish(token, { products, name, who })); }}><h2>{w("scopeTitle")}</h2><p>{w("scopeText")}</p>
        <div>{(["ma", "pdp", "medigap"] as const).map((p) => <label key={p} className="opt"><input type="checkbox" checked={products.includes(p)} onChange={(e) => setProducts(e.target.checked ? [...products, p] : products.filter((x) => x !== p))} />{w(p)}</label>)}</div>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}><legend className="label">{w("iAm")}</legend>{(["self", "rep"] as const).map((x) => <label key={x} className="opt"><input type="radio" name="who" checked={who === x} onChange={() => setWho(x)} />{w(x)}</label>)}</fieldset>
        <div><label htmlFor="sig">{w("signName")}</label><input id="sig" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} /></div>{err && <p className="err" role="alert">{err}</p>}
        <button className="btn" style={{ width: "100%" }} disabled={busy}>{w("finish")}</button><button type="button" className="link" disabled={busy} onClick={() => run(() => finish(token, null))}>{w("finishNoScope")}</button></form>{foot}</>;
  }
  const quick = s.step !== "help";
  return <>{head}<div className="panel"><div role="log" aria-live="polite">{s.log.map((m, i) => <p key={i} className={"bubble" + (m.who === "them" ? " me" : "")}>{m.text}</p>)}</div>
    <form className="answer" onSubmit={(e) => { e.preventDefault(); send(text); }}><div><label htmlFor="a" className="hide">{w("yourAnswer")}</label><textarea id="a" ref={box} rows={1} value={text} maxLength={600} placeholder={w("yourAnswer")} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text); } }} /></div><button className="btn" disabled={busy || !text.trim()}>{w("send")}</button></form>
    {quick && <div className="row" style={{ marginTop: 12 }}><button className="btn ghost" disabled={busy} onClick={() => send(w("no"))}>{w("no")}</button><button className="btn ghost" disabled={busy} onClick={() => send(w("unsure"))}>{w("unsure")}</button></div>}
    {err && <p className="err" role="alert" style={{ marginTop: 12 }}>{err}</p>}<div ref={end} style={{ marginTop: 14 }}>{s.wantsCall ? <p className="good" role="status">{w("callSaved")}</p> : <button className="link" disabled={busy} onClick={() => run(() => askForCall(token))}>{w("callMe")}</button>}</div></div>{foot}</>;
}
