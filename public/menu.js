/* Small-screen behaviour of the site pages (styles: app/responsive.css).
   The header menu: the three-line button opens and closes a full-screen list of links under the header. */
(() => {
  const nav = document.querySelector('header.nav');
  const btn = nav && nav.querySelector('.nav-burger');
  const panel = nav && nav.querySelector('.nav-links');
  if (!btn || !panel) return;

  const isOpen = () => nav.classList.contains('is-open');
  // the menu starts at the header's bottom edge and fills the rest of the screen
  const fit = () => { if (isOpen()) nav.style.setProperty('--menu-top', Math.max(0, nav.getBoundingClientRect().bottom) + 'px'); };
  const set = (open) => {
    nav.classList.toggle('is-open', open);
    // the page behind does not scroll; its scrollbar's space stays, so nothing moves sideways
    const root = document.documentElement;
    if (open) root.classList.toggle('keep-bar', innerWidth > root.clientWidth);
    root.classList.toggle('menu-open', open);
    fit();
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };

  btn.addEventListener('click', () => set(!isOpen()));
  panel.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  document.addEventListener('click', (e) => { if (isOpen() && !panel.contains(e.target) && !btn.contains(e.target)) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { set(false); btn.focus(); } });
  new ResizeObserver(fit).observe(nav);
  addEventListener('scroll', fit, { passive: true });
  // back to the normal header when the window gets wide enough for it
  matchMedia('(min-width: 1100px)').addEventListener('change', (e) => {
    if (!e.matches) return;
    set(false);
    panel.removeAttribute('style'); // left by the entrance animation
  });
})();

/* FAQ sections on tablets and phones: the answer card sits right under the chosen question.
   On wider screens it goes back to its own column beside the list. The site script (ih.js) still fills it in. */
document.querySelectorAll('.faq-list').forEach((list) => {
  const panel = list.closest('section').querySelector('.faq-panel');
  if (!panel) return;
  const body = panel.parentElement;
  const small = matchMedia('(max-width: 1023px)');

  const place = () => {
    if (!small.matches) { if (panel.parentElement !== body) body.append(panel); return; }
    const on = list.querySelector('.fq[aria-selected="true"]');
    if (!on || on.nextElementSibling === panel) return;
    const inView = panel.parentElement === list, before = on.getBoundingClientRect().top;
    on.after(panel);
    // keep the tapped question where it was on the screen
    if (inView) window.scrollBy({ top: on.getBoundingClientRect().top - before, behavior: 'instant' });
  };

  new MutationObserver(place).observe(list, { subtree: true, attributes: true, attributeFilter: ['aria-selected'] });
  small.addEventListener('change', place);
  place();
});

/* Rows of cards you swipe on phones (app/responsive.css): small marks underneath show which card you are on.
   When the site script makes a plan card glow ("Get Business" in the hero), the row slides to that card. */
(() => {
  const phone = matchMedia('(max-width: 767px)');
  document.querySelectorAll('.plan-cards, .bento, .bl-grid:not(.nb-grid), .cs-vgrid, .nc-of-grid, .ho-grid').forEach((row) => {
    const cards = [...row.children];
    if (cards.length < 2) return;
    const dots = document.createElement('div');
    dots.className = 'sw-dots';
    dots.setAttribute('aria-hidden', 'true');
    dots.append(...cards.map(() => document.createElement('i')));
    row.after(dots);

    const start = (c) => c.offsetLeft - cards[0].offsetLeft;
    const mark = () => {
      const end = row.scrollLeft >= row.scrollWidth - row.clientWidth - 4 && row.scrollLeft > 0;
      let on = 0;
      cards.forEach((c, i) => { if (Math.abs(start(c) - row.scrollLeft) < Math.abs(start(cards[on]) - row.scrollLeft)) on = i; });
      if (end) on = cards.length - 1;
      [...dots.children].forEach((d, i) => d.classList.toggle('is-on', i === on));
    };
    row.addEventListener('scroll', mark, { passive: true });
    mark();

    if (!row.matches('.plan-cards')) return;
    let last = null, at = 0;
    new MutationObserver((list) => {
      const card = list.map((m) => m.target).find((c) => c.style.boxShadow);
      if (!phone.matches || !card || (card === last && Date.now() - at < 4000)) return;
      last = card; at = Date.now();
      row.scrollTo({ left: start(card), behavior: 'smooth' });
    }).observe(row, { subtree: true, attributes: true, attributeFilter: ['style'] });
  });
})();

/* Phones: the review wall is one long row, too many cards for dots: a progress bar with "01 / 15" underneath.
   It starts over when a filter shows other reviews. */
