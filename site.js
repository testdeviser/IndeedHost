/* =========================================================
   IndeedHost — one script for every page (GSAP 3 + ScrollTrigger)
   Each page's code is kept whole below and only the part for the
   current page runs, picked from the <body> class:
   page-pricing / page-domains / page-support / page-contact / page-blog / page-post / page-faq / page-legal / page-stories / page-about / page-mini,
   page-hosting alone = Hosting, no class = Homepage.
   ========================================================= */
const IH_PAGE = (() => {
  const c = document.body.classList;
  const p = ['pricing', 'domains', 'support', 'contact', 'blog', 'post', 'faq', 'legal', 'stories', 'about', 'mini'].find(n => c.contains('page-' + n));
  return p || (c.contains('page-hosting') ? 'hosting' : 'home');
})();


/* =========================================================
   HOMEPAGE (was main.js)
   ========================================================= */
if (IH_PAGE === 'home') {
/* =========================================================
   IndeedHost — interactions (GSAP 3 + ScrollTrigger)
   ========================================================= */
(() => {
  gsap.registerPlugin(ScrollTrigger);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => reduceMotion.matches;

  /* ---------- currency (sample conversion rates for the demo) ---------- */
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

  /* =========================================================
     1 · HERO — the finished website + what was set up (one calm reveal)
     ========================================================= */
  const demo = { name: 'northlightstudio', tld: '.com', brand: 'Northlight Studio' };
  const TLD_LIST = ['.com', '.in', '.co.in', '.net', '.org', '.store', '.online', '.io'];
  const PLAN_PRICE = 239; // Business, per month (yearly billing) — sample
  const domain = () => demo.name + demo.tld;

  function fillTexts() {
    $$('[data-domain]').forEach((el) => (el.textContent = domain()));
    $$('[data-brand]').forEach((el) => (el.textContent = demo.brand));
    $$('[data-email]').forEach((el) => (el.textContent = 'hello@' + domain()));
    $$('[data-tldp]').forEach((el) => (el.textContent = money(+el.dataset.tldp)));
    $$('[data-price]').forEach((el) => (el.textContent = money(+el.dataset.price)));
  }

  // badges appear one after another, once — no loops
  const heroParts = ['.pa-badge.b1', '.pa-badge.b2', '.pa-badge.b3', '.pa-wa', '.pa-live'];
  function revealHero(delay = 0) {
    const tl = gsap.timeline({ delay });
    tl.fromTo('.pa-browser', { y: 30, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.8, ease: 'power3.out' })
      .fromTo('.pa-site > *', { y: 12, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.45, ease: 'power2.out' }, '-=0.4');
    heroParts.forEach((sel, k) => tl.fromTo(sel, { y: 14, opacity: 0, scale: 0.92 }, { y: 0, opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.8)' }, 0.7 + k * 0.35));
    if (RM()) tl.progress(1);
    return tl;
  }
  // after a search: only the details that changed refresh
  function refreshHero() {
    if (RM()) return;
    gsap.timeline()
      .fromTo('.mb-url', { backgroundColor: '#F5ECFF' }, { backgroundColor: '#FFFFFF', duration: 1.2 })
      .fromTo(['.pa-nav', '.pa-badge.b1', '.pa-badge.b3', '.pa-wa'], { y: 8, opacity: 0.2 }, { y: 0, opacity: 1, stagger: 0.15, duration: 0.45, ease: 'back.out(2)' }, 0);
  }

  // TLD chips under the search bar
  const tldBtns = $$('.tld');
  function setTld(tld) {
    demo.tld = tld;
    tldBtns.forEach((b) => b.classList.toggle('is-on', b.dataset.tld === tld));
  }
  tldBtns.forEach((b) => b.addEventListener('click', () => {
    setTld(b.dataset.tld);
    $('#heroSearch').requestSubmit();
  }));

  function parseQuery(v) {
    let q = v.toLowerCase().trim().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
    const dot = q.indexOf('.');
    let tld = null;
    if (dot > 0) {
      const ext = q.slice(dot);
      if (TLD_LIST.includes(ext)) tld = ext;
      q = q.slice(0, dot);
    }
    return { name: q.replace(/[^a-z0-9-]/g, '').slice(0, 24), tld };
  }

  // Hosting / Domain / Transfer tabs — hosting first; the extension row only shows for Domain
  let mode = 'hosting';
  const modeCopy = {
    register: { ph: 'Find your domain, e.g. yourbusiness.com', btn: 'Search' },
    transfer: { ph: 'Your domain, e.g. yourbusiness.com', btn: 'Transfer' },
  };
  const tldRow = $('.tld-row');
  function setMode(next, focus = true) {
    if (next === mode) return;
    const was = mode;
    mode = next;
    $$('.mode-btn').forEach((x) => { const on = x.dataset.mode === mode; x.classList.toggle('is-on', on); x.setAttribute('aria-selected', on); });
    $('.search-wrap').dataset.mode = mode;
    $('.hero-copy').dataset.mode = mode;
    if (modeCopy[mode]) {
      $('#nameInput').placeholder = modeCopy[mode].ph;
      $('#heroSearch .btn-grad').textContent = modeCopy[mode].btn;
    }
    if (mode !== 'register') closeDrop();
    const d = RM() ? 0 : 0.4;
    if (mode === 'register') gsap.fromTo(tldRow, { height: 0, marginTop: 0, opacity: 0 }, { height: 'auto', marginTop: 14, opacity: 1, duration: d, ease: 'power2.inOut' });
    else if (was === 'register') gsap.to(tldRow, { height: 0, marginTop: 0, opacity: 0, duration: d, ease: 'power2.inOut' });
    if (focus) (mode === 'hosting' ? $('.hp-opt.is-on input') : $('#nameInput')).focus({ preventScroll: true });
  }
  $$('.mode-btn').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  // "Search Domains →" under the plan picker opens the Domain tab instead of leaving the hero
  $('[data-go-domain]').addEventListener('click', (e) => { e.preventDefault(); setMode('register'); });

  // hosting plan picker → button names the plan, click highlights that plan card below
  const HP_NAMES = ['Starter', 'Business', 'Pro'];
  let hpPick = 1;
  $$('.hp-opt input').forEach((r) => r.addEventListener('change', () => {
    hpPick = +r.value;
    $$('.hp-opt').forEach((l) => l.classList.toggle('is-on', l.contains(r)));
    $('[data-hp-label]').textContent = 'Get ' + HP_NAMES[hpPick];
  }));
  $('.hp-go').addEventListener('click', () => {
    const card = $$('.plan-cards .pc')[hpPick];
    if (card && !RM()) gsap.fromTo(card, { boxShadow: '0 0 0 0 rgba(124,58,237,.55)' }, { boxShadow: '0 0 0 14px rgba(124,58,237,0)', duration: 1.1, delay: 0.7, repeat: 1, clearProps: 'boxShadow' });
  });

  /* ---------- live results dropdown under the search bar ---------- */
  const srDrop = $('#srDrop'), srList = $('.sr-list', srDrop), nameInput = $('#nameInput');
  const query = () => { const q = parseQuery(nameInput.value); return { name: q.name || demo.name, tld: q.tld || demo.tld }; };
  function renderDrop(animate) {
    const { name, tld } = query();
    const order = [TLDS.find((t) => t[0] === tld) || TLDS[0], ...TLDS.filter((t) => t[0] !== tld)];
    let avail = 0;
    srList.innerHTML = order.map(([t, price], k) => {
      const d = name + t, taken = isTaken(name, t), added = cart.has(d);
      if (!taken) avail++;
      return `<li class="sr-row${taken ? ' is-taken' : ''}${k === 0 ? ' is-main' : ''}">
        <span class="sr-name"><b>${name}</b>${t}</span>
        <span class="sr-st">${taken ? 'Taken' : 'Available'}</span>
        <span class="sr-price">${taken ? '' : money(price) + '<small>/yr</small>'}</span>
        <button type="button" class="sr-add${added ? ' is-added' : ''}" data-d="${d}" data-p="${price}" ${taken ? 'disabled' : ''}>${taken ? 'Unavailable' : added ? 'Added ✓' : 'Add'}</button>
      </li>`;
    }).join('');
    $('[data-sr-q]').textContent = name;
    $('[data-sr-count]').textContent = avail + ' of ' + order.length + ' Available';
    renderSrCart();
    srList.scrollTop = 0;
    if (animate && !RM()) gsap.fromTo($$('.sr-row', srList), { y: 8, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.04, duration: 0.3, ease: 'power2.out' });
  }
  function renderSrCart() {
    let total = 0; cart.forEach((p) => (total += p));
    $('[data-sr-cart]').textContent = cart.size;
    $('[data-sr-total]').textContent = money(total);
  }
  function openDrop() {
    if (mode !== 'register') return;
    const wasOpen = srDrop.classList.contains('is-open');
    renderDrop(true);
    if (!wasOpen) {
      srDrop.classList.add('is-open');
      gsap.fromTo(srDrop, { autoAlpha: 0, y: -8 }, { autoAlpha: 1, y: 0, duration: RM() ? 0 : 0.25, ease: 'power2.out' });
    }
  }
  function closeDrop() {
    if (!srDrop.classList.contains('is-open')) return;
    srDrop.classList.remove('is-open');
    gsap.to(srDrop, { autoAlpha: 0, y: -6, duration: RM() ? 0 : 0.15 });
  }
  srList.addEventListener('click', (e) => {
    const btn = e.target.closest('.sr-add');
    if (!btn || btn.disabled) return;
    const d = btn.dataset.d;
    if (cart.has(d)) cart.delete(d); else cart.set(d, +btn.dataset.p);
    renderDrop(false); renderDomains(false); renderCart(true);
    if (!RM()) gsap.fromTo('.sr-cart', { scale: 1 }, { scale: 1.08, yoyo: true, repeat: 1, duration: 0.14 });
  });
  let srTimer;
  nameInput.addEventListener('input', () => {
    clearTimeout(srTimer);
    srTimer = setTimeout(() => (parseQuery(nameInput.value).name ? openDrop() : closeDrop()), 180);
  });
  nameInput.addEventListener('focus', () => { if (parseQuery(nameInput.value).name) openDrop(); });
  document.addEventListener('click', (e) => { if (e.target.isConnected && !$('.search-wrap').contains(e.target) && !e.target.closest('.tld')) closeDrop(); });
  nameInput.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrop(); });

  $('#heroSearch').addEventListener('submit', (e) => {
    e.preventDefault();
    if (mode === 'transfer') {
      const box = $('.dm-transfer');
      box.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'center' });
      if (!RM()) gsap.fromTo(box, { boxShadow: '0 0 0 0 rgba(194,79,163,.5)' }, { boxShadow: '0 0 0 14px rgba(194,79,163,0)', duration: 1.2, delay: 0.6, repeat: 1 });
      return;
    }
    const { name, tld } = parseQuery($('#nameInput').value);
    if (name) { demo.name = name; demo.brand = name.charAt(0).toUpperCase() + name.slice(1); }
    if (tld) setTld(tld);
    fillTexts();
    refreshHero();
    openDrop();
  });

  /* ---------- intro ---------- */
  fillTexts();
  if (RM()) {
    revealHero();
  } else {
    gsap.set(['.pa-browser', ...heroParts], { opacity: 0 });
    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .from('.nav > *', { y: -16, opacity: 0, stagger: 0.08, duration: 0.6 })
      .from('.hero-copy > *', { y: 26, opacity: 0, stagger: 0.08, duration: 0.7 }, '-=0.3')
      .from('.hb-stats li', { y: 14, opacity: 0, stagger: 0.08, duration: 0.5 }, '-=0.4')
      .add(() => revealHero(), 0.5);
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
  // applyCurrency is defined at the end, once every price renderer exists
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
     3 · PLANS — reveal + billing toggle
     ========================================================= */
  gsap.from('.plans-head > *', {
    y: 24, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out',
    scrollTrigger: { trigger: '.plans', start: 'top 75%' },
  });
  gsap.fromTo('.plan-cards > *', { y: 50, opacity: 0 }, {
    y: 0, opacity: 1, stagger: 0.12, duration: 0.8, ease: 'power3.out',
    scrollTrigger: { trigger: '.plan-cards', start: 'top 80%' },
  });
  $$('.pc').forEach((card) => {
    card.addEventListener('mouseenter', () => !RM() && gsap.to(card, { y: -6, duration: 0.3, ease: 'power2.out' }));
    card.addEventListener('mouseleave', () => gsap.to(card, { y: 0, duration: 0.3, ease: 'power2.out' }));
  });
  // spec numbers and feature ticks fill in once the cards are on screen
  ScrollTrigger.create({ trigger: '.plan-cards', start: 'top 70%', once: true, onEnter: () => {
    if (RM()) return;
    gsap.from('.pc-specs > div', { y: 10, opacity: 0, stagger: 0.03, duration: 0.35, delay: 0.4, ease: 'power2.out' });
    gsap.from('.pc-feats li', { x: -10, opacity: 0, stagger: 0.025, duration: 0.3, delay: 0.6, ease: 'power2.out' });
  } });
  let cycle = 12;
  function renderPlanPrices(animate) {
    $$('[data-mo]').forEach((el) => {
      const base = +el.dataset.mo;
      const val = cycle === 12 ? base * 0.8 : base;
      if (!animate || reduceMotion.matches) { el.textContent = money(val); return; }
      gsap.to(el, { opacity: 0, y: -6, duration: 0.15, onComplete: () => {
        el.textContent = money(val);
        gsap.fromTo(el, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.25 });
      } });
    });
  }
  $$('.tg').forEach((b) => b.addEventListener('click', () => {
    cycle = +b.dataset.cycle;
    $$('.tg').forEach((x) => x.classList.toggle('is-on', x === b));
    renderPlanPrices(true);
    $$('[data-billing]').forEach((el) => (el.textContent = cycle === 12 ? 'Billed Yearly · You Save 20%' : 'Billed Monthly · Switch to Annual and Save 20%'));
  }));

  /* =========================================================
     4 · THREE PROMISES — clickable switcher with animated scenes
     ========================================================= */
  const prItems = $$('.pr-item');
  const scenes = $$('.scene');
  const pr = { i: 0, tl: null, bar: null, auto: !RM() };
  const mbkWrap = $('.mbk-days');
  mbkWrap.innerHTML = Array.from({ length: 30 }, (_, k) => `<span>${k + 1}</span>`).join('');
  const mbkDays = $$('span', mbkWrap);

  function sceneTimeline(i) {
    const s = scenes[i];
    const tl = gsap.timeline();
    tl.set(scenes, { autoAlpha: 0 }).set(s, { autoAlpha: 1 })
      .fromTo($('.scene-k', s), { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35 });

    if (i === 0) {
      const C = 527.8, n = { v: 0 }, num = $('[data-ring]');
      tl.set('.ring-fg', { strokeDashoffset: C }).set('.rc', { opacity: 0, y: 10 })
        .to('.ring-fg', { strokeDashoffset: 0, duration: 2.6, ease: 'power1.inOut' }, 0.3)
        .to(n, { v: 8, duration: 2.6, ease: 'power1.inOut', onUpdate: () => (num.textContent = Math.round(n.v)) }, 0.3)
        .to('.rc', { opacity: 1, y: 0, stagger: 0.6, duration: 0.35, ease: 'back.out(2)' }, 0.5);
    }
    if (i === 1) {
      const msgs = $$('.sup-msg', s), [m1, typing, m2, m3] = msgs, timeEl = $('[data-sup-time]', s), t = { v: 0 };
      timeEl.textContent = '0:00';
      tl.set(msgs, { opacity: 0, y: 10 }).set('.sup-tag', { opacity: 0, scale: 0.8 }).set(typing, { display: 'flex' })
        .to(m1, { opacity: 1, y: 0, duration: 0.35, ease: 'back.out(2)' }, 0.3)
        .to(typing, { opacity: 1, y: 0, duration: 0.3 }, 0.9)
        .fromTo($$('i', typing), { y: 0 }, { y: -4, yoyo: true, repeat: 5, stagger: 0.12, duration: 0.25, ease: 'sine.inOut' }, 0.9)
        .to(t, { v: 102, duration: 1.8, ease: 'power1.out', onUpdate: () => {
          const v = Math.round(t.v); timeEl.textContent = Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0');
        } }, 0.9)
        .set(typing, { display: 'none' }, 2.8)
        .to(m2, { opacity: 1, y: 0, duration: 0.4, ease: 'back.out(2)' }, 2.8)
        .to('.sup-tag', { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(3)' }, 3.0)
        .to(m3, { opacity: 1, y: 0, duration: 0.35, ease: 'back.out(2)' }, 3.7);
    }
    if (i === 2) {
      const DAY = 12, days = mbkDays, dayEl = $('[data-mbk-day]', s), amtEl = $('[data-mbk-amt]', s);
      const d = { v: 0 }, a = { v: 0 }, refund = PLAN_PRICE * 12;
      days.forEach((el) => el.classList.remove('used', 'today'));
      dayEl.textContent = '0'; amtEl.textContent = money(0);
      tl.set('.mbk-card', { opacity: 0.35, y: 10 }).set('.mbk-ok', { opacity: 0, scale: 0.8 })
        .to(d, { v: DAY, duration: 1.6, ease: 'none', onUpdate: () => {
          const n = Math.round(d.v); dayEl.textContent = n;
          days.forEach((el, k) => el.classList.toggle('used', k < n));
        } }, 0.3)
        .call(() => days[DAY - 1].classList.add('today'))
        .fromTo(days[DAY - 1], { scale: 1 }, { scale: 1.15, yoyo: true, repeat: 1, duration: 0.18 })
        .to('.mbk-card', { opacity: 1, y: 0, duration: 0.45, ease: 'back.out(2)' }, '-=0.1')
        .to(a, { v: refund, duration: 1.1, ease: 'power2.out', onUpdate: () => (amtEl.textContent = money(a.v)) }, '<')
        .to('.mbk-ok', { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(3)' });
    }
    if (RM()) tl.progress(1);
    return tl;
  }

  function showPromise(i, auto) {
    pr.i = i;
    prItems.forEach((b, k) => { b.classList.toggle('is-on', k === i); b.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
    if (pr.tl) pr.tl.kill();
    if (pr.bar) pr.bar.kill();
    gsap.set('.pr-bar i', { scaleX: 0 });
    pr.tl = sceneTimeline(i);
    if (auto && !RM()) {
      pr.bar = gsap.fromTo(prItems[i].querySelector('.pr-bar i'), { scaleX: 0 }, {
        scaleX: 1, duration: 6, ease: 'none', onComplete: () => showPromise((i + 1) % prItems.length, true),
      });
    } else {
      gsap.set(prItems[i].querySelector('.pr-bar i'), { scaleX: 1 });
    }
  }
  prItems.forEach((b, k) => b.addEventListener('click', () => { pr.auto = false; showPromise(k, false); }));
  gsap.set(scenes, { autoAlpha: 0 });
  ScrollTrigger.create({
    trigger: '.promises', start: 'top 65%', end: 'bottom 20%',
    onEnter: () => { if (!pr.tl) showPromise(0, pr.auto); },
    onToggle: (self) => { if (pr.bar) self.isActive ? pr.bar.resume() : pr.bar.pause(); },
  });

  /* =========================================================
     5 · DOMAINS — live search, availability, cart
     ========================================================= */
  const TLDS = [['.com', 899], ['.in', 599], ['.co.in', 449], ['.net', 1099], ['.org', 999], ['.store', 299], ['.online', 249], ['.io', 3799]];
  const SHIELD_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7l8-4z"/></svg>';
  const dmGrid = $('#dmGrid'), dmInput = $('#dmInput'), cartBtn = $('#dmCart');
  const cart = new Map();
  const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const isTaken = (name, tld) => hash(name + tld) % (tld === '.com' ? 6 : 4) === 1;
  const cleanName = (v) => v.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24);

  dmGrid.innerHTML = TLDS.map(([tld]) => `
    <article class="dmc" data-tld="${tld}">
      <span class="dmc-tld">${tld}</span>
      <span class="dmc-name"></span>
      <span class="dmc-status"></span>
      <span class="dmc-price"></span>
      <span class="dmc-perk">${SHIELD_SVG}Free Privacy Protection</span>
      <button class="dmc-btn" type="button"></button>
    </article>`).join('');
  const dmCards = $$('.dmc', dmGrid);

  function renderDomains(animate) {
    const name = cleanName(dmInput.value) || 'yourbusiness';
    let avail = 0;
    dmCards.forEach((card, k) => {
      const [tld, price] = TLDS[k];
      const d = name + tld, taken = isTaken(name, tld), added = cart.has(d);
      if (!taken) avail++;
      card.classList.toggle('is-taken', taken);
      card.classList.toggle('is-added', added);
      $('.dmc-name', card).textContent = d;
      $('.dmc-status', card).textContent = taken ? 'Taken — Try Another' : 'Available';
      $('.dmc-price', card).innerHTML = taken ? '&nbsp;' : money(price) + '<small> /yr</small>';
      $('.dmc-perk', card).style.visibility = taken ? 'hidden' : 'visible';
      const btn = $('.dmc-btn', card);
      btn.textContent = taken ? 'Unavailable' : added ? 'Added ✓' : 'Add to Cart';
      btn.disabled = taken;
      card.dataset.dm = d; card.dataset.dmPrice = price;
    });
    $('[data-dm-avail]').textContent = avail;
    $$('.dm-suggest button').forEach((b) => {
      const k = b.dataset.sug;
      b.querySelector('i').textContent = name;
      b.dataset.value = k === 'get' || k === 'the' ? k + name : name + k;
    });
    if (animate && !RM()) gsap.fromTo(dmCards, { y: 10, opacity: 0.35 }, { y: 0, opacity: 1, stagger: 0.035, duration: 0.35, ease: 'power2.out', overwrite: true });
  }

  function renderCart(bump) {
    let total = 0; cart.forEach((p) => (total += p));
    $('[data-cart-n]').textContent = cart.size;
    $('[data-cart-total]').textContent = money(total);
    if (bump && !RM()) gsap.fromTo(cartBtn, { scale: 1 }, { scale: 1.07, yoyo: true, repeat: 1, duration: 0.14, ease: 'power2.out' });
  }

  function flyToCart(from) {
    if (RM()) return;
    const a = from.getBoundingClientRect(), b = cartBtn.getBoundingClientRect();
    const dot = document.createElement('span');
    dot.style.cssText = `position:fixed;z-index:50;left:${a.left + a.width / 2 - 9}px;top:${a.top + a.height / 2 - 9}px;width:18px;height:18px;border-radius:50%;background:linear-gradient(90deg,#7C3AED,#F0884A);pointer-events:none`;
    document.body.appendChild(dot);
    gsap.to(dot, { x: b.left + b.width / 2 - (a.left + a.width / 2), y: b.top + b.height / 2 - (a.top + a.height / 2), scale: 0.4, duration: 0.6, ease: 'power2.in', onComplete: () => dot.remove() });
  }

  dmCards.forEach((card) => $('.dmc-btn', card).addEventListener('click', (e) => {
    const d = card.dataset.dm;
    if (cart.has(d)) cart.delete(d);
    else { cart.set(d, +card.dataset.dmPrice); flyToCart(e.currentTarget); }
    renderDomains(false);
    gsap.delayedCall(RM() ? 0 : 0.5, () => renderCart(true));
    if (!RM()) gsap.fromTo(card, { scale: 0.97 }, { scale: 1, duration: 0.35, ease: 'back.out(3)' });
  }));
  let dmTimer;
  dmInput.addEventListener('input', () => { clearTimeout(dmTimer); dmTimer = setTimeout(() => renderDomains(true), 160); });
  $('#dmForm').addEventListener('submit', (e) => { e.preventDefault(); renderDomains(true); });
  $$('.dm-suggest button').forEach((b) => b.addEventListener('click', () => { dmInput.value = b.dataset.value; renderDomains(true); }));
  renderDomains(false); renderCart(false);
  gsap.from('.dmc', { y: 40, opacity: 0, stagger: 0.06, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: '.dm-grid', start: 'top 85%' } });

  // keep the rest of the page in sync with the name typed in the hero
  $('#heroSearch').addEventListener('submit', () => {
    dmInput.value = demo.name; renderDomains(false);
    $$('[data-domain-plain]').forEach((el) => (el.textContent = domain()));
  });

  /* =========================================================
     6 · WHY — bento micro-demos (autoplay)
     ========================================================= */
  // Every tile plays on its own, on a loop, while the section is on screen
  // (paused when scrolled away; reduced-motion users get the finished state).
  const loops = [];
  let bentoOn = false;
  const hold = (t) => gsap.timeline().to({}, { duration: t });
  function autoLoop(build, firstDelay, still) {
    const L = { tl: null };
    L.next = () => { L.tl = build(); L.tl.eventCallback('onComplete', L.next); if (!bentoOn) L.tl.pause(); };
    L.start = () => { L.tl = hold(firstDelay); L.tl.eventCallback('onComplete', L.next); };
    L.still = still;
    loops.push(L);
  }

  // backups: a restore runs on each backup in turn
  const toast = $('[data-toast]'), bkRows = $$('.bk-list li');
  let bkI = 0;
  const bkState = (li, txt, cls) => { const s = $('.bk-state', li); s.textContent = txt; s.className = 'bk-state' + (cls ? ' ' + cls : ''); };
  autoLoop(() => {
    const li = bkRows[bkI++ % bkRows.length], fill = $('.bk-fill', li);
    return gsap.timeline()
      .call(() => { li.classList.add('is-active'); bkState(li, 'Restoring…', 'busy'); })
      .fromTo(fill, { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: 1.6, ease: 'power1.inOut' })
      .call(() => { bkState(li, 'Restored ✓', 'done'); $('span', toast).textContent = 'Site Restored to ' + $('b', li).textContent; })
      .to(toast, { opacity: 1, y: 0, duration: 0.35, ease: 'back.out(2)' })
      .to(toast, { opacity: 0, y: 20, duration: 0.3, delay: 2 })
      .to(fill, { opacity: 0, duration: 0.3 }, '<')
      .call(() => { li.classList.remove('is-active'); bkState(li, 'Saved'); gsap.set(fill, { scaleX: 0, opacity: 1 }); })
      .to({}, { duration: 1 });
  }, 0.2, () => bkState(bkRows[0], 'Restored ✓', 'done'));

  // one-click WordPress: installs, shows "ready", starts again
  const wpStatus = $('[data-wp-status]'), wpFill = $('.wp-prog i'), wpSteps = $$('.wp-steps li');
  const WP_STEPS = ['Creating Database…', 'Installing WordPress…', 'Switching on SSL…'];
  const wpReady = () => (wpStatus.innerHTML = '<span style="color:#16A34A">✓</span> Your WordPress Site Is Ready');
  autoLoop(() => {
    const tl = gsap.timeline().call(() => { gsap.set(wpFill, { scaleX: 0 }); wpSteps.forEach((li) => li.classList.remove('run', 'ok')); wpStatus.textContent = 'Starting Install…'; }).to({}, { duration: 0.6 });
    WP_STEPS.forEach((s, k) => tl
      .call(() => { wpStatus.textContent = s; wpSteps[k].classList.add('run'); })
      .to(wpFill, { scaleX: (k + 1) / WP_STEPS.length, duration: 0.9, ease: 'power1.inOut' })
      .call(() => { wpSteps[k].classList.remove('run'); wpSteps[k].classList.add('ok'); }));
    return tl.call(wpReady).to({}, { duration: 2.6 });
  }, 0.9, () => { gsap.set(wpFill, { scaleX: 1 }); wpSteps.forEach((li) => li.classList.add('ok')); wpReady(); });

  // security scan: sweeps, ticks each check, reports all clear
  const scanItems = $$('.scan-res li'), scanNote = $('[data-scan-note]');
  const scanClear = () => { scanNote.textContent = 'All Clear · Checked Just Now'; scanNote.classList.add('ok'); };
  autoLoop(() => {
    const tl = gsap.timeline()
      .call(() => { scanItems.forEach((li) => li.classList.remove('ok')); scanNote.textContent = 'Scanning Your Site…'; scanNote.classList.remove('ok'); })
      .set('.scan-line', { opacity: 1, top: '10%' })
      .to('.scan-line', { top: '82%', duration: 0.7, ease: 'sine.inOut', yoyo: true, repeat: 3 });
    scanItems.forEach((li, k) => tl.call(() => li.classList.add('ok'), null, 0.7 + k * 0.6));
    return tl.to('.scan-line', { opacity: 0, duration: 0.2 }).call(scanClear).to({}, { duration: 2.8 });
  }, 1.6, () => { scanItems.forEach((li) => li.classList.add('ok')); scanClear(); });

  // WhatsApp reminder: the conversation types itself out, then replays
  const msgs = $$('.chat .msg');
  autoLoop(() => {
    const tl = gsap.timeline().set(msgs, { opacity: 0, y: 10 });
    msgs.forEach((m, k) => tl.to(m, { opacity: 1, y: 0, duration: 0.35, ease: 'back.out(2)' }, 0.3 + k * 0.9));
    return tl.to({}, { duration: 3 }).to(msgs, { opacity: 0, y: -6, duration: 0.35, stagger: 0.05 }).to({}, { duration: 0.5 });
  }, 0.4, () => gsap.set(msgs, { opacity: 1, y: 0 }));

  // speed gauge: needle swings up, load time counts down, then resets
  const loadEl = $('[data-load]'), loadVal = { v: 3.2 };
  autoLoop(() => gsap.timeline()
    .set(loadVal, { v: 3.2 })
    .fromTo('.g-fg', { strokeDashoffset: 251.3 }, { strokeDashoffset: 251.3 * 0.1, duration: 1.4, ease: 'power3.out' })
    .fromTo('.needle', { rotate: -90 }, { rotate: 72, duration: 1.4, ease: 'elastic.out(1,0.6)' }, 0)
    .to(loadVal, { v: 0.4, duration: 1.4, ease: 'power3.out', onUpdate: () => (loadEl.textContent = loadVal.v.toFixed(1)) }, 0)
    .to('.needle', { rotate: 66, duration: 0.45, yoyo: true, repeat: 5, ease: 'sine.inOut' })
    .to({}, { duration: 0.6 })
    .to('.g-fg', { strokeDashoffset: 251.3, duration: 0.6, ease: 'power2.in' })
    .to('.needle', { rotate: -90, duration: 0.6, ease: 'power2.in' }, '<')
    .to({}, { duration: 0.4 }),
  1.0, () => { gsap.set('.g-fg', { strokeDashoffset: 251.3 * 0.1 }); gsap.set('.needle', { rotate: 72 }); });

  // dashboard: each switch flips off (with its warning), then back on
  const SW_NOTES = [
    ['Never lose your domain', 'Off — you must renew by hand'],
    ['Every night at 03:00', 'Off — we recommend keeping this on'],
    ['Renewals and downtime', 'Off — you will only get emails'],
  ];
  const sws = $$('.sw-row .sw'); // only the dashboard switches (the Compare toggle is a .sw too)
  sws.forEach((sw) => (sw.tabIndex = -1));
  function setSw(k, on) {
    sws[k].checked = on;
    sws[k].closest('.sw-row').classList.toggle('is-off', !on);
    const note = $(`[data-sw-note="${k}"]`);
    note.textContent = SW_NOTES[k][on ? 0 : 1];
    note.classList.toggle('warn', !on);
    gsap.fromTo(note, { x: -6, opacity: 0 }, { x: 0, opacity: 1, duration: 0.3 });
  }
  let swI = 0;
  autoLoop(() => {
    const k = swI++ % sws.length, row = sws[k].closest('.sw-row');
    return gsap.timeline()
      .call(() => row.classList.add('is-focus')).to({}, { duration: 0.6 })
      .call(() => setSw(k, false)).to({}, { duration: 2.2 })
      .call(() => setSw(k, true)).to({}, { duration: 0.8 })
      .call(() => row.classList.remove('is-focus')).to({}, { duration: 0.7 });
  }, 2.2, () => {});

  ScrollTrigger.create({
    trigger: '.bento', start: 'top 85%', end: 'bottom 10%',
    onToggle: (self) => {
      bentoOn = self.isActive;
      if (RM()) { if (bentoOn) loops.forEach((L) => L.still()); return; }
      loops.forEach((L) => { if (!L.tl) { if (bentoOn) L.start(); } else if (bentoOn) L.tl.resume(); else L.tl.pause(); });
    },
  });

  gsap.from('.tile', { y: 50, opacity: 0, stagger: 0.08, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: '.bento', start: 'top 80%' } });

  /* =========================================================
     6b · FREE MIGRATION — autoplay demo + quick-start form
     ========================================================= */
  const migDemo = $('.mig-demo'), migSteps = $$('.mig-steps li'), migBar = $('.mig-bar i'), migPct = $('[data-mig-pct]'), migLive = $('[data-mig-live]');
  const MIG_TIMES = [1.8, 1.1, 1.4, 0.9];
  const MIG_DONE = 'Migration Complete — Live on IndeedHost With 0s Downtime';
  const migPctVal = { v: 0 };
  const migState = (li, txt, cls) => { li.classList.remove('busy', 'ok'); if (cls) li.classList.add(cls); $('.ms-state', li).textContent = txt; };
  let migTl = null, migOn = false;
  function migFinal() {
    migSteps.forEach((li) => migState(li, 'Done', 'ok'));
    gsap.set(migBar, { scaleX: 1 }); migPct.textContent = '100%';
    migDemo.classList.add('is-done'); migLive.textContent = MIG_DONE;
  }
  function buildMig() {
    const total = MIG_TIMES.reduce((a, b) => a + b, 0);
    const tl = gsap.timeline({ onComplete: () => { migTl = buildMig(); if (!migOn) migTl.pause(); } });
    tl.call(() => {
      migSteps.forEach((li) => { migState(li, 'Waiting'); gsap.set($('.ms-fill', li), { scaleX: 0, opacity: 1 }); });
      gsap.set(migBar, { scaleX: 0 }); migPct.textContent = '0%';
      migDemo.classList.remove('is-done'); migDemo.classList.add('is-running');
      migLive.textContent = 'Your Site Stays Online the Whole Time';
    }).to({}, { duration: 0.6 });
    let done = 0;
    migSteps.forEach((li, k) => {
      const d = MIG_TIMES[k], from = done / total, to = (done + d) / total;
      done += d;
      tl.call(() => migState(li, 'Moving…', 'busy'))
        .fromTo($('.ms-fill', li), { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: d, ease: 'power1.inOut' })
        .fromTo(migBar, { scaleX: from }, { scaleX: to, duration: d, ease: 'power1.inOut' }, '<')
        .fromTo(migPctVal, { v: from * 100 }, { v: to * 100, duration: d, ease: 'power1.inOut', onUpdate: () => (migPct.textContent = Math.round(migPctVal.v) + '%') }, '<')
        .call(() => migState(li, 'Done', 'ok'))
        .to($('.ms-fill', li), { opacity: 0, duration: 0.3 });
    });
    return tl
      .call(() => { migDemo.classList.remove('is-running'); migDemo.classList.add('is-done'); migLive.textContent = MIG_DONE; })
      .fromTo('.mh-new', { scale: 1 }, { scale: 1.05, yoyo: true, repeat: 1, duration: 0.25, ease: 'power2.out' })
      .to({}, { duration: 3.2 });
  }
  ScrollTrigger.create({
    trigger: migDemo, start: 'top 85%', end: 'bottom 10%',
    onToggle: (self) => {
      migOn = self.isActive;
      if (RM()) { if (migOn) migFinal(); return; }
      if (!migTl) { if (migOn) migTl = buildMig(); }
      else if (migOn) migTl.resume(); else migTl.pause();
    },
  });
  gsap.fromTo('.mig-points li', { y: 20, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.5, ease: 'power2.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.mig-points', start: 'top 85%' } });

  // quick start: carries the site into the expert-call form and jumps there
  const migForm = $('#migForm');
  migForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = migForm.elements.site;
    const site = input.value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '');
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(site)) {
      migForm.classList.add('err');
      if (!RM()) gsap.fromTo(migForm, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1,0.3)' });
      input.focus();
      return;
    }
    migForm.classList.remove('err');
    $$('[data-mig-site]').forEach((el) => (el.textContent = site));
    const f = $('#mgForm');
    f.elements.site.value = site;
    f.elements.topic.value = 'migration';
    $('#expert').scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'center' });
    setTimeout(() => f.elements.name.focus({ preventScroll: true }), RM() ? 0 : 800);
  });
  migForm.elements.site.addEventListener('input', () => migForm.classList.remove('err'));

  /* =========================================================
     7 · FREE EXPERT CALL (v3) — simple booking form
     ========================================================= */
  const mgForm = $('#mgForm');
  ScrollTrigger.create({ trigger: '.xp', start: 'top 70%', once: true, onEnter: () => {
    if (RM()) return;
    gsap.from('.xp-avs img', { x: -14, opacity: 0, stagger: 0.1, duration: 0.5, ease: 'back.out(2)' });
    gsap.from('.xp-ticks li', { x: -16, opacity: 0, stagger: 0.1, duration: 0.5, delay: 0.2, ease: 'power3.out' });
  } });
  gsap.fromTo('.xp-form-wrap', { y: 50, opacity: 0, rotate: 1.5 }, { y: 0, opacity: 1, rotate: 0, duration: 0.9, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.xp', start: 'top 75%' } });

  const mgDone = $('.mg-done');
  mgForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = mgForm.elements.name, phone = mgForm.elements.phone;
    const bad = [];
    if (!name.value.trim()) bad.push(name);
    if (phone.value.replace(/\D/g, '').length < 7) bad.push(phone);
    [name, phone].forEach((f) => f.classList.toggle('err', bad.includes(f)));
    if (bad.length) {
      if (!RM()) gsap.fromTo(bad, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1,0.3)' });
      bad[0].focus();
      return;
    }
    $('[data-done-msg]').textContent = `Thanks, ${name.value.trim().split(' ')[0]}! An expert will call you shortly.`;
    gsap.timeline()
      .to(mgForm, { autoAlpha: 0, y: -16, duration: RM() ? 0 : 0.35 })
      .set(mgDone, { autoAlpha: 1 })
      .fromTo('.mg-done > *', { y: 14, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: RM() ? 0 : 0.4 })
      .to('.done-ring circle', { strokeDashoffset: 0, duration: RM() ? 0 : 0.6 }, '<')
      .to('.done-ring path', { strokeDashoffset: 0, duration: RM() ? 0 : 0.4 });
  });
  $('[data-mg-reset]').addEventListener('click', () => {
    mgForm.reset();
    mgForm.elements.topic.value = 'plan';
    gsap.set('.done-ring circle', { strokeDashoffset: 151 });
    gsap.set('.done-ring path', { strokeDashoffset: 40 });
    gsap.set(mgDone, { autoAlpha: 0 });
    gsap.fromTo(mgForm, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: RM() ? 0 : 0.35 });
  });

  /* =========================================================
     8 · STORIES — slider: arrows, drag, keys, edge fades
     ========================================================= */
  const stVp = $('#stViewport'), stTrack = $('#stTrack'), stCards = $$('.tm', stTrack);
  const stPrev = $('.st-arrow.prev'), stNext = $('.st-arrow.next'), stBar = $('.st-bar i'), stCount = $('[data-st-count]');
  let stIdx = 0, stX = 0;
  const stStep = () => stCards[1].offsetLeft - stCards[0].offsetLeft;
  const stMax = () => {
    const pad = parseFloat(getComputedStyle(stTrack).paddingLeft), last = stCards[stCards.length - 1];
    return Math.max(0, last.offsetLeft + last.offsetWidth + pad - stVp.clientWidth);
  };
  const stMaxIdx = () => Math.ceil(stMax() / stStep() - 0.01);
  const two = (n) => String(n).padStart(2, '0');
  function stRender(instant) {
    const max = stMax(), last = stMaxIdx();
    stIdx = Math.max(0, Math.min(stIdx, last));
    stX = Math.min(stIdx * stStep(), max);
    gsap.to(stTrack, { x: -stX, duration: instant || RM() ? 0 : 0.95, ease: 'power3.out', overwrite: true });
    stVp.classList.toggle('at-start', stIdx === 0);
    stVp.classList.toggle('at-end', stIdx === last);
    stPrev.disabled = stIdx === 0;
    stNext.disabled = stIdx === last;
    gsap.to(stBar, { width: ((stIdx + 1) / (last + 1)) * 100 + '%', duration: instant || RM() ? 0 : 0.6, ease: 'power2.out' });
    stCount.textContent = two(stIdx + 1) + ' / ' + two(last + 1);
  }
  const stGo = (d) => { stIdx += d; stRender(false); };
  stPrev.addEventListener('click', () => stGo(-1));
  stNext.addEventListener('click', () => stGo(1));
  stVp.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); stGo(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); stGo(-1); }
  });
  // drag / swipe with rubber-band at the ends
  let stDrag = null;
  stTrack.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('button, a')) return;
    stDrag = { x0: e.clientX, start: stX, cur: stX };
    stTrack.setPointerCapture(e.pointerId);
    stTrack.classList.add('is-drag');
    gsap.killTweensOf(stTrack);
  });
  stTrack.addEventListener('pointermove', (e) => {
    if (!stDrag) return;
    const max = stMax();
    let x = stDrag.start - (e.clientX - stDrag.x0);
    if (x < 0) x *= 0.35; else if (x > max) x = max + (x - max) * 0.35;
    stDrag.cur = x;
    gsap.set(stTrack, { x: -x });
  });
  const stEnd = (e) => {
    if (!stDrag) return;
    const dx = e.clientX - stDrag.x0;
    stTrack.classList.remove('is-drag');
    if (Math.abs(dx) > 50) stIdx += (dx < 0 ? 1 : -1) * Math.max(1, Math.round(Math.abs(dx) / stStep()));
    stDrag = null;
    stRender(false);
  };
  stTrack.addEventListener('pointerup', stEnd);
  stTrack.addEventListener('pointercancel', stEnd);
  window.addEventListener('resize', () => stRender(true));
  stRender(true);
  // cards drift in from the right and fade up as the section arrives
  gsap.fromTo(stCards, { x: 90, opacity: 0 }, {
    x: 0, opacity: 1, stagger: 0.09, duration: 0.9, ease: 'power3.out', clearProps: 'transform,opacity',
    scrollTrigger: { trigger: stVp, start: 'top 85%' },
  });
  // video story (placeholder dialog until a real video is embedded)
  const tmModal = $('#tmModal');
  let tmByPointer = false;
  $('.tm-play').addEventListener('pointerdown', () => (tmByPointer = true));
  $('.tm-play').addEventListener('click', () => {
    tmModal.showModal();
    if (!RM()) gsap.fromTo('.tm-modal-box', { y: 24, scale: 0.96, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.35, ease: 'power3.out' });
  });
  $('.tm-close').addEventListener('click', () => tmModal.close());
  tmModal.addEventListener('click', (e) => { if (e.target === tmModal) tmModal.close(); });
  // after a mouse click, don't leave a focus ring on the play button once the popup closes
  tmModal.addEventListener('close', () => { if (tmByPointer) document.activeElement.blur(); tmByPointer = false; });

  /* =========================================================
     9 · FAQ — topic chips, live search, question list → answer panel
     ========================================================= */
  const fqs = $$('.fq'), faqEmpty = $('.faq-empty'), faInner = $('.fa-inner'), faqSearch = $('#faqSearch');
  const faTpl = $$('template[data-fa]');
  let faqCat = 'all', faqTerm = '', faqCur = -1;
  fqs.forEach((b) => (b.dataset.text = $('.fq-t', b).textContent));
  $$('.fc').forEach((chip) => {
    const n = chip.dataset.cat === 'all' ? fqs.length : fqs.filter((b) => b.dataset.cat === chip.dataset.cat).length;
    $('em', chip).textContent = n;
  });
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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
    let first = -1, shown = 0;
    fqs.forEach((b, k) => {
      const hay = (b.dataset.text + ' ' + b.dataset.k + ' ' + faTpl[k].content.textContent).toLowerCase();
      const hit = (faqCat === 'all' || b.dataset.cat === faqCat) && (!faqTerm || hay.includes(faqTerm));
      b.hidden = !hit;
      $('.fq-t', b).innerHTML = faqTerm ? b.dataset.text.replace(new RegExp('(' + esc(faqTerm) + ')', 'ig'), '<mark>$1</mark>') : b.dataset.text;
      if (hit) { shown++; if (first < 0) first = k; }
    });
    faqEmpty.style.display = shown ? 'none' : 'block';
    $('[data-faq-term]').textContent = faqTerm;
    $('#faqPanel').style.visibility = shown ? '' : 'hidden';
    if (shown && (faqCur < 0 || fqs[faqCur].hidden)) faqShow(first, true);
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
  $$('.fc').forEach((chip) => chip.addEventListener('click', () => {
    $$('.fc').forEach((x) => { x.classList.toggle('is-on', x === chip); x.setAttribute('aria-pressed', x === chip ? 'true' : 'false'); });
    faqCat = chip.dataset.cat;
    faqFilter();
  }));
  faqSearch.addEventListener('input', () => {
    faqTerm = faqSearch.value.trim().toLowerCase();
    if (faqTerm && faqCat !== 'all') $('.fc[data-cat="all"]').click(); else faqFilter();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    const r = $('#faq').getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) { e.preventDefault(); faqSearch.focus(); }
  });
  $$('.fa-vote button').forEach((v) => v.addEventListener('click', () => {
    $$('.fa-vote button').forEach((x) => x.classList.toggle('is-on', x === v));
    $('[data-vote-msg]').textContent = v.dataset.vote === 'yes' ? 'Thanks for letting us know!' : 'Sorry about that — an expert can help.';
  }));
  faqShow(0, false);
  gsap.fromTo('.fq', { y: 18, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.05, duration: 0.5, ease: 'power3.out', scrollTrigger: { trigger: '.faq-body', start: 'top 85%' } });
  gsap.fromTo('.faq-panel', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.faq-body', start: 'top 85%' } });

  /* =========================================================
     9b · FOOTER — giant wordmark sized to the card, glow follows the pointer
     ========================================================= */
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

  /* =========================================================
     10 · FINAL CTA — sends the name back up to the hero demo
     ========================================================= */
  $('#ctaForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = cleanName($('#ctaInput').value);
    if (!v) { $('#ctaInput').focus(); gsap.fromTo('.cta-search', { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1,0.3)' }); return; }
    $('#nameInput').value = v;
    setTld('.com');
    window.scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' });
    setTimeout(() => $('#heroSearch').requestSubmit(), RM() ? 0 : 700);
  });
  gsap.from('.cta-copy > *, .cta-act', { y: 30, opacity: 0, stagger: 0.1, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: '.cta-card', start: 'top 80%' } });
  if (!RM()) gsap.to('.cta-glow', { scale: 1.15, xPercent: 8, duration: 6, ease: 'sine.inOut', yoyo: true, repeat: -1 });

  /* ---------- shared section-head reveals ---------- */
  gsap.utils.toArray('.sec-head, .st-head, .faq-top, .bl-head').forEach((el) => {
    gsap.from(el.children, { y: 26, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 82%' } });
  });
  gsap.from('.pr-item', { x: -30, opacity: 0, stagger: 0.1, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: '.pr-wrap', start: 'top 80%' } });
  gsap.from('.pr-stage', { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.pr-wrap', start: 'top 80%' } });

  /* =========================================================
     11 · COMPARE — "what are you building?" finder + differences
     ========================================================= */
  const cmp = $('#cmp'), hl = $('.cmp-hl', cmp), cols = $$('.cmp-top .cmp-col', cmp), cmpRows = $$('.cmp-row', cmp);
  let pick = 1;
  function moveHighlight(instant, at = pick, quiet = false) {
    const col = cols[at];
    // measure against the table itself (the columns sit inside padded rows)
    const x = col.getBoundingClientRect().left - cmp.getBoundingClientRect().left - cmp.clientLeft;
    // the last column runs to the card's edge: let the highlight cover the card's own border there
    const last = at === cols.length - 1;
    hl.classList.toggle('is-last', last);
    gsap.to(hl, { x, width: col.offsetWidth + (last ? cmp.clientLeft : 0), duration: instant || RM() ? 0 : quiet ? 0.4 : 0.55, ease: 'power3.inOut', overwrite: 'auto' });
    cmpRows.forEach((row) => [...row.children].forEach((c, k) => c.classList.toggle('is-fit', k === at + 1)));
    const cells = cmpRows.filter((r) => r.style.display !== 'none').map((r) => r.children[at + 1]);
    if (!instant && !quiet && !RM()) gsap.fromTo(cells, { y: 6, opacity: 0.3 }, { y: 0, opacity: 1, stagger: 0.03, duration: 0.3, delay: 0.25 });
  }
  function selectPlan(i) {
    $$('.cmp-chip').forEach((x) => x.classList.toggle('is-on', +x.dataset.pick === i));
    if (i === pick) return;
    pick = i; hoverAt = i;
    moveHighlight(false);
  }
  $$('.cmp-chip').forEach((c) => c.addEventListener('click', () => selectPlan(+c.dataset.pick)));
  // hovering a plan's column previews the highlight there; clicking selects that plan
  let hoverAt = pick;
  const colOf = (t) => { const cell = t.closest('.cmp-row > span'); if (!cell) return -1; return [...cell.parentElement.children].indexOf(cell) - 1; };
  cmp.addEventListener('mouseover', (e) => {
    const k = colOf(e.target);
    if (k < 0 || k === hoverAt) return;
    hoverAt = k; moveHighlight(false, k, true);
  });
  cmp.addEventListener('mouseleave', () => { if (hoverAt !== pick) { hoverAt = pick; moveHighlight(false, pick, true); } });
  cmp.addEventListener('click', (e) => { const k = colOf(e.target); if (k >= 0) selectPlan(k); });
  $('#cmpDiff').addEventListener('change', (e) => {
    const same = $$('.cmp-row[data-same]', cmp);
    if (e.target.checked) {
      gsap.to(same, { height: 0, opacity: 0, duration: RM() ? 0 : 0.35, ease: 'power2.inOut', onComplete: () => same.forEach((r) => (r.style.display = 'none')) });
    } else {
      same.forEach((r) => (r.style.display = ''));
      gsap.fromTo(same, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: RM() ? 0 : 0.35, ease: 'power2.inOut' });
    }
  });
  moveHighlight(true);
  window.addEventListener('resize', () => moveHighlight(true));
  gsap.from('.cmp-chip', { y: 30, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: '.cmp-pick', start: 'top 85%' } });
  gsap.from('.cmp-row', { y: 16, opacity: 0, stagger: 0.03, duration: 0.4, ease: 'power2.out', scrollTrigger: { trigger: '#cmp', start: 'top 80%' }, clearProps: 'transform' });
  // floating plan header: shows once the table's own header has scrolled away
  const cmpFloat = $('.cmp-float'), cmpTop = $('.cmp-top', cmp);
  function placeFloat() {
    const r = cmp.getBoundingClientRect();
    cmpFloat.style.left = r.left + 'px';
    cmpFloat.style.width = r.width + 'px';
    const hdr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 0;
    cmpFloat.classList.toggle('is-on', cmpTop.getBoundingClientRect().bottom < hdr && r.bottom > 220 + hdr);
  }
  addEventListener('scroll', placeFloat, { passive: true });
  addEventListener('resize', placeFloat);
  placeFloat();

  /* =========================================================
     12 · OUR PRODUCTS — reveal, cursor spotlight, price count-up
     ========================================================= */
  const prods = $$('.prod'), fromEls = $$('[data-from]');
  const renderFrom = () => fromEls.forEach((el) => (el.textContent = money(+el.dataset.from)));
  renderFrom();
  gsap.from(prods, { y: 50, opacity: 0, stagger: 0.08, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: '.prod-grid', start: 'top 82%' } });
  ScrollTrigger.create({ trigger: '.prod-grid', start: 'top 75%', once: true, onEnter: () => {
    if (RM()) return;
    fromEls.forEach((el) => {
      const o = { v: 0 }, end = +el.dataset.from;
      gsap.to(o, { v: end, duration: 1.2, delay: 0.3, ease: 'power2.out', onUpdate: () => (el.textContent = money(o.v)) });
    });
  } });
  prods.forEach((card) => {
    const ico = $('.prod-ico', card);
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', e.clientX - r.left + 'px');
      card.style.setProperty('--my', e.clientY - r.top + 'px');
    });
    card.addEventListener('mouseenter', () => {
      if (RM()) return;
      gsap.to(card, { y: -6, duration: 0.3, ease: 'power2.out' });
      gsap.fromTo(ico, { rotate: 0, scale: 1 }, { rotate: -8, scale: 1.12, duration: 0.3, ease: 'back.out(3)', yoyo: true, repeat: 1 });
    });
    card.addEventListener('mouseleave', () => gsap.to(card, { y: 0, duration: 0.3, ease: 'power2.out' }));
  });

  /* =========================================================
     11 · OFFER OF THE DAY — countdown to local midnight, copy code, claimed bar
     ========================================================= */
  const odEls = { h: $('[data-od="h"]'), m: $('[data-od="m"]'), s: $('[data-od="s"]') };
  const pad2 = (n) => String(n).padStart(2, '0');
  function odTick() {
    const now = new Date(), end = new Date(now);
    end.setHours(24, 0, 0, 0);
    let left = Math.max(0, Math.floor((end - now) / 1000));
    const hh = Math.floor(left / 3600), mm = Math.floor((left % 3600) / 60), ss = left % 60;
    odEls.h.textContent = pad2(hh); odEls.m.textContent = pad2(mm); odEls.s.textContent = pad2(ss);
    // "claimed" grows through the day (placeholder until real sales data is wired in)
    const pct = Math.min(96, Math.round(38 + 58 * (1 - left / 86400)));
    $('[data-od-claimed]').textContent = pct + '%';
    $('.od-bar i').style.width = pct + '%';
  }
  odTick();
  setInterval(odTick, 1000);
  const odCode = $('.od-code');
  odCode.addEventListener('click', async () => {
    const msg = $('[data-copy-msg]', odCode);
    try { await navigator.clipboard.writeText(odCode.dataset.code); msg.textContent = 'Copied ✓'; }
    catch { msg.textContent = 'Use ' + odCode.dataset.code; }
    odCode.classList.add('is-copied');
    clearTimeout(odCode._t);
    odCode._t = setTimeout(() => { odCode.classList.remove('is-copied'); msg.textContent = 'Copy'; }, 2200);
  });
  $('.od-claim').addEventListener('click', () => {
    const card = $$('.plan-cards .pc')[1];
    if (card && !RM()) gsap.fromTo(card, { boxShadow: '0 0 0 0 rgba(124,58,237,.55)' }, { boxShadow: '0 0 0 14px rgba(124,58,237,0)', duration: 1.1, delay: 0.7, repeat: 1, clearProps: 'boxShadow' });
  });
  if (!RM()) {
    gsap.from('.od-card', { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.od', start: 'top 80%' } });
    gsap.from('.od-bar i', { scaleX: 0, duration: 1.2, ease: 'power2.out', scrollTrigger: { trigger: '.od', start: 'top 70%' } });
  }

  /* =========================================================
     12 · BLOG & NEWSLETTER
     ========================================================= */
  if (!RM()) {
    gsap.from('.bl-card', { y: 30, opacity: 0, stagger: 0.12, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: '.bl-grid', start: 'top 80%' } });
    gsap.from('.nl-card', { y: 30, opacity: 0, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: '.nl', start: 'top 85%' } });
  }
  const nlForm = $('#nlForm'), nlMsg = $('[data-nl-msg]');
  nlForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = $('#nlEmail').value.trim();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    nlForm.classList.toggle('err', !ok);
    nlMsg.hidden = false;
    // no email service is connected yet — nothing is sent or stored
    nlMsg.textContent = ok ? "Thanks! You're on the list — look out for our next email." : 'Please enter a valid email address.';
    if (ok) { nlForm.reset(); if (!RM()) gsap.fromTo(nlMsg, { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35 }); }
  });
  $('#nlEmail').addEventListener('input', () => { nlForm.classList.remove('err'); nlMsg.hidden = true; });

  /* ---------- currency: re-price everything ---------- */
  function applyCurrency(code) {
    currency = code;
    fillTexts();
    renderPlanPrices(true);
    renderDomains(true);
    renderCart(false);
    renderFrom();
    $$('[data-cur-label]').forEach((el) => (el.textContent = code));
    if (srDrop.classList.contains('is-open')) renderDrop(false);
    if (pr.i === 2 && pr.tl && !pr.tl.isActive()) $('[data-mbk-amt]').textContent = money(PLAN_PRICE * 12);
  }

  // smooth-scroll in-page links here, not with CSS scroll-behavior: CSS smooth scrolling
  // makes ScrollTrigger measure from the wrong place after a mid-page refresh
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = a.getAttribute('href');
    if (id === '#') return;
    const el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    if (id === '#top') window.scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' });
    else el.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', id);
  });

  // re-measure scroll positions whenever the page height changes (fonts, JS-filled
  // sections above the pinned "How it works" panel), not just once on load
  let lastH = 0, refreshTimer;
  const refreshST = () => { lastH = document.body.scrollHeight; ScrollTrigger.refresh(); };
  if (document.readyState === 'complete') requestAnimationFrame(refreshST);
  else window.addEventListener('load', refreshST);
  if (document.fonts) document.fonts.ready.then(refreshST);
  new ResizeObserver(() => {
    if (Math.abs(document.body.scrollHeight - lastH) < 2) return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(refreshST, 150);
  }).observe(document.body);
})();
}


