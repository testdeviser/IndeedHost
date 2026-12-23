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
      const val = cycle === 12 ? +el.dataset.mo * 0.8 : +el.dataset.mo;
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
    $$('[data-billing]').forEach((el) => (el.textContent = cycle === 12 ? 'Billed Yearly · You Save 20%' : 'Billed Monthly · Switch to Annual and Save 20%'));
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
  const PLANS = [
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
      const pr = $('[data-pf-price]'); pr.dataset.mo = p.mo; pr.textContent = money(cycle === 12 ? p.mo * 0.8 : p.mo);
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
