// "The Wayfarer": an original procedural character built from simple shapes,
// animated in code (idle, walk, run, sprint, jump, fall, land, slide, interact, swim, wall-run).
import { THREE } from '../core/engine.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export class Character {
  constructor() {
    const g = this.root = new THREE.Group();
    const coat = new THREE.MeshStandardMaterial({ color: 0x1a2a26, roughness: 0.62, metalness: 0.15 });
    const plate = new THREE.MeshStandardMaterial({ color: 0x24433a, roughness: 0.35, metalness: 0.6 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xd7a948, roughness: 0.28, metalness: 1 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xb98563, roughness: 0.55 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x0d1412, roughness: 0.8 });
    this.coreMat = new THREE.MeshStandardMaterial({ color: 0x0b3, emissive: 0x2cffb0, emissiveIntensity: 2.2, roughness: 0.2 });
    const visor = new THREE.MeshStandardMaterial({ color: 0x062018, emissive: 0x3dffc0, emissiveIntensity: 1.4, roughness: 0.1, metalness: 0.4 });
    const cloth = new THREE.MeshStandardMaterial({ color: 0x0f5c44, roughness: 0.75, side: THREE.DoubleSide });
    this.mats = { coat, plate, gold, skin, dark, cloth };
    const cap = (r, l, m) => { const mm = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 4, 10), m); mm.castShadow = true; return mm; };
    const box = (w, h, d, m) => { const mm = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); mm.castShadow = true; return mm; };

    this.hips = new THREE.Group(); this.hips.position.y = 0.95; g.add(this.hips);
    const pelvis = cap(0.17, 0.12, coat); pelvis.rotation.z = Math.PI / 2; this.hips.add(pelvis);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 20), gold); belt.rotation.x = Math.PI / 2; belt.position.y = 0.06; this.hips.add(belt);
    // torso
    this.spine = new THREE.Group(); this.spine.position.y = 0.08; this.hips.add(this.spine);
    const chest = cap(0.22, 0.32, coat); chest.position.y = 0.3; chest.scale.set(1.05, 1, 0.78); this.spine.add(chest);
    const chestPlate = box(0.34, 0.26, 0.08, plate); chestPlate.position.set(0, 0.36, 0.15); this.spine.add(chestPlate);
    this.core = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), this.coreMat); this.core.position.set(0, 0.37, 0.2); this.spine.add(this.core);
    const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 6, 18), gold); coreRing.position.set(0, 0.37, 0.195); this.spine.add(coreRing);
    for (const s of [-1, 1]) { const pad = box(0.16, 0.07, 0.22, plate); pad.position.set(0.25 * s, 0.56, 0); pad.rotation.z = -0.35 * s; this.spine.add(pad); const trim = box(0.17, 0.02, 0.23, gold); trim.position.set(0.25 * s, 0.6, 0); trim.rotation.z = -0.35 * s; this.spine.add(trim); }
    // scarf + cape
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.05, 8, 16), cloth); scarf.rotation.x = Math.PI / 2; scarf.position.y = 0.62; this.spine.add(scarf);
    this.cape = []; let parent = this.spine;
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Group(); seg.position.set(0, i === 0 ? 0.58 : -0.2, i === 0 ? -0.17 : 0); parent.add(seg);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.42 - i * 0.03, 0.21), cloth); m.position.y = -0.1; m.castShadow = true; seg.add(m);
      this.cape.push(seg); parent = seg;
    }
    // head with hood and glowing visor
    this.neck = new THREE.Group(); this.neck.position.y = 0.68; this.spine.add(this.neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), skin); head.position.y = 0.13; head.castShadow = true; this.neck.add(head);
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.165, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), coat); hood.position.set(0, 0.15, -0.02); hood.rotation.x = -0.25; hood.castShadow = true; this.neck.add(hood);
    const vis = box(0.2, 0.045, 0.05, visor); vis.position.set(0, 0.15, 0.115); this.neck.add(vis);
    const mask = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 10, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), dark); mask.position.set(0, 0.13, 0.015); this.neck.add(mask);
    // limbs
    this.arm = {}; this.leg = {};
    for (const s of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.set(0.27 * s, 0.53, 0); this.spine.add(sh);
      const ua = cap(0.065, 0.2, coat); ua.position.y = -0.15; sh.add(ua);
      const el = new THREE.Group(); el.position.y = -0.3; sh.add(el);
      const fa = cap(0.058, 0.18, plate); fa.position.y = -0.13; el.add(fa);
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 12), gold); cuff.position.y = -0.2; el.add(cuff);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), dark); hand.position.y = -0.28; el.add(hand);
      this.arm[s] = { sh, el };
      const hp = new THREE.Group(); hp.position.set(0.1 * s, -0.02, 0); this.hips.add(hp);
      const th = cap(0.085, 0.27, coat); th.position.y = -0.2; hp.add(th);
      const kn = new THREE.Group(); kn.position.y = -0.42; hp.add(kn);
      const sn = cap(0.07, 0.26, plate); sn.position.y = -0.2; kn.add(sn);
      const kp = box(0.1, 0.1, 0.06, gold); kp.position.set(0, -0.02, 0.07); kn.add(kp);
      const boot = box(0.13, 0.1, 0.26, dark); boot.position.set(0, -0.44, 0.05); kn.add(boot);
      this.leg[s] = { hp, kn };
    }
    // core light (only on medium+ quality; set by game)
    this.light = new THREE.PointLight(0x3dffc0, 0.6, 4, 2); this.light.position.set(0, 1.4, 0.4); g.add(this.light);
    this.phase = 0; this.land = 0; this.t = 0; this.capeV = 0;
  }
  // state: {speed, maxSpeed, grounded, vy, gs, slide, interact, swim, wallRun, sprint}
  animate(dt, st) {
    this.t += dt;
    const sp = st.speed, k = Math.min(1, sp / 7.5), run = Math.min(1, sp / 4);
    this.phase += dt * (3 + sp * 1.25);
    const ph = this.phase, s1 = Math.sin(ph), c1 = Math.cos(ph);
    const L = this.leg, A = this.arm, lerp = (o, key, v, r = 14) => { o[key] += (v - o[key]) * Math.min(1, dt * r); };
    this.land = Math.max(0, this.land - dt * 4);
    this.coreMat.emissiveIntensity = 1.8 + Math.sin(this.t * 3) * 0.5 + (st.ability ? 2 : 0);
    if (st.swim) {
      lerp(this.hips.rotation, 'x', 1.25); lerp(this.hips.position, 'y', 0.95);
      const sw = Math.sin(this.t * 6);
      for (const s of [-1, 1]) { lerp(L[s].hp.rotation, 'x', sw * 0.4 * s); lerp(L[s].kn.rotation, 'x', 0.3); lerp(A[s].sh.rotation, 'x', -2.6 + Math.sin(this.t * 2.2 + s) * 0.6); lerp(A[s].sh.rotation, 'z', 0.3 * s); lerp(A[s].el.rotation, 'x', -0.3); }
      lerp(this.spine.rotation, 'x', 0); this.capeAnim(dt, 0.6);
      return;
    }
    lerp(this.hips.rotation, 'x', 0);
    if (st.slide) {
      lerp(this.hips.position, 'y', 0.5); lerp(this.spine.rotation, 'x', -0.55);
      lerp(L[1].hp.rotation, 'x', -1.3); lerp(L[1].kn.rotation, 'x', 0.1); lerp(L[-1].hp.rotation, 'x', -0.3); lerp(L[-1].kn.rotation, 'x', 1.6);
      for (const s of [-1, 1]) { lerp(A[s].sh.rotation, 'x', 0.4); lerp(A[s].sh.rotation, 'z', 0.9 * s); lerp(A[s].el.rotation, 'x', -0.2); }
      this.capeAnim(dt, 1); return;
    }
    if (st.wallRun) {
      lerp(this.spine.rotation, 'z', 0.35 * st.wallRun);
      for (const s of [-1, 1]) { lerp(L[s].hp.rotation, 'x', s1 * 1.0 * s); lerp(L[s].kn.rotation, 'x', 0.8 + c1 * 0.6 * s); lerp(A[s].sh.rotation, 'x', -s1 * 0.9 * s); }
      lerp(A[st.wallRun].sh.rotation, 'z', 1.2 * st.wallRun);
      lerp(this.hips.position, 'y', 0.95); this.capeAnim(dt, 1); return;
    }
    lerp(this.spine.rotation, 'z', 0);
    if (!st.grounded) {
      const rising = st.vy * st.gs > 0;
      lerp(this.hips.position, 'y', 0.95);
      lerp(this.spine.rotation, 'x', rising ? 0.15 : -0.05, 8);
      for (const s of [-1, 1]) {
        lerp(L[s].hp.rotation, 'x', rising ? (s > 0 ? -0.9 : 0.3) : -0.3 + Math.sin(this.t * 9 + s) * 0.2, 8);
        lerp(L[s].kn.rotation, 'x', rising ? (s > 0 ? 1.3 : 0.5) : 0.6, 8);
        lerp(A[s].sh.rotation, 'x', rising ? -2.2 : -1.1 + Math.sin(this.t * 7 + s) * 0.25, 8);
        lerp(A[s].sh.rotation, 'z', (rising ? 0.3 : 0.9) * s, 8);
        lerp(A[s].el.rotation, 'x', rising ? -0.4 : -0.5, 8);
      }
      this.capeAnim(dt, 1.2); return;
    }
    // grounded: idle -> walk -> run -> sprint blend
    const bob = Math.abs(s1) * 0.06 * run, breath = Math.sin(this.t * 2) * 0.012;
    lerp(this.hips.position, 'y', 0.95 - bob * 0.6 + breath - this.land * 0.22, 20);
    lerp(this.spine.rotation, 'x', 0.08 + k * 0.32 + this.land * 0.3);
    for (const s of [-1, 1]) {
      const sw = s1 * s;
      lerp(L[s].hp.rotation, 'x', -sw * (0.25 + 0.75 * run) * (sp > 0.2 ? 1 : 0) - this.land * 0.5, 18);
      lerp(L[s].kn.rotation, 'x', (sp > 0.2 ? Math.max(0, Math.sin(ph * 1 * s + (s > 0 ? 1.4 : 1.4 + Math.PI)) ) * (0.4 + 1.1 * run) : 0.05) + this.land * 0.9, 18);
      lerp(A[s].sh.rotation, 'x', sp > 0.2 ? sw * (0.3 + 0.8 * run) : Math.sin(this.t * 2 + s) * 0.03, 18);
      lerp(A[s].sh.rotation, 'z', (0.12 + (sp > 0.2 ? 0 : 0.05)) * s);
      lerp(A[s].el.rotation, 'x', -0.25 - run * 0.9);
    }
    if (st.interact > 0) { lerp(A[1].sh.rotation, 'x', -1.5, 20); lerp(A[1].el.rotation, 'x', -0.2, 20); }
    if (this.footCb && sp > 0.3) { const f = Math.sign(s1); if (f !== this.lastF) { this.lastF = f; this.footCb(); } }
    this.capeAnim(dt, k);
  }
  capeAnim(dt, amt) {
    this.capeV += dt * (3 + amt * 6);
    this.cape.forEach((seg, i) => { const tgt = (i === 0 ? 0.15 + amt * 0.7 : 0.12 + amt * 0.12) + Math.sin(this.capeV + i * 0.9) * (0.05 + amt * 0.08); seg.rotation.x += (tgt - seg.rotation.x) * Math.min(1, dt * 8); });
  }
}
