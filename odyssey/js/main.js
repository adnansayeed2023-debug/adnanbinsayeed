// ODYSSEY: WORLDS BEYOND · game bootstrap and main loop. Created by Adnan Bin Sayeed.
import { Engine, THREE, defaultQuality } from './core/engine.js';
import { Save } from './core/save.js';
import { Input } from './core/input.js';
import { Physics } from './core/physics.js';
import { FX } from './core/fx.js';
import { Audio } from './audio/audio.js';
import { Player } from './player/player.js';
import { FollowCam } from './player/camera.js';
import { HUD } from './ui/hud.js';
import { Menu } from './ui/menu.js';
import { Admin } from './ui/admin.js';
import { byId } from './worlds/registry.js';
import { MISSIONS, ECHOES, worldProgress } from './worlds/eclipse/world.js';
import { METAS } from './worlds/metas.js';
import { progressOf } from './worlds/kit.js';
import { WORLDS } from './worlds/registry.js';
import { installMenus, applySuit, buildWings, glideUnlocked } from './ui/extras11.js';

export const VERSION = '1.2.0';
window.ODYSSEY_VERSION = VERSION;

// abilities shared by all worlds; each world decides which ones it grants and what they do
export const ABILITIES = {
  scan:     { name: 'Energy Scan', icon: '◎', cost: 20, cd: 4, sfx: 'scan' },
  time:     { name: 'Time Shift',  icon: '⧗', cost: 35, cd: 9, sfx: 'timeshift' },
  gravity:  { name: 'Gravity Flip', icon: '⇅', cost: 15, cd: 1.2, sfx: 'gravity' },
  rotate:   { name: 'Reality Rotation', icon: '⟲', cost: 10, cd: 0.9, sfx: 'gravity' },
  walk:     { name: 'Dimension Walk', icon: '⧉', cost: 20, cd: 2.5, sfx: 'portal' },
  dash:     { name: 'Dash', icon: '➤', cost: 12, cd: 0.8, sfx: 'djump' },
  freeze:   { name: 'Time Freeze', icon: '❄', cost: 35, cd: 8, sfx: 'timeshift' },
  sonar:    { name: 'Sonar Scan', icon: '◉', cost: 15, cd: 3, sfx: 'scan' },
  boost:    { name: 'Underwater Boost', icon: '➤', cost: 12, cd: 1, sfx: 'djump' },
  rewind:   { name: 'Rewind', icon: '⟲', cost: 25, cd: 3, sfx: 'timeshift' },
  vision:   { name: 'Future Vision', icon: '◐', cost: 15, cd: 1.2, sfx: 'scan' },
  resonate: { name: 'Resonance', icon: '✺', cost: 30, cd: 6, sfx: 'pylon' },
};

