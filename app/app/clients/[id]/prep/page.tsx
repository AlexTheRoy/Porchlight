import Link from "next/link";
import { notFound } from "next/navigation";
import Facts from "@/components/Facts";
import Print from "@/components/Print";
import { requireUser } from "@/lib/auth";
import { getClient } from "@/lib/clients";
import { when } from "@/lib/clock";
export const metadata = { title: "Prep sheet" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser(), c = await getClient(u, (await params).id);
  if (!c) notFound();
  return <div style={{ maxWidth: 820 }}><p className="noprint"><Link href={"/app/clients/" + c.id}>Back to {c.first_name}</Link></p><div className="head" style={{ marginTop: 10 }}><div><h1>{c.first_name} {c.last_name}</h1><p>{c.county} County, born {c.birth_year}{c.lang === "es" && ", prefers Spanish"}{c.phone && `, ${c.phone}`}</p></div><Print /></div>
    <p className="note">Prep sheet for {u.agency}. {c.completed_at ? `Finished ${when(c.completed_at)} Central.` : "Not finished yet."} Shared by the client, not verified. Confirm medications and doctors before comparing plans.</p><Facts c={c} /></div>;
}
