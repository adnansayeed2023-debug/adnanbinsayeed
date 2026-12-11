// Harbor Valley: one coastal region with a town, a river with a broken bridge, forest hills,
// an industrial yard, the central workshop and a hill settlement. Height is a function so the
// player, vehicles and map all agree on the ground.
import { THREE } from '/odyssey/js/core/engine.js';
import { noise3, rng, stoneTexture } from '/odyssey/js/worlds/common.js';

export const WATER = -0.6;
export const PLACES = {
  workshop: { x: 0, z: 0, name: 'Velocity Workshop', color: '#f5b400' },
  harbor: { x: -150, z: 40, name: 'Harbor', color: '#38bdf8' },
  yard: { x: -70, z: 130, name: 'Construction Yard', color: '#fb923c' },
  industry: { x: 90, z: 120, name: 'Steelworks', color: '#a3a3a3' },
  bridge: { x: 60, z: -40, name: 'River Crossing', color: '#ef4444' },
  village: { x: 210, z: -150, name: 'Hilltop Village', color: '#4ade80' },
  stunt: { x: 0, z: 150, name: 'Stunt Park', color: '#e879f9' },
};
// road network (polylines). y comes from the smoothed terrain under them.
export const ROADS = [
  [[-190, 40], [-150, 40], [-100, 30], [-50, 12], [0, 0], [30, -20], [50, -40], [70, -40], [100, -50], [140, -80], [180, -120], [210, -150]],
  [[0, 0], [-20, 50], [-50, 100], [-70, 130]],
  [[0, 0], [40, 50], [70, 100], [90, 120]],
  [[-150, 40], [-140, 90], [-100, 120], [-70, 130]],
];
export const BRIDGE = { x0: 50, x1: 70, z: -40, y: 3.2 };

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l));
  return { d: Math.hypot(px - (ax + dx * t), pz - (az + dz * t)), t };
}
export function roadDist(x, z) {
  let best = 1e9;
  for (const r of ROADS) for (let i = 0; i < r.length - 1; i++) { const s = segDist(x, z, r[i][0], r[i][1], r[i + 1][0], r[i + 1][1]); if (s.d < best) best = s.d; }
  return best;
}
// big, slow landforms (used under roads)
function base(x, z) {
  let h = 2 + (noise3(x * 0.006, 1, z * 0.006) - 0.5) * 10;
  h += smooth(-40, -260, z) * 30 * noise3(x * 0.01, 3, z * 0.01) + smooth(60, 260, x) * smooth(-40, -220, z) * 16;  // hills to the north-east
  h -= smooth(-150, -200, x) * 9;                                                                                 // coast to the west
  const rv = Math.abs(x - 60 - Math.sin(z * 0.02) * 6);                                                           // river valley
  h -= (1 - smooth(10, 26, rv)) * 6;
  for (const k in PLACES) { const p = PLACES[k]; const d = Math.hypot(x - p.x, z - p.z); const tgt = k === 'village' ? 16 : k === 'harbor' ? 1.4 : 2.4; h += (tgt - h) * (1 - smooth(18, 46, d)); }
  return h;
}
// 1.2 Stunt Park ramps: {x,z start, h heading, len, w, top}. Rise along the heading, then a sharp drop.
export const RAMPS = [
  { x: -24, z: 150, h: Math.PI / 2, len: 13, w: 6, top: 3.2 },
  { x: 24, z: 156, h: -Math.PI / 2, len: 13, w: 6, top: 3.2 },
  { x: 0, z: 122, h: 0, len: 18, w: 7, top: 5.2 },
  { x: -4, z: 180, h: Math.PI, len: 10, w: 6, top: 2.2 },
  { x: 14, z: 132, h: Math.PI * 0.25, len: 9, w: 5, top: 1.8 },
];
export function rampHeight(x, z) {
  for (const r of RAMPS) {
    const dx = x - r.x, dz = z - r.z, u = dx * Math.sin(r.h) + dz * Math.cos(r.h), v = dx * Math.cos(r.h) - dz * Math.sin(r.h);
    if (u >= 0 && u <= r.len && Math.abs(v) <= r.w / 2) return (r.base ?? 0) + r.top * u / r.len;
  }
  return null;
}
export function height(x, z) {
  let h = base(x, z);
  const detail = (noise3(x * 0.05, 7, z * 0.05) - 0.5) * 1.6 + (noise3(x * 0.15, 9, z * 0.15) - 0.5) * 0.4;
  const rd = roadDist(x, z), onRoad = 1 - smooth(5, 9, rd);
  h += detail * (1 - onRoad);
  if (onRoad > 0) h = Math.max(h, base(x, z) * onRoad + h * (1 - onRoad));
  // river channel stays below water except under the road approaches
  const rv = Math.abs(x - 60 - Math.sin(z * 0.02) * 6); if (rv < 10) h = Math.min(h, WATER - 1.8 + rv * 0.12);
  // ramps up to the bridge deck on both banks
  const bz = 1 - smooth(6, 11, Math.abs(z - BRIDGE.z));
  if (bz > 0) {
    if (x < BRIDGE.x0 + 0.01 && x > BRIDGE.x0 - 26) h = h + (BRIDGE.y - h) * smooth(BRIDGE.x0 - 26, BRIDGE.x0 - 4, x) * bz;
    if (x > BRIDGE.x1 - 0.01 && x < BRIDGE.x1 + 26) h = h + (BRIDGE.y - h) * (1 - smooth(BRIDGE.x1 + 4, BRIDGE.x1 + 26, x)) * bz;
  }
  return h;
}
export function isRoad(x, z) { return roadDist(x, z) < 5; }

