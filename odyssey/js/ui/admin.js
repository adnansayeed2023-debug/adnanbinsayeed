// Admin panel (site owner only). Unlocked with the site's admin password, checked on the server
// by /api/game-admin. The password is never stored; only an "admin is on" flag on this device.
import { WORLDS } from '../worlds/registry.js';
const $ = id => document.getElementById(id);
const LBS = [['gauntlet', 'Starfall Arena'], ...WORLDS.map(w => ['run_' + w.id, w.name + ' speedrun']), ['run_core', 'Core speedrun'], ['run_total', 'Whole journey']];
const FKEY = 'odyssey-admin-flags';

export const ADMIN_DEFAULTS = { unlockAll: true, god: true, energy: true, cooldown: true, fly: false, speed: 1, jump: 1, airJumps: false, allAbilities: false, gravityAnywhere: false, reveal: false, time: 1, freezeBoss: false, sfTime: false, sfMagnet: false, giant: false, dashPow: 1 };

export class Admin {
  constructor(game) {
    this.g = game;
    this.on = this.load('abs-admin') === '1';
    let f = {}; try { f = JSON.parse(localStorage.getItem(FKEY) || '{}'); } catch (e) {}
    this.f = Object.assign({}, ADMIN_DEFAULTS, f);
    addEventListener('keydown', e => {
      if ((e.code === 'F2' || e.code === 'Backquote') && (game.mode === 'play' || game.mode === 'paused')) { e.preventDefault(); this.open(); }
    });
  }
  load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  save() { try { localStorage.setItem(FKEY, JSON.stringify(this.f)); } catch (e) {} }
  // a power only counts while admin mode is on
  p(k) { if (this.on) return this.f[k]; return typeof ADMIN_DEFAULTS[k] === 'number' ? 1 : false; }
  async login(pw) {
    try {
      const r = await fetch('/api/game-admin', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-password': pw }, body: JSON.stringify({ action: 'check' }) });
      return r.ok;
    } catch (e) { return null; }
  }
  open() {
    const g = this.g;
    if (g.mode === 'play') g.pause();
    g.menu.backTo = 'pause';
    g.menu.screen = 'panel';
    $('panelBody').innerHTML = this.on ? this.panelHtml() : this.loginHtml();
    g.menu.show('sPanel');
    this.bind();
  }
  loginHtml() {
    return `<h2>Admin</h2><p class="muted">For the site owner only. Enter the admin password to unlock extra powers on this device.</p>
      <form id="admForm" class="admlogin" autocomplete="off"><input id="admPw" type="password" placeholder="Admin password" autocomplete="current-password" aria-label="Admin password"><button class="wide" type="submit">Unlock</button></form>
      <p class="muted" id="admMsg"></p>`;
  }
  panelHtml() {
    const f = this.f, w = this.g.world, tp = w?.admin?.teleports?.() || [];
    const tog = (k, l, d) => `<label class="row"><span>${l}${d ? `<small>${d}</small>` : ''}</span><input type="checkbox" data-a="${k}" ${f[k] ? 'checked' : ''}></label>`;
    const sl = (k, l, min, max, step) => `<label class="row"><span>${l}</span><input type="range" data-r="${k}" min="${min}" max="${max}" step="${step}" value="${f[k]}"><output>${f[k]}×</output></label>`;
    return `<h2>Admin panel <small>ON</small></h2><p class="muted">Powers work right away and are remembered on this device. Press <kbd>F2</kbd> in game to open this panel.</p>
      <h3 class="wh">Worlds</h3>${tog('unlockAll', 'Unlock every world', 'Including the Core of Reality')}
      <h3 class="wh">Player powers</h3>
      ${tog('god', 'God mode', 'No damage from anything')}${tog('energy', 'Unlimited energy')}${tog('cooldown', 'No ability cooldowns')}
      ${tog('fly', 'Fly mode', 'Space up · C down · Shift fast · passes through walls')}${tog('airJumps', 'Unlimited air jumps')}
      ${sl('speed', 'Run speed', 1, 4, 0.25)}${sl('jump', 'Jump height', 1, 3, 0.25)}
      <h3 class="wh">Abilities &amp; world</h3>
      ${tog('allAbilities', 'All abilities unlocked', 'Even before you find them')}${tog('gravityAnywhere', 'Gravity Flip anywhere', 'Not only inside gravity zones')}
      ${tog('reveal', 'Always show hidden paths')}${tog('freezeBoss', 'Freeze boss attacks')}
      ${sl('time', 'World speed', 0.25, 2, 0.25)}${sl('dashPow', 'Dash power', 1, 3, 0.25)}${tog('giant', 'Giant Wayfarer', 'Twice as big')}
      <h3 class="wh">Starfall Arena</h3>${tog('sfTime', 'Endless Starfall clock', 'The 90 seconds never run out')}${tog('sfMagnet', 'Permanent star magnet')}
      ${w && w.debug ? `<div class="tpgrid"><button data-sf="score">+1,000 points</button><button data-sf="pow">Spawn a power-up</button><button data-sf="end">End the run now</button></div>` : ''}
      <h3 class="wh">Jump to a world</h3><div class="tpgrid">${[...WORLDS, { id: 'core', name: 'CORE' }, { id: 'starfall', name: 'STARFALL' }].map(x => `<button data-go="${x.id}">${x.name}</button>`).join('')}</div>
      <div class="tpgrid" style="margin-top:8px"><button data-act2="completeAll">Mark every world complete</button><button data-act2="suits">Unlock every suit</button></div>
      ${w ? `<h3 class="wh">Teleport</h3><div class="tpgrid">${tp.map((t, i) => `<button data-tp="${i}">${t.name}</button>`).join('')}</div>
      <h3 class="wh">Story &amp; progress</h3><div class="tpgrid">
        <button data-act="pylons">Wake all pylons</button><button data-act="collect">Collect all echoes &amp; motes</button>
        <button data-act="arena">Go to the boss</button><button data-act="phase">Skip boss phase</button>
        <button data-act="heal">Full health &amp; energy</button><button data-act="resetWorld" class="danger">Reset this world</button></div>` : '<p class="muted">Enter a world to see teleports and story tools.</p>'}
      <h3 class="wh">World leaderboards</h3><p class="muted">Type the admin password here to clear a board (it is only sent to the server).</p>
      <input id="admLbPw" type="password" placeholder="Admin password" aria-label="Admin password for leaderboards" style="width:100%;padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:#05060a;color:#fff;font:inherit">
      <div class="tpgrid" style="margin-top:8px">${LBS.map(([b, n]) => `<button data-lbc="${b}">Clear ${n}</button>`).join('')}</div>
      <h3 class="wh">Session</h3><button class="wide" id="admOff">Turn admin mode off on this device</button>`;
  }
  bind() {
    const g = this.g, body = $('panelBody');
    const form = $('admForm');
    if (form) form.onsubmit = async e => {
      e.preventDefault(); const pw = $('admPw').value; if (!pw) return;
      $('admMsg').textContent = 'Checking…';
      const ok = await this.login(pw); $('admPw').value = '';
      if (ok) { try { localStorage.setItem('abs-admin', '1'); } catch (x) {} this.on = true; g.audio.sfx('collect'); this.open(); g.hud.toast('<b>Admin mode on</b><small>Extra powers unlocked</small>', 'ach'); }
      else $('admMsg').textContent = ok === null ? 'Could not reach the server. Check your connection.' : 'Wrong password.';
    };
    body.querySelectorAll('input[data-a]').forEach(c => c.onchange = () => { this.f[c.dataset.a] = c.checked; this.save(); this.apply(); });
    body.querySelectorAll('input[data-r]').forEach(r => r.oninput = () => { this.f[r.dataset.r] = parseFloat(r.value); r.nextElementSibling.textContent = r.value + '×'; this.save(); this.apply(); });
    body.querySelectorAll('[data-tp]').forEach(b => b.onclick = () => { const t = g.world.admin.teleports()[+b.dataset.tp]; g.resume(); g.world.admin.teleport(t); });
    body.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const a = b.dataset.act;
      if (a === 'resetWorld' && !confirm('Reset all progress in this world?')) return;
      const msg = g.world.admin.action(a); if (msg) g.hud.toast(`<b>Admin</b><small>${msg}</small>`);
      if (['arena', 'resetWorld'].includes(a)) return;
      g.audio.sfx('ui'); this.open();
    });
    body.querySelectorAll('[data-sf]').forEach(b => b.onclick = () => { const d = g.world?.debug; if (!d) return; const k = b.dataset.sf;
      if (k === 'score') d.S.score += 1000; else if (k === 'pow') d.spawnPow(); else if (k === 'end') d.S.t = 0.01; g.audio.sfx('ui'); g.hud.toast('<b>Admin</b><small>Done</small>'); });
    body.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { g.audio.sfx('ui'); g.menu.closeAll?.(); g.enterWorld(b.dataset.go); });
    body.querySelectorAll('[data-act2]').forEach(b => b.onclick = () => { const s = g.save.data;
      if (b.dataset.act2 === 'completeAll') { for (const id of [...WORLDS.map(w => w.id), 'core']) { const ws = g.save.world(id); ws.unlocked = true; ws.completed = true; ws.bestTime = ws.bestTime || ws.runTime || 600; } }
      else { s.worlds.starfall = s.worlds.starfall || { flags: {} }; s.worlds.starfall.flags = Object.assign(s.worlds.starfall.flags || {}, { best: Math.max(1500, s.worlds.starfall.flags?.best || 0) }); for (const id of [...WORLDS.map(w => w.id), 'core']) g.save.world(id).completed = true; }
      g.save.write(); g.audio.sfx('collect'); g.hud.toast('<b>Admin</b><small>Progress updated</small>'); this.open(); });
    body.querySelectorAll('[data-lbc]').forEach(b => b.onclick = async () => { const pw = $('admLbPw').value; if (!pw) { g.hud.toast('<b>Type the admin password first</b>'); return; } if (!confirm('Clear this leaderboard for everyone?')) return;
      try { const r = await fetch(`/api/leaderboard?game=odyssey&board=${b.dataset.lbc}`, { method: 'DELETE', headers: { 'x-admin-password': pw } }); g.hud.toast(`<b>${r.ok ? 'Leaderboard cleared' : r.status === 401 ? 'Wrong password' : 'Could not clear it'}</b>`); } catch (e) { g.hud.toast('<b>Could not reach the server</b>'); } });
    const off = $('admOff'); if (off) off.onclick = () => { try { localStorage.removeItem('abs-admin'); } catch (e) {} this.on = false; this.apply(); this.open(); };
  }
  apply() { const p = this.g.player; p.char.root.scale.setScalar(this.p('giant') ? 2 : 1); if (!this.p('god') && p.health > p.maxHealth) p.health = p.maxHealth; }
}
