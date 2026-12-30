import { t, type Lang } from "./words";
export type Item = { id: number; name: string; detail: string; needs: boolean };
export type Step = "help" | "plan" | "doctors" | "doctorPlace" | "meds" | "medDose" | "pharmacy" | "move" | "worry" | "review" | "done";
export type State = {
  lang: Lang; step: Step; nextId: number; log: { who: "us" | "them"; text: string }[];
  help: string; planEnding: boolean; planName: string; doctors: Item[]; meds: Item[]; pharmacy: string; move: string; worry: string;
  questions: string[]; wantsCall: boolean;
};
export const MAX_ANSWER = 600, MAX_ITEMS = 60, MAX_LOG = 300;
const DOSE = /(\d+(?:[.,]\d+)*)\s?(mg|mcg|µg|g|ml|units?|unidades?|iu|%)(?![a-z])(?:\s?\/\s?\d+(?:\.\d+)?\s?(?:mg|mcg|ml))?/i;
const NO = /^(no|nope|none|nothing|nobody|no one|that'?s (all|it|everyone|everything)|all done|done|i don'?t (have|take|see) any(one|thing)?|ninguno|ninguna|nada|nadie|eso es todo|ya)([.! ,]*(thanks|thank you|gracias))?[.!]*$/i;
const UNSURE = /^(i('m| am)? ?(don'?t|do not) (know|remember)|not sure|i'?m not sure|unsure|no idea|no (lo )?s[eé]|no estoy segur[oa]|no (me )?(acuerdo|recuerdo))[.! ]*$/i;
const ASKING = /\?|¿|^(which|what|should|how|why|cu[aá]l|qu[eé]|debo|puedo|c[oó]mo|por qu[eé])\b/i;
const ENDING = /(plan|coverage|insurance|cobertura|seguro).{0,40}(end|cancel|drop|leav|not renew|gone|termin|acab|quit)|(end|cancel|drop|losing|lost|termin|perd).{0,30}(plan|coverage|cobertura|seguro)|letter|carta/i;
export const isNo = (s: string) => NO.test(s.trim());
export const isUnsure = (s: string) => UNSURE.test(s.trim());

export function split(text: string) {
  return text.split(/\n|;|,(?!\d{3})|\s+(?:and|y|plus)\s+/i).map((s) => s.trim().replace(/^(and|y|also|tambi[eé]n)\s+/i, "").replace(/[.\s]+$/, "")).filter((s) => /[a-záéíóúñ]{2}/i.test(s));
}
const LEAD = /^(i (also )?(take|use|see|go to|have)|i'?m (on|taking|seeing)|my (doctor|medication)s? (is|are)|it'?s|(yo )?(tomo|uso|veo( a)?)|mi (doctor|doctora|m[eé]dico) es)\s+/i;
export function readMed(raw: string) {
  const dose = raw.match(DOSE);
  let name = raw.replace(LEAD, "").replace(DOSE, " ").replace(/\b(once|twice|three times|every|daily|a day|per day|each|morning|night|at bedtime|tablets?|pills?|capsules?|una vez|dos veces|cada|al d[ií]a|diario|pastillas?|de)\b.*$/i, "").replace(/\s+/g, " ").trim();
  if (!name) name = raw.trim();
  return { name: name.slice(0, 120), detail: dose ? raw.slice(raw.indexOf(dose[0])).trim().slice(0, 160) : "", needs: !dose };
}
export function readDoctor(raw: string) {
  const clean = raw.replace(LEAD, "").trim();
  const m = clean.match(/^(.+?)\s+(?:at|in|from|with|en|de la|del)\s+(.+)$/i);
  return m ? { name: m[1].slice(0, 120), detail: m[2].slice(0, 160), needs: false } : { name: clean.slice(0, 120), detail: "", needs: true };
}
export function start(lang: Lang, firstName: string, agency: string, planEnding: boolean): State {
  const s: State = { lang, step: "help", nextId: 1, log: [], help: "", planEnding, planName: "", doctors: [], meds: [], pharmacy: "", move: "", worry: "", questions: [], wantsCall: false };
  say(s, t(lang, "hello", { name: firstName, agency }));
  ask(s);
  return s;
}
const say = (s: State, text: string) => { s.log.push({ who: "us", text }); };
const waiting = (list: Item[]) => list.find((i) => i.needs && !i.detail);
export function question(s: State): string {
  switch (s.step) {
    case "help": return t(s.lang, "askHelp");
    case "plan": return t(s.lang, "askPlan");
    case "doctors": return t(s.lang, s.doctors.length ? "moreDoctors" : "askDoctors");
    case "doctorPlace": return t(s.lang, "askPlace", { name: waiting(s.doctors)?.name ?? "" });
    case "meds": return t(s.lang, s.meds.length ? "moreMeds" : "askMeds");
    case "medDose": return t(s.lang, "askDose", { name: waiting(s.meds)?.name ?? "" });
    case "pharmacy": return t(s.lang, "askPharmacy");
    case "move": return t(s.lang, "askMove");
    case "worry": return t(s.lang, "askWorry");
    case "review": return t(s.lang, "askReview");
    default: return "";
  }
}
const ask = (s: State) => say(s, question(s));
type Found = { name: string; detail: string; needs: boolean }[];
const add = (s: State, list: Item[], found: Found) => {
  for (const f of found) if (list.length < MAX_ITEMS && !list.some((i) => i.name.toLowerCase() === f.name.toLowerCase())) list.push({ id: s.nextId++, ...f });
};
/** Moves the conversation forward by one answer. Never mutates its input. `extracted` lets an approved AI reader replace the built-in one. */
export function advance(prev: State, answer: string, extracted?: Found): State {
  const s: State = structuredClone(prev);
  const text = answer.trim().slice(0, MAX_ANSWER);
  if (!text || s.step === "review" || s.step === "done" || s.log.length > MAX_LOG) return s;
  s.log.push({ who: "them", text });
  // Questions go to a licensed person. The assistant never answers plan questions.
  if (ASKING.test(text) && s.step !== "help" && s.step !== "worry") {
    s.questions.push(text); say(s, t(s.lang, "savedQuestion")); ask(s); return s;
  }
  const no = isNo(text), unsure = isUnsure(text);
  switch (s.step) {
    case "help":
      s.help = no ? "" : text;
      if (ENDING.test(text)) s.planEnding = true;
      if (ASKING.test(text)) s.questions.push(text);
      s.step = s.planEnding ? "plan" : "doctors"; break;
    case "plan": s.planName = unsure || no ? "" : text; s.step = "doctors"; break;
    case "doctors":
      if (no) { s.step = "meds"; break; }
      if (!unsure) add(s, s.doctors, extracted ?? split(text).map(readDoctor));
      s.step = waiting(s.doctors) ? "doctorPlace" : unsure ? "meds" : "doctors"; break;
    case "doctorPlace": {
      const d = waiting(s.doctors);
      if (d) { if (unsure || no) d.detail = "?"; else { d.detail = text.slice(0, 160); d.needs = false; } }
      s.step = waiting(s.doctors) ? "doctorPlace" : "doctors"; break;
    }
    case "meds":
      if (no) { s.step = "pharmacy"; break; }
      if (!unsure) add(s, s.meds, extracted ?? split(text).map(readMed));
      s.step = waiting(s.meds) ? "medDose" : unsure ? "pharmacy" : "meds"; break;
    case "medDose": {
      const m = waiting(s.meds);
      if (m) { if (unsure || no) m.detail = "?"; else { m.detail = text.slice(0, 160); m.needs = false; } }
      s.step = waiting(s.meds) ? "medDose" : "meds"; break;
    }
    case "pharmacy": s.pharmacy = no || unsure ? "" : text; s.step = "move"; break;
    case "move": s.move = no ? "" : text; s.step = "worry"; break;
    case "worry": s.worry = no ? "" : text; if (ASKING.test(text)) s.questions.push(text); s.step = "review"; break;
  }
  ask(s);
  return s;
}
export function removeItem(prev: State, kind: "doctors" | "meds", itemId: number): State {
  const s = structuredClone(prev);
  if (s.step === "review") s[kind] = s[kind].filter((i) => i.id !== itemId);
  return s;
}
export function goBack(prev: State, step: "doctors" | "meds" | "pharmacy" | "move" | "worry"): State {
  const s = structuredClone(prev);
  if (s.step !== "review") return s;
  s.step = step; ask(s); return s;
}
const ORDER: Step[] = ["help", "plan", "doctors", "doctorPlace", "meds", "medDose", "pharmacy", "move", "worry", "review", "done"];
/** 0 to 4: about you, doctors, medications, details, sign. */
export const progress = (s: State) => { const i = ORDER.indexOf(s.step); return i < 2 ? 0 : i < 4 ? 1 : i < 6 ? 2 : i < 9 ? 3 : 4; };
export type Reason = { label: string; points: number };
export function priority(c: { plan_status: string; intake: string | null; contacted_at: unknown }, s: State | null): { score: number; reasons: Reason[] } {
  const r: Reason[] = [];
  if (c.plan_status === "ending" || s?.planEnding) r.push({ label: "Plan ending", points: 50 });
  if (s?.wantsCall) r.push({ label: "Asked for a call", points: 40 });
  if (s?.move) r.push({ label: "Home change", points: 20 });
  if (s?.questions.length) r.push({ label: s.questions.length === 1 ? "1 question" : `${s.questions.length} questions`, points: 15 });
  if (s && [...s.doctors, ...s.meds].some((i) => i.needs)) r.push({ label: "Details missing", points: 10 });
  if (c.intake === "done") r.push({ label: "Ready to review", points: 10 });
  if (c.contacted_at) return { score: 0, reasons: r };
  return { score: r.reduce((a, b) => a + b.points, 0), reasons: r };
}
