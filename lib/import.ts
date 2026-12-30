import { COUNTY_NAMES } from "./counties";
/** Reads a client list exported from another system. Runs in the browser and is checked again on the server. */
export const MAX_ROWS = 2000;
export const FIELDS = ["first", "last", "full", "birth", "county", "phone", "email", "lang", "plan"] as const;
export type Field = (typeof FIELDS)[number];
export const FIELD_LABEL: Record<Field, string> = { first: "First name", last: "Last name", full: "Full name, if in one column", birth: "Birth date or year", county: "County", phone: "Phone", email: "Email", lang: "Language", plan: "Plan status for 2027" };
export type Mapping = Record<Field, number>; // column number, or -1 when the file has no such column
export type NewClient = { first: string; last: string; year: number; county: string; phone: string; email: string; lang: "en" | "es"; plan: "ending" | "staying" | "unknown" };
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseTable(text: string): string[][] {
  text = text.replace(/^\ufeff/, "");
  // Pick the separator that appears most in the first line, ignoring quoted text.
  const top = text.split(/\r?\n/, 1)[0].replace(/"[^"]*"/g, ""), count = (d: string) => top.split(d).length;
  const sep = [",", ";", "\t"].sort((a, b) => count(b) - count(a))[0];
  const rows: string[][] = []; let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"' && !cell.trim()) { quoted = true; cell = ""; }
    else if (c === sep) { row.push(cell.trim()); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell.trim()); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell.trim()); rows.push(row); }
  return rows;
}
const NAMES: Record<Field, string[]> = {
  first: ["firstname", "first", "fname", "givenname", "clientfirstname", "contactfirstname", "insuredfirstname"],
  last: ["lastname", "last", "lname", "surname", "familyname", "clientlastname", "contactlastname", "insuredlastname"],
  full: ["fullname", "name", "clientname", "contactname", "client", "insuredname", "membername"],
  birth: ["birthyear", "yearofbirth", "dob", "dateofbirth", "birthdate", "birthday", "yob", "clientdob"],
  county: ["county", "countyname", "residencecounty", "homecounty", "countyofresidence", "mailingcounty"],
  phone: ["phone", "phonenumber", "mobile", "mobilephone", "cell", "cellphone", "primaryphone", "homephone", "telephone"],
  email: ["email", "emailaddress", "primaryemail", "mail"],
  lang: ["language", "preferredlanguage", "lang", "primarylanguage"],
  plan: ["planstatus", "planstatusfor2027", "planending", "plan2027"],
};
export function guess(header: string[]): Mapping {
  const h = header.map(norm);
  const m = Object.fromEntries(FIELDS.map((f) => { for (const n of NAMES[f]) { const i = h.indexOf(n); if (i >= 0) return [f, i]; } return [f, -1]; })) as Mapping;
  if (m.first >= 0 && m.last >= 0) m.full = -1;
  return m;
}
const counties = new Map(COUNTY_NAMES.map((n) => [norm(n), n]));
export const findCounty = (s: string) => counties.get(norm(s)) ?? counties.get(norm(s.replace(/\b(county|co\.?)(,?\s*(tx|texas))?\s*$/i, "").replace(/,?\s*(tx|texas)\s*$/i, ""))) ?? "";
/** Only the year is kept. Two-digit years are read as 19xx, since these are Medicare clients. */
export function birthYear(s: string): number {
  s = s.trim();
  const m = /^(\d{4})$/.exec(s) ?? /^(\d{4})[-/.]\d{1,2}[-/.]\d{1,2}(?:[T\s].*)?$/.exec(s) ?? /^\d{1,2}[-/.]\d{1,2}[-/.](\d{4}|\d{2})(?:\s.*)?$/.exec(s) ?? /^(?:\d{1,2}[\s-])?[a-z]{3,9}\.?[\s-](?:\d{1,2},?\s+)?(\d{4}|\d{2})$/i.exec(s);
  return m ? (m[1].length === 2 ? 1900 + +m[1] : +m[1]) : 0;
}
const fullName = (s: string) => {
  if (s.includes(",")) { const [l, ...f] = s.split(","); return [f.join(" ").trim(), l.trim()]; }
  const p = s.split(/\s+/).filter(Boolean); return p.length < 2 ? [p[0] ?? "", ""] : [p.slice(0, -1).join(" "), p[p.length - 1]];
};
export const plan = (s: string): NewClient["plan"] => /^(ending|ends|yes|y|true|1|leaving|terminated|terminating|discontinued)\b/i.test(s) ? "ending" : /^(staying|still offered|offered|no|n|false|0|renewing|renewed)\b/i.test(s) ? "staying" : "unknown";
export const lang = (s: string): NewClient["lang"] => /^(es|spa|spanish|espanol)$/.test(norm(s)) ? "es" : "en";

/** The one set of rules for a valid client. The server calls this on every row it is sent. */
export function checkClient(r: Partial<Record<keyof NewClient, unknown>>): { client?: NewClient; problems: string[]; note?: string } {
  const s = (v: unknown, max: number) => (typeof v === "string" ? v : "").trim().slice(0, max);
  const first = s(r.first, 60), last = s(r.last, 60), year = Number(r.year), county = findCounty(s(r.county, 60)), email = s(r.email, 200), problems: string[] = [];
  if (!first || !last) problems.push("needs a first and last name");
  if (!Number.isInteger(year) || year < 1900 || year > new Date().getFullYear() - 18) problems.push("needs a birth date or year");
  if (!county) problems.push(s(r.county, 40) ? `"${s(r.county, 40)}" is not a Texas county` : "needs a county");
  if (problems.length) return { problems };
  const goodEmail = !email || EMAIL.test(email);
  return { problems, note: goodEmail ? undefined : "email looks wrong, so it will be left blank", client: { first, last, year, county, phone: s(r.phone, 40), email: goodEmail ? email : "", lang: r.lang === "es" ? "es" : "en", plan: r.plan === "ending" || r.plan === "staying" ? r.plan : "unknown" } };
}
export const personKey = (c: { first: string; last: string; year: number }) => `${c.first.toLowerCase()}|${c.last.toLowerCase()}|${c.year}`;
export type Review = { ready: NewClient[]; problems: { row: number; who: string; why: string }[]; notes: { row: number; who: string; why: string }[]; repeats: number };
/** `rows` includes the header, so row numbers match what a spreadsheet shows. */
export function review(rows: string[][], m: Mapping, fallbackCounty = ""): Review {
  const out: Review = { ready: [], problems: [], notes: [], repeats: 0 }, seen = new Set<string>();
  rows.slice(1).forEach((r, i) => {
    if (!r.some(Boolean)) return;
    const get = (f: Field) => (m[f] >= 0 ? r[m[f]] ?? "" : ""), [ff, fl] = fullName(get("full"));
    const first = get("first") || ff, last = get("last") || fl, who = `${first} ${last}`.trim() || "No name";
    const { client, problems, note } = checkClient({ first, last, year: birthYear(get("birth")), county: get("county") || fallbackCounty, phone: get("phone"), email: get("email"), lang: lang(get("lang")), plan: plan(get("plan")) });
    if (!client) { out.problems.push({ row: i + 2, who, why: problems.join(", ") }); return; }
    if (seen.has(personKey(client))) { out.repeats++; return; }
    seen.add(personKey(client)); out.ready.push(client);
    if (note) out.notes.push({ row: i + 2, who, why: note });
  });
  return out;
}
