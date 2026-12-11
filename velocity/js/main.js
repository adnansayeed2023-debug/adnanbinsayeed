// VELOCITY — BUILD THE IMPOSSIBLE. An engineering adventure by Adnan Bin Sayeed.
// Main loop: player on foot, two vehicles, first/third-person cameras, day/night, missions,
// workshop, bridge engineering and saving.
import { Engine, THREE, defaultQuality } from '/odyssey/js/core/engine.js';
import { Character } from '/odyssey/js/player/character.js';
import { Audio } from '/odyssey/js/audio/audio.js';
import { skyDome, cloudSea } from '/odyssey/js/worlds/common.js';
import { buildWorld, height, isRoad, WATER, PLACES, BRIDGE, rampHeight } from './world.js';
import { Vehicle, SPECS } from './vehicle.js';
import { Bridge } from './bridge.js';
import { Missions } from './missions.js';
import { UI } from './ui.js';
import { Races, Weather, Achievements } from './extras.js';
import { makeAdmin } from './admin.js';
import { ADMIN } from './vehicle.js';

export const VERSION = '1.2.0';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const KEY = 'velocity-save';

// ---------- save ----------
function freshSave() {
  return { v: 1, started: false, credits: 300, unlocked: { rover: true, hauler: false, dart: false }, cfg: { rover: { engine: 0, tires: 0, chassis: 0, module: 0, color: 0xe2702a }, hauler: { engine: 0, tires: 0, chassis: 0, module: 0, color: 0xf5b400 }, dart: { engine: 0, tires: 0, chassis: 0, module: 0, color: 0x2563eb } }, races: {}, raceDone: {}, ach: {}, ach_n: {},
    owned: { engine: [0], tires: [0], chassis: [0], module: [0] }, condition: { rover: 100, hauler: 100, dart: 100 }, missions: {}, jobs: 0, bridge: null, stats: { km: 0, time: 0, crashes: 0 },
    settings: { quality: null, master: 0.8, music: 0.4, sfx: 0.8, sens: 1, invertY: false, daynight: true, units: 'kmh', weather: 'auto' }, pos: null };
}
function loadSave() {
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!d || d.v !== 1) return freshSave(); const f = freshSave(); for (const k in f) if (d[k] === undefined) d[k] = f[k]; d.settings = Object.assign(f.settings, d.settings); for (const k of ['cfg', 'condition', 'unlocked']) d[k] = Object.assign({}, f[k], d[k]); return d; }
  catch (e) { return freshSave(); }
}

// ---------- audio with an engine and ambience ----------
class VAudio extends Audio {
  engineSet(on, rpm = 900, load = 0, heavy = false) {
    if (!this.ctx) return;
    if (on && !this.eng) {
      const c = this.ctx, o1 = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
      o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 600; g.gain.value = 0;
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(this.sfxBus); o1.start(); o2.start(); this.eng = { o1, o2, f, g };
    }
    if (!this.eng) return;
    const t = this.ctx.currentTime, base = (heavy ? 26 : 34) + (rpm - 900) / 4800 * (heavy ? 70 : 110);
    this.eng.o1.frequency.setTargetAtTime(base, t, 0.05); this.eng.o2.frequency.setTargetAtTime(base * 0.5, t, 0.05);
    this.eng.f.frequency.setTargetAtTime(400 + load * 900 + (rpm - 900) * 0.15, t, 0.08);
    this.eng.g.gain.setTargetAtTime(on ? 0.05 + load * 0.05 : 0, t, 0.1);
  }
  ambience(sea, wind) {
    if (!this.ctx) return;
    if (!this.amb) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; s.loop = true; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.sfxBus); s.start(); this.amb = { f, g }; }
    const t = this.ctx.currentTime; this.amb.g.gain.setTargetAtTime(0.02 + sea * 0.06 + wind * 0.03, t, 0.5); this.amb.f.frequency.setTargetAtTime(300 + sea * 500 + Math.sin(t * 0.4) * 120 * sea, t, 0.3);
  }
  playStep(name, i, when, beat) {
    if (name !== 'velocity') return super.playStep(name, i, when, beat);
    const T = (f, d, o) => this.tone(f, d, Object.assign({ bus: 'music', when }, o)), mtof = m => 440 * Math.pow(2, (m - 69) / 12);
    const prog = [[48, 55, 60, 64], [43, 50, 55, 59], [45, 52, 57, 60], [41, 48, 53, 57]], ch = prog[Math.floor(i / 8) % 4];
    T(mtof(ch[[0, 2, 1, 3, 2, 3, 1, 2][i % 8]] + 12), 0.9, { type: 'triangle', vol: 0.035, attack: 0.004 });
    if (i % 8 === 0) T(mtof(ch[0] - 12), beat * 7, { type: 'sine', vol: 0.06, attack: 0.05 });
    if (i % 4 === 2) this.hiss(0.05, { vol: 0.02, freq: 6000, q: 1, bus: 'music', when });
  }
}

