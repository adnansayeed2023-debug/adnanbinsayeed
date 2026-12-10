// Admin panel for the site owner (shared design for Adnan's games).
// The game only shows it after the admin password was checked by the server.
// Powers are saved on this device. Press F2 (or tap the 🔑 button) to open.
export function adminPanel({ key, title, accent = '#e2b85c', toggles = [], sliders = [], actions = [], isAdmin, canShowButton = () => true, onChange = () => {} }) {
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
  .admtoast.on{opacity:1}`;
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.className = 'admbtn'; btn.type = 'button'; btn.innerHTML = '🔑 ADMIN'; document.body.appendChild(btn);
  const wrap = document.createElement('div'); wrap.className = 'admwrap'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); document.body.appendChild(wrap);
  const toast = document.createElement('div'); toast.className = 'admtoast'; document.body.appendChild(toast);
  let tt; const say = m => { toast.textContent = m; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 1800); };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function render() {
    wrap.innerHTML = `<div class="admbox"><h2>${esc(title)} <small>ADMIN</small></h2><p>Extra powers for the site owner. They apply right away and are remembered on this device. Shortcut: F2.</p>
      ${toggles.length ? '<h3>Powers</h3>' + toggles.map(t => `<label class="admrow"><span>${esc(t.label)}${t.desc ? `<small>${esc(t.desc)}</small>` : ''}</span><input type="checkbox" data-k="${t.k}" ${flags[t.k] ? 'checked' : ''}></label>`).join('') : ''}
      ${sliders.length ? '<h3>Tuning</h3>' + sliders.map(s => `<label class="admrow"><span>${esc(s.label)}</span><input type="range" data-s="${s.k}" min="${s.min}" max="${s.max}" step="${s.step}" value="${flags[s.k]}"><output>${flags[s.k]}×</output></label>`).join('') : ''}
      ${actions.length ? '<h3>Actions</h3><div class="admgrid">' + actions.map((a, i) => `<button type="button" data-a="${i}">${esc(a.label)}</button>`).join('') + '</div>' : ''}
      <button class="admclose" type="button" data-close>Close</button></div>`;
  }
  wrap.addEventListener('change', e => { const c = e.target.closest('input[type=checkbox]'); if (!c) return; flags[c.dataset.k] = c.checked; save(); onChange(flags); });
  wrap.addEventListener('input', e => { const r = e.target.closest('input[type=range]'); if (!r) return; flags[r.dataset.s] = parseFloat(r.value); r.nextElementSibling.textContent = r.value + '×'; save(); onChange(flags); });
  wrap.addEventListener('click', e => {
    if (e.target === wrap || e.target.closest('[data-close]')) { close(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return; const m = actions[+b.dataset.a].run(); if (m) say(m);
  });
  function open() { if (!isAdmin()) return; render(); wrap.classList.add('on'); try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {} }
  function close() { wrap.classList.remove('on'); }
  btn.onclick = open;
  addEventListener('keydown', e => { if (e.code === 'F2' && isAdmin()) { e.preventDefault(); wrap.classList.contains('on') ? close() : open(); } if (e.code === 'Escape' && wrap.classList.contains('on')) close(); });
  setInterval(() => btn.classList.toggle('on', isAdmin() && canShowButton() && !wrap.classList.contains('on')), 400);
  // a power is only active while admin mode is on
  const on = k => isAdmin() && !!flags[k];
  const val = k => isAdmin() ? flags[k] : 1;
  return { flags, on, val, open, close, say };
}
