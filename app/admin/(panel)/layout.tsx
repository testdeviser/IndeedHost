import { logout } from "@/app/admin/actions";
import { Logo } from "@/components/admin/Logo";
import { PanelMenu } from "@/components/admin/PanelMenu";
import { Sidebar } from "@/components/admin/Sidebar";
import { requireUser } from "@/lib/auth";

/* The admin panel's frame: sidebar on the left, the screen on the right (a bar at the top on tablets and phones). Logged-in admins only
   (every screen and every save checks the login again by itself). */
export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  const me = await requireUser();
  return (
    <div className="lg:flex min-h-screen [--px:20px] md:[--px:32px] xl:[--px:48px] [--pt:24px] md:[--pt:40px] [--bar:60px] lg:[--bar:0px]">
      <PanelMenu logo={<Logo />}>
        <Sidebar />
        {/* signed-in admin: who it is, then the two ways out (the website, or log out) */}
        <div className="mt-auto flex-none rounded-[16px] bg-white border border-solid border-line shadow-[0_10px_28px_rgba(80,40,90,.08)] overflow-hidden">
          <div className="flex items-center gap-3 p-3.5">
            <span aria-hidden="true" className="size-10 flex-none grid place-items-center rounded-full [background:var(--grad)] text-white font-display font-semibold text-[16px] uppercase">
              {(me.name || me.email).trim().charAt(0)}
            </span>
            <div className="min-w-0">
              <b className="block text-[14px] leading-tight capitalize truncate">{me.name}</b>
              <small className="block mt-0.5 text-[12.5px] text-muted truncate" title={me.email}>{me.email}</small>
            </div>
          </div>
          <div className="grid grid-cols-2 border-t border-solid border-line border-x-0 border-b-0">
            <a href="/" target="_blank" rel="noopener" className="flex items-center justify-center gap-1.5 h-11 text-[13px] font-semibold text-ink hover:text-violet hover:bg-peach transition-colors">
              <svg viewBox="0 0 24 24" className="size-4 fill-none stroke-current stroke-[1.9] [stroke-linecap:round] [stroke-linejoin:round]" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
              View Site
            </a>
            <form action={logout} className="contents">
              <button type="submit" className="flex items-center justify-center gap-1.5 h-11 border-0 border-l border-solid border-line bg-transparent text-[13px] font-semibold text-muted hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer">
                <svg viewBox="0 0 24 24" className="size-4 fill-none stroke-current stroke-[1.9] [stroke-linecap:round] [stroke-linejoin:round]" aria-hidden="true"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4" /></svg>
                Log Out
              </button>
            </form>
          </div>
        </div>
      </PanelMenu>
      <main className="flex-1 min-w-0 px-[var(--px)] pt-[var(--pt)] pb-28 md:pb-10">
        {children}
      </main>
    </div>
  );
}
