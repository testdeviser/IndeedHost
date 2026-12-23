import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { login, setupFirstAdmin } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/Forms";
import { Logo } from "@/components/admin/Logo";
import { card, Notice } from "@/components/admin/ui";
import { currentUser, PASSWORD_RULE, setupAllowed, userCount } from "@/lib/auth";

export const metadata: Metadata = { title: "Log In" };

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  if (await currentUser()) redirect("/admin");
  const key = (await searchParams).key;
  const setupKey = typeof key === "string" ? key : undefined;
  const firstRun = userCount() === 0;
  const canSetup = firstRun && setupAllowed(setupKey);

  return (
    <main className="min-h-screen grid place-items-center px-5 md:px-6 py-12 md:py-16 bg-[radial-gradient(900px_500px_at_15%_0%,var(--color-a-glow-1),transparent),radial-gradient(800px_500px_at_100%_100%,var(--color-a-glow-2),transparent)]">
      <div className="w-full max-w-[440px]">
        <div className="flex justify-center mb-8"><Logo href="/" /></div>
        <div className={`${card} p-6 md:p-9`}>
          {canSetup ? (
            <>
              <h1 className="m-0 font-display text-[28px] font-bold tracking-[-0.02em]">Create the First Admin</h1>
              <p className="mt-2 mb-6 text-muted leading-[1.55]">There is no admin account yet. Make yours to start editing the website.</p>
              <ActionForm
                action={setupFirstAdmin}
                submit="Create Account"
                hidden={setupKey ? { key: setupKey } : undefined}
                fields={[
                  { name: "name", label: "Your Name", autoComplete: "name" },
                  { name: "email", label: "Email", type: "email", autoComplete: "email" },
                  { name: "password", label: "Password", type: "password", autoComplete: "new-password", help: PASSWORD_RULE },
                  { name: "password2", label: "Password Again", type: "password", autoComplete: "new-password" },
                ]}
              />
            </>
          ) : firstRun ? (
            <>
              <h1 className="m-0 font-display text-[28px] font-bold tracking-[-0.02em]">Admin Setup</h1>
              <div className="mt-5">
                <Notice kind="info">
                  No admin account exists yet. On the server, run <b>npm run admin:user</b> to create one, then come back here to log in.
                </Notice>
              </div>
            </>
          ) : (
            <>
              <h1 className="m-0 font-display text-[28px] font-bold tracking-[-0.02em]">Admin Log In</h1>
              <p className="mt-2 mb-6 text-muted">Edit your website&apos;s pages, blog and settings.</p>
              <ActionForm
                action={login}
                submit="Log In"
                resetOnOk={false}
                fields={[
                  { name: "email", label: "Email", type: "email", autoComplete: "username" },
                  { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
                ]}
              />
            </>
          )}
        </div>
        <p className="mt-6 text-center text-[13px] text-muted">
          <a href="/" className="hover:text-violet">← Back to the Website</a>
        </p>
      </div>
    </main>
  );
}
