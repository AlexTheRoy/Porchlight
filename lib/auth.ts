import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { q } from "./db";
import { hashToken, newToken } from "./crypto";
const COOKIE = "porchlight_session", DAYS = 7;
export type User = { id: string; name: string; email: string; agencyId: string; agency: string; phone: string; isOwner: boolean };
export async function signIn(userId: string) {
  const token = newToken();
  await q("delete from sessions where expires_at < now()");
  await q("insert into sessions (token_hash,user_id,expires_at) values ($1,$2,now()+make_interval(days=>$3))", [hashToken(token), userId, DAYS]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: DAYS * 86400 });
}
export async function signOut() {
  const jar = await cookies(), token = jar.get(COOKIE)?.value;
  if (token) await q("delete from sessions where token_hash=$1", [hashToken(token)]);
  jar.delete(COOKIE);
}
export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [r] = await q(`select u.id,u.name,u.email,a.id aid,a.name aname,a.phone from sessions s join users u on u.id=s.user_id join agencies a on a.id=u.agency_id where s.token_hash=$1 and s.expires_at>now()`, [hashToken(token)]);
  return r ? { id: r.id, name: r.name, email: r.email, agencyId: r.aid, agency: r.aname, phone: r.phone, isOwner: !!process.env.ADMIN_EMAIL && r.email === process.env.ADMIN_EMAIL.trim().toLowerCase() } : null;
});
export async function requireUser() { return (await currentUser()) ?? redirect("/login"); }
export async function ipKey() {
  const h = await headers();
  return hashToken("ip:" + (h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local")).slice(0, 24);
}
export const demo = () => process.env.LIVE_DATA_APPROVED !== "true";