/* =========================================================
   HOSTING PAGE (was hosting.js)
   ========================================================= */
if (IH_PAGE === 'hosting') {
/* =========================================================
   IndeedHost — Web Hosting page interactions (GSAP 3 + ScrollTrigger)
   Shared parts (currency menu, plans toggle, migration demo, stories
   slider, FAQ, footer) behave exactly like the homepage.
   ========================================================= */
(() => {
  gsap.registerPlugin(ScrollTrigger);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => reduceMotion.matches;
  const inView = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };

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

  /* =========================================================
     1 · HERO — intro, then the dashboard fills in once
     ========================================================= */
  const counters = $$('.hd [data-count]');
  function countUp(el, delay) {
    const to = +el.dataset.count, dec = +el.dataset.dec, suf = el.dataset.suf || '', o = { v: el.dataset.from ? +el.dataset.from : 0 };
    const show = () => (el.textContent = (dec ? o.v.toFixed(dec) : Math.round(o.v).toLocaleString('en-IN')) + suf);
    if (RM()) return;
    show();
    gsap.to(o, { v: to, duration: 1.4, delay, ease: 'power3.out', onUpdate: show });
  }
  const hdLine = $('.hd-line'), hdLen = hdLine.getTotalLength();
  function revealDash(tl) {
    tl.fromTo('.hd', { y: 30, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.8, ease: 'power3.out' }, 0.45)
      .from('.hd-main > *', { y: 12, opacity: 0, stagger: 0.08, duration: 0.45, ease: 'power2.out' }, 0.75)
      .add(() => counters.forEach((el, k) => countUp(el, k * 0.1)), 0.9)
      .fromTo(hdLine, { strokeDasharray: hdLen, strokeDashoffset: hdLen }, { strokeDashoffset: 0, duration: 1.3, ease: 'power2.out' }, 1)
      .from('.hd-area', { opacity: 0, duration: 0.8 }, 1.4)
      .from('.hd-usage u', { scaleX: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out' }, 1.2)
      .fromTo('.hd-stage .pa-badge, .hd-stage .pa-live', { y: 14, opacity: 0, scale: 0.92 }, { y: 0, opacity: 1, scale: 1, stagger: 0.3, duration: 0.5, ease: 'back.out(1.8)' }, 1.3);
  }
  fillPrices();
  if (!RM()) {
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.from('.nav > *', { y: -16, opacity: 0, stagger: 0.08, duration: 0.6 })
      .from('.hero-copy > *', { y: 26, opacity: 0, stagger: 0.07, duration: 0.7 }, 0.3)
      .from('.hb-stats li', { y: 14, opacity: 0, stagger: 0.08, duration: 0.5 }, 0.9);
    revealDash(tl);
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
     2 · PLANS — reveal + billing toggle (same as the homepage)
     ========================================================= */
  gsap.from('.plans-head > *', { y: 24, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: '.plans-head', start: 'top bottom-=40' } });
  gsap.fromTo('.plan-cards > *', { y: 50, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.12, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.plan-cards', start: 'top bottom-=40' } });
  $$('.pc').forEach((card) => {
    card.addEventListener('mouseenter', () => !RM() && gsap.to(card, { y: -6, duration: 0.3, ease: 'power2.out' }));
    card.addEventListener('mouseleave', () => gsap.to(card, { y: 0, duration: 0.3, ease: 'power2.out' }));
  });
  let cycle = 12;
  function renderPlanPrices(animate) {
    $$('[data-mo]').forEach((el) => {
      // a yearly price of its own (data-yr, WordPress plans) wins over the standard 20% off
      const val = cycle === 12 ? (el.dataset.yr ? +el.dataset.yr : +el.dataset.mo * 0.8) : +el.dataset.mo;
      if (!animate || RM()) { el.textContent = money(val); return; }
      gsap.to(el, { opacity: 0, y: -6, duration: 0.15, onComplete: () => {
        el.textContent = money(val);
        gsap.fromTo(el, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.25 });
      } });
    });
  }
  $$('.tg').forEach((b) => b.addEventListener('click', () => {
    cycle = +b.dataset.cycle;
    $$('.tg').forEach((x) => x.classList.toggle('is-on', x === b));
    renderPlanPrices(true);
    $$('[data-billing]').forEach((el) => { const s = el.dataset.save || 20; el.textContent = cycle === 12 ? `Billed Yearly · You Save ${s}%` : `Billed Monthly · Switch to Annual and Save ${s}%`; });
    $$('.pf-price small').forEach((el) => (el.textContent = cycle === 12 ? 'Billed Yearly' : 'Billed Monthly'));
  }));
  // "Get …" buttons elsewhere on the page land on the plan card and make it glow
  function pulsePlan(i) {
    const card = $$('.plan-cards .pc')[i];
    if (card && !RM()) gsap.fromTo(card, { boxShadow: '0 0 0 0 rgba(124,58,237,.55)' }, { boxShadow: '0 0 0 14px rgba(124,58,237,0)', duration: 1.1, delay: 0.8, repeat: 1, clearProps: 'boxShadow' });
  }

  /* =========================================================
     3 · INCLUDED — cards rise in
     ========================================================= */
  gsap.from('.inc-card', { y: 34, opacity: 0, stagger: 0.06, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.inc-grid', start: 'top 82%' } });
  gsap.from('.inc-trust li', { y: 14, opacity: 0, stagger: 0.07, duration: 0.45, ease: 'power2.out', scrollTrigger: { trigger: '.inc-trust', start: 'top 92%' } });

  /* =========================================================
     4 · START YOUR WAY — tabs + free migration demo
     ========================================================= */
  const syTabs = $$('.sy-tab');
  function setSy(which, focus) {
    syTabs.forEach((t) => { const on = t.dataset.sy === which; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    const panel = which === 'mig' ? $('#syMig') : $('#syNew');
    $$('.sy-panel').forEach((p) => (p.hidden = p !== panel));
    if (!RM()) gsap.fromTo(panel.querySelectorAll(which === 'mig' ? '.mig-copy > *, .mig-demo' : '.sy-opt'), { y: 18, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, duration: 0.45, ease: 'power2.out', clearProps: 'transform,opacity' });
    ScrollTrigger.refresh();
  }
  syTabs.forEach((t) => {
    t.addEventListener('click', () => setSy(t.dataset.sy));
    t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); setSy(t.dataset.sy === 'new' ? 'mig' : 'new', true); } });
  });
  // "Free Migration" links open the second tab
  $$('[data-go-mig]').forEach((a) => a.addEventListener('click', () => setSy('mig')));
  gsap.from('.sy-opt', { y: 34, opacity: 0, stagger: 0.1, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.sy-opts', start: 'top 85%' } });

  const migDemo = $('.mig-demo'), migSteps = $$('.mig-steps li'), migBar = $('.mig-bar i'), migPct = $('[data-mig-pct]'), migLive = $('[data-mig-live]');
  const MIG_TIMES = [1.8, 1.1, 1.4, 0.9];
  const MIG_DONE = 'Migration Complete — Live on IndeedHost With 0s Downtime';
  const migPctVal = { v: 0 };
  const migState = (li, txt, cls) => { li.classList.remove('busy', 'ok'); if (cls) li.classList.add(cls); $('.ms-state', li).textContent = txt; };
  let migTl = null, migOn = false;
  function migFinal() {
    migSteps.forEach((li) => migState(li, 'Done', 'ok'));
    gsap.set(migBar, { scaleX: 1 }); migPct.textContent = '100%';
    migDemo.classList.add('is-done'); migLive.textContent = MIG_DONE;
  }
  function buildMig() {
    const total = MIG_TIMES.reduce((a, b) => a + b, 0);
    const tl = gsap.timeline({ onComplete: () => { migTl = buildMig(); if (!migOn) migTl.pause(); } });
    tl.call(() => {
      migSteps.forEach((li) => { migState(li, 'Waiting'); gsap.set($('.ms-fill', li), { scaleX: 0, opacity: 1 }); });
      gsap.set(migBar, { scaleX: 0 }); migPct.textContent = '0%';
      migDemo.classList.remove('is-done'); migDemo.classList.add('is-running');
      migLive.textContent = 'Your Site Stays Online the Whole Time';
    }).to({}, { duration: 0.6 });
    let done = 0;
    migSteps.forEach((li, k) => {
      const d = MIG_TIMES[k], from = done / total, to = (done + d) / total;
      done += d;
      tl.call(() => migState(li, 'Moving…', 'busy'))
        .fromTo($('.ms-fill', li), { scaleX: 0, opacity: 1 }, { scaleX: 1, duration: d, ease: 'power1.inOut' })
        .fromTo(migBar, { scaleX: from }, { scaleX: to, duration: d, ease: 'power1.inOut' }, '<')
        .fromTo(migPctVal, { v: from * 100 }, { v: to * 100, duration: d, ease: 'power1.inOut', onUpdate: () => (migPct.textContent = Math.round(migPctVal.v) + '%') }, '<')
        .call(() => migState(li, 'Done', 'ok'))
        .to($('.ms-fill', li), { opacity: 0, duration: 0.3 });
    });
    return tl
      .call(() => { migDemo.classList.remove('is-running'); migDemo.classList.add('is-done'); migLive.textContent = MIG_DONE; })
      .fromTo('.mh-new', { scale: 1 }, { scale: 1.05, yoyo: true, repeat: 1, duration: 0.25, ease: 'power2.out' })
      .to({}, { duration: 3.2 });
  }
  ScrollTrigger.create({
    trigger: migDemo, start: 'top 85%', end: 'bottom 10%',
    onToggle: (self) => {
      migOn = self.isActive && !$('#syMig').hidden;
      if (RM()) { if (migOn) migFinal(); return; }
      if (!migTl) { if (migOn) migTl = buildMig(); }
      else if (migOn) migTl.resume(); else migTl.pause();
    },
  });
  // migration request: checks the address and confirms (no service is connected yet — nothing is sent)
  const migForm = $('#migForm'), migMsg = $('[data-mig-msg]'), MIG_NOTE = migMsg.textContent;
  migForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = migForm.elements.site;
    const site = input.value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, '');
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(site)) {
      migForm.classList.add('err');
      migMsg.classList.remove('ok');
      migMsg.textContent = 'Please enter a website address, e.g. mysite.com';
      if (!RM()) gsap.fromTo(migForm, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1,0.3)' });
      input.focus();
      return;
    }
    migForm.classList.remove('err');
    $$('[data-mig-site]').forEach((el) => (el.textContent = site));
    migMsg.classList.add('ok');
    migMsg.textContent = `Thanks! An expert will contact you about moving ${site}.`;
    migForm.reset();
  });
  migForm.elements.site.addEventListener('input', () => { migForm.classList.remove('err'); migMsg.classList.remove('ok'); migMsg.textContent = MIG_NOTE; });

  /* =========================================================
     5 · SPEED — gauge loops while on screen, server cards rise in
     ========================================================= */
  const loadEl = $('[data-load]'), loadVal = { v: 3.2 }, ARC = 251.3;
  const gaugeTl = gsap.timeline({ paused: true, repeat: -1 })
    .set(loadVal, { v: 3.2 })
    .fromTo('.spd-card .g-fg', { strokeDashoffset: ARC }, { strokeDashoffset: ARC * 0.08, duration: 1.4, ease: 'power3.out' })
    .fromTo('.spd-card .needle', { rotate: -90 }, { rotate: 74, duration: 1.4, ease: 'elastic.out(1,0.6)' }, 0)
    .to(loadVal, { v: 0.4, duration: 1.4, ease: 'power3.out', onUpdate: () => (loadEl.textContent = loadVal.v.toFixed(1)) }, 0)
    .to('.spd-card .needle', { rotate: 68, duration: 0.45, yoyo: true, repeat: 5, ease: 'sine.inOut' })
    .to({}, { duration: 0.8 })
    .to('.spd-card .g-fg', { strokeDashoffset: ARC, duration: 0.6, ease: 'power2.in' })
    .to('.spd-card .needle', { rotate: -90, duration: 0.6, ease: 'power2.in' }, '<')
    .to({}, { duration: 0.4 });
  ScrollTrigger.create({ trigger: '.spd-card', start: 'top 90%', end: 'bottom 5%', onToggle: (s) => {
    if (RM()) { gsap.set('.spd-card .g-fg', { strokeDashoffset: ARC * 0.08 }); gsap.set('.spd-card .needle', { rotate: 74 }); return; }
    s.isActive ? gaugeTl.play() : gaugeTl.pause();
  } });
  gsap.from('.spd-feat', { y: 24, opacity: 0, stagger: 0.08, duration: 0.5, ease: 'power2.out', scrollTrigger: { trigger: '.spd-feats', start: 'top 88%' } });
  gsap.from('.spd-card', { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.spd-grid', start: 'top 80%' } });

  /* =========================================================
     6 · SECURITY — status panel scans, threat counter ticks
     ========================================================= */
  const threatsEl = $('[data-threats]'), agoEl = $('[data-scan-ago]');
  let threats = 1284, ago = 2, secTimer = null;
  const secTick = () => {
    if (Math.random() < 0.6) {
      threats += 1 + Math.floor(Math.random() * 3);
      threatsEl.textContent = threats.toLocaleString('en-IN');
      if (!RM()) gsap.fromTo(threatsEl, { color: '#F0884A' }, { color: '#FFFFFF', duration: 0.9 });
    }
  };
  const scanTl = gsap.timeline({ paused: true, repeat: -1 })
    .fromTo('.ss-arc', { strokeDashoffset: 326.7 }, { strokeDashoffset: 0, duration: 2.4, ease: 'power1.inOut' })
    .call(() => { ago = 0; agoEl.textContent = 'Just Now'; })
    .to({}, { duration: 2.2 })
    .call(() => { ago = 1; agoEl.textContent = '1 min'; })
    .to({}, { duration: 1.4 });
  ScrollTrigger.create({ trigger: '.ss', start: 'top 92%', end: 'bottom 5%', onToggle: (s) => {
    if (RM()) return;
    if (s.isActive) { scanTl.play(); secTimer = setInterval(secTick, 1800); }
    else { scanTl.pause(); clearInterval(secTimer); }
  } });
  gsap.from('.sx', { y: 22, opacity: 0, stagger: 0.07, duration: 0.5, ease: 'power2.out', scrollTrigger: { trigger: '.secu-items', start: 'top 88%' } });
  gsap.from('.ss', { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.secu-grid', start: 'top 80%' } });
  gsap.from('.ss-rows li', { x: 16, opacity: 0, stagger: 0.08, duration: 0.45, delay: 0.3, ease: 'power2.out', scrollTrigger: { trigger: '.secu-grid', start: 'top 80%' } });

  /* =========================================================
     7 · CONTROL PANEL — tabs play on their own while on screen
     ========================================================= */
  const cpTabs = $$('.cp-tab'), cpPanes = $$('.cp-pane'), cpPath = $('[data-cp-path]');
  const CP_PATHS = ['overview', 'apps', 'email', 'backups', 'cpanel'];
  const CP_TIME = 6;
  let cpAt = 0, cpProg = null, cpScene = null, cpVisible = false, cpHover = false;
  const mbxEl = $('[data-mbx-type]');
  // little scenes inside each screen
  const SCENES = [
    (p) => gsap.timeline().from($$('.hd-metrics > div, .cpx-use li', p), { y: 12, opacity: 0, stagger: 0.07, duration: 0.4, ease: 'power2.out' }).fromTo($$('.cpx-use u', p), { scaleX: 0 }, { scaleX: 1, stagger: 0.12, duration: 0.8, ease: 'power3.out' }, 0.3),
    (p) => {
      const app = $('.app.is-busy', p), st = $('[data-app-st]', p);
      return gsap.timeline()
        .call(() => { app.classList.remove('is-done'); st.textContent = 'Installing…'; })
        .from($$('.app', p), { y: 14, opacity: 0, stagger: 0.06, duration: 0.4, ease: 'power2.out' })
        .fromTo($('.app-bar u', p), { scaleX: 0 }, { scaleX: 1, duration: 2.6, ease: 'power1.inOut' }, 0.4)
        .call(() => { app.classList.add('is-done'); st.textContent = 'Installed ✓'; });
    },
    (p) => {
      const word = 'sales', o = { n: 0 }, row = $('.mb-new', p);
      return gsap.timeline()
        .call(() => { mbxEl.textContent = ''; gsap.set(row, { opacity: 0, height: 0, paddingTop: 0, paddingBottom: 0, marginTop: -10 }); })
        .from($$('.cpx-mail li:not(.mb-new)', p), { y: 12, opacity: 0, stagger: 0.08, duration: 0.4 })
        .to(o, { n: word.length, duration: 1.1, ease: 'none', onUpdate: () => (mbxEl.textContent = word.slice(0, Math.round(o.n))) }, 0.5)
        .fromTo($('.cpx-new .cpx-btn', p), { scale: 1 }, { scale: 0.92, yoyo: true, repeat: 1, duration: 0.12 })
        .to(row, { opacity: 1, height: 'auto', paddingTop: 12, paddingBottom: 12, marginTop: 0, duration: 0.45, ease: 'power2.out' });
    },
    (p) => {
      const li = $('.is-restore', p), st = $('[data-bk-st]', p);
      return gsap.timeline()
        .call(() => { li.classList.remove('is-done'); st.textContent = 'Restoring…'; })
        .from($$('.cpx-bk li', p), { y: 12, opacity: 0, stagger: 0.07, duration: 0.4 })
        .fromTo($('.bk-bar u', p), { scaleX: 0 }, { scaleX: 1, duration: 2.4, ease: 'power1.inOut' }, 0.4)
        .call(() => { li.classList.add('is-done'); st.textContent = 'Restored ✓'; });
    },
    (p) => gsap.timeline().from($$('.cpx-tools span', p), { y: 14, opacity: 0, scale: 0.94, stagger: 0.05, duration: 0.4, ease: 'back.out(1.6)' }),
  ];
  function cpShow(i, user) {
    cpAt = i;
    cpTabs.forEach((t, k) => { t.classList.toggle('is-on', k === i); t.setAttribute('aria-selected', k === i); });
    cpPanes.forEach((p, k) => p.classList.toggle('is-on', k === i));
    cpPath.textContent = CP_PATHS[i];
    if (cpScene) cpScene.progress(1).kill();
    cpScene = RM() ? null : SCENES[i](cpPanes[i]);
    if (RM() && cpScene) cpScene.progress(1);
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
  // links that jump to a specific screen (e.g. "Install WordPress")
  $$('[data-cp-go]').forEach((a) => a.addEventListener('click', () => setTimeout(() => cpShow(+a.dataset.cpGo, true), RM() ? 0 : 500)));
  gsap.from('.cp-tab', { x: -24, opacity: 0, stagger: 0.07, duration: 0.5, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.cp-grid', start: 'top 80%' } });
  gsap.from('.cp-screen', { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.cp-grid', start: 'top 80%' } });

  /* =========================================================
     8 · COMPARE — column highlight, differences, floating header
     ========================================================= */
  const cmp = $('#cmp'), hl = $('.cmp-hl', cmp), cols = $$('.cmp-top .cmp-col', cmp), cmpRows = $$('.cmp-row', cmp);
  let pick = 1, hoverAt = 1;
  function moveHighlight(instant, at = pick, quiet = false) {
    const col = cols[at];
    const x = col.getBoundingClientRect().left - cmp.getBoundingClientRect().left - cmp.clientLeft;
    const last = at === cols.length - 1;
    hl.classList.toggle('is-last', last);
    gsap.to(hl, { x, width: col.offsetWidth + (last ? cmp.clientLeft : 0), duration: instant || RM() ? 0 : quiet ? 0.4 : 0.55, ease: 'power3.inOut', overwrite: 'auto' });
    cmpRows.forEach((row) => [...row.children].forEach((c, k) => c.classList.toggle('is-fit', k === at + 1)));
  }
  function selectPlan(i, label) {
    if (label) $('[data-hl-label]').textContent = label;
    if (i === pick) return;
    pick = i; hoverAt = i;
    moveHighlight(false);
  }
  const colOf = (t) => { const cell = t.closest('.cmp-row:not(.cmp-grp) > span'); if (!cell) return -1; return [...cell.parentElement.children].indexOf(cell) - 1; };
  cmp.addEventListener('mouseover', (e) => { const k = colOf(e.target); if (k < 0 || k === hoverAt) return; hoverAt = k; moveHighlight(false, k, true); });
  cmp.addEventListener('mouseleave', () => { if (hoverAt !== pick) { hoverAt = pick; moveHighlight(false, pick, true); } });
  cmp.addEventListener('click', (e) => { const k = colOf(e.target); if (k >= 0) selectPlan(k); });
  $('#cmpDiff').addEventListener('change', (e) => {
    const same = $$('.cmp-row[data-same]', cmp);
    // a group heading hides too when every row under it is the same
    const grps = $$('.cmp-grp', cmp).filter((g) => {
      const rows = []; let n = g.nextElementSibling;
      while (n && !n.classList.contains('cmp-grp') && !n.classList.contains('cmp-btns')) { rows.push(n); n = n.nextElementSibling; }
      return rows.every((r) => r.hasAttribute('data-same'));
    });
    const hide = [...same, ...grps];
    if (e.target.checked) {
      gsap.to(hide, { height: 0, opacity: 0, duration: RM() ? 0 : 0.35, ease: 'power2.inOut', onComplete: () => { hide.forEach((r) => (r.style.display = 'none')); ScrollTrigger.refresh(); } });
    } else {
      hide.forEach((r) => (r.style.display = ''));
      gsap.fromTo(hide, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: RM() ? 0 : 0.35, ease: 'power2.inOut', onComplete: () => ScrollTrigger.refresh() });
    }
  });
  moveHighlight(true);
  addEventListener('resize', () => moveHighlight(true));
  gsap.from('.cmp-row', { y: 16, opacity: 0, stagger: 0.02, duration: 0.4, ease: 'power2.out', scrollTrigger: { trigger: '#cmp', start: 'top 80%' }, clearProps: 'transform' });
  // floating plan header: shows once the table's own header has scrolled away
  const cmpFloat = $('.cmp-float'), cmpTop = $('.cmp-top', cmp);
  function placeFloat() {
    const r = cmp.getBoundingClientRect();
    cmpFloat.style.left = r.left + 'px';
    cmpFloat.style.width = r.width + 'px';
    const hdr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 0;
    const show = cmpTop.getBoundingClientRect().bottom < hdr && r.bottom > 220 + hdr;
    cmpFloat.classList.toggle('is-on', show);
  }
  addEventListener('scroll', placeFloat, { passive: true });
  addEventListener('resize', placeFloat);
  $$('[data-plan-go]').forEach((a) => a.addEventListener('click', () => pulsePlan(+a.dataset.planGo)));

  /* =========================================================
     9 · PLAN FINDER — the highest plan picked in any answer wins
     ========================================================= */
  // a page can bring its own plans (WordPress Hosting: <script type="application/json" id="pfPlans">)
  const pfOwn = $('#pfPlans');
  const PLANS = pfOwn ? JSON.parse(pfOwn.textContent) : [
    { name: 'Starter', mo: 149, why: 'One website with free SSL, cPanel and weekly backups — perfect for a blog, portfolio or personal site.', specs: ['1 Website', '20 GB NVMe Storage', 'Free SSL &amp; Business Email'] },
    { name: 'Business', mo: 299, why: 'Room for up to 50 websites, daily backups and a free domain — ideal for growing businesses.', specs: ['50 Websites', '100 GB NVMe Storage', 'Free Domain &amp; CDN'] },
    { name: 'Pro', mo: 549, why: 'Up to 100 websites, a dedicated IP and priority support — built for online stores, agencies and busy sites.', specs: ['100 Websites', '200 GB NVMe Storage', 'Dedicated IP &amp; Priority Support'] },
  ];
  const answers = [null, null, null];
  const pfRes = $('.pf-res');
  let pfPlan = 1;
  pfRes.classList.add('is-wait');
  function pfRender() {
    const n = answers.filter((a) => a !== null).length;
    $('[data-pf-count]').textContent = n === 3 ? 'All 3 Answered' : `${n} of 3 Answered`;
    $('.pf-prog u').style.transform = `scaleX(${n / 3})`;
    if (!n) return;
    pfRes.classList.remove('is-wait');
    const next = Math.max(...answers.filter((a) => a !== null));
    $('[data-pf-k]').textContent = n === 3 ? 'We Recommend' : 'Best Fit So Far';
    if (next === pfPlan && $('[data-pf-k]').dataset.seen) return;
    $('[data-pf-k]').dataset.seen = 1;
    pfPlan = next;
    const p = PLANS[pfPlan];
    const swap = () => {
      $('[data-pf-name]').textContent = p.name;
      $('[data-pf-btn]').textContent = p.name;
      $('[data-pf-why]').textContent = p.why;
      const pr = $('[data-pf-price]'); pr.dataset.mo = p.mo; pr.dataset.yr = p.yr || ''; pr.textContent = money(cycle === 12 ? (p.yr || p.mo * 0.8) : p.mo);
      $('[data-pf-specs]').innerHTML = p.specs.map((s) => `<li>${s}</li>`).join('');
    };
    if (RM()) { swap(); return; }
    gsap.to('.pf-name, .pf-why, .pf-price, .pf-specs', { opacity: 0, y: -8, duration: 0.15, onComplete: () => {
      swap();
      gsap.fromTo('.pf-name, .pf-why, .pf-price, .pf-specs', { opacity: 0, y: 10 }, { opacity: 1, y: 0, stagger: 0.05, duration: 0.35, ease: 'power3.out' });
    } });
  }
  $$('.pf-q').forEach((q) => {
    const k = +q.dataset.q;
    $$('.pf-opt', q).forEach((b) => {
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        answers[k] = +b.dataset.v;
        $$('.pf-opt', q).forEach((x) => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', x === b); });
        q.classList.add('is-done');
        pfRender();
      });
    });
  });
  $('[data-pf-go]').addEventListener('click', () => { pulsePlan(pfPlan); selectPlan(pfPlan, 'Recommended for You'); });
  gsap.from('.pf-q', { y: 30, opacity: 0, stagger: 0.1, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.pf-grid', start: 'top 82%' } });
  gsap.from('.pf-res', { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.pf-grid', start: 'top 82%' } });

  /* =========================================================
     10 · STORIES — slider: arrows, drag, keys, edge fades
     ========================================================= */
  const stVp = $('#stViewport'), stTrack = $('#stTrack'), stCards = $$('.tm', stTrack);
  const stPrev = $('.st-arrow.prev'), stNext = $('.st-arrow.next'), stBar = $('.st-bar i'), stCount = $('[data-st-count]');
  let stIdx = 0, stX = 0;
  const stStep = () => stCards[1].offsetLeft - stCards[0].offsetLeft;
  const stMax = () => {
    const pad = parseFloat(getComputedStyle(stTrack).paddingLeft), last = stCards[stCards.length - 1];
    return Math.max(0, last.offsetLeft + last.offsetWidth + pad - stVp.clientWidth);
  };
  const stMaxIdx = () => Math.ceil(stMax() / stStep() - 0.01);
  const two = (n) => String(n).padStart(2, '0');
  function stRender(instant) {
    const max = stMax(), last = stMaxIdx();
    stIdx = Math.max(0, Math.min(stIdx, last));
    stX = Math.min(stIdx * stStep(), max);
    gsap.to(stTrack, { x: -stX, duration: instant || RM() ? 0 : 0.95, ease: 'power3.out', overwrite: true });
    stVp.classList.toggle('at-start', stIdx === 0);
    stVp.classList.toggle('at-end', stIdx === last);
    stPrev.disabled = stIdx === 0;
    stNext.disabled = stIdx === last;
    gsap.to(stBar, { width: ((stIdx + 1) / (last + 1)) * 100 + '%', duration: instant || RM() ? 0 : 0.6, ease: 'power2.out' });
    stCount.textContent = two(stIdx + 1) + ' / ' + two(last + 1);
  }
  const stGo = (d) => { stIdx += d; stRender(false); };
  stPrev.addEventListener('click', () => stGo(-1));
  stNext.addEventListener('click', () => stGo(1));
  stVp.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); stGo(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); stGo(-1); }
  });
  let stDrag = null;
  stTrack.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('button, a')) return;
    stDrag = { x0: e.clientX, start: stX };
    stTrack.setPointerCapture(e.pointerId);
    stTrack.classList.add('is-drag');
    gsap.killTweensOf(stTrack);
  });
  stTrack.addEventListener('pointermove', (e) => {
    if (!stDrag) return;
    const max = stMax();
    let x = stDrag.start - (e.clientX - stDrag.x0);
    if (x < 0) x *= 0.35; else if (x > max) x = max + (x - max) * 0.35;
    gsap.set(stTrack, { x: -x });
  });
  const stEnd = (e) => {
    if (!stDrag) return;
    const dx = e.clientX - stDrag.x0;
    stTrack.classList.remove('is-drag');
    if (Math.abs(dx) > 50) stIdx += (dx < 0 ? 1 : -1) * Math.max(1, Math.round(Math.abs(dx) / stStep()));
    stDrag = null;
    stRender(false);
  };
  stTrack.addEventListener('pointerup', stEnd);
  stTrack.addEventListener('pointercancel', stEnd);
  addEventListener('resize', () => stRender(true));
  stRender(true);
  gsap.fromTo(stCards, { x: 90, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.09, duration: 0.9, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: stVp, start: 'top 85%' } });

  /* =========================================================
     11 · MORE HOSTING OPTIONS
     ========================================================= */
  gsap.from('.ho-card', { y: 40, opacity: 0, stagger: 0.1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.ho-grid', start: 'top 82%' } });

  /* =========================================================
     12 · FAQ — topic chips, question list → answer panel
     ========================================================= */
  const fqs = $$('.fq'), faInner = $('.fa-inner'), faTpl = $$('template[data-fa]');
  let faqCat = 'all', faqCur = -1;
  $$('.fc').forEach((chip) => { $('em', chip).textContent = chip.dataset.cat === 'all' ? fqs.length : fqs.filter((b) => b.dataset.cat === chip.dataset.cat).length; });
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
  $$('.fc').forEach((chip) => chip.addEventListener('click', () => {
    $$('.fc').forEach((x) => { x.classList.toggle('is-on', x === chip); x.setAttribute('aria-pressed', x === chip ? 'true' : 'false'); });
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
     13 · FINAL CTA + FOOTER
     ========================================================= */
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
  gsap.utils.toArray('.sec-head, .st-head, .faq-top, .spd-copy > .pill-eyebrow, .spd-copy > .sec-title, .secu-copy > .pill-eyebrow, .secu-copy > .sec-title').forEach((el) => {
    const kids = el.matches('.sec-head, .st-head, .faq-top') ? el.children : el;
    gsap.from(kids, { y: 26, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
  });

  /* ---------- currency: re-price everything ---------- */
  function applyCurrency(code) {
    currency = code;
    fillPrices();
    renderPlanPrices(true);
    $$('[data-cur-label]').forEach((el) => (el.textContent = code));
  }
  renderPlanPrices(false);

  // smooth-scroll in-page links (not CSS scroll-behavior, so ScrollTrigger measures correctly)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = a.getAttribute('href');
    if (id === '#') return;
    const el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    if (id === '#top') window.scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' });
    else el.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', id);
  });

  // re-measure scroll positions whenever the page height changes
  let lastH = 0, refreshTimer;
  const refreshST = () => { lastH = document.body.scrollHeight; ScrollTrigger.refresh(); placeFloat(); };
  if (document.readyState === 'complete') requestAnimationFrame(refreshST);
  else addEventListener('load', refreshST);
  if (document.fonts) document.fonts.ready.then(refreshST);
  new ResizeObserver(() => {
    if (Math.abs(document.body.scrollHeight - lastH) < 2) return;
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(refreshST, 150);
  }).observe(document.body);
})();
}


/* =========================================================
   PRICING PAGE (was pricing.js)
   ========================================================= */
if (IH_PAGE === 'pricing') {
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
}


/* =========================================================
   DOMAINS PAGE (was domains.js)
   ========================================================= */
if (IH_PAGE === 'domains') {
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
}


/* =========================================================
   SUPPORT PAGE — 3-step help form (old page: saved-sections/support-v2-old-page)
   ========================================================= */
if (IH_PAGE === 'support') {
/* =========================================================
   IndeedHost — Support page interactions (GSAP 3 + ScrollTrigger)
   Header, currency menu and footer behave exactly like the other
   pages. The help form, chat, WhatsApp and call-back are front-end
   only until those tools are connected; nothing is sent anywhere yet.
   ========================================================= */
(() => {
  gsap.registerPlugin(ScrollTrigger);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => reduceMotion.matches;
  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  // scroll with a GSAP tween (ScrollTrigger.refresh() cancels native smooth scrolling)
  function scrollToEl(el, offset = 24, done) {
    const to = Math.max(0, el.getBoundingClientRect().top + scrollY - navEl.offsetHeight - offset);
    if (RM()) { scrollTo(0, to); done && done(); return; }
    const o = { y: scrollY };
    gsap.to(o, { y: to, duration: Math.min(1.4, 0.5 + Math.abs(to - scrollY) / 6000), ease: 'power3.inOut', onUpdate: () => scrollTo(0, o.y), onComplete: done });
  }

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
  }));

  /* =========================================================
     CHAT WINDOW — stand-in until the live chat tool is connected
     ========================================================= */
  const cw = $('#spChat'), cwBody = $('.sp-cw-body', cw), cwIn = $('#spCwIn');
  function openChat(prefill = '') {
    if (cw.hidden) {
      cw.hidden = false;
      if (!RM()) gsap.fromTo(cw, { y: 30, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(1.6)', clearProps: 'transform,opacity' });
    }
    if (prefill) cwIn.value = prefill;
    cwIn.focus({ preventScroll: true });
  }
  const closeChat = () => {
    if (RM()) { cw.hidden = true; return; }
    gsap.to(cw, { y: 20, opacity: 0, duration: 0.2, onComplete: () => { cw.hidden = true; gsap.set(cw, { clearProps: 'transform,opacity' }); } });
  };
  $('.sp-cw-x', cw).addEventListener('click', closeChat);
  cw.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeChat(); });
  const addMsg = (cls, text) => {
    const p = document.createElement('p');
    p.className = 'sp-cd-msg ' + cls;
    if (cls === 'typing') p.innerHTML = '<i></i><i></i><i></i>'; else p.textContent = text;
    cwBody.appendChild(p);
    cwBody.scrollTop = cwBody.scrollHeight;
    if (!RM()) gsap.fromTo(p, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3 });
    return p;
  };
  let replied = false;
  $('.sp-cw-form', cw).addEventListener('submit', (e) => {
    e.preventDefault();
    const v = cwIn.value.trim();
    if (!v) return;
    addMsg('me', v);
    cwIn.value = '';
    if (replied) return;
    replied = true;
    const t = addMsg('typing');
    setTimeout(() => { t.remove(); addMsg('them', "Thanks! I'm looking at this now — I'll reply right here in a few seconds. You can keep browsing; this chat stays open."); }, RM() ? 0 : 1400);
  });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-chat]');
    if (!a) return;
    e.preventDefault();
    openChat(a.dataset.chatQ || '');
  });

  /* =========================================================
     1 · HERO — one-page help form (front-end only until the help desk tool is chosen)
     ========================================================= */
  const f = $('#nsForm');
  const q = (s) => $(s, f), qa = (s) => $$(s, f);
  const steps = qa('.ns-step');
  let topic = null, way = 'chat';
  const radio = (group, b) => group.forEach((o) => { o.classList.toggle('is-on', o === b); o.setAttribute('aria-checked', o === b); });
  const err = (m, el) => {
    q('.ns-err').textContent = m || '';
    if (!m) return;
    f.classList.remove('is-shake'); void f.offsetWidth; f.classList.add('is-shake');
    if (el) el.focus({ preventScroll: true });
  };
  const show = (n) => {
    steps.forEach((s) => { const k = +s.dataset.step; s.classList.toggle('is-on', k === n); s.classList.toggle('is-left', k < n); });
    f.classList.toggle('is-sent', n === 4);
  };

  qa('.ns-opt').forEach((b) => b.addEventListener('click', () => {
    radio(qa('.ns-opt'), b); topic = b; err(); qa('.ns-opt').forEach((o) => o.classList.remove('is-bad'));
    // starter message for the chosen topic ("Something Else" has none); never overwrite what the user typed
    const m = q('[name="msg"]'), auto = m.dataset.auto || '';
    if (!m.value.trim() || m.value === auto) { m.value = b.dataset.msg || ''; m.dataset.auto = m.value; m.classList.remove('is-bad'); }
  }));
  qa('.ns-way').forEach((b) => b.addEventListener('click', () => {
    radio(qa('.ns-way'), b); way = b.dataset.way;
    const phone = way !== 'chat', inp = q('[name="contact"]');
    q('[data-contact-label]').textContent = phone ? 'Your Phone Number' : 'Your Email';
    inp.type = phone ? 'tel' : 'email'; inp.placeholder = phone ? '+91 98765 43210' : 'you@example.com';
    inp.autocomplete = phone ? 'tel' : 'email'; inp.classList.remove('is-bad'); err();
  }));
  qa('input, textarea').forEach((i) => i.addEventListener('input', () => { i.classList.remove('is-bad'); err(); }));

  f.addEventListener('submit', (e) => {
    e.preventDefault();
    // check every field, mark all the bad ones, then show the first problem and put the cursor there
    const bad = [], chk = (ok, el, m) => { el.classList.toggle('is-bad', !ok); if (!ok) bad.push([el, m]); };
    if (!topic) { qa('.ns-opt').forEach((o) => o.classList.add('is-bad')); bad.push([qa('.ns-opt')[0], 'Please Pick a Topic So We Can Send the Right Expert.']); }
    const n = q('[name="name"]'), s = q('[name="site"]'), m = q('[name="msg"]'), c = q('[name="contact"]');
    const sv = s.value.trim();
    chk(!!n.value.trim(), n, 'Please Enter Your Name.');
    // website or domain: name.tld, with or without https:// and a path
    chk(/^(https?:\/\/)?([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/i.test(sv), s, sv ? 'Please Enter a Valid Website, Like yourwebsite.com.' : 'Please Enter Your Website or Domain.');
    chk(m.value.trim().length >= 10, m, 'Please Tell Us a Little More (at Least 10 Characters).');
    const okC = way === 'chat' ? /^\S+@\S+\.\S+$/.test(c.value.trim()) : c.value.replace(/\D/g, '').length >= 8;
    chk(okC, c, way === 'chat' ? 'Please Enter a Valid Email Address.' : 'Please Enter a Valid Phone Number.');
    if (bad.length) return err(bad[0][1], bad[0][0]);
    err();
    q('[data-ref]').textContent = '#IH-' + (48000 + Math.floor(Math.random() * 1999));
    q('[data-who-done]').textContent = topic.dataset.who;
    q('[data-done-how]').textContent = { chat: 'is joining your live chat now.', wa: 'will message you on WhatsApp in a few seconds.', call: 'will call you back in a few seconds.' }[way];
    q('[data-done-go]').firstChild.textContent = { chat: 'Open Live Chat ', wa: 'Open WhatsApp ', call: 'Back to Top ' }[way];
    show(4);
  });
  q('.ns-restart').addEventListener('click', () => {
    f.reset(); topic = null; q('[name="msg"]').dataset.auto = '';
    qa('.ns-opt').forEach((o) => { o.classList.remove('is-on', 'is-bad'); o.setAttribute('aria-checked', false); });
    qa('input, textarea').forEach((i) => i.classList.remove('is-bad'));
    qa('.ns-way')[0].click(); err(); show(1);
  });
  // done screen: chat opens the chat window with their message ready; WhatsApp waits for the business number
  q('[data-done-go]').addEventListener('click', (e) => {
    e.preventDefault();
    if (way === 'chat') openChat(q('[name="msg"]').value.trim());
    else if (way === 'call') window.scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' });
  });

  // hero entrance
  if (!RM()) {
    gsap.fromTo('.ns-hero-copy > *', { y: 26, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity' });
    gsap.fromTo('#nsForm', { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, delay: 0.2, ease: 'power3.out', clearProps: 'transform,opacity' });
  }

  /* =========================================================
     2 · WHAT WE COVER — reveals
     ========================================================= */
  const rise = (els, trigger, y = 30) => gsap.fromTo(els, { y, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.07, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger, start: 'top 85%' } });
  rise('.ns-cc', '.ns-cover-grid');
  rise('.ns-track', '.ns-track', 20);

  /* =========================================================
     3 · FAQ — answers slide open and closed, one open at a time
     ========================================================= */
  const faqs = $$('.ns-faq details');
  const faqAnims = new Map();
  function setFaq(d, opening) {
    const a = $('.ns-fa', d);
    const from = d.open ? a.getBoundingClientRect().height : 0; // a closed answer is hidden, so it starts from 0
    if (faqAnims.get(d)) faqAnims.get(d).cancel();
    d.classList.toggle('is-open', opening);
    if (opening) d.open = true;
    if (RM()) { if (!opening) d.open = false; return; }
    const to = opening ? a.scrollHeight : 0;
    const an = a.animate([{ height: from + 'px', opacity: opening ? 0 : 1 }, { height: to + 'px', opacity: opening ? 1 : 0 }],
      { duration: 380, easing: 'cubic-bezier(.4,0,.2,1)' });
    faqAnims.set(d, an);
    an.onfinish = () => { faqAnims.delete(d); if (!opening) d.open = false; };
  }
  faqs.forEach((d) => $('summary', d).addEventListener('click', (e) => {
    e.preventDefault();
    const opening = !d.classList.contains('is-open');
    if (opening) faqs.forEach((o) => { if (o !== d && o.classList.contains('is-open')) setFaq(o, false); });
    setFaq(d, opening);
  }));
  rise(faqs, '.ns-faq-list', 18);

  /* =========================================================
     9 · FINAL CTA + FOOTER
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
  gsap.utils.toArray('.ns-cover .sec-head, .ns-faq .sec-head').forEach((el) => {
    gsap.from(el.children, { y: 26, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
  });

  // smooth-scroll in-page links (not CSS scroll-behavior, so ScrollTrigger measures correctly)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
    const id = a.getAttribute('href');
    e.preventDefault();
    if (id === '#') return;
    if (id === '#top') { window.scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' }); return; }
    const el = document.querySelector(id);
    if (!el) return;
    scrollToEl(el, 0);
    history.replaceState(null, '', id);
  });

  fillPrices();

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
}



/* =========================================================
   CONTACT PAGE — ways to reach us (old page: saved-sections/contact-v2-old-page)
   ========================================================= */
if (IH_PAGE === 'contact') {
/* =========================================================
   IndeedHost — Contact page interactions (GSAP 3 + ScrollTrigger)
   Header, currency menu, chat window and footer behave exactly like
   the other pages. Chat and WhatsApp are front-end only until those
   tools are connected; nothing is sent anywhere yet.
   ========================================================= */
(() => {
  gsap.registerPlugin(ScrollTrigger);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => reduceMotion.matches;
  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const hdrH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 0;
  // scroll with a GSAP tween (ScrollTrigger.refresh() cancels native smooth scrolling)
  function scrollToEl(el, offset = 24, done) {
    const to = Math.max(0, el.getBoundingClientRect().top + scrollY - navEl.offsetHeight - offset);
    if (RM()) { scrollTo(0, to); done && done(); return; }
    const o = { y: scrollY };
    gsap.to(o, { y: to, duration: Math.min(1.4, 0.5 + Math.abs(to - scrollY) / 6000), ease: 'power3.inOut', onUpdate: () => scrollTo(0, o.y), onComplete: done });
  }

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
  }));

  /* =========================================================
     CHAT WINDOW — stand-in until the live chat tool is connected
     ========================================================= */
  const cw = $('#spChat'), cwBody = $('.sp-cw-body', cw), cwIn = $('#spCwIn');
  function openChat(prefill = '') {
    if (cw.hidden) {
      cw.hidden = false;
      if (!RM()) gsap.fromTo(cw, { y: 30, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(1.6)', clearProps: 'transform,opacity' });
    }
    if (prefill) cwIn.value = prefill;
    cwIn.focus({ preventScroll: true });
  }
  const closeChat = () => {
    if (RM()) { cw.hidden = true; return; }
    gsap.to(cw, { y: 20, opacity: 0, duration: 0.2, onComplete: () => { cw.hidden = true; gsap.set(cw, { clearProps: 'transform,opacity' }); } });
  };
  $('.sp-cw-x', cw).addEventListener('click', closeChat);
  cw.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeChat(); });
  const addMsg = (cls, text) => {
    const p = document.createElement('p');
    p.className = 'sp-cd-msg ' + cls;
    if (cls === 'typing') p.innerHTML = '<i></i><i></i><i></i>'; else p.textContent = text;
    cwBody.appendChild(p);
    cwBody.scrollTop = cwBody.scrollHeight;
    if (!RM()) gsap.fromTo(p, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3 });
    return p;
  };
  let replied = false;
  $('.sp-cw-form', cw).addEventListener('submit', (e) => {
    e.preventDefault();
    const v = cwIn.value.trim();
    if (!v) return;
    addMsg('me', v);
    cwIn.value = '';
    if (replied) return;
    replied = true;
    const t = addMsg('typing');
    setTimeout(() => { t.remove(); addMsg('them', "Thanks! I'm looking at this now — I'll reply right here in a few seconds. You can keep browsing; this chat stays open."); }, RM() ? 0 : 1400);
  });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-chat]');
    if (!a) return;
    e.preventDefault();
    openChat(a.dataset.chatQ || '');
  });


  /* =========================================================
     1 · HERO — ways to reach us
     ========================================================= */
  if (!RM()) {
    gsap.fromTo('.nc-hero-in > *', { y: 26, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.07, duration: 0.7, ease: 'power3.out', delay: 0.1, clearProps: 'transform,opacity' });
    gsap.fromTo('.nc-ch', { y: 40, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.7, ease: 'power3.out', delay: 0.3, clearProps: 'transform,opacity' });
  }
  // copy a number or email; the label (hidden inside the cards) says "Copied" for a moment
  $$('.nc-copy').forEach((b) => b.addEventListener('click', () => {
    const label = $('span', b), was = label.textContent;
    const done = () => {
      b.classList.add('is-done'); label.textContent = 'Copied';
      clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove('is-done'); label.textContent = was; }, 1600);
    };
    (navigator.clipboard ? navigator.clipboard.writeText(b.dataset.copy) : Promise.reject()).then(done, done);
  }));

  /* =========================================================
     2 · NEW HERE OR ALREADY WITH US  3 · OUR OFFICES — reveals
     ========================================================= */
  const rise = (els, trigger, y = 34) => gsap.fromTo(els, { y, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger, start: 'top 85%' } });
  rise('.nc-path', '.nc-path-grid');
  rise('.nc-of', '.nc-of-grid');

  /* =========================================================
     FOOTER
     ========================================================= */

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
  gsap.utils.toArray('.nc-paths .sec-head, .nc-offices .sec-head').forEach((el) => {
    gsap.from(el.children, { y: 26, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
  });

  // smooth-scroll in-page links (not CSS scroll-behavior, so ScrollTrigger measures correctly)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
    const id = a.getAttribute('href');
    e.preventDefault();
    if (id === '#') return;
    if (id === '#top') { window.scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' }); return; }
    const el = document.querySelector(id);
    if (!el) return;
    scrollToEl(el, 0);
    history.replaceState(null, '', id);
  });

  fillPrices();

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
}

