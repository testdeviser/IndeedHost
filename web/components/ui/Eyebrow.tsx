/** The small lilac label above a heading, e.g. "ERROR 404" (same look as the .pill-eyebrow labels on the other pages). */
export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="m-0 inline-flex items-center gap-[9px] rounded-full border border-violet/20 bg-lilac px-4 py-2 text-[13px] font-bold tracking-[.14em] text-violet uppercase">
      {children}
    </p>
  );
}
