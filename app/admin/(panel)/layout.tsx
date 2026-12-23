import { cookies } from "next/headers";
import { logout } from "@/app/admin/actions";
import { Logo } from "@/components/admin/Logo";
import { PanelMenu } from "@/components/admin/PanelMenu";
import { Sidebar } from "@/components/admin/Sidebar";
import { ThemeSwitch } from "@/components/admin/ThemeSwitch";
import { requireUser } from "@/lib/auth";
import { asTheme, SIDE_COOKIE, THEME_COOKIE } from "@/lib/panel-prefs";

/* The admin panel's frame: sidebar on the left, the screen on the right (on tablets and phones the menu opens over the screen). Logged-in admins only
   (every screen and every save checks the login again by itself). */
export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  const me = await requireUser();
  const jar = await cookies();
  return (
    <div className="lg:flex max-lg:pl-[var(--rail)] min-h-screen [--px:18px] md:[--px:32px] xl:[--px:48px] [--pt:24px] md:[--pt:40px] [--rail:60px] md:[--rail:84px] [--rail-side:8px] md:[--rail-side:14px] [--rail-icon:11.5px] md:[--rail-icon:18px] [--rail-logo:1.5px] md:[--rail-logo:5px]">
      <PanelMenu logo={<Logo />} startClosed={jar.get(SIDE_COOKIE)?.value === "closed"}>
        <Sidebar />
        {/* signed-in admin: who it is, then the two ways out (the website, or log out) */}
        <div className="mt-auto flex-none grid gap-3">
          <ThemeSwitch value={asTheme(jar.get(THEME_COOKIE)?.value)} />
          <div className="rounded-[16px] bg-a-surface border border-solid border-line shadow-[0_6px_18px_rgba(80,40,90,.08)] overflow-hidden">
            <div className="flex items-center gap-3 p-3.5 closed:p-[7px] max-md:closed:p-[4.5px] transition-[padding] duration-300 ease-in-out motion-reduce:transition-none" title={me.name}>
              <span aria-hidden="true" className="size-10 max-md:closed:size-8 flex-none grid place-items-center rounded-full [background:var(--grad)] text-white font-display font-semibold text-[16px] uppercase">
                {(me.name || me.email).trim().charAt(0)}
              </span>
              <div className="side-label min-w-0 whitespace-nowrap">
                <b className="block text-[14px] leading-tight capitalize truncate">{me.name}</b>
                <small className="block mt-0.5 text-[12.5px] text-muted truncate" title={me.email}>{me.email}</small>
              </div>
            </div>
            <div className="side-swap grid grid-cols-2 closed:grid-cols-1 border-t border-solid border-line border-x-0 border-b-0">
              <a href="/" target="_blank" rel="noopener" title="View Site" className="closed:h-9 flex items-center justify-center gap-1.5 h-11 text-[13px] font-semibold text-ink hover:text-violet hover:bg-peach transition-colors">
                <svg viewBox="0 0 24 24" className="size-4 fill-none stroke-current stroke-[1.9] [stroke-linecap:round] [stroke-linejoin:round]" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
                <span className="closed:sr-only">View Site</span>
              </a>
              <form action={logout} className="contents">
                <button type="submit" title="Log Out" className="closed:h-9 closed:border-l-0 closed:border-t flex items-center justify-center gap-1.5 h-11 border-0 border-l border-solid border-line bg-transparent text-[13px] font-semibold text-muted hover:text-a-bad hover:bg-a-bad-bg transition-colors cursor-pointer">
                  <svg viewBox="0 0 24 24" className="size-4 fill-none stroke-current stroke-[1.9] [stroke-linecap:round] [stroke-linejoin:round]" aria-hidden="true"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4" /></svg>
                  <span className="closed:sr-only">Log Out</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </PanelMenu>
      <main className="flex-1 min-w-0 px-[var(--px)] pt-[var(--pt)] pb-28 md:pb-10">
        {children}
      </main>
    </div>
  );
}
