// The Nexus: the 3D space behind the main menu and world select.
// Five dimensional portals float around the sealed Core of Reality.
import { THREE } from '../core/engine.js';
import { dustField } from '../core/fx.js';
import { WORLDS } from './registry.js';
import { portalMesh, glowSprite, skyDome, island, rng, column, stoneTexture } from './common.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function createNexus(q) {
  const scene = new THREE.Scene(), R = rng(9), tick = [];
  scene.add(skyDome({ top: 0x02030a, mid: 0x0b1430, horizon: 0x3a2a4a, sunDir: V3(0, 0.2, -1), sunColor: 0xa78bfa, stars: 1.4 }));
  scene.fog = new THREE.FogExp2(0x0b1022, 0.006);
  scene.add(new THREE.HemisphereLight(0x8fb4ff, 0x1a1020, 0.7));
  const key = new THREE.DirectionalLight(0xffe2b0, 1.6); key.position.set(20, 40, 30); scene.add(key);
  // central platform and the sealed core
  const plat = island({ x: 0, y: -2, z: 0, r: 14, depth: 22, seed: 5, top: 0x2a3040, rock: 0x2b2f3a, grass: false }); scene.add(plat);
  const marble = new THREE.MeshStandardMaterial({ color: 0xd9d6cf, roughness: 0.5, map: stoneTexture('marble') });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const c = column(i % 2 ? 3 : 6, 0.4, marble); c.position.set(Math.cos(a) * 12.5, -2, Math.sin(a) * 12.5); scene.add(c); }
  const coreG = new THREE.Group(); coreG.position.set(0, 5, 0); scene.add(coreG);
  const coreM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.2, roughness: 0.2, metalness: 0.2 });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), coreM); coreG.add(core);
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 0), new THREE.MeshStandardMaterial({ color: 0x1b1d24, metalness: 1, roughness: 0.3, wireframe: true })); coreG.add(shell);
  coreG.add(glowSprite(0xffffff, 10, 0.5));
  const lockRings = [0, 1, 2].map(i => { const r = new THREE.Mesh(new THREE.TorusGeometry(3 + i * 0.6, 0.05, 6, 80), new THREE.MeshBasicMaterial({ color: [0xe2b85c, 0xa78bfa, 0x2ce6a4][i] })); coreG.add(r); return r; });
  tick.push(t => { core.rotation.y = t * 0.4; shell.rotation.x = t * 0.2; lockRings.forEach((r, i) => r.rotation.set(t * (0.3 + i * 0.1), t * 0.2 * (i + 1), 0)); });
  // five portals in an arc
  const portals = WORLDS.map((w, i) => {
    const a = -Math.PI / 2 + (i - 2) * 0.62, r = 24;
    const g = new THREE.Group(); g.position.set(Math.cos(a) * r, 3 + Math.sin(i * 1.7) * 1.5, Math.sin(a) * r + 10); scene.add(g);
    g.lookAt(0, 3, 10);
    const base = island({ x: 0, y: -4.2, z: 0, r: 4.2, depth: 8, seed: 60 + i, top: 0x2a3040, rock: 0x2b2f3a, grass: false }); g.add(base);
    const pm = portalMesh(w.glow, 3.2); pm.position.y = 0; g.add(pm);
    pm.userData.mat.uniforms.a.value = w.built ? 1 : 0.35;
    const light = new THREE.PointLight(w.glow, w.built ? 30 : 8, 22, 2); light.position.z = 2; g.add(light);
    const halo = glowSprite(w.glow, 12, w.built ? 0.35 : 0.12); halo.position.z = -0.5; g.add(halo);
    // a small floating emblem per world, previewing its identity
    const em = emblem(w.id, w.glow); em.position.set(0, 5.3, 0); g.add(em);
    tick.push(t => { pm.userData.tick(t + i); em.rotation.y = t * 0.6; em.position.y = 5.3 + Math.sin(t + i) * 0.25; g.position.y += Math.sin(t * 0.6 + i) * 0.002; });
    return { w, g, pm, light, halo, hit: pm.children[2] };
  });
  const dust = dustField(scene, { count: Math.floor(700 * q.particles), area: [160, 70, 160], center: [0, 8, 0], color: 0xbfd0ff, size: 0.2, opacity: 0.6 });
  tick.push(t => dust.userData.tick(t));
  // drifting debris
  for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4 + R() * 1.6, 0), new THREE.MeshStandardMaterial({ color: 0x3a3f4c, roughness: 0.9, flatShading: true })); const a = R() * 6.28, d = 30 + R() * 70; m.position.set(Math.cos(a) * d, -10 + R() * 40, Math.sin(a) * d); scene.add(m); const sp = 0.1 + R() * 0.3; tick.push(t => { m.rotation.set(t * sp, t * sp * 0.7, 0); }); }
  return { scene, portals, tick, coreG };
}

// tiny symbolic sculpture for each portal
function emblem(id, color) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.2, metalness: 0.4, roughness: 0.3 });
  if (id === 'eclipse') { const d = new THREE.Mesh(new THREE.CircleGeometry(0.7, 32), new THREE.MeshBasicMaterial({ color: 0x000000 })); const r = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.08, 8, 40), m); g.add(d, r); }
  else if (id === 'infinite') { for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.6), m); s.position.set(i * 0.22 - 0.44, i * 0.15 - 0.3, 0); g.add(s); } }
  else if (id === 'neon') { for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.6 + i * 0.25, 0.25), m); b.position.x = i * 0.32 - 0.48; b.position.y = (0.6 + i * 0.25) / 2 - 0.5; g.add(b); } }
  else if (id === 'abyss') { const s = new THREE.Mesh(new THREE.TorusKnotGeometry(0.4, 0.1, 64, 8, 2, 3), m); g.add(s); }
  else if (id === 'chronos') { const c = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.06, 8, 40), m); const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.06), m); h1.position.y = 0.25; const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.06), m); h2.position.x = 0.18; g.add(c, h1, h2); }
  return g;
}
