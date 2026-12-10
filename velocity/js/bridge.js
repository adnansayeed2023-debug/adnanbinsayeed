// Engineering: the River Crossing bridge planner. Place deck sections and support piers on a
// grid, then run a load test. Real rule: no deck may span more than 8 m between supports, and
// every section must be in place. A failed test shows the stressed sections and drops them.
import { THREE } from '/odyssey/js/core/engine.js';
import { BRIDGE, WATER } from './world.js';

export const SEG = 4, NDECK = 5, PIERS = [54, 58, 62, 66], MAX_SPAN = 8;

export class Bridge {
  constructor(scene, save) {
    this.scene = scene; this.save = save; this.g = new THREE.Group(); scene.add(this.g);
    this.deckM = new THREE.MeshStandardMaterial({ color: 0x9aa1a9, roughness: 0.55, metalness: 0.7 });
    this.ghostM = new THREE.MeshBasicMaterial({ color: 0xf5b400, transparent: true, opacity: 0.25, depthWrite: false });
    this.badM = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff3b30, emissiveIntensity: 0.8 });
    this.pierM = new THREE.MeshStandardMaterial({ color: 0xb5b2ab, roughness: 0.8 });
    this.decks = []; this.piers = []; this.falling = [];
    for (let i = 0; i < NDECK; i++) {
      const x = BRIDGE.x0 + SEG * (i + 0.5);
      const m = new THREE.Mesh(new THREE.BoxGeometry(SEG - 0.04, 0.5, 8.4), this.ghostM); m.position.set(x, BRIDGE.y - 0.25, BRIDGE.z); this.g.add(m);
      const rail = new THREE.Group(); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(SEG, 0.12, 0.12), this.deckM); r.position.set(0, 1, s * 4.1); rail.add(r); for (const px of [-SEG / 2 + 0.1, 0]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1, 0.1), this.deckM); p.position.set(px, 0.5, s * 4.1); rail.add(p); } }
      rail.position.copy(m.position); rail.position.y += 0.25; this.g.add(rail);
      this.decks.push({ i, m, rail, on: false });
    }
    PIERS.forEach((x, i) => {
      const h = BRIDGE.y - (WATER - 3);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.1, h, 16), this.ghostM); m.position.set(x, BRIDGE.y - 0.5 - h / 2, BRIDGE.z); this.g.add(m);
      this.piers.push({ i, x, m, on: false });
    });
    const st = save.bridge || {};
    (st.decks || []).forEach((on, i) => this.decks[i].on = on); (st.piers || []).forEach((on, i) => this.piers[i].on = on);
    this.built = !!st.built; this.planning = false; this.refresh();
  }
  get inventory() { return { decks: NDECK - this.decks.filter(d => d.on).length, piers: 2 - this.piers.filter(p => p.on).length }; }
  toggleDeck(i) { const d = this.decks[i]; if (this.built) return false; if (!d.on && this.inventory.decks <= 0) return false; d.on = !d.on; this.store(); this.refresh(); return true; }
  togglePier(i) { const p = this.piers[i]; if (this.built) return false; if (!p.on && this.inventory.piers <= 0) return false; p.on = !p.on; this.store(); this.refresh(); return true; }
  store() { this.save.bridge = { decks: this.decks.map(d => d.on), piers: this.piers.map(p => p.on), built: this.built }; }
  refresh(bad = []) {
    const vis = this.planning || this.built;
    this.decks.forEach(d => { d.m.material = bad.includes(d.i) ? this.badM : d.on ? this.deckM : this.ghostM; d.m.visible = d.on || this.planning; d.rail.visible = d.on && (this.built || this.planning); d.m.castShadow = d.on; });
    this.piers.forEach(p => { p.m.material = p.on ? this.pierM : this.ghostM; p.m.visible = p.on || this.planning; p.m.castShadow = p.on; });
  }
  // structural check: supports are the two abutments plus placed piers
  test() {
    const sup = [BRIDGE.x0, ...this.piers.filter(p => p.on).map(p => p.x), BRIDGE.x1].sort((a, b) => a - b), bad = [];
    this.decks.forEach(d => { if (!d.on) bad.push(d.i); });
    for (let k = 0; k < sup.length - 1; k++) if (sup[k + 1] - sup[k] > MAX_SPAN + 0.01) this.decks.forEach(d => { const cx = BRIDGE.x0 + SEG * (d.i + 0.5); if (cx > sup[k] && cx < sup[k + 1] && !bad.includes(d.i)) bad.push(d.i); });
    const spans = sup.slice(1).map((x, k) => x - sup[k]);
    return { ok: bad.length === 0, bad, spans };
  }
  collapse(bad) {
    this.refresh(bad);
    setTimeout(() => {
      bad.forEach(i => { const d = this.decks[i]; if (!d.on) return; this.falling.push({ m: d.m.clone(), v: 0, r: (Math.random() - .5) * 2 }); this.g.add(this.falling[this.falling.length - 1].m); d.on = false; });
      this.store(); this.refresh();
    }, 900);
  }
  complete() { this.built = true; this.store(); this.refresh(); }
  update(dt) {
    for (let k = this.falling.length - 1; k >= 0; k--) { const f = this.falling[k]; f.v += 14 * dt; f.m.position.y -= f.v * dt; f.m.rotation.z += f.r * dt; if (f.m.position.y < WATER - 6) { this.g.remove(f.m); this.falling.splice(k, 1); } }
  }
  // the drivable surface once the bridge has passed its test
  groundAt(x, z) { if (!this.built) return null; if (x > BRIDGE.x0 - 0.5 && x < BRIDGE.x1 + 0.5 && Math.abs(z - BRIDGE.z) < 4.2) return BRIDGE.y; return null; }
}
