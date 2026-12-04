// ManageGo design preview: motion, 3D stage and small interactions.
// Everything degrades: no JS shows all content, no WebGL shows a poster,
// reduced motion gets a still tower and no scroll-driven movement.

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
const LenisCtor = window.Lenis;
const motion = !reduceMotion && !!gsap && !!ScrollTrigger;

if (motion) root.classList.add('motion');

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (e0, e1, x) => { const t = clamp01((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const isNarrow = () => window.innerWidth <= 860;

/* ---------- Chrome height (preview note + nav), used for the hero ---------- */
function setChrome() {
  const nav = document.querySelector('.nav');
  const note = document.querySelector('.preview-note');
  const h = (note ? note.offsetHeight : 0) + (nav ? nav.offsetHeight : 0);
  root.style.setProperty('--chrome', h + 'px');
}
setChrome();
window.addEventListener('resize', setChrome);

/* ---------- Smooth scroll ---------- */
let lenis = null;
if (motion) {
  gsap.registerPlugin(ScrollTrigger);
  if (LenisCtor) {
    lenis = new LenisCtor({ lerp: 0.085, anchors: { offset: -84 } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }
}

/* ---------- 3D stage ---------- */
// Loads in parallel; the rest of the page does not wait for Three.js.
let stage = null;
const stageState = { p: reduceMotion || !motion ? 1 : 0, closing: 0 };
initStage().then((s) => {
  stage = s;
  s.setProgress(stageState.p);
  s.setClosing(stageState.closing);
  window.__mgStage = s;
}).catch((err) => {
  console.warn('3D stage unavailable:', err);
  document.querySelector('.stage')?.classList.add('no-webgl');
});

async function initStage() {
  const stageEl = document.querySelector('.stage');
  const canvas = stageEl.querySelector('.stage__canvas');
  const probe = document.createElement('canvas');
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('WebGL not supported');

  const THREE = await import('three');
  const { RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js');
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.setClearColor(0xffffff, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping ?? THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  if ('environmentIntensity' in scene) scene.environmentIntensity = 0.9;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  // Light: one soft key from upper left, a quiet sky fill.
  const key = new THREE.DirectionalLight(0xffffff, 2.0);
  key.position.set(-5, 15, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(isNarrow() ? 1024 : 2048, isNarrow() ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 50 });
  key.shadow.radius = 20;
  key.shadow.blurSamples = 24;
  key.shadow.bias = -0.0004;
  scene.add(key);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe6e9f0, 0.55));
  const rim = new THREE.DirectionalLight(0xfff4e2, 0.6);
  rim.position.set(8, 6, -6);
  scene.add(rim);

  // Ground: soft cast shadow plus a contact shadow so the tower sits.
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: 0x14234a, opacity: 0.13 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const contactTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    grd.addColorStop(0, 'rgba(20,35,74,0.55)');
    grd.addColorStop(0.45, 'rgba(20,35,74,0.18)');
    grd.addColorStop(1, 'rgba(20,35,74,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.002;
  scene.add(contact);

  // Materials: ink plinth, porcelain floor plates and fins, tinted glass, brass crown.
  const porcelain = new THREE.MeshPhysicalMaterial({ color: 0xf4f5f8, roughness: 0.36, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.3 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xa4adbb, roughness: 0.12, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.35 });
  const ink = new THREE.MeshPhysicalMaterial({ color: 0x14234a, roughness: 0.26, metalness: 0.05, clearcoat: 0.8, clearcoatRoughness: 0.18 });
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xcfa560, metalness: 1, roughness: 0.26, clearcoat: 0.35, clearcoatRoughness: 0.2 });

  const tower = new THREE.Group();
  scene.add(tower);

  const PLINTH_H = 0.3;
  const PLATE_H = 0.09;
  const CORE_H = 0.4;
  const FLOOR_H = PLATE_H + CORE_H;
  const N = 10;
  const W = 2.1;

  const plinth = new THREE.Mesh(new RoundedBoxGeometry(W + 0.5, PLINTH_H, W + 0.5, 5, 0.07), ink);
  plinth.position.y = PLINTH_H / 2;
  plinth.castShadow = true;
  tower.add(plinth);

  const plateGeo = new RoundedBoxGeometry(W, PLATE_H, W, 4, 0.04);
  const coreGeo = new RoundedBoxGeometry(W - 0.3, CORE_H, W - 0.3, 3, 0.03);
  const finGeo = new THREE.BoxGeometry(0.022, CORE_H, 0.07);

  // Fin positions around the glass core: thin vertical mullions.
  const finMatrices = [];
  {
    const half = (W - 0.3) / 2 + 0.025;
    const count = 9;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3(1, 1, 1);
    for (let side = 0; side < 4; side++) {
      const angle = side * Math.PI / 2;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle);
      for (let k = 0; k < count; k++) {
        const u = -half + 0.12 + (k * (2 * half - 0.24)) / (count - 1);
        const p = new THREE.Vector3(u, 0, half).applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
        finMatrices.push(m.clone().compose(p, q, s));
      }
    }
  }

  const floors = [];
  for (let i = 0; i < N; i++) {
    const floor = new THREE.Group();
    const core = new THREE.Mesh(coreGeo, glass);
    core.position.y = CORE_H / 2;
    core.castShadow = true;
    const fins = new THREE.InstancedMesh(finGeo, porcelain, finMatrices.length);
    finMatrices.forEach((mat, idx) => fins.setMatrixAt(idx, mat));
    fins.position.y = CORE_H / 2;
    fins.castShadow = true;
    const plate = new THREE.Mesh(plateGeo, porcelain);
    plate.position.y = CORE_H + PLATE_H / 2;
    plate.castShadow = true;
    floor.add(core, fins, plate);
    tower.add(floor);
    floors.push(floor);
  }

  const crown = new THREE.Group();
  const crownPlate = new THREE.Mesh(new RoundedBoxGeometry(W + 0.1, 0.12, W + 0.1, 5, 0.05), brass);
  crownPlate.castShadow = true;
  const crownCap = new THREE.Mesh(new RoundedBoxGeometry(W - 0.8, 0.14, W - 0.8, 4, 0.045), brass);
  crownCap.position.y = 0.13;
  crownCap.castShadow = true;
  crown.add(crownPlate, crownCap);
  tower.add(crown);

  // State. "goal" is set by scroll; "cur" eases toward it every frame.
  const goal = { p: reduceMotion ? 1 : 0, closing: 0 };
  const cur = { p: reduceMotion ? 1 : 0, closing: 0 };
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let spin = 0.0;

  function layout(p, t) {
    const twist = lerp(0.78, 0, smooth(0.0, 0.58, p));
    const gap = lerp(0.17, 0, smooth(0.08, 0.62, p));
    const settle = smooth(0.42, 0.86, p);
    let y = PLINTH_H;
    for (let i = 0; i < N; i++) {
      const f = floors[i];
      const k = i / (N - 1);
      f.position.y = y + gap * (i + 1);
      f.rotation.y = twist * k;
      y += FLOOR_H;
    }
    const top = PLINTH_H + N * FLOOR_H + gap * N;
    const hover = (1 - settle) * (1.1 + Math.sin(t * 0.9) * 0.06);
    crown.position.y = top + 0.065 + hover;
    crown.rotation.y = twist + lerp(0.85, 0, settle);
    crown.rotation.x = lerp(0.1, 0, settle) * Math.sin(t * 0.6 + 0.4);
  }

  function frameCamera(p, closing) {
    const narrow = isNarrow();
    const az = lerp(0.62, 0.16, smooth(0, 1, p)) + lerp(0, -0.38, closing) + pointer.x * 0.07;
    const el = lerp(0.34, 0.2, smooth(0, 1, p)) + lerp(0, -0.1, closing) + pointer.y * 0.035;
    const pe = smooth(0, 1, p);
    const dist = (narrow ? lerp(46, 31, pe) : lerp(21.5, 17.2, pe)) + lerp(0, -1.4, closing);
    const target = new THREE.Vector3(0, lerp(4.1, 3.05, pe) + lerp(0, -0.15, closing), 0);
    camera.position.set(
      target.x + Math.sin(az) * Math.cos(el) * dist,
      target.y + Math.sin(el) * dist,
      target.z + Math.cos(az) * Math.cos(el) * dist,
    );
    camera.lookAt(target);
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 860 ? 1.5 : 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Composition: tower to the right on wide screens, near the top on narrow ones.
    if (w > 860) camera.setViewOffset(w, h, -w * 0.21, -h * 0.045, w, h);
    else camera.setViewOffset(w, h, 0, h * 0.145, w, h);
    camera.updateProjectionMatrix();
    renderOnce();
  }

  let lastT = performance.now();
  let visible = true;
  let running = false;

  function renderFrame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const t = now / 1000;
    const ease = 1 - Math.exp(-dt * (reduceMotion ? 1000 : 3.2));
    cur.p += (goal.p - cur.p) * ease;
    cur.closing += (goal.closing - cur.closing) * ease;
    pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 2));
    pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 2));
    if (!reduceMotion) spin += dt * 0.05;
    tower.rotation.y = spin;
    layout(cur.p, reduceMotion ? 0 : t);
    frameCamera(cur.p, cur.closing);
    renderer.render(scene, camera);
  }

  function renderOnce() { renderFrame(performance.now()); }

  function loop(now) {
    if (!running) return;
    if (visible && !document.hidden) renderFrame(now);
    else lastT = now;
    requestAnimationFrame(loop);
  }

  window.addEventListener('resize', resize);
  resize();
  renderOnce();
  stageEl.classList.add('is-ready');

  if (!reduceMotion) {
    running = true;
    requestAnimationFrame(loop);
    if (window.matchMedia('(pointer: fine)').matches) {
      window.addEventListener('pointermove', (e) => {
        pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
        pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });
    }
  }

  // Only render while the hero or the closing section shows the stage.
  const seen = new Map();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => seen.set(e.target, e.isIntersecting));
    visible = [...seen.values()].some(Boolean);
  }, { threshold: 0 });
  document.querySelectorAll('.hero, .closing').forEach((el) => io.observe(el));

  return {
    setProgress(p) { goal.p = clamp01(p); if (reduceMotion) renderOnce(); },
    setClosing(c) { goal.closing = clamp01(c); },
    renderOnce,
    snapshot() { renderOnce(); return renderer.domElement.toDataURL('image/png'); },
  };
}

