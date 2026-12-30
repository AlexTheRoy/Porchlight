import type { Client } from "@/lib/clients";
import { PRODUCTS } from "@/lib/clients";
import { when } from "@/lib/clock";
import type { Item } from "@/lib/intake";
const Items = ({ title, list }: { title: string; list: Item[] }) => <section className="sect"><h2 style={{ fontSize: 26 }}>{title}</h2><ul className="facts">{list.length ? list.map((i) => <li key={i.id}><strong>{i.name}</strong><span>{i.needs ? <span className="tag hot">{title === "Medications" ? "Strength needed" : "Location needed"}</span> : i.detail}</span></li>) : <li>None listed</li>}</ul></section>;
export default function Facts({ c }: { c: Client }) {
  const s = c.data;
  if (!s) return <p className="box sect">Nothing here yet. Answers appear as soon as the client starts.</p>;
  const extra: [string, string][] = [["Wants help with", s.help], ["Current plan, in their words", s.planName], ["Pharmacy", s.pharmacy], ["Changes at home", s.move], ["Worried about", s.worry]];
  return <>{c.intake !== "done" && <p className="box sect">This check-in is not finished, so details may change.</p>}
    {s.wantsCall && <p className="flag"><strong>{c.first_name} would like a phone call.</strong></p>}
    {s.questions.length > 0 && <section className="sect"><h2 style={{ fontSize: 26 }}>Questions for you</h2><ul className="facts">{s.questions.map((x, i) => <li key={i}>{x}</li>)}</ul></section>}
    <Items title="Medications" list={s.meds} /><Items title="Doctors" list={s.doctors} />
    <section className="sect"><h2 style={{ fontSize: 26 }}>Good to know</h2><ul className="facts">{extra.map(([a, b]) => <li key={a}><strong>{a}</strong><span>{b || "Not mentioned"}</span></li>)}</ul></section>
    <section className="sect"><h2 style={{ fontSize: 26 }}>Scope of appointment</h2>{c.signed_at ? <ul className="facts"><li><strong>May discuss</strong><span>{c.products.map((p: string) => PRODUCTS[p]).join(", ")}</span></li><li><strong>Signed by</strong><span>{c.signer_name}{c.relationship === "rep" && ", authorized representative"}</span></li><li><strong>Signed</strong><span>{when(c.signed_at)} Central</span></li><li><strong>Form</strong><span>{c.form_version}</span></li></ul> : <p style={{ marginTop: 10 }}>Not signed. Get a signed scope before discussing Medicare Advantage or drug plans.</p>}</section></>;
}