/* =========================================================
   BLOG PAGE — search, category tabs, posts grid
   ========================================================= */
if (IH_PAGE === 'blog') {
/* =========================================================
   IndeedHost — Blog page interactions (GSAP 3 + ScrollTrigger)
   Header, currency menu and footer behave exactly like the other
   pages. Posts are sample content; the newsletter sends nothing yet.
   ========================================================= */
(() => {
  gsap.registerPlugin(ScrollTrigger);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => reduceMotion.matches;
  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const hdrH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 0;
  // scroll with a GSAP tween (ScrollTrigger.refresh() cancels native smooth scrolling)
  function scrollToEl(el, offset = 24, done) {
    const to = Math.max(0, el.getBoundingClientRect().top + scrollY - navEl.offsetHeight - offset);
    if (RM()) { scrollTo(0, to); done && done(); return; }
    const o = { y: scrollY };
    gsap.to(o, { y: to, duration: Math.min(1.4, 0.5 + Math.abs(to - scrollY) / 6000), ease: 'power3.inOut', onUpdate: () => scrollTo(0, o.y), onComplete: done });
  }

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
  }));

  /* =========================================================
     1 · HERO + SEARCH
     ========================================================= */
  if (!RM()) gsap.fromTo('.nb-hero-in > *', { y: 26, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.07, duration: 0.7, ease: 'power3.out', delay: 0.1, clearProps: 'transform,opacity' });

  /* =========================================================
     2 · CATEGORY TABS + POSTS — search, tabs and pages work together
     ========================================================= */
  const cards = $$('.nb-grid .bl-card'), tabs = $$('.nb-tab'), input = $('#nbQ'), clear = $('.nb-clear');
  const pagesBar = $('.nb-pages'), pager = $('.nb-pager'), empty = $('.nb-empty'), count = $('.nb-count');
  const grid = $('.nb-grid'), tabsEl = $('.nb-tabs'), tabsWrap = $('.nb-tabs-wrap'), ind = $('.nb-ind');
  const PAGE = 9;   // posts per page
  let cat = 'all', page = 1;
  const ARR_L = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  const ARR_R = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  // page numbers to show: all when there are 7 or fewer, otherwise 1 … around the current page … last
  function pageList(cur, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const lo = Math.max(2, Math.min(cur - 1, total - 4)), hi = Math.min(total - 1, Math.max(cur + 1, 5));
    const list = [1];
    if (lo > 2) list.push('…');
    for (let n = lo; n <= hi; n++) list.push(n);
    if (hi < total - 1) list.push('…');
    list.push(total);
    return list;
  }
  const words = () => input.value.toLowerCase().split(/\s+/).filter(Boolean);
  const match = (c, ws) => ws.every((w) => c.dataset.text.includes(w));

  function render(animateFrom = 0, slide = true) {
    const ws = words();
    const found = cards.filter((c) => match(c, ws));                         // search only
    const hits = found.filter((c) => cat === 'all' || c.dataset.cat === cat); // search + tab
    const pages = Math.max(1, Math.ceil(hits.length / PAGE));
    page = Math.min(Math.max(1, page), pages);
    const from = (page - 1) * PAGE, show = hits.slice(from, from + PAGE);
    cards.forEach((c) => (c.hidden = !show.includes(c)));
    // tab counts follow the search, so categories with no match fade out
    tabs.forEach((t) => {
      const n = t.dataset.cat === 'all' ? found.length : found.filter((c) => c.dataset.cat === t.dataset.cat).length;
      $('em', t).textContent = n;
      t.classList.toggle('is-none', n === 0);
    });
    moveInd(slide);   // tab widths change with the counts
    empty.hidden = hits.length > 0;
    $('[data-empty-q]', empty).textContent = input.value.trim() ? '“' + input.value.trim() + '”' : 'this category';
    pagesBar.hidden = !hits.length;
    pagesBar.classList.toggle('is-single', pages === 1);
    pager.hidden = pages === 1;
    pager.innerHTML = pages === 1 ? '' :
      `<button type="button" class="nb-pg is-prev" data-pg="${page - 1}" aria-label="Previous page"${page === 1 ? ' disabled' : ''}>${ARR_L}Previous</button>` +
      pageList(page, pages).map((n) => n === '…' ? '<span class="nb-gap" aria-hidden="true">…</span>'
        : `<button type="button" class="nb-pg${n === page ? ' is-on' : ''}" data-pg="${n}" aria-label="Page ${n}"${n === page ? ' aria-current="page"' : ''}>${n}</button>`).join('') +
      `<button type="button" class="nb-pg is-next" data-pg="${page + 1}" aria-label="Next page"${page === pages ? ' disabled' : ''}>Next${ARR_R}</button>`;
    const range = show.length === 1 ? `${from + 1}` : `${from + 1}–${from + show.length}`;
    count.innerHTML = hits.length ? `Showing <b>${range}</b> of <b>${hits.length}</b> ${hits.length === 1 ? 'Post' : 'Posts'}` : '';
    clear.hidden = !input.value;
    // a Popular tag stays highlighted while its search is the one showing
    const qv = input.value.trim().toLowerCase();
    $$('.nb-pop button').forEach((p) => { const on = qv === p.dataset.q.toLowerCase(); p.classList.toggle('is-on', on); p.setAttribute('aria-pressed', on); });
    if (!RM()) gsap.fromTo(show.slice(animateFrom), { y: 16, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.05, duration: 0.45, ease: 'power3.out', overwrite: true, clearProps: 'transform,opacity' });
  }
  /* ---------- the gradient highlight slides to the selected tab ---------- */
  function moveInd(slide = true) {
    const tr = $('.nb-tab.is-on').getBoundingClientRect(), pr = tabsEl.getBoundingClientRect();   // exact, not rounded
    const to = { left: tr.left - pr.left + tabsEl.scrollLeft, top: tr.top - pr.top + tabsEl.scrollTop, width: tr.width, height: tr.height, autoRound: false };
    if (!slide || RM()) gsap.set(ind, to);
    else gsap.to(ind, Object.assign({ duration: 0.5, ease: 'power3.out', overwrite: true }, to));
  }
  /* ---------- tab scroller: arrows + edge fades only when the tabs don't fit ---------- */
  function edges() {
    const max = tabsEl.scrollWidth - tabsEl.clientWidth;
    tabsWrap.classList.toggle('can-l', tabsEl.scrollLeft > 2);
    tabsWrap.classList.toggle('can-r', tabsEl.scrollLeft < max - 2);
  }
  const centerTab = (t) => {
    if (tabsEl.scrollWidth <= tabsEl.clientWidth) return;
    tabsEl.scrollTo({ left: t.offsetLeft - (tabsEl.clientWidth - t.offsetWidth) / 2, behavior: RM() ? 'auto' : 'smooth' });
  };
  $$('.nb-arr').forEach((b) => b.addEventListener('click', () => {
    tabsEl.scrollBy({ left: (b.classList.contains('is-l') ? -1 : 1) * tabsEl.clientWidth * 0.6, behavior: RM() ? 'auto' : 'smooth' });
  }));
  tabsEl.addEventListener('scroll', edges, { passive: true });
  new ResizeObserver(() => { edges(); moveInd(false); }).observe(tabsEl);
  if (document.fonts) document.fonts.ready.then(() => { edges(); moveInd(false); });

  /* ---------- switching category or page: cards fade out, the grid eases to its new height, new cards rise in ---------- */
  function setCat(k) {
    cat = k; page = 1;
    tabs.forEach((t) => { const on = t.dataset.cat === k; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
    moveInd();
    centerTab($('.nb-tab.is-on'));
    swap();
  }
  function goPage(n) {
    page = n;
    toPosts();
    swap();
  }
  function swap() {
    const out = cards.filter((c) => !c.hidden);
    if (RM() || !out.length) { render(); return; }
    gsap.to(out, {
      opacity: 0, y: 10, duration: 0.18, ease: 'power1.in', overwrite: true,
      onComplete: () => {
        gsap.set(out, { clearProps: 'transform,opacity' });
        const h0 = grid.offsetHeight;
        gsap.killTweensOf(grid, 'height'); gsap.set(grid, { clearProps: 'height,overflow' });   // never measure a leftover height
        render();
        const h1 = grid.offsetHeight;
        if (Math.abs(h1 - h0) > 2) gsap.fromTo(grid, { height: h0, overflow: 'hidden' }, { height: h1, duration: 0.45, ease: 'power3.inOut', overwrite: true, clearProps: 'height,overflow' });
      },
    });
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => { if (!t.classList.contains('is-on')) setCat(t.dataset.cat); });
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      n.focus(); setCat(n.dataset.cat);
    });
  });
  const toPosts = () => scrollToEl($('#posts'), -40);
  input.addEventListener('input', () => { page = 1; render(); });
  $('.nb-search').addEventListener('submit', (e) => { e.preventDefault(); toPosts(); });
  clear.addEventListener('click', () => { input.value = ''; page = 1; render(); input.focus(); });
  // Popular tag: search for it and select its category tab
  $$('.nb-pop button').forEach((b) => b.addEventListener('click', () => { input.value = b.dataset.q; setCat(b.dataset.cat || 'all'); toPosts(); }));
  $('.nb-reset').addEventListener('click', () => { input.value = ''; setCat('all'); });
  pager.addEventListener('click', (e) => {
    const b = e.target.closest('.nb-pg');
    if (!b || b.disabled || b.classList.contains('is-on')) return;
    goPage(+b.dataset.pg);
  });
  // blog.html?cat=hosting opens straight on that tab (used by the post page's breadcrumb)
  const startCat = new URLSearchParams(location.search).get('cat');
  if (startCat && startCat !== 'all' && tabs.some((t) => t.dataset.cat === startCat)) {
    cat = startCat;
    tabs.forEach((t) => { const on = t.dataset.cat === cat; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
  }
  render(cards.length, false);   // first paint: no animation, the scroll reveal below handles it
  edges();

  const rise = (els, trigger, y = 30) => gsap.fromTo(els, { y, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger, start: 'top 85%' } });
  if (!RM()) {
    rise('.nb-tabs-wrap', '.nb-bar', 16);
    rise(cards.filter((c) => !c.hidden), '.nb-grid');
    rise('.nl-card', '.nl');
  }

  /* =========================================================
     3 · NEWSLETTER — same messages as the homepage; nothing is sent yet
     ========================================================= */
  const nlForm = $('#nlForm'), nlMsg = $('[data-nl-msg]');
  nlForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test($('#nlEmail').value.trim());
    nlForm.classList.toggle('err', !ok);
    nlMsg.hidden = false;
    // no email service is connected yet — nothing is sent or stored
    nlMsg.textContent = ok ? "Thanks! You're on the list — look out for our next email." : 'Please enter a valid email address.';
    if (ok) { nlForm.reset(); if (!RM()) gsap.fromTo(nlMsg, { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35 }); }
  });
  $('#nlEmail').addEventListener('input', () => { nlForm.classList.remove('err'); nlMsg.hidden = true; });

  /* =========================================================
     FOOTER
     ========================================================= */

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

  // smooth-scroll in-page links (not CSS scroll-behavior, so ScrollTrigger measures correctly)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
    const id = a.getAttribute('href');
    e.preventDefault();
    if (id === '#') return;
    if (id === '#top') { window.scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' }); return; }
    const el = document.querySelector(id);
    if (!el) return;
    scrollToEl(el, 0);
    history.replaceState(null, '', id);
  });

  fillPrices();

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
}

