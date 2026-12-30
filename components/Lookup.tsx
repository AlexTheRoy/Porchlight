"use client";
import { useState } from "react";
import type { County } from "@/lib/counties";
const n = (x: number) => x.toLocaleString("en-US");
export default function Lookup({ counties }: { counties: County[] }) {
  const [sel, set] = useState("Harris");
  const c = counties.find((x) => x.name === sel)!, top = counties.slice(0, 10);
  return <div className="two" style={{ marginTop: 40 }}>
    <div>
      <label htmlFor="county">County</label>
      <select id="county" value={sel} onChange={(e) => set(e.target.value)}>{[...counties].sort((a, b) => a.name.localeCompare(b.name)).map((x) => <option key={x.name} value={x.name}>{x.name} County</option>)}</select>
      <div aria-live="polite">
        {c.gone === 0 ? <p style={{ marginTop: 26, fontSize: 20 }}>No general Medicare Advantage plans were listed as leaving {c.name} County for 2027.</p> : <>
          <div className="big num">{c.hidden ? "Under 11" : n(c.members!)}</div>
          <p style={{ fontSize: 20, marginTop: 8 }}>{c.hidden ? `members in each plan leaving ${c.name} County. CMS hides the exact counts.` : `${c.minimum ? "or more " : ""}members were in plans leaving ${c.name} County`}</p>
          <div className="pair"><div><strong>{c.gone}</strong><div>{c.gone === 1 ? "plan" : "plans"} gone for 2027</div></div><div><strong>{c.plans2027}</strong><div>plans offered in 2027, compared with {c.plans2026} in 2026</div></div></div></>}
      </div>
    </div>
    <div><h3 style={{ marginBottom: 14 }}>Most members affected</h3>
      {top.map((x) => <button key={x.name} type="button" className="bar" aria-pressed={x.name === sel} onClick={() => set(x.name)}><span>{x.name}</span><i><i style={{ width: `${(x.members! / top[0].members!) * 100}%` }} /></i><b>{n(x.members!)}</b></button>)}
    </div>
  </div>;
}
