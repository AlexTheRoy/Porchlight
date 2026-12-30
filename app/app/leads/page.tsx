import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { when } from "@/lib/clock";
export const metadata = { title: "Requests" };
export default async function Page() {
  if (!(await requireUser()).isOwner) notFound();
  const rows = await q("select * from leads order by created_at desc limit 500");
  return <><h1>Agencies asking for a call</h1>{rows.length ? <ul className="facts sect">{rows.map((r) => <li key={r.id}><div><strong>{r.agency}</strong><div>{r.name}, <a href={"mailto:" + r.email}>{r.email}</a></div>{r.counties && <div className="note">{r.counties}</div>}</div><span className="note">{when(r.created_at)}</span></li>)}</ul> : <p className="box sect">Requests from the public page will show up here.</p>}</>;
}
