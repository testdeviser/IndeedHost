/* =========================================================
   IndeedHost — Contact page interactions (GSAP 3 + ScrollTrigger)
   Header, currency menu, chat window and footer behave exactly like
   the other pages. The contact form, chat and WhatsApp are front-end
   only until those tools are connected; nothing is sent anywhere yet.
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
    setTimeout(() => { t.remove(); addMsg('them', "Thanks! I'm looking at this now — I'll reply right here in about 2 minutes. You can keep browsing; this chat stays open."); }, RM() ? 0 : 1400);
  });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-chat]');
    if (!a) return;
    e.preventDefault();
    openChat(a.dataset.chatQ || '');
  });


  /* =========================================================
     1 · HERO BANNER
     ========================================================= */
  if (!RM()) {
    gsap.fromTo('.ct-hero-copy > *', { y: 26, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.07, duration: 0.7, ease: 'power3.out', delay: 0.1, clearProps: 'transform,opacity' });
    gsap.fromTo('.ct-photo', { y: 30, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.9, ease: 'power3.out', delay: 0.2, clearProps: 'transform,opacity' });
    gsap.fromTo('.ct-tag', { x: 20, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: 'power3.out', delay: 0.8, clearProps: 'transform,opacity' });
    gsap.fromTo('.ct-now', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'back.out(1.4)', delay: 0.6, clearProps: 'transform,opacity',
      onComplete: () => gsap.to('.ct-now', { y: -8, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1 }) });
  }

  /* =========================================================
     2 · CONTACT FORM — front-end only until the form tool is chosen
     ========================================================= */
  const form = $('#ctForm'), card = $('.ct-card'), done = $('.ct-done');
  const topics = $$('input[name=topic]', form), teamLine = $('.ct-team'), acct = $('.ct-acct');
  const errEl = (k) => $(`[data-err="${k}"]`, form);
  const setErr = (k, msg, field) => {
    errEl(k).textContent = msg || '';
    if (field) field.classList.toggle('is-bad', !!msg);
  };

  topics.forEach((t) => t.addEventListener('change', () => {
    const tc = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());
    teamLine.textContent = `Our ${tc(t.dataset.team)} Will Reply — ${tc(t.dataset.reply)}.`;
    teamLine.classList.add('is-set');
    setErr('topic', '');
    const show = t.dataset.acct === '1';
    if (show !== !acct.hidden) {
      acct.hidden = !show;
      if (show && !RM()) gsap.fromTo(acct, { opacity: 0, y: -6 }, { opacity: 1, y: 0, duration: 0.3, clearProps: 'transform,opacity' });
    }
    if (!RM()) gsap.fromTo(teamLine, { opacity: 0, x: -6 }, { opacity: 1, x: 0, duration: 0.3, clearProps: 'transform,opacity' });
  }));

  // message counter
  const msg = $('#ctMsg'), count = $('.ct-count'), countB = $('b', count);
  msg.addEventListener('input', () => {
    countB.textContent = msg.value.length;
    count.classList.toggle('is-near', msg.value.length > 900);
    if (msg.value.trim().length >= 10) setErr('message', '', msg);
  });

  // attachment: one image or PDF up to 10 MB
  const fileIn = $('#ctFile'), drop = $('.ct-drop'), fileRow = $('.ct-file');
  const MAX = 10 * 1024 * 1024;
  const sizeTxt = (b) => (b < 1024 * 1024 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1024 / 1024).toFixed(1) + ' MB');
  function takeFile(f) {
    if (!f) return;
    const okType = /^image\//.test(f.type) || f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
    if (!okType) { setErr('file', 'Please Attach a Screenshot or a PDF.'); return; }
    if (f.size > MAX) { setErr('file', 'That File Is Over 10 MB — Please Attach a Smaller One.'); return; }
    setErr('file', '');
    $('b', fileRow).textContent = f.name;
    $('small', fileRow).textContent = sizeTxt(f.size);
    fileRow.hidden = false; drop.hidden = true;
  }
  fileIn.addEventListener('change', () => takeFile(fileIn.files[0]));
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('is-over'); }));
  drop.addEventListener('drop', (e) => {
    const f = e.dataTransfer.files[0];
    if (!f) return;
    try { const dt = new DataTransfer(); dt.items.add(f); fileIn.files = dt.files; } catch (_) { /* older browsers: keep the name only */ }
    takeFile(f);
  });
  $('.ct-file-x').addEventListener('click', () => { fileIn.value = ''; fileRow.hidden = true; drop.hidden = false; setErr('file', ''); });

  // live clean-up of errors once a field is fixed
  const nameIn = $('#ctName'), emailIn = $('#ctEmail'), phoneIn = $('#ctPhone'), consent = $('input[name=consent]', form);
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  nameIn.addEventListener('input', () => { if (nameIn.value.trim().length > 1) setErr('name', '', nameIn); });
  emailIn.addEventListener('input', () => { if (EMAIL.test(emailIn.value.trim())) setErr('email', '', emailIn); });
  phoneIn.addEventListener('input', () => { phoneIn.value = phoneIn.value.replace(/[^\d\s-]/g, ''); setErr('phone', '', phoneIn); });
  consent.addEventListener('change', () => { if (consent.checked) { setErr('consent', ''); $('.ct-consent').classList.remove('is-bad'); } });

  function check() {
    const bad = [];
    const topic = topics.find((t) => t.checked);
    if (!topic) { setErr('topic', 'Please Pick What Your Message Is About.'); bad.push($('.ct-topics')); }
    if (nameIn.value.trim().length < 2) { setErr('name', 'Please Enter Your Name.', nameIn); bad.push(nameIn); }
    if (!EMAIL.test(emailIn.value.trim())) { setErr('email', 'Please Enter a Valid Email Address.', emailIn); bad.push(emailIn); }
    const digits = phoneIn.value.replace(/\D/g, '');
    const reply = $('input[name=reply]:checked', form).value;
    if ((digits && (digits.length < 6 || digits.length > 14)) || (!digits && reply !== 'email')) {
      setErr('phone', digits ? 'Please Enter a Valid Phone Number.' : 'Add a Phone Number So We Can Reply by ' + (reply === 'wa' ? 'WhatsApp.' : 'Phone.'), phoneIn);
      bad.push(phoneIn);
    }
    if (msg.value.trim().length < 10) { setErr('message', 'Please Tell Us a Little More (at Least 10 Characters).', msg); bad.push(msg); }
    if (!consent.checked) { setErr('consent', 'Please Agree to the Privacy Policy So We Can Reply.'); $('.ct-consent').classList.add('is-bad'); bad.push($('.ct-consent')); }
    return { bad, topic };
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const { bad, topic } = check();
    if (bad.length) {
      const first = bad[0];
      if (first.getBoundingClientRect().top < hdrH() + 20 || first.getBoundingClientRect().top > innerHeight - 80) scrollToEl(first, 120);
      (first.matches('input,textarea') ? first : $('input', first))?.focus({ preventScroll: true });
      if (!RM()) gsap.fromTo('.ct-send', { x: 0 }, { keyframes: [{ x: -8 }, { x: 8 }, { x: -5 }, { x: 5 }, { x: 0 }], duration: 0.4, clearProps: 'transform' });
      return;
    }
    // nothing is sent yet: show the thank-you state the real form tool will return
    const ref = 'IH-' + String(Math.floor(10000 + Math.random() * 90000));
    $('[data-d=name]', done).textContent = nameIn.value.trim().split(/\s+/)[0];
    $('[data-d=email]', done).textContent = emailIn.value.trim();
    $('[data-d=ref]', done).textContent = ref;
    $('[data-d=team]', done).textContent = topic.dataset.team;
    $('[data-d=reply]', done).textContent = topic.dataset.reply;
    form.hidden = true; done.hidden = false;
    if (card.getBoundingClientRect().top < hdrH()) scrollToEl(card, 24);
    done.focus({ preventScroll: true });
    if (!RM()) {
      gsap.fromTo(done.children, { y: 16, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.5, ease: 'power3.out', clearProps: 'transform,opacity' });
      gsap.fromTo('.ct-done-tick', { scale: 0.4 }, { scale: 1, duration: 0.6, ease: 'back.out(2.2)', clearProps: 'transform' });
    }
    checkSticky();
  });
  $('.ct-again').addEventListener('click', () => {
    form.reset();
    topics.forEach((t) => (t.checked = false));
    teamLine.textContent = "Pick a Topic and We'll Send Your Message to the Right Team."; teamLine.classList.remove('is-set');
    acct.hidden = true; fileRow.hidden = true; drop.hidden = false; countB.textContent = '0';
    $$('.ct-err', form).forEach((x) => (x.textContent = ''));
    $$('.is-bad', form).forEach((x) => x.classList.remove('is-bad'));
    done.hidden = true; form.hidden = false;
    nameIn.focus({ preventScroll: true });
    checkSticky();
  });

  // copy buttons (team emails + office addresses)
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('.ct-copy');
    if (!b) return;
    const text = b.dataset.copy;
    try { await navigator.clipboard.writeText(text); }
    catch (_) { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
    const lab = $('i', b);
    b.classList.add('is-done'); lab.textContent = 'Copied!';
    clearTimeout(b._t);
    b._t = setTimeout(() => { b.classList.remove('is-done'); lab.textContent = 'Copy'; }, 1600);
  });

  // the side column stays in view while the form is filled in. When it is taller than the
  // screen it scrolls with the page first, then holds its bottom edge in view.
  const side = $('.ct-side');
  function checkSticky() {
    const room = card.offsetHeight > side.offsetHeight + 40;
    side.classList.toggle('is-sticky', room);
    const barH = navEl.offsetHeight || 80;
    side.style.setProperty('--side-top', Math.min(barH + 24, innerHeight - side.offsetHeight - 24) + 'px');
  }
  checkSticky();
  addEventListener('resize', checkSticky);
  if (document.fonts) document.fonts.ready.then(checkSticky);

  gsap.fromTo('.ct-card', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.ct-grid', start: 'top 82%' } });
  gsap.fromTo('.ct-side > *', { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.ct-grid', start: 'top 82%' } });

  /* =========================================================
     3 · OUR OFFICES — open now badges, card ↔ pin highlight
     ========================================================= */
  // data-open="days hours": days 0–6 (Sun–Sat), hours 0–24, in the office's own time (data-tz = minutes from UTC)
  const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function openState(el) {
    const [d, h] = el.dataset.open.split(' ').map((x) => x.split('-').map(Number));
    const now = new Date(Date.now() + (+el.dataset.tz) * 60000);
    const day = now.getUTCDay(), hr = now.getUTCHours() + now.getUTCMinutes() / 60;
    const dayOk = (x) => x >= d[0] && x <= d[1];
    if (dayOk(day) && hr >= h[0] && hr < h[1]) return { open: true };
    const at = h[0] === 0 ? '12am' : h[0] < 12 ? h[0] + 'am' : h[0] === 12 ? '12pm' : h[0] - 12 + 'pm';
    const zone = +el.dataset.tz === 330 ? ' IST' : '';
    const today = dayOk(day) && hr < h[0];
    let next = day; if (!today) { do { next = (next + 1) % 7; } while (!dayOk(next)); }
    const when = today ? '' : next === (day + 1) % 7 ? 'Tomorrow ' : DAY[next] + ' ';
    return { open: false, text: `Closed Now — Opens ${when}at ${at}${zone}` };
  }
  function paintOpen() {
    $$('.ct-of').forEach((o) => {
      const s = openState(o), b = $('.ct-open', o);
      b.classList.toggle('is-closed', !s.open);
      $('em', b).textContent = s.open ? 'Open Now' : s.text;
    });
  }
  paintOpen();
  setInterval(paintOpen, 60000);

  const ofs = $$('.ct-of'), pins = $$('.ct-pin'), labs = $$('.ct-pin-lab'), intlChip = $('.ct-map-intl');
  function lightOffice(k) {
    ofs.forEach((o) => o.classList.toggle('is-on', o.dataset.of === k));
    labs.forEach((l) => l.classList.toggle('is-on', l.dataset.of === k));
    intlChip.classList.toggle('is-on', k === 'intl');
    pins.forEach((p) => {
      const on = p.dataset.of === k;
      if (!RM()) gsap.to($('.ct-pin-dot', p), { attr: { r: on ? (p.classList.contains('is-big') ? 12 : 10) : (p.classList.contains('is-big') ? 9 : 7) }, duration: 0.35, ease: 'back.out(2)', overwrite: true });
    });
  }
  const resting = () => lightOffice('hq');
  ofs.forEach((o) => {
    o.addEventListener('mouseenter', () => lightOffice(o.dataset.of));
    o.addEventListener('focusin', () => lightOffice(o.dataset.of));
  });
  pins.forEach((p) => {
    p.addEventListener('mouseenter', () => lightOffice(p.dataset.of));
    p.addEventListener('focus', () => lightOffice(p.dataset.of));
    p.addEventListener('click', () => { const o = $(`.ct-of[data-of="${p.dataset.of}"]`); flashCard(o); });
    p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); p.dispatchEvent(new Event('click')); } });
  });
  intlChip.addEventListener('mouseenter', () => lightOffice('intl'));
  $('.ct-of-card').addEventListener('mouseleave', resting);
  const flashCard = (o) => { if (!RM()) gsap.fromTo(o, { scale: 0.98 }, { scale: 1, duration: 0.5, ease: 'back.out(2.4)', clearProps: 'transform' }); };

  // reveal: cards slide in, map dots fade up, pins drop in, then the head office lights up
  gsap.fromTo('.ct-of-card', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.ct-of-card', start: 'top 82%' } });
  if (!RM()) {
    gsap.fromTo('.ct-of', { x: -24, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.1, duration: 0.55, ease: 'power3.out', delay: 0.2, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.ct-of-card', start: 'top 82%' } });
    gsap.fromTo('.ct-dots circle', { opacity: 0 }, { opacity: 1, duration: 0.5, stagger: { each: 0.0012, from: 'random' }, delay: 0.2, scrollTrigger: { trigger: '.ct-of-card', start: 'top 82%' } });
    gsap.fromTo('.ct-pin', { opacity: 0, y: -30 }, { opacity: 1, y: 0, stagger: 0.15, duration: 0.6, ease: 'bounce.out', delay: 0.9, scrollTrigger: { trigger: '.ct-of-card', start: 'top 82%', onEnter: () => setTimeout(resting, 1500) } });
  } else resting();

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
  gsap.utils.toArray('.ct-form-sec .sec-head, .ct-offices .sec-head').forEach((el) => {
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
