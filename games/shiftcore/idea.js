// Idea builder: turns a player's written idea (Bangla or English) into a design.
// It reads keywords (colours, parts, finish, shape, size, name). No data leaves the page.
const C = [
  [['dark red', 'maroon', 'burgundy', 'মেরুন', 'গাঢ় লাল'], '#7A1022', 'মেরুন'],
  [['light blue', 'sky blue', 'sky', 'baby blue', 'আকাশি', 'হালকা নীল'], '#5BB6E8', 'আকাশি'],
  [['navy', 'dark blue', 'গাঢ় নীল'], '#14284B', 'গাঢ় নীল'],
  [['neon green', 'lime', 'লাইম'], '#9BE36A', 'লাইম'],
  [['dark green', 'forest green', 'গাঢ় সবুজ'], '#1E5A3A', 'গাঢ় সবুজ'],
  [['red', 'crimson', 'লাল'], '#C8102E', 'লাল'],
  [['blue', 'নীল'], '#1F5FBF', 'নীল'],
  [['green', 'সবুজ'], '#2E8B57', 'সবুজ'],
  [['yellow', 'হলুদ'], '#F2C230', 'হলুদ'],
  [['orange', 'কমলা'], '#F07A1A', 'কমলা'],
  [['purple', 'violet', 'বেগুনি', 'বেগুনী'], '#6A3FD0', 'বেগুনি'],
  [['pink', 'গোলাপি', 'গোলাপী'], '#FF4FA0', 'গোলাপি'],
  [['black', 'কালো'], '#121417', 'কালো'],
  [['white', 'সাদা'], '#F2F2EE', 'সাদা'],
  [['silver', 'রুপালি', 'রূপালি', 'রুপালী'], '#C3C8CE', 'রুপালি'],
  [['gold', 'golden', 'সোনালি', 'সোনালী', 'সোনা'], '#C9A24A', 'সোনালি'],
  [['grey', 'gray', 'ধূসর', 'ছাই'], '#6E747B', 'ধূসর'],
  [['cyan', 'aqua', 'সায়ান'], '#29E3FF', 'সায়ান'],
  [['teal', 'টিল'], '#1F8A8A', 'টিল'],
  [['brown', 'বাদামি', 'বাদামী'], '#6B4226', 'বাদামি'],
  [['bronze', 'copper', 'ব্রোঞ্জ', 'তামা'], '#8C5A2B', 'ব্রোঞ্জ'],
];
const PARTS = {
  stripe: ['stripe', 'stripes', 'racing line', 'ডোরা', 'স্ট্রাইপ', 'দাগ', 'লাইন'],
  rim: ['wheel', 'wheels', 'rim', 'rims', 'চাকা', 'রিম', 'হুইল'],
  glow: ['neon', 'glow', 'underglow', 'led', 'light', 'eye', 'eyes', 'visor', 'flame', 'fire', 'নিয়ন', 'নিওন', 'আলো', 'গ্লো', 'চোখ', 'আগুন'],
  second: ['roof', 'top', 'second', 'two tone', 'two-tone', 'armor', 'armour', 'joint', 'ছাদ', 'দ্বিতীয়', 'আর্মার', 'জয়েন্ট'],
  accent: ['accent', 'trim', 'detail', 'details', 'arm', 'arms', 'এক্সেন্ট', 'ডিটেইল', 'হাত'],
};
const TYPES = [
  ['wedge', ['lamborghini', 'lambo', 'wedge', 'sharp', 'angular', 'ধারালো', 'ল্যাম্বো', 'ল্যাম্বরগিনি', 'লাম্বরগিনি']],
  ['aero', ['bugatti', 'hypercar', 'hyper car', 'fastest', 'বুগাটি', 'বুগাতি', 'হাইপার', 'সবচেয়ে দ্রুত']],
  ['gt', ['ferrari', 'grand tourer', ' gt', 'ফেরারি', 'ফেরারী']],
  ['track', ['race car', 'racecar', 'track', 'le mans', 'ট্র্যাক', 'রেস কার', 'রেসিং কার']],
  ['police', ['police', 'cop', 'পুলিশ']], ['taxi', ['taxi', 'cab', 'ট্যাক্সি']],
  ['suv', ['suv', 'jeep', 'off road', 'offroad', 'জিপ', 'এসইউভি']], ['pickup', ['pickup', 'truck', 'পিকআপ', 'ট্রাক']],
  ['limo', ['limo', 'luxury', 'royal', 'লিমো', 'লাক্সারি', 'রাজকীয়']], ['muscle', ['muscle', 'v8', 'মাসল']],
  ['rally', ['rally', 'dirt', 'র‍্যালি', 'র্যালি']], ['ev', ['electric', ' ev', 'tesla', 'ইলেকট্রিক', 'বৈদ্যুতিক']],
  ['coupe', ['coupe', 'কুপে']], ['hatch', ['hatch', 'small car', 'mini', 'হ্যাচ', 'ছোট গাড়ি']], ['mpv', ['family', 'minivan', 'mpv', 'ফ্যামিলি']],
  ['sports', ['sports car', 'sport car', 'স্পোর্টস']], ['hyper', ['supercar', 'super car', 'সুপারকার', 'সুপার কার']], ['sedan', ['sedan', 'সেডান']],
];
const has = (t, words) => words.some(w => /^[\x00-\x7f]+$/.test(w) ? new RegExp('(^|[^a-z])' + w.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z])').test(t) : t.includes(w));
function colorsIn(t) {
  const out = []; let rest = t;
  const hx = rest.match(/#[0-9a-f]{6}\b/g); if (hx) for (const h of hx) out.push({ i: rest.indexOf(h), hex: h, bn: h, en: h });
  for (const [names, hex, bn] of C) for (const n of names) {
    const re = /^[\x00-\x7f]+$/.test(n) ? new RegExp('(^|[^a-z])' + n + '($|[^a-z])', 'g') : new RegExp(n, 'g');
    let m; while ((m = re.exec(rest))) { const i = m.index + (m[1] ? m[1].length : 0); out.push({ i, hex, bn, en: names[0] }); rest = rest.slice(0, i) + '·'.repeat(n.length) + rest.slice(i + n.length); re.lastIndex = 0 }
  }
  return out.sort((a, b) => a.i - b.i);
}
export function parseIdea(text, kind = 'car', lang = 'bn') {
  const nm = c => lang === 'bn' ? c.bn : c.en;
  const raw = String(text || '').slice(0, 400), t = ' ' + raw.toLowerCase() + ' ';
  const d = {}, got = [];
  const name = raw.match(/(?:name(?:d)?|call(?:ed)?|নাম(?:\s*হবে)?|নামে)\s*[:\-–]?\s*["“']?([\p{L}\p{N}][\p{L}\p{M}\p{N}\- ]{0,15})/iu);
  if (name) { d.name = name[1].trim().split(/\s+/).slice(0, 2).join(' '); got.push(['name', d.name]) }
  // split into clauses so "red body with gold wheels" puts gold on the wheels
  const clauses = t.replace(name ? name[0].toLowerCase() : '\u0000', ' ').split(/,|;|\.|।|\band\b|\bwith\b|\bplus\b| আর | এবং | সাথে | সঙ্গে | ও /);
  for (const cl of clauses) {
    const cols = colorsIn(cl); if (!cols.length) continue;
    let part = null, at = -1; for (const k in PARTS) { for (const w of PARTS[k]) { const i = cl.indexOf(w); if (i >= 0 && has(cl, [w])) { part = k; at = i; break } } if (part) break }
    const fall = () => !d.main ? 'main' : !d.second ? 'second' : 'accent';
    let rest = cols;
    if (part) { const near = cols.reduce((a, b) => Math.abs(b.i - at) < Math.abs(a.i - at) ? b : a); if (!d[part]) { d[part] = near.hex; got.push([part, nm(near)]) } rest = cols.filter(c => c !== near) }
    for (const c of rest) { const p = fall(); if (!d[p]) { d[p] = c.hex; got.push([p, nm(c)]) } }
  }
  if (has(t, ['matte', 'matt', 'flat', 'ম্যাট'])) d.finish = 'matte';
  else if (has(t, ['chrome', 'mirror', 'ক্রোম', 'আয়না'])) d.finish = 'chrome';
  else if (has(t, ['pearl', 'metallic', 'shiny', 'glossy', 'মেটালিক', 'চকচকে', 'পার্ল'])) d.finish = 'pearl';
  if (has(t, ['carbon', 'কার্বন'])) d.carbon = true;
  if (d.finish) got.push(['finish', d.finish]);
  if (has(t, ['no wing', 'without wing', 'no spoiler', 'উইং ছাড়া', 'উইং লাগবে না', 'স্পয়লার ছাড়া'])) d.wing = false;
  else if (has(t, ['wing', 'wings', 'spoiler', 'উইং', 'স্পয়লার', 'ডানা'])) d.wing = true;
  if (d.wing != null) got.push(['wing', d.wing]);
  if (kind === 'car') { for (const [ty, words] of TYPES) if (has(t, words)) { d.type = ty; got.push(['type', ty]); break } }
  else {
    if (has(t, ['giant', 'huge', 'big', 'tall', 'large', 'বিশাল', 'বড়', 'লম্বা'])) d.size = 1.22;
    else if (has(t, ['small', 'tiny', 'mini', 'ছোট'])) d.size = .85;
    if (d.size) got.push(['size', d.size]);
    if (has(t, ['horn', 'horns', 'spike', 'spikes', 'শিং', 'কাঁটা'])) { d.horns = true; got.push(['horns', true]) }
    if (has(t, ['truck', 'ট্রাক', 'heavy', 'ভারী', 'tank', 'ট্যাংক'])) { d.heavy = true; got.push(['heavy', true]) }
  }
  d.got = got; d.ok = got.length > 0;
  return d;
}
