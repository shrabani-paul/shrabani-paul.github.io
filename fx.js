/* Shared interactions: scroll progress, nav state, reveal on scroll, counters,
   cursor spotlight on cards, hero circuit canvas, rotating role text, portrait tilt. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doc = document.documentElement;

  // scroll progress bar + nav state
  const bar = document.createElement('div'); bar.className = 'progress'; document.body.prepend(bar);
  const nav = document.querySelector('nav');
  const onScroll = () => {
    const max = doc.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    nav && nav.classList.toggle('scrolled', scrollY > 24);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // reveal on scroll
  const auto = '.dcert, .gitem, .vcard, .band h2, .tl > li, .pcard, .xcard, .panel, .feature, .sub, .skills > div, .interests, .about p, figure, .fcard, .wcard, .jstep, .cta-inner, table, details, .sec-head, .rtxt, .rart img, .marquee';
  document.querySelectorAll(auto).forEach(el => { if (!el.closest('.hero, .h-hero')) el.classList.add('rv'); });
  const groups = new Map();
  document.querySelectorAll('.rv').forEach(el => {
    const p = el.parentElement; const i = groups.get(p) || 0; groups.set(p, i + 1);
    el.style.setProperty('--d', `${Math.min(i, 6) * 70}ms`);
  });
  if (reduce || !('IntersectionObserver' in window)) {
    document.querySelectorAll('.rv').forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    document.querySelectorAll('.rv').forEach(el => io.observe(el));
  }

  // counters: <b data-count="3.618" data-dec="3">
  const runCount = el => {
    const end = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || '', pre = el.dataset.prefix || '';
    if (reduce) { el.textContent = pre + end.toFixed(dec) + suf; return; }
    const t0 = performance.now(), dur = 1400;
    const step = t => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = pre + (end * e).toFixed(dec) + suf;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const cio = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); }
  }), { threshold: 0.6 }) : null;
  document.querySelectorAll('[data-count]').forEach(el => cio ? cio.observe(el) : runCount(el));

  // cursor spotlight on cards
  document.addEventListener('pointermove', e => {
    const c = e.target.closest && e.target.closest('.pcard, .xcard, .fcard, .wcard, .panel, .skills > div, .feature, .sub');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${e.clientX - r.left}px`);
    c.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });

  // rotating role text
  const rot = document.querySelector('[data-rotate]');
  if (rot) {
    const words = JSON.parse(rot.dataset.rotate); let i = 0;
    if (!reduce) setInterval(() => {
      rot.classList.add('out');
      setTimeout(() => { i = (i + 1) % words.length; rot.textContent = words[i]; rot.classList.remove('out'); }, 380);
    }, 2600);
  }

  // portrait tilt
  const tilt = document.querySelector('[data-tilt]');
  if (tilt && !reduce && matchMedia('(pointer:fine)').matches) {
    const box = tilt.closest('header') || document.body;
    box.addEventListener('pointermove', e => {
      const r = box.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      tilt.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
    });
    box.addEventListener('pointerleave', () => tilt.style.transform = '');
  }

  // hero circuit canvas: grid nodes with travelling signal pulses, brighter near the cursor
  const cv = document.querySelector('canvas.circuit');
  if (cv) {
    const ctx = cv.getContext('2d'); let W, H, dpr, G = 44, pulses = [], mouse = { x: -999, y: -999 };
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size(); addEventListener('resize', size);
    cv.parentElement.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    cv.parentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
    const spawn = () => {
      const horiz = Math.random() < 0.5;
      const x = Math.floor(Math.random() * (W / G)) * G, y = Math.floor(Math.random() * (H / G)) * G;
      const dir = Math.random() < 0.5 ? -1 : 1, len = (3 + Math.floor(Math.random() * 6)) * G;
      pulses.push({ x, y, horiz, dir, len, t: 0, sp: 0.9 + Math.random() * 1.4, hue: Math.random() < 0.75 ? '90,169,255' : '240,163,91' });
    };
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      for (let x = G / 2; x < W; x += G) for (let y = G / 2; y < H; y += G) {
        const d = Math.hypot(x - mouse.x, y - mouse.y), a = 0.10 + Math.max(0, 1 - d / 220) * 0.55;
        ctx.fillStyle = `rgba(140,170,220,${a})`; ctx.fillRect(x - 1, y - 1, 2, 2);
      }
      if (pulses.length < Math.min(26, W / 50) && Math.random() < 0.25) spawn();
      pulses = pulses.filter(p => p.t < p.len + 90);
      for (const p of pulses) {
        p.t += p.sp * 2.2;
        const head = Math.min(p.t, p.len), tail = Math.max(0, p.t - 90);
        const x0 = G / 2 + p.x + (p.horiz ? p.dir * tail : 0), y0 = G / 2 + p.y + (p.horiz ? 0 : p.dir * tail);
        const x1 = G / 2 + p.x + (p.horiz ? p.dir * head : 0), y1 = G / 2 + p.y + (p.horiz ? 0 : p.dir * head);
        const gr = ctx.createLinearGradient(x0, y0, x1, y1);
        gr.addColorStop(0, `rgba(${p.hue},0)`); gr.addColorStop(1, `rgba(${p.hue},.85)`);
        ctx.strokeStyle = gr; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        if (p.t <= p.len) { ctx.fillStyle = `rgba(${p.hue},1)`; ctx.beginPath(); ctx.arc(x1, y1, 2.2, 0, 7); ctx.fill(); }
      }
      if (!document.hidden) requestAnimationFrame(draw); else setTimeout(() => requestAnimationFrame(draw), 400);
    };
    if (!reduce) requestAnimationFrame(draw);
  }
})();
