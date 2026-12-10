// World kit: the shared plumbing every dimension uses (collectibles, checkpoints, missions,
// interactions, teleport, HUD counters, admin tools, completion). Worlds focus on content.
import { THREE } from '../core/engine.js';
import { moteMesh, echoMesh, glowSprite } from './common.js';

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function progressOf(meta, ws) {
  if (!ws) return 0;
  const main = meta.MISSIONS.filter(m => m.kind === 'Main');
  const a = main.filter(m => ws.missions && ws.missions[m.id]).length / main.length;
  const b = meta.ECHOES.length ? (ws.echoes || []).length / meta.ECHOES.length : 1;
  const c = meta.MOTES ? (ws.motes || 0) / meta.MOTES : 1;
  return Math.round((a * 0.72 + b * 0.14 + c * 0.14) * 100);
}

export function makeKit(game, meta, scene) {
  const P = game.physics, save = game.save.world(meta.id), F = save.flags;
  const W = { id: meta.id, scene, interact: [], checkpoints: {}, camBlockers: [], runTime: save.runTime || 0, music: meta.music || meta.id };
  const tickers = [], motes = [], echoes = [];
  const K = { W, P, save, F, tickers, scene };
  K.tick = f => tickers.push(f);
  K.mesh = (geo, mat, x, y, z, block = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; scene.add(m); if (block) W.camBlockers.push(m); return m; };
  K.box = (x, y, z, w, h, d, mat, opts) => { const m = K.mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z); const c = P.boxAt([x, y, z], [w, h, d], opts); m.userData.col = c; return m; };
  K.cylinder = (x, y, z, r, h, mat, seg = 24, opts) => { const m = K.mesh(new THREE.CylinderGeometry(r, r, h, seg), mat, x, y, z); P.cyl(x, z, r, y - h / 2, y + h / 2, opts); return m; };
  K.glow = (color, i = 2.2) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i, roughness: 0.3 });
  // missions
  K.done = id => {
    if (save.missions[id]) return; save.missions[id] = Date.now(); game.save.write();
    const m = meta.MISSIONS.find(x => x.id === id); if (m && m.kind !== 'Secret') game.hud.toast(`<b>✔ ${m.t}</b><small>Mission complete</small>`, 'mis');
  };
  K.isDone = id => !!save.missions[id];
  W.done = K.done;
  W.objective = () => { const m = meta.MISSIONS.find(m => m.kind === 'Main' && !save.missions[m.id]); return m ? m.t : meta.name + ' restored · explore freely or open the pause menu'; };
  // checkpoints (glowing obelisks)
  const cpGems = {};
  K.checkpoint = (id, pos, facing, visible = true, color = meta.glow) => {
    W.checkpoints[id] = { pos, facing };
    if (!visible) return;
    const g = new THREE.Group(); g.position.set(pos[0] + 1.6, pos[1] - 0.1, pos[2]); scene.add(g);
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 1.8, 4), new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.5, metalness: 0.4 })); ob.position.y = 0.9; g.add(ob);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.2 })); gem.position.y = 2.1; g.add(gem);
    cpGems[id] = gem;
  };
  K.trigger = (id, test, msg) => K.tick(() => { if (save.checkpoint !== id && test(game.player.body.p)) game.checkpoint(id, !msg); });
  K.tick(t => { for (const k in cpGems) { cpGems[k].material.emissiveIntensity = save.checkpoint === k ? 2.5 : 0.2; cpGems[k].rotation.y = t; } });
  // collectibles
  K.motes = list => list.forEach((p, i) => {
    if ((save.motesTaken || []).includes(i)) return;
    const m = moteMesh(); m.position.set(...p); scene.add(m); motes.push({ m, i, base: p[1] });
  });
  K.echoes = (list, color = 0x9fe8ff) => meta.ECHOES.forEach((e, k) => {
    if (save.echoes.includes(e.id)) return;
    const m = echoMesh(color); m.position.set(...list[k]); scene.add(m); echoes.push({ e, m });
  });
  K.maxEnergy = () => { game.player.maxEnergy = 100 + Math.floor((save.motes || 0) / 10) * 10; };
  K.collectAll = () => {
    motes.slice().forEach(m => { scene.remove(m.m); (save.motesTaken = save.motesTaken || []).push(m.i); }); motes.length = 0; save.motes = (save.motesTaken || []).length;
    echoes.slice().forEach(e => { scene.remove(e.m); save.echoes.push(e.e.id); }); echoes.length = 0;
    K.done('s_echoes'); K.done('s_motes'); K.maxEnergy(); game.save.write();
  };
  K.updateCollect = (t, p, gs) => {
    const pc = V3(p.x, p.y + 0.9 * gs, p.z);
    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i]; m.m.position.y = m.base + Math.sin(t * 2 + m.i) * 0.2; m.m.rotation.y = t * 2;
      if (m.m.position.distanceTo(pc) < 1.4) {
        scene.remove(m.m); motes.splice(i, 1); (save.motesTaken = save.motesTaken || []).push(m.i); save.motes = save.motesTaken.length;
        game.player.energy = Math.min(game.player.maxEnergy, game.player.energy + 15); game.audio.sfx('mote'); game.fx.burst(m.m.position, 0xffd479, 12, 3);
        if (save.motes % 10 === 0) { K.maxEnergy(); game.hud.toast(`<b>+10 max energy</b><small>${save.motes} light motes gathered</small>`); }
        if (save.motes >= meta.MOTES) K.done('s_motes');
        game.save.write();
      }
    }
    for (let i = echoes.length - 1; i >= 0; i--) {
      const e = echoes[i]; e.m.userData.tick(t);
      if (e.m.position.distanceTo(pc) < 1.7) {
        scene.remove(e.m); echoes.splice(i, 1); save.echoes.push(e.e.id); game.save.data.stats.echoes++;
        game.audio.sfx('echo'); game.fx.burst(e.m.position, 0x9fe8ff, 30, 4);
        game.hud.story(`ECHO ${save.echoes.length} OF ${meta.ECHOES.length}`, e.e.title, e.e.text, 11);
        if (save.echoes.length >= meta.ECHOES.length) K.done('s_echoes');
        game.save.write();
      }
    }
  };
  // teleport with a short fade
  K.teleport = (to, facing = 0, color = 0x101820) => {
    game.audio.sfx('portal'); game.menu.fade(true, color);
    setTimeout(() => { if (game.player.body.gs < 0) game.player.setGravity(1); game.player.place(to.clone ? to.clone() : V3(...to), facing); game.cam.snapBehind(facing); game.menu.fade(false); game.fx.burst(game.player.body.p, meta.glow, 30); }, 450);
  };
  W.hudCounters = extra => [
    { icon: '◆', n: save.echoes.length, total: meta.ECHOES.length, color: '#9fe8ff', label: 'Echoes' },
    { icon: '✦', n: save.motes || 0, total: meta.MOTES, color: '#ffd479', label: 'Light motes' }, ...(extra || [])];
  W.showHealth = () => (W.boss && W.boss.active) || game.player.health < game.player.maxHealth;
  W.complete = () => {
    save.completed = true; K.done('m_fragment');
    const rt = Math.floor(W.runTime); if (!save.bestTime || rt < save.bestTime) save.bestTime = rt;
    if (meta.speedTarget && rt < meta.speedTarget) K.done('t_speed');
    game.achieve('fragment_' + meta.id); game.save.write();
  };
  W.progressPct = () => progressOf(meta, save);
  W.update = (dt, dtr) => {
    K.t = (K.t || 0) + dtr;
    for (const f of tickers) f(K.t, dt, dtr);
    const p = game.player.body.p;
    K.updateCollect(K.t, p, game.player.body.gs);
    W.boss?.update(dt, dtr);
    W.onUpdate?.(dt, dtr, K.t);
  };
  W.hudTick = () => { game.hud.objective(W.boss && W.boss.active ? W.boss.objective() : W.objective()); game.hud.counters(W.hudCounters(W.extraCounters?.())); };
  W.onRespawn = () => { if (game.player.body.gs < 0) game.player.setGravity(1); if (W.boss && save.checkpoint === 'arena' && !F.bossDone) W.boss.reset(); W.respawnHook?.(); };
  // admin tools shared by every world
  W.admin = {
    teleports: () => (W.adminTeleports || Object.entries(W.checkpoints).map(([k, v]) => ({ name: k[0].toUpperCase() + k.slice(1), pos: v.pos, f: v.facing || 0 }))),
    teleport: t => K.teleport(V3(...t.pos), t.f || 0),
    action: a => {
      if (a === 'pylons') { W.adminSolve?.(); return 'Objectives before the boss are solved'; }
      if (a === 'collect') { K.collectAll(); return 'Collected every echo and light mote'; }
      if (a === 'arena') { game.resume(); W.adminSolve?.(); W.toArena?.(); return; }
      if (a === 'phase') { const b = W.boss; if (!b || !b.active) return 'Start the boss fight first'; const c = b.conduits[b.phase]; if (c) { c.charge = 1; b.overload(c); } return 'Boss phase skipped'; }
      if (a === 'heal') { game.player.health = game.player.maxHealth; game.player.energy = game.player.maxEnergy; return 'Fully restored'; }
      if (a === 'resetWorld') { delete game.save.data.worlds[meta.id]; game.save.write(); game.enterWorld(meta.id); return meta.name + ' was reset'; }
    },
  };
  K.maxEnergy();
  return K;
}

// a glowing arrival portal / gate mesh with a label sprite (used for arenas and exits)
export function beacon(scene, x, y, z, color) {
  const s = glowSprite(color, 6, 0.6); s.position.set(x, y, z); scene.add(s); return s;
}

// a canvas texture with text, for neon signs and runes
export function textTexture(text, { w = 512, h = 128, color = '#22d3ee', bg = 'rgba(0,0,0,0)', font = '700 84px Geist, sans-serif', glow = 24 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = color; g.shadowBlur = glow; g.fillStyle = color; g.fillText(text, w / 2, h / 2); g.shadowBlur = 0; g.fillStyle = '#ffffff'; g.globalAlpha = 0.65; g.fillText(text, w / 2, h / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
