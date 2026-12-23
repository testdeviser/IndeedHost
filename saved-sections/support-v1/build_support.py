import re, html, datetime
D = '/Users/td-designer/Downloads/indeedhost/'
S = '/private/tmp/claude-502/s/267949170225/scratchpad/'
pri = open(D + 'pricing.html').read()
tpl = open(S + 'support_tpl.html').read()

# icons + helpers: reuse the Pricing build's set (only the part before it writes anything)
src = open(S + 'build_pricing.py').read()
ns = {}
exec(src[:src.index('inr = lambda')].replace("tpl = open(S + 'pricing_tpl.html').read()", ''), ns)
P, ARROW, STAR = ns['P'], ns['ARROW'], ns['STAR']
P.update({
 'search': '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
 'wa': re.search(r'aria-label="WhatsApp"><svg[^>]*>(.*?)</svg>', pri).group(1),
 'chat': '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
 'tick': '<path d="M4 12.5l5 5L20 6.5"/>',
 'list': '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
 'tool': '<path d="M14.5 6.5a4 4 0 00-5.2 5.2L4 17v3h3l5.3-5.3a4 4 0 005.2-5.2l-2.6 2.6-2.4-.6-.6-2.4z"/>',
})
def ico(name, cls=''):
    assert name in P, name
    c = f' class="{cls}"' if cls else ''
    return f'<svg{c} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{P[name]}</svg>'
esc = lambda s: html.escape(s, False)
def cut(src, start, end):
    a = src.index(start); b = src.index(end, a) + len(end)
    return src[a:b]

# ---------- shared header / footer / expert box (from the Pricing page) ----------
nav = cut(pri, '<header class="nav">', '</header>')
for a, b in [('<a href="pricing.html" aria-current="page">Pricing</a>', '<a href="pricing.html">Pricing</a>'),
             ('<a href="support.html">Support</a>', '<a href="support.html" aria-current="page">Support</a>')]:
    assert nav.count(a) == 1, a; nav = nav.replace(a, b)
nav = '  ' + nav
foot = cut(pri, '<footer class="foot">', '</footer>')
for a, b in [('<a href="#top">Pricing</a>', '<a href="pricing.html">Pricing</a>'),
             ('href="#plans" data-prod-go="email">Business Email', 'href="pricing.html?p=email">Business Email'),
             ('<a href="support.html">Help &amp; FAQ</a>', '<a href="#topics">Help &amp; FAQ</a>'), ('<a href="support.html#status">Server Status</a>', '<a href="#status">Server Status</a>')]:
    assert foot.count(a) == 1, a; foot = foot.replace(a, b)
avs = cut(pri, '<span class="xp-avs">', '</span>')
faq_help = '        ' + cut(pri[pri.index('id="faqPanel"'):], '<div class="fa-help">', '<em data-vote-msg></em></div>')

# =====================================================================
#  CONTENT (content/support-page/01–05, approved)
# =====================================================================
TOPICS = [
 ('Getting Started', 'rocket', 'Your first steps, from payment to a live website', 14, 'web', ['Your First 10 Minutes With IndeedHost', 'Find Your Login Details', 'Build Your First Website']),
 ('Client Portal', 'layout', 'Your account, services, logins and team access', 18, 'acct', ['Reset Your Client Portal Password', 'Add a Team Member', 'Turn On Two-Step Login']),
 ('Web Hosting &amp; cPanel', 'server', 'Files, databases, PHP and everyday hosting tasks', 32, 'web', ['Log In to cPanel', 'Change Your PHP Version', 'Create a Database']),
 ('WordPress', 'wp', 'Install, speed up and secure your WordPress site', 26, 'web', ['Install WordPress in One Click', 'Fix "Error Establishing a Database Connection"', 'Speed Up a Slow WordPress Site']),
 ('Domains', 'globe', 'Register, transfer, renew and protect your domain', 22, 'dom', ['Transfer a Domain to IndeedHost', 'Point Your Domain to IndeedHost', 'Renew a Domain']),
 ('DNS', 'branch', 'Records, nameservers and connecting other services', 15, 'dom', ['Change Your Nameservers', 'Add an A, CNAME, MX or TXT Record', 'How Long DNS Changes Take']),
 ('Business Email', 'mail', 'Mailboxes, phone and Outlook setup, spam and forwarding', 24, 'dom', ['Set Up Email on iPhone or Android', 'Add Your Email to Outlook or Gmail', 'Stop Emails Going to Spam']),
 ('SSL &amp; Security', 'lock', 'HTTPS, malware scans, firewalls and safe logins', 12, 'web', ['Fix the "Not Secure" Warning', 'Force HTTPS on Your Site', 'What to Do If Your Site Is Hacked']),
 ('Billing &amp; Payments', 'card', 'Invoices, GST, renewals, payment methods and refunds', 16, 'acct', ['Download Your GST Invoice', 'Turn Auto-Renew On or Off', 'Ask for a Refund']),
 ('Website Migration', 'move', 'Move your site and email to IndeedHost, free', 9, 'web', ['Ask for a Free Migration', 'Move a WordPress Site Yourself', 'Move Email From Gmail or Outlook']),
 ('VPS', 'term', 'Root access, operating systems, firewalls and snapshots', 20, 'adv', ['Connect to Your VPS With SSH', 'Reinstall the Operating System', 'Take and Restore a Snapshot']),
 ('Backups &amp; Files', 'backup', 'Restore your site, download backups, manage files', 11, 'web', ['Restore Your Website From a Backup', 'Download a Full Backup', 'Upload Files With File Manager']),
]
TOTAL = sum(t[3] for t in TOPICS)
assert TOTAL == 219
FILTERS = [('all', 'All Topics'), ('web', 'Websites'), ('dom', 'Domains &amp; Email'), ('acct', 'Account &amp; Billing'), ('adv', 'Advanced')]

