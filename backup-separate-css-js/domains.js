/* =========================================================
   IndeedHost — Domains page interactions (GSAP 3 + ScrollTrigger)
   Header, currency menu, dashboard tour, FAQ and footer behave
   exactly like the Hosting page. Availability is a sample until
   the registrar is connected; nothing is sent anywhere yet.
   ========================================================= */
(() => {
  gsap.registerPlugin(ScrollTrigger);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => reduceMotion.matches;
  const ico = (path, cls = '') => `<svg ${cls ? `class="${cls}" ` : ''}viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  const I = {
    check: '<path d="M4 12.5l5 5L20 6.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5h3l2.6 11.2a1.6 1.6 0 001.6 1.3h8.3a1.6 1.6 0 001.6-1.2l1.6-6.8H6.6"/>',
    move: '<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>',
  };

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

  /* ---------- extensions: read once from the price table (one source of truth) ---------- */
  const TLDS = $$('.dx-tr[data-cats]').map((r) => ({
    ext: $('.dx-ext-n', r).textContent.trim(),
    first: +$('.dx-first b', r).dataset.price,
    renew: +$$('[data-price]', r)[1].dataset.price,
  }));
  const TLD = (ext) => TLDS.find((t) => t.ext === ext);
  const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const isTaken = (name, ext) => hash(name + ext) % (ext === '.com' ? 6 : 4) === 1;   // sample only

  const state = { name: 'northlightstudio', tld: '.com' };
  function parseQuery(v) {
    let q = v.toLowerCase().trim().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
    let tld = null;
    const hit = TLDS.map((t) => t.ext).sort((a, b) => b.length - a.length).find((e) => q.endsWith(e) && q.length > e.length);
    if (hit) { tld = hit; q = q.slice(0, -hit.length); }
    else if (q.includes('.')) q = q.slice(0, q.indexOf('.'));
    return { name: q.replace(/[^a-z0-9-]/g, '').replace(/^-+|-+$/g, '').slice(0, 30), tld };
  }

  /* ---------- cart (domains and bundles) ---------- */
  const cart = new Map();   // key → { label, price, n }
  const cartCount = () => [...cart.values()].reduce((a, c) => a + c.n, 0);
  const cartTotal = () => [...cart.values()].reduce((a, c) => a + c.price, 0);
  const fcart = $('[data-fcart]');
  let inFooter = false;   // the cart shortcut steps aside over the footer
  function renderCart(bump) {
    const n = cartCount();
    $$('[data-cart-n]').forEach((el) => (el.textContent = n + (n === 1 ? ' Domain' : ' Domains')));
    $$('[data-cart-t]').forEach((el) => (el.textContent = money(cartTotal())));
    const show = n > 0 && !inFooter;
    if (show !== fcart.classList.contains('is-on')) {
      fcart.classList.toggle('is-on', show);
      gsap.to(fcart, show ? { autoAlpha: 1, y: 0, duration: RM() ? 0 : 0.4, ease: 'back.out(1.6)' } : { autoAlpha: 0, y: 20, duration: RM() ? 0 : 0.25 });
    } else if (bump && show && !RM()) gsap.fromTo(fcart, { scale: 1 }, { scale: 1.06, yoyo: true, repeat: 1, duration: 0.14 });
  }
  function toggleDomain(d, price) {
    if (cart.has(d)) cart.delete(d); else cart.set(d, { label: d, price, n: 1 });
    renderCart(true);
  }

  /* =========================================================
     1 · HERO — intro, then the sample result card plays once
     ========================================================= */
  const demoAdd = $('[data-demo-add]');
  let searched = false;   // once the visitor searches, the sample card shows their name
  function revealCard(tl) {
    const names = $$('.dx-card-top [data-demo-name]');
    const word = state.name, o = { n: 0 };
    tl.fromTo('.dx-card', { y: 30, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.8, ease: 'power3.out' }, 0.45)
      .add(() => names.forEach((el) => (el.textContent = '')), 0.45)
      .to(o, { n: word.length, duration: 1, ease: 'none', onUpdate: () => names.forEach((el) => (el.textContent = searched ? state.name : word.slice(0, Math.round(o.n)))) }, 0.9)
      .fromTo('.dx-card-main', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, 2)
      .from('.dx-card-list li', { y: 10, opacity: 0, stagger: 0.1, duration: 0.4, ease: 'power2.out' }, 2.3)
      .fromTo(demoAdd, { scale: 1 }, { scale: 0.93, yoyo: true, repeat: 1, duration: 0.13 }, 3)
      .add(() => { demoAdd.classList.add('is-added'); $('span', demoAdd).textContent = 'Added ✓'; }, 3.15)
      .fromTo('.dx-stage .pa-badge, .dx-stage .pa-live', { y: 14, opacity: 0, scale: 0.92 }, { y: 0, opacity: 1, scale: 1, stagger: 0.3, duration: 0.5, ease: 'back.out(1.8)' }, 2.4);
  }
  fillPrices();
  if (!RM()) {
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.from('.nav > *', { y: -16, opacity: 0, stagger: 0.08, duration: 0.6 })
      .from('.hero-copy > *', { y: 26, opacity: 0, stagger: 0.07, duration: 0.7 }, 0.3)
      .from('.hb-stats li', { y: 14, opacity: 0, stagger: 0.08, duration: 0.5 }, 0.9);
    revealCard(tl);
  } else {
    demoAdd.classList.add('is-added'); $('span', demoAdd).textContent = 'Added ✓';
  }
  // the sample card and the bundle follow the last searched name
  function setDemoName(name) {
    searched = true;
    $$('[data-demo-name], [data-b-name]').forEach((el) => (el.textContent = name));
    demoAdd.classList.remove('is-added'); $('span', demoAdd).textContent = 'Add to Cart';
    if (!RM()) gsap.fromTo('.dx-card-main', { backgroundColor: '#F2E9FF' }, { backgroundColor: '#FBF8FF', duration: 1 });
  }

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
    applyCurrency(code);
  }));

  /* =========================================================
     1–2 · SEARCH — Register / Transfer tabs + results panel
     ========================================================= */
  const wrap = $('.dx-wrap'), input = $('#dxInput'), form = $('#dxSearch'), drop = $('#dxDrop'), list = $('.dx-list', drop);
  let mode = 'register';
  const MODES = {
    register: { ph: 'Type a name, e.g. northlightstudio', btn: 'Search Domain' },
    transfer: { ph: 'Enter the domain you own, e.g. mysite.com', btn: 'Start Transfer' },
  };
  function setMode(next, focus = true) {
    if (next === mode) return;
    mode = next;
    $$('.mode-btn', wrap).forEach((b) => { const on = b.dataset.mode === mode; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on); });
    wrap.dataset.mode = mode;
    input.placeholder = MODES[mode].ph;
    $('[data-dx-btn]').textContent = MODES[mode].btn;
    if (mode === 'transfer') closeDrop();
    if (focus) input.focus({ preventScroll: true });
  }
  $$('.mode-btn', wrap).forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));

  const tldBtns = $$('.dx-tlds .tld');
  function setTld(ext) {
    state.tld = ext;
    tldBtns.forEach((b) => b.classList.toggle('is-on', b.dataset.tld === ext));
  }
  const ideasFor = (n) => [`get${n}.com`, `${n}hq.com`, `the${n}.in`].filter((d) => d.length < 40);

  function renderDrop(animate) {
    const { name, tld } = state, main = TLD(tld) || TLDS[0];
    const d = name + main.ext, taken = isTaken(name, main.ext), added = cart.has(d);
    const ex = $('[data-exact]', drop);
    ex.classList.toggle('is-taken', taken);
    ex.innerHTML = taken
      ? `<span class="dx-ex-top"><b class="dx-ex-name">${name}<span>${main.ext}</span></b><span class="dx-st no">${ico(I.x)}Taken</span></span>
         <span class="dx-ex-price"><button type="button" class="btn-line dx-ex-tr" data-tr-it="${d}">${ico(I.move)}Transfer It</button></span>
         <span class="dx-ex-note">Already registered. Try one below, or <a href="#transfer" data-tr-it="${d}">transfer it</a> if it's yours.</span>`
      : `<span class="dx-ex-top"><b class="dx-ex-name">${name}<span>${main.ext}</span></b><span class="dx-st">${ico(I.check)}Available</span></span>
         <span class="dx-ex-price"><span><b>${money(main.first)}<small>/yr</small></b><em>Renews at ${money(main.renew)}/yr</em></span>
         <button type="button" class="btn-grad sm dx-ex-add${added ? ' is-added' : ''}" data-add="${d}" data-p="${main.first}">${added ? 'Added ✓' : 'Add to Cart'}</button></span>
         <span class="dx-ex-note">Free privacy, DNS &amp; email forwarding</span>`;
    const rest = TLDS.filter((t) => t.ext !== main.ext);
    let avail = 0;
    list.innerHTML = rest.map((t) => {
      const dn = name + t.ext, tk = isTaken(name, t.ext), ad = cart.has(dn);
      if (!tk) avail++;
      return `<li class="dx-row${tk ? ' is-taken' : ''}">
        <span class="sr-name"><b>${name}</b>${t.ext}</span>
        <span class="sr-price">${tk ? '' : money(t.first) + '<small>/yr</small>'}</span>
        <span class="dx-renew">${tk ? '' : 'Renews ' + money(t.renew)}</span>
        <button type="button" class="sr-add${ad ? ' is-added' : ''}" data-add="${dn}" data-p="${t.first}" ${tk ? 'disabled' : ''}>${tk ? 'Taken' : ad ? 'Added ✓' : 'Add'}</button>
      </li>`;
    }).join('');
    $('[data-q]', drop).textContent = name;
    $('[data-count]', drop).textContent = avail + ' of ' + rest.length + ' Available';
    $('[data-ideas]', drop).innerHTML = ideasFor(name).map((i) => `<button type="button" class="dx-idea" data-idea="${i}">${i}</button>`).join('');
    list.scrollTop = 0;
    if (animate && !RM()) {
      gsap.fromTo(ex, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: 'power2.out' });
      gsap.fromTo($$('.dx-row', list).slice(0, 6), { y: 8, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.04, duration: 0.3, delay: 0.08, ease: 'power2.out' });
    }
  }
  function openDrop() {
    if (mode !== 'register') return;
    const was = drop.classList.contains('is-open');
    renderDrop(true);
    if (!was) {
      drop.classList.add('is-open');
      gsap.fromTo(drop, { autoAlpha: 0, y: -8 }, { autoAlpha: 1, y: 0, duration: RM() ? 0 : 0.25, ease: 'power2.out' });
    }
    // keep the whole panel (and its cart bar) on screen
    const over = drop.getBoundingClientRect().bottom + 16 - innerHeight;
    if (over > 0) window.scrollBy({ top: over, behavior: RM() ? 'auto' : 'smooth' });
  }
  function closeDrop() {
    if (!drop.classList.contains('is-open')) return;
    drop.classList.remove('is-open');
    gsap.to(drop, { autoAlpha: 0, y: -6, duration: RM() ? 0 : 0.15 });
  }
  function search(value) {
    const q = parseQuery(value);
    if (!q.name) { input.focus(); return; }
    if (q.name !== state.name) setDemoName(q.name);
    state.name = q.name;
    if (q.tld) setTld(q.tld);
    openDrop();
  }
  drop.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    if (add && !add.disabled) {
      toggleDomain(add.dataset.add, +add.dataset.p);
      renderDrop(false);
      return;
    }
    const idea = e.target.closest('[data-idea]');
    if (idea) { input.value = idea.dataset.idea; search(idea.dataset.idea); return; }
    const tr = e.target.closest('[data-tr-it]');
    if (tr) { e.preventDefault(); e.stopPropagation(); closeDrop(); goTransfer(tr.dataset.trIt); }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (mode === 'transfer') {
      const q = parseQuery(input.value);
      if (!q.name) { input.focus(); return; }
      goTransfer(q.name + (q.tld || '.com'));
      return;
    }
    search(input.value);
  });
  let typeTimer;
  input.addEventListener('input', () => {
    if (mode !== 'register') return;
    clearTimeout(typeTimer);
    typeTimer = setTimeout(() => (parseQuery(input.value).name ? search(input.value) : closeDrop()), 220);
  });
  input.addEventListener('focus', () => { if (mode === 'register' && parseQuery(input.value).name) openDrop(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrop(); });
  document.addEventListener('click', (e) => { if (e.target.isConnected && !wrap.contains(e.target) && !e.target.closest('.tld, [data-reg], [data-fcart]')) closeDrop(); });
  tldBtns.forEach((b) => b.addEventListener('click', () => {
    setTld(b.dataset.tld);
    setMode('register', false);
    const q = parseQuery(input.value);
    if (q.name) state.name = q.name;
    input.value = state.name + b.dataset.tld;
    search(input.value);
  }));

  // any "Register" / extension chip on the page → back to the search with that ending
  function scrollTop(then) {
    const far = window.scrollY > 40;
    window.scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' });
    setTimeout(then, far && !RM() ? 650 : 0);
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-reg]');
    if (!b) return;
    const ext = b.dataset.reg;
    setMode('register', false);
    setTld(ext);
    input.value = state.name + ext;
    scrollTop(() => { input.focus({ preventScroll: true }); search(input.value); });
  });
  $$('[data-focus-search]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    setMode('register', false);
    scrollTop(() => input.focus({ preventScroll: true }));
  }));
  fcart.addEventListener('click', () => { setMode('register', false); scrollTop(() => openDrop()); });

  /* =========================================================
     3 · PRICES — filters + show all
     ========================================================= */
  const rows = $$('.dx-tr[data-cats]');   // every extension lives in the scroller; filters narrow it down
  let filter = 'all';
  // the scroller already has a top line, so the first visible row drops its own
  const markFirst = () => { const f = rows.find((r) => !r.hidden); rows.forEach((r) => r.classList.toggle('is-first', r === f)); };
  markFirst();
  function renderRows(animate) {
    const vis = rows.filter((r) => (filter === 'all' || r.dataset.cats.split(' ').includes(filter)));
    rows.forEach((r) => (r.hidden = !vis.includes(r)));
    markFirst();
    $('.dx-scroll').scrollTop = 0;   // each filter starts at the top of the scroller
    if (animate && !RM()) gsap.fromTo(vis.slice(0, 8), { opacity: 0, y: 10 }, { opacity: 1, y: 0, stagger: 0.03, duration: 0.3, ease: 'power2.out' });
    ScrollTrigger.refresh();
  }
  $$('.dx-ptabs .fc').forEach((b) => b.addEventListener('click', () => {
    filter = b.dataset.f;
    $$('.dx-ptabs .fc').forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', x === b); });
    renderRows(true);
  }));
  gsap.from('.dx-ptabs .fc', { y: 14, opacity: 0, stagger: 0.05, duration: 0.4, ease: 'power2.out', scrollTrigger: { trigger: '.dx-ptabs', start: 'top 88%' } });
  gsap.from('.dx-table', { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.dx-table', start: 'top 85%' } });
  gsap.from(rows.slice(0, 8), { y: 14, opacity: 0, stagger: 0.04, duration: 0.4, delay: 0.2, ease: 'power2.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.dx-table', start: 'top 85%' } });

  /* =========================================================
     4 · FREE WITH EVERY DOMAIN
     ========================================================= */
  gsap.from('.inc-card', { y: 34, opacity: 0, stagger: 0.06, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.inc-grid', start: 'top 82%' } });
  gsap.from('.inc-trust li', { y: 14, opacity: 0, stagger: 0.07, duration: 0.45, ease: 'power2.out', scrollTrigger: { trigger: '.inc-trust', start: 'top 92%' } });

  /* =========================================================
     5 · TRANSFER — form + status timeline
     ========================================================= */
  const trForm = $('#trForm'), trDomain = $('#trDomain'), trCode = $('#trCode'), trMsg = $('[data-tr-msg]'), TR_NOTE = trMsg.textContent;
  const tlSteps = $$('.dx-tl-steps li'), tlState = $('[data-tl-state]'), tlDomain = $('[data-tl-domain]');
  function goTransfer(domain) {
    setMode('register', false);
    trDomain.value = domain;
    $('#transfer').scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' });
    setTimeout(() => trCode.focus({ preventScroll: true }), RM() ? 0 : 800);
  }
  const tlSet = (k, cls) => { tlSteps[k].classList.remove('busy', 'ok'); if (cls) tlSteps[k].classList.add(cls); };
  let tlRun = null, tlOn = false, tlUser = false;
  function buildTl() {
    const tl = gsap.timeline({ onComplete: () => { if (tlUser) return; tlRun = buildTl(); if (!tlOn) tlRun.pause(); } });
    tl.call(() => { tlSteps.forEach((_, k) => tlSet(k)); tlState.textContent = 'In Progress'; tlState.classList.remove('ok'); }).to({}, { duration: 0.5 });
    tlSteps.forEach((_, k) => {
      tl.call(() => tlSet(k, 'busy')).to({}, { duration: k === 3 ? 0.6 : 1.3 }).call(() => tlSet(k, 'ok'));
    });
    return tl.call(() => { tlState.textContent = 'Complete'; tlState.classList.add('ok'); }).to({}, { duration: tlUser ? 0 : 2.6 });
  }
  const tlFinal = () => { tlSteps.forEach((_, k) => tlSet(k, 'ok')); tlState.textContent = 'Complete'; tlState.classList.add('ok'); };
  ScrollTrigger.create({ trigger: '.dx-tl', start: 'top 90%', end: 'bottom 5%', onToggle: (s) => {
    tlOn = s.isActive;
    if (RM()) { if (tlOn) tlFinal(); return; }
    if (!tlRun) { if (tlOn) tlRun = buildTl(); }
    else if (tlOn) tlRun.resume(); else if (!tlUser) tlRun.pause();
  } });
  const fieldErr = (inp, on) => inp.parentElement.classList.toggle('err', on);
  trForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const dom = trDomain.value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '');
    const okDomain = /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(dom), okCode = trCode.value.trim().length >= 6;
    fieldErr(trDomain, !okDomain); fieldErr(trCode, !okCode);
    if (!okDomain || !okCode) {
      trMsg.className = 'dx-tf-msg err';
      trMsg.textContent = !okDomain ? 'Please enter the domain you own, e.g. mysite.com' : 'Please paste the auth code from your current registrar.';
      if (!RM()) gsap.fromTo(trForm, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1,0.3)' });
      (!okDomain ? trDomain : trCode).focus();
      return;
    }
    trMsg.className = 'dx-tf-msg ok';
    trMsg.textContent = `Thanks! We've started the transfer request for ${dom}.`;
    tlDomain.textContent = dom;
    tlUser = true;
    if (tlRun) tlRun.kill();
    if (RM()) tlFinal(); else tlRun = buildTl();
    trForm.reset();
  });
  [trDomain, trCode].forEach((inp) => inp.addEventListener('input', () => { fieldErr(inp, false); trMsg.className = 'dx-tf-msg'; trMsg.textContent = TR_NOTE; }));
  gsap.from('.dx-trs .sx', { y: 22, opacity: 0, stagger: 0.07, duration: 0.5, ease: 'power2.out', scrollTrigger: { trigger: '.dx-trs .secu-items', start: 'top 88%' } });
  gsap.from('.dx-tf', { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.dx-trs .secu-grid', start: 'top 80%' } });

  /* =========================================================
     6 · EXTENSIONS + 7 · HOW TO BUY
     ========================================================= */
  gsap.from('.dx-ecard', { y: 36, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.dx-ext-grid', start: 'top 82%' } });
  gsap.from('.dx-step', { y: 36, opacity: 0, stagger: 0.12, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.dx-how-grid', start: 'top 82%' } });
  // fromTo + clearProps: the button's own CSS transform transition would otherwise leave it 18px low
  gsap.fromTo('.dx-how-foot > *', { y: 18, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.5, ease: 'power2.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.dx-how-foot', start: 'top 92%' } });

  /* =========================================================
     8 · DOMAIN DASHBOARD — tabs play on their own while on screen
     ========================================================= */
  const cpTabs = $$('.cp-tab'), cpPanes = $$('.cp-pane'), cpPath = $('[data-cp-path]');
  const CP_PATHS = ['dns', 'forwarding', 'security', 'renewals'];
  const CP_TIME = 6;
  let cpAt = 0, cpProg = null, cpScene = null, cpVisible = false, cpHover = false;
  const SCENES = [
    (p) => {
      const txt = 'v=spf1 include:indeedhost.com ~all', o = { n: 0 }, out = $('[data-dz-type]', p), toast = $('[data-dz-toast]', p);
      return gsap.timeline()
        .call(() => { out.textContent = ''; gsap.set(toast, { opacity: 0, y: 6 }); })
        .from($$('.dz-r:not(.dz-new)', p), { y: 10, opacity: 0, stagger: 0.07, duration: 0.35, ease: 'power2.out' })
        .from($('.dz-new', p), { opacity: 0, duration: 0.3 })
        .to(o, { n: txt.length, duration: 1.8, ease: 'none', onUpdate: () => (out.textContent = txt.slice(0, Math.round(o.n))) })
        .to(toast, { opacity: 1, y: 0, duration: 0.35, ease: 'back.out(2)' });
    },
    (p) => {
      const sw = $('[data-fw-sw]', p), note = $('[data-fw-note]', p);
      return gsap.timeline()
        .call(() => { sw.classList.remove('on'); note.style.opacity = 0; })
        .from($$('.fw-row', p), { y: 12, opacity: 0, stagger: 0.08, duration: 0.4, ease: 'power2.out' })
        .call(() => sw.classList.add('on'), null, '+=0.6')
        .to(note, { opacity: 1, duration: 0.4 }, '+=0.2');
    },
    (p) => {
      const sws = $$('.sw-x', p);
      const tl = gsap.timeline().call(() => sws.forEach((s) => s.classList.remove('on')))
        .from($$('.pv-row', p), { y: 10, opacity: 0, stagger: 0.08, duration: 0.35, ease: 'power2.out' })
        .set($('.pv-ok', p), { opacity: 0, y: 8 });
      sws.forEach((s) => tl.call(() => s.classList.add('on'), null, '+=0.35'));
      return tl.to($('.pv-ok', p), { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }, '+=0.2');
    },
    (p) => {
      const btn = $('[data-rn-btn]', p), label = btn.innerHTML;
      return gsap.timeline()
        .call(() => { btn.classList.remove('is-done'); btn.innerHTML = label; })
        .from($$('.rn li', p), { y: 12, opacity: 0, stagger: 0.08, duration: 0.4, ease: 'power2.out' })
        .fromTo(btn, { scale: 1 }, { scale: 0.93, yoyo: true, repeat: 1, duration: 0.13 }, '+=0.9')
        .call(() => { btn.classList.add('is-done'); btn.textContent = 'Renewed ✓ · Until 2030'; });
    },
  ];
  function cpShow(i, user) {
    cpAt = i;
    cpTabs.forEach((t, k) => { t.classList.toggle('is-on', k === i); t.setAttribute('aria-selected', k === i); });
    cpPanes.forEach((p, k) => p.classList.toggle('is-on', k === i));
    cpPath.textContent = CP_PATHS[i];
    if (cpScene) cpScene.progress(1).kill();
    cpScene = RM() ? null : SCENES[i](cpPanes[i]);
    if (!RM()) gsap.fromTo(cpPanes[i], { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' });
    cpRunProg(user);
  }
  function cpRunProg(user) {
    if (cpProg) cpProg.kill();
    $$('.cp-prog i').forEach((b) => gsap.set(b, { scaleX: 0 }));
    if (RM()) return;
    cpProg = gsap.fromTo($('.cp-prog i', cpTabs[cpAt]), { scaleX: 0 }, { scaleX: 1, duration: user ? CP_TIME * 1.6 : CP_TIME, ease: 'none', paused: !cpVisible || cpHover,
      onComplete: () => cpShow((cpAt + 1) % cpTabs.length, false) });
  }
  const cpSync = () => { if (!cpProg) return; (cpVisible && !cpHover) ? cpProg.resume() : cpProg.pause(); };
  cpTabs.forEach((t, k) => t.addEventListener('click', () => cpShow(k, true)));
  $('.cp-screen').addEventListener('mouseenter', () => { cpHover = true; cpSync(); });
  $('.cp-screen').addEventListener('mouseleave', () => { cpHover = false; cpSync(); });
  ScrollTrigger.create({ trigger: '.cp-grid', start: 'top 75%', end: 'bottom 15%', onToggle: (s) => {
    const first = cpVisible === false && s.isActive && !cpScene;
    cpVisible = s.isActive;
    if (first) cpShow(cpAt, false); else cpSync();
  } });
  gsap.from('.cp-tab', { x: -24, opacity: 0, stagger: 0.07, duration: 0.5, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.cp-grid', start: 'top 80%' } });
  gsap.from('.cp-screen', { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.cp-grid', start: 'top 80%' } });

  /* =========================================================
     9 · PROTECT YOUR BRAND — bundles go into the cart
     ========================================================= */
  const BUNDLES = {
    india: { label: 'India Brand Bundle', exts: ['.com', '.in', '.co.in'], price: 1599, btn: 'Get the Bundle' },
    global: { label: 'Global Bundle', exts: ['.com', '.net', '.org'], price: 2499, btn: 'Add Bundle' },
  };
  function renderBundles() {
    $$('[data-bundle]').forEach((b) => {
      const key = 'bundle:' + b.dataset.bundle + ':' + state.name, on = cart.has(key);
      b.classList.toggle('is-added', on);
      b.firstChild.textContent = on ? 'Added to Cart ✓ ' : BUNDLES[b.dataset.bundle].btn + ' ';
    });
  }
  $$('[data-bundle]').forEach((b) => b.addEventListener('click', () => {
    const B = BUNDLES[b.dataset.bundle], key = 'bundle:' + b.dataset.bundle + ':' + state.name;
    if (cart.has(key)) cart.delete(key);
    else cart.set(key, { label: `${B.label} · ${state.name}`, price: B.price, n: B.exts.length });
    renderBundles();
    renderCart(true);
  }));
  gsap.from('.dx-brand-copy > *', { y: 26, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: '.dx-brand-grid', start: 'top 80%' } });
  gsap.from('.dx-bundle', { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.dx-brand-grid', start: 'top 80%' } });
  gsap.from('.dx-blist li', { x: 16, opacity: 0, stagger: 0.08, duration: 0.45, delay: 0.3, ease: 'power2.out', scrollTrigger: { trigger: '.dx-brand-grid', start: 'top 80%' } });

  /* =========================================================
     10 · DOMAIN & HOSTING
     ========================================================= */
  gsap.from('.ho-card', { y: 40, opacity: 0, stagger: 0.1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.ho-grid', start: 'top 82%' } });

  /* =========================================================
     11 · FAQ — topic chips, question list → answer panel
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
  const setCat = (cat) => {
    $$('.faq-cats .fc').forEach((x) => { const on = x.dataset.cat === cat; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    faqCat = cat;
    faqFilter();
  };
  $$('.faq-cats .fc').forEach((chip) => chip.addEventListener('click', () => setCat(chip.dataset.cat)));
  $$('.fa-vote button').forEach((v) => v.addEventListener('click', () => {
    $$('.fa-vote button').forEach((x) => x.classList.toggle('is-on', x === v));
    $('[data-vote-msg]').textContent = v.dataset.vote === 'yes' ? 'Thanks for letting us know!' : 'Sorry about that — an expert can help.';
  }));
  // "Where do I find this?" opens the transfer answer
  $$('[data-faq-go]').forEach((a) => a.addEventListener('click', () => { setCat('transfers'); faqShow(+a.dataset.faqGo, false); }));
  faqShow(0, false);
  gsap.fromTo('.fq', { y: 18, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.05, duration: 0.5, ease: 'power3.out', scrollTrigger: { trigger: '.faq-body', start: 'top 85%' } });
  gsap.fromTo('.faq-panel', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.faq-body', start: 'top 85%' } });

  /* =========================================================
     12 · FINAL CTA + FOOTER
     ========================================================= */
  $('#ctaSearch').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#ctaInput').value;
    if (!parseQuery(v).name) { $('#ctaInput').focus(); return; }
    setMode('register', false);
    input.value = v;
    scrollTop(() => { input.focus({ preventScroll: true }); search(v); });
  });
  gsap.from('.whc-in > *', { y: 30, opacity: 0, stagger: 0.1, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: '.whc-card', start: 'top 85%' } });
  if (!RM()) gsap.to('.whc-glow.g1', { scale: 1.15, xPercent: 8, duration: 6, ease: 'sine.inOut', yoyo: true, repeat: -1 });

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
  gsap.utils.toArray('.sec-head, .faq-top, .secu-copy > .pill-eyebrow, .secu-copy > .sec-title, .secu-copy > .secu-sub').forEach((el) => {
    const kids = el.matches('.sec-head, .faq-top') ? el.children : el;
    gsap.from(kids, { y: 26, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
  });

  /* ---------- currency: re-price everything ---------- */
  function applyCurrency(code) {
    currency = code;
    fillPrices();
    renderCart(false);
    if (drop.classList.contains('is-open')) renderDrop(false);
  }
  ScrollTrigger.create({ trigger: '.foot', start: 'top 85%', onToggle: (s) => { inFooter = s.isActive; renderCart(false); } });
  renderCart(false);

  // smooth-scroll in-page links (not CSS scroll-behavior, so ScrollTrigger measures correctly)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
    const id = a.getAttribute('href');
    if (id === '#') return;
    const el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    if (id === '#top') window.scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' });
    else el.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', id);
  });

  // a search sent from another page, e.g. the Pricing page → domains.html?q=northlight.com
  const sentQ = new URLSearchParams(location.search).get('q');
  if (sentQ && parseQuery(sentQ).name) {
    input.value = sentQ;
    setTimeout(() => { input.focus({ preventScroll: true }); search(sentQ); }, RM() ? 0 : 700);
  }

  // re-measure scroll positions whenever the page height changes
  let lastH = 0, refreshTimer;
  const refreshST = () => { lastH = document.body.scrollHeight; ScrollTrigger.refresh(); };
  if (document.readyState === 'complete') requestAnimationFrame(refreshST);
  else addEventListener('load', refreshST);
  if (document.fonts) document.fonts.ready.then(refreshST);
  new ResizeObserver(() => {
    if (Math.abs(document.body.scrollHeight - lastH) < 2) return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(refreshST, 150);
  }).observe(document.body);
})();
