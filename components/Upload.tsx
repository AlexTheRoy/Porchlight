"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { importClients } from "@/app/actions";
import { COUNTY_NAMES } from "@/lib/counties";
import { FIELDS, FIELD_LABEL, MAX_ROWS, guess, parseTable, review, type Mapping } from "@/lib/import";
const SAMPLE = "First name,Last name,Birth date,County,Phone,Email,Language,Plan status\r\nLori,Sample,04/12/1954,Williamson,512-555-0101,lori@example.com,English,Ending\r\nRosa,Ejemplo,1951,Webb,956-555-0102,,Spanish,Not sure\r\n";
const n = (x: number, one: string, many = one + "s") => `${x.toLocaleString("en-US")} ${x === 1 ? one : many}`;
async function read(file: File) {
  const b = new Uint8Array(await file.arrayBuffer());
  if (b[0] === 0x50 && b[1] === 0x4b || b[0] === 0xd0 && b[1] === 0xcf) throw new Error("That is an Excel workbook. In Excel, choose File, Save As, then CSV, and upload that file.");
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder("utf-16le").decode(b);
  try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { return new TextDecoder("windows-1252").decode(b); } // older Excel files
}
export default function Upload() {
  const [file, setFile] = useState<{ name: string; rows: string[][] } | null>(null), [map, setMap] = useState<Mapping | null>(null);
  const [county, setCounty] = useState(""), [err, setErr] = useState(""), [done, setDone] = useState<{ added: number; already: number } | null>(null), [busy, go] = useTransition();
  const r = useMemo(() => (file && map ? review(file.rows, map, county) : null), [file, map, county]);
  async function pick(f?: File) {
    setErr(""); setDone(null); setFile(null); setMap(null);
    if (!f) return;
    try {
      if (f.size > 5_000_000) throw new Error("That file is too large. Please keep it under 5 MB.");
      const rows = parseTable(await read(f));
      if (rows.filter((x) => x.some(Boolean)).length < 2) throw new Error("We found no clients in that file. The first row should be column names, with one client on each row below.");
      setFile({ name: f.name, rows }); setMap(guess(rows[0]));
    } catch (e) { setErr(e instanceof Error ? e.message : "We could not read that file."); }
  }
  const save = () => go(async () => {
    setErr("");
    try { const x = await importClients(r!.ready); if (x.error) setErr(x.error); else setDone({ added: x.added ?? 0, already: x.already ?? 0 }); }
    catch { setErr("We could not reach Porchlight. Please try again. Anyone already added will be skipped."); }
  });
  if (done && r) return <div className="box stack" role="status"><h2>{n(done.added, "client")} added</h2>
    {done.already > 0 && <p>{n(done.already, "person was", "people were")} already on your list, so we skipped them.</p>}
    {r.problems.length > 0 && <p>{n(r.problems.length, "row")} still {r.problems.length === 1 ? "needs" : "need"} a fix. Correct your file and upload it again. We will skip everyone already added.</p>}
    <div className="row"><Link className="btn" href="/app">See your clients</Link><button className="btn ghost" onClick={() => pick()}>Upload another file</button></div></div>;
  const tooMany = !!r && r.ready.length > MAX_ROWS;
  return <div className="stack">
    <div><label htmlFor="file">CSV file</label><input id="file" type="file" accept=".csv,.tsv,.txt,text/csv" onChange={(e) => pick(e.target.files?.[0])} aria-describedby="file-note" />
      <p id="file-note" className="note" style={{ marginTop: 8 }}>Each client needs a name, a birth date or year, and a county. Only the columns below are sent to Porchlight, and we keep the birth year, not the full date. <a download="porchlight-sample.csv" href={"data:text/csv;charset=utf-8," + encodeURIComponent(SAMPLE)}>Download a sample file</a></p></div>
    {file && map && r && <>
      <section className="sect"><h3>Check the columns</h3><p style={{ margin: "6px 0 16px" }}>We matched these from {file.name}. Change any that look wrong.</p>
        <div className="fields">{FIELDS.map((f) => <div key={f}><label htmlFor={"c-" + f}>{FIELD_LABEL[f]}</label><select id={"c-" + f} value={map[f]} onChange={(e) => setMap({ ...map, [f]: +e.target.value })}><option value={-1}>Not in my file</option>{file.rows[0].map((h, i) => <option key={i} value={i}>{h || `Column ${i + 1}`}</option>)}</select></div>)}
          <div><label htmlFor="c-fallback">County for rows without one</label><select id="c-fallback" value={county} onChange={(e) => setCounty(e.target.value)}><option value="">None</option>{COUNTY_NAMES.map((c) => <option key={c}>{c}</option>)}</select></div></div></section>
      <section className="sect stack" aria-live="polite"><h3>{n(r.ready.length, "client")} ready to add</h3>
        {r.repeats > 0 && <p>{n(r.repeats, "repeat")} in the file will be skipped.</p>}
        {r.ready.length > 0 && <ul className="facts">{r.ready.slice(0, 5).map((c, i) => <li key={i}><strong>{c.first} {c.last}</strong><span>Born {c.year}, {c.county} County{c.lang === "es" && ", Spanish"}{c.plan === "ending" && ", plan ending"}</span></li>)}{r.ready.length > 5 && <li>and {(r.ready.length - 5).toLocaleString("en-US")} more</li>}</ul>}
        {([["cannot be added yet", r.problems], ["will be added with a change", r.notes]] as const).map(([what, list]) => list.length > 0 && <div key={what}><h3>{n(list.length, "row")} {what}</h3><ul className="facts">{list.slice(0, 25).map((p) => <li key={p.row}><strong>Row {p.row}, {p.who}</strong><span>{p.why}</span></li>)}{list.length > 25 && <li>and {(list.length - 25).toLocaleString("en-US")} more</li>}</ul></div>)}
        {tooMany && <p className="err" role="alert">Please split this file. You can upload {MAX_ROWS.toLocaleString("en-US")} clients at a time.</p>}
        {r.ready.length > 0 && !tooMany && <button className="btn" onClick={save} disabled={busy}>{busy ? "One moment" : `Add ${n(r.ready.length, "client")}`}</button>}</section></>}
    {err && <p className="err" role="alert">{err}</p>}</div>;
}
