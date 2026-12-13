// Public: Adnan's public GitHub repositories and latest public activity.
// Uses GitHub's official REST API. Responses are cached at Vercel's edge for an hour,
// so visitors never hit GitHub's rate limit. An optional GITHUB_TOKEN env var raises the
// limit; it stays on the server and is never sent to the browser.
const USER = 'adnansayeed2023-debug';
const GH = 'https://api.github.com';

async function gh(path) {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'adnanbinsayeed.site', 'X-GitHub-Api-Version': '2022-11-28' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;
  const r = await fetch(GH + path, { headers, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('github ' + r.status);
  return r.json();
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'method' });
  try {
    const [repos, events] = await Promise.all([
      gh(`/users/${USER}/repos?sort=pushed&per_page=30&type=owner`),
      gh(`/users/${USER}/events/public?per_page=30`).catch(() => [])
    ]);
    const list = (Array.isArray(repos) ? repos : [])
      .filter(r => !r.fork && !r.private)
      .map(r => ({
        name: r.name, desc: r.description || '', lang: r.language || '', url: r.html_url,
        home: r.homepage || '', stars: r.stargazers_count || 0, pushed: r.pushed_at
      }));
    const push = (Array.isArray(events) ? events : []).find(e => e.type === 'PushEvent');
    const last = push ? {
      repo: push.repo && push.repo.name ? push.repo.name.split('/')[1] : '',
      at: push.created_at,
      msg: (((push.payload || {}).commits || []).slice(-1)[0] || {}).message || ''
    } : null;
    if (last) last.msg = String(last.msg).split('\n')[0].slice(0, 140);
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json({ user: USER, repos: list, last });
  } catch (e) {
    res.setHeader('Cache-Control', 'public, s-maxage=120');
    return res.status(502).json({ error: 'unavailable' });
  }
}
