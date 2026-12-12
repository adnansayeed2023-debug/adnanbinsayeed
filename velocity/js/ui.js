// Interface: main menu, HUD, minimap and full map, workshop, bridge planner, pause, settings.
import { THREE, QUALITY } from '/odyssey/js/core/engine.js';
import { height, WATER, ROADS, PLACES, BRIDGE } from './world.js';
import { SPECS, UPGRADES, PAINTS } from './vehicle.js';
import { MISSIONS } from './missions.js';
import { RACES, ACH } from './extras.js';
import { NDECK, PIERS, SEG } from './bridge.js';

const $ = id => document.getElementById(id);
const fmtR = t => t == null ? '-' : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const MAPX = [-230, 280], MAPZ = [-270, 250];

export class UI {
  constructor(g) {
    this.g = g;
    const el = document.createElement('div'); el.className = 'vui'; el.innerHTML = `
      <div class="hudv" id="hud">
        <div class="tl"><div class="obj" id="obj"></div></div>
        <div class="tr"><div class="cash" id="cash"></div><button class="hb" id="bMap" aria-label="Map">🗺</button><button class="hb" id="bPause" aria-label="Pause">❚❚</button></div>
        <canvas class="mini" id="mini" width="180" height="180"></canvas>
        <div class="veh" id="veh"></div>
        <div class="race" id="race"></div><div class="bigc" id="bigc"></div>
        <div class="chip" id="chip">3RD PERSON</div>
        <div class="prompt" id="prompt"></div>
        <div class="toasts" id="toasts"></div>
        <div class="story" id="story"><small id="stK"></small><h3 id="stT"></h3><p id="stP"></p></div>
        <div class="flash" id="flash"></div>
      </div>
      <div class="scr menu" id="sMenu"><div class="mt"><small><img class="abs-logo" src="/logo.svg" alt="" width="26" height="26">A GAME BY ADNAN BIN SAYEED</small><h1>VELOCITY</h1><p>BUILD THE IMPOSSIBLE</p></div><nav id="mNav"></nav><div class="mf">Harbor Valley · v<span id="ver"></span> · <a href="/velocity">Game page</a> · <a href="/">Portfolio</a></div></div>
      <div class="scr panel-wrap" id="sPanel"><div class="panel" id="panel"></div></div>
      <div class="scr mapwrap" id="sMap"><canvas id="bigmap" width="900" height="900"></canvas><div class="maplegend" id="mapLegend"></div><button class="close" id="mapClose">Close map</button></div>
      <div class="scr buildwrap" id="sBuild"><div class="bpanel" id="bpanel"></div></div>
      <div class="fade" id="fade"></div>`;
    document.body.appendChild(el);
    $('ver').textContent = '1.2.0';
    $('bPause').onclick = () => g.pause(); $('bMap').onclick = () => this.openMap(); $('mapClose').onclick = () => this.closeMap();
    el.addEventListener('pointerover', e => { if (e.target.closest('button')) g.audio.sfx('uiHover'); });
    this.renderMapBase();
  }
  show(id) { document.querySelectorAll('.vui .scr').forEach(s => s.classList.toggle('on', s.id === id)); }
  closeAll() { this.show(null); }
  hud(on) { $('hud').classList.toggle('on', on); }
  // ---------- main menu ----------
  mainMenu() {
    const g = this.g, s = g.save;
    this.show('sMenu'); this.hud(false); g.mode = 'menu';
    const items = [['continue', 'CONTINUE', !s.started], ['new', 'NEW GAME'], ['missions', 'MISSIONS'], ['settings', 'SETTINGS'], ['controls', 'CONTROLS'], ['credits', 'CREDITS']];
    $('mNav').innerHTML = items.map(([k, l, d]) => `<button data-k="${k}" ${d ? 'disabled' : ''}>${l}</button>`).join('');
    $('mNav').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; g.audio.sfx('ui'); const k = b.dataset.k;
      if (k === 'continue') { this.closeAll(); g.start(); }
      else if (k === 'new') { if (!s.started) { this.closeAll(); g.start(); return; } if (!confirm('Start a new game? Your saved progress will be erased.')) return; g.newGame(); }
      else this.panel(k, 'menu'); };
    if (!s.started) $('mNav').querySelector('[data-k=new]').textContent = 'START GAME';
  }
  // ---------- generic panels ----------
  panel(kind, back) {
    const g = this.g, s = g.save; let h = '';
    if (kind === 'missions') {
      h = `<h2>Missions</h2>` + MISSIONS.map((m, i) => { const st = s.missions[m.id] || {}; const locked = i > 0 && !s.missions[MISSIONS[i - 1].id]?.done; return `<div class="mis ${st.done ? 'done' : ''} ${locked ? 'locked' : ''}"><b>${i + 1}. ${esc(m.name)}</b><span>${st.done ? '✔ Complete · best ' + fmt(st.best || 0) : locked ? '🔒 Finish the mission before' : g.missions.cur === m.id ? 'In progress' : 'Ready'}</span><p>${esc(m.desc)}</p><small>Reward: ${m.reward.toLocaleString()} credits</small></div>`; }).join('') +
        `<div class="mis ${s.raceDone?.night_run ? 'done' : ''} ${s.missions.m3?.done ? '' : 'locked'}"><b>4. Night Run</b><span>${s.raceDone?.night_run ? '✔ Complete · best ' + fmtR(s.races.night_run) : s.missions.m3?.done ? 'Ready · start it from Races' : '🔒 After mission 3'}</span><p>${esc(RACES.find(x => x.id === 'night_run').desc)}</p><small>Reward: 900 credits, double the first time</small></div>` +
        `<div class="mis"><b>Courier jobs</b><span>${s.missions.m3?.done ? s.jobs + ' delivered' : '🔒 After mission 3'}</span><p>Repeatable deliveries between the towns of Harbor Valley. Take them at the workshop.</p></div>`;
    } else if (kind === 'races') {
      h = `<h2>Races</h2><p class="muted">Checkpoint races with world leaderboards. Your fastest time counts. Nitro: hold <kbd>Shift</kbd> in the Dart S1.</p>` + RACES.map(r => { const ok = g.races.available(r), b = g.races.best(r.id);
        return `<div class="mis ${b ? 'done' : ''} ${ok ? '' : 'locked'}"><b>${r.night ? '🌙' : r.stunt ? '🤸' : '🏁'} ${esc(r.name)}</b><span>${b ? 'Best ' + (r.stunt ? b.toLocaleString() + ' pts' : fmtR(b)) : ok ? 'Not raced yet' : '🔒 After mission 3'}</span><p>${esc(r.desc)}</p><div class="plist row2"><button class="primary" data-race="${r.id}" ${ok ? '' : 'disabled'}>Start race</button><button data-lb="${r.id}">🏆 Leaderboard</button></div></div>`; }).join('');
    } else if (kind === 'ach') {
      h = `<h2>Achievements</h2><p class="muted">${Object.keys(s.ach || {}).length} of ${ACH.length} unlocked</p><div class="achg">` + ACH.map(([id, ic, n, d]) => `<div class="ach ${s.ach?.[id] ? 'on' : ''}"><i>${ic}</i><b>${esc(n)}</b><small>${esc(d)}</small></div>`).join('') + `</div>`;
    } else if (kind === 'settings') h = this.settingsHtml();
    else if (kind === 'controls') h = `<h2>Controls</h2><div class="keys">
      <h3>On foot</h3><p><kbd>W A S D</kbd> move · <kbd>Mouse</kbd> look (click the game first) · <kbd>Shift</kbd> run · <kbd>Space</kbd> jump · <kbd>E</kbd> get in / interact</p>
      <h3>Driving</h3><p><kbd>W</kbd> accelerate · <kbd>S</kbd> brake / reverse · <kbd>A D</kbd> steer · <kbd>Space</kbd> handbrake · <kbd>H</kbd> horn · <kbd>R</kbd> reset vehicle · <kbd>E</kbd> get out</p>
      <h3>Anywhere</h3><p><kbd>V</kbd> first / third person · <kbd>M</kbd> map · <kbd>Mouse wheel</kbd> camera distance · <kbd>Esc</kbd> pause</p>
      <h3>Phone</h3><p>Left thumb: joystick (when driving: up to drive, down to brake). Right side: swipe to look. Buttons: map, camera, E, run (horn when driving), jump (handbrake when driving).</p></div>`;
    else if (kind === 'credits') h = `<h2>Credits</h2><div class="cred"><p class="big">VELOCITY — BUILD THE IMPOSSIBLE</p><p>Game design, world and code</p><p class="big gold">ADNAN BIN SAYEED</p><p>Built with Three.js (MIT licence) and WebGL. Every model, texture, engine note and tune is generated in code, so there are no outside assets.</p><p><a href="/">adnanbinsayeed.site</a></p></div>`;
    $('panel').innerHTML = `<button class="back" id="pBack">‹ Back</button>` + h; this.show('sPanel');
    $('pBack').onclick = () => { g.audio.sfx('ui'); back === 'menu' ? this.mainMenu() : back === 'pause' ? this.pauseMenu() : g.resume(); };
    if (kind === 'settings') this.bindSettings(kind, back);
    if (kind === 'races') $('panel').querySelectorAll('[data-race],[data-lb]').forEach(b => b.onclick = () => { if (b.dataset.race) { g.audio.sfx('ui'); this.closeAll(); g.races.start(b.dataset.race); } else { const r = RACES.find(x => x.id === b.dataset.lb); g.races.leaderboard(r, null); } });
  }
  settingsHtml() {
    const st = this.g.save.settings, sl = (k, l, min, max, step) => `<label class="row"><span>${l}</span><input type="range" data-s="${k}" min="${min}" max="${max}" step="${step}" value="${st[k]}"></label>`;
    return `<h2>Settings</h2><h3>Graphics</h3><div class="seg" id="qSeg">${Object.entries(QUALITY).map(([k, q]) => `<button data-q="${k}" class="${st.quality === k ? 'on' : ''}">${q.label}</button>`).join('')}</div>
      <label class="row"><span>Day and night cycle</span><input type="checkbox" data-c="daynight" ${st.daynight ? 'checked' : ''}></label>
      <div class="row"><span>Weather</span><div class="seg" id="wSeg">${[['auto', 'Changing'], ['clear', 'Always clear'], ['rain', 'Rain']].map(([k, l]) => `<button data-w="${k}" class="${(st.weather || 'auto') === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
      <h3>Audio</h3>${sl('master', 'Master volume', 0, 1, 0.05)}${sl('music', 'Music', 0, 1, 0.05)}${sl('sfx', 'Sound effects', 0, 1, 0.05)}
      <h3>Controls</h3>${sl('sens', 'Look sensitivity', 0.3, 2.5, 0.1)}<label class="row"><span>Invert look up/down</span><input type="checkbox" data-c="invertY" ${st.invertY ? 'checked' : ''}></label>
      <label class="row"><span>Speed in mph</span><input type="checkbox" data-c="mph" ${st.units === 'mph' ? 'checked' : ''}></label>
      <button class="wide" id="fsBtn">Toggle full screen</button><button class="wide" id="admBtn2">🔑 Admin</button>`;
  }
  bindSettings(kind, back) {
    const g = this.g, st = g.save.settings, P = $('panel');
    P.querySelectorAll('input[type=range]').forEach(r => r.oninput = () => { st[r.dataset.s] = parseFloat(r.value); g.audio.apply(); g.input.sens = st.sens; if (r.dataset.s === 'music') g.audio.music(st.music > 0 && g.mode !== 'menu' ? 'velocity' : null); g.write(); });
    P.querySelectorAll('input[type=checkbox]').forEach(c => c.onchange = () => { const k = c.dataset.c; if (k === 'mph') st.units = c.checked ? 'mph' : 'kmh'; else st[k] = c.checked; g.input.invertY = st.invertY; g.write(); });
    $('qSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; st.quality = b.dataset.q; g.engine.setQuality(st.quality); g.write(); this.panel(kind, back); };
    $('wSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; st.weather = b.dataset.w; g.write(); this.panel(kind, back); };
    $('admBtn2').onclick = () => g.adm.open();
    $('fsBtn').onclick = () => { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); } catch (e) {} };
  }
  pauseMenu() {
    const g = this.g;
    $('panel').innerHTML = `<h2>Paused</h2><p class="muted">${esc(g.missions.objective())}</p><div class="plist">
      <button data-p="resume" class="primary">Resume</button><button data-p="map">Map</button><button data-p="races">🏁 Races &amp; leaderboards</button><button data-p="missions">Missions</button><button data-p="ach">🏅 Achievements (${Object.keys(g.save.ach || {}).length}/${ACH.length})</button><button data-p="settings">Settings</button><button data-p="controls">Controls</button><button data-p="menu">Main menu</button></div>
      <p class="muted small">Your progress saves automatically. Distance driven: ${g.save.stats.km.toFixed(1)} km · Play time: ${fmt(g.save.stats.time)}</p>`;
    this.show('sPanel');
    $('panel').querySelector('.plist').onclick = e => { const b = e.target.closest('button'); if (!b) return; g.audio.sfx('ui'); const k = b.dataset.p;
      if (k === 'resume') g.resume(); else if (k === 'map') { g.resume(); this.openMap(); } else if (k === 'menu') { g.write(); location.reload(); } else this.panel(k, 'pause'); };
  }
  // ---------- workshop ----------
  openWorkshop() {
    const g = this.g; g.mode = 'paused'; g.input.enabled = false; if (document.pointerLockElement) document.exitPointerLock(); g.input.showTouch(false); g.audio.sfx('ui');
    this.wsCar = this.wsCar || (g.driving ? g.driving.kind : 'rover'); this.renderWorkshop();
  }
  renderWorkshop() {
    const g = this.g, s = g.save, k = this.wsCar, v = g.vehicles[k], cfg = s.cfg[k], st = v.stats(), owned = s.owned;
    const cond = Math.round(v.condition), repair = Math.round((100 - cond) * 6);
    const row = (slot, label) => `<h3>${label}</h3><div class="parts">${UPGRADES[slot].filter((u, i) => slot !== 'module' || k === 'hauler').map((u, i) => { const own = owned[slot].includes(i), on = (cfg[slot] || 0) === i, lock = u.needs && !s.missions[u.needs]?.done;
      return `<button class="part ${on ? 'on' : ''}" data-slot="${slot}" data-i="${i}" ${lock ? 'disabled' : ''}><b>${esc(u.name)}</b><small>${on ? 'Installed' : own ? 'Owned · tap to fit' : lock ? '🔒 After mission 2' : u.cost.toLocaleString() + ' cr'}</small></button>`; }).join('')}</div>`;
    const kmh = g.save.settings.units === 'mph' ? ' mph' : ' km/h', sp = x => Math.round(x * (g.save.settings.units === 'mph' ? 2.237 : 3.6));
    $('panel').innerHTML = `<button class="back" id="pBack">‹ Back to driving</button><h2>Velocity Workshop</h2><p class="muted">Build your machine from compatible parts. Credits: <b class="gold">${s.credits.toLocaleString()}</b></p>
      <div class="seg">${['rover', 'hauler', 'dart'].map(x => `<button data-car="${x}" class="${x === k ? 'on' : ''}" ${s.unlocked[x] || x === 'dart' ? '' : 'disabled'}>${SPECS[x].name}${s.unlocked[x] ? '' : ' 🔒'}</button>`).join('')}</div>
      ${k === 'dart' && !s.unlocked.dart ? `<div class="mis"><b>🏎️ Dart S1 · road racer with nitro</b><p>The fastest machine in the valley, with a blue nitro boost (hold Shift). Free when you finish Mission 3, or buy it now.</p><div class="plist row2"><button class="primary" data-act="buydart">Buy for 2,500 cr</button></div></div>` : ''}
      <div class="stats"><span><b>${sp(st.vmax)}${kmh}</b>top speed</span><span><b>${st.accel.toFixed(1)}</b>acceleration</span><span><b>${Math.round(st.off * 100)}%</b>off-road</span><span><b>${Math.round(100 / st.dmg)}%</b>toughness</span><span><b>${cond}%</b>condition</span></div>
      ${row('engine', 'Engine')}${row('tires', 'Tyres')}${row('chassis', 'Chassis')}${k === 'hauler' ? row('module', 'Bed module') : ''}
      <h3>Paint</h3><div class="paints">${PAINTS.map(c => `<button class="paint ${cfg.color === c ? 'on' : ''}" data-paint="${c}" style="background:#${c.toString(16).padStart(6, '0')}" aria-label="Paint"></button>`).join('')}</div>
      <h3>Service</h3><div class="plist row2"><button data-act="repair" ${cond >= 100 ? 'disabled' : ''}>Repair (${repair} cr)</button><button data-act="bring">Bring ${SPECS[k].name} to the workshop</button>${g.driving ? '<button data-act="out">Get out here</button>' : ''}${g.missions.cur === 'jobs' ? `<button data-act="job" ${g.missions.job ? 'disabled' : ''}>${g.missions.job ? 'Courier job in progress' : 'Take a courier job'}</button>` : ''}</div>`;
    this.show('sPanel');
    $('pBack').onclick = () => { g.audio.sfx('ui'); g.resume(); };
    $('panel').onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled || b.id === 'pBack') return;
      if (b.dataset.car) { this.wsCar = b.dataset.car; g.audio.sfx('ui'); return this.renderWorkshop(); }
      if (b.dataset.paint) { cfg.color = +b.dataset.paint; v.setCfg(cfg); g.audio.sfx('ui'); g.write(); return this.renderWorkshop(); }
      if (b.dataset.slot) {
        const slot = b.dataset.slot, i = +b.dataset.i, u = UPGRADES[slot][i];
        if (!owned[slot].includes(i)) { if (s.credits < u.cost) { g.audio.sfx('deny'); this.toast('<b>Not enough credits</b><small>Complete missions or courier jobs</small>'); return; } g.money(-u.cost, 'Bought ' + u.name); owned[slot].push(i); }
        cfg[slot] = i; v.setCfg(cfg); g.audio.sfx('land'); g.write(); return this.renderWorkshop();
      }
      const a = b.dataset.act;
      if (a === 'repair') { if (s.credits < repair) { g.audio.sfx('deny'); return; } g.money(-repair, 'Repairs'); v.condition = 100; g.write(); this.renderWorkshop(); }
      if (a === 'buydart') { if (s.credits < 2500) { g.audio.sfx('deny'); this.toast('<b>Not enough credits</b><small>Win races, missions and courier jobs</small>'); return; } g.money(-2500, 'Bought the Dart S1'); g.unlockDart(); return this.renderWorkshop(); }
      if (a === 'bring') { if (g.driving === v || !s.unlocked[k]) return; const P0 = { rover: [8, -8, -Math.PI / 4], hauler: [-2, 10, Math.PI / 2], dart: [16, -2, -Math.PI / 4] }[k]; v.place(P0[0], P0[1], P0[2], (x, z) => g.ground(x, z)); this.toast(`<b>${SPECS[k].name} is at the workshop</b>`); }
      if (a === 'out') { g.driving.v = 0; g.resume(); g.exit(); return; }
      if (a === 'job') { g.missions.newJob(); g.resume(); }
    };
  }
  // ---------- bridge planner ----------
  openBuild() {
    const g = this.g; g.mode = 'build'; g.input.enabled = false; if (document.pointerLockElement) document.exitPointerLock(); g.input.showTouch(false); this.hud(false);
    g.bridge.planning = true; g.bridge.refresh(); this.buildT = 0; this.renderBuild(); this.show('sBuild');
  }
  renderBuild(msg = '') {
    const g = this.g, B = g.bridge, inv = B.inventory;
    const sup = [BRIDGE.x0, ...B.piers.filter(p => p.on).map(p => p.x), BRIDGE.x1].sort((a, b) => a - b);
    $('bpanel').innerHTML = `<h2>Bridge planner</h2><p class="muted">The river gap is 20 m. Fill it with 5 deck sections and place piers so that no deck spans more than 8 m between supports. Then run a load test.</p>
      <div class="diagram"><div class="ab">BANK</div>${B.decks.map(d => `<button class="dk ${d.on ? 'on' : ''}" data-d="${d.i}">${d.on ? 'DECK' : '+'}</button>`).join('')}<div class="ab">BANK</div></div>
      <div class="pierrow"><span></span>${PIERS.map((x, i) => `<button class="pr ${B.piers[i].on ? 'on' : ''}" data-p="${i}" title="Pier at ${x - BRIDGE.x0} m">${B.piers[i].on ? '▮' : '·'}</button>`).join('')}<span></span></div>
      <p class="inv">Parts left: <b>${inv.decks}</b> deck sections · <b>${inv.piers}</b> piers · spans now: ${sup.slice(1).map((x, k) => (x - sup[k]) + ' m').join(' · ')}</p>
      <p class="msg">${msg}</p>
      <div class="plist row2"><button class="primary" id="bTest">Run load test</button><button id="bClose">Close planner</button></div>`;
    $('bpanel').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.d !== undefined) { if (!B.toggleDeck(+b.dataset.d)) g.audio.sfx('deny'); else g.audio.sfx('land'); return this.renderBuild(); }
      if (b.dataset.p !== undefined) { if (!B.togglePier(+b.dataset.p)) { g.audio.sfx('deny'); return this.renderBuild('Only 2 piers came in the kit.'); } g.audio.sfx('land'); return this.renderBuild(); }
      if (b.id === 'bTest') {
        const r = B.test();
        if (r.ok) { B.complete(); B.planning = false; B.refresh(); g.audio.sfx('victory'); g.write(); this.closeBuild(); this.story('LOAD TEST PASSED', 'The bridge is open', `Every span is 8 m or less (${r.spans.join(' m · ')} m). Drive across to the far bank.`, 8); }
        else { g.audio.sfx('boom'); B.collapse(r.bad); setTimeout(() => this.renderBuild(`Load test failed: ${r.bad.length} section${r.bad.length > 1 ? 's' : ''} ${r.spans.some(s => s > 8) ? 'over a span longer than 8 m' : 'missing'}. The weak parts fell into the river, but the crew fished them out. Try a different layout.`), 1000); }
      }
      if (b.id === 'bClose') this.closeBuild();
    };
  }
  closeBuild() { const g = this.g; g.bridge.planning = false; g.bridge.refresh(); this.closeAll(); this.hud(true); g.resume(); }
  buildCam(dt) { this.buildT += dt; const c = this.g.engine.camera; c.position.set(60 + Math.sin(this.buildT * 0.15) * 6, 22, -10); c.up.set(0, 1, 0); c.lookAt(60, 0, -40); }
  // ---------- map ----------
  renderMapBase() {
    const N = 300, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), img = x.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const wx = MAPX[0] + (MAPX[1] - MAPX[0]) * i / N, wz = MAPZ[0] + (MAPZ[1] - MAPZ[0]) * j / N, h = height(wx, wz), k = (j * N + i) * 4;
      let r, gg, b; if (h < WATER) { r = 40; gg = 110 + h * 4; b = 160 + h * 3; } else { const t = Math.min(1, h / 22); r = 80 + t * 90; gg = 120 + t * 40 - (h > 14 ? 20 : 0); b = 70 + t * 60; }
      img.data[k] = r; img.data[k + 1] = gg; img.data[k + 2] = b; img.data[k + 3] = 255;
    }
    x.putImageData(img, 0, 0); x.strokeStyle = '#2b2d31'; x.lineWidth = 3; x.lineCap = 'round';
    for (const r of ROADS) { x.beginPath(); r.forEach((p, i) => { const [u, v] = this.toMap(p[0], p[1], N); i ? x.lineTo(u, v) : x.moveTo(u, v); }); x.stroke(); }
    x.strokeStyle = '#e8e3d3'; x.lineWidth = 1; for (const r of ROADS) { x.beginPath(); r.forEach((p, i) => { const [u, v] = this.toMap(p[0], p[1], N); i ? x.lineTo(u, v) : x.moveTo(u, v); }); x.stroke(); }
    this.mapBase = c;
  }
  toMap(wx, wz, N) { return [(wx - MAPX[0]) / (MAPX[1] - MAPX[0]) * N, (wz - MAPZ[0]) / (MAPZ[1] - MAPZ[0]) * N]; }
  drawMap(ctx, N, zoomAt) {
    const g = this.g; ctx.clearRect(0, 0, N, N);
    ctx.save();
    if (zoomAt) { const [u, v] = this.toMap(zoomAt.x, zoomAt.z, N * 2.6); ctx.translate(N / 2 - u, N / 2 - v); ctx.drawImage(this.mapBase, 0, 0, N * 2.6, N * 2.6); }
    else ctx.drawImage(this.mapBase, 0, 0, N, N);
    const S = zoomAt ? N * 2.6 : N;
    if (!g.bridge.built) { const [u, v] = this.toMap(60, -40, S); ctx.fillStyle = '#ef4444'; ctx.fillRect(u - 5, v - 2, 10, 4); }
    for (const k in PLACES) { const p = PLACES[k], [u, v] = this.toMap(p.x, p.z, S); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(u, v, zoomAt ? 5 : 7, 0, 7); ctx.fill(); if (!zoomAt) { ctx.fillStyle = '#fff'; ctx.font = '600 15px Geist, sans-serif'; ctx.fillText(p.name, u + 10, v + 5); } }
    const tg = g.races.target() || g.missions.target(); if (tg) { const [u, v] = this.toMap(tg.x, tg.z, S); ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(u, v, 10 + Math.sin(performance.now() / 200) * 2, 0, 7); ctx.stroke(); }
    const P = g.driving || g.p, [u, v] = this.toMap(P.x, P.z, S), h = g.driving ? g.driving.h : g.p.facing;
    ctx.translate(u, v); ctx.rotate(-h + Math.PI); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.stroke(); ctx.fill();
    ctx.restore();
  }
  openMap() { const g = this.g; if (g.mode === 'play') { g.mode = 'paused'; g.input.enabled = false; if (document.pointerLockElement) document.exitPointerLock(); g.input.showTouch(false); } this.show('sMap'); this.drawMap($('bigmap').getContext('2d'), 900);
    $('mapLegend').innerHTML = `<b>Objective</b> ${esc(g.missions.objective())}<br>${Object.values(PLACES).map(p => `<i style="background:${p.color}"></i>${esc(p.name)}`).join(' ')}`; }
  closeMap() { this.g.resume(); }
  // ---------- HUD ----------
  tick(dt) {
    const g = this.g, s = g.save; this.mt = (this.mt || 0) + dt;
    this.set('obj', `<span>${g.missions.cur === 'jobs' ? 'FREE ROAM' : 'MISSION ' + g.missions.cur.slice(1) + ' · ' + esc(MISSIONS.find(m => m.id === g.missions.cur).name.toUpperCase())}</span>${esc(g.missions.objective())}`);
    this.set('cash', `<b>${s.credits.toLocaleString()}</b> cr`);
    const v = g.driving;
    if (v) { const mph = s.settings.units === 'mph', sp = Math.round(Math.abs(v.v) * (mph ? 2.237 : 3.6)); this.set('veh', `<div class="spd"><b>${sp}</b><small>${mph ? 'MPH' : 'KM/H'} · ${v.v < -0.5 ? 'R' : Math.abs(v.v) < 0.5 ? 'N' : 'D'}</small></div><div class="bars"><label>${esc(v.spec.name)}</label><div class="bar"><span style="width:${v.condition}%;background:${v.condition > 50 ? '#4ade80' : v.condition > 25 ? '#facc15' : '#ef4444'}"></span></div><small>condition</small>${v.spec.nitro ? `<div class="bar"><span style="width:${v.nitro}%;background:linear-gradient(90deg,#38bdf8,#e0f2fe)"></span></div><small>nitro · Shift</small>` : ''}${v.cargo ? `<div class="bar"><span style="width:${v.cargo.integrity}%;background:#60a5fa"></span></div><small>cargo</small>` : ''}</div>`); }
    else this.set('veh', '');
    this.set('race', g.races.hud());
    const ca = g.contextAction(!!v); const pr = ca ? ca.label : (!v && g.nearestVehicle() ? 'Get in the ' + g.nearestVehicle().spec.name : v && Math.abs(v.v) < 3 ? 'Get out' : null);
    this.set('prompt', pr ? `<kbd>E</kbd>${esc(pr)}` : ''); $('prompt').classList.toggle('on', !!pr);
    if (this.mt > 0.1) { this.mt = 0; this.drawMap($('mini').getContext('2d'), 180, g.driving || g.p); }
  }
  set(id, h) { this.cache = this.cache || {}; if (this.cache[id] !== h) { this.cache[id] = h; $(id).innerHTML = h; } }
  camChip(mode) { const c = $('chip'); c.textContent = mode === 'fp' ? '1ST PERSON' : '3RD PERSON'; c.classList.remove('pulse'); void c.offsetWidth; c.classList.add('pulse'); }
  toast(h) { const b = $('toasts'); while (b.children.length > 2) b.firstChild.remove(); const d = document.createElement('div'); d.className = 't'; d.innerHTML = h; b.appendChild(d); requestAnimationFrame(() => d.classList.add('on')); setTimeout(() => { d.classList.remove('on'); setTimeout(() => d.remove(), 400); }, 3600); }
  story(k, t, p, sec = 7) { $('stK').textContent = k; $('stT').textContent = t; $('stP').textContent = p; const s = $('story'); s.classList.add('on'); clearTimeout(this.st); this.st = setTimeout(() => s.classList.remove('on'), sec * 1000); }
  big(t) { const b = $('bigc'); b.textContent = t; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }
  raceResult(r, t, pb, prev, integ) {
    const g = this.g; g.mode = 'paused'; g.input.enabled = false; if (document.pointerLockElement) document.exitPointerLock(); g.input.showTouch(false);
    $('panel').innerHTML = `<h2>${r.night ? '🌙' : '🏁'} ${esc(r.name)} complete</h2><div class="stats">${r.stunt ? `<span><b>${t.toLocaleString()}</b>points</span><span><b>${Math.max(prev || 0, t).toLocaleString()}</b>personal best</span>` : `<span><b>${fmtR(t)}</b>your time</span><span><b>${prev ? fmtR(Math.min(prev, t)) : fmtR(t)}</b>personal best</span>`}${integ != null ? `<span><b>${integ}%</b>box condition</span>` : ''}</div>
      <p class="muted">${pb ? (prev ? 'New personal best! ' : 'First finish! ') : ''}Post your result to the world leaderboard and see how you rank.</p>
      <div class="plist row2"><button class="primary" id="rLb">🏆 Post to leaderboard</button><button id="rAgain">Race again</button><button id="rClose">Keep driving</button></div>`;
    this.show('sPanel');
    $('rLb').onclick = () => g.races.leaderboard(r, t);
    $('rAgain').onclick = () => { this.closeAll(); g.races.start(r.id); };
    $('rClose').onclick = () => g.resume();
  }
  flash() { const f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
}
