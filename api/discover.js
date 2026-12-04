// Public: latest technology discoveries, gathered from science/tech news feeds and cached at the edge.
const ORIGINS = ['https://www.adnanbinsayeed.site', 'https://adnanbinsayeed.site', 'https://adnanbinsayeed.vercel.app', 'https://adnanbinsayeed.netlify.app'];
const FEEDS = [
  ['ScienceDaily', 'https://www.sciencedaily.com/rss/top/technology.xml'],
  ['ScienceDaily', 'https://www.sciencedaily.com/rss/computers_math/artificial_intelligence.xml'],
  ['MIT News', 'https://news.mit.edu/rss/topic/engineering'],
  ['NASA', 'https://www.nasa.gov/technology/feed/'],
];
const decode = s => String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&#8217;/g, '’').replace(/&#8216;/g, '‘').replace(/&#822[01];/g, '"').replace(/&#8211;/g, '–').replace(/&#8212;/g, '—').replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (x, t) => { const m = x.match(new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>', 'i')); return m ? m[1] : '' };
function parse(xml, source) {
  const out = [];
  for (const m of xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)) {
    const x = m[0], title = decode(tag(x, 'title')), link = decode(tag(x, 'link')) || (x.match(/<guid[^>]*>(https?:[^<]+)<\/guid>/i) || [])[1];
    if (!title || !/^https?:/.test(link || '')) continue;
    const img = (x.match(/<media:(?:content|thumbnail)[^>]+url="([^"]+)"/i) || x.match(/<enclosure[^>]+url="([^"]+\.(?:jpe?g|png|webp)[^"]*)"/i) || x.match(/<img[^>]+src="([^"]+)"/i) || [])[1] || '';
    let sum = decode(tag(x, 'description')); if (sum.length > 220) sum = sum.slice(0, 217).replace(/\s+\S*$/, '') + '…';
    const d = Date.parse(decode(tag(x, 'pubDate')) || decode(tag(x, 'dc:date')));
    out.push({ title: title.slice(0, 180), link, sum, img: /^https:/.test(img) ? img : '', date: isNaN(d) ? 0 : d, source });
  }
  return out;
}
export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (ORIGINS.includes(origin) || /^http:\/\/localhost(:\d+)?$/.test(origin)) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin') }
  const got = await Promise.all(FEEDS.map(async ([src, url]) => {
    try { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000); const r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'adnanbinsayeed.site discoveries (+https://www.adnanbinsayeed.site)' } }); clearTimeout(t); return r.ok ? parse(await r.text(), src) : [] } catch (e) { return [] }
  }));
  const seen = new Set(), items = got.flat().filter(i => { const k = i.title.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true })
    .sort((a, b) => b.date - a.date).slice(0, 12);
  res.setHeader('Cache-Control', items.length ? 's-maxage=21600, stale-while-revalidate=86400' : 's-maxage=300');
  res.status(200).json({ updated: Date.now(), items });
}
