# IndeedHost — Support page · Step 4: Our Support Promise + Server Status

Same design system as the other pages. Section 6 has a white background, section 7 peach, continuing the alternation (4 white · 5 peach · 6 white · 7 peach).

---

## Section 6 · Our Support Promise

**Label (pill):** Our Promise

**Heading:** Help That Actually **Helps.**

**Sub-text:** Every person on our support team can see your account and fix the problem — not just pass you along to someone else.

**Layout:** two parts.
- **Top: 4 promise cards in a row.** Each has an icon tile, a title and two short lines. They lift on hover, same as the billing cards on the Pricing page.
- **Below: one wide light card.** Four big numbers on the left and a customer quote on the right.

### 4 promise cards

| # | Icon | Title | Lines |
|---|------|-------|-------|
| 1 | users | **Real People, Always** | You talk to a trained expert from the first message. No chatbot mazes, no "press 1 for…". |
| 2 | bolt | **We Fix It for You** | If it's something we can do, we do it — DNS records, plugin errors, email setup — while you wait. |
| 3 | headset | **Plain Words, No Jargon** | We explain what happened and what we changed in simple language, so you're never left guessing. |
| 4 | bell | **We Follow Up** | If a fix takes time, we keep you updated by email or WhatsApp until it's done. You never have to chase us. |

### Numbers + quote card

**4 numbers (count up when the card scrolls into view):**

| Number | Label |
|--------|-------|
| **1:42** | Average First Reply on Chat |
| **92%** | Solved in the First Conversation |
| **4.9/5** | Support Rating From Customers |
| **24/7/365** | Every Hour, Every Day of the Year |

**Quote (right side, with 5 stars and a small photo):**
> **"A real person fixed it in five minutes."** I messaged at 11 pm about a DNS record. No ticket queue, no bots — just help.
> — Lucas Martin, Architect, Lyon

*(The same review shown on the homepage.)*

---

## Section 7 · Server Status

**Label (pill):** Server Status

**Heading:** Is It Just Me? **Check Live Status.**

**Sub-text:** See how every IndeedHost service is running right now. If something's wrong on our side, you'll see it here first — before you need to ask.

**Layout:** one large white panel, the same width as the other sections.
- **Top bar:** the overall status, with a green pulse dot.
- **Below it:** a list of services, each with its own 90-day uptime bar.
- **Right column:** maintenance and alerts.

### Top bar

- **Status:** ● **All Systems Operational**
- **Small line:** Last Checked 30 Seconds Ago · Times in IST
- **If there's a problem:** the bar turns amber ("Some Services Are Slower Than Usual") or red ("We're Fixing an Outage") and shows the latest update from our team.

### Services list

Each row shows the service name, a status tag, a 90-day bar (90 thin bars, one per day, green or amber) and the uptime percentage. Hovering a day shows its date and status, e.g. "12 Dec · No Issues".

| Service | Status | 90-Day Uptime |
|---------|--------|--------------:|
| **Web Hosting** | Operational | 99.99% |
| **WordPress Hosting** | Operational | 99.99% |
| **VPS** | Operational | 99.98% |
| **Business Email** | Operational | 99.98% |
| **DNS & Domains** | Operational | 100% |
| **Client Portal** | Operational | 99.97% |
| **Payments (Razorpay & PayPal)** | Operational | 99.95% |

**Legend (small, under the bars):** ■ No Issues · ■ Slow Performance · ■ Outage

### Right column

**Card 1 · Scheduled Maintenance**
- **Title:** Scheduled Maintenance
- **Line:** No maintenance is planned right now. We always tell you at least 48 hours ahead, by email and WhatsApp, and we only do it at night (2am–5am IST).

**Card 2 · Get Status Alerts**
- **Title:** Get Status Alerts
- **Line:** Get a message as soon as something changes, and again when it's fixed.
- **Input + button:** Email or WhatsApp number · **Subscribe**
- **Small line:** Unsubscribe any time.

**Link under the panel:** See Full Status Page & Past Incidents →

---

## Notes for the client

- **Numbers are placeholders:** 92% solved in the first conversation, 4.9/5 rating, and the uptime percentages. Please give the real figures, or say which to remove until they exist.
- **The quote** is the sample review already used on the homepage. Swap it for a real customer review before launch.
- **Live status** needs a status tool (e.g. Better Stack, UptimeRobot, Statuspage) to supply the real data. Until then the section can show a fixed "All Systems Operational" state.
- **Maintenance window** (2am–5am IST, 48 hours' notice) is a suggestion. Please confirm.
- **Status alerts:** should WhatsApp alerts come from the same WhatsApp number as support?
