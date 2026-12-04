// Public: latest technology discoveries, gathered from science/tech news feeds and cached at the edge.
const ORIGINS = ['https://www.adnanbinsayeed.site', 'https://adnanbinsayeed.site', 'https://adnanbinsayeed.vercel.app', 'https://adnanbinsayeed.netlify.app'];
// Only sources whose full articles may be republished with credit: MIT News (CC BY-NC-ND 3.0) and NASA (public domain).
const FEEDS = [
  ['MIT News', 'https://news.mit.edu/rss/research', 'https://news.mit.edu', 'CC BY-NC-ND 3.0'],
  ['NASA', 'https://www.nasa.gov/technology/feed/', 'https://www.nasa.gov', 'Public domain'],
  ['NASA', 'https://www.nasa.gov/news-release/feed/', 'https://www.nasa.gov', 'Public domain'],
];
const decode = s => String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<\/?(a|em|strong|b|i|u|span|sup|sub|abbr|cite)\b[^>]*>/gi, '').replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&#8217;/g, '’').replace(/&#8216;/g, '‘').replace(/&#822[01];/g, '"').replace(/&#8211;/g, '–').replace(/&#8212;/g, '—').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const ent = u => String(u || '').replace(/&#0?38;|&amp;/g, '&');
const tag = (x, t) => { const m = x.match(new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>', 'i')); return m ? m[1] : '' };
function blocks(html, base) {
  const out = [];
  for (const m of String(html || '').replace(/<!\[CDATA\[|\]\]>/g, '').matchAll(/<(p|h2|h3|h4|blockquote|li)\b[^>]*>([\s\S]*?)<\/\1>|<img\b[^>]*>/gi)) {
    if (m[0][1].toLowerCase() === 'i' && /^<img/i.test(m[0])) {
      let src = ent((m[0].match(/\ssrc="([^"]+)"/i) || [])[1]); if (src.startsWith('/')) src = base + src;
      if (/^https:\/\//.test(src) && !/(pixel|spacer|1x1)/i.test(src)) out.push({ t: 'img', src, cap: decode((m[0].match(/\salt="([^"]*)"/i) || [])[1]).slice(0, 200) });
      continue;
    }
    for (const im of m[2].matchAll(/<img\b[^>]*>/gi)) { let src = ent((im[0].match(/\ssrc="([^"]+)"/i) || [])[1]); if (src.startsWith('/')) src = base + src; if (/^https:\/\//.test(src)) out.push({ t: 'img', src, cap: decode((im[0].match(/\salt="([^"]*)"/i) || [])[1]).slice(0, 200) }) }
    const x = decode(m[2]); if (/^(To view this video please enable JavaScript|-end-$|Share$)/i.test(x)) continue; const kind = m[1].toLowerCase(); if (x.length < 2 || (kind === 'li' && x.length < 40) || (kind === 'p' && x.length < 25 && !out.some(b => b.t === 'p'))) continue;
    out.push({ t: /^h/i.test(m[1]) ? 'h' : m[1].toLowerCase() === 'blockquote' ? 'q' : m[1].toLowerCase() === 'li' ? 'li' : 'p', x: x.slice(0, 2000) });
    if (out.length > 60) break;
    if (out[out.length - 1].t === 'h' && /^(Share|Details|Related Terms|Explore More|You may also|Discover More|Keep Exploring|Related Stories)/i.test(out[out.length - 1].x)) { out.pop(); break }
  }
  return out;
}
function parse(xml, source, base, lic) {
  const out = [];
  for (const m of xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)) {
    const x = m[0], title = decode(tag(x, 'title')), link = decode(tag(x, 'link')) || (x.match(/<guid[^>]*>(https?:[^<]+)<\/guid>/i) || [])[1];
    if (!title || !/^https?:/.test(link || '')) continue;
    const img = ent((x.match(/<media:(?:content|thumbnail)[^>]+url="([^"]+)"/i) || x.match(/<enclosure[^>]+url="([^"]+\.(?:jpe?g|png|webp)[^"]*)"/i) || x.match(/<img[^>]+src="([^"]+)"/i) || [])[1]);
    let sum = decode(tag(x, 'description')); if (sum.length > 220) sum = sum.slice(0, 217).replace(/\s+\S*$/, '') + '…';
    const d = Date.parse(decode(tag(x, 'pubDate')) || decode(tag(x, 'dc:date')));
    const body = blocks(tag(x, 'content:encoded'), base); const firstImg = (body.find(b => b.t === 'img') || {}).src || '';
    if (body.filter(b => b.t === 'p').length < 2) continue;
    out.push({ title: title.slice(0, 180), link, sum, img: /^https:/.test(img) ? img : firstImg, date: isNaN(d) ? 0 : d, source, lic, body });
  }
  return out;
}
export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (ORIGINS.includes(origin) || /^http:\/\/localhost(:\d+)?$/.test(origin)) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin') }
  const STAT = [];
  const got = await Promise.all(FEEDS.map(async ([src, url, base, lic]) => {
    try { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000); const r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AdnanBinSayeedSite/1.0; +https://www.adnanbinsayeed.site)', 'Accept': 'application/rss+xml, application/xml, text/xml, */*' } }); clearTimeout(t); if (!r.ok) { STAT.push(src + ':' + r.status); return [] } const its = parse(await r.text(), src, base, lic); STAT.push(src + ':' + its.length); return its } catch (e) { STAT.push(src + ':err ' + (e.name || '')); return [] }
  }));
  const seen = new Set(), items = got.flat().filter(i => { const k = i.title.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true })
    .sort((a, b) => b.date - a.date);
  const multi = new Set(items.map(i => i.source)).size > 1, per = {}; const mixed = items.filter(i => !multi || (per[i.source] = (per[i.source] || 0) + 1) <= 7).slice(0, 12);
  for (const i of mixed) i.site = new URL(i.link).hostname.replace(/^www\./, '');
  res.setHeader('Cache-Control', mixed.length ? 's-maxage=21600, stale-while-revalidate=86400' : 's-maxage=300');
  res.status(200).json({ updated: Date.now(), items: mixed, feeds: STAT });
}
