// Creates the tables in the Postgres database named by DATABASE_URL. Safe to run more than once.
import pg from "pg";
import { SCHEMA } from "../lib/schema";
const url = process.env.DATABASE_URL;
if (!url) {
  const optional = process.argv.includes("--if-present");
  console[optional ? "log" : "error"](optional ? "No database connected yet. Skipping table setup." : "Set DATABASE_URL first.");
  process.exit(optional ? 0 : 1);
}
const c = new pg.Client({ connectionString: url });
async function main() { await c.connect(); await c.query(SCHEMA); await c.end(); console.log("Database is ready."); }
main().catch((e) => { console.error("Setup failed:", e.message); process.exit(1); });
