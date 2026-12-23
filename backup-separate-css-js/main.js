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
