/* Shared look of the admin panel, in the site's theme (peach, white cards, violet→orange gradient).
   The site has no CSS reset (no Tailwind preflight), so these classes set borders, fonts and margins themselves. */

export const btn = {
  primary:
    "inline-flex items-center justify-center gap-2 h-11 px-5 rounded-btn border-0 bg-grad text-white font-semibold text-[15px] " +
    "shadow-grad cursor-pointer transition-[box-shadow,transform] hover:shadow-grad-hover hover:-translate-y-px disabled:opacity-60 disabled:cursor-default disabled:translate-y-0 whitespace-nowrap",
  secondary:
    "inline-flex items-center justify-center gap-2 h-11 px-5 rounded-btn border-[1.5px] border-solid border-[#DCCFD0] bg-white text-ink font-semibold text-[15px] " +
    "cursor-pointer transition-colors hover:border-magenta hover:text-magenta disabled:opacity-60 whitespace-nowrap",
  small:
    "inline-flex items-center justify-center gap-1.5 h-8.5 px-3 rounded-[10px] border-[1.5px] border-solid border-[#E5D9D4] bg-white text-ink font-semibold text-[13px] " +
    "cursor-pointer transition-colors hover:border-magenta hover:text-magenta whitespace-nowrap disabled:opacity-50 disabled:cursor-default",
  danger:
    "inline-flex items-center justify-center gap-2 h-11 px-5 rounded-btn border-[1.5px] border-solid border-[#F3C4C4] bg-white text-[#B91C1C] font-semibold text-[15px] " +
    "cursor-pointer transition-colors hover:bg-[#FFF5F5] whitespace-nowrap",
};

export const input =
  "block w-full h-11 rounded-[10px] border-[1.5px] border-solid border-line bg-white px-3.5 font-[inherit] text-[16px] md:text-[15px] text-ink outline-none " +
  "transition-[border-color,box-shadow] focus:border-violet focus:shadow-[0_0_0_4px_rgba(124,58,237,.12)] placeholder:text-[#A79FAE]";
export const textarea = input.replace("h-11", "min-h-24 py-2.5 leading-[1.55] resize-y");
export const label = "block mb-1.5 text-[13.5px] font-semibold text-ink";
export const help = "mt-1.5 mb-0 text-[12.5px] leading-[1.5] text-muted";
export const card = "rounded-card bg-white border border-solid border-line shadow-[0_10px_30px_rgba(80,40,90,.05)]";

/** The strip with the title and Save buttons at the top of an editor; it stays in view from tablets up. */
export const stickyHead =
  "md:sticky top-[var(--bar)] z-10 -mx-[var(--px)] -mt-[var(--pt)] mb-6 px-[var(--px)] pt-5 md:pt-8 pb-5 md:bg-[#FBF7F5]/92 md:backdrop-blur-md border-b border-solid border-line border-x-0 border-t-0";
/** An editor's buttons: beside the title, and on phones in a bar at the bottom of the screen, always in reach. */
export const saveBar =
  "flex items-center gap-3 flex-none max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:gap-2 max-md:px-4 max-md:pt-3 max-md:pb-[max(12px,env(safe-area-inset-bottom))] " +
  "max-md:bg-white max-md:border-0 max-md:border-t max-md:border-solid max-md:border-line max-md:shadow-[0_-10px_30px_rgba(80,40,90,.08)] max-md:*:flex-1 max-md:*:px-2 max-md:*:text-[14px]";

/** What happened on save. On phones an error sits above the bottom bar; a success shows as "Saved" on the button. */
export function SaveNotice({ msg }: { msg?: { ok?: string; error?: string } | null }) {
  if (!msg) return null;
  return (
    <div className={`mt-4 max-md:mt-0 ${msg.error ? "max-md:fixed max-md:inset-x-4 max-md:bottom-20 max-md:z-20" : "max-md:hidden"}`}>
      <Notice kind={msg.error ? "error" : "ok"}>{msg.error || msg.ok}</Notice>
    </div>
  );
}

export function PageHead({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex max-md:flex-col md:items-end justify-between gap-x-6 gap-y-4 mb-6 md:mb-8">
      <div>
        <h1 className="m-0 font-display text-[28px] md:text-[34px] leading-[1.1] font-bold tracking-[-0.025em]">{title}</h1>
        {sub && <p className="mt-2 mb-0 text-[15.5px] text-muted max-w-[720px] leading-[1.55]">{sub}</p>}
      </div>
      {children && <div className="flex items-center gap-3 flex-none">{children}</div>}
    </div>
  );
}

export function Notice({ kind = "ok", children }: { kind?: "ok" | "error" | "info"; children: React.ReactNode }) {
  const tone = {
    ok: "bg-[#ECFDF3] border-[#B7E9C9] text-[#166534]",
    error: "bg-[#FFF4F4] border-[#F3C4C4] text-[#B91C1C]",
    info: "bg-lilac border-[#E0D2FB] text-[#5B21B6]",
  }[kind];
  return <div className={`rounded-[12px] border border-solid px-4 py-3 text-[14px] leading-[1.5] font-medium ${tone}`}>{children}</div>;
}

export function Badge({ tone = "grey", children }: { tone?: "green" | "amber" | "grey" | "violet"; children: React.ReactNode }) {
  const c = {
    green: "bg-[#ECFDF3] text-[#166534]",
    amber: "bg-[#FFF7E6] text-[#92400E]",
    grey: "bg-[#F4EFED] text-muted",
    violet: "bg-lilac text-[#6D28D9]",
  }[tone];
  return <span className={`inline-flex items-center h-6 px-2.5 rounded-full text-[12px] font-semibold whitespace-nowrap ${c}`}>{children}</span>;
}
