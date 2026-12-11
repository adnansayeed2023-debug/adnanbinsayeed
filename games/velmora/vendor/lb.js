// Shared online leaderboard panel for Adnan's games.
// import { LB } from '/vendor/lb.js';
// LB.open({ game:'velocity', board:'tt_valley', title:'Valley Sprint', fmt:'time', score: 83.4 });
// fmt: 'time' (seconds, lower is better) or 'int' (points). If score is given, the player can post it.
const host = location.hostname;
const SAME = /^(www\.)?adnanbinsayeed\.site$/.test(host) || /^adnanbinsayeed[a-z0-9-]*\.vercel\.app$/.test(host) || /^(localhost|127\.0\.0\.1)$/.test(host);
const API = (SAME ? '' : 'https://www.adnanbinsayeed.site') + '/api/leaderboard';
const lang = () => { try { const l = localStorage.getItem('abs-lang'); return l === 'bn' ? 'bn' : 'en' } catch (e) { return 'en' } };
const TX = {
  en: { title: 'Leaderboard', world: 'World ranking', you: 'Your result', name: 'Your name (2–16 letters)', post: 'Post my score', posted: 'Posted! You are #%', kept: 'Your earlier result is better, it stays.', none: 'No scores yet. Be the first!', load: 'Loading…', off: 'The leaderboard can’t be reached right now. Try again later.', admin: 'Admin runs are not ranked.', close: 'Close', bad: 'Please type a name with 2–16 letters.', slow: 'Wait a few seconds, then try again.', score: 'This result can\u2019t be ranked.' },
  bn: { title: 'লিডারবোর্ড', world: 'বিশ্ব র‍্যাংকিং', you: 'তোমার ফল', name: 'তোমার নাম (২–১৬ অক্ষর)', post: 'স্কোর জমা দাও', posted: 'জমা হয়েছে! তুমি #% নম্বরে', kept: 'তোমার আগের ফল ভালো, সেটাই থাকছে।', none: 'এখনো কোনো স্কোর নেই। প্রথম হও!', load: 'লোড হচ্ছে…', off: 'এখন লিডারবোর্ডে যাওয়া যাচ্ছে না। পরে আবার চেষ্টা করো।', admin: 'অ্যাডমিন খেলা র‍্যাংকিংয়ে যায় না।', close: 'বন্ধ', bad: '২–১৬ অক্ষরের একটা নাম লেখো।', slow: 'কয়েক সেকেন্ড অপেক্ষা করে আবার চেষ্টা করো।', score: 'এই ফলটি র‍্যাংকিংয়ে যোগ করা যাবে না।' }
};
const fmtV = (v, f) => f === 'time' ? `${Math.floor(v / 60)}:${(v % 60).toFixed(2).padStart(5, '0')}` : Math.round(v).toLocaleString();
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let css = false;
function style() {
  if (css) return; css = true;
  const s = document.createElement('style');
  s.textContent = `.lbx{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:16px;background:rgba(3,8,23,.72);backdrop-filter:blur(6px);font:400 15px/1.5 system-ui,-apple-system,"Segoe UI","Hind Siliguri",sans-serif;color:#EAF2FF}
.lbx .p{width:min(460px,100%);max-height:calc(100dvh - 32px);overflow:auto;padding:22px;border-radius:20px;background:linear-gradient(180deg,#0D1B3D,#071129);border:1px solid rgba(125,211,252,.25);box-shadow:0 30px 80px rgba(0,0,0,.6)}
.lbx h3{margin:0;font-size:20px}.lbx .sub{margin:2px 0 14px;color:#8DA9D6;font-size:13px;letter-spacing:.08em;text-transform:uppercase}
.lbx ol{list-style:none;margin:0;padding:0;display:grid;gap:4px}.lbx li{display:grid;grid-template-columns:34px 1fr auto;gap:8px;align-items:center;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,.04)}
.lbx li b{font-variant-numeric:tabular-nums}.lbx li i{font-style:normal;color:#7DD3FC;font-weight:700}.lbx li.me{background:rgba(56,189,248,.18);outline:1px solid rgba(125,211,252,.5)}
.lbx li:nth-child(1) i{color:#FFD54A}.lbx li:nth-child(2) i{color:#D7DEE8}.lbx li:nth-child(3) i{color:#E8A66B}
.lbx .you{margin:16px 0 0;padding:14px;border-radius:14px;background:rgba(56,189,248,.1);border:1px solid rgba(125,211,252,.25)}
.lbx .you b{font-size:22px}.lbx input{width:100%;margin:10px 0 8px;padding:11px 12px;border-radius:10px;border:1px solid rgba(125,211,252,.35);background:#050E24;color:#fff;font:inherit}
.lbx button{font:inherit;cursor:pointer;border:0;border-radius:999px;padding:10px 18px;font-weight:700}
.lbx .go{background:linear-gradient(135deg,#38BDF8,#E0F2FE);color:#031030}.lbx .x{margin-top:14px;width:100%;background:rgba(255,255,255,.08);color:#EAF2FF}
.lbx .m{min-height:1.3em;margin:6px 0 0;font-size:13.5px;color:#BAE6FD}.lbx .e{color:#8DA9D6;padding:10px 0}`;
  document.head.appendChild(s);
}
const isAdmin = () => { try { return localStorage.getItem('abs-admin') === '1' } catch (e) { return false } };
export const LB = {
  async top(game, board) {
    const r = await fetch(`${API}?game=${encodeURIComponent(game)}&board=${encodeURIComponent(board)}`);
    if (!r.ok) throw new Error('lb ' + r.status);
    return r.json();
  },
  async submit(game, board, name, score) {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ game, board, name, score }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || 'lb'), { code: j.error || r.status });
    return j;
  },
  open({ game, board, title, fmt = 'int', score = null, onClose } = {}) {
    style(); const T = TX[lang()];
    let myName = ''; try { myName = localStorage.getItem('abs-lb-name') || '' } catch (e) {}
    const el = document.createElement('div'); el.className = 'lbx'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', T.title);
    el.innerHTML = `<div class="p"><h3>🏆 ${esc(title || T.title)}</h3><div class="sub">${T.world}</div><div class="list"><p class="e">${T.load}</p></div>
      ${score != null ? `<div class="you"><div>${T.you}: <b>${fmtV(score, fmt)}</b></div>${isAdmin() ? `<p class="m">${T.admin}</p>` : `<input maxlength="16" placeholder="${T.name}" value="${esc(myName)}" aria-label="${T.name}"><button class="go" type="button">${T.post}</button><p class="m" aria-live="polite"></p>`}</div>` : ''}
      <button class="x" type="button">${T.close}</button></div>`;
    const stop = e => e.stopPropagation();
    ['keydown', 'keyup', 'pointerdown', 'touchstart', 'wheel'].forEach(k => el.addEventListener(k, stop));
    document.body.appendChild(el);
    if (document.pointerLockElement) try { document.exitPointerLock() } catch (e) {}
    const list = el.querySelector('.list');
    const draw = (rows, me) => { list.innerHTML = rows.length ? `<ol>${rows.map((r, i) => `<li class="${me && r.n.toLowerCase() === me.toLowerCase() ? 'me' : ''}"><i>#${i + 1}</i><span>${esc(r.n)}</span><b>${fmtV(r.s, fmt)}</b></li>`).join('')}</ol>` : `<p class="e">${T.none}</p>` };
    LB.top(game, board).then(d => draw(d.rows || [], myName)).catch(() => { list.innerHTML = `<p class="e">${T.off}</p>` });
    const close = () => { el.remove(); document.removeEventListener('keydown', onKey, true); onClose && onClose() };
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close() } };
    document.addEventListener('keydown', onKey, true);
    el.querySelector('.x').onclick = close;
    el.addEventListener('click', e => { if (e.target === el) close() });
    const go = el.querySelector('.go');
    if (go) go.onclick = async () => {
      const inp = el.querySelector('input'), msg = el.querySelector('.m'), name = inp.value.trim();
      if (name.length < 2) { msg.textContent = T.bad; return }
      go.disabled = true; msg.textContent = '…';
      try { localStorage.setItem('abs-lb-name', name) } catch (e) {}
      try { const j = await LB.submit(game, board, name, score); draw(j.rows || [], name); msg.textContent = j.improved ? T.posted.replace('%', j.rank) : T.kept }
      catch (e) { msg.textContent = e.code === 'slow-down' ? T.slow : e.code === 'name' ? T.bad : e.code === 'score' ? T.score : T.off; go.disabled = false }
    };
    setTimeout(() => (el.querySelector('input') || el.querySelector('.x')).focus(), 50);
    return close;
  }
};