/* ---------- Hero: pinned story driven by scroll ---------- */
(function initHero() {
  const slot = document.querySelector('.hero__slot');
  const items = slot ? [...slot.querySelectorAll('.hero__story li')] : [];
  if (!motion) return;

  let active = -2;
  const setStory = (p) => {
    const idx = p < 0.1 ? -1 : p < 0.4 ? 0 : p < 0.72 ? 1 : 2;
    slot.style.setProperty('--story', clamp01((p - 0.1) / 0.85).toFixed(3));
    if (idx === active) return;
    active = idx;
    slot.style.setProperty('--story-on', idx >= 0 ? '1' : '0');
    slot.classList.toggle('is-story', idx >= 0);
    items.forEach((li, i) => li.classList.toggle('is-active', i === idx));
  };
  setStory(0);

  ScrollTrigger.create({
    trigger: '.hero',
    start: () => `top ${document.querySelector('.nav').offsetHeight}px`,
    end: () => '+=' + Math.round(window.innerHeight * 1.35),
    pin: true,
    scrub: true,
    invalidateOnRefresh: true,
    onUpdate: (self) => { stageState.p = self.progress; stage?.setProgress(self.progress); setStory(self.progress); },
  });

  gsap.from('.hero__title, .hero__slot, .hero__actions', {
    opacity: 0, y: 28, duration: 1.3, ease: 'power3.out', stagger: 0.12, delay: 0.15, clearProps: 'opacity,transform',
  });

  ScrollTrigger.create({
    trigger: '.closing',
    start: 'top bottom',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (self) => { stageState.closing = self.progress; stage?.setClosing(self.progress); },
  });

  // Let the tower fade as the footer arrives, so it never sits cut off behind it.
  const stageEl = document.querySelector('.stage');
  ScrollTrigger.create({
    trigger: '.footer',
    start: 'top bottom',
    end: 'top 55%',
    scrub: true,
    onUpdate: (self) => stageEl.style.setProperty('--stage-o', (1 - self.progress).toFixed(3)),
  });
})();

