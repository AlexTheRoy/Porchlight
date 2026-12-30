"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { q, tx, id, audit, allow, isUuid, dbReady } from "@/lib/db";
import { signIn, signOut, requireUser, ipKey } from "@/lib/auth";
import { checkPassword, hashPassword, hashToken, newToken, safeEqual } from "@/lib/crypto";
import { county } from "@/lib/counties";
import { checkClient, personKey, MAX_ROWS, type NewClient } from "@/lib/import";
export type Result = { error?: string; ok?: string; link?: string } | null;
const str = (f: FormData, k: string, max = 120) => String(f.get(k) ?? "").trim().slice(0, max);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NO_DB = "This test site is not connected to its database yet, so nothing was saved. Please check back soon.";
const SLOW = "Too many tries. Please wait a few minutes.";
let dummy: Promise<string> | undefined;

export async function saveLead(_: Result, f: FormData): Promise<Result> {
  if (!dbReady()) return { error: NO_DB };
  if (str(f, "website")) return { ok: "Thank you. We will be in touch." }; // hidden field only bots fill in
  const [name, agency, email, counties] = [str(f, "name"), str(f, "agency"), str(f, "email", 200).toLowerCase(), str(f, "counties", 400)];
  if (!name || !agency || !EMAIL.test(email)) return { error: "Please add your name, agency and a work email." };
  if (!(await allow("lead:" + (await ipKey()), 5, 60))) return { error: SLOW };
  await q("insert into leads (id,name,agency,email,counties) values ($1,$2,$3,$4,$5)", [id(), name, agency, email, counties]);
  return { ok: "Thank you. We will email you to set up a call." };
}
export async function login(_: Result, f: FormData): Promise<Result> {
  if (!dbReady()) return { error: NO_DB };
  const email = str(f, "email", 200).toLowerCase(), pw = String(f.get("password") ?? "").slice(0, 200);
  if (!(await allow("login-ip:" + (await ipKey()), 30, 15)) || !(await allow("login:" + hashToken(email).slice(0, 24), 8, 15))) return { error: SLOW };
  const [u] = await q("select id,pass_hash,agency_id from users where email=$1", [email]);
  const good = await checkPassword(pw, u?.pass_hash ?? (await (dummy ??= hashPassword("not a real account"))));
  if (!u || !good) return { error: "That email and password do not match." };
  await signIn(u.id);
  await audit("signed in", { agency: u.agency_id, user: u.id });
  redirect("/app");
}
export async function signup(_: Result, f: FormData): Promise<Result> {
  if (!dbReady()) return { error: NO_DB };
  const code = str(f, "code", 200), name = str(f, "name"), email = str(f, "email", 200).toLowerCase(), pw = String(f.get("password") ?? "").slice(0, 200), agency = str(f, "agency");
  if (!(await allow("signup:" + (await ipKey()), 10, 30))) return { error: SLOW };
  if (!name || !EMAIL.test(email)) return { error: "Please add your name and work email." };
  if (pw.length < 12) return { error: "Please use a password with at least 12 characters." };
  const founding = !!process.env.SIGNUP_CODE && safeEqual(code, process.env.SIGNUP_CODE);
  if (founding && !agency) return { error: "Please add your agency name." };
  const hash = await hashPassword(pw), userId = id();
  let bad = "";
  await tx(async (t) => {
    let agencyId: string;
    if (founding) { agencyId = id(); }
    else {
      const [inv] = await t("select agency_id from invites where code_hash=$1 and expires_at>now()", [hashToken(code)]);
      if (!inv) { bad = "That code is not active. Ask the person who invited you."; return; }
      agencyId = inv.agency_id;
    }
    if ((await t("select 1 x from users where email=$1", [email])).length) { bad = "We could not create that account. Try signing in instead."; return; }
    if (founding) await t("insert into agencies (id,name,phone) values ($1,$2,$3)", [agencyId, agency, str(f, "phone", 40)]);
    else await t("delete from invites where code_hash=$1", [hashToken(code)]);
    await t("insert into users (id,agency_id,email,name,pass_hash) values ($1,$2,$3,$4,$5)", [userId, agencyId, email, name, hash]);
    await t("insert into audit (agency_id,user_id,action) values ($1,$2,'joined')", [agencyId, userId]);
  });
  if (bad) return { error: bad };
  await signIn(userId);
  redirect("/app");
}
export async function logout() { await signOut(); redirect("/login"); }

