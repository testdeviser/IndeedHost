import type { Metadata } from "next";
import { addAdmin, changePassword, updateProfile } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/Forms";
import { RemoveAdmin } from "@/components/admin/RemoveAdmin";
import { card, PageHead } from "@/components/admin/ui";
import { PASSWORD_RULE, requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const me = await requireUser();
  const admins = getDb().prepare("SELECT id, name, email, created_at FROM users ORDER BY id").all() as { id: number; name: string; email: string; created_at: string }[];
  return (
    <>
      <PageHead title="Account" sub="Your name, email and password, and who else can edit the website." />
      <div className="grid md:grid-cols-2 gap-5 items-start">
        <div className="grid gap-5 min-w-0">
        <section className={`${card} p-5 md:p-7 min-w-0`}>
          <h2 className="m-0 mb-5 font-display text-[19px] font-bold">Your Details</h2>
          <ActionForm
            action={updateProfile}
            submit="Save Details"
            resetOnOk={false}
            fields={[
              { name: "name", label: "Your Name", autoComplete: "name", defaultValue: me.name },
              { name: "email", label: "Email", type: "email", autoComplete: "email", defaultValue: me.email, help: "You log in with this email." },
              { name: "current", label: "Current Password", type: "password", autoComplete: "current-password", required: false, help: "Only needed when you change your email." },
            ]}
          />
        </section>
        <section className={`${card} p-5 md:p-7 min-w-0`}>
          <h2 className="m-0 mb-5 font-display text-[19px] font-bold">Change Your Password</h2>
          <ActionForm
            action={changePassword}
            submit="Change Password"
            fields={[
              { name: "current", label: "Current Password", type: "password", autoComplete: "current-password" },
              { name: "password", label: "New Password", type: "password", autoComplete: "new-password", help: PASSWORD_RULE },
              { name: "password2", label: "New Password Again", type: "password", autoComplete: "new-password" },
            ]}
          />
        </section>
        </div>
        <div className="grid gap-5 min-w-0">
          <section className={`${card} p-5 md:p-7 min-w-0`}>
            <h2 className="m-0 mb-4 font-display text-[19px] font-bold">Admins</h2>
            <ul className="m-0 p-0 list-none grid grid-cols-1 gap-3">
              {admins.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3">
                  <span className="min-w-0">
                    <b className="block truncate">{a.name}{a.id === me.id && <span className="font-normal text-muted"> (You)</span>}</b>
                    <small className="block truncate text-[12.5px] text-muted">{a.email}</small>
                  </span>
                  {a.id !== me.id && <RemoveAdmin id={a.id} name={a.name} />}
                </li>
              ))}
            </ul>
          </section>
          <section className={`${card} p-5 md:p-7 min-w-0`}>
            <h2 className="m-0 mb-1 font-display text-[19px] font-bold">Add an Admin</h2>
            <p className="mt-0 mb-5 text-[13.5px] text-muted">They can edit everything, like you. Give them the password in person; they can change it here.</p>
            <ActionForm
              action={addAdmin}
              submit="Add Admin"
              fields={[
                { name: "name", label: "Name", autoComplete: "off" },
                { name: "email", label: "Email", type: "email", autoComplete: "off" },
                { name: "password", label: "Starting Password", type: "password", autoComplete: "new-password", help: PASSWORD_RULE },
              ]}
            />
          </section>
        </div>
      </div>
    </>
  );
}
