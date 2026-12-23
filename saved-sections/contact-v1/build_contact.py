import re, html
D = '/Users/td-designer/Downloads/indeedhost/'
S = '/private/tmp/claude-502/s/267949170225/scratchpad/'
pri = open(D + 'pricing.html').read()
tpl = open(S + 'contact_tpl.html').read()

# icons + helpers from the Pricing build (only the part before it writes anything)
src = open(S + 'build_pricing.py').read()
ns = {}
exec(src[:src.index('inr = lambda')].replace("tpl = open(S + 'pricing_tpl.html').read()", ''), ns)
P, ARROW = ns['P'], ns['ARROW']
P.update({
 'wa': re.search(r'aria-label="WhatsApp"><svg[^>]*>(.*?)</svg>', pri).group(1),
 'chat': '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
 'copy': '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 011-1h10"/>',
 'clip': '<path d="M20 11.5l-8 8a5 5 0 01-7-7l8.5-8.5a3.3 3.3 0 014.7 4.7L9.7 17a1.7 1.7 0 01-2.4-2.4l7.6-7.6"/>',
 'cal': '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 'nav': '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
 'send': '<path d="M21 3L10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>',
})
def ico(name, cls=''):
    assert name in P, name
    c = f' class="{cls}"' if cls else ''
    return f'<svg{c} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{P[name]}</svg>'
esc = lambda s: html.escape(s, False)
def cut(src, start, end):
    a = src.index(start); b = src.index(end, a) + len(end)
    return src[a:b]

# ---------- shared header / footer (from the Pricing page) ----------
nav = cut(pri, '<header class="nav">', '</header>')
nav = nav.replace('<a href="pricing.html" aria-current="page">Pricing</a>', '<a href="pricing.html">Pricing</a>')
assert 'aria-current' not in nav
nav = '  ' + nav
foot = cut(pri, '<footer class="foot">', '</footer>')
for a, b in [('<a href="#top">Pricing</a>', '<a href="pricing.html">Pricing</a>'),
             ('href="#plans" data-prod-go="email">Business Email', 'href="pricing.html?p=email">Business Email'),
             ('<a href="contact.html">Contact</a>', '<a href="#top">Contact</a>')]:
    assert foot.count(a) == 1, a; foot = foot.replace(a, b)
avs = cut(pri, '<span class="xp-avs">', '</span>')

# =====================================================================
#  CONTENT (content/contact-page/01–03, approved)
# =====================================================================
TOPICS = [  # key, chip, icon, team, reply, needs account field
 ('sales', 'New Plan or Sales Question', 'cart', 'Sales team', 'usually within 1 hour', False),
 ('help', 'Help With My Website', 'headset', 'Support team', 'usually within 2 hours', True),
 ('dom', 'Domains &amp; Email', 'globe', 'Support team', 'usually within 2 hours', True),
 ('bill', 'Billing &amp; Invoices', 'receipt', 'Billing team', 'usually within 2 hours', True),
 ('mig', 'Free Website Migration', 'move', 'Migration team', 'usually within 2 hours', False),
 ('press', 'Partnerships &amp; Press', 'users', 'Partnerships team', 'usually within 1 business day', False),
]
CODES = [('IN', '+91', 'India'), ('US', '+1', 'United States'), ('GB', '+44', 'United Kingdom'), ('AE', '+971', 'United Arab Emirates'),
         ('SG', '+65', 'Singapore'), ('AU', '+61', 'Australia'), ('CA', '+1', 'Canada'), ('DE', '+49', 'Germany'), ('FR', '+33', 'France')]
CHANNELS = [
 ('chat', 'Live Chat', 'Chat with an expert right here on the website', 'Under 2 Minutes', 'Start a Chat', 'href="#" data-chat'),
 ('wa', 'WhatsApp', '+91 XXXXX XXXXX · Send screenshots and voice notes', 'Within 5 Minutes', 'Message Us', 'href="#" data-wa'),
 ('phone', 'Phone', '+91 XXXXX XXXXX · Best when your website is down', 'Under 2 Minutes', 'Call Now', 'href="tel:+910000000000"'),
 ('calplus', 'Free Expert Call', 'A 15-minute call to plan your website or move to us', 'Mon–Sat, 9am–9pm IST', 'Book a Call', 'href="index.html#expert"'),
]
TEAMS = [('Sales', 'New plans, custom quotes, bulk domains', 'sales@indeedhost.com'),
         ('Support', 'Help with websites, domains and email', 'support@indeedhost.com'),
         ('Billing', 'Invoices, GST, payments and refunds', 'billing@indeedhost.com'),
         ('Account Recovery', 'Lost access to your account or email', 'recovery@indeedhost.com'),
         ('Security &amp; Abuse', 'Report spam, phishing or malware', 'abuse@indeedhost.com'),
         ('Partnerships &amp; Press', 'Media, resellers and partnerships', 'press@indeedhost.com')]