export async function addClient(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser();
  const first = str(f, "first", 60), last = str(f, "last", 60), year = +str(f, "year", 4), place = str(f, "county", 40);
  const lang = str(f, "lang") === "es" ? "es" : "en", plan = ["ending", "staying"].includes(str(f, "plan")) ? str(f, "plan") : "unknown";
  if (!first || !last) return { error: "Please add a first and last name." };
  if (!Number.isInteger(year) || year < 1900 || year > new Date().getFullYear() - 18) return { error: "Please check the birth year." };
  if (!county(place)) return { error: "Please choose a Texas county." };
  const email = str(f, "email", 200);
  if (email && !EMAIL.test(email)) return { error: "Please check the email address." };
  const cid = id();
  await q("insert into clients (id,agency_id,first_name,last_name,birth_year,county,lang,plan_status,phone,email) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)", [cid, u.agencyId, first, last, year, place, lang, plan, str(f, "phone", 40), email]);
  await audit("added client", { agency: u.agencyId, user: u.id, client: cid });
  redirect("/app/clients/" + cid);
}
export async function importClients(rows: NewClient[]): Promise<{ error?: string; added?: number; already?: number }> {
  const u = await requireUser();
  if (!Array.isArray(rows) || !rows.length) return { error: "There are no clients to add." };
  if (rows.length > MAX_ROWS) return { error: `Please upload ${MAX_ROWS.toLocaleString("en-US")} clients or fewer at a time.` };
  if (!(await allow("import:" + u.agencyId, 20, 60))) return { error: SLOW };
  const good: NewClient[] = [];
  for (const r of rows) { const { client } = checkClient(r && typeof r === "object" ? r : {}); if (!client) return { error: "Some rows could not be read. Nothing was added. Please choose the file again." }; good.push(client); }
  const added = await tx(async (t) => {
    // Lock the agency so two uploads at once cannot add the same person twice.
    await t("select 1 from agencies where id=$1 for update", [u.agencyId]);
    const have = new Set((await t("select first_name, last_name, birth_year from clients where agency_id=$1", [u.agencyId])).map((c) => personKey({ first: c.first_name, last: c.last_name, year: c.birth_year })));
    const fresh = good.filter((c) => { const k = personKey(c); if (have.has(k)) return false; have.add(k); return true; });
    if (fresh.length) await t(`insert into clients (id,agency_id,first_name,last_name,birth_year,county,lang,plan_status,phone,email)
      select x.id, $1, x.f, x.l, x.y, x.c, x.g, x.p, x.h, x.e from unnest($2::uuid[],$3::text[],$4::text[],$5::int[],$6::text[],$7::text[],$8::text[],$9::text[],$10::text[]) as x(id,f,l,y,c,g,p,h,e)`,
      [u.agencyId, fresh.map(() => id()), ...(["first", "last", "year", "county", "lang", "plan", "phone", "email"] as const).map((k) => fresh.map((c) => c[k]))]);
    await t("insert into audit (agency_id,user_id,action) values ($1,$2,$3)", [u.agencyId, u.id, `uploaded ${fresh.length} clients`]);
    return fresh.length;
  });
  revalidatePath("/app");
  return { added, already: good.length - added };
}
async function mine(cid: string) {
  const u = await requireUser();
  if (!isUuid(cid) || !(await q("select 1 x from clients where id=$1 and agency_id=$2", [cid, u.agencyId])).length) throw new Error("Not found");
  return u;
}
export async function makeLink(_: Result, f: FormData): Promise<Result> {
  const cid = str(f, "client"), u = await mine(cid), token = newToken();
  await tx(async (t) => {
    // Finished check-ins stay on file. Open links stop working when a new one is made.
    await t("update intakes set status='revoked' where client_id=$1 and status in ('sent','started')", [cid]);
    await t("insert into intakes (id,client_id,agency_id,token_hash,expires_at) values ($1,$2,$3,$4,now()+interval '30 days')", [id(), cid, u.agencyId, hashToken(token)]);
  });
  await audit("created check-in link", { agency: u.agencyId, user: u.id, client: cid });
  revalidatePath("/app/clients/" + cid);
  return { link: "/i/" + token };
}
export async function setContacted(f: FormData) {
  const cid = str(f, "client"), u = await mine(cid), on = str(f, "on") === "1";
  await q(`update clients set contacted_at=${on ? "now()" : "null"} where id=$1 and agency_id=$2`, [cid, u.agencyId]);
  await audit(on ? "marked contacted" : "marked not contacted", { agency: u.agencyId, user: u.id, client: cid });
  revalidatePath("/app"); revalidatePath("/app/clients/" + cid);
}
export async function deleteClient(_: Result, f: FormData): Promise<Result> {
  const cid = str(f, "client"), u = await mine(cid);
  if (str(f, "confirm").toUpperCase() !== "DELETE") return { error: "Type DELETE to confirm." };
  await q("delete from clients where id=$1 and agency_id=$2", [cid, u.agencyId]);
  await audit("deleted client", { agency: u.agencyId, user: u.id, client: cid });
  redirect("/app");
}
export async function saveAgency(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser(), name = str(f, "name");
  if (!name) return { error: "Please add your agency name." };
  await q("update agencies set name=$1, phone=$2 where id=$3", [name, str(f, "phone", 40), u.agencyId]);
  await audit("updated agency", { agency: u.agencyId, user: u.id });
  revalidatePath("/app", "layout");
  return { ok: "Saved." };
}
export async function inviteTeammate(): Promise<Result> {
  const u = await requireUser(), code = newToken().slice(0, 20);
  await q("insert into invites (code_hash,agency_id,expires_at) values ($1,$2,now()+interval '7 days')", [hashToken(code), u.agencyId]);
  await audit("created team invite", { agency: u.agencyId, user: u.id });
  return { ok: code };
}