/* ---------- Live product moment ---------- */
(function initMoment() {
  const device = document.querySelector('.device');
  if (!device || !motion) return;
  const msgs = [...device.querySelectorAll('.msg')];
  const fields = [...device.querySelectorAll('.field')];
  const replay = device.querySelector('.replay');
  let timers = [];

  msgs.filter((m) => m.classList.contains('msg--ai')).forEach((m) => {
    const dots = document.createElement('span');
    dots.className = 'typing';
    dots.setAttribute('aria-hidden', 'true');
    dots.innerHTML = '<i></i><i></i><i></i>';
    m.appendChild(dots);
  });

  const at = (ms, fn) => timers.push(setTimeout(fn, ms));
  function reset() {
    timers.forEach(clearTimeout);
    timers = [];
    [...msgs, ...fields].forEach((el) => el.classList.remove('is-shown', 'is-new', 'is-typing'));
  }
  function play() {
    reset();
    replay.hidden = true;
    device.classList.add('is-playing');
    let t = 250;
    for (let step = 1; step <= 6; step++) {
      const msg = msgs.find((m) => Number(m.dataset.step) === step);
      const ai = msg.classList.contains('msg--ai');
      if (ai) { at(t, () => msg.classList.add('is-shown', 'is-typing')); t += 1150; }
      at(t, () => {
        msg.classList.remove('is-typing');
        msg.classList.add('is-shown');
        fields.filter((f) => Number(f.dataset.step) === step).forEach((f, i) => {
          setTimeout(() => f.classList.add('is-shown', 'is-new'), 280 + i * 220);
        });
      });
      t += ai ? 1100 : 950;
    }
    at(t + 600, () => { device.classList.remove('is-playing'); replay.hidden = false; });
  }

  // Start once the panel's top passes the lower third of the screen (works for tall phone layouts too).
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); play(); }
  }, { threshold: 0, rootMargin: '0px 0px -35% 0px' });
  io.observe(device);
  replay.addEventListener('click', play);
})();

