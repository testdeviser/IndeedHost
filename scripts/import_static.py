"""Import the static IndeedHost site (../*.html, site.css, site.js) into this Next.js app.

Run from the main folder:  python3 scripts/import_static.py && node scripts/tw/convert.mjs
Re-run both whenever a static page changes, until the Next.js app becomes the only source.
The second step turns this output into the Tailwind markup the app serves (content/tw, app/tw-legacy.css).

It writes:
  content/pages/<slug>.html   each page's <body> markup, with <!--IH:NAV--> and <!--IH:FOOT--> where the shared header/footer go
  content/chrome/nav.html     the shared header   (links already clean: /hosting, not hosting.html)
  content/chrome/foot.html    the shared footer
  content/pages.json          title, description, robots and page class of every page
  content/site.css            the site stylesheet (input for scripts/tw/convert.mjs; the app itself does not load it)
  public/ih.js                GSAP + ScrollTrigger + site.js in one file (site.js reads the page class from #ih-page)
  public/assets/              images
For every page it checks that the shared header/footer, with the per-page rules in lib/chrome.ts, rebuild the page's
original header/footer exactly; it stops if one does not.
"""
import html as htmllib, json, os, re, shutil, glob, sys

# RETIRED 2026-12-22: the Next.js app is now the only source (pages are edited in the admin panel and in
# content/tw). Re-importing would overwrite content/tw and drop the admin edit ids (data-e). Kept for reference.
if '--force' not in sys.argv:
    sys.exit('import_static.py is retired: the Next.js app is the source now. Pass --force only if you mean to rebuild everything from the old static files.')

WEB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.dirname(WEB)
OUT_PAGES = os.path.join(WEB, 'content', 'pages')
OUT_CHROME = os.path.join(WEB, 'content', 'chrome')

# Pages rebuilt as React + Tailwind components: no longer imported as HTML, and their part of site.css is dropped.
# slug -> the heading of that page's section in site.css
CONVERTED = {'404': '13 · SMALL PAGES', 'thank-you': '13 · SMALL PAGES'}

# static file -> route
def route_of(fname):
    slug = fname[:-5]
    return '/' if slug == 'index' else '/' + slug

def clean_url(v):
    """hosting.html#x -> /hosting#x, index.html -> /, /pricing.html?p=x -> /pricing?p=x, assets/a.png -> /assets/a.png"""
    m = re.match(r'^/?([a-z0-9-]+)\.html(.*)$', v)
    if m:
        slug, rest = m.groups()
        if slug == 'index':
            return '/' + rest if rest else '/'
        return '/' + slug + rest
    if re.match(r'^/?assets/', v):
        return '/' + v.lstrip('/')
    return v

def clean_links(html):
    return re.sub(r'\b(href|src|action)="([^"]*)"', lambda m: f'{m.group(1)}="{clean_url(m.group(2))}"', html)

# ---------- the shared header and footer (from pricing.html, which the page builders already use) ----------
pricing = open(os.path.join(SRC, 'pricing.html')).read()
NAV_RX = re.compile(r'<header class="nav">.*?</header>', re.S)
FOOT_RX = re.compile(r'<footer class="foot">.*?</footer>', re.S)
nav = clean_links(NAV_RX.search(pricing).group(0)).replace(' aria-current="page"', '')
foot = clean_links(FOOT_RX.search(pricing).group(0)).replace('<a href="#top">Pricing</a>', '<a href="/pricing">Pricing</a>')
assert nav.count('aria-current') == 0 and '<a href="#top">' not in foot

# the per-page rules — keep in step with lib/chrome.ts
NAV_ACTIVE = {'/hosting': 'Hosting', '/wordpress-hosting': 'Hosting', '/domains': 'Domains', '/pricing': 'Pricing',
              '/support': 'Support', '/contact': 'Contact Us'}
def nav_for(route):
    h = nav
    label = NAV_ACTIVE.get(route)
    if label:
        a = re.search(r'<nav class="nav-links".*?</nav>', h, re.S)
        links, k = re.subn(r'(<a href="[^"]*")>' + re.escape(label) + '</a>', r'\1 aria-current="page">' + label + '</a>', a.group(0), count=1)
        assert k == 1, label
        h = h[:a.start()] + links + h[a.end():]
    if route == '/':
        h = h.replace('<a href="/" class="logo"', '<a href="#top" class="logo"', 1)
    if route == '/domains':
        h = h.replace('<a href="#plans" class="btn-grad nav-cta">', '<a href="#top" class="btn-grad nav-cta" data-focus-search>', 1)
    return h
