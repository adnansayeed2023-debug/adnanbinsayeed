// Menus: opening sequence, main menu, 3D world select, missions, collections, achievements,
// settings, credits, pause, loading, cinematics, world-complete screen and photo mode.
import { THREE, QUALITY } from '../core/engine.js';
import { createNexus } from '../worlds/nexus.js';
import { WORLDS, CORE, byId } from '../worlds/registry.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const fmtTime = s => s == null ? '—' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export class Menu {
  constructor(game) {
    this.g = game; this.sel = 0; this.t = 0; this.camT = 0;
    const el = this.el = document.createElement('div'); el.className = 'ui'; el.innerHTML = `
      <div class="screen opening" id="sOpen"><div class="op-lines" id="opLines"></div><button class="skip" id="opSkip">Skip ›</button></div>
      <div class="screen main" id="sMain">
        <div class="m-title"><small><img class="abs-logo" src="/logo.svg" alt="" width="26" height="26">A GAME BY ADNAN BIN SAYEED</small><h1>ODYSSEY<span>WORLDS BEYOND</span></h1><p>Beyond Reality. Beyond Time. Beyond Imagination.</p></div>
        <nav class="m-list" id="mList"></nav>
        <div class="m-foot"><span>CREATED BY ADNAN BIN SAYEED · v<b id="ver"></b></span><a href="/">← Back to portfolio</a></div>
      </div>
      <div class="screen select" id="sSelect">
        <button class="back" data-go="main">‹ Menu</button>
        <div class="sel-panel" id="selPanel"></div>
        <div class="sel-nav"><button id="selPrev" aria-label="Previous world">‹</button><div class="dots" id="selDots"></div><button id="selNext" aria-label="Next world">›</button></div>
      </div>
      <div class="screen panel-screen" id="sPanel"><div class="panel"><button class="back" data-go="back">‹ Back</button><div id="panelBody"></div></div></div>
      <div class="screen pause" id="sPause"><div class="panel narrow" id="pauseBody"></div></div>
      <div class="screen loading" id="sLoad"><div class="ld"><img class="abs-logo big" src="/logo.svg" alt="" width="64" height="64"><small>ENTERING</small><h2 id="ldName"></h2><p id="ldSub"></p><div class="ldbar"><span id="ldBar"></span></div><p class="tip" id="ldTip"></p></div></div>
      <div class="screen complete" id="sDone"><div class="panel narrow" id="doneBody"></div></div>
      <div class="cine" id="cine"><div class="bar t"></div><div class="bar b"></div><p id="cineLine"></p><button class="skip" id="cineSkip">Skip ›</button></div>
      <div class="fade" id="fade"></div><div class="tint" id="tint"></div>
      <div class="photo" id="photo"><p>Photo mode · drag to orbit · pinch or scroll to zoom</p><div><button id="phShot">📷 Save picture</button><button id="phExit">Exit</button></div></div>
      <div class="notice" id="notice"></div>
      <div class="rotate" id="rotate"><span>⟳</span>Turn your phone sideways for the best view<button id="rotX" aria-label="Dismiss">✕</button></div>`;
    document.body.appendChild(el);
    $('ver').textContent = window.ODYSSEY_VERSION || '';
    this.nexus = createNexus(game.engine.q);
    el.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { game.audio.sfx('ui'); this.go(b.dataset.go); } });
    el.addEventListener('pointerover', e => { if (e.target.closest('button,a')) game.audio.sfx('uiHover'); });
    $('opSkip').onclick = () => this.endOpening();
    $('cineSkip').onclick = () => game.endCine();
    $('selPrev').onclick = () => this.select(this.sel - 1); $('selNext').onclick = () => this.select(this.sel + 1);
    $('rotX').onclick = () => { this.rotDismissed = true; $('rotate').classList.remove('on'); };
    addEventListener('keydown', e => {
      if (this.screen === 'select') { if (e.key === 'ArrowLeft') this.select(this.sel - 1); if (e.key === 'ArrowRight') this.select(this.sel + 1); if (e.key === 'Enter') $('selGo')?.click(); if (e.key === 'Escape') this.go('main'); }
      else if (this.screen === 'panel' && e.key === 'Escape') this.go('back');
      else if (this.screen === 'pause' && (e.key === 'Escape' || e.key === 'p')) { e.preventDefault(); setTimeout(() => game.resume(), 0); }
      else if (this.screen === 'opening' && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) this.endOpening();
    });
    // pick a portal by clicking it in 3D
    game.canvas.addEventListener('click', e => {
      if (this.screen !== 'select') return;
      const ray = new THREE.Raycaster(), m = new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      ray.setFromCamera(m, game.engine.camera);
      const hits = ray.intersectObjects(this.nexus.portals.map(p => p.pm), true);
      if (hits.length) { const i = this.nexus.portals.findIndex(p => hits[0].object.parent === p.pm || hits[0].object === p.pm); if (i > -1) { if (i === this.sel) $('selGo')?.click(); else this.select(i); } }
    });
    addEventListener('resize', () => this.checkRotate());
    this.photoCam = { yaw: 0, pitch: 0.3, dist: 6 };
  }
  // ---------- flow ----------
  boot() {
    this.g.engine.setScene(this.nexus.scene, { bloom: [0.9, 0.6, 0.7], exposure: 1.0, envIntensity: 0.4 });
    this.g.mode = 'menu';
    if (!this.g.save.data.seenIntro) this.opening(); else this.open('main');
  }
  opening() {
    this.show('sOpen'); this.screen = 'opening'; this.openT = 0; this.g.audio.music('menu');
    const lines = [['THE GREAT FRACTURE', 'One night, the walls between five dimensions broke.'], ['TIME BECAME UNSTABLE', 'Gravity forgot its direction. Whole cities vanished.'], ['THE ODYSSEY CORE', 'A small device that can cross between worlds… and it chose you.'], ['ODYSSEY · WORLDS BEYOND', 'A game by Adnan Bin Sayeed']];
    $('opLines').innerHTML = lines.map((l, i) => `<div class="ol" style="animation-delay:${i * 3.4}s"><b>${l[0]}</b><span>${l[1]}</span></div>`).join('');
    clearTimeout(this.opTimer); this.opTimer = setTimeout(() => this.endOpening(), 14500);
  }
  endOpening() { if (this.screen !== 'opening') return; clearTimeout(this.opTimer); this.g.save.data.seenIntro = true; this.g.save.write(); this.open('main'); }
  open(name) {
    const g = this.g;
    if (g.engine.scene !== this.nexus.scene) g.engine.setScene(this.nexus.scene, { bloom: [0.9, 0.6, 0.7], exposure: 1.0, envIntensity: 0.4 });
    g.audio.music('menu'); this.go(name);
  }
  go(name) {
    if (name === 'back') name = this.backTo || 'main';
    if (name === 'main') { this.renderMain(); this.show('sMain'); this.screen = 'main'; }
    else if (name === 'select') { this.renderSelect(); this.show('sSelect'); this.screen = 'select'; }
    else if (['missions', 'collections', 'achievements', 'settings', 'credits'].includes(name)) { this.backTo = this.screen === 'pause' ? 'pause' : 'main'; this.panel(name); }
    else if (name === 'pause') this.pause();
  }
  show(id) { this.el.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); }
  hideAll() { this.show(null); this.screen = null; }
  // ---------- main ----------
  renderMain() {
    const s = this.g.save.data, can = !!s.started;
    const items = [['start', 'START JOURNEY'], ['continue', 'CONTINUE', !can], ['select', 'WORLD SELECT'], ['missions', 'MISSIONS'], ['collections', 'COLLECTIONS'], ['achievements', 'ACHIEVEMENTS'], ['settings', 'SETTINGS'], ['credits', 'CREDITS']];
    $('mList').innerHTML = items.map(([k, l, dis]) => `<button data-m="${k}" ${dis ? 'disabled' : ''}><i></i>${l}${k === 'continue' && can ? `<small>${esc(byId(s.lastWorld || 'eclipse').name)}</small>` : ''}</button>`).join('');
    $('mList').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; this.g.audio.sfx('ui'); this.mainAction(b.dataset.m); };
  }
  mainAction(k) {
    const g = this.g;
    if (k === 'start') {
      if (g.save.data.started && !confirm('Start a new journey? This erases your saved progress (settings are kept).')) return;
      const st = g.save.data.settings; g.save.reset(); g.save.data.settings = st; g.save.data.seenIntro = true; g.save.write();
      this.transitionTo('eclipse');
    } else if (k === 'continue') this.transitionTo(g.save.data.lastWorld || 'eclipse');
    else this.go(k);
  }
  transitionTo(id) {
    const i = WORLDS.findIndex(w => w.id === id); this.sel = i > -1 ? i : WORLDS.length;
    this.zooming = 0.001; this.hideAll(); this.screen = 'zoom'; this.g.audio.sfx('portal');
    setTimeout(() => this.g.enterWorld(id), 1100);
  }
  // ---------- world select ----------
  select(i) { this.sel = (i + WORLDS.length + 1) % (WORLDS.length + 1); this.g.audio.sfx('ui'); this.renderSelect(); }
  renderSelect() {
    const g = this.g, s = g.save.data, frag = g.fragments();
    const isCore = this.sel === WORLDS.length, w = isCore ? CORE : WORLDS[this.sel];
    const ws = s.worlds[w.id]; const pct = w.built && ws ? this.pct(w.id) : 0, open = g.isUnlocked(w.id);
    const prev = isCore ? null : WORLDS[this.sel - 1];
    let status, btn;
    if (!w.built) { status = `<span class="st soon">In development · not playable yet</span>`; btn = `<button class="go" disabled>Coming in a future update</button>`; }
    else if (!open) { status = `<span class="st lock">🔒 Locked · ${isCore ? frag + '/5 fragments restored' : 'restore the ' + esc(prev.name) + ' fragment first'}</span>`; btn = `<button class="go" disabled>${isCore ? 'Restore all five fragments to open' : 'Finish ' + esc(prev.name) + ' to unlock'}</button>`; }
    else { status = `<span class="st ok">${ws?.completed ? '✔ ' + (isCore ? 'Reality mended' : 'Fragment restored') : ws?.unlocked ? 'Unlocked · in progress' : 'Unlocked'}</span>`; btn = `<button class="go" id="selGo">${ws?.unlocked ? 'ENTER ' + esc(w.name) : 'BEGIN ' + esc(w.name)}</button>`; }
    $('selPanel').innerHTML = `<small class="k" style="color:${w.color}">${isCore ? 'FINAL DIMENSION' : 'DIMENSION ' + (this.sel + 1)}</small><h2 style="--c:${w.color}">${esc(w.name)}</h2><p class="sub">${esc(w.sub)}</p><p>${esc(w.desc)}</p>
      ${status}
      <div class="meta"><span><b>${w.built ? pct + '%' : '—'}</b>completed</span><span><b>${esc(w.difficulty || 'Expert')}</b>difficulty</span><span><b>${w.built && ws?.bestTime ? fmtTime(ws.bestTime) : '—'}</b>best time</span></div>
      ${w.abilities ? `<div class="abil">${w.abilities.map(a => `<i>${esc(a)}</i>`).join('')}</div>` : ''}
      ${btn}`;
    $('selDots').innerHTML = [...WORLDS, CORE].map((x, i) => `<i class="${i === this.sel ? 'on' : ''}" style="--c:${x.color}"></i>`).join('');
    const go = $('selGo'); if (go) go.onclick = () => this.transitionTo(w.id);
  }
  pct(id) { return this.g.worldPct ? this.g.worldPct(id) : 0; }
  // ---------- panels ----------
  panel(name) {
    const g = this.g, s = g.save.data, ws = s.worlds.eclipse || { missions: {}, echoes: [], motes: 0 };
    let h = '';
    if (name === 'missions') {
      const list = [...WORLDS, CORE].filter(w => w.built);
      h = `<h2>Missions</h2>` + list.map(w => { const M = g.METAS[w.id]?.MISSIONS || [], wsx = s.worlds[w.id] || { missions: {} }, open = g.isUnlocked(w.id);
        return `<h3 class="wh">${esc(w.name)}${open ? '' : ' · 🔒 locked'}</h3>` + (open ? `<ul class="mis">${M.map(m => { const d = wsx.missions && wsx.missions[m.id]; const secret = m.kind === 'Secret' && !d; return `<li class="${d ? 'done' : ''}"><em>${esc(m.kind)}</em>${secret ? '??? · a hidden place is waiting' : esc(m.t)}<b>${d ? '✔' : ''}</b></li>`; }).join('')}</ul>` : ''); }).join('');
    } else if (name === 'collections') {
      const frags = g.fragments(), list = [...WORLDS, CORE].filter(w => w.built && g.METAS[w.id]?.ECHOES?.length);
      const allE = list.reduce((n, w) => n + g.METAS[w.id].ECHOES.length, 0), gotE = list.reduce((n, w) => n + (s.worlds[w.id]?.echoes || []).length, 0);
      const allM = list.reduce((n, w) => n + g.METAS[w.id].MOTES, 0), gotM = list.reduce((n, w) => n + (s.worlds[w.id]?.motes || 0), 0);
      h = `<h2>Collections</h2><div class="cols"><span><b>${frags}/5</b>Fragments</span><span><b>${gotE}/${allE}</b>Echoes</span><span><b>${gotM}/${allM}</b>Light motes</span></div>
        <h3 class="wh">Best times</h3><div class="cols small">${list.map(w => `<span><b>${fmtTime(s.worlds[w.id]?.bestTime)}</b>${esc(w.name)}</span>`).join('')}</div>` +
        list.map(w => { const E = g.METAS[w.id].ECHOES, wsx = s.worlds[w.id] || {}; return `<h3 class="wh">Story Echoes · ${esc(w.name)}</h3><div class="echoes">${E.map(e => (wsx.echoes || []).includes(e.id) ? `<details><summary>${esc(e.title)}</summary><p>${esc(e.text)}</p></details>` : `<div class="lockd">◇ Not found yet</div>`).join('')}</div>`; }).join('') + `
        <h3 class="wh">Statistics</h3><div class="cols small"><span><b>${fmtTime(s.stats.playTime)}</b>Play time</span><span><b>${s.stats.jumps}</b>Jumps</span><span><b>${s.stats.falls}</b>Falls</span><span><b>${s.stats.abilities}</b>Abilities used</span></div>`;
    } else if (name === 'achievements') {
      const A = g.ACH || {}, hidden = ['secret_isle', 'untouched', 'speedrun'];
      const n = Object.keys(A).filter(k => s.achievements[k]).length;
      h = `<h2>Achievements <small>${n}/${Object.keys(A).length}</small></h2><ul class="ach">${Object.entries(A).map(([k, [t, d]]) => { const on = s.achievements[k]; const hid = !on && hidden.includes(k); return `<li class="${on ? 'on' : ''}"><i>${on ? '🏆' : '◇'}</i><div><b>${hid ? 'Hidden achievement' : esc(t)}</b><small>${hid ? 'Keep exploring to reveal it' : esc(d)}</small></div></li>`; }).join('')}</ul>`;
    } else if (name === 'settings') h = this.settingsHtml();
    else if (name === 'credits') {
      h = `<h2>Credits</h2><div class="credits"><p class="big">ODYSSEY: WORLDS BEYOND</p><p>A GAME BY</p><p class="big gold">ADNAN BIN SAYEED</p><p class="q">"Create beyond limits."</p>
        <p>Game design, worlds, story and direction<br><b>Adnan Bin Sayeed</b></p><p>Built with <b>Three.js</b> (MIT licence) and WebGL. The character, worlds, music and sound effects are all original and generated in code.</p>
        <p class="muted">Version ${esc(window.ODYSSEY_VERSION || '')}</p><p><a href="/">adnanbinsayeed.site</a></p></div>`;
    }
    $('panelBody').innerHTML = h; this.show('sPanel'); this.screen = 'panel';
    if (name === 'settings') this.bindSettings();
  }
  settingsHtml() {
    const st = this.g.save.data.settings;
    const sl = (k, l, min, max, step) => `<label class="row"><span>${l}</span><input type="range" data-s="${k}" min="${min}" max="${max}" step="${step}" value="${st[k]}"><output>${Math.round(st[k] * (max > 3 ? 1 : 100))}${max > 3 ? '' : '%'}</output></label>`;
    return `<h2>Settings</h2>
      <h3 class="wh">Graphics</h3><div class="seg" id="qSeg">${Object.entries(QUALITY).map(([k, q]) => `<button data-q="${k}" class="${st.quality === k ? 'on' : ''}">${q.label}</button>`).join('')}</div>
      <p class="muted">Low suits older phones. Ultra needs a strong graphics card. The game also lowers its resolution by itself if the frame rate drops.</p>
      <label class="row"><span>Show frame rate</span><input type="checkbox" data-c="fps" ${st.fps ? 'checked' : ''}></label>
      <h3 class="wh">Audio</h3>${sl('master', 'Master volume', 0, 1, 0.05)}${sl('music', 'Music', 0, 1, 0.05)}${sl('sfx', 'Sound effects', 0, 1, 0.05)}
      <h3 class="wh">Controls &amp; camera</h3>${sl('sens', 'Camera sensitivity', 0.3, 2.5, 0.1)}${sl('camDist', 'Camera distance', 4, 10, 0.5)}
      <label class="row"><span>Invert camera up/down</span><input type="checkbox" data-c="invertY" ${st.invertY ? 'checked' : ''}></label>
      <h3 class="wh">Difficulty</h3><div class="seg" id="dSeg">${[['story', 'Story'], ['normal', 'Normal'], ['hard', 'Hard']].map(([k, l]) => `<button data-d="${k}" class="${st.difficulty === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <p class="muted">Story: you take less damage. Hard: hits hurt more.</p>
      <h3 class="wh">Screen</h3><button class="wide" id="fsBtn">Toggle full screen</button>
      <h3 class="wh">Save data</h3><button class="wide danger" id="resetBtn">Erase all progress</button>
      <div class="keys"><b>Keyboard</b> WASD move · Mouse camera · Space jump (twice to double jump) · Shift sprint · C slide · E interact · Q ability · R switch ability · V camera mode · T photo mode · Esc pause</div>`;
  }
  bindSettings() {
    const g = this.g, st = g.save.data.settings;
    $('panelBody').querySelectorAll('input[type=range]').forEach(r => r.oninput = () => {
      const k = r.dataset.s, v = parseFloat(r.value); st[k] = v; r.nextElementSibling.textContent = Math.round(v * (r.max > 3 ? 1 : 100)) + (r.max > 3 ? '' : '%');
      g.audio.apply(); g.input.sens = st.sens; g.save.write();
    });
    $('panelBody').querySelectorAll('input[type=checkbox]').forEach(c => c.onchange = () => { st[c.dataset.c] = c.checked; g.input.invertY = st.invertY; g.save.write(); });
    $('qSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; st.quality = b.dataset.q; g.engine.setQuality(st.quality); if (g.world) { g.engine.setScene(g.world.scene, g.world.look); if (g.world.sun) g.engine.applyShadow(g.world.sun); } else g.engine.setScene(this.nexus.scene); g.save.write(); this.panel('settings'); };
    $('dSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; st.difficulty = b.dataset.d; g.save.write(); this.panel('settings'); };
    $('fsBtn').onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) {} };
    $('resetBtn').onclick = () => { if (confirm('Erase all progress, achievements and settings? This cannot be undone.')) { g.save.reset(); g.save.data.seenIntro = true; g.save.write(); this.notice('All progress erased.'); if (g.world) g.exitToMenu('main'); else this.go('main'); } };
  }
  // ---------- pause ----------
  pause() {
    const g = this.g, w = g.world;
    $('pauseBody').innerHTML = `<h2>Paused</h2><p class="muted">${esc(byId(w.id).name)} · ${esc(w.objective ? (w.boss?.active ? w.boss.objective() : w.objective()) : '')}</p>
      <div class="plist"><button data-p="resume" class="primary">Resume</button><button data-p="restart">Restart from checkpoint</button><button data-p="settings">Settings</button><button data-p="missions">Missions</button><button data-p="admin">🔑 Admin panel</button><button data-p="select">World select</button><button data-p="main">Main menu</button></div>
      <p class="muted small">Progress is saved automatically at checkpoints.</p>`;
    this.show('sPause'); this.screen = 'pause';
    $('pauseBody').querySelector('.plist').onclick = e => {
      const b = e.target.closest('button'); if (!b) return; g.audio.sfx('ui'); const k = b.dataset.p;
      if (k === 'resume') g.resume();
      else if (k === 'restart') { g.resume(); g.respawn('Restarted'); }
      else if (k === 'settings' || k === 'missions') { this.backTo = 'pause'; this.panel(k); }
      else if (k === 'admin') g.admin.open();
      else if (k === 'select') g.exitToMenu('select'); else if (k === 'main') g.exitToMenu('main');
    };
  }
  // ---------- loading / complete ----------
  loading(meta) {
    $('ldName').textContent = meta.name; $('ldSub').textContent = meta.sub; $('ldBar').style.width = '0%';
    const tips = ['Tip: jump twice for a double jump.', 'Tip: Energy Scan reveals paths of light that others cannot see.', 'Tip: Time Shift slows ancient machines, not you.', 'Tip: every 10 light motes raise your maximum energy.', 'Tip: falling is never the end · you return to your last checkpoint.'];
    $('ldTip').textContent = tips[Math.floor(Math.random() * tips.length)];
    this.show('sLoad'); this.screen = 'loading';
  }
  loadingProgress(p) { $('ldBar').style.width = Math.round(p * 100) + '%'; }
  error(msg) { this.open('main'); this.notice(msg); }
  complete(id) {
    const g = this.g, ws = g.save.world(id), s = g.save.data;
    g.mode = 'paused'; g.input.enabled = false; g.input.showTouch(false); g.hud.show(false); if (document.pointerLockElement) document.exitPointerLock();
    const M = g.METAS[id], n = g.fragments(), i = WORLDS.findIndex(w => w.id === id), next = WORLDS[i + 1];
    if (n >= 5) g.achieve('all_fragments');
    const msg = id === 'core' ? 'The five fragments are whole again. The Fracture is mended, and every world can breathe.' : n >= 5 ? 'All five fragments are restored. The Core of Reality has opened in World Select.' : next ? `${n} of 5 fragments restored. ${esc(next.name)} is now unlocked.` : `${n} of 5 fragments restored.`;
    $('doneBody').innerHTML = `<small class="k">${id === 'core' ? 'THE JOURNEY IS COMPLETE' : 'DIMENSION RESTORED'}</small><h2>${esc(byId(id).name)}</h2><p class="muted">${msg}</p>
      <div class="cols"><span><b>${fmtTime(g.world.runTime)}</b>This run</span><span><b>${fmtTime(ws.bestTime)}</b>Best time</span><span><b>${ws.echoes.length}/${M.ECHOES.length}</b>Echoes</span><span><b>${ws.motes || 0}/${M.MOTES}</b>Motes</span></div>
      <div class="plist">${next && id !== 'core' ? `<button class="primary" data-d="next">Continue to ${esc(next.name)}</button>` : ''}<button class="${next ? '' : 'primary'}" data-d="explore">Keep exploring ${esc(byId(id).name)}</button><button data-d="select">World select</button>${id === 'core' ? '<button data-d="credits">Credits</button>' : ''}<button data-d="main">Main menu</button></div>`;
    this.show('sDone'); this.screen = 'done';
    $('doneBody').querySelector('.plist').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.d; if (k === 'explore') { this.hideAll(); g.audio.music(g.world.music || id); g.beginPlay(); } else if (k === 'next') { g.exitToMenu('main'); this.transitionTo(next.id); } else if (k === 'credits') { g.exitToMenu('main'); this.go('credits'); } else g.exitToMenu(k); };
  }
  // ---------- cinematic / effects ----------
  cine(on, lines) { $('cine').classList.toggle('on', on); this.cineLines = lines || []; $('cineLine').textContent = ''; this.cineIdx = -1; }
  cineTime(t) {
    let idx = -1; this.cineLines.forEach((l, i) => { if (t >= l[0]) idx = i; });
    if (idx !== this.cineIdx) { this.cineIdx = idx; const p = $('cineLine'), txt = idx > -1 && this.cineLines[idx] ? this.cineLines[idx][1] : ''; p.classList.remove('on'); setTimeout(() => { p.textContent = txt; p.classList.add('on'); }, 200); }
  }
  fade(on, color) { const f = $('fade'); if (color !== undefined) f.style.background = '#' + new THREE.Color(color).getHexString(); else f.style.background = '#000'; f.classList.toggle('on', on); }
  tint(kind, on) { $('tint').className = 'tint ' + (on ? kind + ' on' : ''); }
  notice(msg) { const n = $('notice'); n.textContent = msg; n.classList.add('on'); clearTimeout(this.nt); this.nt = setTimeout(() => n.classList.remove('on'), 5000); }
  checkRotate() { const g = this.g; $('rotate').classList.toggle('on', !this.rotDismissed && g.input.touch && innerHeight > innerWidth && g.mode === 'play'); }
  // ---------- photo mode ----------
  photo() {
    const g = this.g; g.mode = 'photo'; g.hud.show(false); g.input.showTouch(false); if (document.pointerLockElement) document.exitPointerLock();
    $('photo').classList.add('on'); const pc = this.photoCam; pc.yaw = g.cam.yaw; pc.pitch = g.cam.pitch; pc.dist = 6;
    let drag = null, pinch = null;
    const c = g.canvas;
    this.phDown = e => { drag = { x: e.clientX, y: e.clientY }; };
    this.phMove = e => { if (!drag) return; pc.yaw -= (e.clientX - drag.x) * 0.006; pc.pitch = Math.max(-0.6, Math.min(1.4, pc.pitch + (e.clientY - drag.y) * 0.006)); drag = { x: e.clientX, y: e.clientY }; };
    this.phUp = () => drag = null;
    this.phWheel = e => { pc.dist = Math.max(2, Math.min(20, pc.dist + Math.sign(e.deltaY) * 0.6)); };
    c.addEventListener('pointerdown', this.phDown); addEventListener('pointermove', this.phMove); addEventListener('pointerup', this.phUp); c.addEventListener('wheel', this.phWheel, { passive: true });
    $('phExit').onclick = () => this.photoExit();
    $('phShot').onclick = () => { g.engine.render(); const url = g.canvas.toDataURL('image/png'); const a = document.createElement('a'); a.href = url; a.download = 'odyssey-' + Date.now() + '.png'; a.click(); g.achieve('photographer'); };
  }
  photoUpdate(dt) {
    const g = this.g, p = g.player.body.p, pc = this.photoCam, cam = g.engine.camera, gs = g.player.body.gs;
    cam.position.set(p.x + Math.sin(pc.yaw) * Math.cos(pc.pitch) * pc.dist, p.y + 1.2 * gs + Math.sin(pc.pitch) * pc.dist * gs, p.z + Math.cos(pc.yaw) * Math.cos(pc.pitch) * pc.dist);
    cam.up.set(0, gs, 0); cam.lookAt(p.x, p.y + 1.2 * gs, p.z);
    g.world.update(0, dt);
  }
  photoExit() {
    const g = this.g, c = g.canvas; $('photo').classList.remove('on');
    c.removeEventListener('pointerdown', this.phDown); removeEventListener('pointermove', this.phMove); removeEventListener('pointerup', this.phUp); c.removeEventListener('wheel', this.phWheel);
    g.mode = 'play'; g.hud.show(true); g.input.showTouch(true); g.clock.getDelta();
  }
  // ---------- 3D menu camera ----------
  update(dt) {
    this.t += dt; const n = this.nexus, cam = this.g.engine.camera, t = this.t;
    n.tick.forEach(f => f(t));
    this.checkRotate();
    let pos, look;
    if (this.screen === 'select' || this.screen === 'zoom') {
      const isCore = this.sel === WORLDS.length, tgt = isCore ? n.coreG.position.clone() : n.portals[this.sel].g.position.clone();
      const out = tgt.clone().sub(V3(0, tgt.y, 10)).normalize();
      if (isCore) { pos = V3(Math.sin(t * 0.2) * 12, 9, 14); look = tgt; }
      else { pos = tgt.clone().add(out.multiplyScalar(13)).add(V3(0, 1.5, 0)); look = tgt.clone().add(V3(0, -3.6, 0)); }
      if (this.screen === 'zoom') { this.zooming = Math.min(1, this.zooming + dt * 0.9); pos.lerp(tgt, this.zooming * 0.95); }
      n.portals.forEach((p, i) => { p.light.intensity = (p.w.built ? 30 : 8) * (i === this.sel ? 1.8 : 1); });
    } else {
      pos = V3(Math.sin(t * 0.05) * 34, 12 + Math.sin(t * 0.13) * 3, 38 + Math.cos(t * 0.05) * 10); look = V3(0, 4, 0);
    }
    this.camPos = this.camPos || pos.clone(); this.camLook = this.camLook || look.clone();
    this.camPos.lerp(pos, Math.min(1, dt * (this.screen === 'zoom' ? 6 : 2))); this.camLook.lerp(look, Math.min(1, dt * 3));
    cam.up.set(0, 1, 0); cam.position.copy(this.camPos); cam.lookAt(this.camLook);
  }
}
