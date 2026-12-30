import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { INTAKE_LABEL, listClients } from "@/lib/clients";
import { deadline } from "@/lib/clock";
export const metadata = { title: "Clients" };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; show?: string }> }) {
  const u = await requireUser(), sp = await searchParams, all = await listClients(u), d = deadline();
  const find = String(sp.q ?? "").trim().toLowerCase(), show = String(sp.show ?? "");
  const ending = (c: (typeof all)[number]) => c.plan_status === "ending" || !!c.data?.planEnding;
  const list = all.filter((c) => (!find || `${c.first_name} ${c.last_name} ${c.county}`.toLowerCase().includes(find)) && (show === "ending" ? ending(c) : show === "ready" ? c.intake === "done" && !c.contacted_at : true));
  return <><div className="head"><div><h1>Who needs you first</h1><p>{u.agency}{d.phase === "sep" && `. ${d.big} in the special enrollment period for ended plans.`}</p></div><div className="row"><Link className="btn ghost" href="/app/clients/import">Upload a list</Link><Link className="btn" href="/app/clients/new">Add a client</Link></div></div>
    <div className="stats"><div><b>{all.length}</b>clients</div><div><b>{all.filter(ending).length}</b>plan ending</div><div><b>{all.filter((c) => c.intake === "done").length}</b>finished check-in</div><div><b>{all.filter((c) => c.data?.wantsCall && !c.contacted_at).length}</b>waiting for a call</div></div>
    <form className="row" style={{ marginBottom: 14 }}><div style={{ flex: "1 1 240px" }}><label htmlFor="q">Find a client</label><input id="q" name="q" defaultValue={sp.q ?? ""} placeholder="Name or county" /></div><div style={{ flex: "0 1 230px" }}><label htmlFor="show">Show</label><select id="show" name="show" defaultValue={show}><option value="">Everyone</option><option value="ending">Plan ending</option><option value="ready">Ready to review</option></select></div><button className="btn ghost" style={{ alignSelf: "end" }}>Search</button><a href="/app/export" style={{ alignSelf: "end", padding: "12px 0" }}>Export to spreadsheet</a></form>
    {list.length ? <ul className="people">{list.map((c) => <li key={c.id}><Link prefetch={false} href={"/app/clients/" + c.id}><div><strong>{c.first_name} {c.last_name}</strong><div className="note">{c.county} County{c.lang === "es" && ", Spanish"}</div></div><div className="tags">{c.reasons.map((r) => <span key={r.label} className={"tag " + (/ending|call/i.test(r.label) && !c.contacted_at ? "hot" : "")}>{r.label}</span>)}</div><div className="note">{c.contacted_at ? "Contacted" : INTAKE_LABEL[c.intake] ?? "No check-in yet"}</div></Link></li>)}</ul>
      : <p className="box">{all.length ? "No clients match that search." : "Add your first client or upload a list, then create a check-in link to share with them."}</p>}</>;
}
