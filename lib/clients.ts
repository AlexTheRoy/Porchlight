import "server-only";
import { q, audit, isUuid, type Row } from "./db";
import { open } from "./crypto";
import { priority, type State } from "./intake";
import type { User } from "./auth";
const SELECT = `select c.*, i.id intake_id, i.status intake, i.state, i.completed_at, i.expires_at, s.products, s.signer_name, s.relationship, s.signed_at, s.form_version
 from clients c left join lateral (select * from intakes where client_id=c.id and status<>'revoked' order by (state is not null) desc, created_at desc limit 1) i on true
 left join lateral (select * from scopes where client_id=c.id order by signed_at desc limit 1) s on true`;
export type Client = Row & { data: State | null; score: number; reasons: { label: string }[] };
const shape = (r: Row): Client => {
  const data = r.state ? open<State>(r.state, r.intake_id) : null;
  return { ...r, data, ...priority(r as any, data) } as Client;
};
export async function listClients(u: User) {
  const rows = await q(`${SELECT} where c.agency_id=$1`, [u.agencyId]);
  return rows.map(shape).sort((a, b) => b.score - a.score || +!!a.contacted_at - +!!b.contacted_at || a.last_name.localeCompare(b.last_name));
}
/** Always scoped to the signed-in agency. */
export async function getClient(u: User, id: string) {
  if (!isUuid(id)) return null;
  const [r] = await q(`${SELECT} where c.agency_id=$1 and c.id=$2`, [u.agencyId, id]);
  if (!r) return null;
  await audit("viewed client", { agency: u.agencyId, user: u.id, client: id });
  return shape(r);
}
export const INTAKE_LABEL: Record<string, string> = { sent: "Link created", started: "In progress", done: "Finished" };
export const PRODUCTS: Record<string, string> = { ma: "Medicare Advantage (Part C)", pdp: "Drug plan (Part D)", medigap: "Medicare Supplement" };