/* =========================================================
   BLOG POST PAGE — single article
   ========================================================= */
if (IH_PAGE === 'post') {
/* =========================================================
   IndeedHost — Blog post page interactions (GSAP 3 + ScrollTrigger)
   Header, currency menu and footer behave exactly like the other
   pages. The article is sample content; the newsletter sends nothing yet.
   ========================================================= */
(() => {
  gsap.registerPlugin(ScrollTrigger);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => reduceMotion.matches;
  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const hdrH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 0;
  // scroll with a GSAP tween (ScrollTrigger.refresh() cancels native smooth scrolling)
  function scrollToEl(el, offset = 24, done) {
    const to = Math.max(0, el.getBoundingClientRect().top + scrollY - navEl.offsetHeight - offset);
    if (RM()) { scrollTo(0, to); done && done(); return; }
    const o = { y: scrollY };
    gsap.to(o, { y: to, duration: Math.min(1.4, 0.5 + Math.abs(to - scrollY) / 6000), ease: 'power3.inOut', onUpdate: () => scrollTo(0, o.y), onComplete: done });
  }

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
  }));

  /* =========================================================
     1 · HERO — breadcrumb, title, author, cover image
     ========================================================= */
  if (!RM()) {
    gsap.fromTo('.np-hero-copy > *', { y: 26, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.7, ease: 'power3.out', delay: 0.1, clearProps: 'transform,opacity' });
    gsap.fromTo('.np-cover', { y: 30, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.9, ease: 'power3.out', delay: 0.2, clearProps: 'transform,opacity' });
  }

  /* =========================================================
     2 · ARTICLE — share buttons (links are built from this page's address)
     ========================================================= */
  const pageUrl = encodeURIComponent(location.href), pageTitle = encodeURIComponent(document.querySelector('.np-title').textContent.trim());
  const SHARE = {
    x: `https://twitter.com/intent/tweet?url=${pageUrl}&text=${pageTitle}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${pageUrl}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${pageUrl}`,
  };
  $$('[data-share]').forEach((a) => { a.href = SHARE[a.dataset.share]; a.target = '_blank'; a.rel = 'noopener'; });
  const copyBtn = $('.np-copy');
  copyBtn.addEventListener('click', () => {
    const done = () => {
      copyBtn.classList.add('is-done'); copyBtn.setAttribute('aria-label', 'Link copied');
      clearTimeout(copyBtn._t); copyBtn._t = setTimeout(() => { copyBtn.classList.remove('is-done'); copyBtn.setAttribute('aria-label', 'Copy link'); }, 1600);
    };
    (navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject()).then(done, done);
  });

  const rise = (els, trigger, y = 30, start = 'top 85%') => gsap.fromTo(els, { y, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger, start } });
  if (!RM()) {
    $$('.np-article figure, .np-cta').forEach((el) => rise(el, el, 30, 'top 88%'));
    rise('.np-end > *', '.np-end', 16, 'top 92%');
    rise('.np-more .bl-card', '.np-more .bl-grid');
    rise('.nl-card', '.nl');
  }

  /* =========================================================
     3 · NEWSLETTER — same messages as the homepage; nothing is sent yet
     ========================================================= */
  const nlForm = $('#nlForm'), nlMsg = $('[data-nl-msg]');
  nlForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test($('#nlEmail').value.trim());
    nlForm.classList.toggle('err', !ok);
    nlMsg.hidden = false;
    // no email service is connected yet — nothing is sent or stored
    nlMsg.textContent = ok ? "Thanks! You're on the list — look out for our next email." : 'Please enter a valid email address.';
    if (ok) { nlForm.reset(); if (!RM()) gsap.fromTo(nlMsg, { y: 6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35 }); }
  });
  $('#nlEmail').addEventListener('input', () => { nlForm.classList.remove('err'); nlMsg.hidden = true; });

  /* =========================================================
     FOOTER
     ========================================================= */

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
  gsap.utils.toArray('.np-more .bl-head').forEach((el) => {
    gsap.from(el.children, { y: 26, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
  });

  // smooth-scroll in-page links (not CSS scroll-behavior, so ScrollTrigger measures correctly)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
    const id = a.getAttribute('href');
    e.preventDefault();
    if (id === '#') return;
    if (id === '#top') { window.scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' }); return; }
    const el = document.querySelector(id);
    if (!el) return;
    scrollToEl(el, 0);
    history.replaceState(null, '', id);
  });

  fillPrices();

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
}

