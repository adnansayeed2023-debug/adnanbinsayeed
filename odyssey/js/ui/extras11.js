// ODYSSEY 1.1: Wayfarer suits, Sky Glide wings, online leaderboards, Starfall Arena results.
import { THREE } from '../core/engine.js';
import { WORLDS, CORE } from '../worlds/registry.js';
import { LB } from '/vendor/lb.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtT = s => s == null ? '—' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// coat, plate, trim, glow (core + visor), cloth
export const SUITS = [
  { id: 'wayfarer', name: 'Emerald Wayfarer', how: 'Your first suit', c: [0x1a2a26, 0x24433a, 0xd7a948, 0x2cffb0, 0x0f5c44], ok: () => true },
  { id: 'eclipse', name: 'Eclipse Sentinel', how: 'Restore the ECLIPSE fragment', c: [0x1c1c22, 0x2e2a20, 0xf0c35a, 0xffd479, 0x3a2b10], ok: s => s.worlds.eclipse?.completed },
  { id: 'prism', name: 'Prism Architect', how: 'Restore the INFINITE fragment', c: [0xe9e6f5, 0xb9b0e0, 0xffffff, 0xa78bfa, 0x6d5bd0], ok: s => s.worlds.infinite?.completed },
  { id: 'neon', name: 'Neon Runner', how: 'Restore the NEON RUSH fragment', c: [0x0c0f1c, 0x1d2540, 0x22d3ee, 0xff2bd6, 0x22d3ee], ok: s => s.worlds.neon?.completed },
  { id: 'tide', name: 'Tide Diver', how: 'Restore the ABYSS fragment', c: [0x0e2a38, 0x165a66, 0x7cffd4, 0x2dd4bf, 0x0e4f5c], ok: s => s.worlds.abyss?.completed },
  { id: 'brass', name: 'Clockwork Brass', how: 'Restore the CHRONOS fragment', c: [0x3a2414, 0x6a4420, 0xf5b84b, 0xffb03b, 0x7a3e12], ok: s => s.worlds.chronos?.completed },
  { id: 'star', name: 'Starfall Champion', how: 'Score 1,500 in the Starfall Arena', c: [0x0b1633, 0x1e3a8a, 0xe0f2fe, 0x7dd3fc, 0x1d4ed8], ok: s => (s.worlds.starfall?.flags?.best || 0) >= 1500 },
  { id: 'void', name: 'Reality Mender', how: 'Finish the Core of Reality', c: [0x08080c, 0x16161e, 0xffffff, 0xffffff, 0x22222c], ok: s => s.worlds.core?.completed },
];

export function applySuit(game) {
  const s = game.save.data, id = s.suit || 'wayfarer', S = SUITS.find(x => x.id === id) || SUITS[0], ch = game.player.char, m = ch.mats;
  m.coat.color.setHex(S.c[0]); m.plate.color.setHex(S.c[1]); m.gold.color.setHex(S.c[2]); m.cloth.color.setHex(S.c[4]);
  ch.coreMat.emissive.setHex(S.c[3]); ch.coreMat.color.setHex(S.c[3]);
  ch.root.traverse(o => { if (o.material && o.material !== ch.coreMat && o.material.emissive && o.material.emissiveIntensity > 1 && o.material.emissiveIntensity < 2) o.material.emissive.setHex(S.c[3]); });
  if (game.wings) game.wings.children.forEach(w => w.material.color.setHex(S.c[3]));
}

// glowing light-wings shown while gliding
export function buildWings(game) {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.quadraticCurveTo(0.9, 0.5, 1.9, 0.25); shape.quadraticCurveTo(1.2, -0.1, 1.5, -0.55); shape.quadraticCurveTo(0.7, -0.35, 0, -0.15);
  const geo = new THREE.ShapeGeometry(shape, 12);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(geo, mat); w.scale.x = s; w.position.set(s * 0.12, 1.25, -0.22); w.rotation.y = s * 0.25; g.add(w); }
  g.visible = false; game.player.char.root.add(g); game.wings = g;
}
export const glideUnlocked = game => !!(game.save.data.worlds.eclipse?.completed || game.admin?.p('allAbilities'));

