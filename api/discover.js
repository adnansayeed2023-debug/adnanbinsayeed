// Public: latest technology discoveries, gathered from science/tech news feeds and cached at the edge.
const ORIGINS = ['https://www.adnanbinsayeed.site', 'https://adnanbinsayeed.site', 'https://adnanbinsayeed.vercel.app', 'https://adnanbinsayeed.netlify.app'];
// Only sources whose full articles may be republished with credit:
// US government science agencies (public domain), The Conversation (CC BY-ND 4.0), MIT News (CC BY-NC-ND 3.0).
// [name, feed, site base, licence, topic]
const FEEDS = [
  ['The Conversation', 'https://theconversation.com/global/topics/artificial-intelligence-ai-90/articles.atom', 'https://theconversation.com', 'CC BY-ND 4.0', 'ai'],
  ['The Conversation', 'https://theconversation.com/global/technology/articles.atom', 'https://theconversation.com', 'CC BY-ND 4.0', 'tech'],
  ['The Conversation', 'https://theconversation.com/global/environment/articles.atom', 'https://theconversation.com', 'CC BY-ND 4.0', 'climate'],
  ['The Conversation', 'https://theconversation.com/global/health/articles.atom', 'https://theconversation.com', 'CC BY-ND 4.0', 'health'],
  ['NIST', 'https://www.nist.gov/news-events/news/rss.xml', 'https://www.nist.gov', 'Public domain', 'tech'],
  ['NSF', 'https://www.nsf.gov/rss/rss_www_news.xml', 'https://www.nsf.gov', 'Public domain', 'science'],
  ['NIH', 'https://www.nih.gov/news-releases/feed.xml', 'https://www.nih.gov', 'Public domain', 'health'],
  ['NOAA', 'https://www.noaa.gov/news-release/rss.xml', 'https://www.noaa.gov', 'Public domain', 'climate'],
  ['MIT News', 'https://news.mit.edu/rss/research', 'https://news.mit.edu', 'CC BY-NC-ND 3.0', 'science'],
  ['NASA Earth Observatory', 'https://earthobservatory.nasa.gov/feeds/earth-observatory.rss', 'https://earthobservatory.nasa.gov', 'Public domain', 'earth'],
  ['Wikinews', 'https://en.wikinews.org/w/index.php?title=Special:NewsFeed&feed=atom&categories=Science_and_technology&count=15', 'https://en.wikinews.org', 'CC BY 2.5', 'science'],
  ['NASA', 'https://www.nasa.gov/technology/feed/', 'https://www.nasa.gov', 'Public domain', 'space'],
  ['NASA', 'https://www.nasa.gov/news-release/feed/', 'https://www.nasa.gov', 'Public domain', 'space'],
];
const AIRX = /\b(AI|artificial intelligence|machine learning|neural|robot|chatbot|LLM|algorithm|quantum|computer|chip|semiconductor)\b/i;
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
function parse(xml, source, base, lic, topic) {
  const out = [];
  for (const m of xml.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi)) {
    const x = m[0], title = decode(tag(x, 'title'));
    const link = (x.match(/<link[^>]+rel="alternate"[^>]+href="([^"]+)"/i) || x.match(/<link[^>]+href="([^"]+)"/i) || [])[1] || decode(tag(x, 'link')) || (x.match(/<guid[^>]*>(https?:[^<]+)<\/guid>/i) || [])[1];
    if (!title || !/^https?:/.test(link || '')) continue;
    const img = ent((x.match(/<media:(?:content|thumbnail)[^>]+url="([^"]+)"/i) || x.match(/<enclosure[^>]+url="([^"]+\.(?:jpe?g|png|webp)[^"]*)"/i) || x.match(/<img[^>]+src="([^"]+)"/i) || [])[1]);
    const rawDesc = tag(x, 'description') || tag(x, 'summary');
    let sum = decode(rawDesc); if (sum.length > 220) sum = sum.slice(0, 217).replace(/\s+\S*$/, '') + '…';
    const d = Date.parse(decode(tag(x, 'pubDate')) || decode(tag(x, 'dc:date')) || decode(tag(x, 'published')) || decode(tag(x, 'updated')));
    const html = tag(x, 'content:encoded') || tag(x, 'content') || rawDesc;
    const body = blocks(html.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'), base); const firstImg = (body.find(b => b.t === 'img') || {}).src || '';
    const t2 = topic === 'tech' && AIRX.test(title + ' ' + sum) ? 'ai' : topic;
    out.push({ title: title.slice(0, 180), link: ent(link), sum, img: /^https:/.test(img) ? img : firstImg, date: isNaN(d) ? 0 : d, source, lic, topic: t2, body });
  }
  return out;
}
// a feed that only gives summaries: read the article page itself and keep its paragraphs and figures
async function fill(it, base) {
  if (it.body.filter(b => b.t === 'p').length >= 2) return it;
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch(it.link, { signal: ctl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AdnanBinSayeedSite/1.0; +https://www.adnanbinsayeed.site)' } }); clearTimeout(t);
    if (!r.ok) { it.why = 'page ' + r.status; return null }
    let h = await r.text();
    const clean = x => x.replace(/<(nav|footer|header|aside|script|style|form)\b[\s\S]*?<\/\1>/gi, '');
    let body = [];
    for (const re of [/<article\b[\s\S]*?<\/article>/i, /<main\b[\s\S]*?<\/main>/i, /<div[^>]+class="[^"]*(?:text-with-summary|field--name-body|article-body|content-body)[^"]*"[\s\S]*$/i]) {
      const m = h.match(re); if (!m) continue; body = blocks(clean(m[0]), base); if (body.filter(b => b.t === 'p').length >= 2) { h = m[0]; break }
    }
    if (body.filter(b => b.t === 'p').length < 2) return null;
    it.body = body; if (!it.img) it.img = (body.find(b => b.t === 'img') || {}).src || (h.match(/<meta property="og:image" content="([^"]+)"/i) || [])[1] || '';
    return it;
  } catch (e) { return null }
}
export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  if (ORIGINS.includes(origin) || /^http:\/\/localhost(:\d+)?$/.test(origin)) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin') }
  const STAT = [];
  const got = await Promise.all(FEEDS.map(async ([src, url, base, lic, topic]) => {
    try { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000); const r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AdnanBinSayeedSite/1.0; +https://www.adnanbinsayeed.site)', 'Accept': 'application/rss+xml, application/xml, text/xml, */*' } }); clearTimeout(t); if (!r.ok) { STAT.push(src + ':' + r.status); return [] } let its = parse(await r.text(), src, base, lic, topic).sort((a, b) => b.date - a.date).slice(0, 5); const n0 = its.length, why = []; its = (await Promise.all(its.map(async i => { const o = await fill(i, base); if (!o) why.push(i.why || 'short'); return o }))).filter(Boolean); STAT.push(src + '/' + topic + ':' + its.length + (its.length < n0 ? ' of ' + n0 + ' [' + [...new Set(why)].join(',') + ']' : '')); return its } catch (e) { STAT.push(src + ':err ' + (e.name || '')); return [] }
  }));
  const seen = new Set(), items = got.flat().filter(i => { const k = i.title.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true })
    .sort((a, b) => b.date - a.date);
  // balance the topics: take the newest story of each topic in turn, at most 3 per source and topic, 24 in all
  const byT = {}; for (const i of items) { const k = i.topic + '|' + i.source; (byT[i.topic] = byT[i.topic] || []).push(i) }
  const cnt = {}, mixed = [], order = ['ai', 'science', 'space', 'health', 'tech', 'energy', 'earth', 'climate'].filter(t => byT[t]);
  for (let round = 0; mixed.length < 30 && round < 12; round++) for (const t of order) { const q = byT[t]; while (q.length) { const i = q.shift(), k = t + '|' + i.source; if ((cnt[k] = (cnt[k] || 0) + 1) <= 3) { mixed.push(i); break } } }
  for (const i of mixed) i.site = new URL(i.link).hostname.replace(/^www\./, '');
  res.setHeader('Cache-Control', mixed.length ? 's-maxage=21600, stale-while-revalidate=86400' : 's-maxage=300');
  res.status(200).json({ updated: Date.now(), items: mixed, feeds: STAT });
}