# offices — pins sit at sample spots (lon, lat) until the real cities are confirmed
OFFICES = [
 dict(k='hq', tag='Head Office', city='[City], India', addr='[Building, Street], [Area], [City], [State] – [PIN]', phone='+91 XXXXX XXXXX',
      hours='Mon–Sat, 9am–9pm IST', open='1-6 9-21', tz=330, lon=72.88, lat=19.07, big=True),
 dict(k='sc', tag='Support Centre', city='[City], India', addr='[Building, Street], [Area], [City], [State] – [PIN]', phone='+91 XXXXX XXXXX',
      hours='Support Team on Site 24/7 · Visits Mon–Sat, 10am–6pm IST', open='0-6 0-24', tz=330, lon=77.59, lat=12.97, big=False),
 dict(k='intl', tag='International Office', city='[City], [Country]', addr='[Street], [City] [Postcode], [Country]', phone='+XX XXX XXX XXXX',
      hours='Mon–Fri, 9am–6pm Local Time', open='1-5 9-18', tz=0, lon=None, lat=None, big=False),
]

# ---------- India dot map (equirectangular, generalised outline) ----------
INDIA = [(68.2,23.6),(68.8,24.3),(70.0,24.6),(71.0,24.4),(70.6,25.7),(70.0,26.6),(70.3,27.9),(71.9,27.9),(73.0,29.4),(73.9,30.2),(74.6,31.0),
 (74.5,32.4),(73.8,33.8),(74.5,35.5),(77.0,35.6),(78.5,34.5),(79.3,33.0),(78.8,31.5),(80.2,30.6),(81.0,30.2),(82.5,28.8),(84.0,27.5),(86.0,27.0),
 (88.0,27.9),(88.2,26.7),(88.8,27.3),(89.8,26.8),(92.0,27.0),(94.0,28.0),(95.5,29.2),(97.2,28.2),(96.0,27.2),(95.2,26.6),(94.5,25.3),(94.0,23.7),
 (93.3,22.5),(92.6,22.0),(92.3,23.6),(91.6,24.1),(91.0,23.4),(91.6,25.1),(90.0,25.2),(89.8,25.9),(89.0,25.3),(88.5,24.5),(88.7,23.5),(89.0,22.0),
 (88.2,21.6),(87.0,21.5),(86.5,20.4),(85.0,19.4),(84.2,18.4),(82.3,16.6),(80.5,15.6),(80.2,13.5),(79.9,11.5),(79.4,10.3),(78.3,8.9),(77.5,8.1),
 (76.5,9.0),(75.9,11.0),(74.8,12.8),(74.1,14.8),(73.4,16.5),(72.8,19.0),(72.8,20.6),(72.6,21.5),(72.4,22.3),(70.9,20.8),(69.2,22.3)]
def inside(x, y, poly):
    c = False; j = len(poly) - 1
    for i in range(len(poly)):
        xi, yi = poly[i]; xj, yj = poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi: c = not c
        j = i
    return c
LON0, LON1, LAT0, LAT1 = 66.5, 99.0, 6.5, 37.0
SC = 18  # px per degree
W, H = round((LON1 - LON0) * SC), round((LAT1 - LAT0) * SC)
px = lambda lon, lat: (round((lon - LON0) * SC, 1), round((LAT1 - lat) * SC, 1))
dots = []
step = 0.62
lat = LAT0
while lat <= LAT1:
    lon = LON0
    while lon <= LON1:
        if inside(lon, lat, INDIA):
            x, y = px(lon, lat); dots.append(f'<circle cx="{x}" cy="{y}" r="3.1"/>')
        lon += step
    lat += step
pins = ''
for o in OFFICES:
    if o['lon'] is None: continue
    x, y = px(o['lon'], o['lat'])
    pins += f'<g transform="translate({x} {y})"><g class="ct-pin{" is-big" if o["big"] else ""}" data-of="{o["k"]}" tabindex="0" role="button" aria-label="{o["tag"]} on the map"><circle class="ct-pin-ring" r="16"/><circle class="ct-pin-dot" r="{9 if o["big"] else 7}"/><circle r="3" fill="#fff"/></g></g>'
