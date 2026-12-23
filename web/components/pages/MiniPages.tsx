import { PageFrame } from "@/components/Chrome";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

/* The 404 and Thank You pages, in Tailwind.
   The classes mn-in, mn-code and mn-burst carry no styles: they are hooks for the entrance animation, the bobbing
   4s and the confetti in public/ih.js (site.js, the "mini" part), which runs because #ih-page has page-mini. */

/** One short centred column with a heading, a line of text and two buttons. */
function MiniColumn({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative z-2 px-[var(--gx)] pt-9 pb-[110px] text-center">
      <div className="mn-in mx-auto max-w-[820px]">{children}</div>
    </div>
  );
}

function Title({ children }: { children: React.ReactNode }) {
  return (
    <h1 className="mt-[18px] mb-4 font-display text-[52px] leading-[1.04] font-bold tracking-[-0.035em] text-balance max-md:text-[38px] lg:whitespace-nowrap">
      {children}
    </h1>
  );
}

function Sub({ children }: { children: React.ReactNode }) {
  return <p className="mx-auto mt-0 mb-[30px] max-w-[560px] text-[18px] leading-[1.65] max-md:text-[16px] text-muted">{children}</p>;
}

const Grad = ({ children }: { children: React.ReactNode }) => <span className="text-grad">{children}</span>;

/* ---------------------------------------------------------------- 404 */

const POPULAR = [
  ["/hosting", "Web Hosting"],
  ["/wordpress-hosting", "WordPress Hosting"],
  ["/domains", "Domains"],
  ["/pricing", "Pricing"],
  ["/faq", "Help & FAQ"],
];

export function NotFoundPage() {
  return (
    <PageFrame route="/404" pageClass="page-hosting page-mini page-404">
      <MiniColumn>
        {/* "4 0 4": the 0 is a white disc in a gradient ring, with a globe and an orange dot circling it */}
        <div
          className="mn-code mb-[44px] max-md:[zoom:.75] flex items-center justify-center gap-2.5 font-display text-[150px] leading-none font-bold tracking-[-0.04em]"
          aria-hidden="true"
        >
          <b className="inline-block font-bold text-grad">4</b>
          <span className="relative mx-1.5 grid size-[122px] place-items-center rounded-full bg-white shadow-[0_22px_50px_rgba(124,58,237,.18)]">
            <span className="absolute inset-0 rounded-full p-[11px] ring-grad" />
            <Icon strokeWidth={1.8} className="size-12 text-violet">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18" />
            </Icon>
            <span className="absolute -inset-4 animate-orbit rounded-full motion-reduce:animate-none">
              <i className="absolute top-0 left-1/2 -ml-[7px] size-3.5 rounded-full bg-orange shadow-[0_0_0_4px_#fff]" />
            </span>
          </span>
          <b className="inline-block font-bold text-grad">4</b>
        </div>
        <Title>
          This Page Took a <Grad>Wrong Turn.</Grad>
        </Title>
        <Sub>The page you&apos;re looking for has moved or no longer exists. Let&apos;s get you back on track.</Sub>
        <div className="flex flex-wrap justify-center gap-3.5">
          <Button href="/" back>
            Back to Home
          </Button>
          <Button href="/contact" variant="line">
            Contact Support
          </Button>
        </div>
        <p className="mt-[34px] mb-0 flex flex-wrap items-center justify-center gap-2 text-[14px] text-muted">
          <span className="mr-1">Popular Pages:</span>
          {POPULAR.map(([href, name]) => (
            <a
              key={href}
              href={href}
              className="rounded-full border border-[#EFE3DE] bg-white/75 px-3.5 py-[7px] text-[14px] font-semibold text-ink transition-[border-color,color,transform] duration-250 hover:-translate-y-0.5 hover:border-transparent hover:text-violet hover:[background:linear-gradient(#fff,#fff)_padding-box,linear-gradient(90deg,#7c3aed,#c24fa3_52%,#f0884a)_border-box]"
            >
              {name}
            </a>
          ))}
        </p>
      </MiniColumn>
    </PageFrame>
  );
}

/* ---------------------------------------------------------------- Thank You */

export function ThankYouPage() {
  return (
    <PageFrame route="/thank-you" pageClass="page-hosting page-mini page-thanks">
      <MiniColumn>
        {/* a gradient tick that draws itself, two soft ripples, and a confetti burst (added by the script).
            The ripples grow to 1.9x (about 47px past the circle), so the bottom gap keeps them off the title. */}
        <div className="relative mx-auto mt-[22px] mb-[68px] size-[104px]" aria-hidden="true">
          <span className="absolute inset-0 animate-ripple rounded-full border-2 border-violet/35 motion-reduce:animate-none" />
          <span className="absolute inset-0 animate-ripple rounded-full border-2 border-violet/35 [animation-delay:1.2s] motion-reduce:animate-none" />
          <span className="mn-burst absolute top-1/2 left-1/2 z-1 size-0 [&_i]:absolute [&_i]:-top-1 [&_i]:-left-1 [&_i]:size-2 [&_i]:rounded-[2px]" />
          <span className="absolute inset-0 z-2 grid place-items-center rounded-full bg-grad shadow-[0_18px_40px_rgba(124,58,237,.3)]">
            <Icon
              strokeWidth={2.6}
              className="size-[50px] text-white [&_path]:animate-draw [&_path]:[stroke-dasharray:30] [&_path]:[stroke-dashoffset:30] motion-reduce:[&_path]:animate-none motion-reduce:[&_path]:[stroke-dashoffset:0]"
            >
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </Icon>
          </span>
        </div>
        <Title>
          Thank You! <Grad>We&apos;ve Got It.</Grad>
        </Title>
        <Sub>
          Your request is in. An IndeedHost expert will get back to you shortly — usually within minutes, any hour of the
          day.
        </Sub>
        <div className="flex flex-wrap justify-center gap-3.5">
          <Button href="/" back>
            Back to Home
          </Button>
          <Button href="/faq" variant="line">
            Visit Help Center
          </Button>
        </div>
        <p className="mt-[34px] mb-0 text-[14px] text-muted">
          No email after a few minutes? Check your spam folder or{" "}
          <a href="/contact" className="font-semibold text-violet">
            contact us
          </a>
          .
        </p>
      </MiniColumn>
    </PageFrame>
  );
}
