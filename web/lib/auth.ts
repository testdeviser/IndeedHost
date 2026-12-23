import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";

/* Admin logins: passwords are stored as scrypt hashes; a login sets an httpOnly cookie holding a random token,
   and the database keeps only the token's sha-256. Sessions last 30 days. Every admin page and every save
   checks the session (requireUser), not just the layout. */

const COOKIE = "ih_admin";
const SESSION_DAYS = 30;

export type AdminUser = { id: number; email: string; name: string };

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [kind, saltHex, keyHex] = stored.split("$");
  if (kind !== "scrypt" || !saltHex || !keyHex) return false;
  const key = crypto.scryptSync(password, Buffer.from(saltHex, "hex"), 64);
  const want = Buffer.from(keyHex, "hex");
  return want.length === key.length && crypto.timingSafeEqual(key, want);
}

const sha = (token: string) => crypto.createHash("sha256").update(token).digest("hex");

export const PASSWORD_RULE = "At least 10 characters.";
export const passwordOk = (p: string) => p.length >= 10;

export function userCount(): number {
  return (getDb().prepare("SELECT count(*) AS n FROM users").get() as { n: number }).n;
}

/** First admin from the browser: only while there is no admin yet, and on the live site only with the setup key. */
export function setupAllowed(key?: string): boolean {
  if (userCount() > 0) return false;
  if (process.env.NODE_ENV !== "production") return true;
  const want = process.env.ADMIN_SETUP_KEY;
  return !!want && want.length >= 16 && key === want;
}

export function createUser(email: string, name: string, password: string): number {
  const r = getDb()
    .prepare("INSERT INTO users (email, name, pass) VALUES (?, ?, ?)")
    .run(email.trim().toLowerCase(), name.trim(), hashPassword(password));
  return Number(r.lastInsertRowid);
}

export function findUserByLogin(email: string, password: string): AdminUser | null {
  const row = getDb().prepare("SELECT id, email, name, pass FROM users WHERE email = ?").get(email.trim().toLowerCase()) as
    | (AdminUser & { pass: string })
    | undefined;
  // hash anyway when the email is unknown, so the reply takes the same time either way
  if (!row) {
    verifyPassword(password, "scrypt$00$00");
    return null;
  }
  return verifyPassword(password, row.pass) ? { id: row.id, email: row.email, name: row.name } : null;
}

export async function startSession(userId: number) {
  const token = crypto.randomBytes(32).toString("base64url");
  const expires = Date.now() + SESSION_DAYS * 864e5;
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  db.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)").run(sha(token), userId, expires);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expires),
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) getDb().prepare("DELETE FROM sessions WHERE id = ?").run(sha(token));
  jar.delete(COOKIE);
}

/** The logged-in admin, or null. */
export async function currentUser(): Promise<AdminUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const row = getDb()
    .prepare("SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires_at > ?")
    .get(sha(token), Date.now()) as AdminUser | undefined;
  return row ?? null;
}

/** The logged-in admin; sends anyone else to the login page. Call it at the top of every admin page and save. */
export async function requireUser(): Promise<AdminUser> {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  return user;
}

/* ---- slowing down password guessing: 8 failed tries per address per 15 minutes ---- */
const tries = new Map<string, { n: number; until: number }>();
export async function clientAddress(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip") || "local";
}
export function tooManyTries(ip: string): boolean {
  const t = tries.get(ip);
  return !!t && t.n >= 8 && t.until > Date.now();
}
export function noteFailedTry(ip: string) {
  const t = tries.get(ip);
  if (!t || t.until < Date.now()) tries.set(ip, { n: 1, until: Date.now() + 15 * 6e4 });
  else t.n++;
}
export function clearTries(ip: string) {
  tries.delete(ip);
}