POP = [
 ('most', 'Most Read', [('Point Your Domain to IndeedHost', 'Domains', 3), ('Set Up Email on iPhone or Android', 'Business Email', 4), ('Install WordPress in One Click', 'WordPress', 2),
                        ('Fix the "Not Secure" Warning', 'SSL &amp; Security', 3), ('Restore Your Website From a Backup', 'Backups &amp; Files', 2), ('Download Your GST Invoice', 'Billing &amp; Payments', 1)]),
 ('new', 'New to IndeedHost', [('Your First 10 Minutes With IndeedHost', 'Getting Started', 4), ('Find Your Login Details', 'Getting Started', 1), ('Build Your First Website', 'Getting Started', 6),
                               ('Create Your First Business Email', 'Business Email', 2), ('Ask for a Free Website Migration', 'Website Migration', 2), ('Turn On Two-Step Login', 'Client Portal', 2)]),
 ('fix', 'Fix a Problem', [("My Website Is Down — What to Check First", 'Web Hosting &amp; cPanel', 3), ("I'm Not Getting Emails", 'Business Email', 4), ('Fix "Error Establishing a Database Connection"', 'WordPress', 3),
                           ("My Domain Isn't Working After a Change", 'DNS', 3), ('Speed Up a Slow WordPress Site', 'WordPress', 5), ('What to Do If Your Site Is Hacked', 'SSL &amp; Security', 4)]),
]
STEPS = ['Log In to Your Client Portal', 'Point Your Domain to IndeedHost', 'Install WordPress or Upload Your Site', 'Create Your Business Email', 'Turn On Free SSL and Daily Backups']

FIXES = [
 ('lock', 'Reset a Password', 'Reset the password for your Client Portal, cPanel, WordPress or an email account', 'Takes 30 Seconds', 'Reset Now', 'How Passwords Work', 'password login forgot reset'),
 ('backup', 'Restore a Backup', 'Pick a date and roll your whole website back, files and database together', 'Takes 1 Minute', 'Restore Now', 'How Backups Work', 'backup restore undo broken'),
 ('globe', 'Point a Domain', 'Connect your domain to your website with the right settings filled in for you', 'Takes 1 Minute', 'Connect Now', 'Point Your Domain', 'domain point connect dns nameserver'),
 ('phone2', 'Email on Your Phone', 'Get the exact settings for iPhone, Android or Outlook, or send them to your WhatsApp', 'Takes 2 Minutes', 'Get My Settings', 'Email Setup Guide', 'email phone iphone android outlook imap smtp settings'),
 ('receipt', 'Download a GST Invoice', 'Download any invoice as a PDF, with your GSTIN on it', 'Takes 10 Seconds', 'Get Invoice', 'About GST Invoices', 'gst invoice bill receipt download'),
 ('refresh', 'Renew a Service', 'Renew a domain, hosting plan or add-on before it runs out', 'Takes 1 Minute', 'Renew Now', 'About Renewals', 'renew renewal expire expiry'),
]

