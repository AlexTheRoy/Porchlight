/** Quotes every cell and stops spreadsheet programs from running client text as a formula. */
export const csv = (rows: unknown[][]) => rows.map((r) => r.map((v) => { let s = v == null ? "" : String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }).join(",")).join("\r\n");