/* =========================================================
   FAQ PAGE — help center: search, categories, accordion
   ========================================================= */
if (IH_PAGE === 'faq') {
/* =========================================================
   IndeedHost — FAQ page interactions (GSAP 3 + ScrollTrigger)
   Header, currency menu and footer behave exactly like the other
   pages. Answers repeat what the other pages say.
   ========================================================= */
(() => {
  gsap.registerPlugin(ScrollTrigger);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => reduceMotion.matches;
  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const hdrH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 0;
  // scroll with a GSAP tween (ScrollTrigger.refresh() cancels native smooth scrolling)
  function scrollToEl(el, offset = 24, done) {
    const to = Math.max(0, el.getBoundingClientRect().top + scrollY - navEl.offsetHeight - offset);
    if (RM()) { scrollTo(0, to); done && done(); return; }
    const o = { y: scrollY };
    gsap.to(o, { y: to, duration: Math.min(1.4, 0.5 + Math.abs(to - scrollY) / 6000), ease: 'power3.inOut', onUpdate: () => scrollTo(0, o.y), onComplete: done });
  }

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
  }));

  /* =========================================================
     1 · HERO + SEARCH
     ========================================================= */
  if (!RM()) gsap.fromTo('.nf-hero-in > *', { y: 26, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.07, duration: 0.7, ease: 'power3.out', delay: 0.1, clearProps: 'transform,opacity' });

  /* =========================================================
     2 · CATEGORIES + QUESTIONS — search and categories work together,
         one answer open at a time
     ========================================================= */
  const cats = $$('.nf-cat'), catsEl = $('.nf-cats'), ind = $('.nf-ind');
  const groups = $$('.nf-group'), items = $$('.nf-item'), list = $('.nf-list');
  const input = $('#nfQ'), clear = $('.nf-clear'), status = $('.nf-status'), empty = $('.nf-empty');
  let cat = cats[1].dataset.cat;   // opens on the first real category, not "All"
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const words = () => input.value.toLowerCase().split(/\s+/).filter(Boolean);
  items.forEach((it) => { const q = $('.nf-q-t', it); it._q = q.textContent; it._text = (q.textContent + ' ' + $('.nf-a-in', it).textContent).toLowerCase(); });

  /* ---------- accordion: smooth height, one open at a time ---------- */
  function setOpen(it, open, animate = true) {
    const btn = $('.nf-q', it), a = $('.nf-a', it);
    if (open === it.classList.contains('is-open')) return;
    it.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open);
    if (open) {
      a.hidden = false;
      if (animate && !RM()) gsap.fromTo(a, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: 0.45, ease: 'power3.out', overwrite: true, clearProps: 'height,opacity' });
    } else if (animate && !RM()) {
      gsap.to(a, { height: 0, opacity: 0, duration: 0.3, ease: 'power2.inOut', overwrite: true, onComplete: () => { a.hidden = true; gsap.set(a, { clearProps: 'height,opacity' }); } });
    } else a.hidden = true;
  }
  items.forEach((it) => $('.nf-q', it).addEventListener('click', () => {
    const open = !it.classList.contains('is-open');
    if (open) items.forEach((o) => o !== it && setOpen(o, false));
    setOpen(it, open);
  }));

  /* ---------- sliding highlight behind the selected category ---------- */
  function moveInd(slide = true) {
    const r = $('.nf-cat.is-on').getBoundingClientRect(), p = catsEl.getBoundingClientRect();
    const to = { top: r.top - p.top, height: r.height, autoRound: false };
    if (!slide || RM()) gsap.set(ind, to);
    else gsap.to(ind, Object.assign({ duration: 0.45, ease: 'power3.out', overwrite: true }, to));
  }
  new ResizeObserver(() => moveInd(false)).observe(catsEl);

  function render(animate = true) {
    const ws = words(), q = input.value.trim();
    const hit = (it) => ws.every((w) => it._text.includes(w));
    // question text with the search words highlighted
    const re = ws.length ? new RegExp('(' + ws.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi') : null;
    items.forEach((it) => { $('.nf-q-t', it).innerHTML = re ? esc(it._q).replace(re, '<mark>$1</mark>') : esc(it._q); });
    let shown = 0;
    groups.forEach((g) => {
      const gi = $$('.nf-item', g), n = gi.filter(hit).length;
      gi.forEach((it) => { it.hidden = !hit(it); if (it.hidden) setOpen(it, false, false); });
      g.hidden = !(n && (cat === 'all' || g.dataset.cat === cat));
      if (!g.hidden) shown += n;
      const c = $(`.nf-cat[data-cat="${g.dataset.cat}"]`);
      $('em', c).textContent = n; c.classList.toggle('is-none', n === 0);
    });
    const total = items.filter(hit).length, all = $('.nf-cat[data-cat="all"]');
    $('em', all).textContent = total; all.classList.toggle('is-none', total === 0);
    status.hidden = !q || !shown;
    status.innerHTML = `<b>${shown}</b> ${shown === 1 ? 'answer' : 'answers'} for <b>“${esc(q)}”</b>`;
    empty.hidden = shown > 0;
    $('[data-empty-q]', empty).textContent = q ? '“' + q + '”' : 'this category';
    clear.hidden = !input.value;
    $$('.nf-pop button').forEach((b) => { const on = q.toLowerCase() === b.dataset.q.toLowerCase(); b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    moveInd(animate);
  }

  function select(k, { fade = true, hash = true, slide = true } = {}) {
    cat = k;
    items.forEach((it) => setOpen(it, false, false));   // a new category starts with every answer closed
    cats.forEach((c) => { const on = c.dataset.cat === k; c.classList.toggle('is-on', on); c.setAttribute('aria-selected', on); c.tabIndex = on ? 0 : -1; });
    if (hash) history.replaceState(null, '', k === 'all' ? location.pathname + location.search : '#' + k);
    // drop any height left by an earlier switch, so the list is never stuck clipped
    const freeHeight = () => { gsap.killTweensOf(list, 'height'); gsap.set(list, { clearProps: 'height,overflow' }); };
    if (!fade || RM()) { freeHeight(); render(slide); return; }
    moveInd();
    // 'auto' only replaces the opacity/position tweens, never the height one
    gsap.to(list, {
      opacity: 0, y: 10, duration: 0.16, ease: 'power1.in', overwrite: 'auto',
      onComplete: () => {
        const h0 = list.offsetHeight;
        freeHeight();
        render();
        const h1 = list.offsetHeight;
        gsap.fromTo(list, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform,opacity' });
        if (Math.abs(h1 - h0) > 2) gsap.fromTo(list, { height: h0, overflow: 'hidden' }, { height: h1, duration: 0.4, ease: 'power3.inOut', clearProps: 'height,overflow' });
      },
    });
  }
  cats.forEach((c, i) => {
    c.addEventListener('click', () => { if (!c.classList.contains('is-on')) select(c.dataset.cat); });
    c.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const n = cats[(i + (e.key === 'ArrowDown' ? 1 : -1) + cats.length) % cats.length];
      n.focus(); select(n.dataset.cat);
    });
  });

  const toList = () => scrollToEl($('#questions'), -40);
  // typing searches every category, so the "All Questions" view takes over
  input.addEventListener('input', () => { if (input.value.trim() && cat !== 'all') select('all', { fade: false }); else render(); });
  $('.nf-search').addEventListener('submit', (e) => { e.preventDefault(); toList(); });
  clear.addEventListener('click', () => { input.value = ''; render(); input.focus(); });
  $$('.nf-pop button').forEach((b) => b.addEventListener('click', () => { input.value = b.dataset.q; select('all', { fade: false }); render(); toList(); }));
  $('.nf-reset').addEventListener('click', () => { input.value = ''; select('all'); });
  // press / anywhere to jump to the search box
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.metaKey || e.ctrlKey || /^(input|textarea|select)$/i.test(document.activeElement.tagName)) return;
    e.preventDefault(); input.focus({ preventScroll: true }); scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' });
  });

  // faq.html#billing opens on that category
  const startCat = location.hash.slice(1);
  select(cats.some((c) => c.dataset.cat === startCat) ? startCat : cat, { fade: false, hash: false, slide: false });
  if (startCat && cats.some((c) => c.dataset.cat === startCat)) requestAnimationFrame(() => toList());
  if (document.fonts) document.fonts.ready.then(() => moveInd(false));
  // a link to faq.html#domains from this same page switches category too
  addEventListener('hashchange', () => {
    const k = location.hash.slice(1);
    if (k !== cat && cats.some((c) => c.dataset.cat === k)) { select(k, { hash: false }); toList(); }
  });

  if (!RM()) {
    gsap.fromTo('.nf-side > *', { y: 24, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.nf-grid', start: 'top 85%' } });
    gsap.fromTo('.nf-list', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', delay: 0.1, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.nf-grid', start: 'top 85%' } });
  }

  /* =========================================================
     FOOTER
     ========================================================= */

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

  // smooth-scroll in-page links (not CSS scroll-behavior, so ScrollTrigger measures correctly)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
    const id = a.getAttribute('href');
    e.preventDefault();
    if (id === '#') return;
    if (id === '#top') { window.scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' }); return; }
    const el = document.querySelector(id);
    if (!el) return;
    scrollToEl(el, 0);
    history.replaceState(null, '', id);
  });

  fillPrices();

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
}