document.querySelectorAll('.cs-grid').forEach((row) => {
  const bar = document.createElement('div');
  bar.className = 'sw-bar';
  bar.setAttribute('aria-hidden', 'true');
  bar.innerHTML = '<span><i></i></span><b></b>';
  row.after(bar);
  const fill = bar.querySelector('i'), count = bar.querySelector('b'), two = (n) => String(n).padStart(2, '0');
  let total = 0;
  const mark = () => {
    const room = row.scrollWidth - row.clientWidth, at = room > 4 ? Math.min(1, Math.max(0, row.scrollLeft / room)) : 0;
    const now = Math.round(at * (total - 1)) + 1;
    fill.style.width = `${(now / total) * 100}%`;
    count.textContent = `${two(now)} / ${two(total)}`;
  };
  const refill = () => {
    total = row.querySelectorAll('.tm:not([hidden])').length;
    bar.hidden = total < 2;
    row.scrollTo({ left: 0, behavior: 'instant' });
    if (total) mark();
  };
  row.addEventListener('scroll', mark, { passive: true });
  addEventListener('resize', mark);
  new MutationObserver(refill).observe(row, { subtree: true, childList: true });
  refill();
});

/* Phones: tabs sit in one line that scrolls sideways. When the active tab changes (a tap, or the demo moving on by itself)
   the line slides to it. The Promise and Dashboard tabs show their sentence underneath. */
(() => {
  const phone = matchMedia('(max-width: 767px)'), still = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('.cmp-pick, .pr-list, .cp-tabs, .faq-cats, .cs-tabs, .dx-ptabs, .nf-cats').forEach((row) => {
    const small = row.matches('.nf-cats') ? matchMedia('(max-width: 1023px)') : phone;   // Help Center: one row on tablets too
    const tabs = [...row.querySelectorAll(':scope > button')];
    let notes = [];
    if (row.matches('.pr-list, .cp-tabs')) {
      const box = document.createElement('div');
      box.className = 'tab-notes';
      notes = tabs.map((t) => {
        const p = document.createElement('p');
        p.textContent = t.querySelector('small, .cp-more p')?.textContent ?? '';
        box.append(p);
        return p;
      });
      row.after(box);
    }
    let last = -1;
    const follow = (smooth) => {
      const i = tabs.findIndex((t) => t.classList.contains('is-on'));
      if (i < 0 || (smooth && i === last)) return;
      last = i;
      notes.forEach((p, k) => p.classList.toggle('is-on', k === i));
      if (!small.matches) return;
      const t = tabs[i].getBoundingClientRect(), r = row.getBoundingClientRect();
      row.scrollTo({ left: row.scrollLeft + t.left - r.left - (r.width - t.width) / 2, behavior: smooth && !still.matches ? 'smooth' : 'instant' });
    };
    new MutationObserver(() => follow(true)).observe(row, { subtree: true, attributes: true, attributeFilter: ['class'] });
    small.addEventListener('change', () => follow(false));
    follow(false);
  });
})();

/* Phones: the numbers under the hero run in an endless loop. Two hidden-from-readers copies fill the line. */
document.querySelectorAll('.hero-band > .hb-stats').forEach((list) => {
  for (let k = 0; k < 2; k++) {
    const copy = list.cloneNode(true);
    copy.classList.add('hb-copy');
    copy.setAttribute('aria-hidden', 'true');
    copy.querySelectorAll('[style]').forEach((e) => e.removeAttribute('style')); // left by the entrance animation
    copy.querySelectorAll('[data-e]').forEach((e) => e.removeAttribute('data-e'));
    list.after(copy);
  }
});

/* Phones: a hint that is too long for its box ("Search posts, e.g. SSL…") keeps only the part before the example. */
(() => {
  const phone = matchMedia('(max-width: 767px)'), pen = document.createElement('canvas').getContext('2d');
  document.querySelectorAll('#ih-page input[placeholder*=", e.g."]').forEach((box) => {
    let full = box.placeholder, short = '';
    const fit = () => {
      const c = getComputedStyle(box), room = box.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight);
      pen.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
      short = full.split(', e.g.')[0];
      const text = phone.matches && room > 0 && pen.measureText(full).width > room ? short : full;
      if (box.placeholder !== text) box.placeholder = text;
    };
    // the page's own script may put in another hint, e.g. when "Transfer" is picked
    new MutationObserver(() => { if (box.placeholder !== short && box.placeholder !== full) { full = box.placeholder; fit(); } })
      .observe(box, { attributes: true, attributeFilter: ['placeholder'] });
    addEventListener('resize', fit);
    document.fonts.ready.then(fit);
    fit();
  });
})();
