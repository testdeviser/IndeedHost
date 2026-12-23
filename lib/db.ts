import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

/* The admin panel's database: one SQLite file, data/site.db (Node's built-in SQLite, no server to run).
   It holds admin users and sessions, page text changes, site settings, blog posts and uploaded images.
   Back up the whole data/ folder (database + uploads); never commit it. IH_DATA_DIR moves it elsewhere. */

export const DATA_DIR = process.env.IH_DATA_DIR || path.join(process.cwd(), "data");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  pass TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,                -- sha-256 of the cookie token, so a copied database can't be used to log in
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
-- page text and image changes: page = page slug (or _nav / _foot), key = "e12:0" (text) or "e12:src" / "e12:alt"
CREATE TABLE IF NOT EXISTS texts (
  page TEXT NOT NULL,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (page, key)
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '',
  author TEXT NOT NULL DEFAULT '',
  author_photo TEXT NOT NULL DEFAULT '',
  cover TEXT NOT NULL DEFAULT '',
  cover_alt TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft',   -- draft | published
  published_at TEXT NOT NULL,             -- YYYY-MM-DD
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY,
  file TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  size INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- plans & prices changed in the admin (key = "hosting.starter.mo", "dom.com.reg" …; see content/prices.json)
CREATE TABLE IF NOT EXISTS prices (
  key TEXT PRIMARY KEY,
  value INTEGER NOT NULL
);
-- FAQ, reviews and team lists changed in the admin (id from lib/lists.ts; items as JSON)
CREATE TABLE IF NOT EXISTS lists (
  id TEXT PRIMARY KEY,
  items TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
-- the header and footer as edited in "Header & Footer" (part = "header" | "footer"; data as JSON)
CREATE TABLE IF NOT EXISTS site_parts (
  part TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
-- cards added, removed or moved in the page editor (grp = group id from lib/repeats.ts; items = order as JSON)
CREATE TABLE IF NOT EXISTS repeats (
  page TEXT NOT NULL,
  grp TEXT NOT NULL,
  items TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (page, grp)
);
-- what visitors send through the website's forms (lib/messages.ts)
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,                 -- call | support | move | transfer | newsletter
  name TEXT NOT NULL DEFAULT '',
  contact TEXT NOT NULL DEFAULT '',
  site TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  reply_by TEXT NOT NULL DEFAULT '',
  ref TEXT NOT NULL DEFAULT '',
  done INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT
);
`;

let db: DatabaseSync | undefined;
const onOpen: ((db: DatabaseSync) => void)[] = [];

/** Runs once, right after the database is first opened in this process (used to fill in starting content). */
export function whenOpened(fn: (db: DatabaseSync) => void) {
  onOpen.push(fn);
  if (db) fn(db);
}

export function getDb(): DatabaseSync {
  if (db) return db;
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const d = new DatabaseSync(path.join(DATA_DIR, "site.db"));
  // several build workers may open it at once: wait for locks instead of failing
  d.exec("PRAGMA busy_timeout = 10000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  d.exec(SCHEMA);
  db = d;
  for (const fn of onOpen) fn(d);
  return d;
}

/** Runs fn inside one transaction: all of its writes are saved together, or none of them. */
export function transaction<T>(fn: () => T): T {
  const d = getDb();
  d.exec("BEGIN IMMEDIATE");
  try {
    const out = fn();
    d.exec("COMMIT");
    return out;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}
