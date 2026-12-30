import "server-only";
import { cookies } from "next/headers";
import { q } from "./db";
import { hashToken, open, safeEqual, sign } from "./crypto";
import type { State } from "./intake";
import type { Lang } from "./words";
export type Loaded = { id: string; clientId: string; agencyId: string; status: string; version: number; consent: boolean; lang: Lang; firstName: string; birthYear: number; ending: boolean; agency: string; phone: string; fails: number; state: State | null };
export async function load(token: string): Promise<Loaded | null> {
  if (!/^[\w-]{43}$/.test(token)) return null;
  const [r] = await q(`select i.*, c.first_name,c.birth_year,c.lang,c.plan_status,a.name aname,a.phone aphone from intakes i join clients c on c.id=i.client_id join agencies a on a.id=i.agency_id
    where i.token_hash=$1 and i.status<>'revoked' and i.expires_at>now()`, [hashToken(token)]);
  if (!r || r.failed_checks >= 6) return null;
  return { id: r.id, clientId: r.client_id, agencyId: r.agency_id, status: r.status, version: r.version, consent: !!r.consent_at, lang: r.lang, firstName: r.first_name, birthYear: r.birth_year, ending: r.plan_status === "ending", agency: r.aname, phone: r.aphone, fails: r.failed_checks, state: r.state ? open<State>(r.state, r.id) : null };
}
const NAME = "porchlight_checkin";
export async function trust(i: Loaded) {
  (await cookies()).set(NAME, i.id + "." + sign("checkin:" + i.id), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/i", maxAge: 4 * 3600 });
}
export async function trusted(i: Loaded) {
  const v = (await cookies()).get(NAME)?.value ?? "";
  return safeEqual(v, i.id + "." + sign("checkin:" + i.id));
}
