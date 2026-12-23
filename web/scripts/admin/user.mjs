/* Create an admin account, or set a new password for one, from the terminal.

   npm run admin:user

   It asks for the email, name and password (the password is not shown while you type).
   Use it to make the first admin on the live server, or when someone has forgotten their password.
   Same password hashing as lib/auth.ts. */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { DatabaseSync } from "node:sqlite";

const DATA_DIR = process.env.IH_DATA_DIR || path.join(process.cwd(), "data");
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(path.join(DATA_DIR, "site.db"));
db.exec(`PRAGMA busy_timeout = 10000;
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL,
  pass TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL);`);

const hash = (pw) => {
  const salt = crypto.randomBytes(16);
  return `scrypt$${salt.toString("hex")}$${crypto.scryptSync(pw, salt, 64).toString("hex")}`;
};

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((res) => rl.question(q, (a) => res(a.trim())));
const askHidden = (q) =>
  new Promise((res) => {
    const write = rl._writeToOutput.bind(rl);
    rl._writeToOutput = (s) => (s.includes(q) ? write(s) : write(""));
    rl.question(q, (a) => {
      rl._writeToOutput = write;
      process.stdout.write("\n");
      res(a);
    });
  });

const email = (await ask("Admin email: ")).toLowerCase();
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { console.error("That is not an email address."); process.exit(1); }
const existing = db.prepare("SELECT id, name FROM users WHERE email = ?").get(email);
const name = existing ? existing.name : (await ask("Name: ")) || email.split("@")[0];
const pw = await askHidden(existing ? "New password: " : "Password: ");
if (pw.length < 10) { console.error("The password must be at least 10 characters."); process.exit(1); }
if ((await askHidden("Type it again: ")) !== pw) { console.error("The two passwords are different."); process.exit(1); }
rl.close();

if (existing) {
  db.prepare("UPDATE users SET pass = ? WHERE id = ?").run(hash(pw), existing.id);
  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(existing.id); // log out everywhere
  console.log(`New password set for ${email}. They are logged out everywhere.`);
} else {
  db.prepare("INSERT INTO users (email, name, pass) VALUES (?, ?, ?)").run(email, name, hash(pw));
  console.log(`Admin account created for ${email}. Log in at /admin.`);
}
