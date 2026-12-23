"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  clearTries, clientAddress, createUser, endSession, findUserByLogin, hashPassword, noteFailedTry,
  passwordOk, PASSWORD_RULE, requireUser, setupAllowed, startSession, tooManyTries, verifyPassword,
} from "@/lib/auth";
import { getDb } from "@/lib/db";

/* Log in, first-admin setup, log out and account changes. (Page, settings, media and blog saves are in their own
   actions files next to their screens.) Every action that changes something checks the login itself. */

export type FormState = { error?: string; ok?: string } | undefined;
const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const isEmail = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);

export async function login(_prev: FormState, fd: FormData): Promise<FormState> {
  const ip = await clientAddress();
  if (tooManyTries(ip)) return { error: "Too many tries. Please wait 15 minutes and try again." };
  const user = findUserByLogin(s(fd, "email"), String(fd.get("password") ?? ""));
  if (!user) {
    noteFailedTry(ip);
    return { error: "The email or password is wrong." };
  }
  clearTries(ip);
  await startSession(user.id);
  redirect("/admin");
}

export async function setupFirstAdmin(_prev: FormState, fd: FormData): Promise<FormState> {
  if (!setupAllowed(s(fd, "key"))) return { error: "Setup is closed. Use npm run admin:user on the server." };
  const email = s(fd, "email").toLowerCase(), name = s(fd, "name"), pw = String(fd.get("password") ?? "");
  if (!isEmail(email)) return { error: "Please enter a valid email address." };
  if (!name) return { error: "Please enter your name." };
  if (!passwordOk(pw)) return { error: `Password: ${PASSWORD_RULE}` };
  if (pw !== String(fd.get("password2") ?? "")) return { error: "The two passwords are different." };
  const id = createUser(email, name, pw);
  await startSession(id);
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

export async function changePassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const row = getDb().prepare("SELECT pass FROM users WHERE id = ?").get(me.id) as { pass: string };
  if (!verifyPassword(String(fd.get("current") ?? ""), row.pass)) return { error: "Your current password is wrong." };
  const pw = String(fd.get("password") ?? "");
  if (!passwordOk(pw)) return { error: `New password: ${PASSWORD_RULE}` };
  if (pw !== String(fd.get("password2") ?? "")) return { error: "The two new passwords are different." };
  getDb().prepare("UPDATE users SET pass = ? WHERE id = ?").run(hashPassword(pw), me.id);
  // log out every other device, keep this one
  getDb().prepare("DELETE FROM sessions WHERE user_id = ?").run(me.id);
  await startSession(me.id);
  return { ok: "Password changed. Other devices are logged out." };
}

export async function updateProfile(_prev: FormState, fd: FormData): Promise<FormState> {
  const me = await requireUser();
  const email = s(fd, "email").toLowerCase().slice(0, 200), name = s(fd, "name").slice(0, 80);
  if (!name) return { error: "Please enter your name." };
  if (!isEmail(email)) return { error: "Please enter a valid email address." };
  const db = getDb();
  if (email !== me.email.toLowerCase()) {
    // the email is what you log in with, so changing it needs the password
    const row = db.prepare("SELECT pass FROM users WHERE id = ?").get(me.id) as { pass: string };
    if (!verifyPassword(String(fd.get("current") ?? ""), row.pass)) return { error: "To change your email, enter your current password." };
    if (db.prepare("SELECT 1 FROM users WHERE email = ? AND id != ?").get(email, me.id)) return { error: "There is already an admin with this email." };
  }
  db.prepare("UPDATE users SET name = ?, email = ? WHERE id = ?").run(name, email, me.id);
  revalidatePath("/admin", "layout");
  return { ok: "Saved." };
}

export async function addAdmin(_prev: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const email = s(fd, "email").toLowerCase(), name = s(fd, "name"), pw = String(fd.get("password") ?? "");
  if (!isEmail(email)) return { error: "Please enter a valid email address." };
  if (!name) return { error: "Please enter their name." };
  if (!passwordOk(pw)) return { error: `Password: ${PASSWORD_RULE}` };
  if (getDb().prepare("SELECT 1 FROM users WHERE email = ?").get(email)) return { error: "There is already an admin with this email." };
  createUser(email, name, pw);
  revalidatePath("/admin/account");
  return { ok: `${name} can now log in with ${email}.` };
}

export async function removeAdmin(id: number) {
  const me = await requireUser();
  if (id === me.id) return;
  getDb().prepare("DELETE FROM users WHERE id = ?").run(id);
  revalidatePath("/admin/account");
}
