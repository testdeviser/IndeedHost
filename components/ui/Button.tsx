import { ArrowLeft, ArrowRight } from "./Icon";

/* The site's two main buttons, same look as .btn-grad and .btn-line on the other pages:
   50px tall, 12px corners, 16px text; they lift on hover and the arrow slides right (a back arrow sits on the left and slides left). */
const base =
  "h-btn items-center justify-center gap-2.5 whitespace-nowrap rounded-btn px-[22px] text-[16px] font-semibold " +
  "transition-[transform,box-shadow,background-color,border-color,color] duration-250 ease-[ease] " +
  "hover:-translate-y-0.5 active:translate-y-0 " +
  "[&>svg]:size-[18px] [&>svg]:flex-none [&>svg]:transition-transform [&>svg]:duration-250";
const slide = { forward: "hover:[&>svg]:translate-x-1", back: "hover:[&>svg]:-translate-x-1" };

const variants = {
  /** gradient fill, white text */
  grad: "inline-flex border-0 bg-grad text-white shadow-grad hover:shadow-grad-hover",
  /** white with a thin border; turns magenta on hover */
  line: "flex border-[1.5px] border-[#DCCFD0] bg-white hover:border-magenta hover:text-magenta hover:shadow-line-hover",
};

export function Button({
  href,
  variant = "grad",
  arrow = false,
  back: backArrow = false,
  children,
}: {
  href: string;
  variant?: keyof typeof variants;
  arrow?: boolean;
  /** a left-pointing arrow before the text, for "back" links */
  back?: boolean;
  children: React.ReactNode;
}) {
  return (
    <a href={href} className={`${base} ${variants[variant]} ${slide[backArrow ? "back" : "forward"]}`}>
      {backArrow && <ArrowLeft />}
      {children}
      {arrow && <ArrowRight />}
    </a>
  );
}