labels = ''.join(f'<span class="ct-pin-lab" data-of="{o["k"]}" style="left:{px(o["lon"], o["lat"])[0] / W * 100:.2f}%;top:{px(o["lon"], o["lat"])[1] / H * 100:.2f}%"><b>{o["city"]}</b>{o["tag"]}</span>' for o in OFFICES if o['lon'] is not None)
mapsvg = f'''<svg class="ct-map-svg" viewBox="0 0 {W} {H}" aria-hidden="true">
          <defs><linearGradient id="ctPin" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#7C3AED"/><stop offset=".55" stop-color="#C24FA3"/><stop offset="1" stop-color="#F0884A"/></linearGradient></defs>
          <g class="ct-dots">{''.join(dots)}</g>{pins}</svg>'''

# =====================================================================
#  MARKUP
# =====================================================================
chips = ''.join(f'<label class="ct-topic"><input type="radio" name="topic" value="{k}" data-team="{team}" data-reply="{rep}" data-acct="{1 if acct else 0}"{" required" if i == 0 else ""}><span>{ico(ic)}{n}</span></label>'
                for i, (k, n, ic, team, rep, acct) in enumerate(TOPICS))
codes = ''.join(f'<option value="{c}" data-cc="{cc}"{" selected" if cc == "IN" else ""}>{cc} {c}</option>' for cc, c, n in CODES)
chans = ''.join(f'''<a {attrs} class="ct-ch">
            <span class="inc-ico">{ico(i)}</span>
            <span class="ct-ch-t"><b>{n}</b><small>{line}</small></span>
            <span class="ct-ch-r"><em>{tag}</em><span>{btn} {ARROW}</span></span>
          </a>''' for i, n, line, tag, btn, attrs in CHANNELS)
teams = ''.join(f'''<li><span class="ct-tm-t"><b>{t}</b><small>{f}</small></span><span class="ct-tm-m"><a href="mailto:{m}">{m}</a><button type="button" class="ct-copy" data-copy="{m}" aria-label="Copy {m}">{ico('copy')}<i>Copy</i></button></span></li>''' for t, f, m in TEAMS)
offices = ''.join(f'''<article class="ct-of{" is-hq" if o["big"] else ""}" data-of="{o["k"]}" data-open="{o["open"]}" data-tz="{o["tz"]}" tabindex="0">
          <div class="ct-of-top"><span class="ct-of-tag">{o["tag"]}</span><span class="ct-open" aria-live="polite"><i></i><em>Open Now</em></span></div>
          <h3>{o["city"]}</h3>
          <p class="ct-of-addr">{ico('pin')}<span>{o["addr"]}</span><button type="button" class="ct-copy sm" data-copy="{esc(o["addr"])}" aria-label="Copy address">{ico('copy')}<i>Copy</i></button></p>
          <ul class="ct-of-meta"><li>{ico('phone')}<a href="tel:+910000000000">{o["phone"]}</a></li><li>{ico('clock')}{o["hours"]}</li></ul>
          <a class="ct-dir" href="https://www.google.com/maps/search/?api=1&amp;query={esc(o["addr"]).replace(" ", "+")}" target="_blank" rel="noopener">Get Directions {ARROW}</a>
        </article>''' for o in OFFICES)
intl = next(o for o in OFFICES if o['lon'] is None)

out = tpl
for k, v in [('@@NAV@@', nav), ('@@FOOT@@', foot), ('@@CHIPS@@', chips), ('@@CODES@@', codes), ('@@CHANS@@', chans), ('@@TEAMS@@', teams),
             ('@@OFFICES@@', offices), ('@@MAP@@', mapsvg), ('@@LABELS@@', labels), ('@@INTL_CITY@@', intl['city'])]:
    assert out.count(k) >= 1, k; out = out.replace(k, v)
out = out.replace('@@AVS@@', avs)
out = re.sub(r'\{\{i:([a-z0-9]+)\}\}', lambda m: ico(m.group(1)), out)
out = out.replace('{{ARROW}}', ARROW)
assert '{{' not in out and '@@' not in out, re.findall(r'@@\w+@@|\{\{[^}]*\}\}', out)
open(D + 'contact.html', 'w').write(out)
print('contact.html', len(out.splitlines()), 'lines,', len(dots), 'map dots')
