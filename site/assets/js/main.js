// ManageGo site behaviour: smooth scroll, one reveal per fold, scroll-scrubbed render
// sequences, page transitions, the mobile menu, the pricing illustration and the demo form.
const root = document.documentElement;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const conn = navigator.connection || {};
const lowPower = Boolean(conn.saveData) || (navigator.deviceMemory && navigator.deviceMemory <= 2) || new URLSearchParams(location.search).has('still');
const motion = !reduce;
if (motion) root.classList.add('motion');

/* ---------- Smooth scroll ---------- */
let lenis = null;
if (motion && window.Lenis) {
  lenis = new window.Lenis({ lerp: 0.085, anchors: { offset: -90 } });
  if (window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    lenis.on('scroll', window.ScrollTrigger.update);
    window.gsap.ticker.add((t) => lenis.raf(t * 1000));
    window.gsap.ticker.lagSmoothing(0);
  } else {
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
}
window.__mgLenis = lenis;

/* ---------- Navigation ---------- */
const nav = document.querySelector('.nav');
const onScrollNav = () => nav && nav.classList.toggle('is-scrolled', window.scrollY > 8);
window.addEventListener('scroll', onScrollNav, { passive: true }); onScrollNav();
const menuBtn = document.querySelector('.nav__menu');
const sheet = document.getElementById('nav-sheet');
if (menuBtn && sheet) {
  menuBtn.addEventListener('click', () => {
    const open = menuBtn.getAttribute('aria-expanded') === 'true';
    menuBtn.setAttribute('aria-expanded', String(!open));
    menuBtn.textContent = open ? 'Menu' : 'Close';
    sheet.hidden = open;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !sheet.hidden) { sheet.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); menuBtn.textContent = 'Menu'; menuBtn.focus(); }
  });
}

/* ---------- One reveal per fold ---------- */
const reveals = document.querySelectorAll('.reveal');
if (motion && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -12% 0px' });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add('is-in'));
}

/* ---------- Render sequences: layers assemble as you scroll, the still is the payoff ---------- */
const seqs = [...document.querySelectorAll('.media[data-seq]')];
if (motion && !lowPower && seqs.length) {
  const state = new Map();
  const load = (fig) => {
    if (state.has(fig)) return;
    const n = Number(fig.dataset.frames || 12);
    const base = fig.dataset.seq;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    fig.appendChild(canvas);
    const s = { n, frames: new Array(n), loaded: 0, canvas, ctx: canvas.getContext('2d'), last: -1 };
    state.set(fig, s);
    for (let i = 0; i < n; i++) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { s.frames[i] = img; s.loaded++; schedule(); };
      img.src = `${base}/${String(i).padStart(2, '0')}.webp`;
    }
  };
  const near = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { load(e.target); near.unobserve(e.target); } });
  }, { rootMargin: '120% 0px' });
  seqs.forEach((f) => near.observe(f));

  let queued = false;
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  function draw() {
    queued = false;
    const vh = window.innerHeight;
    state.forEach((s, fig) => {
      const r = fig.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) return;
      if (s.loaded < s.n) return;
      // 0 when the media enters at the bottom, 1 when its centre reaches the middle of the screen.
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.5 + r.height * 0.5)));
      const i = Math.round(p * (s.n - 1));
      const done = p >= 0.995;
      fig.classList.toggle('is-scrubbing', !done);
      if (i === s.last && !done) return;
      s.last = i;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
      if (s.canvas.width !== w || s.canvas.height !== h) { s.canvas.width = w; s.canvas.height = h; }
      const img = s.frames[i];
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
      s.ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    });
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  if (lenis) lenis.on('scroll', schedule);
}

/* ---------- Page transitions (the wordmark stays put) ---------- */
if (motion) {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target && a.target !== '_self') return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && url.hash)) return;
    if (!/\.html$|\/$/.test(url.pathname)) return;
    e.preventDefault();
    root.classList.add('is-leaving');
    setTimeout(() => { location.href = url.href; }, 520);
  });
  window.addEventListener('pageshow', (e) => { if (e.persisted) root.classList.remove('is-leaving'); });
}

/* ---------- Pricing illustration ---------- */
(function initCalc() {
  const range = document.getElementById('units');
  if (!range) return;
  const out = document.getElementById('units-out');
  const amount = document.querySelector('.calc__amount');
  const per = document.querySelector('.calc__per');
  const formula = document.getElementById('calc-formula');
  const money = (n) => '$' + n.toLocaleString('en-US');
  const PER_UNIT = 1;   // starting price, per unit per month
  const MINIMUM = 200;  // monthly minimum
  function update() {
    const units = Number(range.value);
    const base = units * PER_UNIT;
    const u = units.toLocaleString('en-US');
    out.textContent = `${u} units`;
    amount.textContent = money(Math.max(MINIMUM, base));
    per.textContent = base < MINIMUM ? 'per month, the monthly minimum' : 'per month';
    formula.textContent = base < MINIMUM
      ? `${u} units × $${PER_UNIT} = ${money(base)}, below the ${money(MINIMUM)} minimum`
      : `${u} units × $${PER_UNIT} = ${money(base)}`;
    range.style.setProperty('--fill', ((units - range.min) / (range.max - range.min)) * 100 + '%');
  }
  range.addEventListener('input', update);
  update();
})();

/* ---------- Demo form: layout only, nothing is sent ---------- */
(function initForm() {
  const form = document.querySelector('form[data-preview-form]');
  if (!form) return;
  const status = form.querySelector('.form__status');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    status.hidden = false;
    status.textContent = 'This is a design preview, so nothing was sent. On the live site this request goes to the ManageGo team.';
    status.focus();
  });
})();

if (window.ScrollTrigger) {
  window.addEventListener('load', () => window.ScrollTrigger.refresh());
}