CHANNELS = [
 ('wa', 'WhatsApp', 'Message us from your phone. Send screenshots and voice notes. Your chat history stays in one place.', 'Usually Within 5 Minutes', '24/7', 'Message Us on WhatsApp', 'href="#" data-wa', 'wa'),
 ('phone', 'Phone', "Talk it through with an expert. Best when your website is down or it's urgent.", 'Answered in Under 2 Minutes', '24/7', 'Call +91 XXXXX XXXXX', 'href="#"', 'phone'),
 ('inbox', 'Support Ticket', 'For detailed problems. Add screenshots and files, and track every update in your Client Portal.', 'First Reply Within 2 Hours', '24/7', 'Open a Ticket', 'href="#"', 'ticket'),
 ('calplus', 'Free Expert Call', 'A 15-minute video or phone call to plan your website, email or move to IndeedHost. No sales script.', 'Usually Reply Within 1 Business Hour', 'Mon–Sat, 9am–9pm IST', 'Book a Free Call', 'href="index.html#expert"', 'call'),
]
PICK = [('Quick Question', 'Live Chat', 'chat'), ('Website Down or Urgent', 'Phone', 'phone'), ('Detailed Problem With Screenshots', 'Support Ticket', 'ticket'), ('Planning Something New', 'Free Expert Call', 'call')]

PROMISES = [('users', 'Real People, Always', 'You talk to a trained expert from the first message. No chatbot mazes, no "press 1 for…".'),
            ('bolt', 'We Fix It for You', "If it's something we can do, we do it — DNS records, plugin errors, email setup — while you wait."),
            ('headset', 'Plain Words, No Jargon', "We explain what happened and what we changed in simple language, so you're never left guessing."),
            ('bell', 'We Follow Up', "If a fix takes time, we keep you updated by email or WhatsApp until it's done. You never have to chase us.")]
NUMS = [('1:42', 'time', 102, 'Average First Reply on Chat'), ('92%', 'pct', 92, 'Solved in the First Conversation'),
        ('4.9/5', 'rate', 49, 'Support Rating From Customers'), ('24/7/365', 'none', 0, 'Every Hour, Every Day of the Year')]

SERVICES = [('Web Hosting', '99.99%', [61]), ('WordPress Hosting', '99.99%', [61]), ('VPS', '99.98%', [23, 24]), ('Business Email', '99.98%', [47]),
            ('DNS &amp; Domains', '100%', []), ('Client Portal', '99.97%', [12, 70]), ('Payments (Razorpay &amp; PayPal)', '99.95%', [35, 36, 80])]

FAQ = [
 ('contact', 'Contacting Us', "What's the Fastest Way to Get Help?", "<p>Live chat. Our average first reply is 1 minute 42 seconds, and the expert can look at your account while you chat. If your website is down or it's urgent, call us — phone calls are answered in under 2 minutes.</p>", '#', 'Start a Chat', 'data-chat'),
 ('contact', 'Contacting Us', 'Is Support Really Available 24/7?', '<p>Yes. Live chat, WhatsApp, phone and support tickets are answered every hour of every day, including Sundays and public holidays. Free 15-minute expert calls are booked Monday to Saturday, 9am–9pm IST.</p>', '#contact', 'See All Contact Options', ''),
 ('contact', 'Contacting Us', 'Can I Get Help in Hindi?', '<p>Yes. Our team supports you in English and Hindi on chat, WhatsApp and phone. Just say which you prefer at the start of the conversation.</p>', '#contact', 'Talk to a Real Person', ''),
 ('cover', 'What We Cover', 'What Will Your Team Help Me With?', "<p>Anything to do with your IndeedHost services: getting started, domains and DNS, business email, WordPress errors, SSL, backups, website moves, VPS setup and billing. If it's on our servers, we'll help you fix it.</p>", '#topics', 'Browse Help Topics', ''),
 ('cover', 'What We Cover', 'Will You Fix Problems With My WordPress Theme or Plugins?', "<p>We'll find what's causing the problem and get your site working again — for example by switching off a faulty plugin or restoring a backup. Custom design work and writing new code aren't included, but we're happy to point you to someone who can help.</p>", '#topics', 'WordPress Guides', ''),
 ('cover', 'What We Cover', 'Will You Help Me Move My Website From Another Host?', '<p>Yes, for free. Our team moves your website, databases and email with zero downtime, and tells you when it\'s done. Most moves are finished within 24 hours.</p>', 'hosting.html#start', 'Ask for a Free Migration', ''),
 ('account', 'Account &amp; Security', "How Do You Check It's Really Me?", '<p>Before we look at your account, we ask for the 6-digit Support PIN shown in your Client Portal, or we send a confirmation to your registered email. We will never ask for your password, an OTP or your card number.</p>', '#', 'Find Your Support PIN', ''),
 ('account', 'Account &amp; Security', 'Can Someone From My Team Contact Support for Me?', "<p>Yes. Add them as a team member in your Client Portal and choose what they can see and change. Our support team will then help them just like they'd help you.</p>", '#', 'Add a Team Member', ''),
 ('priority', 'Priority Support', 'What Do I Get With Priority Support?', "<p>Your chats, calls and tickets go to the front of the queue and are handled by a senior expert. It's included with the Pro and WP Pro plans, or you can add it to any plan for ₹199/mo.</p>", 'pricing.html#addons', 'See Add-On Prices', ''),
 ('priority', 'Priority Support', "What If I'm Not Happy With the Help I Got?", '<p>Tell us. Rate any chat or ticket when it ends, or email our support lead directly at support-lead@indeedhost.com. A senior team member will reply within 24 hours and make it right.</p>', 'mailto:support-lead@indeedhost.com', 'Contact the Support Lead', ''),
]
TRY = ['How Do I Point My Domain to IndeedHost?', 'How Do I Set Up Email on My Phone?', 'How Do I Install WordPress?', 'How Do I Restore a Backup?', 'How Do I Download My GST Invoice?', 'How Do I Get a Refund?']

