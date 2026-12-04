// ManageGo site behaviour: smooth scroll, one reveal per fold, a slow push-in on the renders,
// page transitions, the mobile menu, the pricing illustration and the demo form.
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
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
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

/* ---------- Renders: a slow push-in as each one comes into view (a still without motion) ---------- */
const stills = [...document.querySelectorAll('.media img')];
if (motion && !lowPower && stills.length) {
  let queued = false;
  const draw = () => {
    queued = false;
    const vh = window.innerHeight;
    stills.forEach((img) => {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      // 0 as the render enters at the bottom of the screen, 1 once its centre reaches the middle.
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.5 + r.height * 0.5)));
      img.style.setProperty('--p', p.toFixed(3));
    });
  };
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  if (lenis) lenis.on('scroll', schedule);
  schedule();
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
