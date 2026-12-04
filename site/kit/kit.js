// ManageGo object kit.
// One family of property-management objects (tower, units, ledger, key, lintel, cornerstone, lock),
// built from named materials and lit with a low, grazing studio key. The same scenes render the
// website stills and scroll sequences, ads and print. See kit/README.md.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const COLORS = {
  cream: '#F5EFE4', sweepCream: '#E4D9C6', ink: '#121A2B', sweepInk: '#121A2B',
  emerald: '#0F5C48', gold: '#B08A3E',
};

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// Seeded random so every render of the kit is identical.
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function canvas(size) { const c = document.createElement('canvas'); c.width = c.height = size; return [c, c.getContext('2d')]; }
function tex(c, repeat = 1, color = false) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------- Named materials ---------- */
function travertineMaps(seed = 7, engrave = null) {
  const S = 1024, r = rng(seed);
  const [cc, c] = canvas(S); const [bc, b] = canvas(S);
  c.fillStyle = '#E6DAC4'; c.fillRect(0, 0, S, S);
  b.fillStyle = '#808080'; b.fillRect(0, 0, S, S);
  // Horizontal bedding bands, the signature of travertine.
  for (let i = 0; i < 70; i++) {
    const y = r() * S, h = 2 + r() * 18, a = 0.03 + r() * 0.07;
    c.fillStyle = r() > 0.5 ? `rgba(160,130,90,${a})` : `rgba(255,248,235,${a * 1.4})`;
    c.fillRect(0, y, S, h);
    b.fillStyle = `rgba(${r() > 0.5 ? 150 : 110},${r() > 0.5 ? 150 : 110},${r() > 0.5 ? 150 : 110},.25)`;
    b.fillRect(0, y, S, h * 0.6);
  }
  // Pores: small elongated voids.
  for (let i = 0; i < 900; i++) {
    const x = r() * S, y = r() * S, w = 1 + r() * (r() > 0.93 ? 16 : 5), h = 0.6 + r() * 2.2;
    c.fillStyle = `rgba(120,96,66,${0.15 + r() * 0.35})`;
    c.beginPath(); c.ellipse(x, y, w, h, 0, 0, Math.PI * 2); c.fill();
    b.fillStyle = '#2a2a2a'; b.beginPath(); b.ellipse(x, y, w, h, 0, 0, Math.PI * 2); b.fill();
  }
  if (engrave) engrave(c, b, S);
  return { map: tex(cc, 1, true), bumpMap: tex(bc, 1) };
}

function brushedMap(seed = 3) {
  const S = 512, r = rng(seed); const [bc, b] = canvas(S);
  b.fillStyle = '#7f7f7f'; b.fillRect(0, 0, S, S);
  for (let i = 0; i < 2200; i++) {
    const y = r() * S, g = 100 + r() * 60;
    b.fillStyle = `rgba(${g},${g},${g},${0.12 + r() * 0.2})`;
    b.fillRect(0, y, S, 0.6 + r() * 1.2);
  }
  return tex(bc, 2);
}

function paperMap(seed = 11) {
  const S = 512, r = rng(seed); const [bc, b] = canvas(S);
  b.fillStyle = '#808080'; b.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) { const g = 110 + r() * 40; b.fillStyle = `rgba(${g},${g},${g},.35)`; b.fillRect(r() * S, r() * S, 1.2, 1.2); }
  return tex(bc, 6);
}

function ledgerLinesMap() {
  const S = 1024; const [cc, c] = canvas(S);
  c.fillStyle = '#F4EFE5'; c.fillRect(0, 0, S, S);
  c.strokeStyle = 'rgba(18,26,43,.30)'; c.lineWidth = 2;
  for (let y = 120; y < S - 40; y += 34) { c.beginPath(); c.moveTo(50, y); c.lineTo(S - 50, y); c.stroke(); }
  c.strokeStyle = 'rgba(15,92,72,.55)'; c.lineWidth = 3;
  for (const x of [150, 640, 800]) { c.beginPath(); c.moveTo(x, 70); c.lineTo(x, S - 40); c.stroke(); }
  c.strokeStyle = 'rgba(18,26,43,.55)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(50, 86); c.lineTo(S - 50, 86); c.stroke();
  return tex(cc, 1, true);
}

