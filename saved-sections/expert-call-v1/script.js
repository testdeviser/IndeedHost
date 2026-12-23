  /* =========================================================
     7 · FREE EXPERT CALL — topics + lead form
     ========================================================= */
  const MG = {
    plan: ['Which plan fits your business', 'How much storage you need', 'Picking the right domain', 'Yearly vs. monthly billing', 'What is included for free', 'Upgrading later'],
    wp: ['Installing WordPress for you', 'Choosing a theme', 'Must-have plugins', 'Speed & caching', 'Daily backups', 'Security basics'],
    mail: ['you@yourbusiness.com inboxes', 'Setup on phone & laptop', 'Moving old emails', 'Spam protection', 'Shared team inboxes', 'Email forwarding'],
    dns: ['Connecting your domain', 'DNS records explained', 'Subdomains', 'Domain transfer', 'Privacy protection', 'Auto-renew settings'],
  };
  const mgList = $('[data-mg-list]');
  function renderMg(key, animate) {
    const draw = () => {
      mgList.innerHTML = MG[key].map((t) => `<li>${t}</li>`).join('');
      if (animate && !RM()) gsap.fromTo(mgList.children, { y: 12, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.07, duration: 0.35, ease: 'power2.out' });
    };
    if (animate && !RM() && mgList.children.length) gsap.to(mgList.children, { opacity: 0, y: -8, stagger: 0.03, duration: 0.15, onComplete: draw });
    else draw();
  }
  $$('.mg-chip').forEach((c) => c.addEventListener('click', () => {
    $$('.mg-chip').forEach((x) => x.classList.toggle('is-on', x === c));
    renderMg(c.dataset.mg, true);
  }));
  renderMg('plan', false);
  ScrollTrigger.create({ trigger: '.mg-card', start: 'top 70%', once: true, onEnter: () => renderMg($('.mg-chip.is-on').dataset.mg, true) });

  const mgForm = $('#mgForm'), mgDone = $('.mg-done');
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
    gsap.timeline()
      .to(mgForm, { autoAlpha: 0, y: -16, duration: RM() ? 0 : 0.35 })
      .set(mgDone, { autoAlpha: 1 })
      .fromTo('.mg-done > *', { y: 14, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: RM() ? 0 : 0.4 })
      .to('.done-ring circle', { strokeDashoffset: 0, duration: RM() ? 0 : 0.6 }, '<')
      .to('.done-ring path', { strokeDashoffset: 0, duration: RM() ? 0 : 0.4 });
  });
  $('[data-mg-reset]').addEventListener('click', () => {
    mgForm.reset();
    gsap.set('.done-ring circle', { strokeDashoffset: 151 });
    gsap.set('.done-ring path', { strokeDashoffset: 40 });
    gsap.set(mgDone, { autoAlpha: 0 });
    gsap.fromTo(mgForm, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: RM() ? 0 : 0.35 });
  });
  gsap.from('.mg-card', { y: 60, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.migrate', start: 'top 80%' } });