# =====================================================================
#  MARKUP
# =====================================================================
chev = '<svg class="fq-arr" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'
try_chips = ''.join(f'<button type="button" class="sp-try-chip" data-q="{esc(q)}">{esc(q)}</button>' for q in TRY)

filters = ''.join(f'<button type="button" class="fc{" is-on" if k == "all" else ""}" data-tf="{k}" aria-pressed="{"true" if k == "all" else "false"}">{n}<em>{TOTAL if k == "all" else sum(t[3] for t in TOPICS if t[4] == k)}</em></button>' for k, n in FILTERS)
tcards = ''.join(f'''<article class="sp-tcard" data-tf="{f}" tabindex="0">
        <span class="inc-ico">{ico(i)}</span><h3>{n}</h3><p>{line}</p><span class="sp-tcount">{c} Guides</span>
        <div class="sp-tmore"><b>Most Read</b>{''.join(f'<a href="#" data-guide>{esc(g)}</a>' for g in gs)}<a href="#" class="sp-tall" data-guide>See All {c} Guides {ARROW}</a></div>
      </article>''' for n, i, line, c, f, gs in TOPICS)

ptabs = ''.join(f'<button type="button" class="sp-ptab{" is-on" if k == 0 else ""}" role="tab" aria-selected="{"true" if k == 0 else "false"}" data-pt="{key}">{name}</button>' for k, (key, name, _) in enumerate(POP))
plists = ''.join(f'''<ol class="sp-plist" data-pt="{key}"{'' if k == 0 else ' hidden'}>{''.join(f'<li><a href="#" data-guide><span class="sp-pn">{j + 1:02d}</span><span class="sp-pt"><b>{esc(t)}</b><em>{tp}</em></span><small>{m} Min Read</small>{ARROW}</a></li>' for j, (t, tp, m) in enumerate(rows))}</ol>''' for k, (key, _, rows) in enumerate(POP))
steps = ''.join(f'<li><span>{k + 1}</span>{s}</li>' for k, s in enumerate(STEPS))

fixes = ''.join(f'''<article class="sp-fcard" id="fix-{k}" data-k="{kw}">
        <div class="sp-ftop"><span class="inc-ico">{ico(i)}</span><em>{ico('clock')}{tm}</em></div>
        <h3>{t}</h3><p>{d}</p>
        <a href="#" class="btn-line sp-fbtn">{b} {ARROW}</a>
        <a href="#" class="sp-fguide" data-guide>{g}</a>
      </article>''' for k, (i, t, d, tm, b, g, kw) in enumerate(FIXES))

