import Link from "next/link";
import { notFound } from "next/navigation";
import Facts from "@/components/Facts";
import Form from "@/components/Form";
import MakeLink from "@/components/MakeLink";
import { requireUser } from "@/lib/auth";
import { getClient, INTAKE_LABEL } from "@/lib/clients";
import { county } from "@/lib/counties";
import { deleteClient, setContacted } from "../../../actions";
export const metadata = { title: "Client" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const c = await getClient(await requireUser(), (await params).id);
  if (!c) notFound();
  const k = county(c.county);
  return <><p className="noprint"><Link href="/app">All clients</Link></p><div className="head" style={{ marginTop: 10 }}><div><h1>{c.first_name} {c.last_name}</h1><p>{c.county} County, born {c.birth_year}{c.lang === "es" && ", prefers Spanish"}</p></div><Link className="btn" href={`/app/clients/${c.id}/prep`}>Open prep sheet</Link></div>
    <div className="tags">{c.reasons.map((r) => <span key={r.label} className="tag hot">{r.label}</span>)}</div>
    <div className="side"><div><Facts c={c} /></div><aside className="stack sect">
      <div className="box stack"><h3>Check-in</h3><p>{INTAKE_LABEL[c.intake] ?? "Not sent yet"}</p><MakeLink client={c.id} status={c.intake} /></div>
      <div className="box stack"><h3>Contact</h3>{c.phone && <p><a href={"tel:" + c.phone}>{c.phone}</a></p>}{c.email && <p style={{ overflowWrap: "anywhere" }}><a href={"mailto:" + c.email}>{c.email}</a></p>}{!c.phone && !c.email && <p>No phone or email saved.</p>}<form action={setContacted}><input type="hidden" name="client" value={c.id} /><input type="hidden" name="on" value={c.contacted_at ? "0" : "1"} /><button className="btn ghost">{c.contacted_at ? "Mark as not contacted" : "Mark as contacted"}</button></form></div>
      {k && k.gone > 0 && <div className="box"><h3>{c.county} County in 2027</h3><p style={{ marginTop: 8 }}>{k.gone} general Medicare Advantage {k.gone === 1 ? "plan is" : "plans are"} gone. {k.plans2027} are offered.</p></div>}
      <details><summary>Delete this client</summary><p>This permanently removes their answers and signed scope. Check your record-keeping rules first.</p><Form action={deleteClient} button="Delete client" className="stack" kind="danger"><input type="hidden" name="client" value={c.id} /><div><label htmlFor="confirm">Type DELETE</label><input id="confirm" name="confirm" autoComplete="off" /></div></Form></details></aside></div></>;
}
