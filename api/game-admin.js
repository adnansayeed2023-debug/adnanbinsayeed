// Admin check for the game sites (Velmora and SHIFT//CORE live on their own domains).
// Only answers "is this the admin password?" and only to the game origins.
import crypto from 'node:crypto';

const sha = s => crypto.createHash('sha256').update(String(s)).digest();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ALLOWED = [
  /^https:\/\/([a-z0-9-]+\.)?adnanbinsayeed\.site$/,
  /^https:\/\/(velmora|shiftcore)[a-z0-9-]*\.vercel\.app$/,
  /^http:\/\/localhost(:\d+)?$/
];

export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (ALLOWED.some(r => r.test(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-admin-password');
    res.setHeader('Access-Control-Max-Age', '600');
  }
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const real = process.env.ADMIN_PASSWORD, pw = req.headers['x-admin-password'];
  if (!real) return res.status(500).json({ error: 'no-password-set' });
  if (!pw || !crypto.timingSafeEqual(sha(pw), sha(real))) { await sleep(900); return res.status(401).json({ error: 'wrong-password' }) }
  return res.status(200).json({ ok: true });
}
