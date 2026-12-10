// Admin panel (site owner only). Unlocked with the site's admin password, checked on the server
// by /api/game-admin. The password is never stored; only an "admin is on" flag on this device.
const $ = id => document.getElementById(id);
const FKEY = 'odyssey-admin-flags';

export const ADMIN_DEFAULTS = { unlockAll: true, god: true, energy: true, cooldown: true, fly: false, speed: 1, jump: 1, airJumps: false, allAbilities: false, gravityAnywhere: false, reveal: false, time: 1, freezeBoss: false };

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
      ${sl('time', 'World speed', 0.25, 2, 0.25)}
      ${w ? `<h3 class="wh">Teleport</h3><div class="tpgrid">${tp.map((t, i) => `<button data-tp="${i}">${t.name}</button>`).join('')}</div>
      <h3 class="wh">Story &amp; progress</h3><div class="tpgrid">
        <button data-act="pylons">Wake all pylons</button><button data-act="collect">Collect all echoes &amp; motes</button>
        <button data-act="arena">Go to the boss</button><button data-act="phase">Skip boss phase</button>
        <button data-act="heal">Full health &amp; energy</button><button data-act="resetWorld" class="danger">Reset this world</button></div>` : '<p class="muted">Enter a world to see teleports and story tools.</p>'}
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
    const off = $('admOff'); if (off) off.onclick = () => { try { localStorage.removeItem('abs-admin'); } catch (e) {} this.on = false; this.apply(); this.open(); };
  }
  apply() { const p = this.g.player; if (!this.p('god') && p.health > p.maxHealth) p.health = p.maxHealth; }
}