export function makeMaterials() {
  const brushed = brushedMap();
  const trav = travertineMaps(7);
  return {
    travertine: new THREE.MeshPhysicalMaterial({ ...trav, bumpScale: 1.6, roughness: 0.78, color: '#ffffff' }),
    porcelain: new THREE.MeshPhysicalMaterial({ color: '#F6F2EA', roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.25, bumpMap: paperMap(), bumpScale: 0.15 }),
    paper: new THREE.MeshPhysicalMaterial({ color: '#F2ECDF', roughness: 0.85, bumpMap: paperMap(5), bumpScale: 0.3 }),
    ruled: new THREE.MeshPhysicalMaterial({ map: ledgerLinesMap(), roughness: 0.8, bumpMap: paperMap(9), bumpScale: 0.2 }),
    brass: new THREE.MeshPhysicalMaterial({ color: '#C9A86C', metalness: 1, roughness: 0.38, anisotropy: 0.8, bumpMap: brushed, bumpScale: 0.45, envMapIntensity: 3 }),
    brushedGold: new THREE.MeshPhysicalMaterial({ color: '#E2C792', metalness: 1, roughness: 0.42, anisotropy: 0.9, bumpMap: brushed, bumpScale: 0.4, envMapIntensity: 3.4 }),
    emeraldGlass: new THREE.MeshPhysicalMaterial({ color: '#BfE6D4', transmission: 1, thickness: 0.9, roughness: 0.06, ior: 1.5, attenuationColor: '#2E8B6C', attenuationDistance: 2.6, specularIntensity: 1, clearcoat: 1, envMapIntensity: 1.4 }),
    emeraldEnamel: new THREE.MeshPhysicalMaterial({ color: '#0F5C48', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.1 }),
    inkEnamel: new THREE.MeshPhysicalMaterial({ color: '#121A2B', roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 }),
    keyhole: new THREE.MeshStandardMaterial({ color: '#0a0d14', roughness: 0.9 }),
  };
}

