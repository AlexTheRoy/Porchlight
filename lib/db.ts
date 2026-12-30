import { randomUUID } from "node:crypto";
import { SCHEMA } from "./schema";
export type Row = Record<string, any>;
export type Q = <T extends Row = Row>(sql: string, args?: unknown[]) => Promise<T[]>;
type Db = { q: Q; tx: <T>(fn: (q: Q) => Promise<T>) => Promise<T> };
const g = globalThis as unknown as { __porchlight?: Promise<Db> };
async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: url, max: 5 });
    // Tables are created by "npm run setup", never by a web request.
    return {
      q: async (sql, args) => (await pool.query(sql, args as any[])).rows as any,
      tx: async (fn) => {
        const c = await pool.connect();
        try {
          await c.query("begin");
          const out = await fn(async (sql, args) => (await c.query(sql, args as any[])).rows as any);
          await c.query("commit");
          return out;
        } catch (e) { await c.query("rollback"); throw e; } finally { c.release(); }
      },
    };
  }
  if (process.env.NODE_ENV === "production" && process.env.LOCAL_DB !== "1") throw new Error("DATABASE_URL is required in production");
  const { PGlite } = await import("@electric-sql/pglite");
  const { mkdirSync } = await import("node:fs");
  const dir = process.env.LOCAL_DB_DIR ?? ".data/db";
  if (!dir.startsWith("memory:")) mkdirSync(dir, { recursive: true });
  const lite = await PGlite.create(dir);
  await lite.exec(SCHEMA);
  return {
    q: async (sql, args) => (await lite.query(sql, args as any[])).rows as any,
    tx: (fn) => lite.transaction((t) => fn(async (sql, args) => (await t.query(sql, args as any[])).rows as any)) as any,
  };
}
const db = () => (g.__porchlight ??= connect().catch((e) => { g.__porchlight = undefined; throw e; }));
export const q: Q = async (sql, args) => (await db()).q(sql, args);
export const tx = async <T>(fn: (q: Q) => Promise<T>) => (await db()).tx(fn);
/** False only on a live site that has no database connected yet. */
export const dbReady = () => !!process.env.DATABASE_URL || process.env.NODE_ENV !== "production" || process.env.LOCAL_DB === "1";
export const id = () => randomUUID();
export const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
export const audit = (action: string, a: { agency?: string; user?: string; client?: string }) =>
  q("insert into audit (agency_id,user_id,client_id,action) values ($1,$2,$3,$4)", [a.agency ?? null, a.user ?? null, a.client ?? null, action]);
/** True while the caller is within `max` attempts per window. */
export async function allow(key: string, max: number, minutes: number) {
  const [r] = await q<{ count: number }>(
    `insert into limits (key,count,resets_at) values ($1,1,now()+make_interval(mins=>$2))
     on conflict (key) do update set count = case when limits.resets_at < now() then 1 else limits.count+1 end,
     resets_at = case when limits.resets_at < now() then excluded.resets_at else limits.resets_at end returning count`, [key, minutes]);
  return r.count <= max;
}