chans = ''
for i, n, d, rt, hrs, btn, attrs, key in CHANNELS:
    extra = '<a href="#" class="sp-cb-open">Or <b>Request a Call Back</b></a>' if key == 'phone' else ''
    form = '''<form class="sp-cb" hidden novalidate>
            <b>Request a Call Back</b>
            <label class="sr" for="cbName">Your name</label><input id="cbName" name="name" placeholder="Your Name" autocomplete="name" required>
            <label class="sr" for="cbPhone">Phone number</label><input id="cbPhone" name="phone" type="tel" placeholder="Phone Number" autocomplete="tel" required>
            <label class="sr" for="cbTopic">Topic</label><select id="cbTopic" name="topic"><option>Website Down</option><option>Email</option><option>Domains &amp; DNS</option><option>Billing</option><option>Something Else</option></select>
            <div class="sp-cb-acts"><button type="submit" class="btn-grad sm">Call Me Back</button><button type="button" class="sp-cb-x">Cancel</button></div>
            <p class="sp-cb-msg" aria-live="polite"></p>
          </form>''' if key == 'phone' else ''
    chans += f'''<article class="sp-ch" data-ch="{key}">
        <div class="sp-ch-in">
          <span class="inc-ico">{ico(i)}</span>
          <h3>{n}</h3><p>{d}</p>
          <ul class="sp-ch-meta"><li>{ico('clock')}{rt}</li><li>{ico('pulse')}{hrs}</li></ul>
          <a {attrs} class="btn-line sp-ch-btn">{btn}{'' if key == 'phone' else ' ' + ARROW}</a>{extra}
        </div>{form}
      </article>'''
picks = ''.join(f'<button type="button" class="sp-pick" data-pick="{k}"><span>{q}</span>{ARROW}<b>{c}</b></button>' for q, c, k in PICK)

proms = ''.join(f'<li><span class="inc-ico">{ico(i)}</span><h3>{t}</h3><p>{d}</p></li>' for i, t, d in PROMISES)
nums = ''.join(f'<li><b data-count="{kind}" data-to="{to}">{v}</b><span>{lbl}</span></li>' for v, kind, to, lbl in NUMS)

today = datetime.date(2026, 12, 18)
svc = ''
for name, up, bad in SERVICES:
    bars = ''
    for d in range(90):
        day = today - datetime.timedelta(days=89 - d)
        slow = d in bad
        cls = ' class="is-slow"' if slow else ''
        note = 'Slow Performance for 18 Minutes' if slow else 'No Issues'
        bars += f'<i{cls} data-d="{day.day} {day.strftime("%b")} · {note}"></i>'
    svc += f'<li><span class="sp-sv-n">{name}</span><span class="sp-sv-tag">Operational</span><span class="sp-sv-bars" aria-label="90-day history for {name}">{bars}</span><b>{up}</b></li>'

qs, ans = [], []
for k, (cat, tag, q, body, href, link, attr) in enumerate(FAQ):
    qs.append(f'        <button class="fq" role="tab" id="fq-{k}" aria-selected="false" aria-controls="faqPanel" tabindex="-1" data-cat="{cat}"><span class="fq-n">{k + 1:02d}</span><span class="fq-t">{esc(q)}</span>{chev}</button>')
    ans.append(f'      <template data-fa="{k}"><span class="fa-tag">{tag}</span><h3 class="fa-q">{esc(q)}</h3><div class="fa-body">{body}</div><a class="fa-link" href="{href}"{" " + attr if attr else ""}>{link} <span aria-hidden="true">→</span></a></template>')
cats = [('all', 'All Questions'), ('contact', 'Contacting Us'), ('cover', 'What We Cover'), ('account', 'Account &amp; Security'), ('priority', 'Priority Support')]
faq_cats = '\n'.join(f'      <button class="fc{" is-on" if k == "all" else ""}" data-cat="{k}" aria-pressed="{"true" if k == "all" else "false"}">{n}<em></em></button>' for k, n in cats)

out = tpl
for k, v in [('@@NAV@@', nav), ('@@FOOT@@', foot), ('@@TRY@@', try_chips), ('@@FILTERS@@', filters), ('@@TCARDS@@', tcards), ('@@TOTAL@@', str(TOTAL)),
             ('@@PTABS@@', ptabs), ('@@PLISTS@@', plists), ('@@STEPS@@', steps), ('@@FIXES@@', fixes), ('@@CHANS@@', chans), ('@@PICKS@@', picks),
             ('@@PROMS@@', proms), ('@@NUMS@@', nums), ('@@SVC@@', svc), ('@@FAQ_CATS@@', faq_cats), ('@@FAQ_Q@@', '\n'.join(qs)), ('@@FAQ_A@@', '\n'.join(ans)),
             ('@@FAQ_HELP@@', faq_help)]:
    assert out.count(k) >= 1, k; out = out.replace(k, v)
out = out.replace('@@AVS@@', avs)
out = re.sub(r'\{\{i:([a-z0-9]+)\}\}', lambda m: ico(m.group(1)), out)
out = out.replace('{{ARROW}}', ARROW)
assert '{{' not in out and '@@' not in out, re.findall(r'@@\w+@@|\{\{[^}]*\}\}', out)
open(D + 'support.html', 'w').write(out)
print('support.html', len(out.splitlines()), 'lines')
