// Missions: three story missions that unlock each other, then repeatable courier jobs.
// Each step has a clear objective, a 3D marker, minimap icon and real completion checks.
import { THREE } from '/odyssey/js/core/engine.js';
import { PLACES, BRIDGE } from './world.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const MISSIONS = [
  { id: 'm1', name: 'Toolkit Run', reward: 600, desc: 'Take the Rover to the harbour, pick up a toolkit and bring it to the construction yard. Finish in under 2:30 for a bonus.' },
  { id: 'm2', name: 'Steel for the River', reward: 900, desc: 'Load the bridge kit at the Steelworks with the Hauler and deliver it to the River Crossing. Hard hits damage the cargo.' },
  { id: 'm3', name: 'Restore the Crossing', reward: 1500, desc: 'Design and test a bridge, drive across, then rush a generator up to Hilltop Village before time runs out.' },
];

export class Missions {
  constructor(game) {
    this.g = game; this.s = game.save; this.t = 0;
    const scene = game.scene;
    // beacon: a tall soft column of light where you need to go
    this.beacon = new THREE.Group();
    const col = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 60, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xf5b400, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    col.position.y = 30; this.beacon.add(col);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4, 0.15, 6, 48), new THREE.MeshBasicMaterial({ color: 0xffd34d })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; this.beacon.add(ring); this.ring = ring;
    scene.add(this.beacon); this.beacon.visible = false;
    // the generator crate waiting on the far bank
    this.crate = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.4), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 })); this.crate.castShadow = true; scene.add(this.crate); this.crate.visible = false;
    this.state();
  }
  state() {
    const m = this.s.missions;
    this.cur = !m.m1?.done ? 'm1' : !m.m2?.done ? 'm2' : !m.m3?.done ? 'm3' : 'jobs';
    this.step = (m[this.cur] && m[this.cur].step) || 0;
  }
  setStep(n) { (this.s.missions[this.cur] = this.s.missions[this.cur] || {}).step = n; this.step = n; this.g.audio.sfx('checkpoint'); this.g.write(); }
  finish(bonus = 0) {
    const M = MISSIONS.find(x => x.id === this.cur), m = this.s.missions[this.cur];
    m.done = true; m.best = Math.min(m.best || 1e9, Math.round(this.t)); m.step = 0;
    this.g.money(M.reward + bonus, `${M.name} complete${bonus ? ' · bonus +' + bonus : ''}`);
    this.g.audio.sfx('victory');
    const next = { m1: 'The Hauler H6 is now in your garage. Upgrades are open in the workshop.', m2: 'The bridge kit is at the river. Open the bridge planner on the west bank. Turbo engines are now for sale.', m3: 'Harbor Valley is connected again. Your reward: the Dart S1 racer with nitro. Races, the Night Run and courier jobs are open in the pause menu and at the workshop.' }[this.cur];
    this.g.ui.story('MISSION COMPLETE', `${M.name}`, next, 9);
    if (this.cur === 'm1') { this.s.unlocked.hauler = true; this.g.vehicles.hauler.obj.visible = true; }
    if (this.cur === 'm3') { this.s.missions.finale = true; this.g.unlockDart(true); }
    this.clearCargo(); this.state(); this.t = 0; this.g.write();
  }
  clearCargo() { for (const k in this.g.vehicles) this.g.vehicles[k].setCargo(null); }
  vehicle() { return this.g.driving; }
  stoppedIn(x, z, r, kind) { const v = this.g.driving; return v && (!kind || v.kind === kind) && Math.hypot(v.x - x, v.z - z) < r && Math.abs(v.v) < 2.5; }
  // a hard hit or landing damages the cargo
  impact(power) {
    const v = this.g.driving; if (!v || !v.cargo || this.g.adm?.on('god')) return;
    const loss = Math.max(0, power - 4) * 4 * v.stats().cargo; if (loss <= 0) return;
    v.cargo.integrity = Math.max(0, v.cargo.integrity - loss); v.refreshCargo();
    if (v.cargo.integrity <= 0) { this.g.ui.story('CARGO LOST', 'The load broke apart', 'Drive more carefully. Go back and load it again.', 6); v.setCargo(null); if (this.cur === 'm2') this.setStep(1); if (this.cur === 'm3' && this.step === 3) this.setStep(2); if (this.cur === 'jobs') this.job = null; }
  }
  target() {
    const B = BRIDGE, P = PLACES;
    if (this.cur === 'm1') return [null, P.harbor, P.yard][this.step];
    if (this.cur === 'm2') return [null, P.industry, { x: 36, z: -40, name: 'River Crossing · west bank' }][this.step];
    if (this.cur === 'm3') return [{ x: 36, z: -40, name: 'Bridge planner' }, { x: 82, z: -40, name: 'Far bank' }, { x: 80, z: -46, name: 'Generator' }, P.village][this.step];
    if (this.job) return this.job.stage ? P[this.job.to] : P[this.job.from];
    return null;
  }
  objective() {
    const g = this.g, v = g.driving;
    if (this.cur === 'm1') return ['Get in the Rover at the workshop (walk up to it and press E)', 'Drive to the Harbor and stop inside the yellow marker', 'Deliver the toolkit to the Construction Yard'][this.step];
    if (this.cur === 'm2') return ['Get in the Hauler H6 parked at the workshop', 'Drive to the Steelworks and stop in the marker to load the bridge kit', `Deliver the bridge kit to the River Crossing · cargo ${Math.round(v?.cargo?.integrity ?? 100)}%`][this.step];
    if (this.cur === 'm3') return ['Open the bridge planner at the River Crossing (press E at the marker)', 'Drive across your new bridge', 'Stop at the generator crate on the far bank to load it', `Deliver the generator to Hilltop Village · ${Math.max(0, Math.ceil(this.timer || 0))} s left`][this.step];
    if (this.job) return this.job.stage ? `Courier job: deliver to ${PLACES[this.job.to].name} · +${this.job.pay} credits` : `Courier job: pick up the package at ${PLACES[this.job.from].name}`;
    return 'Free roam · take a courier job at the workshop, upgrade your vehicles, explore the valley';
  }
  contextAction(inVehicle) {
    const p = this.g.p, v = this.g.driving;
    if (this.cur === 'm3' && this.step === 0 && Math.hypot(p.x - 36, p.z + 40) < 9 && (!v || Math.abs(v.v) < 2)) return { label: 'Open the bridge planner', act: () => this.g.ui.openBuild() };
    if (this.cur === 'jobs' && !this.job && (Math.hypot(p.x - 8, p.z + 8) < 7 || Math.hypot(p.x + 6, p.z + 5) < 4)) return null;
    return null;
  }
  newJob() {
    const keys = ['harbor', 'yard', 'industry', 'village', 'workshop'], from = keys[Math.floor(Math.random() * keys.length)]; let to = from; while (to === from) to = keys[Math.floor(Math.random() * keys.length)];
    const d = Math.hypot(PLACES[from].x - PLACES[to].x, PLACES[from].z - PLACES[to].z); this.job = { from, to, stage: 0, pay: Math.round(120 + d * 2.2) };
    this.g.ui.toast(`<b>Courier job accepted</b><small>${PLACES[from].name} → ${PLACES[to].name} · ${this.job.pay} credits</small>`);
  }
  update(dt) {
    const g = this.g, v = g.driving; this.t += dt;
    if (this.cur === 'm1') {
      if (this.step === 0 && v && v.kind === 'rover') this.setStep(1);
      else if (this.step === 1 && this.stoppedIn(PLACES.harbor.x, PLACES.harbor.z, 9)) { v.setCargo({ kind: 'toolkit', integrity: 100 }); this.setStep(2); g.ui.toast('<b>Toolkit loaded</b><small>Now to the Construction Yard</small>'); }
      else if (this.step === 2 && this.stoppedIn(PLACES.yard.x, PLACES.yard.z, 10) && v.cargo) this.finish(this.t < 150 ? 200 : 0);
      if (this.step === 2 && v && !v.cargo) this.setStep(1);
    } else if (this.cur === 'm2') {
      if (this.step === 0 && v && v.kind === 'hauler') this.setStep(1);
      else if (this.step === 1 && this.stoppedIn(PLACES.industry.x, PLACES.industry.z, 11, 'hauler')) { v.setCargo({ kind: 'steel', integrity: 100 }); this.setStep(2); g.audio.sfx('land'); g.ui.toast('<b>Bridge kit loaded</b><small>5 deck sections and 2 piers. Avoid hard hits.</small>'); }
      else if (this.step === 2 && this.stoppedIn(36, -40, 10, 'hauler') && v.cargo) { const bonus = Math.round(v.cargo.integrity * 3); this.s.kit = true; this.finish(bonus); }
    } else if (this.cur === 'm3') {
      if (this.step === 0 && g.bridge.built) this.setStep(1);
      else if (this.step === 1 && v && v.x > BRIDGE.x1 + 2 && Math.abs(v.z - BRIDGE.z) < 8) { this.setStep(2); g.ui.toast('<b>Your bridge holds!</b><small>Now load the generator on the far bank</small>'); }
      else if (this.step === 2 && this.stoppedIn(80, -46, 7)) { v.setCargo({ kind: 'generator', integrity: 100 }); this.timer = 150; this.setStep(3); g.ui.toast('<b>Generator loaded</b><small>150 seconds to reach Hilltop Village</small>'); }
      else if (this.step === 3) {
        this.timer -= dt; if (this.g.adm?.on('noFail')) this.timer = Math.max(this.timer, 1);
        if (this.timer <= 0) { g.ui.story('OUT OF TIME', 'The village needed it sooner', 'The generator is back at the far bank. Try again, maybe with an upgrade from the workshop.', 7); this.clearCargo(); this.setStep(2); }
        else if (this.stoppedIn(PLACES.village.x, PLACES.village.z, 12) && v.cargo) this.finish(Math.round(this.timer * 4));
      }
    } else if (this.job) {
      const j = this.job, P = PLACES;
      if (!j.stage && this.stoppedIn(P[j.from].x, P[j.from].z, 10)) { v.setCargo({ kind: 'package', integrity: 100 }); j.stage = 1; g.audio.sfx('mote'); }
      else if (j.stage && this.stoppedIn(P[j.to].x, P[j.to].z, 10) && v.cargo) { g.money(Math.round(j.pay * (0.5 + v.cargo.integrity / 200)), 'Courier delivery'); this.s.jobs++; this.clearCargo(); this.job = null; g.write(); }
    }
    this.crate.visible = this.cur === 'm3' && this.step === 2; if (this.crate.visible) this.crate.position.set(80, g.ground(80, -46) + 0.6, -46);
    const tg = this.target();
    this.beacon.visible = !!tg; if (tg) { this.beacon.position.set(tg.x, g.ground(tg.x, tg.z), tg.z); this.ring.scale.setScalar(1 + Math.sin(this.t * 3) * 0.06); }
  }
}
