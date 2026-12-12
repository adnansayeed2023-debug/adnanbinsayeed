// Admin panel for the site owner (shared design for Adnan's games).
// The game only shows it after the admin password was checked by the server.
// Powers are saved on this device. Press F2 (or tap the 🔑 button) to open.
// Optional: login(pw) -> true/false/null shows a password form when admin is off (the password is only sent to the server, never stored).
// Optional: boards [{ game, board, label }] adds a "World leaderboards" section where the owner can clear a board.
// Optional: groups — actions can carry { group: 'Teleport' } to be shown under their own heading.
const LB_API = /^(www\.)?adnanbinsayeed\.site$/.test(location.hostname) || /^adnanbinsayeed[a-z0-9-]*\.vercel\.app$/.test(location.hostname) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '/api/leaderboard' : 'https://www.adnanbinsayeed.site/api/leaderboard';
export function adminPanel({ key, title, accent = '#e2b85c', toggles = [], sliders = [], actions = [], isAdmin, canShowButton = () => true, onChange = () => {}, login = null, boards = [] }) {
  const store = (() => { try { return JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) { return {}; } })();
  const flags = {};
  toggles.forEach(t => flags[t.k] = store[t.k] ?? !!t.def);
  sliders.forEach(s => flags[s.k] = store[s.k] ?? s.def ?? 1);
  const save = () => { try { localStorage.setItem(key, JSON.stringify(flags)); } catch (e) {} };
  const css = document.createElement('style');
  css.textContent = `
  .admbtn{position:fixed;left:50%;top:max(8px,env(safe-area-inset-top));transform:translateX(-50%);z-index:9998;display:none;align-items:center;gap:6px;padding:7px 12px;border-radius:999px;border:1px solid ${accent}88;background:rgba(10,10,14,.72);color:#fff;font:700 12px/1 system-ui,sans-serif;letter-spacing:.08em;cursor:pointer;backdrop-filter:blur(8px)}
  .admbtn.on{display:flex}
  .admwrap{position:fixed;inset:0;z-index:9999;display:none;place-items:center;padding:14px;background:rgba(0,0,0,.6);backdrop-filter:blur(6px);font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:#eef}
  .admwrap.on{display:grid}
  .admbox{width:min(520px,100%);max-height:calc(100dvh - 28px);overflow:auto;padding:20px;border-radius:20px;border:1px solid ${accent}55;background:linear-gradient(160deg,#14161f,#0a0b10);box-shadow:0 30px 80px -20px #000}
  .admbox h2{margin:0;font-size:20px;display:flex;align-items:center;gap:10px}.admbox h2 small{font-size:11px;padding:3px 8px;border-radius:999px;background:${accent};color:#120d02;letter-spacing:.1em}
  .admbox p{margin:6px 0 0;color:#9aa;font-size:13px}
  .admbox h3{margin:18px 0 8px;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:${accent}}
  .admrow{display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.06);font-size:14.5px}
  .admrow span{flex:1}.admrow small{display:block;color:#889;font-size:12px}
  .admrow input[type=checkbox]{width:22px;height:22px;accent-color:${accent}}
  .admrow input[type=range]{flex:1.1;accent-color:${accent}}.admrow output{width:44px;text-align:right;font:600 13px ui-monospace,monospace;color:#bbc}
  .admgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}
  .admgrid button,.admclose{padding:11px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#eef;font:600 13.5px system-ui,sans-serif;cursor:pointer}
  .admgrid button:hover{border-color:${accent}}
  .admclose{width:100%;margin-top:16px;background:${accent};color:#120d02;border-color:transparent;font-weight:700}
  .admtoast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:10000;padding:10px 16px;border-radius:12px;background:#15171f;border:1px solid ${accent}77;color:#fff;font:600 14px system-ui,sans-serif;opacity:0;transition:opacity .3s;pointer-events:none}
  .admtoast.on{opacity:1}
  .admform{display:flex;gap:8px;margin-top:14px}.admform input{flex:1;padding:11px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:#05060a;color:#fff;font:15px system-ui,sans-serif}
  .admform button{padding:11px 16px;border-radius:12px;border:0;background:${accent};color:#120d02;font:700 14px system-ui,sans-serif;cursor:pointer}
  .admmsg{min-height:1.2em;margin-top:8px!important;color:#ffb4a2!important}
  .admlb{display:grid;grid-template-columns:1fr auto;gap:6px 10px;align-items:center;font-size:14px}.admlb button{padding:7px 12px;border-radius:10px;border:1px solid #ff8a8a66;background:rgba(255,80,80,.1);color:#ffd0d0;font:600 12.5px system-ui,sans-serif;cursor:pointer}`;
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.className = 'admbtn'; btn.type = 'button'; btn.innerHTML = '🔑 ADMIN'; document.body.appendChild(btn);
  const wrap = document.createElement('div'); wrap.className = 'admwrap'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); document.body.appendChild(wrap);
  const toast = document.createElement('div'); toast.className = 'admtoast'; document.body.appendChild(toast);
  let tt; const say = m => { toast.textContent = m; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 1800); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let lbPw = '';
  function renderLogin() {
    wrap.innerHTML = `<div class="admbox"><h2>${esc(title)} <small>ADMIN</small></h2><p>For the site owner only. Enter the admin password to unlock the admin powers on this device.</p>
      <form class="admform" autocomplete="off"><input type="password" placeholder="Admin password" aria-label="Admin password" autocomplete="current-password"><button type="submit">Unlock</button></form><p class="admmsg" aria-live="polite"></p>
      <button class="admclose" type="button" data-close>Close</button></div>`;
    const f = wrap.querySelector('form'), msg = wrap.querySelector('.admmsg');
    f.onsubmit = async e => { e.preventDefault(); const inp = f.querySelector('input'), pw = inp.value; if (!pw) return; msg.textContent = 'Checking…'; const ok = await login(pw); inp.value = '';
      if (ok) { try { localStorage.setItem('abs-admin', '1') } catch (x) {} say('Admin mode on'); render(); onChange(flags); } else msg.textContent = ok === null ? 'Could not reach the server.' : 'Wrong password.'; };
    setTimeout(() => f.querySelector('input').focus(), 30);
  }
  function render() {
    const groups = {}; actions.forEach((a, i) => { const g = a.group || 'Actions'; (groups[g] = groups[g] || []).push([a, i]); });
    wrap.innerHTML = `<div class="admbox"><h2>${esc(title)} <small>ADMIN</small></h2><p>Extra powers for the site owner. They apply right away and are remembered on this device. Shortcut: F2.</p>
      ${toggles.length ? '<h3>Powers</h3>' + toggles.map(t => `<label class="admrow"><span>${esc(t.label)}${t.desc ? `<small>${esc(t.desc)}</small>` : ''}</span><input type="checkbox" data-k="${t.k}" ${flags[t.k] ? 'checked' : ''}></label>`).join('') : ''}
      ${sliders.length ? '<h3>Tuning</h3>' + sliders.map(s => `<label class="admrow"><span>${esc(s.label)}</span><input type="range" data-s="${s.k}" min="${s.min}" max="${s.max}" step="${s.step}" value="${flags[s.k]}"><output>${flags[s.k]}×</output></label>`).join('') : ''}
      ${Object.entries(groups).map(([g, list]) => `<h3>${esc(g)}</h3><div class="admgrid">` + list.map(([a, i]) => `<button type="button" data-a="${i}">${esc(a.label)}</button>`).join('') + '</div>').join('')}
      ${boards.length ? `<h3>World leaderboards</h3><p>To clear a board, type the admin password here first (it is only sent to the server).</p><div class="admform"><input type="password" class="lbpw" placeholder="Admin password" aria-label="Admin password for leaderboards" value=""></div><div class="admlb" style="margin-top:10px">${boards.map((b, i) => `<span>${esc(b.label)}</span><button type="button" data-lb="${i}">Clear</button>`).join('')}</div>` : ''}
      <button class="admclose" type="button" data-close>Close</button></div>`;
  }
  wrap.addEventListener('change', e => { const c = e.target.closest('input[type=checkbox]'); if (!c) return; flags[c.dataset.k] = c.checked; save(); onChange(flags); });
  wrap.addEventListener('input', e => { const r = e.target.closest('input[type=range]'); if (!r) return; flags[r.dataset.s] = parseFloat(r.value); r.nextElementSibling.textContent = r.value + '×'; save(); onChange(flags); });
  wrap.addEventListener('click', e => {
    if (e.target === wrap || e.target.closest('[data-close]')) { close(); return; }
    const l = e.target.closest('[data-lb]');
    if (l) { const bd = boards[+l.dataset.lb], pw = (wrap.querySelector('.lbpw') || {}).value || lbPw; if (!pw) { say('Type the admin password first'); return; } lbPw = pw;
      if (!confirm('Clear the "' + bd.label + '" leaderboard for everyone?')) return;
      fetch(`${LB_API}?game=${encodeURIComponent(bd.game)}&board=${encodeURIComponent(bd.board)}`, { method: 'DELETE', headers: { 'x-admin-password': pw } }).then(r => say(r.ok ? bd.label + ' cleared' : r.status === 401 ? 'Wrong password' : 'Could not clear it')).catch(() => say('Could not reach the server'));
      return; }
    const b = e.target.closest('[data-a]'); if (!b) return; const m = actions[+b.dataset.a].run(); if (m) say(m); if (actions[+b.dataset.a].rerender) render();
  });
  function open() { if (!isAdmin()) { if (!login) return; renderLogin(); wrap.classList.add('on'); try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {} return; } render(); wrap.classList.add('on'); try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {} }
  function close() { wrap.classList.remove('on'); }
  ['keydown', 'keyup'].forEach(k => wrap.addEventListener(k, e => { if (e.code === 'Escape') { close(); } e.stopPropagation(); }));
  btn.onclick = open;
  addEventListener('keydown', e => { if (e.code === 'F2' && (isAdmin() || login)) { e.preventDefault(); wrap.classList.contains('on') ? close() : open(); } if (e.code === 'Escape' && wrap.classList.contains('on')) close(); });
  setInterval(() => btn.classList.toggle('on', isAdmin() && canShowButton() && !wrap.classList.contains('on')), 400);
  // a power is only active while admin mode is on
  const on = k => isAdmin() && !!flags[k];
  const val = k => isAdmin() ? flags[k] : 1;
  return { flags, on, val, open, close, say };
}
