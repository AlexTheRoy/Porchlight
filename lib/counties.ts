import { RAW, UNCHANGED } from "./county-data";
export type County = { name: string; gone: number; members: number | null; minimum: boolean; hidden: boolean; plans2026: number | null; plans2027: number | null };
export const COUNTIES: County[] = [
  ...RAW.split("\n").map((line) => {
    const [name, gone, m, a, b] = line.split(",");
    return { name, gone: +gone, members: m === "s" ? null : parseInt(m, 10), minimum: m.endsWith("+"), hidden: m === "s", plans2026: +a, plans2027: +b };
  }),
  ...UNCHANGED.map((name) => ({ name, gone: 0, members: null, minimum: false, hidden: false, plans2026: null, plans2027: null })),
];
export const COUNTY_NAMES = COUNTIES.map((c) => c.name).sort((a, b) => a.localeCompare(b));
const byName = new Map(COUNTIES.map((c) => [c.name, c]));
export const county = (name: string) => byName.get(name) ?? null;
export const SOURCE_URL = "https://medicareonmain.com/medicare-advantage-plans-ending-2027/texas/";
