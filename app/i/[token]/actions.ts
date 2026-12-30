"use server";
import { revalidatePath } from "next/cache";
import { q, tx, id, audit, allow } from "@/lib/db";
import { ipKey } from "@/lib/auth";
import { load, trust, trusted, type Loaded } from "@/lib/checkin";
import { seal } from "@/lib/crypto";
import { advance, goBack, removeItem, start, type State } from "@/lib/intake";
import { readWithAi } from "@/lib/ai";
import { FORM_VERSION, t } from "@/lib/words";
export type Out = { state?: State; done?: boolean; error?: string; closed?: boolean };

export async function verify(_: Out | null, f: FormData): Promise<Out> {
  const token = String(f.get("token")), i = await load(token);
  if (!i || !(await allow("verify:" + (await ipKey()), 40, 15))) return { closed: true };
  if (Number(f.get("year")) !== i.birthYear) {
    await q("update intakes set failed_checks=failed_checks+1 where id=$1", [i.id]);
    return i.fails + 1 >= 6 ? { closed: true } : { error: t(i.lang, "badYear") };
  }
  await q("update intakes set failed_checks=0 where id=$1", [i.id]);
  await trust(i);
  revalidatePath("/i/" + token);
  return {};
}
async function mine(token: string): Promise<Loaded | null> {
  const i = await load(token);
  return i && i.status !== "done" && (await trusted(i)) ? i : null;
}
async function save(i: Loaded, s: State): Promise<Out> {
  const r = await q("update intakes set state=$1, version=version+1, status='started' where id=$2 and version=$3 and status in ('sent','started') returning id", [seal(s, i.id), i.id, i.version]);
  return r.length ? { state: s } : { error: t(i.lang, "saveErr") };
}
export async function agree(token: string): Promise<Out> {
  const i = await mine(token);
  if (!i) return { closed: true };
  if (i.state) return { state: i.state };
  await q("update intakes set consent_at=now() where id=$1", [i.id]);
  await audit("client agreed to check-in", { agency: i.agencyId, client: i.clientId });
  return save(i, start(i.lang, i.firstName, i.agency, i.ending));
}
export async function reply(token: string, answer: string): Promise<Out> {
  const i = await mine(token);
  if (!i?.state || !i.consent) return { closed: true };
  if (typeof answer !== "string" || !(await allow("reply:" + i.id, 200, 60))) return { error: t(i.lang, "saveErr") };
  return save(i, advance(i.state, answer, await readWithAi(i.state.step, answer.slice(0, 600))));
}
export async function edit(token: string, what: { remove?: ["doctors" | "meds", number]; go?: "doctors" | "meds" | "pharmacy" | "move" | "worry" }): Promise<Out> {
  const i = await mine(token);
  if (!i?.state) return { closed: true };
  let s = i.state;
  if (what.remove && ["doctors", "meds"].includes(what.remove[0])) s = removeItem(s, what.remove[0], what.remove[1]);
  if (what.go && ["doctors", "meds", "pharmacy", "move", "worry"].includes(what.go)) s = goBack(s, what.go);
  return save(i, s);
}
export async function askForCall(token: string): Promise<Out> {
  const i = await mine(token);
  if (!i?.state) return { closed: true };
  return save(i, { ...i.state, wantsCall: true });
}
export async function finish(token: string, scope: { products: string[]; name: string; who: string } | null): Promise<Out> {
  const i = await mine(token);
  if (!i?.state || i.state.step !== "review") return { closed: true };
  let products: string[] = [];
  if (scope) {
    products = ["ma", "pdp", "medigap"].filter((p) => Array.isArray(scope.products) && scope.products.includes(p));
    if (!products.length || String(scope.name).trim().split(/\s+/).length < 2 || !["self", "rep"].includes(scope.who)) return { error: t(i.lang, "signErr") };
  }
  const s: State = { ...i.state, step: "done" };
  const ok = await tx(async (d) => {
    const r = await d("update intakes set state=$1, version=version+1, status='done', completed_at=now() where id=$2 and version=$3 and status='started' returning id", [seal(s, i.id), i.id, i.version]);
    if (!r.length) return false;
    if (scope) await d("insert into scopes (id,client_id,agency_id,intake_id,products,signer_name,relationship,form_version,lang) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)", [id(), i.clientId, i.agencyId, i.id, products, scope.name.trim().slice(0, 120), scope.who, FORM_VERSION, i.lang]);
    await d("insert into audit (agency_id,client_id,action) values ($1,$2,$3)", [i.agencyId, i.clientId, scope ? "client finished and signed" : "client finished without signing"]);
    return true;
  });
  return ok ? { done: true } : { error: t(i.lang, "saveErr") };
}