export function installMenus(game) {
  const menu = game.menu, s = () => game.save.data;
  // extra main menu items
  const baseMain = menu.renderMain.bind(menu);
  menu.renderMain = () => {
    baseMain();
    const list = $('mList'), after = list.querySelector('[data-m=select]');
    const add = (k, label, sub, dis) => { const b = document.createElement('button'); b.dataset.m = k; if (dis) b.disabled = true; b.innerHTML = `<i></i>${label}${sub ? `<small>${sub}</small>` : ''}`; return b; };
    const open = game.isUnlocked('starfall');
    after.after(add('starfall', 'STARFALL ARENA', open ? 'NEW' : '🔒', !open), add('suits', 'SUITS', SUITS.filter(x => x.ok(s())).length + '/' + SUITS.length), add('leaders', 'LEADERBOARDS'));
  };
  const baseAction = menu.mainAction.bind(menu);
  menu.mainAction = k => { if (k === 'starfall') menu.transitionTo('starfall'); else if (k === 'suits') suits('main'); else if (k === 'leaders') leaders('main'); else baseAction(k); };
  // pause: suits + leaderboard
  const basePause = menu.pause.bind(menu);
  menu.pause = () => {
    basePause();
    const pl = $('pauseBody').querySelector('.plist'), adm = pl.querySelector('[data-p=admin]');
    const b1 = document.createElement('button'); b1.textContent = '👕 Suits'; b1.onclick = e => { e.stopPropagation(); suits('pause'); };
    const b2 = document.createElement('button'); b2.textContent = '🏆 Leaderboards'; b2.onclick = e => { e.stopPropagation(); leaders('pause'); };
    pl.insertBefore(b1, adm); pl.insertBefore(b2, adm);
  };
  // completion screen: post your time
  const baseComplete = menu.complete.bind(menu);
  menu.complete = id => {
    baseComplete(id);
    const ws = game.save.world(id), pl = $('doneBody').querySelector('.plist');
    const b = document.createElement('button'); b.className = 'primary'; b.textContent = '🏆 Post my time to the world leaderboard';
    b.onclick = e => { e.stopPropagation(); LB.open({ game: 'odyssey', board: 'run_' + id, title: `ODYSSEY · ${WORLDS.concat(CORE).find(w => w.id === id)?.name || id} speedrun`, fmt: 'time', score: ws.bestTime }); };
    pl.prepend(b);
    if (id === 'core') { const tot = totalTime(); if (tot) { const b2 = document.createElement('button'); b2.textContent = '🏆 Post my whole-journey time'; b2.onclick = e => { e.stopPropagation(); LB.open({ game: 'odyssey', board: 'run_total', title: 'ODYSSEY · whole journey', fmt: 'time', score: tot }); }; pl.insertBefore(b2, b.nextSibling); } }
    if (id === 'eclipse' && !s().glideToast) { s().glideToast = 1; game.save.write(); setTimeout(() => game.hud.toast('<b>🪽 New power: Sky Glide</b><small>In the air, hold Jump after a double jump to glide</small>', 'ach'), 400); }
  };
  menu.arcadeResult = r => {
    $('doneBody').innerHTML = `<small class="k">STARFALL ARENA</small><h2>${r.pb ? 'New best score!' : 'Run complete'}</h2>
      <div class="cols"><span><b>${r.score.toLocaleString()}</b>Score</span><span><b>${r.best.toLocaleString()}</b>Best</span><span><b>${r.caught}</b>Stars caught</span><span><b>×${r.maxCombo}</b>Best combo</span></div>
      <div class="plist"><button class="primary" data-d="lb">🏆 Post to the world leaderboard</button><button data-d="again">Play again</button><button data-d="free">Explore the arena</button><button data-d="main">Main menu</button></div>`;
    menu.show('sDone'); menu.screen = 'done';
    $('doneBody').querySelector('.plist').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.d; if (k === 'lb') r.lb(); else if (k === 'again') r.again(); else if (k === 'free') game.resume(); else game.exitToMenu('main'); };
  };
  function totalTime() { const ws = s().worlds, ids = [...WORLDS.map(w => w.id), 'core']; if (!ids.every(i => ws[i]?.bestTime)) return null; return ids.reduce((n, i) => n + ws[i].bestTime, 0); }
  function back(to) { if (to === 'pause') menu.pause(); else menu.go('main'); }
  function suits(from) {
    const cur = s().suit || 'wayfarer', admin = game.admin?.p('unlockAll');
    $('doneBody').innerHTML = `<small class="k">WARDROBE</small><h2>Suits</h2><p class="muted">Each restored world unlocks a new suit for the Wayfarer.</p>
      <div class="suits">${SUITS.map(x => { const ok = admin || x.ok(s()); return `<button class="suit ${x.id === cur ? 'on' : ''}" data-s="${x.id}" ${ok ? '' : 'disabled'}><span class="sw">${x.c.slice(0, 4).map(c => `<i style="background:#${c.toString(16).padStart(6, '0')}"></i>`).join('')}</span><b>${esc(x.name)}</b><small>${x.id === cur ? 'Wearing' : ok ? 'Tap to wear' : '🔒 ' + esc(x.how)}</small></button>`; }).join('')}</div>
      <div class="plist"><button data-d="back">‹ Back</button></div>`;
    menu.show('sDone'); menu.screen = 'done';
    $('doneBody').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; e.stopPropagation(); game.audio.sfx('ui');
      if (b.dataset.s) { s().suit = b.dataset.s; game.save.write(); applySuit(game); if (b.dataset.s !== 'wayfarer') game.achieve('dresser'); suits(from); } else if (b.dataset.d === 'back') { $('doneBody').onclick = null; back(from); } };
  }
  function leaders(from) {
    const boards = [['gauntlet', 'Starfall Arena · score', 'int'], ...WORLDS.map(w => ['run_' + w.id, w.name + ' · speedrun', 'time']), ['run_core', 'Core of Reality · speedrun', 'time'], ['run_total', 'Whole journey · speedrun', 'time']];
    $('doneBody').innerHTML = `<small class="k">WORLD RANKING</small><h2>Leaderboards</h2><p class="muted">Finish a world, then post your best time from the results screen. Speedrun times count your total time in that world.</p>
      <div class="plist">${boards.map(([b, n]) => `<button data-b="${b}">🏆 ${esc(n)}</button>`).join('')}<button data-d="back">‹ Back</button></div>`;
    menu.show('sDone'); menu.screen = 'done';
    $('doneBody').onclick = e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); game.audio.sfx('ui');
      if (b.dataset.b) { const x = boards.find(y => y[0] === b.dataset.b); LB.open({ game: 'odyssey', board: x[0], title: 'ODYSSEY · ' + x[1], fmt: x[2] }); } else { $('doneBody').onclick = null; back(from); } };
  }
}
