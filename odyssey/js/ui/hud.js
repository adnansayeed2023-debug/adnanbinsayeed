// Minimal futuristic HUD built with DOM (sharp text at any resolution, cheap to update).
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class HUD {
  constructor() {
    const el = this.el = document.createElement('div'); el.className = 'hud'; el.id = 'hud';
    el.innerHTML = `
      <div class="h-tl"><div class="h-world"><i id="hWorldDot"></i><b id="hWorld"></b></div><div class="h-obj" id="hObj"></div></div>
      <div class="h-tr"><div class="h-count" id="hCount"></div><button class="hudbtn" id="hPause" aria-label="Pause">❚❚</button></div>
      <div class="h-bl">
        <div class="bar hp"><span id="hHp"></span></div>
        <div class="bar en"><span id="hEn"></span></div>
      </div>
      <div class="h-br" id="hAb"></div>
      <div class="h-prompt" id="hPrompt"></div>
      <div class="h-boss" id="hBoss"><b id="hBossName"></b><div class="bbar"><span id="hBossBar"></span></div><small id="hBossPhase"></small></div>
      <div class="h-toasts" id="hToasts"></div>
      <div class="h-story" id="hStory"><small id="hStoryK"></small><h3 id="hStoryT"></h3><p id="hStoryP"></p></div>
      <div class="h-flash" id="hFlash"></div>
      <div class="h-fps" id="hFps"></div>
      <div class="h-reticle" id="hRet"></div>`;
    document.body.appendChild(el);
    this.last = {};
  }
  show(on) { this.el.classList.toggle('show', on); }
  set(id, html) { if (this.last[id] !== html) { this.last[id] = html; $(id).innerHTML = html; } }
  setWorld(name, color) { this.set('hWorld', esc(name)); $('hWorldDot').style.background = color; }
  objective(t) { this.set('hObj', t ? '<span>OBJECTIVE</span>' + esc(t) : ''); }
  bars(hp, en, showHp) {
    $('hHp').style.width = hp + '%'; $('hEn').style.width = en + '%';
    $('hHp').parentNode.style.display = showHp ? '' : 'none';
  }
  abilities(list, cur, cd, energy) {
    if (!list.length) { this.set('hAb', ''); return; }
    const a = list[cur];
    const ready = cd <= 0 && energy >= a.cost;
    const html = `<div class="ab ${ready ? 'ok' : ''}"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" class="trk"/><circle cx="22" cy="22" r="20" class="cd" style="stroke-dashoffset:${(125.7 * Math.min(1, Math.max(0, cd))).toFixed(1)}"/></svg><span>${a.icon}</span></div>
      <div class="abi"><b>${esc(a.name)}</b><small>${a.cost} energy · ${list.length > 1 ? (matchMedia('(pointer:coarse)').matches ? '⟳ to switch' : 'Q use · R switch') : (matchMedia('(pointer:coarse)').matches ? 'tap to use' : 'Q to use')}</small></div>`;
    this.set('hAb', html);
  }
  counters(items) { this.set('hCount', items.map(i => `<span title="${esc(i.label)}"><i style="color:${i.color}">${i.icon}</i>${i.n}${i.total != null ? `<em>/${i.total}</em>` : ''}</span>`).join('')); }
  prompt(t) { this.set('hPrompt', t ? `<kbd>${matchMedia('(pointer:coarse)').matches ? 'E' : 'E'}</kbd>${esc(t)}` : ''); $('hPrompt').classList.toggle('on', !!t); }
  toast(t, kind = '') {
    const box = $('hToasts'); while (box.children.length > 2) box.firstChild.remove();
    const d = document.createElement('div'); d.className = 'toast ' + kind; d.innerHTML = t; $('hToasts').appendChild(d);
    requestAnimationFrame(() => d.classList.add('on'));
    setTimeout(() => { d.classList.remove('on'); setTimeout(() => d.remove(), 400); }, 3200);
  }
  flash(kind) { const f = $('hFlash'); f.className = 'h-flash ' + kind; void f.offsetWidth; f.classList.add('go'); }
  story(kicker, title, text, sec = 7) {
    $('hStoryK').textContent = kicker; $('hStoryT').textContent = title; $('hStoryP').textContent = text;
    const s = $('hStory'); s.classList.add('on'); clearTimeout(this.st); this.st = setTimeout(() => s.classList.remove('on'), sec * 1000);
  }
  boss(name, frac, phase) {
    const b = $('hBoss'); if (name == null) { b.classList.remove('on'); return; }
    b.classList.add('on'); this.set('hBossName', esc(name)); $('hBossBar').style.width = (frac * 100).toFixed(1) + '%'; this.set('hBossPhase', esc(phase || ''));
  }
  fps(t) { this.set('hFps', t || ''); }
}
