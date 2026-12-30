import test from "node:test";
import assert from "node:assert/strict";
import { COUNTIES, COUNTY_NAMES, county } from "../lib/counties";
import { deadline } from "../lib/clock";
import { seal, open, hashPassword, checkPassword } from "../lib/crypto";
import { start, advance, readMed, readDoctor, split, isNo, isUnsure, priority, removeItem, goBack, type State } from "../lib/intake";

test("county data is complete and matches the published totals", () => {
  assert.equal(COUNTIES.length, 254);
  assert.equal(new Set(COUNTY_NAMES).size, 254);
  assert.equal(COUNTIES.filter((c) => c.gone > 0).length, 244);
  assert.equal(COUNTIES.reduce((n, c) => n + (c.members ?? 0), 0), 197762);
  assert.equal(county("Williamson")?.members, 1164);
});
test("deadline follows the Texas calendar", () => {
  assert.equal(deadline(new Date("2026-12-30T12:00:00Z")).big, "60 days left");
  assert.equal(deadline(new Date("2027-03-01T05:00:00Z")).big, "Today"); // 11pm Feb 28 in Texas
  assert.equal(deadline(new Date("2027-03-01T12:00:00Z")).phase, "wait");
});
test("health details are encrypted and tied to their record", () => {
  const s = seal({ med: "Lisinopril" }, "a");
  assert.ok(!s.includes("Lisinopril"));
  assert.deepEqual(open(s, "a"), { med: "Lisinopril" });
  assert.throws(() => open(s, "b"));
});
test("passwords", async () => {
  const h = await hashPassword("correct horse battery");
  assert.ok(await checkPassword("correct horse battery", h));
  assert.ok(!(await checkPassword("wrong", h)));
});
test("reads medications and doctors", () => {
  assert.deepEqual(readMed("lisinopril 10 mg once daily"), { name: "lisinopril", detail: "10 mg once daily", needs: false });
  assert.deepEqual(readMed("I take metformin 1,000 mg"), { name: "metformin", detail: "1,000 mg", needs: false });
  assert.deepEqual(readMed("Jardiance"), { name: "Jardiance", detail: "", needs: true });
  assert.deepEqual(readMed("Tomo metformina 500 mg"), { name: "metformina", detail: "500 mg", needs: false });
  assert.deepEqual(readDoctor("Dr. Patel at St. David's Georgetown"), { name: "Dr. Patel", detail: "St. David's Georgetown", needs: false });
  assert.deepEqual(split("metformin 1,000 mg, Eliquis 5 mg and Lipitor"), ["metformin 1,000 mg", "Eliquis 5 mg", "Lipitor"]);
});
test("knows no from not sure", () => {
  for (const s of ["no", "No.", "none", "that's all", "ninguna", "No, thank you"]) assert.ok(isNo(s), s);
  for (const s of ["I don't know", "not sure", "no sé", "No estoy segura"]) { assert.ok(isUnsure(s), s); assert.ok(!isNo(s), s); }
  assert.ok(!isNo("Norvasc 5 mg"));
});
const run = (s: State, ...a: string[]) => a.reduce((x, y) => advance(x, y), s);
test("a full conversation reaches review with the right facts", () => {
  let s = start("en", "Lori", "Hill Country Benefits", false);
  s = run(s, "I got a letter saying my plan is ending");
  assert.equal(s.step, "plan"); assert.ok(s.planEnding);
  s = run(s, "Blue Cross Medicare Advantage Value", "Dr. Patel, Dr. Ruiz at Baylor Round Rock");
  assert.equal(s.step, "doctorPlace"); assert.match(s.log.at(-1)!.text, /Dr\. Patel/);
  s = run(s, "Georgetown", "no", "lisinopril 10 mg, Jardiance", "I don't know", "no", "H-E-B in Georgetown", "We may move to Tyler", "no");
  assert.equal(s.step, "review");
  assert.equal(s.doctors.length, 2); assert.equal(s.doctors[0].detail, "Georgetown");
  assert.deepEqual(s.meds.map((m) => [m.name, m.needs]), [["lisinopril", false], ["Jardiance", true]]);
  assert.equal(s.move, "We may move to Tyler");
  const p = priority({ plan_status: "unknown", intake: "done", contacted_at: null }, s);
  assert.deepEqual(p.reasons.map((r) => r.label), ["Plan ending", "Home change", "Details missing", "Ready to review"]);
  assert.equal(priority({ plan_status: "ending", intake: "done", contacted_at: new Date() }, s).score, 0);
  s = removeItem(s, "meds", s.meds[0].id); assert.equal(s.meds.length, 1);
  s = goBack(s, "meds"); assert.equal(s.step, "meds");
});
test("plan questions are saved for the agent and never answered", () => {
  let s = run(start("en", "A", "B", false), "Reviewing my coverage");
  s = advance(s, "Which plan should I pick?");
  assert.equal(s.step, "doctors"); assert.deepEqual(s.questions, ["Which plan should I pick?"]);
  assert.match(s.log.at(-2)!.text, /one for your agent/);
});
test("Spanish conversation stays in Spanish", () => {
  const s = run(start("es", "Rosa", "Agencia", false), "Mi plan se va a terminar", "no sé", "Dr. Gómez en Laredo", "no", "metformina 500 mg", "no");
  assert.equal(s.step, "pharmacy"); assert.match(s.log.at(-1)!.text, /farmacia/);
});
