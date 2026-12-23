  /* =========================================================
     2 · HOW IT WORKS — pinned scroll, clock 0→60s
     ========================================================= */
  const clockEl = $('[data-clock]');
  const items = $$('.how-item');
  const list = $('.how-list');
  const thresholds = [0, 5, 20, 40, 58]; // seconds each step lights up

  ScrollTrigger.create({
    trigger: '.how',
    start: 'top top',
    end: '+=1400',
    pin: true,
    scrub: reduceMotion.matches ? false : 0.6,
    onUpdate: (self) => {
      const s = Math.round(self.progress * 60);
      clockEl.textContent = s;
      list.style.setProperty('--fill', self.progress * 100 + '%');
      items.forEach((it, k) => it.classList.toggle('is-on', s >= thresholds[k]));
    },
  });
  gsap.from('.how-left > *', {
    y: 30, opacity: 0, stagger: 0.1, duration: 0.7, ease: 'power3.out',
    scrollTrigger: { trigger: '.how', start: 'top 70%' },
  });