const ACH = {
  first_steps: ['First Steps', 'Enter your first dimension.'],
  airborne: ['Second Wind', 'Use a double jump.'],
  pylon_1: ['Spark of the Ancients', 'Wake your first pylon.'],
  all_pylons: ['Eclipse Gate', 'Wake all three pylons of ECLIPSE.'],
  time_bender: ['Time Bender', 'Slow time with Time Shift.'],
  upside: ['Upside Down', 'Walk on the underside of an island.'],
  seer: ['The Seer', 'Reveal a hidden path with Energy Scan.'],
  echo_all: ['Keeper of Echoes', 'Find every story Echo in ECLIPSE.'],
  guardian: ['Guardian Fallen', 'Calm the Dimensional Guardian.'],
  fragment_1: ['First Fragment', 'Restore the ECLIPSE fragment.'],
  untouched: ['Untouchable', 'Calm the Guardian without being hit.'],
  speedrun: ['Swift Wayfarer', 'Finish ECLIPSE in under 12 minutes.'],
  secret_isle: ['Beyond the Clouds', 'Find the hidden sky shrine.'],
  photographer: ['Snapshot', 'Take a picture in photo mode.'],
  dimension_walk: ['Thin Places', 'Walk through a violet rift in INFINITE.'],
  boss_infinite: ['Order Restored', 'Calm the Architect.'], fragment_infinite: ['Second Fragment', 'Restore the INFINITE fragment.'], secret_infinite: ['Names We Forgot', 'Find the builders\u2019 hidden room.'],
  wallrunner: ['Gravity Is Optional', 'Run along a wall.'], race_neon: ['Rooftop Legend', 'Finish the rooftop race.'], race_gold: ['Neon Lightning', 'Beat the gold time in the rooftop race.'],
  boss_neon: ['Firewall', 'Calm the Sentinel.'], fragment_neon: ['Third Fragment', 'Restore the NEON RUSH fragment.'], secret_neon: ['Off the Grid', 'Find the hidden rooftop garden.'],
  boss_abyss: ['Song of the Deep', 'Calm the Tide Warden.'], fragment_abyss: ['Fourth Fragment', 'Restore the ABYSS fragment.'], secret_abyss: ['Pearl of the Trench', 'Find the hidden grotto.'], deep_diver: ['Deep Diver', 'Reach the bottom of the Trench.'],
  boss_chronos: ['Unwound', 'Calm the Clockwork Revenant.'], fragment_chronos: ['Fifth Fragment', 'Restore the CHRONOS fragment.'], secret_chronos: ['The Stopped Hour', 'Find the room where time stopped.'],
  all_fragments: ['Five Skies', 'Restore all five dimension fragments.'], starfall_1: ['Starcatcher', 'Finish a run in the Starfall Arena.'], starfall_star: ['Shooting Star', 'Score 1,500 in the Starfall Arena.'], starfall_power: ['Power Collector', 'Grab 5 power-ups in one Starfall run.'], glider: ['Sky Glider', 'Glide for 10 seconds in total.'], dresser: ['New Look', 'Wear a new suit.'], boss_core: ['Beyond the Fracture', 'Mend the Core of Reality.'], fragment_core: ['The Whole Universe', 'Finish ODYSSEY: WORLDS BEYOND.'],
};
export { ACH };

