/* =========================================================
   IndeedHost — Pricing page interactions (GSAP 3 + ScrollTrigger)
   Header, currency menu, compare table, FAQ and footer behave
   exactly like the Hosting and Domains pages.
   ========================================================= */
(() => {
  gsap.registerPlugin(ScrollTrigger);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => reduceMotion.matches;

  /* ---------- currency (same sample rates as the homepage) ---------- */
  const CUR = {
    INR: { sym: '₹', rate: 1, name: 'India' },
    USD: { sym: '$', rate: 80, name: 'United States' },
    EUR: { sym: '€', rate: 90, name: 'Europe' },
    GBP: { sym: '£', rate: 105, name: 'United Kingdom' },
  };
  let currency = 'INR';
  const money = (inr) => {
    const c = CUR[currency];
    if (currency === 'INR') return '₹' + Math.round(inr).toLocaleString('en-IN');
    const v = inr / c.rate;
    return c.sym + (v < 100 ? v.toFixed(2) : Math.round(v).toLocaleString('en-US'));
  };
  const fillPrices = () => $$('[data-price]').forEach((el) => (el.textContent = money(+el.dataset.price)));

  /* ---------- sticky header: fixed bar once the page scrolls past it ---------- */
  const navEl = $('.nav'), navHost = navEl.parentElement;
  let navH = 0, navStuck = false;
  const measureNav = () => { if (!navStuck) navH = navEl.offsetHeight; };
  function onNavScroll() {
    const s = window.scrollY > navH;
    if (s === navStuck) return;
    navStuck = s;
    navHost.style.paddingTop = s ? navH + 'px' : '';   // keeps the page from jumping
    navEl.classList.toggle('is-stuck', s);
    document.documentElement.style.setProperty('--hdr', s ? navEl.offsetHeight + 'px' : '0px');
  }
  measureNav();
  addEventListener('resize', measureNav);
  addEventListener('scroll', onNavScroll, { passive: true });
  if (document.fonts) document.fonts.ready.then(() => { measureNav(); onNavScroll(); });
  onNavScroll();

  /* ---------- region / currency dropdown ---------- */
  const cur = $('[data-cur]'), curBtn = $('.cur-btn', cur), curMenu = $('.cur-menu', cur), curOpts = $$('.cur-opt', cur);
  const setFlag = (code) => ($('[data-cur-flag]').innerHTML = $(`[data-cur-opt="${code}"] .flag`).innerHTML);
  setFlag('INR');
  function toggleMenu(open) {
    cur.classList.toggle('is-open', open);
    curBtn.setAttribute('aria-expanded', open);
    gsap.to(curMenu, open
      ? { autoAlpha: 1, y: 0, duration: RM() ? 0 : 0.25, ease: 'power2.out', startAt: { y: -8 }, overwrite: true }
      : { autoAlpha: 0, y: -6, duration: RM() ? 0 : 0.15, overwrite: true });
    if (open && !RM()) gsap.fromTo(curOpts, { x: -6, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.04, duration: 0.25, delay: 0.05 });
    if (open) ($('.cur-opt.is-on', cur) || curOpts[0]).focus();
  }
  curBtn.addEventListener('click', () => toggleMenu(!cur.classList.contains('is-open')));
  document.addEventListener('click', (e) => { if (!cur.contains(e.target) && cur.classList.contains('is-open')) toggleMenu(false); });
  cur.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { toggleMenu(false); curBtn.focus(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const k = curOpts.indexOf(document.activeElement);
      curOpts[(k + (e.key === 'ArrowDown' ? 1 : -1) + curOpts.length) % curOpts.length].focus();
    }
  });
  curOpts.forEach((o) => o.addEventListener('click', () => {
    const code = o.dataset.curOpt;
    curOpts.forEach((x) => { x.classList.toggle('is-on', x === o); x.setAttribute('aria-checked', x === o); });
    $('[data-cur-code]').textContent = code;
    setFlag(code);
    curBtn.setAttribute('aria-label', `Region and currency: ${CUR[code].name}, ${code}`);
    toggleMenu(false);
    curBtn.focus();
    currency = code;
    fillPrices();
    renderPrices(false);
    renderAddons(false);
  }));

  /* =========================================================
     1 · HERO — gentle rise in
     ========================================================= */
  if (!RM()) {
    gsap.from('.pr-hero-in > *', { y: 26, opacity: 0, stagger: 0.08, duration: 0.7, ease: 'power3.out', delay: 0.1 });
    gsap.from('.pr-trust li', { y: 10, opacity: 0, stagger: 0.06, duration: 0.45, ease: 'power2.out', delay: 0.5 });
  }

  /* =========================================================
     2 · PRODUCT TABS + BILLING + PLAN CARDS
     ========================================================= */
  const plansSec = $('#plans'), tabsBar = $('.pr-tabs-bar');
  const tabs = $$('.pr-tab'), minis = $$('.pr-mini');
  const panels = $$('.pr-panel'), cmpWraps = $$('.pr-cmpwrap'), incGrids = $$('.pr-inc-grid'), incSub = $('[data-inc-sub]');
  let prod = 'hosting', cycle = 12;

  // "Today you pay" line under each price
  function todayLine(card) {
    const amt = $('.pc-amt', card), q = +($('[data-qty]', card)?.textContent || 1);
    const yr = +amt.dataset.yr, mo = +amt.dataset.mo, boxes = q > 1 ? ` (${q} mailboxes)` : '';
    return cycle === 12
      ? `Today you pay <b>${money(yr * 12 * q)}</b> for 12 months${boxes} + GST · Renews at ${money(yr)}/mo`
      : `Billed monthly · <b>${money(mo * q)}</b>/mo${boxes} + GST · Cancel any time`;
  }
  function renderPrices(animate) {
    $$('[data-yr]').forEach((el) => {
      const val = money(cycle === 12 ? +el.dataset.yr : +el.dataset.mo);
      if (el.textContent === val) return;
      const visible = animate && !RM() && el.offsetParent;
      if (!visible) { el.textContent = val; return; }
      gsap.to(el, { opacity: 0, y: -6, duration: 0.15, overwrite: true, onComplete: () => {
        el.textContent = val;
        gsap.fromTo(el, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.25 });
      } });
    });
    $$('.pr-panel .pc').forEach((card) => ($('[data-today]', card).innerHTML = todayLine(card)));
  }
  $$('.tg').forEach((b) => b.addEventListener('click', () => {
    if (cycle === +b.dataset.cycle) return;
    cycle = +b.dataset.cycle;
    $$('.tg').forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', x === b); });
    plansSec.classList.toggle('is-monthly', cycle === 1);
    renderPrices(true);
  }));

  // Business Email: mailbox stepper on each card
  $$('.pc-step').forEach((st) => st.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-q]'); if (!b) return;
    const out = $('[data-qty]', st), n = Math.min(50, Math.max(1, +out.textContent + +b.dataset.q));
    if (n === +out.textContent) return;
    out.textContent = n;
    const card = st.closest('.pc');
    $('[data-today]', card).innerHTML = todayLine(card);
    if (!RM()) gsap.fromTo(out, { scale: 1.35 }, { scale: 1, duration: 0.3, ease: 'back.out(3)' });
  }));

  const incFor = (key) => (key === 'email' || key === 'domains' ? key : 'hosting wp vps');
  function setProd(key, animate = true) {
    if (key === prod) return;
    prod = key;
    [...tabs, ...minis].forEach((t) => { const on = t.dataset.prod === key; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on); });
    plansSec.classList.toggle('is-dom', key === 'domains');
    const panel = panels.find((p) => p.dataset.panel === key);
    panels.forEach((p) => (p.hidden = p !== panel));
    const wrap = cmpWraps.find((w) => w.dataset.panel === key);
    cmpWraps.forEach((w) => (w.hidden = w !== wrap));
    $('.pr-cmp-bar .cmp-diff').hidden = key === 'domains';
    const inc = incGrids.find((g) => g.dataset.for === incFor(key));
    const incChanged = inc.hidden;
    incGrids.forEach((g) => (g.hidden = g !== inc));
    incSub.textContent = incSub.dataset['sub' + (key === 'email' ? 'Email' : key === 'domains' ? 'Domains' : 'Hosting')];
    T = tables[key];
    if (T) { T.diff(diffOn); T.move(true); }
    if (animate && !RM()) {
      gsap.fromTo($$('.pc, .pr-tld, .pr-dom-foot, .pr-note', panel), { y: 26, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, duration: 0.5, ease: 'power3.out', clearProps: 'transform,opacity' });
      if (incChanged) gsap.fromTo(inc.children, { y: 14, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.03, duration: 0.35, ease: 'power2.out', clearProps: 'transform,opacity' });
    }
    placeFloat();
    ScrollTrigger.refresh();
  }
  const keyNav = (list) => (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const at = list.indexOf(e.currentTarget);
    const next = e.key === 'Home' ? list[0] : e.key === 'End' ? list[list.length - 1] : list[(at + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length];
    next.focus(); setProd(next.dataset.prod);
  };
  [tabs, minis].forEach((list) => list.forEach((t) => {
    t.tabIndex = t.classList.contains('is-on') ? 0 : -1;
    t.addEventListener('click', () => { setProd(t.dataset.prod); list.forEach((x) => (x.tabIndex = x === t ? 0 : -1)); });
    t.addEventListener('keydown', keyNav(list));
  }));
  // tab bar gets a stronger shadow once it is floating over the cards
  const markTabsStuck = () => {
    const hdr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 0;
    const bar = tabsBar.getBoundingClientRect(), stuck = bar.top <= hdr + 13 && plansSec.getBoundingClientRect().top < hdr;
    tabsBar.classList.toggle('is-stuck', stuck);
    // step aside once the cards have scrolled past, so it never sits over the notes below
    const end = $('.pr-panel:not([hidden]) .plan-cards, .pr-panel:not([hidden]) .pr-tlds');
    tabsBar.classList.toggle('is-gone', stuck && end.getBoundingClientRect().bottom < bar.bottom + 40);
  };
  addEventListener('scroll', markTabsStuck, { passive: true });

  // card lift on hover (same as the Hosting page)
  $$('.pr-panel .pc').forEach((card) => {
    card.addEventListener('mouseenter', () => !RM() && gsap.to(card, { y: -6, duration: 0.3, ease: 'power2.out' }));
    card.addEventListener('mouseleave', () => gsap.to(card, { y: 0, duration: 0.3, ease: 'power2.out' }));
  });
  gsap.fromTo('.pr-tabs', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', delay: 0.35, clearProps: 'transform,opacity' });
  gsap.fromTo('.pr-panel:not([hidden]) .pc', { y: 50, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.12, duration: 0.8, ease: 'power3.out', delay: 0.45 });

  // land on a plan card and make it glow
  function flashPlan(key, i) {
    const card = $$(`.pr-panel[data-panel="${key}"] .pc`)[i];
    if (!card) return;
    card.classList.remove('is-flash'); void card.offsetWidth;
    if (!RM()) setTimeout(() => card.classList.add('is-flash'), 700);
    setTimeout(() => card.classList.remove('is-flash'), 3400);
  }
  // scroll so the tab bar sits just under the fixed header
  // (a GSAP tween, because ScrollTrigger.refresh() after a tab switch cancels native smooth scrolling)
  const goPlans = () => {
    const to = plansSec.getBoundingClientRect().top + scrollY - navEl.offsetHeight - 6;
    if (RM()) { scrollTo(0, to); return; }
    const o = { y: scrollY };
    gsap.to(o, { y: to, duration: Math.min(1.4, 0.5 + Math.abs(to - scrollY) / 6000), ease: 'power3.inOut', onUpdate: () => scrollTo(0, o.y) });
  };

  // Domains tab: "Register" puts that ending into the search box
  const domIn = $('#prDomInput');
  let domExt = '';
  $$('[data-tld]').forEach((b) => b.addEventListener('click', () => {
    domExt = b.dataset.tld;
    const name = domIn.value.trim().replace(/\..*$/, '');
    domIn.value = name ? name + domExt : '';
    domIn.placeholder = 'Type your name — we\'ll check ' + domExt;
    domIn.focus();
    if (!RM()) gsap.fromTo('.pr-dom-search', { boxShadow: '0 0 0 0 rgba(124,58,237,.45)' }, { boxShadow: '0 0 0 12px rgba(124,58,237,0)', duration: 0.9, clearProps: 'boxShadow' });
  }));
  $('.pr-dom-search').addEventListener('submit', (e) => {
    let v = domIn.value.trim().toLowerCase().replace(/^https?:\/\/|^www\./g, '').replace(/[^a-z0-9.-]/g, '');
    if (!v) { e.preventDefault(); domIn.focus(); return; }
    if (!v.includes('.') && domExt) v += domExt;
    domIn.value = v;
  });

  /* =========================================================
     3 · INCLUDED — chips rise in
     ========================================================= */
  gsap.fromTo('.pr-inc-grid:not([hidden]) li', { y: 24, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.05, duration: 0.5, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.pr-inc', start: 'top 75%' } });

  /* =========================================================
     4 · COMPARE — one table per product; highlight, differences,
         collapsible groups and floating plan header
     ========================================================= */
  const cmpFloat = () => $('.pr-cmpwrap:not([hidden]) .cmp-float');
  let diffOn = false;
  const tables = {};
  cmpWraps.filter((w) => $('.cmp', w)).forEach((wrap) => {
    const cmp = $('.cmp', wrap), hl = $('.cmp-hl', cmp), cols = $$('.cmp-top .cmp-col', cmp), rows = $$('.cmp-row', cmp);
    let pick = 1, hoverAt = 1;
    function move(instant, at = pick, quiet = false) {
      if (!cmp.offsetParent) return;
      const col = cols[at];
      const x = col.getBoundingClientRect().left - cmp.getBoundingClientRect().left - cmp.clientLeft;
      const last = at === cols.length - 1;
      hl.classList.toggle('is-last', last);
      gsap.to(hl, { x, width: col.offsetWidth + (last ? cmp.clientLeft : 0), duration: instant || RM() ? 0 : quiet ? 0.4 : 0.55, ease: 'power3.inOut', overwrite: 'auto' });
      rows.forEach((row) => [...row.children].forEach((c, k) => c.classList.toggle('is-fit', k === at + 1)));
    }
    function select(i, label) {
      $('em', hl).textContent = label || (i === 1 ? 'Most Popular' : 'Your Pick');
      if (i === pick) return;
      pick = i; hoverAt = i;
      move(false);
    }
    const colOf = (t) => { const cell = t.closest('.cmp-row:not(.cmp-grp) > span'); if (!cell) return -1; return [...cell.parentElement.children].indexOf(cell) - 1; };
    cmp.addEventListener('mouseover', (e) => { const k = colOf(e.target); if (k < 0 || k === hoverAt) return; hoverAt = k; move(false, k, true); });
    cmp.addEventListener('mouseleave', () => { if (hoverAt !== pick) { hoverAt = pick; move(false, pick, true); } });
    cmp.addEventListener('click', (e) => { const k = colOf(e.target); if (k >= 0) select(k); });

    // group headings fold their rows away
    $$('.cmp-gt', cmp).forEach((b) => b.addEventListener('click', () => {
      const grp = b.closest('.cmp-grp'), open = grp.classList.toggle('is-shut') === false;
      b.setAttribute('aria-expanded', open);
      const g = $$('.cmp-grp', cmp).indexOf(grp), mine = $$(`.cmp-row[data-g="${g}"]`, cmp);
      mine.forEach((r) => (r.hidden = !open));
      if (open && !RM()) gsap.fromTo(mine.filter((r) => r.style.display !== 'none'), { opacity: 0, y: -6 }, { opacity: 1, y: 0, stagger: 0.03, duration: 0.3, ease: 'power2.out', clearProps: 'transform,opacity' });
      ScrollTrigger.refresh(); placeFloat();
    }));

    // "Show Only Differences": rows where every plan is the same step aside
    const same = $$('.cmp-row[data-same]', cmp);
    const grps = $$('.cmp-grp', cmp).filter((g, k) => $$(`.cmp-row[data-g="${k}"]`, cmp).every((r) => r.hasAttribute('data-same')));
    let diffState = false;
    function diff(on) {
      if (on === diffState) return;
      diffState = on;
      const hide = [...same, ...grps];
      if (!cmp.offsetParent || RM()) { hide.forEach((r) => (r.style.display = on ? 'none' : '')); return; }
      if (on) {
        gsap.to(hide, { height: 0, opacity: 0, duration: 0.35, ease: 'power2.inOut', onComplete: () => { hide.forEach((r) => { r.style.display = 'none'; gsap.set(r, { clearProps: 'height,opacity' }); }); ScrollTrigger.refresh(); } });
      } else {
        hide.forEach((r) => (r.style.display = ''));
        gsap.fromTo(hide, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: 0.35, ease: 'power2.inOut', clearProps: 'height,opacity', onComplete: () => ScrollTrigger.refresh() });
      }
    }
    $$('[data-plan-go]', cmp).forEach((a) => a.addEventListener('click', () => flashPlan(wrap.dataset.panel, +a.dataset.planGo)));
    tables[wrap.dataset.panel] = { move, select, diff, cmp };
  });
  let T = tables[prod];
  $('#cmpDiff').addEventListener('change', (e) => { diffOn = e.target.checked; T && T.diff(diffOn); });
  T.move(true);
  addEventListener('resize', () => T && T.move(true));
  gsap.from('.pr-cmpwrap:not([hidden]) .cmp-row', { y: 16, opacity: 0, stagger: 0.02, duration: 0.4, ease: 'power2.out', scrollTrigger: { trigger: '.pr-cmpwrap:not([hidden]) .cmp', start: 'top 80%' }, clearProps: 'transform' });
  gsap.fromTo('.pr-minis > *', { y: 12, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.05, duration: 0.4, ease: 'power2.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.pr-cmp-bar', start: 'top 88%' } });

  // floating plan header: shows once the table's own header has scrolled away
  function placeFloat() {
    $$('.cmp-float').forEach((f) => f.classList.remove('is-on'));
    if (!T) return;
    const f = cmpFloat(), r = T.cmp.getBoundingClientRect();
    f.style.left = r.left + 'px';
    f.style.width = r.width + 'px';
    const hdr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 0;
    f.classList.toggle('is-on', $('.cmp-top', T.cmp).getBoundingClientRect().bottom < hdr && r.bottom > 220 + hdr);
  }
  addEventListener('scroll', placeFloat, { passive: true });
  addEventListener('resize', placeFloat);

  /* =========================================================
     5–7 · ADD-ONS, BILLING, MONEY-BACK — reveal
     ========================================================= */
  /* ---------- 5 · Add-On Builder: switch add-ons on, totals update live ---------- */
  const abRows = $$('.pr-ab-row'), abItems = $('.pr-ab-items'), abNote = $('.pr-ab-note'), abNoteText = abNote.textContent;
  const abUnit = { mo: '/mo', yr: '/yr', one: ' one-time' };
  const abShown = { mo: 0, yr: 0, one: 0 };
  function renderAddons(animate = true) {
    const on = abRows.filter((r) => $('.sw', r).checked), tot = { mo: 0, yr: 0, one: 0 };
    on.forEach((r) => (tot[r.dataset.per] += +r.dataset.v));
    const before = new Set($$('li[data-k]', abItems).map((li) => li.dataset.k));
    abItems.innerHTML = on.length
      ? on.map((r) => `<li data-k="${r.dataset.name}"><span>${r.dataset.name}</span><span>${money(+r.dataset.v)}${abUnit[r.dataset.per]}</span></li>`).join('')
      : '<li class="pr-ab-empty">No Add-Ons Selected Yet</li>';
    if (animate && !RM()) gsap.fromTo($$('li[data-k]', abItems).filter((li) => !before.has(li.dataset.k)), { x: 12, opacity: 0 }, { x: 0, opacity: 1, duration: 0.35, ease: 'power2.out', clearProps: 'transform,opacity' });
    for (const k in tot) {
      const el = $(`[data-ab-t="${k}"]`);
      if (!animate || RM()) { abShown[k] = tot[k]; el.textContent = money(tot[k]); continue; }
      gsap.to(abShown, { [k]: tot[k], duration: 0.5, ease: 'power2.out', overwrite: 'auto', onUpdate: () => (el.textContent = money(abShown[k])) });
    }
    abNote.textContent = abNoteText;
  }
  abRows.forEach((r) => $('.sw', r).addEventListener('change', () => renderAddons(true)));
  // no checkout yet: nothing chosen → nudge the list; otherwise send them to pick a plan (choices are kept for checkout)
  $('[data-ab-go]').addEventListener('click', (e) => {
    e.preventDefault();
    const chosen = abRows.filter((r) => $('.sw', r).checked).map((r) => r.dataset.name);
    if (!chosen.length) {
      abNote.textContent = 'Switch On at Least One Add-On First';
      if (!RM()) gsap.fromTo('.pr-ab-list', { x: 0 }, { keyframes: { x: [-6, 6, -4, 4, 0] }, duration: 0.4, ease: 'power1.inOut', clearProps: 'transform' });
      return;
    }
    try { sessionStorage.setItem('ih-addons', JSON.stringify(chosen)); } catch (err) { /* private mode: fine */ }
    abNote.textContent = 'Saved — Pick Your Plan Above to Check Out';
    goPlans();
  });
  renderAddons(false);
  gsap.fromTo('.pr-ab-row', { y: 20, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.05, duration: 0.5, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.pr-ab', start: 'top 80%' } });
  gsap.fromTo('.pr-ab-sum', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.pr-ab', start: 'top 80%' } });
  gsap.fromTo('.pr-bill-grid li', { y: 34, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.pr-bill-grid', start: 'top 82%' } });
  gsap.fromTo('.pr-pay > *', { y: 14, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, duration: 0.45, ease: 'power2.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.pr-pay', start: 'top 90%' } });
  if (!RM()) {
    const rf = gsap.timeline({ scrollTrigger: { trigger: '.pr-rf-card', start: 'top 80%' } });
    rf.fromTo('.pr-rf-card', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity' })
      .fromTo('.pr-rf-badge', { scale: 0.6, rotate: -20, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 0.7, ease: 'back.out(1.8)', clearProps: 'transform,opacity' }, '-=0.45')
      .fromTo('.pr-rf-copy > *, .pr-rf-act > *', { y: 16, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, duration: 0.45, ease: 'power2.out', clearProps: 'transform,opacity' }, '-=0.5');
    // the 30 counts up once
    const n = $('.pr-rf-badge b'), o = { v: 0 };
    rf.to(o, { v: 30, duration: 0.9, ease: 'power2.out', onUpdate: () => (n.textContent = Math.round(o.v)) }, 0.2);
    gsap.to('.pr-rf-card .whc-glow.g1', { scale: 1.15, xPercent: 8, duration: 6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }

  /* =========================================================
     8 · NOT SURE WHICH PLAN? — jump to the product, glow the plan
     ========================================================= */
  $$('.pr-fcard').forEach((c) => c.addEventListener('click', () => {
    const key = c.dataset.goProd, i = +c.dataset.goPlan;
    setProd(key, false);
    tables[key] && tables[key].select(i, 'Recommended for You');
    goPlans();
    flashPlan(key, i);
  }));
  gsap.fromTo('.pr-fcard', { y: 34, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.pr-fgrid', start: 'top 82%' } });
  gsap.fromTo('.pr-expert', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.pr-expert', start: 'top 92%' } });
  // footer "Business Email" link opens that tab
  $$('[data-prod-go]').forEach((a) => a.addEventListener('click', () => setProd(a.dataset.prodGo, false)));

  /* =========================================================
     9 · FAQ — topic chips, question list → answer panel
     ========================================================= */
  const fqs = $$('.fq'), faInner = $('.fa-inner'), faTpl = $$('template[data-fa]');
  let faqCat = 'all', faqCur = -1;
  $$('.faq-cats .fc').forEach((chip) => { $('em', chip).textContent = chip.dataset.cat === 'all' ? fqs.length : fqs.filter((b) => b.dataset.cat === chip.dataset.cat).length; });
  function faqShow(i, animate) {
    if (i === faqCur) return;
    faqCur = i;
    fqs.forEach((b, k) => { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); b.tabIndex = k === i ? 0 : -1; });
    $('#faqPanel').setAttribute('aria-labelledby', 'fq-' + i);
    const swap = () => {
      faInner.replaceChildren(faTpl[i].content.cloneNode(true));
      $$('.fa-vote button').forEach((v) => v.classList.remove('is-on'));
      $('[data-vote-msg]').textContent = '';
    };
    if (!animate || RM()) { swap(); return; }
    gsap.killTweensOf(faInner);
    gsap.to(faInner, { opacity: 0, y: -8, duration: 0.15, ease: 'power1.in', onComplete: () => {
      swap();
      gsap.fromTo(faInner, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' });
      gsap.fromTo($$('.fa-body > *, .fa-link', faInner), { opacity: 0, y: 8 }, { opacity: 1, y: 0, stagger: 0.05, duration: 0.35, delay: 0.05, ease: 'power2.out' });
    } });
  }
  function faqFilter() {
    let first = -1;
    fqs.forEach((b, k) => { const hit = faqCat === 'all' || b.dataset.cat === faqCat; b.hidden = !hit; if (hit && first < 0) first = k; });
    if (faqCur < 0 || fqs[faqCur].hidden) faqShow(first, true);
    if (!RM()) gsap.fromTo(fqs.filter((b) => !b.hidden), { opacity: 0, x: -10 }, { opacity: 1, x: 0, stagger: 0.03, duration: 0.3, ease: 'power2.out' });
  }
  fqs.forEach((b, k) => {
    b.addEventListener('click', () => faqShow(k, true));
    b.addEventListener('keydown', (e) => {
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const vis = fqs.filter((x) => !x.hidden), at = vis.indexOf(b);
      const next = e.key === 'Home' ? vis[0] : e.key === 'End' ? vis[vis.length - 1] : vis[(at + (e.key === 'ArrowDown' ? 1 : -1) + vis.length) % vis.length];
      next.focus(); faqShow(fqs.indexOf(next), true);
    });
  });
  $$('.faq-cats .fc').forEach((chip) => chip.addEventListener('click', () => {
    $$('.faq-cats .fc').forEach((x) => { const on = x === chip; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    faqCat = chip.dataset.cat;
    faqFilter();
  }));
  $$('.fa-vote button').forEach((v) => v.addEventListener('click', () => {
    $$('.fa-vote button').forEach((x) => x.classList.toggle('is-on', x === v));
    $('[data-vote-msg]').textContent = v.dataset.vote === 'yes' ? 'Thanks for letting us know!' : 'Sorry about that — an expert can help.';
  }));
  faqShow(0, false);
  gsap.fromTo('.fq', { y: 18, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.05, duration: 0.5, ease: 'power3.out', scrollTrigger: { trigger: '.faq-body', start: 'top 85%' } });
  gsap.fromTo('.faq-panel', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.faq-body', start: 'top 85%' } });

  /* =========================================================
     10 · FINAL CTA + FOOTER
     ========================================================= */
  gsap.from('.whc-in > *', { y: 30, opacity: 0, stagger: 0.1, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: '.whc-card', start: 'top 85%' } });
  if (!RM()) gsap.to('.whc .whc-glow.g1', { scale: 1.15, xPercent: 8, duration: 6, ease: 'sine.inOut', yoyo: true, repeat: -1 });

  const footCard = $('#footCard'), footWord = $('[data-foot-word]');
  function fitFootWord() {
    footWord.style.fontSize = '100px';
    const box = footWord.parentElement, pad = parseFloat(getComputedStyle(box).paddingLeft) * 2;
    const w = box.clientWidth - pad, f = Math.floor(100 * w / footWord.getBoundingClientRect().width);
    footCard.style.setProperty('--wf', f + 'px');
    footCard.style.setProperty('--wh', Math.round(f * 0.74) + 'px');
    footWord.style.fontSize = '';
  }
  fitFootWord();
  document.fonts && document.fonts.ready.then(fitFootWord);
  addEventListener('resize', fitFootWord);
  if (!RM()) {
    footCard.addEventListener('pointermove', (e) => {
      const r = footCard.getBoundingClientRect();
      gsap.to(footCard, { '--mx': ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%', '--my': ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%', duration: 0.8, ease: 'power2.out' });
    });
    footCard.addEventListener('pointerleave', () => gsap.to(footCard, { '--mx': '78%', '--my': '92%', duration: 1.2, ease: 'power2.out' }));
    gsap.fromTo(footWord, { yPercent: 35, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: footCard, start: 'top 70%' } });
    gsap.from('.foot-top > *, .foot-mid > *', { y: 24, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: footCard, start: 'top 80%' } });
  }

  /* ---------- shared section-head reveals ---------- */
  gsap.utils.toArray('.sec-head, .faq-top').forEach((el) => {
    gsap.from(el.children, { y: 26, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
  });

  // smooth-scroll in-page links (not CSS scroll-behavior, so ScrollTrigger measures correctly)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
    const id = a.getAttribute('href');
    if (id === '#') { e.preventDefault(); return; }
    const el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    if (id === '#top') window.scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' });
    else el.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', id);
  });

  // links from other pages can open a product tab: pricing.html?p=vps
  const want = new URLSearchParams(location.search).get('p');
  if (want && tabs.some((t) => t.dataset.prod === want)) setProd(want, false);

  fillPrices();
  renderPrices(false);

  // re-measure scroll positions whenever the page height changes
  let lastH = 0, refreshTimer;
  const refreshST = () => { lastH = document.body.scrollHeight; ScrollTrigger.refresh(); T && T.move(true); placeFloat(); };
  if (document.readyState === 'complete') requestAnimationFrame(refreshST);
  else addEventListener('load', refreshST);
  if (document.fonts) document.fonts.ready.then(refreshST);
  new ResizeObserver(() => {
    if (Math.abs(document.body.scrollHeight - lastH) < 2) return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(refreshST, 150);
  }).observe(document.body);
})();
