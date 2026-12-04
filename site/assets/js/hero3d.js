import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

const root = document.querySelector('[data-hero3d]');
const canvas = root && root.querySelector('canvas');
if (root && canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) { renderer = null; }
  if (renderer) start(renderer);
}

function travertine() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#d8ccb2'; g.fillRect(0, 0, 512, 1024);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 520; i++) {
    const y = r() * 1024, h = 1 + r() * 7, a = 0.03 + r() * 0.1;
    g.fillStyle = r() > .5 ? `rgba(120,98,62,${a*.5})` : `rgba(255,248,232,${a*.5})`;
    g.fillRect(0, y, 512, h);
  }
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(90,70,40,${0.05 + r() * 0.12})`;
    g.beginPath(); g.ellipse(r() * 512, r() * 1024, 1 + r() * 5, 0.5 + r() * 1.4, 0, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(61,240,168,.95)'); gr.addColorStop(.35, 'rgba(61,240,168,.28)'); gr.addColorStop(1, 'rgba(61,240,168,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}

function start(renderer) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x050a08, 1);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x050a08, 24, 44);
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  // studio softboxes: bright strips so polished brass catches gold highlights
  const box = (w, h, x, y, z, ry, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k * .93, k * .78), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; envScene.add(m); };
  box(14, 2.2, 0, 11, 0, 0, 16); box(1.6, 12, -9, 5, 3, Math.PI / 2, 12); box(1.6, 12, 9, 5, -2, Math.PI / 2, 9); box(10, 1.2, 0, 3, 10, 0, 7);
  scene.environment = pm.fromScene(envScene, 0.02).texture;
  scene.environmentIntensity = 0.38;
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 60);

  const tex = travertine();
  const stone = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: .8, roughness: .62, metalness: 0 });
  // brass: baked gold gradient (does not depend on GPU env-map support) plus light metal response
  const bc = document.createElement('canvas'); bc.width = 512; bc.height = 64; const bx = bc.getContext('2d');
  const bg = bx.createLinearGradient(0, 0, 512, 0);
  [[0, '#8a6226'], [.18, '#c9984a'], [.34, '#f6d98b'], [.5, '#c2923f'], [.68, '#e9c06d'], [.84, '#fff0b8'], [1, '#9a6f2c']].forEach(([o, c]) => bg.addColorStop(o, c));
  bx.fillStyle = bg; bx.fillRect(0, 0, 512, 64);
  const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
  const brass = new THREE.MeshStandardMaterial({ map: bt, color: 0xffffff, metalness: .62, roughness: .28, envMapIntensity: 1.6, emissive: 0x3a2606, emissiveIntensity: .55 });
  const mint = new THREE.MeshStandardMaterial({ color: 0x0b6b4f, emissive: 0x3df0a8, emissiveIntensity: 1.2, roughness: .3 });
  const floorM = new THREE.MeshStandardMaterial({ color: 0x0b120f, roughness: .7, metalness: .2 });

  const rb = (w, h, d, rad, m) => {
    const geo = new THREE.BoxGeometry(w, h, d, 1, 1, 1);
    const mesh = new THREE.Mesh(geo, m); mesh.castShadow = mesh.receiveShadow = true; return mesh;
  };
  const group = new THREE.Group(); scene.add(group);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 64), floorM);
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const plinth = rb(7.4, .36, 3.4, 0, stone); plinth.position.y = .18; group.add(plinth);
  const pillars = [-2.35, 0, 2.35].map(x => { const p = rb(1.3, 4.4, 1.3, 0, stone); p.position.set(x, 2.56, 0); group.add(p); return p; });
  const lintel = rb(7.1, .55, 1.7, 0, brass); lintel.position.y = 5.05; group.add(lintel);
  const beam = rb(7.4, .16, .16, 0, mint); beam.position.set(0, 3.1, .78); group.add(beam);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow.scale.set(9, 2.4, 1); glow.position.set(0, 3.1, 1.2); group.add(glow);
  const beamLight = new THREE.PointLight(0x3df0a8, 18, 6, 2); beamLight.position.set(0, 3.1, 1.8); group.add(beamLight);

  const key = new THREE.DirectionalLight(0xfff1d6, 2.0); key.position.set(-5, 9, 6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -3, near: 1, far: 30 });
  key.shadow.bias = -0.0004; scene.add(key);
  const rim = new THREE.DirectionalLight(0x6fffd0, 1.6); rim.position.set(6, 3, -6); scene.add(rim);

  const N = 220, pos = new Float32Array(N * 3), seed = [];
  for (let i = 0; i < N; i++) seed.push({ x: (Math.random() - .5) * 7.2, z: .78 + (Math.random() - .5) * .4, y: Math.random() * 3, v: .25 + Math.random() * .6 });
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x7dffc6, size: .06, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false }));
  group.add(pts);

  let W = 0, H = 0, prog = reduce ? .35 : 0, target = prog, mx = 0, my = 0, smx = 0, smy = 0, vis = true;
  const resize = () => {
    const r = root.getBoundingClientRect(); W = canvas.clientWidth; H = canvas.clientHeight;
    renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
  };
  root.classList.add('is-3d'); resize(); addEventListener('resize', resize);
  const getProg = () => {
    const r = root.getBoundingClientRect(); const span = r.height - (innerHeight - 72);
    return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
  };
  addEventListener('scroll', () => { target = getProg(); }, { passive: true });
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
  new IntersectionObserver(es => { vis = es[0].isIntersecting; }, { threshold: 0 }).observe(root);
  const ease = t => t * t * (3 - 2 * t);
  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    if (!vis) return;
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
    if (!reduce) { prog += (target - prog) * Math.min(1, dt * 4); smx += (mx - smx) * dt * 3; smy += (my - smy) * dt * 3; }
    const p = prog, e = ease(p);
    const narrow = W / H < 1;
    const ang = -.62 + e * 1.15 + smx * .35, dist = (narrow ? 25 : 19) - e * (narrow ? 5 : 6), h = 4.3 + e * 1.2 - smy * 1.2;
    cam.position.set(Math.sin(ang) * dist, h, Math.cos(ang) * dist);
    cam.lookAt(narrow ? 0 : -3.9 + e * 2.4, narrow ? 2.0 : 3.1 - e * .3, 0);
    cam.setViewOffset && 0;
    const spread = 1 + e * .38;
    pillars.forEach((m, i) => { m.position.x = (i - 1) * 2.35 * spread; m.position.y = 2.56 + Math.sin(t * .8 + i) * .02; });
    lintel.position.y = 5.05 + e * .9 + Math.sin(t * .8) * .03;
    beam.scale.x = .15 + Math.min(1, e * 1.6) * .85;
    mint.emissiveIntensity = 1.2 + Math.sin(t * 2) * .35 + e * .9;
    glow.scale.x = 3 + e * 5; glow.material.opacity = .22 + e * .2;
    beamLight.intensity = 1.5 + e * 4;
    const a = pg.attributes.position;
    for (let i = 0; i < N; i++) {
      const s = seed[i]; s.y += dt * s.v * (.6 + e * 1.4); if (s.y > 3.6) s.y = 0;
      const span = (.15 + Math.min(1, e * 1.6) * .85) * 3.6;
      a.setXYZ(i, s.x * span / 3.6 * 1, 3.1 + s.y * 1.1 - .2, s.z);
    }
    a.needsUpdate = true;
    root.style.setProperty('--p', p.toFixed(3));
    renderer.render(scene, cam);
  }
  frame();
}