/* ---------- Outcomes index (scroll spy) ---------- */
(function initOutcomes() {
  const links = [...document.querySelectorAll('.outcomes__index a')];
  if (!links.length) return;
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.remove('is-active'));
      byId.get(e.target.id)?.classList.add('is-active');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('.outcome').forEach((el) => io.observe(el));
})();

/* ---------- Integration lines ---------- */
(function initFlow() {
  const flow = document.querySelector('[data-flow]');
  if (!flow) return;
  const svg = flow.querySelector('.flow__lines');
  const hub = flow.querySelector('[data-hub]');
  const NS = 'http://www.w3.org/2000/svg';
  let tweens = [];
  let drawTrigger = null;

  function build() {
    tweens.forEach((tw) => tw.kill());
    tweens = [];
    drawTrigger?.kill();
    svg.innerHTML = '';
    if (isNarrow()) return;
    const box = flow.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    const hb = hub.getBoundingClientRect();
    const hubL = { x: hb.left - box.left + 6, y: hb.top - box.top + hb.height / 2 };
    const hubR = { x: hb.right - box.left - 6, y: hubL.y };
    const bases = [];

    flow.querySelectorAll('[data-node]').forEach((node) => {
      const r = node.getBoundingClientRect();
      const left = node.closest('.flow__col--left');
      const y = r.top - box.top + r.height / 2;
      const a = left ? { x: r.right - box.left, y } : hubR;
      const b = left ? hubL : { x: r.left - box.left, y };
      const dx = (b.x - a.x) * 0.5;
      const d = `M${a.x},${a.y} C${a.x + dx},${a.y} ${b.x - dx},${b.y} ${b.x},${b.y}`;
      const base = document.createElementNS(NS, 'path');
      base.setAttribute('d', d);
      base.setAttribute('class', 'base');
      svg.appendChild(base);
      bases.push(base);

      if (motion) {
        const pulse = document.createElementNS(NS, 'path');
        pulse.setAttribute('d', d);
        pulse.setAttribute('class', 'pulse');
        svg.appendChild(pulse);
        const len = pulse.getTotalLength();
        const seg = 14;
        pulse.style.strokeDasharray = `${seg} ${len + seg}`;
        // Payments travel toward ManageGo, then on into the system of record.
        const fromV = left ? -len : seg;
        const toV = left ? seg : -len;
        pulse.style.strokeDashoffset = fromV;
        tweens.push(gsap.fromTo(pulse, { strokeDashoffset: fromV }, {
          strokeDashoffset: toV, duration: 2.6 + Math.random() * 1.2, ease: 'none', repeat: -1,
          delay: (left ? 1.4 : 0) + Math.random() * 1.6, repeatDelay: 0.6 + Math.random(),
        }));
      }
    });

    if (motion) {
      bases.forEach((p) => { const l = p.getTotalLength(); p.style.strokeDasharray = l; p.style.strokeDashoffset = l; });
      drawTrigger = ScrollTrigger.create({
        trigger: flow, start: 'top 80%', end: 'center 55%', scrub: true,
        onUpdate: (self) => bases.forEach((p) => {
          const l = parseFloat(p.style.strokeDasharray);
          p.style.strokeDashoffset = l * (1 - self.progress);
        }),
      });
    }
  }

  let raf = 0;
  const rebuild = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(build); };
  if (document.fonts?.ready) document.fonts.ready.then(rebuild); else rebuild();
  window.addEventListener('resize', rebuild);
})();

