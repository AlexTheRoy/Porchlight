import test from "node:test";
import assert from "node:assert/strict";
import { birthYear, checkClient, findCounty, guess, parseTable, review } from "../lib/import";
import { COUNTY_NAMES } from "../lib/counties";
test("reads quotes, commas, line breaks, tabs and semicolons", () => {
  assert.deepEqual(parseTable('\ufeffName,Note\r\n"Sample, Lori","said ""hi""\nthere"\r\n'), [["Name", "Note"], ["Sample, Lori", 'said "hi"\nthere']]);
  assert.deepEqual(parseTable("a;b\n1;2"), [["a", "b"], ["1", "2"]]);
  assert.deepEqual(parseTable("a\tb\n1\t"), [["a", "b"], ["1", ""]]);
});
test("birth dates become years", () => {
  for (const [s, y] of [["1954", 1954], ["04/12/1954", 1954], ["4/12/54", 1954], ["1954-04-12", 1954], ["1954-04-12 00:00:00", 1954], ["Apr 12, 1954", 1954], ["12-Apr-54", 1954], ["72", 0], ["", 0], ["unknown", 0], ["19821", 0]] as const) assert.equal(birthYear(s), y, s);
});
test("counties match however they are written", () => {
  for (const n of COUNTY_NAMES) for (const v of [n, n.toUpperCase(), n + " County", n + " County, TX"]) assert.equal(findCounty(v), n);
  assert.equal(findCounty("Orleans Parish"), ""); assert.equal(findCounty(""), "");
});
test("does not pick up sensitive or unrelated columns", () => {
  const m = guess(["Medicare Number", "SSN", "First Name", "LAST_NAME", "D.O.B.", "County", "Cell Phone", "E-mail", "Plan Name"]);
  assert.deepEqual(m, { first: 2, last: 3, full: -1, birth: 4, county: 5, phone: 6, email: 7, lang: -1, plan: -1 });
});
test("review sorts rows into ready, problems and repeats", () => {
  const rows = parseTable("Name,DOB,County,Email,Language\nLori Sample,4/12/1954,Williamson,bad,Español\n\"Sample, LORI\",1954,williamson county,,\nNo Year,,Bell,,\nRosa Lee Ejemplo,1951,,,\n,,,,\n");
  const r = review(rows, guess(rows[0]));
  assert.equal(r.ready.length, 1); assert.equal(r.ready[0].lang, "es"); assert.equal(r.ready[0].email, ""); assert.equal(r.repeats, 1);
  assert.deepEqual(r.problems.map((p) => p.row), [4, 5]); assert.equal(r.notes[0].row, 2);
  const f = review(rows, guess(rows[0]), "Webb"); assert.equal(f.ready.length, 2); assert.equal(f.ready[1].first, "Rosa Lee"); assert.equal(f.ready[1].county, "Webb");
});
test("server rules reject bad input", () => {
  assert.ok(checkClient({ first: {}, last: 1, year: "x" }).problems.length === 3);
  assert.ok(checkClient({ first: "A", last: "B", year: new Date().getFullYear(), county: "Bell" }).problems.length === 1);
});
