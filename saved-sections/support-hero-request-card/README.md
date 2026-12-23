# Support hero — sample request card (removed 2026-12-21)

The right column of the Support hero: a "Request #IH-48213 · Solved in 7 min" card with a 4-step
timeline (You → Sam Joined → Found It → Fixed), a "Summary sent to your email ★★★★★" footer, and two
floating badges ("6 Experts Online Now", "We Never Ask for Passwords").

Removed at the user's request; the 3-step help form moved into the right column instead.

To restore: put section.html back as the second column of `.ns-hero-in`, move the form back inside
`.ns-hero-copy` (after the hero text), set the hero grid back to `minmax(0,1fr) 500px` with a 56px gap,
the title back to 58px and `.ns-hero .hero-sub` margin-bottom back to 28px, and add styles.css to the
Support part of site.css (scoped with `:where(.page-support)`).
