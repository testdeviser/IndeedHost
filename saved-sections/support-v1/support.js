/* =========================================================
   IndeedHost — Support page interactions (GSAP 3 + ScrollTrigger)
   Header, currency menu, FAQ and footer behave exactly like the
   other pages. Chat, WhatsApp, call-back, status alerts and the
   Client Portal buttons are front-end only until those tools are
   connected; nothing is sent anywhere yet.
   ========================================================= */
(() => {
  gsap.registerPlugin(ScrollTrigger);

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RM = () => reduceMotion.matches;
  const escHTML = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const ICO = {
    guide: '<path d="M5 4h10l4 4v12H5z"/><path d="M14 4v5h5M8 13h8M8 17h5"/>',
    fix: '<path d="M14.5 6.5a4 4 0 00-5.2 5.2L4 17v3h3l5.3-5.3a4 4 0 005.2-5.2l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    q: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-.9.5-1.5 1.1-1.5 2M12 17h.01"/>',
  };
  const svg = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const hdrH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 0;
  // scroll with a GSAP tween (ScrollTrigger.refresh() cancels native smooth scrolling)
  function scrollToEl(el, offset = 24, done) {
    const to = Math.max(0, el.getBoundingClientRect().top + scrollY - navEl.offsetHeight - offset);
    if (RM()) { scrollTo(0, to); done && done(); return; }
    const o = { y: scrollY };
    gsap.to(o, { y: to, duration: Math.min(1.4, 0.5 + Math.abs(to - scrollY) / 6000), ease: 'power3.inOut', onUpdate: () => scrollTo(0, o.y), onComplete: done });
  }
  const flash = (el, cls = 'is-flash') => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 2400); };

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
    setTimeout(() => { t.remove(); addMsg('them', "Thanks! I'm looking at this now — I'll reply right here in about 2 minutes. You can keep browsing; this chat stays open."); }, RM() ? 0 : 1400);
  });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-chat]');
    if (!a) return;
    e.preventDefault();
    openChat(a.dataset.chatQ || '');
  });

  /* =========================================================
     1 · HERO — search across guides, quick fixes and FAQ
     ========================================================= */
  if (!RM()) {
    gsap.from('.sp-hero-in > :not(.sp-bub)', { y: 26, opacity: 0, stagger: 0.07, duration: 0.7, ease: 'power3.out', delay: 0.1 });
    gsap.from('.sp-bub-l', { x: -40, opacity: 0, duration: 0.8, ease: 'power3.out', delay: 0.6 });
    gsap.from('.sp-bub-r', { x: 40, opacity: 0, duration: 0.8, ease: 'power3.out', delay: 1.1 });
    gsap.to('.sp-bub-l', { y: -10, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.4 });
    gsap.to('.sp-bub-r', { y: 10, duration: 3.6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.9 });
    gsap.fromTo('.sp-strip > *', { y: 12, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.05, duration: 0.5, ease: 'power2.out', delay: 0.7, clearProps: 'transform,opacity' });
  }

  // one index built from the page itself, so it always matches what's shown
  const index = [], seen = new Set();
  $$('.sp-tcard').forEach((card) => $$('.sp-tmore a:not(.sp-tall)', card).forEach((a) => {
    const title = a.textContent.trim();
    if (seen.has(title)) return; seen.add(title);
    index.push({ type: 'guide', title, sub: $('h3', card).textContent, card });
  }));
  $$('.sp-plist a').forEach((a) => {
    const title = $('b', a).textContent.trim(), topic = $('em', a).textContent;
    if (seen.has(title)) return; seen.add(title);
    index.push({ type: 'guide', title, sub: topic, card: $$('.sp-tcard').find((c) => $('h3', c).textContent === topic) });
  });
  $$('.sp-fcard').forEach((card) => index.push({ type: 'fix', title: $('h3', card).textContent, sub: 'Quick Fix', kw: card.dataset.k, card }));
  $$('.fq').forEach((b, k) => index.push({ type: 'q', title: $('.fq-t', b).textContent, sub: 'FAQ', faq: k }));

  const STOP = new Set(['how', 'do', 'i', 'my', 'to', 'the', 'a', 'an', 'on', 'in', 'of', 'can', 'is', 'it', 'what', 'for', 'get', 'me', 'you', 'your', 'and', 'with', 'does', 'why', 'set']);
  const words = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
  const stem = (w) => w.replace(/(ing|es|s)$/, '');
  function find(q) {
    const ws = words(q).map(stem);
    if (!ws.length) return [];
    return index.map((it) => {
      const title = words(it.title).map(stem), extra = words((it.kw || '') + ' ' + it.sub).map(stem);
      let score = 0, hit = 0;
      ws.forEach((w) => {
        const t = title.some((x) => x.startsWith(w)), x = extra.some((y) => y.startsWith(w));
        if (t || x) hit++;
        score += t ? 2 : x ? 1 : 0;
      });
      return { it, score: hit >= Math.ceil(ws.length / 2) ? score : 0 };
    }).filter((r) => r.score > 0).sort((a, b) => b.score - a.score).map((r) => r.it);
  }
  const mark = (title, q) => {
    let out = escHTML(title);
    words(q).forEach((w) => { out = out.replace(new RegExp(`\\b(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\w*)`, 'gi'), '<mark>$1</mark>'); });
    return out;
  };

  const sForm = $('#spSearch'), sIn = $('#spInput'), drop = $('#spDrop');
  let results = [], active = -1;
  const GROUPS = [['guide', 'Guides', 5], ['fix', 'Quick Fixes', 3], ['q', 'Questions', 3]];
  function renderDrop(q) {
    const found = find(q);
    results = [];
    let html = '';
    GROUPS.forEach(([type, label, max]) => {
      const list = found.filter((r) => r.type === type).slice(0, max);
      if (!list.length) return;
      html += `<div class="sp-dg"><b>${label}</b>` + list.map((r) => {
        results.push(r);
        const hint = type === 'fix' ? 'Do It Now' : type === 'q' ? 'See Answer' : escHTML(r.sub).replace(/&amp;amp;/g, '&amp;');
        return `<button type="button" class="sp-dr" role="option" data-i="${results.length - 1}"><span>${svg(ICO[type])}</span><b>${mark(r.title, q)}</b><small>${hint}</small></button>`;
      }).join('') + '</div>';
    });
    if (!results.length) html = `<div class="sp-none"><p>No guides match that yet.</p><a href="#" class="btn-grad sm" data-chat data-chat-q="${escHTML(q)}">Ask an Expert ${ARROW}</a></div>`;
    drop.innerHTML = html;
    active = -1;
    drop.classList.add('is-open');
    sIn.setAttribute('aria-expanded', 'true');
  }
  const closeDrop = () => { drop.classList.remove('is-open'); sIn.setAttribute('aria-expanded', 'false'); };
  const setActive = (k) => {
    const rows = $$('.sp-dr', drop);
    if (!rows.length) return;
    active = (k + rows.length) % rows.length;
    rows.forEach((r, j) => r.classList.toggle('is-active', j === active));
    rows[active].scrollIntoView({ block: 'nearest' });
  };
  function go(r) {
    closeDrop();
    if (r.type === 'q') { setCat('all'); faqShow(r.faq, false); scrollToEl($('#faq'), 0, () => flash($('#faqPanel'), 'is-flash')); return; }
    if (r.type === 'fix') { scrollToEl(r.card, 140, () => flash(r.card)); return; }
    // guides open their topic card (guide pages come with the help center tool)
    if (r.card) scrollToEl(r.card, 160, () => { setFilter('all'); flash(r.card); r.card.focus({ preventScroll: true }); });
  }
  let typeTimer;
  sIn.addEventListener('input', () => {
    clearTimeout(typeTimer);
    const v = sIn.value.trim();
    if (v.length < 2) { closeDrop(); return; }
    typeTimer = setTimeout(() => renderDrop(v), 120);
  });
  sIn.addEventListener('focus', () => { if (sIn.value.trim().length >= 2) renderDrop(sIn.value.trim()); });
  sIn.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!drop.classList.contains('is-open')) renderDrop(sIn.value.trim()); setActive(active + 1); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    if (e.key === 'Escape') closeDrop();
  });
  sForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = sIn.value.trim();
    if (!v) { sIn.focus(); return; }
    if (drop.classList.contains('is-open') && active >= 0) { go(results[active]); return; }
    renderDrop(v);
    if (!RM()) gsap.fromTo(drop, { y: -4 }, { y: 0, duration: 0.25, clearProps: 'transform' });
  });
  drop.addEventListener('click', (e) => { const b = e.target.closest('.sp-dr'); if (b) go(results[+b.dataset.i]); });
  document.addEventListener('click', (e) => { if (!e.target.closest('.sp-search-wrap')) closeDrop(); });
  $$('.sp-try-chip').forEach((c) => c.addEventListener('click', () => { sIn.value = c.dataset.q; sIn.focus(); renderDrop(c.dataset.q); }));

  /* =========================================================
     2 · HELP TOPICS — filter chips
     ========================================================= */
  const tcards = $$('.sp-tcard');
  function setFilter(f) {
    $$('.sp-tfilters .fc').forEach((c) => { const on = c.dataset.tf === f; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', on); });
    tcards.forEach((c) => c.classList.toggle('is-dim', f !== 'all' && c.dataset.tf !== f));
  }
  $$('.sp-tfilters .fc').forEach((c) => c.addEventListener('click', () => setFilter(c.dataset.tf)));
  gsap.fromTo(tcards, { y: 34, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.05, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.sp-tgrid', start: 'top 82%' } });
  // guide pages arrive with the help center tool; until then a guide link opens its topic card
  document.addEventListener('click', (e) => { if (e.target.closest('a[data-guide]')) e.preventDefault(); });

  /* =========================================================
     3 · POPULAR GUIDES — tabs + setup steps
     ========================================================= */
  const ptabs = $$('.sp-ptab');
  function setPop(key, focus) {
    ptabs.forEach((t) => { const on = t.dataset.pt === key; t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    const list = $(`.sp-plist[data-pt="${key}"]`);
    $$('.sp-plist').forEach((l) => (l.hidden = l !== list));
    if (!RM()) gsap.fromTo($$('li', list), { x: -14, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.04, duration: 0.35, ease: 'power2.out', clearProps: 'transform,opacity' });
  }
  ptabs.forEach((t, k) => {
    t.tabIndex = k ? -1 : 0;
    t.addEventListener('click', () => setPop(t.dataset.pt));
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const n = ptabs[(k + (e.key === 'ArrowRight' ? 1 : -1) + ptabs.length) % ptabs.length];
      setPop(n.dataset.pt, true);
    });
  });
  const steps = $$('.sp-steps li'), bar = $('.sp-new-bar i');
  const fillSteps = (k) => { steps.forEach((s, j) => s.classList.toggle('is-done', j <= k)); bar.style.width = ((k + 1) / steps.length * 100) + '%'; };
  steps.forEach((s, k) => s.addEventListener('mouseenter', () => fillSteps(k)));
  $('.sp-steps').addEventListener('mouseleave', () => fillSteps(0));
  fillSteps(0);
  gsap.fromTo('.sp-pcard, .sp-new', { y: 40, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.12, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.sp-pgrid', start: 'top 80%' } });

  /* =========================================================
     4 · QUICK FIXES — reveal (buttons open the Client Portal once it has direct links)
     ========================================================= */
  gsap.fromTo('.sp-fcard', { y: 34, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.07, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.sp-fgrid', start: 'top 82%' } });

  /* =========================================================
     5 · TALK TO A REAL PERSON — chat demo, picker, call-back
     ========================================================= */
  const demo = $$('.sp-chat-demo .sp-cd-msg');
  if (!RM()) {
    gsap.set(demo, { opacity: 0, y: 10 });
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.sp-chat', start: 'top 70%' } });
    tl.to(demo[0], { opacity: 1, y: 0, duration: 0.35 })
      .to(demo[1], { opacity: 1, y: 0, duration: 0.35 }, '+=0.6')
      .to(demo[2], { opacity: 1, y: 0, duration: 0.3 }, '+=0.5')
      .set(demo[2], { display: 'none' }, '+=1.4')
      .to(demo[3], { opacity: 1, y: 0, duration: 0.4 });
  }
  gsap.fromTo('.sp-chat', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.sp-chat', start: 'top 85%' } });
  gsap.fromTo('.sp-ch', { y: 34, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.07, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.sp-chgrid', start: 'top 85%' } });

  // "Which One Should I Pick?" lights up the matching channel
  const chCard = (k) => $(`[data-ch="${k}"]`);
  function pick(k, scroll) {
    $$('.sp-pick').forEach((p) => p.classList.toggle('is-on', p.dataset.pick === k));
    $$('[data-ch]').forEach((c) => c.classList.toggle('is-pick', c.dataset.ch === k));
    const card = chCard(k);
    if (scroll) scrollToEl(card, 120);
    else if (card.getBoundingClientRect().top < hdrH()) scrollToEl(card, 120);
    if (!RM()) gsap.fromTo(card, { scale: 0.98 }, { scale: 1, duration: 0.5, ease: 'back.out(2)', clearProps: 'transform' });
  }
  $$('.sp-pick').forEach((p) => p.addEventListener('click', () => {
    if (p.classList.contains('is-on')) { p.classList.remove('is-on'); $$('[data-ch]').forEach((c) => c.classList.remove('is-pick')); return; }
    pick(p.dataset.pick, false);
  }));
  $$('[data-pick-go]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); pick(a.dataset.pickGo, true); }));

  // phone card: request a call back (front-end only for now)
  const phone = chCard('phone'), cb = $('.sp-cb', phone), cbIn = $('.sp-ch-in', phone);
  const showCb = (open) => {
    cb.hidden = !open; cbIn.hidden = open;
    const shown = open ? cb : cbIn;
    if (!RM()) gsap.fromTo(shown, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.3, clearProps: 'transform,opacity' });
    if (open) $('#cbName').focus();
  };
  $('.sp-cb-open', phone).addEventListener('click', (e) => { e.preventDefault(); showCb(true); });
  $('.sp-cb-x', phone).addEventListener('click', () => showCb(false));
  cb.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#cbName'), num = $('#cbPhone'), msg = $('.sp-cb-msg', cb);
    const okName = name.value.trim().length > 1, okNum = num.value.replace(/\D/g, '').length >= 10;
    name.classList.toggle('is-bad', !okName); num.classList.toggle('is-bad', !okNum);
    if (!okName || !okNum) { msg.style.color = '#C2410C'; msg.textContent = !okName ? 'Please Add Your Name.' : 'Please Add a Phone Number With at Least 10 Digits.'; return; }
    msg.style.color = '';
    msg.textContent = `Thanks, ${name.value.trim().split(' ')[0]}! An Expert Will Call You Shortly.`;
    $('button[type=submit]', cb).disabled = true;
  });

  /* =========================================================
     6 · OUR SUPPORT PROMISE — cards + count-up numbers
     ========================================================= */
  gsap.fromTo('.sp-proms li', { y: 34, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.sp-proms', start: 'top 82%' } });
  gsap.fromTo('.sp-proof', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.sp-proof', start: 'top 85%' } });
  const fmt = { time: (v) => Math.floor(v / 60) + ':' + String(Math.round(v) % 60).padStart(2, '0'), pct: (v) => Math.round(v) + '%', rate: (v) => (v / 10).toFixed(1) + '/5' };
  $$('[data-count]').forEach((el) => {
    const kind = el.dataset.count, to = +el.dataset.to;
    if (!fmt[kind] || RM()) return;
    const o = { v: 0 };
    el.textContent = fmt[kind](0);
    ScrollTrigger.create({ trigger: '.sp-proof', start: 'top 80%', once: true, onEnter: () => gsap.to(o, { v: to, duration: 1.6, ease: 'power2.out', onUpdate: () => (el.textContent = fmt[kind](kind === 'time' ? Math.floor(o.v) : o.v)) }) });
  });

  /* =========================================================
     7 · SERVER STATUS — day tooltips, "last checked", alerts
     ========================================================= */
  const stMain = $('.sp-st-main'), tip = $('.sp-tip');
  stMain.addEventListener('mouseover', (e) => {
    const d = e.target.closest('.sp-sv-bars i');
    if (!d) { tip.hidden = true; return; }
    const r = d.getBoundingClientRect(), m = stMain.getBoundingClientRect();
    tip.textContent = d.dataset.d;
    tip.hidden = false;
    tip.style.left = (r.left - m.left + r.width / 2) + 'px';
    tip.style.top = (r.top - m.top - 8) + 'px';
  });
  stMain.addEventListener('mouseleave', () => (tip.hidden = true));
  // a fresh check every minute
  const checked = $('[data-checked]');
  let since = 30;
  setInterval(() => {
    since = (since + 5) % 60;
    checked.textContent = since === 0 ? 'a Moment' : since + ' Seconds';
  }, 5000);
  if (!RM()) {
    gsap.fromTo('.sp-sv li', { opacity: 0, x: -16 }, { opacity: 1, x: 0, stagger: 0.06, duration: 0.45, ease: 'power2.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.sp-sv', start: 'top 82%' } });
    $$('.sp-sv-bars').forEach((b) => ScrollTrigger.create({ trigger: b, start: 'top 90%', once: true, onEnter: () => gsap.fromTo($$('i', b), { scaleY: 0 }, { scaleY: 1, transformOrigin: '50% 100%', stagger: 0.004, duration: 0.3, ease: 'power2.out', clearProps: 'transform' }) }));
    gsap.fromTo('.sp-st-card', { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.sp-st', start: 'top 80%' } });
  }
  $('.sp-alert').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = $('#spAlert'), msg = $('.sp-alert-msg'), v = inp.value.trim();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || /^\+?[\d\s-]{10,16}$/.test(v);
    inp.classList.toggle('is-bad', !ok);
    msg.classList.toggle('is-ok', ok); msg.classList.toggle('is-bad', !ok);
    msg.textContent = ok ? "You're Subscribed — We'll Message You If Anything Changes." : 'Please Enter a Valid Email or WhatsApp Number.';
  });

  /* =========================================================
     8 · FAQ — topic chips, question list → answer panel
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
  function setCat(cat) {
    $$('.faq-cats .fc').forEach((x) => { const on = x.dataset.cat === cat; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    faqCat = cat;
    faqFilter();
  }
  $$('.faq-cats .fc').forEach((chip) => chip.addEventListener('click', () => setCat(chip.dataset.cat)));
  $$('.fa-vote button').forEach((v) => v.addEventListener('click', () => {
    $$('.fa-vote button').forEach((x) => x.classList.toggle('is-on', x === v));
    $('[data-vote-msg]').textContent = v.dataset.vote === 'yes' ? 'Thanks for letting us know!' : 'Sorry about that — an expert can help.';
  }));
  faqShow(0, false);
  gsap.fromTo('.fq', { y: 18, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.05, duration: 0.5, ease: 'power3.out', scrollTrigger: { trigger: '.faq-body', start: 'top 85%' } });
  gsap.fromTo('.faq-panel', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.faq-body', start: 'top 85%' } });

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
  gsap.utils.toArray('.sp-topics .sec-head, .sp-pop .sec-head, .sp-fix .sec-head, .sp-contact .sec-head, .sp-promise .sec-head, .sp-status .sec-head, .faq-top').forEach((el) => {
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