FOOT_KEEP_SELF = {'/hosting'}  # the Hosting page's footer keeps a normal link to itself
def foot_for(route):
    h = foot
    if route == '/':
        return h.replace('href="/#expert"', 'href="#expert"')
    if route in FOOT_KEEP_SELF:
        return h
    return h.replace(f'<a href="{route}">', '<a href="#top">', 1)

def same(a, b):
    n = lambda s: re.sub(r'\s+', ' ', s).strip()
    return n(a) == n(b)

# ---------- pages ----------
os.makedirs(OUT_PAGES, exist_ok=True); os.makedirs(OUT_CHROME, exist_ok=True)
for f in glob.glob(os.path.join(OUT_PAGES, '*.html')):
    os.remove(f)
meta = []
for path in sorted(glob.glob(os.path.join(SRC, '*.html'))):
    fname = os.path.basename(path); route = route_of(fname); slug = fname[:-5]
    t = open(path).read()
    head = t[t.index('<head>'):t.index('</head>')]
    title = re.search(r'<title>(.*?)</title>', head, re.S).group(1).strip()
    desc = re.search(r'<meta name="description" content="([^"]*)"', head)
    robots = re.search(r'<meta name="robots" content="([^"]*)"', head)
    bm = re.search(r'<body([^>]*)>(.*)</body>', t, re.S)
    cls = re.search(r'class="([^"]*)"', bm.group(1))
    body = bm.group(2)
    # drop the page scripts at the end (GSAP and site.js come from the layout); keep JSON data scripts
    body = re.sub(r'\s*<script src="[^"]*"></script>', '', body)
    assert '<script' not in body.replace('<script type="application/json"', ''), fname
    body = re.sub(r'\s*<!-- Built by [^>]*-->', '', body)
    body = clean_links(body)
    # header and footer -> placeholders, after checking the shared copies rebuild them exactly
    n = NAV_RX.search(body); ft = FOOT_RX.search(body)
    assert n and ft, fname
    assert same(n.group(0), nav_for(route)), ('header differs', fname)
    assert same(ft.group(0), foot_for(route)), ('footer differs', fname)
    body = body[:n.start()] + '<!--IH:NAV-->' + body[n.end():]
    ft = FOOT_RX.search(body)
    body = body[:ft.start()] + '<!--IH:FOOT-->' + body[ft.end():]
    if slug not in CONVERTED:
        with open(os.path.join(OUT_PAGES, slug + '.html'), 'w') as o:
            o.write(body.strip() + '\n')
    meta.append(dict(slug=slug, route=route, title=htmllib.unescape(title),
                     description=htmllib.unescape(desc.group(1)) if desc else '', robots=robots.group(1) if robots else '',
                     pageClass=cls.group(1) if cls else '', converted=slug in CONVERTED))
    print(f'{route:22} {len(body):7}  {meta[-1]["pageClass"]}')

with open(os.path.join(OUT_CHROME, 'nav.html'), 'w') as o: o.write(nav + '\n')
with open(os.path.join(OUT_CHROME, 'foot.html'), 'w') as o: o.write(foot + '\n')
with open(os.path.join(WEB, 'content', 'pages.json'), 'w') as o: json.dump(meta, o, indent=2, ensure_ascii=False)

# ---------- styles, script, images ----------
css = open(os.path.join(SRC, 'site.css')).read()
BAR = '/* ========================================================='
for heading in sorted(set(CONVERTED.values())):
    i = css.index('   ' + heading)            # the heading line inside the section's comment box
    a = css.rindex(BAR, 0, i)                 # start of that comment box
    nxt = re.search(r'/\* =+\n   \d+ · ', css[i:])  # the next numbered section, if any
    b = i + nxt.start() if nxt else len(css)
    css = css[:a].rstrip('\n') + '\n' + ('\n' + css[b:] if nxt else '')
    print('dropped site.css section:', heading)
with open(os.path.join(WEB, 'content', 'site.css'), 'w') as o:
    o.write(css)
js = open(os.path.join(SRC, 'site.js')).read()
old = '  const c = document.body.classList;'
assert js.count(old) == 1
js = js.replace(old, "  const c = (document.getElementById('ih-page') || document.body).classList;")
gsap_dir = os.path.join(WEB, 'node_modules', 'gsap', 'dist')
parts = [open(os.path.join(gsap_dir, 'gsap.min.js')).read(), open(os.path.join(gsap_dir, 'ScrollTrigger.min.js')).read(), js]
with open(os.path.join(WEB, 'public', 'ih.js'), 'w') as o:
    o.write('\n;\n'.join(parts))
if os.path.isdir(os.path.join(SRC, 'assets')):
    shutil.copytree(os.path.join(SRC, 'assets'), os.path.join(WEB, 'public', 'assets'), dirs_exist_ok=True)
print('ok', len(meta), 'pages')
