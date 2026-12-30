import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
function key() {
  const k = process.env.DATA_KEY;
  if (k) {
    const b = Buffer.from(k, "base64");
    if (b.length !== 32) throw new Error("DATA_KEY must be 32 bytes, base64 encoded");
    return b;
  }
  if (process.env.NODE_ENV === "production") throw new Error("DATA_KEY is required in production");
  return createHash("sha256").update("porchlight-local-development-only").digest();
}
/** AES-256-GCM. `context` ties the ciphertext to its record so it cannot be copied to another one. */
export function seal(value: unknown, context: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  c.setAAD(Buffer.from(context));
  const body = Buffer.concat([c.update(JSON.stringify(value), "utf8"), c.final()]);
  return ["v1", iv.toString("base64"), c.getAuthTag().toString("base64"), body.toString("base64")].join(".");
}
export function open<T>(sealed: string, context: string): T {
  const [v, iv, tag, body] = sealed.split(".");
  if (v !== "v1") throw new Error("Unknown encryption version");
  const d = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64"));
  d.setAAD(Buffer.from(context));
  d.setAuthTag(Buffer.from(tag, "base64"));
  return JSON.parse(Buffer.concat([d.update(Buffer.from(body, "base64")), d.final()]).toString("utf8"));
}
export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");
export const sign = (s: string) => createHmac("sha256", key()).update("sign:" + s).digest("base64url");
export function safeEqual(a: string, b: string) {
  const x = createHash("sha256").update(a).digest(), y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
}
const N = 32768;
const scrypt = (pw: string, salt: Buffer) => new Promise<Buffer>((ok, no) =>
  scryptCb(pw.normalize("NFKC"), salt, 64, { N, r: 8, p: 1, maxmem: 128 * N * 8 * 2 }, (e, k) => (e ? no(e) : ok(k))));
export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `scrypt.${salt.toString("base64")}.${(await scrypt(pw, salt)).toString("base64")}`;
}
export async function checkPassword(pw: string, stored: string) {
  const [, salt, want] = stored.split(".");
  return timingSafeEqual(await scrypt(pw, Buffer.from(salt, "base64")), Buffer.from(want, "base64"));
}