// procedural textures
function grassTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const img = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const n = noise3(x / 9, y / 9, 1) * 0.6 + noise3(x / 3, y / 3, 2) * 0.4; const i = (y * 256 + x) * 4; img.data[i] = 70 + n * 50; img.data[i + 1] = 105 + n * 60; img.data[i + 2] = 50 + n * 30; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(90, 90); return t;
}
function asphaltTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#3a3c40'; g.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? 255 : 0},${Math.random() < .5 ? 255 : 0},255,${Math.random() * 0.06})`; g.fillRect(Math.random() * 64, Math.random() * 256, 1, 1); }
  g.fillStyle = '#e8e2c8'; for (let y = 0; y < 256; y += 64) g.fillRect(30, y, 4, 34); g.fillStyle = '#d9d4bd'; g.fillRect(2, 0, 2, 256); g.fillRect(60, 0, 2, 256);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildWorld(scene, q) {
  const R = rng(9), colliders = [], interactives = [];
  // sky and light handled by main (day/night); here: ground, water, roads, places, trees
  const SZ = 520, SEG = q.particles >= 1 ? 220 : 150;
  const geo = new THREE.PlaneGeometry(SZ, SZ, SEG, SEG); geo.rotateX(-Math.PI / 2); geo.translate(10, 0, -10);
  const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = height(x, z); pos.setY(i, h);
    let c = [0.42, 0.55, 0.3];
    if (h < WATER + 0.6) c = [0.72, 0.66, 0.5]; else if (h > 14) c = [0.5, 0.52, 0.45];
    const n = noise3(x * 0.03, 5, z * 0.03); c = c.map(v => v * (0.85 + n * 0.3));
    cols.set(c, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: grassTex(), roughness: 0.95 }));
  ground.receiveShadow = true; scene.add(ground);
  // sea and river
  const waterM = new THREE.MeshStandardMaterial({ color: 0x1f6f8b, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.88 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400, 1, 1), waterM); water.rotation.x = -Math.PI / 2; water.position.y = WATER; scene.add(water);
  // roads as ribbons following the ground
  const asph = asphaltTex(), roadM = new THREE.MeshStandardMaterial({ map: asph, roughness: 0.82, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const r of ROADS) {
    const pts = []; for (let i = 0; i < r.length - 1; i++) { const a = r[i], b = r[i + 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3); for (let k = 0; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    pts.push(r[r.length - 1]);
    const vs = [], uv = [], idx = []; let L = 0;
    pts.forEach((p, i) => {
      const q2 = pts[Math.min(i + 1, pts.length - 1)], q0 = pts[Math.max(i - 1, 0)], dx = q2[0] - q0[0], dz = q2[1] - q0[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
      if (i) L += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      for (const s of [-1, 1]) { const x = p[0] + nx * 4.2 * s, z = p[1] + nz * 4.2 * s; const onBridge = Math.abs(p[1] - BRIDGE.z) < 6 && p[0] > BRIDGE.x0 - 1 && p[0] < BRIDGE.x1 + 1; vs.push(x, onBridge ? -50 : Math.max(height(x, z), WATER + 0.4) + 0.08, z); uv.push(s < 0 ? 0 : 1, L / 12); }
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(vs, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, roadM); m.receiveShadow = true; scene.add(m);
  }
  // buildings
  const mats = [0xe9e2d3, 0xd8cbb3, 0xc9d6df, 0xf0e6d2, 0xb7c4cc].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
  const roofM = new THREE.MeshStandardMaterial({ color: 0xa4553a, roughness: 0.7 }), glass = new THREE.MeshStandardMaterial({ color: 0x9ec9e2, roughness: 0.08, metalness: 0.6 });
  const building = (x, z, w, d, h, ry = 0, mat = mats[Math.floor(R() * 5)], roof = true) => {
    const y = height(x, z);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(x, y + h / 2 - 0.3, z); b.rotation.y = ry; b.castShadow = b.receiveShadow = true; scene.add(b);
    for (let k = 1; k < h / 3.2; k++) { const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 1.2, d + 0.06), glass); win.position.set(x, y + k * 3.2, z); win.rotation.y = ry; scene.add(win); }
    if (roof && h < 12) { const r = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.75, 3, 4), roofM); r.position.set(x, y + h + 1.2, z); r.rotation.y = ry + Math.PI / 4; r.castShadow = true; scene.add(r); }
    colliders.push({ x, z, hw: (Math.abs(Math.cos(ry)) * w + Math.abs(Math.sin(ry)) * d) / 2, hd: (Math.abs(Math.sin(ry)) * w + Math.abs(Math.cos(ry)) * d) / 2, top: y + h });
    return b;
  };
  // harbour town by the sea, with a few taller buildings (the "city")
  for (let i = 0; i < 34; i++) {
    const x = -175 + R() * 70, z = -20 + R() * 120; if (roadDist(x, z) < 11 || height(x, z) < 0.5) continue;
    const tall = R() < 0.25; building(x, z, 8 + R() * 6, 8 + R() * 6, tall ? 18 + R() * 26 : 5 + R() * 5, Math.round(R() * 2) * Math.PI / 2, undefined, !tall);
  }
  // piers and cranes at the harbour
  const wood = new THREE.MeshStandardMaterial({ color: 0x7a5a3c, roughness: 0.9 });
  for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(30, 0.6, 5), wood); p.position.set(-200, 0.4, 10 + i * 22); p.receiveShadow = true; scene.add(p); }
  const yellow = new THREE.MeshStandardMaterial({ color: 0xf5b400, roughness: 0.45, metalness: 0.3 });
  const crane = (x, z, h = 22) => { const g = new THREE.Group(); const y = height(x, z); const t = new THREE.Mesh(new THREE.BoxGeometry(1.4, h, 1.4), yellow); t.position.y = h / 2; g.add(t); const j = new THREE.Mesh(new THREE.BoxGeometry(18, 1, 1), yellow); j.position.set(5, h, 0); g.add(j); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 8), new THREE.MeshStandardMaterial({ color: 0x222 })); c.position.set(12, h - 4, 0); g.add(c); g.position.set(x, y, z); g.traverse(o => o.castShadow = true); scene.add(g); colliders.push({ x, z, hw: 1, hd: 1, top: y + h }); return g; };
  crane(-185, 60); crane(-185, 20, 26);
  // industrial steelworks
  for (const [x, z, w, d, h] of [[100, 135, 26, 16, 12], [70, 140, 14, 20, 9], [110, 105, 10, 10, 6]]) building(x, z, w, d, h, 0, mats[4], false);
  for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 24, 14), new THREE.MeshStandardMaterial({ color: 0x8b8f96, metalness: 0.6, roughness: 0.4 })); s.position.set(120 + i * 5, height(120, 140) + 12, 145); s.castShadow = true; scene.add(s); }
  // construction yard
  crane(-80, 145, 20);
  for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(6, 2.6, 2.4), new THREE.MeshStandardMaterial({ color: [0xc2410c, 0x1d4ed8, 0x15803d][i % 3], roughness: 0.6, metalness: 0.4 })); const x = -90 + (i % 4) * 7, z = 110 + Math.floor(i / 4) * 4; b.position.set(x, height(x, z) + 1.3, z); b.castShadow = true; scene.add(b); colliders.push({ x, z, hw: 3, hd: 1.2, top: height(x, z) + 2.6 }); }
  // hilltop village
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, x = 210 + Math.cos(a) * 26, z = -150 + Math.sin(a) * 26; building(x, z, 7, 7, 4.5, a); }
  // the workshop (central)
  const W0 = PLACES.workshop, wy = height(W0.x, W0.z);
  const hall = new THREE.Mesh(new THREE.BoxGeometry(24, 9, 16), new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.6, metalness: 0.4 })); hall.position.set(-14, wy + 4.5, -14); hall.castShadow = hall.receiveShadow = true; scene.add(hall);
  colliders.push({ x: -14, z: -14, hw: 12, hd: 8, top: wy + 9 });
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(24.1, 0.8, 16.1), yellow); stripe.position.set(-14, wy + 8.4, -14); scene.add(stripe);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 0.15, 40), new THREE.MeshStandardMaterial({ color: 0x3b3f46, roughness: 0.7 })); pad.position.set(8, wy + 0.1, -8); pad.receiveShadow = true; scene.add(pad);
  const padRing = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.12, 6, 60), new THREE.MeshStandardMaterial({ color: 0xf5b400, emissive: 0xf5b400, emissiveIntensity: 0.6 })); padRing.rotation.x = Math.PI / 2; padRing.position.set(8, wy + 0.2, -8); scene.add(padRing);
  // bridge abutments and broken stubs
  const concrete = new THREE.MeshStandardMaterial({ color: 0xb5b2ab, roughness: 0.85, map: stoneTexture('stone') });
  for (const x of [BRIDGE.x0 - 4, BRIDGE.x1 + 4]) { const a = new THREE.Mesh(new THREE.BoxGeometry(8, 10, 10), concrete); a.position.set(x, BRIDGE.y - 5.2, BRIDGE.z); a.receiveShadow = a.castShadow = true; scene.add(a); }
  const broken = new THREE.Mesh(new THREE.BoxGeometry(7, 1, 8), concrete); broken.position.set(60, WATER - 0.2, -37); broken.rotation.set(0.3, 0.2, 0.5); scene.add(broken);
  // forests (instanced)
  const TN = Math.floor(1100 * Math.max(0.45, q.particles)), trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.35, 3, 6), new THREE.MeshStandardMaterial({ color: 0x5a3d26 }), TN);
  const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(2.2, 6.5, 7), new THREE.MeshStandardMaterial({ color: 0x2f5d34, roughness: 0.9 }), TN);
  const m4 = new THREE.Matrix4(); let n = 0;
  for (let i = 0; i < TN * 4 && n < TN; i++) {
    const x = -240 + R() * 500, z = -260 + R() * 500, h = height(x, z);
    if (h < WATER + 1 || roadDist(x, z) < 9 || Object.values(PLACES).some(p => Math.hypot(x - p.x, z - p.z) < 38) || (x < -110 && z > -30 && z < 120)) continue;
    if (noise3(x * 0.02, 4, z * 0.02) < 0.45) continue;
    const s = 0.7 + R() * 0.7; m4.makeScale(s, s, s); m4.setPosition(x, h + 1.4 * s, z); trunk.setMatrixAt(n, m4); m4.setPosition(x, h + 5.5 * s, z); crown.setMatrixAt(n, m4); n++;
    if (n % 3 === 0) colliders.push({ x, z, hw: 0.5, hd: 0.5, top: h + 8, tree: true });
  }
  trunk.count = crown.count = n; trunk.castShadow = crown.castShadow = true; scene.add(trunk, crown);
  // rocks
  const rockM = new THREE.MeshStandardMaterial({ color: 0x8a8478, roughness: 0.95, flatShading: true });
  for (let i = 0; i < 90; i++) { const x = -240 + R() * 500, z = -260 + R() * 500; if (roadDist(x, z) < 10) continue; const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + R() * 2, 0), rockM); r.position.set(x, height(x, z), z); r.rotation.set(R(), R(), R()); r.castShadow = true; scene.add(r); }
  // Stunt Park: ramps with striped tops and a sand-coloured pad
  {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f5f5f4' : '#f97316'; g.fillRect(0, i * 32, 64, 32); }
    const stripe = new THREE.CanvasTexture(c); stripe.colorSpace = THREE.SRGBColorSpace;
    const top = new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.6 }), side = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.8 });
    for (const r of RAMPS) {
      r.base = height(r.x, r.z) + 0.05;
      const L = r.len, W2 = r.w / 2, T = r.top, pos = [], uv = [];
      // corners in local (v, y, u): bottom start, top end, bottom end
      const P = [[-W2, 0, 0], [W2, 0, 0], [-W2, T, L], [W2, T, L], [-W2, 0, L], [W2, 0, L]];
      const tri = (a, b, c2, uvs) => { for (const k of [a, b, c2]) pos.push(...P[k]); uv.push(...uvs); };
      tri(0, 1, 3, [0, 0, 1, 0, 1, 1]); tri(0, 3, 2, [0, 0, 1, 1, 0, 1]);             // slope
      tri(2, 3, 5, [0, 0, 0, 0, 0, 0]); tri(2, 5, 4, [0, 0, 0, 0, 0, 0]);             // back wall
      tri(0, 2, 4, [0, 0, 0, 0, 0, 0]); tri(1, 5, 3, [0, 0, 0, 0, 0, 0]);             // sides
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
      geo.addGroup(0, 6, 0); geo.addGroup(6, 12, 1);
      const m = new THREE.Mesh(geo, [top, side]); m.position.set(r.x, r.base, r.z); m.rotation.y = r.h; m.castShadow = m.receiveShadow = true; m.material.forEach(mm => mm.side = THREE.DoubleSide); scene.add(m);
    }
    const flagM = new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0xe879f9, emissiveIntensity: 0.6 });
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, f = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.6, 6), flagM); f.position.set(Math.cos(a) * 44, height(Math.cos(a) * 44, 150 + Math.sin(a) * 44) + 1.3, 150 + Math.sin(a) * 44); scene.add(f); }
  }
  // street lamps along the main road
  const lampM = new THREE.MeshStandardMaterial({ color: 0x333 }), bulbM = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffd27a, emissiveIntensity: 0 });
  const lamps = [];
  ROADS[0].forEach((p, i) => { if (i % 1) return; const x = p[0] + 6, z = p[1] + 2, y = height(x, z); if (x > 44 && x < 76 && Math.abs(z + 40) < 9) return; const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 7), lampM); pole.position.set(x, y + 3.5, z); scene.add(pole); const b = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), bulbM); b.position.set(x, y + 7, z); scene.add(b); lamps.push(b); });
  return { colliders, ground, water, waterM, bulbM, lamps, interactives };
}