/* =========================================================
   LEGAL PAGES — terms, privacy, refund, cookies
   ========================================================= */
if (IH_PAGE === 'legal') {
/* =========================================================
   IndeedHost — Legal page interactions (GSAP 3 + ScrollTrigger)
   Header, currency menu and footer behave exactly like the other
   pages. Policy text is a sample for the client's lawyer to check.
   ========================================================= */
(() => {
  gsap.registerPlugin(ScrollTrigger);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => reduceMotion.matches;
  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const hdrH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 0;
  // scroll with a GSAP tween (ScrollTrigger.refresh() cancels native smooth scrolling)
  function scrollToEl(el, offset = 24, done) {
    const to = Math.max(0, el.getBoundingClientRect().top + scrollY - navEl.offsetHeight - offset);
    if (RM()) { scrollTo(0, to); done && done(); return; }
    const o = { y: scrollY };
    gsap.to(o, { y: to, duration: Math.min(1.4, 0.5 + Math.abs(to - scrollY) / 6000), ease: 'power3.inOut', onUpdate: () => scrollTo(0, o.y), onComplete: done });
  }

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
  }));

  /* =========================================================
     LEGAL PAGE — contents list that follows the reading
     ========================================================= */

  // hero entrance
  if (!RM()) gsap.fromTo('.lg-hero-in > *', { y: 26, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.07, duration: 0.7, ease: 'power3.out', delay: 0.1, clearProps: 'transform,opacity' });

  const doc = $('.lg-doc'), toc = $('.lg-toc'), ind = $('.lg-ind');
  const links = $$('.lg-toc a');
  const secs = links.map((a) => document.getElementById(a.getAttribute('href').slice(1)));
  const bar = $('.lg-prog i'), pct = $('.lg-toc-head span');
  let active = -1, lock = false;

  function moveInd(i, animate = true) {
    const a = links[i];
    if (!a) return;
    const v = { top: a.offsetTop, height: a.offsetHeight };
    if (!animate || RM()) gsap.set(ind, v);
    else gsap.to(ind, { ...v, duration: 0.4, ease: 'power3.out', overwrite: true });
  }
  function setActive(i, animate = true) {
    if (i === active) return;
    active = i;
    links.forEach((a, k) => { a.classList.toggle('is-on', k === i); if (k === i) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
    moveInd(i, animate);
    // keep the active link visible inside the list when the list scrolls
    const a = links[i], top = a.offsetTop, bottom = top + a.offsetHeight;
    if (top < toc.scrollTop + 8) toc.scrollTo({ top: top - 8, behavior: animate && !RM() ? 'smooth' : 'auto' });
    else if (bottom > toc.scrollTop + toc.clientHeight - 8) toc.scrollTo({ top: bottom - toc.clientHeight + 8, behavior: animate && !RM() ? 'smooth' : 'auto' });
  }
  function update(animate = true) {
    const line = hdrH() + 140;
    let i = 0;
    secs.forEach((s, k) => { if (s.getBoundingClientRect().top <= line) i = k; });
    // the last short sections can't reach the line: once the end of the text is on screen, follow the bottom
    const r = doc.getBoundingClientRect();
    if (r.bottom <= innerHeight - 40) i = secs.length - 1;
    if (!lock) setActive(i, animate);
    const p = Math.min(1, Math.max(0, (hdrH() + 140 - r.top) / Math.max(1, r.height - innerHeight + hdrH() + 180)));
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
    pct.textContent = Math.round(p * 100) + '% Read';
  }
  let ticking = false;
  addEventListener('scroll', () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; update(); }); }, { passive: true });
  addEventListener('resize', () => { moveInd(active, false); update(false); });

  // clicking a contents link: glide to the section, highlight it straight away
  links.forEach((a, i) => a.addEventListener('click', (e) => {
    e.preventDefault();
    setActive(i);
    lock = true;
    scrollToEl(secs[i], 28, () => { lock = false; update(); });
    history.replaceState(null, '', '#' + secs[i].id);
  }));

  // opened with #section in the address: start there
  const start = secs.findIndex((s) => '#' + s.id === location.hash);
  if (start > 0) {
    addEventListener('load', () => { scrollTo(0, Math.max(0, secs[start].getBoundingClientRect().top + scrollY - navEl.offsetHeight - 28)); update(false); });
  }
  update(false);
  setActive(Math.max(0, active), false);
  if (document.fonts) document.fonts.ready.then(() => { moveInd(active, false); update(false); });

  // reveals
  if (!RM()) {
    gsap.fromTo('.lg-side', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.lg-grid', start: 'top 85%' } });
    gsap.fromTo('.lg-doc', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', delay: 0.08, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.lg-grid', start: 'top 85%' } });
    gsap.fromTo('.lg-pcard', { y: 34, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.09, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.lg-cards', start: 'top 85%' } });
  }

  /* =========================================================
     FOOTER
     ========================================================= */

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
  gsap.utils.toArray('.lg-more .bl-head').forEach((el) => {
    gsap.from(el.children, { y: 26, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
  });

  // smooth-scroll in-page links (not CSS scroll-behavior, so ScrollTrigger measures correctly)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
    const id = a.getAttribute('href');
    e.preventDefault();
    if (id === '#') return;
    if (id === '#top') { window.scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' }); return; }
    const el = document.querySelector(id);
    if (!el) return;
    scrollToEl(el, 0);
    history.replaceState(null, '', id);
  });

  fillPrices();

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
}

/* =========================================================
   CUSTOMER STORIES — videos, filterable review wall
   ========================================================= */
if (IH_PAGE === 'stories') {
/* =========================================================
   IndeedHost — Customer Stories interactions (GSAP 3 + ScrollTrigger)
   Header, currency menu and footer behave exactly like the other
   pages. Reviews and videos are sample content.
   ========================================================= */
(() => {
  gsap.registerPlugin(ScrollTrigger);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => reduceMotion.matches;
  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const hdrH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 0;
  // scroll with a GSAP tween (ScrollTrigger.refresh() cancels native smooth scrolling)
  function scrollToEl(el, offset = 24, done) {
    const to = Math.max(0, el.getBoundingClientRect().top + scrollY - navEl.offsetHeight - offset);
    if (RM()) { scrollTo(0, to); done && done(); return; }
    const o = { y: scrollY };
    gsap.to(o, { y: to, duration: Math.min(1.4, 0.5 + Math.abs(to - scrollY) / 6000), ease: 'power3.inOut', onUpdate: () => scrollTo(0, o.y), onComplete: done });
  }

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
  }));

  /* =========================================================
     CUSTOMER STORIES — video popup, filter tabs, reveals
     ========================================================= */

  if (!RM()) gsap.fromTo('.cs-hero-in > *', { y: 26, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.07, duration: 0.7, ease: 'power3.out', delay: 0.1, clearProps: 'transform,opacity' });

  // ---------- video stories: one popup, filled from the card that was played ----------
  const tmModal = $('#tmModal');
  let tmByPointer = false;
  $$('.tm-play').forEach((b) => {
    b.addEventListener('pointerdown', () => (tmByPointer = true));
    b.addEventListener('click', () => {
      $('#tmModalTitle').textContent = b.dataset.name;
      $('.tmm-head small').textContent = b.dataset.role + ' · Customer Story';
      $('.tm-frame').style.setProperty('--poster', `url('${b.dataset.poster}')`);
      tmModal.showModal();
      if (!RM()) gsap.fromTo('.tm-modal-box', { y: 24, scale: 0.96, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.35, ease: 'power3.out' });
    });
  });
  $('.tm-close').addEventListener('click', () => tmModal.close());
  tmModal.addEventListener('click', (e) => { if (e.target === tmModal) tmModal.close(); });
  tmModal.addEventListener('close', () => { if (tmByPointer) document.activeElement.blur(); tmByPointer = false; });

  // ---------- review wall: filter tabs with a sliding highlight ----------
  const tabsEl = $('.cs-tabs'), ind = $('.cs-ind'), grid = $('.cs-grid');
  const tabs = $$('.cs-tab'), cards = $$('.cs-grid > .tm');
  const status = $('.cs-status');
  const label = (k) => (k === 'all' ? '' : ' about ' + tabs.find((t) => t.dataset.cat === k).querySelector('span').textContent);
  let cat = 'all';

  function moveInd(animate = true) {
    const on = tabs.find((t) => t.dataset.cat === cat);
    const p = tabsEl.getBoundingClientRect(), r = on.getBoundingClientRect();
    const v = { x: r.left - p.left, y: r.top - p.top, width: r.width, height: r.height };
    if (!animate || RM()) gsap.set(ind, v);
    else gsap.to(ind, { ...v, duration: 0.45, ease: 'power3.inOut', overwrite: true, autoRound: false });
  }
  // masonry in reading order: the shown cards are dealt left to right into three columns
  const cols = $$('.cs-col');
  function render() {
    let n = 0;
    cards.forEach((c) => {
      const show = cat === 'all' || c.dataset.cats.split(' ').includes(cat);
      c.hidden = !show;
      if (show) cols[n++ % cols.length].appendChild(c); else grid.appendChild(c);
    });
    status.innerHTML = `Showing <b>${n}</b> ${n === 1 ? 'story' : 'stories'}${label(cat)}`;
  }
  function select(k, { fade = true } = {}) {
    if (k === cat && fade) return;
    cat = k;
    tabs.forEach((t) => { const on = t.dataset.cat === k; t.classList.toggle('is-on', on); t.setAttribute('aria-pressed', on); });
    moveInd(fade);
    const freeHeight = () => { gsap.killTweensOf(grid, 'height'); gsap.set(grid, { clearProps: 'height,overflow' }); };
    if (!fade || RM()) { freeHeight(); render(); return; }
    history.replaceState(null, '', k === 'all' ? location.pathname + location.search : '#' + k);
    gsap.to(grid, {
      opacity: 0, y: 10, duration: 0.16, ease: 'power1.in', overwrite: 'auto',
      onComplete: () => {
        const h0 = grid.offsetHeight;
        freeHeight();
        render();
        const h1 = grid.offsetHeight;
        gsap.fromTo(grid, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out', overwrite: 'auto', clearProps: 'transform,opacity' });
        if (Math.abs(h1 - h0) > 2) gsap.fromTo(grid, { height: h0, overflow: 'hidden' }, { height: h1, duration: 0.45, ease: 'power3.inOut', clearProps: 'height,overflow' });
      },
    });
  }
  tabs.forEach((t) => t.addEventListener('click', () => select(t.dataset.cat)));
  const startCat = location.hash.slice(1);
  select(tabs.some((t) => t.dataset.cat === startCat) ? startCat : 'all', { fade: false });
  addEventListener('resize', () => moveInd(false));
  if (document.fonts) document.fonts.ready.then(() => moveInd(false));
  addEventListener('hashchange', () => {
    const k = location.hash.slice(1);
    if (k !== cat && tabs.some((t) => t.dataset.cat === k)) { select(k); scrollToEl($('#reviews'), -40); }
  });

  // ---------- reveals ----------
  if (!RM()) {
    gsap.fromTo('.cs-vgrid .tm', { y: 40, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.8, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.cs-vgrid', start: 'top 85%' } });
    gsap.fromTo('.cs-tabs, .cs-status', { y: 20, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.cs-tabs', start: 'top 88%' } });
    gsap.fromTo('.cs-grid', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.cs-grid', start: 'top 88%' } });
  }

  /* =========================================================
     FOOTER
     ========================================================= */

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
  gsap.utils.toArray('.cs-vids .bl-head, .cs-wall .bl-head').forEach((el) => {
    gsap.from(el.children, { y: 26, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
  });

  // smooth-scroll in-page links (not CSS scroll-behavior, so ScrollTrigger measures correctly)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
    const id = a.getAttribute('href');
    e.preventDefault();
    if (id === '#') return;
    if (id === '#top') { window.scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' }); return; }
    const el = document.querySelector(id);
    if (!el) return;
    scrollToEl(el, 0);
    history.replaceState(null, '', id);
  });

  fillPrices();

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
}

/* =========================================================
   ABOUT US — story, values, team
   ========================================================= */
if (IH_PAGE === 'about') {
/* =========================================================
   IndeedHost — About Us interactions (GSAP 3 + ScrollTrigger)
   Header, currency menu and footer behave exactly like the other
   pages. Team names and photos are sample content.
   ========================================================= */
(() => {
  gsap.registerPlugin(ScrollTrigger);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => reduceMotion.matches;
  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const hdrH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 0;
  // scroll with a GSAP tween (ScrollTrigger.refresh() cancels native smooth scrolling)
  function scrollToEl(el, offset = 24, done) {
    const to = Math.max(0, el.getBoundingClientRect().top + scrollY - navEl.offsetHeight - offset);
    if (RM()) { scrollTo(0, to); done && done(); return; }
    const o = { y: scrollY };
    gsap.to(o, { y: to, duration: Math.min(1.4, 0.5 + Math.abs(to - scrollY) / 6000), ease: 'power3.inOut', onUpdate: () => scrollTo(0, o.y), onComplete: done });
  }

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
  }));

  /* =========================================================
     ABOUT US — hero, counting numbers, story timeline, reveals
     ========================================================= */

  if (!RM()) {
    gsap.fromTo('.ab-hero-copy > *', { y: 26, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.07, duration: 0.7, ease: 'power3.out', delay: 0.1, clearProps: 'transform,opacity' });
    gsap.fromTo('.ab-collage img', { y: 40, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, stagger: 0.12, duration: 0.9, ease: 'power3.out', delay: 0.2, clearProps: 'transform,opacity' });
    // the two floating cards pop in, then drift gently up and down
    gsap.fromTo('.ab-float', { y: 20, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.15, duration: 0.7, ease: 'back.out(1.6)', delay: 0.7, clearProps: 'opacity',
      onComplete: () => {
        gsap.to('.ab-f1', { y: -8, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        gsap.to('.ab-f2', { y: 8, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      } });
  }

  // ---------- numbers count up once, when the row comes into view ----------
  $$('.ab-num b[data-to]').forEach((el) => {
    const to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0), pre = el.dataset.pre || '', suf = el.dataset.suf || '';
    const show = (v) => (el.textContent = pre + v.toFixed(dec) + suf);
    if (RM()) { show(to); return; }
    show(0);
    const o = { v: 0 };
    ScrollTrigger.create({ trigger: '.ab-nums-in', start: 'top 85%', once: true,
      onEnter: () => gsap.to(o, { v: to, duration: 1.6, ease: 'power3.out', onUpdate: () => show(o.v) }) });
  });

  // ---------- story timeline: the line fills as you read, each step lights up ----------
  const steps = $$('.ab-step');
  if (RM()) { gsap.set('.ab-line-fill', { scaleY: 1 }); steps.forEach((s) => s.classList.add('is-on')); }
  else {
    gsap.to('.ab-line-fill', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.ab-line', start: 'top 60%', end: 'bottom 60%', scrub: 0.6 } });
    steps.forEach((s) => {
      ScrollTrigger.create({ trigger: s, start: 'top 60%', onEnter: () => s.classList.add('is-on'), onLeaveBack: () => s.classList.remove('is-on') });
      gsap.fromTo(s.querySelector('.ab-card'), { x: 30, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: s, start: 'top 85%' } });
    });
  }

  // ---------- reveals ----------
  if (!RM()) {
    gsap.fromTo('.ab-num', { y: 24, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.ab-nums-in', start: 'top 88%' } });
    gsap.fromTo('.ab-copy > *', { y: 24, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.07, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.ab-story-in', start: 'top 80%' } });
    gsap.fromTo('.ab-val', { y: 36, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.ab-vgrid', start: 'top 85%' } });
    // each value icon plays its little movement once, one after another, as the cards land
    ScrollTrigger.create({ trigger: '.ab-vgrid', start: 'top 70%', once: true, onEnter: () => {
      $$('.ab-val > span').forEach((s, i) => setTimeout(() => {
        s.classList.add('is-play');
        s.addEventListener('animationend', () => s.classList.remove('is-play'), { once: true });
      }, 450 + i * 160));
    } });
    gsap.fromTo('.ab-person', { y: 36, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.09, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.ab-tgrid', start: 'top 85%' } });
  }

  /* =========================================================
     FOOTER
     ========================================================= */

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
  gsap.utils.toArray('.ab-values .sec-head, .ab-team .sec-head').forEach((el) => {
    gsap.from(el.children, { y: 26, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
  });

  // smooth-scroll in-page links (not CSS scroll-behavior, so ScrollTrigger measures correctly)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
    const id = a.getAttribute('href');
    e.preventDefault();
    if (id === '#') return;
    if (id === '#top') { window.scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' }); return; }
    const el = document.querySelector(id);
    if (!el) return;
    scrollToEl(el, 0);
    history.replaceState(null, '', id);
  });

  fillPrices();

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
}

/* =========================================================
   SMALL PAGES — 404 and Thank You
   ========================================================= */
if (IH_PAGE === 'mini') {
/* =========================================================
   IndeedHost — 404 and Thank You pages (GSAP 3 + ScrollTrigger)
   Header, currency menu and footer behave exactly like the other
   pages.
   ========================================================= */
(() => {
  gsap.registerPlugin(ScrollTrigger);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => reduceMotion.matches;
  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const hdrH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 0;
  // scroll with a GSAP tween (ScrollTrigger.refresh() cancels native smooth scrolling)
  function scrollToEl(el, offset = 24, done) {
    const to = Math.max(0, el.getBoundingClientRect().top + scrollY - navEl.offsetHeight - offset);
    if (RM()) { scrollTo(0, to); done && done(); return; }
    const o = { y: scrollY };
    gsap.to(o, { y: to, duration: Math.min(1.4, 0.5 + Math.abs(to - scrollY) / 6000), ease: 'power3.inOut', onUpdate: () => scrollTo(0, o.y), onComplete: done });
  }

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
  }));


  /* =========================================================
     SMALL PAGES — 404 and Thank You
     ========================================================= */
  if (!RM()) {
    gsap.fromTo('.mn-in > *', { y: 24, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.65, ease: 'power3.out', delay: 0.1, clearProps: 'transform,opacity' });

    // 404: the two 4s bob gently, one after the other
    $$('.mn-code > b').forEach((b, i) => gsap.to(b, { y: -10, duration: 1.8, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.8 + i * 0.9 }));

    // thank you: a small burst of confetti once the tick has drawn
    const burst = $('.mn-burst');
    if (burst) {
      const cols = ['#7C3AED', '#C24FA3', '#F0884A', '#F59E0B', '#22C55E'];
      for (let i = 0; i < 24; i++) {
        const d = document.createElement('i');
        d.style.background = cols[i % cols.length];
        burst.appendChild(d);
        const a = (i / 24) * Math.PI * 2 + Math.random() * 0.3, r = 80 + Math.random() * 70;
        gsap.fromTo(d, { x: 0, y: 0, scale: 0, rotation: 0 },
          { x: Math.cos(a) * r, y: Math.sin(a) * r + 24, scale: 1, rotation: Math.random() * 360, duration: 1.3 + Math.random() * 0.4, delay: 0.75, ease: 'power3.out' });
        gsap.to(d, { opacity: 0, duration: 0.5, delay: 1.7 + Math.random() * 0.3 });
      }
    }
  }
  /* =========================================================
     FOOTER
     ========================================================= */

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

  // smooth-scroll in-page links (not CSS scroll-behavior, so ScrollTrigger measures correctly)
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
    const id = a.getAttribute('href');
    e.preventDefault();
    if (id === '#') return;
    if (id === '#top') { window.scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' }); return; }
    const el = document.querySelector(id);
    if (!el) return;
    scrollToEl(el, 0);
    history.replaceState(null, '', id);
  });

  fillPrices();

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
}