// ---------- input ----------
class Input {
  constructor(canvas) {
    this.keys = new Set(); this.edge = new Set(); this.look = { x: 0, y: 0 }; this.stick = { x: 0, y: 0, id: null }; this.btn = {}; this.enabled = false; this.sens = 1;
    this.touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
    const map = { KeyE: 'interact', KeyV: 'camera', KeyM: 'map', Escape: 'pause', KeyP: 'pause', Space: 'jump', KeyH: 'horn', KeyL: 'lights', KeyR: 'reset' };
    addEventListener('keydown', e => { if (e.target.closest?.('input,select,textarea')) return; if (this.enabled && ['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (!this.keys.has(e.code) && map[e.code]) this.edge.add(map[e.code]); this.keys.add(e.code); });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('click', () => { if (this.enabled && !this.touch && document.pointerLockElement !== canvas) canvas.requestPointerLock?.(); });
    addEventListener('mousemove', e => { if (document.pointerLockElement === canvas) { this.look.x += e.movementX * 0.0022 * this.sens; this.look.y += e.movementY * 0.0022 * this.sens * (this.invertY ? -1 : 1); } });
    canvas.addEventListener('wheel', e => { this.zoom = (this.zoom || 0) + Math.sign(e.deltaY); }, { passive: true });
    if (this.touch) this.buildTouch();
  }
  buildTouch() {
    const el = document.createElement('div'); el.className = 'vtouch'; el.innerHTML = `<div class="stick" id="vStick"><div class="knob" id="vKnob"></div></div>
      <div class="vbtns"><button data-a="map">🗺</button><button data-a="camera">👁</button><button data-a="interact" id="vE">E</button><button data-h="run" id="vRun">»</button><button data-a="jump" data-h="jump" class="big" id="vJump">⤒</button></div>`;
    document.body.appendChild(el); this.touchEl = el;
    const stick = el.querySelector('#vStick'), knob = el.querySelector('#vKnob'); let look = null; const R = 52;
    addEventListener('touchstart', e => { if (!this.enabled) return; for (const t of e.changedTouches) { if (t.target.closest('button,.panel,.vui')) continue; if (t.clientX < innerWidth * 0.42 && this.stick.id === null) { this.stick.id = t.identifier; this.stick.ox = t.clientX; this.stick.oy = t.clientY; stick.style.left = (t.clientX - 60) + 'px'; stick.style.top = (t.clientY - 60) + 'px'; stick.classList.add('on'); } else if (!look) look = { id: t.identifier, x: t.clientX, y: t.clientY }; } }, { passive: true });
    addEventListener('touchmove', e => { for (const t of e.changedTouches) { if (t.identifier === this.stick.id) { let dx = t.clientX - this.stick.ox, dy = t.clientY - this.stick.oy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } this.stick.x = dx / R; this.stick.y = dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`; } else if (look && t.identifier === look.id) { this.look.x += (t.clientX - look.x) * 0.006 * this.sens; this.look.y += (t.clientY - look.y) * 0.006 * this.sens; look.x = t.clientX; look.y = t.clientY; } } }, { passive: true });
    const end = e => { for (const t of e.changedTouches) { if (t.identifier === this.stick.id) { this.stick.id = null; this.stick.x = this.stick.y = 0; knob.style.transform = ''; stick.classList.remove('on'); } if (look && t.identifier === look.id) look = null; } };
    addEventListener('touchend', end); addEventListener('touchcancel', end);
    el.querySelectorAll('button').forEach(b => { const a = b.dataset.a, h = b.dataset.h; b.addEventListener('pointerdown', e => { e.preventDefault(); if (a) this.edge.add(a); if (h) this.btn[h] = true; b.classList.add('on'); }); const up = () => { if (h) this.btn[h] = false; b.classList.remove('on'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up); });
  }
  showTouch(on, driving, nitro) { if (!this.touchEl) return; this.touchEl.classList.toggle('show', on); this.touchEl.querySelector('#vJump').textContent = driving ? '⛔' : '⤒'; this.touchEl.querySelector('#vRun').textContent = driving ? (nitro ? '🔥' : '📯') : '»'; }
  read() {
    const k = this.keys; let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), y = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0);
    if (this.stick.id !== null) { x = this.stick.x; y = this.stick.y; }
    this.mx = x; this.my = y; this.run = k.has('ShiftLeft') || k.has('ShiftRight') || !!this.btn.run; this.jumpHeld = k.has('Space') || !!this.btn.jump;
  }
  pressed(a) { if (this.edge.has(a)) { this.edge.delete(a); return true; } return false; }
  flush() { this.edge.clear(); this.look.x = this.look.y = 0; }
}

// ---------- the game ----------
class Game {
  constructor() {
    this.save = loadSave(); const st = this.save.settings; if (!st.quality) st.quality = defaultQuality();
    this.canvas = document.getElementById('c');
    this.engine = new Engine(this.canvas, st.quality);
    this.scene = new THREE.Scene(); this.engine.setScene(this.scene, { bloom: [0.35, 0.4, 0.9], exposure: 1.0, envIntensity: 0.6 });
    this.audio = new VAudio(st); this.input = new Input(this.canvas); this.input.sens = st.sens; this.input.invertY = st.invertY;
    addEventListener('pointerdown', () => this.audio.start()); addEventListener('keydown', () => this.audio.start());
    this.buildScene();
    this.ui = new UI(this); this.missions = new Missions(this); this.races = new Races(this); this.weather = new Weather(this); this.ach = new Achievements(this);
    this.adm = makeAdmin(this); ADMIN.on = k => this.adm.on(k); ADMIN.val = k => this.adm.val(k);
    addEventListener('keydown', e => { if (e.code === 'F2' && this.mode === 'play') this.pause(); }, true);
    this.mode = 'menu'; this.cam = 'tp'; this.yaw = Math.PI; this.pitch = 0.25; this.camPos = V3(30, 30, 40); this.tod = 9.5; this.clock = new THREE.Clock(); this.camBlend = 1; this.lookIdle = 0;
    this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
    this.ui.mainMenu();
    try { if (sessionStorage.getItem('velocity-autostart')) { sessionStorage.removeItem('velocity-autostart'); this.ui.closeAll(); this.start(); } } catch (e) {}
  }
  buildScene() {
    const s = this.scene, q = this.engine.q;
    this.sky = skyDome({ top: 0x2f6fbf, mid: 0x7fb3e6, horizon: 0xe9e2cf, sunDir: V3(0.4, 0.6, -0.5), sunColor: 0xfff2d0, stars: 0 }); s.add(this.sky);
    s.fog = new THREE.Fog(0xcfe0ea, 120, 520);
    this.sun = new THREE.DirectionalLight(0xfff1d6, 2.8); s.add(this.sun); s.add(this.sun.target);
    Object.assign(this.sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 300 }); this.sun.shadow.bias = -0.0003; this.sun.shadow.normalBias = 0.04;
    this.engine.applyShadow(this.sun);
    this.hemi = new THREE.HemisphereLight(0xcfe6ff, 0x5a4a32, 1.0); s.add(this.hemi);
    cloudSea(s, { y: 120, count: Math.floor(60 * q.particles) + 10, spread: 900, color: 0xffffff, opacity: 0.8, size: [60, 140] });
    this.world = buildWorld(s, q);
    this.bridge = new Bridge(s, this.save);
    // player
    this.char = new Character(); s.add(this.char.root); this.char.light.visible = false;
    this.p = { x: 12, y: 0, z: 4, vx: 0, vz: 0, vy: 0, facing: Math.PI, grounded: true };
    this.char.footCb = () => this.audio.sfx('step');
    // vehicles
    this.vehicles = {
      rover: new Vehicle('rover', s, this.save.cfg.rover),
      hauler: new Vehicle('hauler', s, this.save.cfg.hauler),
      dart: new Vehicle('dart', s, this.save.cfg.dart),
    };
    this.vehicles.dart.place(16, -2, -Math.PI / 4, this.ground.bind(this));
    this.vehicles.rover.place(8, -8, -Math.PI / 4, this.ground.bind(this)); this.vehicles.hauler.place(-2, 10, Math.PI / 2, this.ground.bind(this));
    for (const k in this.vehicles) { this.vehicles[k].condition = this.save.condition[k]; const q = this.save.veh && this.save.veh[k]; if (q && isFinite(q.x)) this.vehicles[k].place(q.x, q.z, q.h, this.ground.bind(this)); }
    this.vehicles.hauler.obj.visible = !!this.save.unlocked.hauler; this.vehicles.dart.obj.visible = !!this.save.unlocked.dart;
    this.driving = null;
  }
  ground(x, z) { const b = this.bridge && this.bridge.groundAt(x, z); if (b !== null && b !== undefined) return b; const r = rampHeight(x, z); const g = Math.max(height(x, z), WATER - 3); return r !== null ? Math.max(g, r) : g; }
  unlockDart(gift) { if (this.save.unlocked.dart) return; this.save.unlocked.dart = true; const d = this.vehicles.dart; d.obj.visible = true; d.place(16, -2, -Math.PI / 4, (x, z) => this.ground(x, z)); if (!gift) this.ui.toast('<b>🏎️ Dart S1 is yours</b><small>It is waiting next to the workshop</small>'); this.ach && this.ach.unlock('dart'); this.write(); }
  write() { this.save.condition = {}; for (const k in this.vehicles) this.save.condition[k] = this.vehicles[k].condition; this.save.pos = { x: this.p.x, z: this.p.z }; this.save.veh = {}; for (const k in this.vehicles) { const v = this.vehicles[k]; this.save.veh[k] = { x: v.x, z: v.z, h: v.h }; } this.save.inVeh = this.driving ? this.driving.kind : null; try { localStorage.setItem(KEY, JSON.stringify(this.save)); } catch (e) {} }
  newGame() { const st = this.save.settings; this.save = freshSave(); this.save.settings = st; this.save.started = true; try { localStorage.setItem(KEY, JSON.stringify(this.save)); sessionStorage.setItem('velocity-autostart', '1'); } catch (e) {} location.reload(); }
  start() {
    this.save.started = true; this.mode = 'play'; this.input.enabled = true; this.input.flush(); this.ui.hud(true); this.input.showTouch(true, false);
    if (this.save.pos) { this.p.x = this.save.pos.x; this.p.z = this.save.pos.z; } this.p.y = this.ground(this.p.x, this.p.z);
    this.audio.music(this.save.settings.music > 0 ? 'velocity' : null); this.clock.getDelta();
    if (this.save.inVeh && this.vehicles[this.save.inVeh] && this.vehicles[this.save.inVeh].obj.visible && !this.driving) this.enter(this.vehicles[this.save.inVeh]);
    this.write();
    if (!this.save.missions.intro) { this.save.missions.intro = 1; this.ui.story('MISSION 1 · TOOLKIT RUN', 'Welcome to Harbor Valley', 'The valley’s only bridge washed out in the spring floods. The Velocity Workshop is the only crew left with the tools to bring it back. Start with a simple run: take the Rover and pick up a toolkit at the harbour.', 10); }
  }
  pause() { if (this.mode !== 'play') return; this.mode = 'paused'; this.input.enabled = false; if (document.pointerLockElement) document.exitPointerLock(); this.input.showTouch(false); this.ui.pauseMenu(); }
  resume() { this.ui.closeAll(); this.mode = 'play'; this.input.enabled = true; this.input.flush(); this.input.showTouch(true, !!this.driving, !!(this.driving && this.driving.spec.nitro)); this.clock.getDelta(); }
  money(n, why) { this.save.credits += n; this.ui.toast(`<b>${n > 0 ? '+' : ''}${n.toLocaleString()} credits</b><small>${why || ''}</small>`); this.audio.sfx(n > 0 ? 'collect' : 'ui'); this.write(); }
  // ---------- vehicles ----------
  enter(v) {
    if (!v.obj.visible) return; this.driving = v; this.save.lastVeh = v.kind; this.char.root.visible = false; this.audio.sfx('ui'); this.input.showTouch(true, true, !!v.spec.nitro);
    this.ui.toast(`<b>${v.spec.name}</b><small>${this.input.touch ? 'Stick: steer, up to drive, down to brake · E to get out' : (v.spec.nitro ? 'Hold Shift for nitro · ' : '') + 'W/S drive and brake · A/D steer · Space handbrake · E get out · V camera'}</small>`);
  }
  exit() {
    const v = this.driving; if (!v) return; if (Math.abs(v.v) > 3) { this.ui.toast('<b>Slow down first</b><small>Stop the vehicle to get out</small>'); return; } if (this.races.on) this.races.cancel('Race cancelled');
    const side = V3(Math.cos(v.h), 0, -Math.sin(v.h)).multiplyScalar(v.spec.track / 2 + 1.4);
    this.p.x = v.x + side.x; this.p.z = v.z + side.z; this.p.y = this.ground(this.p.x, this.p.z) + 0.2; this.p.vx = this.p.vz = 0; this.p.facing = v.h;
    this.driving = null; this.char.root.visible = this.cam !== 'fp'; this.audio.engineSet(false); this.input.showTouch(true, false); this.yaw = v.h + Math.PI; this.write();
  }
  nearestVehicle(r = 4.4) { let best = null, bd = r; for (const k in this.vehicles) { const v = this.vehicles[k]; if (!v.obj.visible) continue; const d = Math.hypot(v.x - this.p.x, v.z - this.p.z); if (d < bd + v.spec.r - 1.6) { bd = d; best = v; } } return best; }
  // ---------- player on foot ----------
  walk(dt) {
    const inp = this.input, p = this.p, fw = V3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), rt = V3(-fw.z, 0, fw.x);
    const want = V3(0, 0, 0).addScaledVector(rt, inp.mx).addScaledVector(fw, -inp.my); const mag = Math.min(1, want.length()); if (mag > 0.01) want.normalize();
    const sp = (inp.run ? 7.2 : 4.2) * mag, acc = p.grounded ? 30 : 8;
    p.vx += Math.max(-acc * dt, Math.min(acc * dt, want.x * sp - p.vx)); p.vz += Math.max(-acc * dt, Math.min(acc * dt, want.z * sp - p.vz));
    if (inp.pressed('jump') && p.grounded) { p.vy = 6.8; p.grounded = false; this.audio.sfx('jump'); }
    p.vy -= 22 * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt;
    for (const c of this.world.colliders) { const dx = p.x - c.x, dz = p.z - c.z, ox = c.hw + 0.4 - Math.abs(dx), oz = c.hd + 0.4 - Math.abs(dz); if (ox > 0 && oz > 0 && p.y < c.top - 0.3) { if (ox < oz) p.x += Math.sign(dx) * ox; else p.z += Math.sign(dz) * oz; } }
    for (const k in this.vehicles) { const v = this.vehicles[k]; if (!v.obj.visible) continue; const dx = p.x - v.x, dz = p.z - v.z, d = Math.hypot(dx, dz), r = v.spec.r * 0.8; if (d < r && d > 0.01) { p.x = v.x + dx / d * r; p.z = v.z + dz / d * r; } }
    const g = this.ground(p.x, p.z);
    if (p.y <= g) { if (!p.grounded && p.vy < -9) this.char.land = 0.8; p.y = g; p.vy = 0; p.grounded = true; } else if (p.y > g + 0.3) p.grounded = false;
    if (g < WATER - 0.4 && p.y < WATER - 0.6) { p.y = WATER - 0.6; p.vy = 0; p.grounded = true; }   // wading / swimming at the surface
    const hs = Math.hypot(p.vx, p.vz); if (hs > 0.3) { let d = Math.atan2(p.vx, p.vz) - p.facing; d = Math.atan2(Math.sin(d), Math.cos(d)); p.facing += d * Math.min(1, dt * 12); }
    this.char.root.position.set(p.x, p.y, p.z); this.char.root.rotation.y = p.facing;
    this.char.animate(dt, { speed: hs, grounded: p.grounded, vy: p.vy, gs: 1, slide: false, interact: 0, ability: false, swim: g < WATER - 1.2, wallRun: 0 });
  }
  // ---------- cameras ----------
  camera(dt) {
    const c = this.engine.camera, inp = this.input, l = { x: inp.look.x, y: inp.look.y }; inp.look.x = inp.look.y = 0;
    if (inp.pressed('camera')) { this.cam = this.cam === 'tp' ? 'fp' : 'tp'; this.camBlend = 0; this.ui.camChip(this.cam); this.audio.sfx('ui'); }
    if (inp.zoom) { this.zoomK = Math.max(-3, Math.min(8, (this.zoomK || 0) + inp.zoom)); inp.zoom = 0; }
    this.camBlend = Math.min(1, this.camBlend + dt * 2.5);
    const rate = this.cam === 'fp' ? (this.camBlend < 1 ? 8 : 40) : 9;
    let pos, look;
    if (this.driving) {
      const v = this.driving, fx = Math.sin(v.h), fz = Math.cos(v.h);
      if (Math.abs(l.x) + Math.abs(l.y) > 0) this.lookIdle = 0; else this.lookIdle += dt;
      this.orbit = (this.orbit || 0) - l.x; this.pitch = Math.max(-0.4, Math.min(1.0, this.pitch + l.y));
      if (this.lookIdle > 1.6) this.orbit *= 1 - Math.min(1, dt * 2);
      if (this.cam === 'fp') {
        pos = v.seatWorld(); const a = v.h + this.orbit * 0.9;
        look = pos.clone().add(V3(Math.sin(a), -0.12 - this.pitch * 0.3 + 0.08, Math.cos(a)).multiplyScalar(10));
      } else {
        const dist = (v.kind === 'hauler' ? 11 : v.kind === 'dart' ? 6.8 : 7.5) + (this.zoomK || 0) + (v.boost ? 1.2 : 0), a = v.h + Math.PI + this.orbit, up = (v.kind === 'hauler' ? 3.6 : 2.6) + this.pitch * 3;
        pos = V3(v.x + Math.sin(a) * dist, v.y + up, v.z + Math.cos(a) * dist); look = V3(v.x + fx * 3, v.y + 1.4, v.z + fz * 3);
        const gy = this.ground(pos.x, pos.z) + 0.8; if (pos.y < gy) pos.y = gy;
      }
    } else {
      this.yaw -= l.x; this.pitch = Math.max(-1.2, Math.min(1.3, this.pitch + l.y));
      const p = this.p;
      if (this.cam === 'fp') {
        pos = V3(p.x, p.y + 1.62, p.z); look = pos.clone().add(V3(-Math.sin(this.yaw) * Math.cos(this.pitch), -Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)));
        this.char.root.visible = this.camBlend < 0.6;
      } else {
        const dist = 4.6 + (this.zoomK || 0) * 0.6, cp = Math.cos(this.pitch * 0.8 + 0.15);
        pos = V3(p.x + Math.sin(this.yaw) * dist * cp, p.y + 1.6 + Math.sin(this.pitch * 0.8 + 0.15) * dist, p.z + Math.cos(this.yaw) * dist * cp); look = V3(p.x, p.y + 1.45, p.z);
        const gy = this.ground(pos.x, pos.z) + 0.4; if (pos.y < gy) pos.y = gy;
        // camera collision with buildings: pull in
        for (const c2 of this.world.colliders) if (!c2.tree && Math.abs(pos.x - c2.x) < c2.hw && Math.abs(pos.z - c2.z) < c2.hd && pos.y < c2.top) { pos.lerp(look, 0.6); break; }
        this.char.root.visible = true;
      }
    }
    this.camPos.lerp(pos, Math.min(1, dt * rate)); c.position.copy(this.camPos); c.up.set(0, 1, 0); c.lookAt(look);
  }
  // ---------- time of day ----------
  daylight(dt) {
    if (this.save.settings.daynight && !this.adm.on('freezeSky')) this.tod = (this.tod + dt / 20) % 24;
    const a = (this.tod - 6) / 12 * Math.PI, sy = Math.sin(a), sx = Math.cos(a), day = Math.max(0, Math.min(1, sy * 2.2 + 0.25));
    const dir = V3(sx * 0.8, Math.max(0.06, sy), -0.45).normalize();
    const t = this.driving || this.p; this.sun.position.set(t.x + dir.x * 120, (t.y || 0) + dir.y * 120, t.z + dir.z * 120); this.sun.target.position.set(t.x, t.y || 0, t.z);
    this.sun.intensity = 0.15 + day * 2.7; this.sun.color.setHSL(0.1, 0.6, 0.55 + day * 0.35 - (1 - Math.abs(sx)) * 0.0);
    this.hemi.intensity = 0.25 + day * 0.85;
    const u = this.sky.material.uniforms, dusk = Math.max(0, 1 - Math.abs(sy) * 3) * (sy > -0.2 ? 1 : 0);
    u.sd.value.copy(dir); u.top.value.setRGB(0.02 + day * 0.16, 0.03 + day * 0.4, 0.08 + day * 0.66);
    u.mid.value.setRGB(0.05 + day * 0.45 + dusk * 0.3, 0.07 + day * 0.62 + dusk * 0.1, 0.14 + day * 0.76);
    u.hor.value.setRGB(0.12 + day * 0.8 + dusk * 0.5, 0.12 + day * 0.76 + dusk * 0.15, 0.16 + day * 0.66); u.st.value = (1 - day) * 1.2;
    this.scene.fog.color.copy(u.hor.value).lerp(u.mid.value, 0.4);
    const night = day < 0.35; this.world.bulbM.emissiveIntensity = night ? 3 : 0;
    for (const k in this.vehicles) this.vehicles[k].head.intensity = night && this.driving === this.vehicles[k] ? 60 : 0;
    this.engine.renderer.toneMappingExposure = 0.85 + day * 0.2;
  }
  loop() {
    requestAnimationFrame(this.loop);
    let dt = Math.min(0.05, this.clock.getDelta()); this.engine.adapt(dt); dt *= this.adm.val('time') || 1;
    if (this.mode === 'menu') { this.menuCam(dt); this.daylight(dt * 0.3); this.engine.render(); return; }
    if (this.mode === 'build') { this.bridge.update(dt); this.ui.buildCam(dt); this.engine.render(); return; }
    if (this.mode !== 'play') { this.engine.render(); return; }
    const inp = this.input; inp.read();
    if (inp.pressed('pause')) { this.pause(); return; }
    if (inp.pressed('map')) { this.ui.openMap(); return; }
    if (inp.pressed('horn')) this.audio.tone(330, 0.4, { type: 'square', vol: 0.08, filter: 1200 });
    if (this.driving) {
      const v = this.driving, ctl = this.races.frozen ? { throttle: 0, brake: 1, steer: 0, hand: true } : { throttle: Math.max(0, -inp.my), brake: Math.max(0, inp.my), steer: -inp.mx, hand: inp.jumpHeld, nitro: inp.run };
      if (v.boost) this.ach.add('nitro', dt);
      if (inp.touch && inp.btn.run && !v.spec.nitro) { if (!this.hornT || this.hornT < 0) { this.audio.tone(330, 0.4, { type: 'square', vol: 0.08, filter: 1200 }); this.hornT = 0.5; } } this.hornT = (this.hornT || 0) - dt;
      v.update(dt, ctl, { ground: (x, z) => this.ground(x, z), onRoad: (x, z) => isRoad(x, z) || !!this.bridge.groundAt(x, z) || rampHeight(x, z) !== null || Math.hypot(x, z - 150) < 46, colliders: this.world.colliders, water: WATER,
        wet: this.weather.wet, onHit: power => { this.audio.sfx('hurt'); this.save.stats.crashes++; this.missions.impact(power); this.races.impact(power); this.ui.flash(); },
        onLand: hit => { this.audio.sfx('land'); this.missions.impact(hit * 0.8); this.races.impact(hit * 0.8); if (hit > 10) this.ach.unlock('air'); }, onDeep: () => { if (!this.deepT || this.deepT < 0) { this.ui.toast('<b>Too deep to drive</b><small>Find the bridge or a road</small>'); this.deepT = 3; } } });
      this.deepT = (this.deepT || 0) - dt;
      this.save.stats.km += Math.abs(v.v) * dt / 1000;
      this.p.x = v.x; this.p.z = v.z; this.p.y = v.y;
      this.audio.engineSet(true, v.rpm * (v.boost ? 1.15 : 1), ctl.throttle, v.kind === 'hauler');
      if (inp.pressed('reset')) { v.place(v.x, v.z, v.h, (x, z) => this.ground(x, z)); v.y += 0.5; this.ui.toast('<b>Vehicle reset</b>'); }
      if (inp.pressed('interact')) { if (!this.interact(true)) this.exit(); }
    } else {
      this.walk(dt);
      if (inp.pressed('interact')) this.interact(false);
    }
    for (const k in this.vehicles) if (this.vehicles[k] !== this.driving) this.vehicles[k].sync((x, z) => this.ground(x, z), dt);
    this.bridge.update(dt);
    this.missions.update(dt); this.races.update(dt); if (this.races.on) this.missions.beacon.visible = false;
    this.camera(dt); this.daylight(dt); this.weather.update(dt);
    this.achT = (this.achT || 0) + dt; if (this.achT > 1) { this.achT = 0; this.ach.check(); }
    { const c = this.engine.camera, f = 62 + (this.driving && this.driving.boost ? 12 : 0) + (this.driving ? Math.min(6, Math.abs(this.driving.v) / 8) : 0); if (Math.abs(c.fov - f) > 0.05) { c.fov += (f - c.fov) * Math.min(1, dt * 4); c.updateProjectionMatrix(); } }
    this.audio.ambience(Math.max(0, Math.min(1, (-this.p.x - 120) / 60)), Math.max(0, Math.min(1, (this.p.y - 8) / 12)));
    this.save.stats.time += dt; this.saveT = (this.saveT || 0) + dt; if (this.saveT > 10) { this.saveT = 0; this.write(); }
    this.ui.tick(dt);
    inp.edge.clear();
    this.engine.render();
  }
  // context-sensitive E. returns true if something used the key
  interact(inVehicle) {
    const it = this.contextAction(inVehicle); if (it) { it.act(); return true; }
    if (!inVehicle) { const v = this.nearestVehicle(); if (v) { this.enter(v); return true; } }
    return false;
  }
  contextAction(inVehicle) {
    const p = this.p, W0 = PLACES.workshop;
    const onPad = Math.hypot(p.x - 8, p.z + 8) < 7, atDoor = Math.hypot(p.x - (-6), p.z - (-5)) < 4.5;
    if (!inVehicle && !atDoor) { const v = this.nearestVehicle(); if (v) return { label: 'Drive the ' + v.spec.name, act: () => this.enter(v) }; }
    if ((inVehicle && onPad && Math.abs(this.driving.v) < 2) || (!inVehicle && (atDoor || onPad))) return { label: 'Open the workshop', act: () => this.ui.openWorkshop() };
    const m = this.missions.contextAction(inVehicle); if (m) return m;
    if (!inVehicle) { const v = this.nearestVehicle(); if (v) return { label: 'Drive the ' + v.spec.name, act: () => this.enter(v) }; }
    return null;
  }
  menuCam(dt) {
    this.menuT = (this.menuT || 0) + dt; const a = this.menuT * 0.04, c = this.engine.camera;
    c.position.set(Math.cos(a) * 110 - 20, 46 + Math.sin(this.menuT * 0.1) * 6, Math.sin(a) * 110 - 20); c.up.set(0, 1, 0); c.lookAt(10, 4, -10);
    for (const k in this.vehicles) this.vehicles[k].sync((x, z) => this.ground(x, z), dt);
  }
}

function hasWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
if (!hasWebGL()) document.getElementById('fatal').classList.add('on'); else window.velocity = new Game();
export { V3 };
