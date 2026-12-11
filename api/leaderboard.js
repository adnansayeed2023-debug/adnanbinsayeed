// Online leaderboards for Adnan's games (ODYSSEY, VELOCITY, Velmora, SHIFT//CORE).
// GET  /api/leaderboard?game=velocity&board=tt_valley        -> { board, order, rows:[{n,s,at}] }
// POST /api/leaderboard {game, board, name, score}            -> { ok, rank, rows }
// DELETE /api/leaderboard?game=..&board=..  (header x-admin-password) clears a board.
// Stored in Vercel Blob as leaderboards/<game>.json (a local folder when LOCAL_STORE is set).
import crypto from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';

const LOCAL = process.env.LOCAL_STORE;
// order: 'asc' = lower is better (times), 'desc' = higher is better (scores). min/max reject impossible values.
export const BOARDS = {
  velocity: { tt_valley: ['asc', 25, 1800], tt_coast: ['asc', 25, 1800], night_run: ['asc', 30, 1800], stunt: ['desc', 0, 1e6] },
  odyssey: { run_eclipse: ['asc', 20, 36000], run_infinite: ['asc', 20, 36000], run_neon: ['asc', 20, 36000], run_abyss: ['asc', 20, 36000], run_chronos: ['asc', 20, 36000], run_core: ['asc', 20, 36000], run_total: ['asc', 120, 360000], gauntlet: ['desc', 0, 1e6] },
  velmora: { career: ['desc', 0, 1e8], endless: ['desc', 0, 1e8], timetrial: ['desc', 0, 1e8], traffic: ['desc', 0, 1e8], taxi: ['desc', 0, 1e8], park: ['desc', 0, 1e8], friend: ['desc', 0, 1e8], survival: ['desc', 0, 1e8], city: ['desc', 0, 1e8], storm: ['desc', 0, 1e8], drift: ['desc', 0, 1e8] },
  shiftcore: { mission: ['desc', 0, 1e8], waves: ['desc', 0, 1e8] }
};
const KEEP = 50;
const ALLOWED = [
  /^https:\/\/([a-z0-9-]+\.)?adnanbinsayeed\.site$/,
  /^https:\/\/(adnanbinsayeed|velmora|shiftcore)[a-z0-9-]*\.vercel\.app$/,
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/
];
const sha = s => crypto.createHash('sha256').update(String(s)).digest();
const recent = new Map(); // ip -> last post time (per warm instance; a light brake, not security)

export function cleanName(n) {
  const s = String(n || '').normalize('NFC').replace(/[^\p{L}\p{M}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16);
  return s.length >= 2 ? s : null;
}
async function load(game) {
  const file = `leaderboards/${game}.json`;
  if (LOCAL) { try { return JSON.parse(await fs.readFile(path.join(LOCAL, file), 'utf8')) } catch { return {} } }
  const { list } = await import('@vercel/blob');
  const { blobs } = await list({ prefix: file, limit: 5 });
  const b = blobs.find(x => x.pathname === file);
  if (!b) return {};
  const r = await fetch(b.url + '?v=' + new Date(b.uploadedAt).getTime(), { cache: 'no-store' });
  return r.ok ? r.json() : {};
}
async function save(game, data) {
  const file = `leaderboards/${game}.json`, body = JSON.stringify(data);
  if (LOCAL) { await fs.mkdir(path.join(LOCAL, 'leaderboards'), { recursive: true }); return fs.writeFile(path.join(LOCAL, file), body) }
  const { put } = await import('@vercel/blob');
  await put(file, body, { access: 'public', addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 60, contentType: 'application/json' });
}
const sortRows = (rows, order) => rows.sort((a, b) => order === 'asc' ? a.s - b.s || a.at - b.at : b.s - a.s || a.at - b.at);

export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (ALLOWED.some(r => r.test(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-admin-password');
  }
  if (req.method === 'OPTIONS') return res.status(204).end();
  const q = req.method === 'POST' ? (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}) : req.query || {};
  const game = String(q.game || ''), board = String(q.board || ''), cfg = BOARDS[game] && BOARDS[game][board];
  if (!cfg) return res.status(400).json({ error: 'unknown-board' });
  const [order, min, max] = cfg;
  try {
    if (req.method === 'GET') {
      const d = await load(game), rows = (d[board] || []).slice(0, 20);
      res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=30');
      return res.status(200).json({ board, order, rows });
    }
    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'DELETE') {
      const real = process.env.ADMIN_PASSWORD, pw = req.headers['x-admin-password'];
      if (!real || !pw || !crypto.timingSafeEqual(sha(pw), sha(real))) return res.status(401).json({ error: 'wrong-password' });
      const d = await load(game); d[board] = []; await save(game, d); return res.status(200).json({ ok: true });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    const name = cleanName(q.name), score = Math.round(Number(q.score) * 100) / 100;
    if (!name) return res.status(400).json({ error: 'name' });
    if (!Number.isFinite(score) || score < min || score > max) return res.status(400).json({ error: 'score' });
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x', now = Date.now();
    if (now - (recent.get(ip) || 0) < 4000) return res.status(429).json({ error: 'slow-down' });
    recent.set(ip, now); if (recent.size > 5000) recent.clear();
    const d = await load(game), rows = d[board] || [];
    // one row per name: keep the better score
    const i = rows.findIndex(r => r.n.toLowerCase() === name.toLowerCase());
    const better = i < 0 || (order === 'asc' ? score < rows[i].s : score > rows[i].s);
    if (better) { if (i >= 0) rows.splice(i, 1); rows.push({ n: name, s: score, at: now }) }
    d[board] = sortRows(rows, order).slice(0, KEEP);
    if (better) await save(game, d);
    const rank = d[board].findIndex(r => r.n.toLowerCase() === name.toLowerCase()) + 1;
    return res.status(200).json({ ok: true, improved: better, rank: rank || null, rows: d[board].slice(0, 20) });
  } catch (e) {
    return res.status(500).json({ error: 'store', detail: String(e && e.message || e).slice(0, 120) });
  }
}