function engravedTravertine(seed, lines, opts = {}) {
  const { size = 210, font = 'Newsreader', y = 0.5, x = 0.5 } = opts;
  const m = travertineMaps(seed, (c, b, S) => {
    for (const [i, text] of lines.entries()) {
      const fy = S * y + (i - (lines.length - 1) / 2) * size * 1.05;
      c.font = `400 ${size}px "${font}", Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      b.font = c.font; b.textAlign = 'center'; b.textBaseline = 'middle';
      c.fillStyle = 'rgba(110,88,58,.55)'; c.fillText(text, S * x, fy);
      b.fillStyle = '#101010'; b.fillText(text, S * x, fy);
    }
  });
  return new THREE.MeshPhysicalMaterial({ ...m, bumpScale: 4, roughness: 0.8 });
}

/* ---------- Studio ---------- */
function sweepGeometry(width = 80, R = 6, floor = 40, wall = 40) {
  const prof = [];
  for (let i = 0; i <= 12; i++) prof.push([floor - (floor * i) / 12, 0]);
  for (let i = 1; i <= 24; i++) { const a = (i / 24) * Math.PI / 2; prof.push([-R * Math.sin(a), R - R * Math.cos(a)]); }
  for (let i = 1; i <= 12; i++) prof.push([-R, R + (wall * i) / 12]);
  const pos = [], uv = [], idx = []; let len = 0;
  prof.forEach(([z, y], i) => {
    if (i) { const [pz, py] = prof[i - 1]; len += Math.hypot(z - pz, y - py); }
    pos.push(-width / 2, y, z, width / 2, y, z); uv.push(0, len / 8, width / 8, len / 8);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function studio(scene, { dark = false, key = {}, back = -5 } = {}) {
  const sweepMat = new THREE.MeshStandardMaterial({
    color: dark ? COLORS.sweepInk : COLORS.sweepCream, roughness: dark ? 0.8 : 1,
    bumpMap: paperMap(21), bumpScale: 0.25,
  });
  const sweep = new THREE.Mesh(sweepGeometry(), sweepMat);
  sweep.position.z = back; sweep.receiveShadow = true; scene.add(sweep);

  // Low, grazing key: rakes across surfaces so pores, brushing and engraving read.
  const k = new THREE.SpotLight(key.color || '#FFEBD2', (key.intensity ?? (dark ? 900 : 700)) * 1.35, 0, key.angle ?? 0.36, 1, 2);
  k.position.copy(key.pos || v3(-12, 4.2, 5));
  k.target.position.copy(key.target || v3(0, 1.6, 0));
  k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.radius = 14; k.shadow.blurSamples = 25;
  k.shadow.bias = -0.0004; k.shadow.normalBias = 0.02; k.shadow.camera.near = 2; k.shadow.camera.far = 40;
  scene.add(k, k.target);

  const rim = new THREE.DirectionalLight(dark ? '#9fb4d6' : '#dfe6f2', dark ? 0.6 : 0.3);
  rim.position.set(7, 6, -6); scene.add(rim);
  const fill = new THREE.HemisphereLight(dark ? '#3a4560' : '#fff8ec', dark ? '#0b0f18' : '#a8977a', dark ? 0.08 : 0.1);
  scene.add(fill);
  return { key: k, rim, fill, sweep };
}

function rbox(w, h, d, r = 0.03, seg = 4) { return new RoundedBoxGeometry(w, h, d, seg, r); }
function mesh(g, m, cast = true) { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; }

/* ---------- Objects ----------
   Each returns { group, update(t) }. t runs 0..1: layers assemble, the camera moves slowly
   from a macro view of the material and the finished object is revealed last. */

function tower(M, { dusk = false } = {}) {
  const g = new THREE.Group();
  const plinth = mesh(rbox(3.3, 0.38, 3.3, 0.05), M.inkEnamel); plinth.position.y = 0.19; g.add(plinth);
  const N = 9, SLAB = 0.15, CORE = 0.44, floors = [];
  const coreMat = dusk ? new THREE.MeshPhysicalMaterial({ color: '#E8D9BC', roughness: 0.7, emissive: '#FFC98A', emissiveIntensity: 0.18, map: M.travertine.map }) : M.travertine;
  for (let i = 0; i < N; i++) {
    const f = new THREE.Group();
    const core = mesh(rbox(1.95, CORE, 1.95, 0.02), coreMat); core.position.y = CORE / 2; f.add(core);
    const slab = mesh(rbox(2.55, SLAB, 2.55, 0.025), M.travertine); slab.position.y = CORE + SLAB / 2; f.add(slab);
    g.add(f); floors.push(f);
  }
  const crown = mesh(rbox(2.7, 0.17, 2.7, 0.03), M.brushedGold); g.add(crown);
  const H = 0.38 + N * (SLAB + CORE);
  return {
    group: g, height: H + 0.2,
    update(t) {
      const twist = 1 - smooth(0.05, 0.62, t), gap = 1 - smooth(0.1, 0.7, t);
      floors.forEach((f, i) => {
        const k = i / (N - 1);
        f.position.y = 0.38 + i * (SLAB + CORE) + gap * i * 0.32;
        f.rotation.y = twist * (k - 0.35) * 1.1;
        f.position.x = twist * Math.sin(i * 1.7) * 0.25;
      });
      const land = smooth(0.62, 0.96, t);
      crown.position.y = H + 0.085 + (1 - land) * 2.2 + gap * N * 0.32;
      crown.rotation.y = (1 - land) * 0.6;
    },
    camera: {
      from: { pos: v3(1.6, 1.4, 4.6), target: v3(0.2, 1.3, 0), fov: 20 },
      to: { pos: v3(9.5, 7.6, 17.5), target: v3(0, 2.75, 0), fov: 21 },
    },
  };
}

function unitTray(M) {
  const g = new THREE.Group();
  const COLS = 6, ROWS = 4, P = 0.78;
  const tray = mesh(rbox(COLS * P + 0.5, 0.34, ROWS * P + 0.5, 0.05), M.travertine); tray.position.y = 0.17; g.add(tray);
  const units = []; const r = rng(4);
  for (let i = 0; i < COLS * ROWS; i++) {
    const u = mesh(rbox(0.58, 0.58, 0.58, 0.035), M.brushedGold);
    u.userData = { x: ((i % COLS) - (COLS - 1) / 2) * P, z: (Math.floor(i / COLS) - (ROWS - 1) / 2) * P, rx: r() * 2 - 1, rz: r() * 2 - 1, ry: r() * 2 - 1, d: r() * 0.25, lift: 1.5 + r() * 2.5 };
    g.add(u); units.push(u);
  }
  return {
    group: g,
    update(t) {
      units.forEach((u) => {
        const s = smooth(0.08 + u.userData.d, 0.6 + u.userData.d * 0.8, t);
        u.position.set(u.userData.x + (1 - s) * u.userData.rx * 1.2, 0.34 + 0.29 + (1 - s) * u.userData.lift, u.userData.z + (1 - s) * u.userData.rz * 1.2);
        u.rotation.set((1 - s) * u.userData.rx * 1.4, (1 - s) * u.userData.ry * 1.6, (1 - s) * u.userData.rz * 1.2);
      });
    },
    camera: {
      from: { pos: v3(-2.6, 1.1, 2.4), target: v3(-1.6, 0.6, 0.6), fov: 20 },
      to: { pos: v3(7.5, 8.2, 12.5), target: v3(0, 0.55, 0), fov: 22 },
    },
  };
}

function ledger(M) {
  const g = new THREE.Group();
  const W = 3.0, D = 4.0, LEAF = 0.05, N = 10;
  const back = mesh(rbox(W + 0.2, 0.09, D + 0.16, 0.03), M.inkEnamel); back.position.y = 0.045; g.add(back);
  const edge = M.brushedGold, face = M.paper;
  const leafMats = [edge, edge, face, face, edge, edge];
  const leaves = []; const r = rng(9);
  for (let i = 0; i < N; i++) {
    const l = mesh(new THREE.BoxGeometry(W, LEAF, D), leafMats);
    l.userData = { y: 0.09 + LEAF / 2 + i * LEAF, fan: (r() - 0.5) * 0.9, ox: (r() - 0.5) * 1.6, lift: 0.4 + i * 0.22 };
    g.add(l); leaves.push(l);
  }
  const cover = new THREE.Group(); const cm = mesh(rbox(W + 0.2, 0.09, D + 0.16, 0.03), M.inkEnamel);
  cm.position.set((W + 0.2) / 2, 0, 0); cover.add(cm); cover.position.set(-(W + 0.2) / 2, 0.09 + N * LEAF + 0.045, 0); g.add(cover);
  const ribbon = mesh(new THREE.BoxGeometry(0.16, 0.012, 1.3), M.emeraldEnamel); g.add(ribbon);
  return {
    group: g,
    update(t) {
      const s = smooth(0.06, 0.64, t);
      leaves.forEach((l, i) => {
        const k = smooth(0.05 + i * 0.03, 0.45 + i * 0.03, t);
        l.position.set((1 - k) * l.userData.ox, l.userData.y + (1 - k) * l.userData.lift, 0);
        l.rotation.y = (1 - k) * l.userData.fan;
      });
      const close = smooth(0.66, 0.96, t);
      cover.rotation.z = (1 - close) * 2.2;
      ribbon.position.set(0.5, 0.09 + N * LEAF * 0.5, D / 2 + 0.55 * s);
      ribbon.visible = close > 0.4;
    },
    camera: {
      from: { pos: v3(2.6, 0.75, 2.8), target: v3(1.4, 0.35, 1.2), fov: 20 },
      to: { pos: v3(8.5, 7.8, 11.5), target: v3(0, 0.3, 0.2), fov: 22 },
    },
  };
}

// A modern pin-tumbler house key: rounded bow with a hole, a shoulder and a cut blade.
function keyGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-0.05, 0.3);
  s.lineTo(0.3, 0.3); s.lineTo(0.36, 0.22);
  const cuts = [0.22, 0.12, 0.2, 0.08, 0.17, 0.1, 0.2];
  let x = 0.36;
  cuts.forEach((h, i) => { x += 0.13; s.lineTo(x - 0.065, h + 0.04); s.lineTo(x, i % 2 ? 0.22 : 0.18); });
  s.lineTo(2.12, 0.16); s.lineTo(2.3, 0.02); s.lineTo(2.3, -0.06); s.lineTo(2.12, -0.12);
  s.lineTo(0.36, -0.12); s.lineTo(0.3, -0.22); s.lineTo(-0.05, -0.22);
  s.absarc(-0.62, 0.04, 0.6, -0.43, 0.43, true);
  s.lineTo(-0.05, 0.3);
  const hole = new THREE.Path(); hole.absarc(-0.92, 0.04, 0.16, 0, Math.PI * 2, false); s.holes.push(hole);
  return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 4, curveSegments: 48 });
}

function makeKey(M, { tag = true, tagMat } = {}) {
  const k = new THREE.Group();
  const bow = mesh(keyGeometry(), M.brass); k.add(bow);
  let tagGroup = null;
  if (tag) {
    tagGroup = new THREE.Group();
    const ring = mesh(new THREE.TorusGeometry(0.26, 0.035, 16, 48), M.brass); tagGroup.add(ring);
    const plate = mesh(rbox(0.9, 1.35, 0.07, 0.03), tagMat || M.emeraldEnamel); plate.position.set(0, -0.95, 0); tagGroup.add(plate);
    const hole = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 24), M.keyhole); hole.rotation.x = Math.PI / 2; hole.position.set(0, -0.42, 0.01); tagGroup.add(hole);
    tagGroup.position.set(-0.92, 0.04, 0.04); k.add(tagGroup);
  }
  return { k, tagGroup, bow };
}

function key(M) {
  const g = new THREE.Group();
  const { k, tagGroup } = makeKey(M);
  k.rotation.x = -Math.PI / 2; k.position.y = 0.1; g.add(k);
  // The tag rests on top of the bow and falls away from the blade, so the round bow stays readable.
  if (tagGroup) tagGroup.position.z = 0.1;
  return {
    group: g,
    update(t) {
      const s = smooth(0, 0.8, t);
      k.rotation.z = (1 - s) * 0.35; k.position.set((1 - s) * 0.4, 0.1 + (1 - s) * 0.3, 0);
      k.rotation.y = (1 - s) * -0.25; // tilt only while it falls; it lands flat so the bow is not cut by the floor
      if (tagGroup) tagGroup.rotation.z = (1 - smooth(0.4, 0.95, t)) * 1.1 - 0.75;
    },
    camera: {
      from: { pos: v3(2.5, 0.75, 1.6), target: v3(1.7, 0.42, 0.0), fov: 20 },
      to: { pos: v3(3.4, 6.6, 7.8), target: v3(0.1, 0.15, 0.15), fov: 22 },
    },
  };
}

function keyring(M) {
  const g = new THREE.Group();
  const ring = mesh(new THREE.TorusGeometry(0.62, 0.05, 20, 80), M.brass); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring);
  const keys = [];
  const tags = [M.inkEnamel, M.emeraldEnamel, M.porcelain];
  for (let i = 0; i < 3; i++) {
    const { k } = makeKey(M, { tag: i === 1, tagMat: tags[i] });
    k.scale.setScalar(0.9); k.rotation.x = -Math.PI / 2;
    const p = new THREE.Group(); p.add(k); k.position.set(0.95, 0.07, 0);
    g.add(p); keys.push(p);
  }
  return {
    group: g,
    update(t) {
      const s = smooth(0.05, 0.8, t);
      const fan = [-0.95, 0.05, 1.0];
      keys.forEach((p, i) => { p.rotation.y = lerp(0, fan[i], s) + (1 - s) * 0.2; p.position.y = (1 - s) * (0.5 + i * 0.4); });
    },
    camera: {
      from: { pos: v3(0.9, 0.5, 1.8), target: v3(0.4, 0.08, 0.5), fov: 20 },
      to: { pos: v3(4.4, 7.2, 7.8), target: v3(0.9, 0.1, 0.1), fov: 23 },
    },
  };
}

function ledgerOpen(M) {
  const g = new THREE.Group();
  const W = 2.5, D = 3.6;
  const mk = (side) => {
    const half = new THREE.Group();
    const board = mesh(rbox(W + 0.1, 0.08, D + 0.14, 0.03), M.inkEnamel); board.position.set(side * (W + 0.1) / 2, 0.04, 0); half.add(board);
    const block = mesh(new THREE.BoxGeometry(W, 0.34, D), [M.brushedGold, M.brushedGold, M.ruled, M.paper, M.brushedGold, M.brushedGold]);
    block.position.set(side * W / 2, 0.08 + 0.17, 0); half.add(block);
    half.rotation.z = side * -0.07; g.add(half); return half;
  };
  const L = mk(-1), R = mk(1);
  const leaves = [];
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Group(); const l = mesh(new THREE.BoxGeometry(W, 0.012, D), [M.paper, M.paper, M.ruled, M.paper, M.paper, M.paper]);
    l.position.x = W / 2; p.add(l); p.position.y = 0.43; g.add(p); leaves.push(p);
  }
  const ribbon = mesh(new THREE.BoxGeometry(0.14, 0.01, 2.4), M.emeraldEnamel); ribbon.position.set(0.05, 0.44, 1.5); g.add(ribbon);
  return {
    group: g,
    update(t) {
      leaves.forEach((p, i) => { const s = smooth(0.1 + i * 0.12, 0.5 + i * 0.12, t); p.rotation.z = lerp(0.06, Math.PI - 0.06, s); p.visible = s < 0.999; });
      const open = smooth(0.0, 0.3, t); L.rotation.z = lerp(0.6, 0.07, open); R.rotation.z = lerp(-0.6, -0.07, open);
    },
    camera: {
      from: { pos: v3(1.6, 1.1, 1.7), target: v3(1.2, 0.4, 0.3), fov: 20 },
      to: { pos: v3(0.6, 8.6, 8.4), target: v3(0, 0.3, 0.1), fov: 23 },
    },
  };
}

function lintel(M) {
  const g = new THREE.Group();
  const pill = (name, x, seed) => {
    const mats = engravedTravertine(seed, name.split(' '), { size: name.length > 6 ? 150 : 190, y: 0.36 });
    const p = mesh(rbox(1.25, 3.3, 1.25, 0.03), [M.travertine, M.travertine, M.travertine, M.travertine, mats, M.travertine]);
    p.position.set(x, 1.65, 0); g.add(p); return p;
  };
  // RoundedBoxGeometry has no material groups, so use a box with groups for the engraved face.
  const pillar = (name, x, seed) => {
    const eng = engravedTravertine(seed, name.split(' '), { size: name.length > 6 ? 150 : 200, y: 0.3 });
    const p = mesh(new THREE.BoxGeometry(1.25, 3.3, 1.25), [M.travertine, M.travertine, M.travertine, M.travertine, eng, M.travertine]);
    p.position.set(x, 1.65, 0); g.add(p); return p;
  };
  void pill;
  pillar('Yardi', -1.35, 31); pillar('Rent Manager', 1.35, 37);
  const beam = mesh(rbox(4.3, 0.62, 1.45, 0.05), M.emeraldGlass); g.add(beam);
  return {
    group: g,
    update(t) {
      const s = smooth(0.55, 0.95, t);
      beam.position.set(0, 3.3 + 0.31 + (1 - s) * 2.4, 0); beam.rotation.y = (1 - s) * 0.35;
    },
    camera: {
      from: { pos: v3(-1.1, 2.4, 3.0), target: v3(-1.35, 2.3, 0.6), fov: 20 },
      to: { pos: v3(6.5, 5.4, 14.5), target: v3(0, 2.1, 0), fov: 22 },
    },
  };
}

function cornerstone(M) {
  const g = new THREE.Group();
  const eng = engravedTravertine(53, ['2008'], { size: 300, y: 0.52 });
  const courses = [];
  for (let i = 0; i < 3; i++) {
    const mats = i === 1 ? [M.travertine, M.travertine, M.travertine, M.travertine, eng, M.travertine] : M.travertine;
    const c = mesh(new THREE.BoxGeometry(3.6, 0.9, 1.9), mats); c.position.y = 0.45 + i * 0.92; g.add(c); courses.push(c);
  }
  return {
    group: g,
    update(t) {
      courses.forEach((c, i) => { const s = smooth(0.1 + i * 0.18, 0.5 + i * 0.18, t); c.position.y = 0.45 + i * 0.92 + (1 - s) * (1.4 + i); c.position.x = (1 - s) * (i - 1) * 0.6; });
    },
    camera: {
      from: { pos: v3(0.3, 1.45, 2.9), target: v3(0.1, 1.4, 0.95), fov: 18 },
      to: { pos: v3(5.6, 3.6, 10.8), target: v3(0, 1.35, 0), fov: 22 },
    },
  };
}

function unit(M) {
  const g = new THREE.Group();
  const plinth = mesh(rbox(2.6, 0.55, 2.6, 0.04), M.travertine); plinth.position.y = 0.275; g.add(plinth);
  const cube = mesh(rbox(1.25, 1.25, 1.25, 0.05), M.brushedGold); g.add(cube);
  return {
    group: g,
    update(t) {
      const s = smooth(0.35, 0.95, t);
      cube.position.y = 0.55 + 0.625 + (1 - s) * 2.2; cube.rotation.y = (1 - s) * 0.9 + 0.12;
    },
    camera: {
      from: { pos: v3(1.1, 1.6, 1.7), target: v3(0.4, 0.9, 0.3), fov: 19 },
      to: { pos: v3(5.6, 4.4, 9.2), target: v3(0, 0.95, 0), fov: 22 },
    },
  };
}

function lock(M) {
  const g = new THREE.Group();
  const body = mesh(rbox(1.9, 1.6, 0.7, 0.16, 6), M.brass); body.position.y = 0.8; g.add(body);
  const hole = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 32), M.keyhole); hole.rotation.x = Math.PI / 2; hole.position.set(0, 0.85, 0.36); g.add(hole);
  const slot = mesh(new THREE.BoxGeometry(0.07, 0.3, 0.05), M.keyhole); slot.position.set(0, 0.67, 0.36); g.add(slot);
  const shackle = new THREE.Group();
  const arc = mesh(new THREE.TorusGeometry(0.62, 0.12, 24, 64, Math.PI), M.brass); arc.position.y = 0.9; shackle.add(arc);
  const legL = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 32), M.brass); legL.position.set(-0.62, 0.45, 0); shackle.add(legL);
  const legR = legL.clone(); legR.position.x = 0.62; shackle.add(legR);
  g.add(shackle);
  return {
    group: g,
    update(t) {
      const s = smooth(0.5, 0.95, t);
      shackle.position.set(0, 1.25 + (1 - s) * 0.75, 0); shackle.rotation.y = (1 - s) * 0.9;
    },
    camera: {
      from: { pos: v3(0.5, 1.0, 1.6), target: v3(0.1, 0.85, 0.3), fov: 19 },
      to: { pos: v3(4.2, 3.6, 8.6), target: v3(0, 1.45, 0), fov: 22 },
    },
  };
}

export const OBJECTS = {
  tower: { build: (M) => tower(M), dark: false, story: 'Travertine floors, ink enamel plinth, brushed gold crown' },
  'tower-dusk': { build: (M) => tower(M, { dusk: true }), dark: true, story: 'The tower at dusk, lit from within', key: { pos: v3(-10, 3.4, 7), intensity: 650, color: '#FFD9A8' } },
  units: { build: unitTray, dark: false, story: 'Brushed gold units settling into a travertine tray' },
  ledger: { build: ledger, dark: true, story: 'Paper leaves with gilded edges, closed in ink enamel', key: { pos: v3(-9, 3.6, 7), target: v3(0, 0.3, 0), intensity: 800 } },
  'ledger-open': { build: ledgerOpen, dark: false, story: 'An open ledger on ink enamel boards', key: { pos: v3(-9, 4.2, 5), target: v3(0, 0.3, 0) } },
  key: { build: key, dark: false, story: 'Brass key with an emerald enamel tag', key: { pos: v3(-8, 3.0, 5), target: v3(0, 0.1, 0), intensity: 520 } },
  keyring: { build: keyring, dark: false, story: 'Three brass keys on one ring', key: { pos: v3(-8, 3.2, 5), target: v3(0.8, 0.1, 0), intensity: 520 } },
  lintel: { build: lintel, dark: false, story: 'An emerald glass lintel on two engraved travertine pillars' },
  cornerstone: { build: cornerstone, dark: false, story: 'A travertine cornerstone engraved 2008', key: { pos: v3(-10, 3.0, 5.5), target: v3(0, 1.4, 0), intensity: 760 } },
  unit: { build: unit, dark: false, story: 'One brushed gold unit on a travertine plinth', key: { pos: v3(-9, 4.0, 6), target: v3(0, 1, 0), intensity: 600 } },
  lock: { build: lock, dark: false, story: 'A brushed brass lock', key: { pos: v3(-8, 3.4, 6), target: v3(0, 1, 0), intensity: 560 } },
};

/* ---------- Renderer ---------- */
export async function createKitRenderer({ width = 1500, height = 1200, post = true, canvasEl } = {}) {
  try { await document.fonts.load('400 200px "Newsreader"'); } catch (_) { /* engraving falls back to Georgia */ }
  const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const M = makeMaterials();

  function load(name) {
    const def = OBJECTS[name]; if (!def) throw new Error('Unknown object ' + name);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(def.dark ? COLORS.sweepInk : COLORS.sweepCream);
    scene.environment = env; scene.environmentIntensity = def.dark ? 0.16 : 0.2;
    const rig = studio(scene, { dark: def.dark, key: def.key || {} });
    const obj = def.build(M); scene.add(obj.group);
    obj.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const camera = new THREE.PerspectiveCamera(22, width / height, 0.1, 200);
    let composer = null, bokeh = null;
    if (post) {
      const rt = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 4 });
      composer = new EffectComposer(renderer, rt);
      composer.setPixelRatio(1); composer.setSize(width, height);
      composer.addPass(new RenderPass(scene, camera));
      const gtao = new GTAOPass(scene, camera, width, height);
      gtao.output = GTAOPass.OUTPUT.Default; gtao.blendIntensity = 0.9;
      gtao.updateGtaoMaterial({ radius: 0.55, distanceExponent: 1.6, thickness: 1.2, scale: 1, samples: 16 });
      gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
      composer.addPass(gtao);
      bokeh = new BokehPass(scene, camera, { focus: 10, aperture: 0.002, maxblur: 0.008 });
      composer.addPass(bokeh);
      composer.addPass(new OutputPass());
    }
    const tmp = new THREE.Vector3();
    function frame(t, aspect = width / height) {
      obj.update(t);
      const c = smooth(0, 1, t), cf = obj.camera.from, ct = obj.camera.to;
      camera.position.lerpVectors(cf.pos, ct.pos, c);
      tmp.lerpVectors(cf.target, ct.target, c);
      camera.fov = lerp(cf.fov, ct.fov, c);
      // Keep the finished object framed on tall formats too.
      if (aspect < 1) camera.position.sub(tmp).multiplyScalar(lerp(1, 1 / Math.max(aspect, 0.55), c)).add(tmp);
      camera.aspect = aspect; camera.updateProjectionMatrix(); camera.lookAt(tmp);
      if (bokeh) {
        bokeh.uniforms.focus.value = camera.position.distanceTo(tmp);
        bokeh.uniforms.aperture.value = lerp(0.006, 0.0009, c);
        bokeh.uniforms.maxblur.value = lerp(0.012, 0.004, c);
      }
      if (composer) composer.render(); else renderer.render(scene, camera);
    }
    return { frame, scene, camera, rig, def };
  }
  return { renderer, load, canvas: renderer.domElement };
}
