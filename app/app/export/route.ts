import { currentUser } from "@/lib/auth";
import { listClients, PRODUCTS } from "@/lib/clients";
import { audit } from "@/lib/db";
import { csv } from "@/lib/csv";
import type { Item } from "@/lib/intake";
export async function GET() {
  const u = await currentUser();
  if (!u) return new Response("Please sign in", { status: 401 });
  const items = (l?: Item[]) => (l ?? []).map((i) => i.name + (i.needs ? " (needs detail)" : i.detail ? ` (${i.detail})` : "")).join("; ");
  const rows = (await listClients(u)).map((c) => [c.first_name, c.last_name, c.birth_year, c.county, c.lang, c.phone, c.email, c.plan_status === "ending" || c.data?.planEnding ? "yes" : "", c.data?.planName, items(c.data?.meds), items(c.data?.doctors), c.data?.pharmacy, c.data?.move, c.data?.worry, c.data?.questions.join("; "), c.data?.wantsCall ? "yes" : "", c.intake ?? "", (c.products ?? []).map((p: string) => PRODUCTS[p]).join("; "), c.signer_name, c.signed_at ? new Date(c.signed_at).toISOString() : "", c.contacted_at ? "yes" : ""]);
  await audit("exported clients", { agency: u.agencyId, user: u.id });
  return new Response("\ufeff" + csv([["First name", "Last name", "Birth year", "County", "Language", "Phone", "Email", "Plan ending", "Plan name", "Medications", "Doctors", "Pharmacy", "Changes at home", "Worried about", "Questions", "Wants a call", "Check-in", "Scope products", "Scope signed by", "Scope signed at", "Contacted"], ...rows]), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="porchlight-clients.csv"' } });
}