class Game {
  constructor() {
    this.canvas = document.getElementById('c');
    this.save = new Save();
    const st = this.save.data.settings; if (!st.quality) st.quality = defaultQuality();
    try { this.engine = new Engine(this.canvas, st.quality); }
    catch (e) { document.getElementById('fatal').classList.add('on'); throw e; }
    this.audio = new Audio(st); this.input = new Input(this.canvas); this.input.sens = st.sens; this.input.invertY = st.invertY;
    this.hud = new HUD(); this.physics = new Physics(); this.player = new Player(this); this.cam = new FollowCam(this.engine.camera);
    this.ACH = ACH; this.eclipseMeta = { MISSIONS, ECHOES };
    this.METAS = METAS;
    this.worldPct = id => id === 'eclipse' ? worldProgress(this.save.data.worlds.eclipse) : (METAS[id] ? progressOf(METAS[id], this.save.data.worlds[id]) : 0);
    this.isUnlocked = id => {
      if (id === 'eclipse' || this.admin?.p('unlockAll')) return true;
      const ws = this.save.data.worlds;
      if (id === 'core') return WORLDS.every(w => ws[w.id]?.completed);
      if (id === 'starfall') return !!ws.eclipse?.completed;
      const i = WORLDS.findIndex(w => w.id === id); return !!(ws[id]?.unlocked || (i > 0 && ws[WORLDS[i - 1].id]?.completed));
    };
    this.fragments = () => WORLDS.filter(w => this.save.data.worlds[w.id]?.completed).length;
    this.menu = new Menu(this);
    this.admin = new Admin(this);
    installMenus(this); buildWings(this); applySuit(this); this.glideOk = () => glideUnlocked(this); try { this.admin.apply(); } catch (e) {}
    document.getElementById('hPause').addEventListener('click', () => this.pause());
    this.mode = 'boot'; this.slow = 1; this.slowT = 0; this.abilityGlow = 0; this.cd = 0; this.abIdx = 0; this.time = 0;
    this.clock = new THREE.Clock(); this.fpsAcc = [0, 0];
    addEventListener('pointerdown', () => this.audio.start(), { once: false });
    addEventListener('keydown', () => this.audio.start());
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.mode === 'play') this.pause(); });
    if (this.save.recovered) setTimeout(() => this.menu.notice('Your old save was damaged, so a fresh one was started. A backup was kept.'), 800);
    this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
    this.menu.boot();
  }
  stat(k, n = 1) { this.save.data.stats[k] = (this.save.data.stats[k] || 0) + n; if (k === 'jumps' && this.player.jumps === 2) this.achieve('airborne'); }
  achieve(id) {
    const a = this.save.data.achievements; if (a[id] || !ACH[id]) return;
    a[id] = Date.now(); this.save.write();
    this.hud.toast(`<b>🏆 ${ACH[id][0]}</b><small>${ACH[id][1]}</small>`, 'ach'); this.audio.sfx('collect');
  }
  // ---------- worlds ----------
  async enterWorld(id) {
    const meta = byId(id); if (!meta || !meta.built || !this.isUnlocked(id)) return;
    this.inWater = false;
    this.mode = 'loading'; this.menu.loading(meta);
    try {
      if (this.world) this.disposeWorld();
      const mod = await import(`./worlds/${id}/world.js`);
      this.physics.clear();
      this.world = await mod.create(this, (p) => this.menu.loadingProgress(p));
    } catch (e) {
      console.error(e); this.menu.error('This world could not load. Please check your connection and try again.'); this.mode = 'menu'; return;
    }
    const w = this.world, ws = this.save.world(id);
    ws.unlocked = true; this.save.data.started = true; this.save.data.lastWorld = id; this.save.write();
    this.fx = new FX(w.scene, this.engine.q);
    this.player.addTo(w.scene);
    this.player.char.light.visible = this.engine.q.shadows;
    this.engine.setScene(w.scene, w.look || {});
    if (w.sun) this.engine.applyShadow(w.sun);
    this.cam.blockers = w.camBlockers || [];
    this.hud.setWorld(meta.name, meta.color);
    this.abIdx = 0; this.cd = 0; this.slow = 1; this.slowT = 0;
    this.player.health = this.player.maxHealth; this.player.energy = this.player.maxEnergy;
    const cp = ws.checkpoint && w.checkpoints[ws.checkpoint];
    const sp = cp || w.spawn;
    this.player.place(new THREE.Vector3(...sp.pos), sp.facing || 0); this.cam.snapBehind(sp.facing || 0); this.cam.pitch = 0.28;
    this.cam.pos.copy(this.player.body.p).add(new THREE.Vector3(0, 4, 8));
    this.achieve('first_steps');
    this.menu.hideAll(); this.audio.music(w.music || id);
    if (!ws.flags.introSeen && w.intro) { ws.flags.introSeen = true; this.save.write(); this.playCine(w.intro, () => this.beginPlay()); }
    else this.beginPlay();
  }
  beginPlay() { this.input.flush(); this.mode = 'play'; this.hud.show(true); this.input.enabled = true; this.input.showTouch(true); this.clock.getDelta(); }
  disposeWorld() {
    const w = this.world; if (!w) return;
    w.dispose?.();
    w.scene.traverse(o => { o.geometry?.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(mm => { for (const k in mm) if (mm[k] && mm[k].isTexture) mm[k].dispose(); mm.dispose(); }); });
    this.world = null; this.hud.boss(null);
  }
  exitToMenu(to = 'menu') {
    if (document.pointerLockElement) document.exitPointerLock();
    this.input.enabled = false; this.input.showTouch(false); this.hud.show(false);
    if (this.world) { this.saveRun(); this.disposeWorld(); }
    this.mode = 'menu'; this.menu.open(to);
  }
  saveRun() { const id = this.world?.id; if (!id) return; this.save.world(id).runTime = this.world.runTime || 0; this.save.write(); }
  checkpoint(id, quiet) {
    const ws = this.save.world(this.world.id); if (ws.checkpoint === id) return;
    ws.checkpoint = id; this.saveRun();
    if (!quiet) { this.hud.toast('<b>Checkpoint reached</b><small>Progress saved</small>'); this.audio.sfx('checkpoint'); }
  }
  respawn(reason) {
    if (this.player.dead) return; this.player.dead = true; this.stat('falls');
    this.audio.sfx('fall'); this.menu.fade(true);
    setTimeout(() => {
      const w = this.world; if (!w) return;
      const ws = this.save.world(w.id), cp = (ws.checkpoint && w.checkpoints[ws.checkpoint]) || w.spawn;
      this.player.place(new THREE.Vector3(...cp.pos), cp.facing || 0); this.cam.snapBehind(cp.facing || 0);
      this.player.health = this.player.maxHealth; this.player.hurtT = 1.2;
      w.onRespawn?.();
      this.menu.fade(false); this.audio.sfx('respawn');
      if (reason) this.hud.toast(`<b>${reason}</b><small>Back to your last checkpoint</small>`);
    }, 650);
  }
  // ---------- abilities ----------
  abilityList() { return (this.world?.abilities?.() || []).map(id => Object.assign({ id }, ABILITIES[id])); }
  useAbility() {
    const list = this.abilityList(); if (!list.length) return;
    const a = list[this.abIdx % list.length];
    if (this.cd > 0) { this.audio.sfx('deny'); return; }
    if (this.admin.p('energy')) this.player.energy = this.player.maxEnergy;
    if (this.player.energy < a.cost) { this.audio.sfx('deny'); this.hud.toast('<b>Not enough energy</b><small>Collect light motes or wait a moment</small>'); return; }
    const res = this.world.ability(a.id);
    if (res !== true) { this.audio.sfx('deny'); if (res) this.hud.toast(`<b>${a.name}</b><small>${res}</small>`); return; }
    this.player.energy -= a.cost; this.cd = a.cd; this.abilityGlow = 0.6; this.audio.sfx(a.sfx); this.stat('abilities');
  }
  timeShift(sec) { this.slow = 0.18; this.slowT = sec; this.achieve('time_bender'); this.menu.tint('time', true); }
  // ---------- cinematics ----------
  playCine(cine, done) {
    this.mode = 'cine'; this.hud.show(false); this.input.showTouch(false);
    this.cine = { ...cine, t: 0, done }; this.menu.cine(true, cine.lines || []);
  }
  endCine() { const c = this.cine; if (!c) return; this.cine = null; this.menu.cine(false); c.done && c.done(); }
  updateCine(dt) {
    const c = this.cine; c.t += dt;
    const k = Math.min(1, c.t / c.dur), cam = this.engine.camera;
    const s = c.shot(k, c.t);
    cam.up.set(0, 1, 0); cam.position.copy(s.pos); cam.lookAt(s.look);
    this.menu.cineTime(c.t);
    if (c.t >= c.dur) this.endCine();
  }
  pause() {
    if (this.mode !== 'play') return;
    this.mode = 'paused'; this.input.enabled = false; this.input.showTouch(false);
    if (document.pointerLockElement) document.exitPointerLock();
    this.menu.pause();
  }
  resume() { this.input.flush(); this.menu.hideAll(); this.mode = 'play'; this.input.enabled = true; this.input.showTouch(true); this.clock.getDelta(); }
  // ---------- frame ----------
  loop() {
    requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta()); this.time += dt;
    const e = this.engine; e.adapt(dt);
    if (this.save.data.settings.fps) { this.fpsAcc[0] += dt; this.fpsAcc[1]++; if (this.fpsAcc[0] > 0.5) { this.hud.fps(Math.round(this.fpsAcc[1] / this.fpsAcc[0]) + ' fps · ' + e.qualityName + ' · ' + Math.round(e.scale * 100) + '%'); this.fpsAcc = [0, 0]; } }
    else this.hud.fps('');
    if (this.mode === 'menu' || this.mode === 'loading' || this.mode === 'boot') { this.menu.update(dt); e.render(); return; }
    if (!this.world) { e.render(); return; }
    const w = this.world;
    if (this.mode === 'cine') { w.update(dt * this.slow, dt); this.fx.update(dt); this.updateCine(dt); e.render(); return; }
    if (this.mode === 'photo') { this.menu.photoUpdate(dt); e.render(); return; }
    if (this.mode === 'paused') { e.render(); return; }
    // play
    const inp = this.input; inp.read();
    if (inp.pressed('pause')) { this.pause(); inp.endFrame(); return; }
    if (inp.pressed('photo')) { this.menu.photo(); inp.endFrame(); return; }
    if (inp.pressed('camera')) this.hud.toast(`<b>Camera: ${this.cam.cycleMode()}</b>`);
    const list = this.abilityList();
    if (inp.pressed('cycle') && list.length > 1) { this.abIdx = (this.abIdx + 1) % list.length; this.audio.sfx('ui'); }
    ['ab1', 'ab2', 'ab3'].forEach((k, i) => { if (inp.pressed(k) && list[i]) this.abIdx = i; });
    if (inp.pressed('ability')) this.useAbility();
    if (this.cd > 0) this.cd -= dt;
    if (this.admin.p('cooldown')) this.cd = 0;
    if (this.admin.p('energy')) this.player.energy = this.player.maxEnergy;
    if (this.admin.p('god')) this.player.health = this.player.maxHealth;
    if (this.abilityGlow > 0) this.abilityGlow -= dt;
    if (this.slowT > 0) { this.slowT -= dt; if (this.slowT <= 0) { this.slow = 1; this.menu.tint('time', false); this.audio.sfx('timeshift'); } }
    const look = inp.consumeLook();
    if (!this.player.dead) this.player.update(dt, inp, this.cam.yaw);
    w.runTime = (w.runTime || 0) + dt; this.save.data.stats.playTime += dt;
    w.update(dt * this.slow * this.admin.p('time'), dt);
    // interactions
    let best = null, bd = 1e9;
    for (const it of w.interact || []) {
      if (it.can && !it.can()) continue;
      const d = it.pos.distanceTo(this.player.body.p); if (d < (it.r || 2.2) && d < bd) { bd = d; best = it; }
    }
    this.hud.prompt(best ? best.label : null); inp.setInteract(best ? best.label : null);
    if (best && inp.pressed('interact')) { this.player.interactT = 0.5; best.act(); }
    // falling out of the world
    const p = this.player.body.p;
    if (!this.player.dead && !this.admin.p('fly') && (p.y < (w.killY ?? -60) || p.y > (w.killTop ?? 400))) this.respawn('You fell into the void');
    this.cam.update(dt, this.player, look, inp, this.save.data.settings.camDist);
    this.fx.update(dt);
    const pl = this.player, a = list[this.abIdx % (list.length || 1)];
    this.hud.bars(pl.health / pl.maxHealth * 100, pl.energy / pl.maxEnergy * 100, w.showHealth?.() ?? true);
    this.hud.abilities(list, this.abIdx % (list.length || 1), a ? this.cd / a.cd : 0, pl.energy);
    if (a) inp.setAbilityIcon(a.icon);
    w.hudTick?.();
    inp.endFrame();
    e.render();
  }
}

// start once the page is ready; show a clear message if WebGL is missing
function hasWebGL() { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
if (!hasWebGL()) document.getElementById('fatal').classList.add('on');
else { window.odyssey = new Game(); }