/* ---------- Cost slider ---------- */
(function initCalc() {
  const range = document.getElementById('units');
  if (!range) return;
  const out = document.getElementById('units-out');
  const amount = document.querySelector('.calc__amount');
  const per = document.querySelector('.calc__per');
  const formula = document.getElementById('calc-formula');
  const money = (n) => '$' + n.toLocaleString('en-US');
  // Illustration only: units x $1 (starting price), never below the $200 monthly minimum.
  const PER_UNIT = 1;
  const MINIMUM = 200;
  function update() {
    const units = Number(range.value);
    const base = units * PER_UNIT;
    const cost = Math.max(MINIMUM, base);
    const u = units.toLocaleString('en-US');
    out.textContent = `${u} units`;
    amount.textContent = money(cost);
    per.textContent = base < MINIMUM ? 'per month, the monthly minimum' : 'per month';
    formula.textContent = base < MINIMUM
      ? `${u} units × $${PER_UNIT} = ${money(base)}, below the ${money(MINIMUM)} minimum`
      : `${u} units × $${PER_UNIT} = ${money(base)}`;
    const pct = ((units - range.min) / (range.max - range.min)) * 100;
    range.style.setProperty('--fill', pct + '%');
  }
  range.addEventListener('input', update);
  update();
})();

if (motion) {
  window.addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

// Exposed for review tooling (scripted scrolling).
window.__mgLenis = lenis;
