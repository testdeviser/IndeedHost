# IndeedHost — Contact page · Step 3: Our Offices

Section 3 of 3 · Background: **peach** (the form section above is white). The footer follows straight after.

**Layout:** two columns, inside one large white card with rounded corners.
- **Left (about 40%):** the office cards, stacked.
- **Right (about 60%):** a soft map illustration in the site's colours, with a glowing gradient pin for each office. It is not a Google Map: it loads fast, has no cookies and fits the design.
- Hovering or clicking an office card lights up its pin, and the pin's label pops up. Hovering a pin highlights its card.

---

## Section heading (centred)

**Label (pill):** Our Offices

**Title:** Come Say **Hello.**

**Sub-text:**
We're a real team with real offices. Most of our help happens online, 24/7 — but you're always welcome to visit us. Just book a time first so the right person is there to meet you.

---

## Office cards (3)

Each card has: a small tag, the city, the full address with a **Copy** button, phone, hours, a live **Open Now / Closed Now** badge (worked out from IST time), and a **Get Directions →** link that opens Google Maps in a new tab.

| # | Tag | City | Address | Phone | Hours |
|---|---|---|---|---|---|
| 1 | **Head Office** (gradient tag) | [City], India | [Building, Street], [Area], [City], [State] – [PIN] | +91 XXXXX XXXXX | Mon–Sat, 9am–9pm IST |
| 2 | **Support Centre** | [City], India | [Building, Street], [Area], [City], [State] – [PIN] | +91 XXXXX XXXXX | Support team on site 24/7 · Visits Mon–Sat, 10am–6pm IST |
| 3 | **International Office** (optional) | [City], [Country] | [Street], [City] [Postcode], [Country] | +XX XXX XXX XXXX | Mon–Fri, 9am–6pm local time |

*If there are only 2 offices, card 3 is dropped and the 2 cards get a little more room. The layout works with 2 or 3.*

**Badge wording:** "Open Now" (green dot) · "Closed Now — Opens at 9am IST" (grey dot)

**Under the cards, a small note with a calendar icon:**
Visiting Us? Visits are by appointment only. **Book a Visit →** (opens the Book a Free Call form, with "Office Visit" picked)

---

## Map side — details

- **Map style:** a soft dotted map of India (or the world, if there is an international office) in light peach and lilac, with faint gradient glows matching the hero.
- **Pins:** gradient pins (violet → orange) with a slow pulse. The Head Office pin is a little larger.
- **Pin label (shows on hover or click):** city name + tag, e.g. **[City] · Head Office**
- **Floating chip in the map's corner:** 🌍 Serving Customers in 40+ Countries · 24/7 Online

---

## Facts the client needs to confirm

- **Offices:** how many (2 or 3), and for each one the tag (head office, support centre, sales office…), the full address with PIN or postcode, phone number and opening hours.
- **Visits:** are walk-ins welcome, or visits by appointment only (as written)?
- **Registered office:** if it differs from the head office, should it be shown? It can go in the business details box from step 2.
- **"40+ countries":** the real number of countries IndeedHost serves, or should this chip be removed?
- **Map:** India-only map, or a world map if there is an international office?

---

## Build summary (all 3 steps)

- **Files:** `contact.html`, `contact.css`, `contact.js`, built the same way as the Support page, reusing the shared header, footer, buttons and currency menu.
- **Links:** the footer "Contact" link on every page will point to `contact.html`. The header menu stays Hosting · Domains · Pricing · Support, unless you'd like "Contact" added.
- **Sections:** 1 Hero Banner (peach) → 2 Contact Form + Ways to Reach Us (white) → 3 Our Offices (peach) → Footer.
