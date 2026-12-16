/* universe.js: hero visual, project filter, game case studies, technology map,
   Creative Lab, GitHub feed, contact form, command palette. Plain JS, no packages. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const SD = window.SITE_DEFAULTS || { T: { en: {} } };
  const lang = () => (document.documentElement.lang || 'en').slice(0, 2);
  const t = k => { const L = SD.T[lang()] || SD.T.en; return L[k] != null ? L[k] : (SD.T.en[k] != null ? SD.T.en[k] : ''); };
  const dig = s => lang() === 'bn' ? String(s).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]) : lang() === 'ar' ? String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => RM.matches || document.documentElement.classList.contains('paused');
  const DPR = () => Math.min(devicePixelRatio || 1, 1.6);
  const API = /(\.vercel\.app|adnanbinsayeed\.site)$/.test(location.hostname) || location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? '' : 'https://www.adnanbinsayeed.site';
  const REPO = 'https://github.com/adnansayeed2023-debug/adnanbinsayeed/tree/main/';

  /* Runs a canvas animation only while it is on screen and motion is allowed. */
  function loop(canvas, draw) {
    let raf = 0, vis = false, last = 0;
    const tick = ts => { raf = 0; const dt = Math.min(50, ts - (last || ts)) / 1000; last = ts; draw(dt, ts / 1000); if (vis && !still()) raf = requestAnimationFrame(tick); };
    const kick = () => { if (!raf && vis) { last = 0; raf = requestAnimationFrame(tick); } };
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) kick(); }, { rootMargin: '80px' }).observe(canvas);
    else vis = true;
    new MutationObserver(kick).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return { kick, frame: () => draw(0, performance.now() / 1000) };
  }
  function fit(c) {
    const r = c.getBoundingClientRect(), d = DPR();
    const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return { w, h, d };
  }

  /* ---------- 1. Hero: a quiet ink dot field that leans toward the pointer ---------- */
  function hero() {
    const c = $('heroFx'); if (!c) return;
    const x = c.getContext('2d'); let px = -999, py = -999, tx = -999, ty = -999;
    c.parentElement.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top; }, { passive: true });
    c.parentElement.addEventListener('pointerleave', () => { tx = ty = -999; });
    const L = loop(c, (dt, time) => {
      const { w, h, d } = fit(c); x.clearRect(0, 0, w, h);
      px += ((tx < -900 ? -999 : tx * d) - px) * (tx < -900 ? 1 : 0.12); py += ((ty < -900 ? -999 : ty * d) - py) * (ty < -900 ? 1 : 0.12);
      const gap = 30 * d, R = 170 * d;
      for (let gx = gap / 2; gx < w; gx += gap) for (let gy = gap / 2; gy < h; gy += gap) {
        const wave = Math.sin(gx * 0.004 + gy * 0.006 + time * 0.6) * 0.5 + 0.5;
        const dx = gx - px, dy = gy - py, dist = Math.hypot(dx, dy), k = Math.max(0, 1 - dist / R);
        const ox = k ? dx / (dist || 1) * k * 10 * d : 0, oy = k ? dy / (dist || 1) * k * 10 * d : 0;
        const r = (0.7 + wave * 0.5 + k * 2.2) * d;
        x.fillStyle = k > 0.05 ? `rgba(228,87,46,${0.25 + k * 0.6})` : `rgba(20,20,22,${0.08 + wave * 0.07})`;
        x.beginPath(); x.arc(gx + ox, gy + oy, r, 0, 6.283); x.fill();
      }
    });
    addEventListener('resize', () => L.frame());
    L.frame(); L.kick();
  }

  /* ---------- 2. Projects: filter chips (websites / games / all) ---------- */
  let pf = 'web';
  function filters() {
    const bar = $('pfBar'), grid = $('projGrid'); if (!bar || !grid) return;
    const cards = [...grid.querySelectorAll('.case')];
    const n = k => cards.filter(c => k === 'all' || c.dataset.kind === k).length;
    bar.innerHTML = [['web', 'pfWeb'], ['game', 'pfGame'], ['all', 'pfAll']].map(([k, key]) => `<button type="button" data-f="${k}" aria-pressed="${pf === k}">${esc(t(key))}<i>${dig(n(k))}</i></button>`).join('');
    const RH = ['w7', 'w5', 'w12', 'w5', 'w7', 'w4', 'w4', 'w4'];
    const apply = () => { grid.classList.add('lay'); let v = 0; cards.forEach(c => { const on = pf === 'all' || c.dataset.kind === pf; c.hidden = !on; c.classList.remove(...RH); if (on) c.classList.add(RH[v++ % RH.length]); }); bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === pf)); };
    bar.onclick = e => { const b = e.target.closest('button'); if (!b) return; pf = b.dataset.f; apply(); };
    apply();
  }

  /* ---------- 3. Game studio: a case study under every game ---------- */
  const CASES = {
    odyssey: {
      href: '/odyssey', src: 'odyssey', tech: ['Three.js', 'WebGL', 'JavaScript modules', 'Web Audio', 'Vercel Functions'],
      en: { feat: ['Five hand-built worlds and a final Core', 'Time and gravity powers', 'Suits to unlock, and wings to glide', 'Starfall Arena with power-ups', 'Online speedrun and arena leaderboards', 'Keyboard, mouse and touch controls'],
        proc: 'Each world is its own module that plugs into one shared player, camera and save system, so a new world never breaks an old one. After every change the game runs in an automated headless browser that plays through menus and levels and reports any error.',
        chal: ['Keeping 3D smooth on ordinary phones, with quality settings that scale the effects', 'Saving progress safely in the browser between visits', 'A fair online leaderboard: the server checks every score and keeps one row per name'] },
      bn: { feat: ['হাতে বানানো পাঁচটা জগৎ আর শেষে Core', 'সময় আর মাধ্যাকর্ষণের শক্তি', 'খুলে নেওয়ার মতো স্যুট, আর ভেসে চলার ডানা', 'পাওয়ার-আপসহ Starfall Arena', 'অনলাইন স্পিডরান আর অ্যারেনা লিডারবোর্ড', 'কিবোর্ড, মাউস আর টাচ কন্ট্রোল'],
        proc: 'প্রতিটা জগৎ আলাদা মডিউল, যা একটা শেয়ার করা প্লেয়ার, ক্যামেরা আর সেভ সিস্টেমে যুক্ত হয়, তাই নতুন জগৎ যোগ করলে পুরোনোটা ভাঙে না। প্রতিটা পরিবর্তনের পর গেমটা একটা স্বয়ংক্রিয় হেডলেস ব্রাউজারে চলে, মেনু আর লেভেল খেলে দেখে আর কোনো ভুল থাকলে জানায়।',
        chal: ['সাধারণ ফোনেও 3D মসৃণ রাখা, কোয়ালিটি সেটিং দিয়ে ইফেক্ট কমানো-বাড়ানো', 'ব্রাউজারে নিরাপদে অগ্রগতি সেভ রাখা', 'ন্যায্য অনলাইন লিডারবোর্ড: সার্ভার প্রতিটা স্কোর যাচাই করে, এক নামে এক সারি'] },
      ar: { feat: ['خمسة عوالم مصنوعة يدويًا ونواة ختامية', 'قدرات للتحكم بالزمن والجاذبية', 'بدلات تُفتح وأجنحة للطيران الشراعي', 'ساحة Starfall مع معززات', 'لوحات صدارة للسرعة والساحة على الإنترنت', 'تحكم بلوحة المفاتيح والفأرة واللمس'],
        proc: 'كل عالم وحدة مستقلة تتصل بنظام مشترك للاعب والكاميرا والحفظ، فلا يكسر عالمٌ جديد عالمًا قديمًا. بعد كل تغيير تعمل اللعبة في متصفح آلي يجرّب القوائم والمراحل ويبلّغ عن أي خطأ.',
        chal: ['إبقاء الرسوم ثلاثية الأبعاد سلسة على الهواتف العادية بإعدادات جودة مرنة', 'حفظ التقدّم بأمان في المتصفح بين الزيارات', 'لوحة صدارة عادلة: الخادم يتحقق من كل نتيجة ويحفظ سطرًا واحدًا لكل اسم'] }
    },
    velocity: {
      href: '/velocity', src: 'velocity', tech: ['Three.js', 'WebGL', 'JavaScript modules', 'Vercel Functions'],
      en: { feat: ['Three missions that end in building a bridge', 'A rover, a hauler and the Dart S1 with nitro', 'Four races, including a Stunt Park and a Night Run', 'Workshop upgrades, rain, and day and night', '15 achievements and online leaderboards', 'First-person and third-person cameras'],
        proc: 'The world, the vehicles, the missions and the races are separate modules. Driving was tuned by testing each vehicle on slopes and ramps again and again, and races are checked automatically from start line to finish.',
        chal: ['Driving that feels good on hilly ground', 'Placing race starts and ramps so they sit exactly on the terrain', 'Rejecting impossible race times on the leaderboard'] },
      bn: { feat: ['তিনটা মিশন, শেষে সেতু বানানো', 'রোভার, হলার আর নাইট্রোসহ Dart S1', 'স্টান্ট পার্ক আর নাইট রানসহ চারটা রেস', 'ওয়ার্কশপ আপগ্রেড, বৃষ্টি, দিন আর রাত', '১৫টা অ্যাচিভমেন্ট আর অনলাইন লিডারবোর্ড', 'ফার্স্ট-পারসন আর থার্ড-পারসন ক্যামেরা'],
        proc: 'জগৎ, গাড়ি, মিশন আর রেস আলাদা আলাদা মডিউল। প্রতিটা গাড়ি ঢাল আর র‍্যাম্পে বারবার চালিয়ে ড্রাইভিং ঠিক করা হয়েছে, আর রেসগুলো স্টার্ট লাইন থেকে ফিনিশ পর্যন্ত স্বয়ংক্রিয়ভাবে যাচাই হয়।',
        chal: ['উঁচুনিচু মাটিতে ড্রাইভিং ভালো লাগানো', 'রেসের শুরু আর র‍্যাম্প ঠিক মাটির ওপর বসানো', 'লিডারবোর্ডে অসম্ভব সময় বাতিল করা'] },
      ar: { feat: ['ثلاث مهام تنتهي ببناء جسر', 'مركبة استكشاف وشاحنة وسيارة Dart S1 مع النيترو', 'أربعة سباقات منها حديقة الحركات والسباق الليلي', 'ترقيات الورشة والمطر والليل والنهار', '١٥ إنجازًا ولوحات صدارة على الإنترنت', 'كاميرا بمنظور الشخص الأول والثالث'],
        proc: 'العالم والمركبات والمهام والسباقات وحدات منفصلة. ضُبطت القيادة بتجربة كل مركبة على المنحدرات مرارًا، وتُفحص السباقات آليًا من خط البداية إلى النهاية.',
        chal: ['قيادة ممتعة على أرض متموجة', 'وضع نقاط البداية والمنحدرات على سطح الأرض بدقة', 'رفض الأزمنة المستحيلة في لوحة الصدارة'] }
    },
    velmora: {
      href: 'https://velmora-racing.vercel.app/', src: 'games/velmora', tech: ['Three.js', 'WebGL', 'JavaScript', 'Vercel Functions'],
      en: { feat: ['A 3D showroom of original cars, including Phantom X and Titan', 'Taxi, parking, storm and drift modes', 'Online races with a friend using a room code', 'Snow and storm weather', 'A world leaderboard for every mode'],
        proc: 'The whole game is one hand-written page of JavaScript and Three.js. Every car is built from code, with no downloaded models, so the game loads fast. New modes reuse the same car physics with their own rules and scoring.',
        chal: ['Making drift mode score fairly when the classic auto-steer is on', 'Weather that looks good without slowing phones down', 'Fair leaderboards across many different modes'] },
      bn: { feat: ['নিজস্ব গাড়ির 3D শোরুম, Phantom X আর Titan সহ', 'ট্যাক্সি, পার্কিং, স্টর্ম আর ড্রিফট মোড', 'রুম কোড দিয়ে বন্ধুর সাথে অনলাইন রেস', 'তুষার আর ঝড়ের আবহাওয়া', 'প্রতিটা মোডের জন্য ওয়ার্ল্ড লিডারবোর্ড'],
        proc: 'পুরো গেমটা JavaScript আর Three.js দিয়ে লেখা একটা পেজ। প্রতিটা গাড়ি কোড দিয়ে বানানো, ডাউনলোড করা মডেল নেই, তাই গেম দ্রুত লোড হয়। নতুন মোডগুলো একই গাড়ির ফিজিক্স ব্যবহার করে, নিজস্ব নিয়ম আর স্কোর নিয়ে।',
        chal: ['অটো-স্টিয়ার চালু থাকলেও ড্রিফট মোডে ন্যায্য স্কোর', 'ফোন ধীর না করে সুন্দর আবহাওয়া', 'অনেক মোডে ন্যায্য লিডারবোর্ড'] },
      ar: { feat: ['صالة عرض ثلاثية الأبعاد لسيارات أصلية منها Phantom X وTitan', 'أوضاع التاكسي والركن والعاصفة والانجراف', 'سباقات مع صديق عبر رمز غرفة', 'طقس ثلجي وعاصف', 'لوحة صدارة عالمية لكل وضع'],
        proc: 'اللعبة كلها صفحة واحدة مكتوبة بـ JavaScript وThree.js. كل سيارة مبنية بالشيفرة دون نماذج مُنزّلة، لذا تُحمَّل بسرعة. الأوضاع الجديدة تستخدم فيزياء السيارة نفسها بقواعد ونقاط خاصة.',
        chal: ['نقاط عادلة في وضع الانجراف مع التوجيه التلقائي', 'طقس جميل دون إبطاء الهواتف', 'لوحات صدارة عادلة عبر أوضاع كثيرة'] }
    },
    shiftcore: {
      href: 'https://shiftcore-game.vercel.app/', src: 'games/shiftcore', tech: ['Three.js', 'WebGL', 'JavaScript', 'Vercel Functions'],
      en: { feat: ['A robot that transforms, part by part, into a fast vehicle', 'Three kinds of drones, plus lancers in Survival Waves', 'A reactor core to bring down', 'Shield and EMP pickups, and an upgrade shop between waves', 'Multiplayer with up to 10 friends, and a robot designer'],
        proc: 'The robot is animated from code: each part moves on its own path when it transforms. Enemies share one behaviour system with different settings, so a new enemy like the lancer is a small addition.',
        chal: ['A transformation that looks smooth from every camera angle', 'Keeping many drones on screen at a steady frame rate', 'Balancing waves so they get harder at a fair pace'] },
      bn: { feat: ['একটা রোবট, যা অংশ অংশ করে দ্রুত গাড়িতে বদলে যায়', 'তিন ধরনের ড্রোন, আর সারভাইভাল ওয়েভে ল্যান্সার', 'ধ্বংস করার মতো একটা রিঅ্যাক্টর কোর', 'শিল্ড আর EMP পিকআপ, আর ওয়েভের মাঝে আপগ্রেড শপ', 'সর্বোচ্চ ১০ বন্ধুর সাথে মাল্টিপ্লেয়ার, আর রোবট ডিজাইনার'],
        proc: 'রোবটটা কোড দিয়ে অ্যানিমেট করা: রূপ বদলানোর সময় প্রতিটা অংশ নিজের পথে নড়ে। শত্রুরা একই আচরণ-ব্যবস্থা ভাগ করে নেয়, শুধু সেটিং আলাদা, তাই ল্যান্সারের মতো নতুন শত্রু যোগ করা সহজ।',
        chal: ['যেকোনো ক্যামেরা অ্যাঙ্গেল থেকে মসৃণ রূপান্তর', 'অনেক ড্রোন থাকলেও ফ্রেম রেট স্থির রাখা', 'ওয়েভগুলো ন্যায্য গতিতে কঠিন করা'] },
      ar: { feat: ['روبوت يتحوّل جزءًا جزءًا إلى مركبة سريعة', 'ثلاثة أنواع من الطائرات المسيّرة، ورمّاحون في موجات البقاء', 'نواة مفاعل يجب إسقاطها', 'معززات الدرع والنبضة الكهرومغناطيسية ومتجر ترقيات بين الموجات', 'لعب جماعي حتى ١٠ أصدقاء ومصمّم روبوت'],
        proc: 'الروبوت متحرك بالشيفرة: كل جزء يتحرك في مساره عند التحوّل. يشترك الأعداء في نظام سلوك واحد بإعدادات مختلفة، فإضافة عدو جديد كالرمّاح أمر صغير.',
        chal: ['تحوّل يبدو سلسًا من كل زاوية', 'إبقاء معدل الإطارات ثابتًا مع كثرة المسيّرات', 'موازنة الموجات لتصعب بوتيرة عادلة'] }
    }
  };
  const caseKey = href => /odyssey/.test(href) ? 'odyssey' : /velocity/.test(href) ? 'velocity' : /velmora/.test(href) ? 'velmora' : /shiftcore/.test(href) ? 'shiftcore' : '';
  function studio() {
    const sec = $('play'); if (!sec) return;
    sec.querySelectorAll('.gcard').forEach((card, i) => {
      const k = caseKey(card.getAttribute('href') || ''); if (!k) return;
      card.classList.add('lay' + (i % 4));
      const C = CASES[k], L = C[lang()] || C.en;
      let d = card.nextElementSibling;
      if (!d || !d.classList.contains('cs')) { d = document.createElement('details'); d.className = 'cs'; card.after(d); }
      const open = d.open;
      d.innerHTML = `<summary><span>${esc(t('csOpen'))}</span><i aria-hidden="true"></i></summary>
        <div class="csgrid">
          <div class="csb"><h4>${esc(t('csFeat'))}</h4><ul>${L.feat.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>
          <div class="csb"><h4>${esc(t('csProc'))}</h4><p>${esc(L.proc)}</p><h4>${esc(t('csChal'))}</h4><ul>${L.chal.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>
          <div class="csb"><h4>${esc(t('csTech'))}</h4><ul class="ctech">${C.tech.map(x => `<li>${esc(x)}</li>`).join('')}</ul><h4>${esc(t('csRole'))}</h4><p>${esc(t('csRoleTxt'))}</p>
            <div class="csact"><a class="btn main sm" href="${esc(C.href)}">${esc(t('csPlay'))}</a><a class="btn sm" href="${REPO + C.src}" target="_blank" rel="noopener">${esc(t('csSrc'))}</a></div></div>
        </div>`;
      d.open = open;
    });
  }

  /* ---------- 4. Technology map ---------- */
  const TECH = [
    { n: 'HTML', c: [1], u: [['kcAll', '#work']] }, { n: 'CSS', c: [1], u: [['kcAll', '#work']] },
    { n: 'JavaScript', c: [1, 3], u: [['kcAll', '#work'], ['kcGames', '#play']] },
    { n: 'Node.js', c: [2], u: [['kcApi', '#contact']] }, { n: 'Django', c: [2], u: [['kcDj', '#awards']] },
    { n: 'Python', c: [3], u: [['kcDj', '#awards']] },
    { n: 'Three.js', c: [4], u: [['kcGames', '#play']] }, { n: 'WebGL', c: [4], u: [['kcGames', '#play']] },
    { n: 'Git', c: [5], u: [['kcGit', 'https://github.com/adnansayeed2023-debug']] }, { n: 'GitHub', c: [5], u: [['kcGit', 'https://github.com/adnansayeed2023-debug']] },
    { n: 'Vercel', c: [5], u: [['kcHost', '#work']] }, { n: 'VS Code', c: [5], u: [['kcEd', '']] },
    { n: 'n8n', c: [6], u: [['kcN8', '#awards']] }, { n: 'AI dev tools', c: [6], u: [['kcAi', '#play']] }
  ];
  const CAT = [null, [190, 120], [470, 90], [720, 170], [640, 360], [360, 380], [120, 320]];
  let sel = 2;
  function techmap() {
    const box = $('kmap'); if (!box) return;
    const pos = TECH.map((x, i) => {
      const cat = CAT[x.c[0]], same = TECH.filter(y => y.c[0] === x.c[0]), j = same.indexOf(x), m = same.length;
      const a = (j / m) * Math.PI * 2 - Math.PI / 2 + x.c[0];
      const r = m === 1 ? 0 : 58 + (j % 2) * 10;
      return [cat[0] + Math.cos(a) * r, cat[1] + Math.sin(a) * r];
    });
    const lines = [];
    for (let a = 1; a <= 6; a++) for (let b = a + 1; b <= 6; b++) if (b - a === 1 || (a === 1 && b === 6) || (a === 1 && b === 4)) lines.push(`<line class="kl0" x1="${CAT[a][0]}" y1="${CAT[a][1]}" x2="${CAT[b][0]}" y2="${CAT[b][1]}"/>`);
    TECH.forEach((x, i) => x.c.forEach(c => lines.push(`<line class="kl" data-i="${i}" x1="${CAT[c][0]}" y1="${CAT[c][1]}" x2="${pos[i][0].toFixed(1)}" y2="${pos[i][1].toFixed(1)}"/>`)));
    const cats = [1, 2, 3, 4, 5, 6].map(c => `<g class="kc"><circle cx="${CAT[c][0]}" cy="${CAT[c][1]}" r="5"/><text x="${CAT[c][0]}" y="${CAT[c][1] < 250 ? CAT[c][1] - 80 : CAT[c][1] + 98}" text-anchor="middle">${dig('0' + c)} · ${esc(t('kc' + c))}</text></g>`).join('');
    const nodes = TECH.map((x, i) => `<g class="kn${i === sel ? ' on' : ''}" data-i="${i}" tabindex="0" role="button" aria-pressed="${i === sel}" aria-label="${esc(x.n)}"><circle cx="${pos[i][0].toFixed(1)}" cy="${pos[i][1].toFixed(1)}" r="25"/><text x="${pos[i][0].toFixed(1)}" y="${(pos[i][1] + 4).toFixed(1)}" text-anchor="middle">${esc(x.n.length > 8 ? x.n.split(' ')[0] : x.n)}</text></g>`).join('');
    const list = [1, 2, 3, 4, 5, 6].map(c => `<details class="kcat" ${innerWidth > 900 ? 'open' : ''}><summary><i>${dig('0' + c)}</i>${esc(t('kc' + c))}</summary><div>${TECH.map((x, i) => x.c.includes(c) ? `<button type="button" data-i="${i}" aria-pressed="${i === sel}">${esc(x.n)}</button>` : '').join('')}</div></details>`).join('');
    box.innerHTML = `<div class="kviz"><svg viewBox="0 0 840 470" role="group" aria-label="${esc(t('kcPick'))}">${lines.join('')}${cats}${nodes}</svg></div>
      <aside class="kpanel" aria-live="polite"><div id="kInfo"></div><p class="khint">${esc(t('kcHint'))}</p></aside><div class="klist">${list}</div>`;
    const show = i => {
      sel = i; const x = TECH[i];
      box.querySelectorAll('[data-i]').forEach(el => { const on = +el.dataset.i === i; el.classList.toggle('on', on); if (el.hasAttribute('aria-pressed')) el.setAttribute('aria-pressed', on); });
      $('kInfo').innerHTML = `<span class="kk">${x.c.map(c => esc(t('kc' + c))).join(' · ')}</span><h3>${esc(x.n)}</h3><h4>${esc(t('kcUsed'))}</h4><ul>${x.u.map(([k, h]) => `<li>${h ? `<a href="${esc(h)}"${/^http/.test(h) ? ' target="_blank" rel="noopener"' : ''}>${esc(t(k))}</a>` : esc(t(k))}</li>`).join('')}</ul>`;
    };
    box.onclick = e => { const el = e.target.closest('[data-i]'); if (el && !el.classList.contains('kl')) show(+el.dataset.i); };
    box.onkeydown = e => { const el = e.target.closest('g.kn'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); show(+el.dataset.i); } };
    show(sel);
  }

  /* ---------- 5. Creative Lab ---------- */
  function labTabs() {
    const tabs = [...document.querySelectorAll('.labtabs [role=tab]')]; if (!tabs.length) return;
    const pick = b => { tabs.forEach(x => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $(x.getAttribute('aria-controls')).hidden = !on; }); dispatchEvent(new Event('resize')); LABS.forEach(l => l && l.kick()); };
    tabs.forEach((b, i) => { b.onclick = () => pick(b); b.onkeydown = e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; const rtl = document.dir === 'rtl' ? -1 : 1; const n = tabs[(i + d * rtl + tabs.length) % tabs.length]; n.focus(); pick(n); }; });
  }
  const LABS = [];
  function pointerOn(el) {
    const p = { x: 0, y: 0, on: false, down: false };
    const set = e => { const r = el.getBoundingClientRect(); p.x = (e.clientX - r.left) / r.width; p.y = (e.clientY - r.top) / r.height; p.on = true; };
    el.addEventListener('pointermove', set); el.addEventListener('pointerdown', e => { set(e); p.down = true; });
    addEventListener('pointerup', () => p.down = false); el.addEventListener('pointerleave', () => { p.on = false; p.down = false; });
    return p;
  }
  function particles() {
    const c = $('lxParticles'); if (!c) return; const x = c.getContext('2d'); const P = pointerOn(c);
    let N = 1200, repel = false, ps = [];
    const seed = () => { const { w, h } = fit(c); ps = Array.from({ length: N }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: 0, vy: 0 })); };
    seed();
    const L = loop(c, (dt, time) => {
      const { w, h, d } = fit(c); x.fillStyle = 'rgba(18,18,20,.22)'; x.fillRect(0, 0, w, h);
      const px = P.on ? P.x * w : w / 2 + Math.cos(time * 0.4) * w * 0.25, py = P.on ? P.y * h : h / 2 + Math.sin(time * 0.6) * h * 0.25;
      x.globalCompositeOperation = 'lighter';
      for (const p of ps) {
        const dx = px - p.x, dy = py - p.y, dd = Math.max(80, dx * dx + dy * dy), f = (repel ? -1 : 1) * (P.down ? 2.4 : 1) * 900 * d / dd;
        const fl = Math.sin(p.y * 0.006 + time) * 0.12, fl2 = Math.cos(p.x * 0.006 - time) * 0.12;
        p.vx = (p.vx + dx * f * 0.02 + fl) * 0.96; p.vy = (p.vy + dy * f * 0.02 + fl2) * 0.96;
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x += w; if (p.x > w) p.x -= w; if (p.y < 0) p.y += h; if (p.y > h) p.y -= h;
        const sp = Math.min(1, Math.hypot(p.vx, p.vy) / (6 * d));
        x.fillStyle = `rgba(${228 + sp * 15 | 0},${87 + sp * 152 | 0},${46 + sp * 185 | 0},.8)`;
        x.fillRect(p.x, p.y, 1.6 * d, 1.6 * d);
      }
      x.globalCompositeOperation = 'source-over';
    });
    LABS.push(L);
    $('lcCount').oninput = e => { N = +e.target.value; seed(); L.kick(); };
    const mode = r => { repel = r; $('lcAttract').setAttribute('aria-pressed', !r); $('lcRepel').setAttribute('aria-pressed', r); };
    $('lcAttract').onclick = () => mode(false); $('lcRepel').onclick = () => mode(true);
    $('lcReset').onclick = () => { $('lcCount').value = 1200; N = 1200; mode(false); seed(); L.kick(); L.frame(); };
    L.frame();
  }
  function shapes() {
    const ico = () => { const p = (1 + Math.sqrt(5)) / 2; const v = [[-1, p, 0], [1, p, 0], [-1, -p, 0], [1, -p, 0], [0, -1, p], [0, 1, p], [0, -1, -p], [0, 1, -p], [p, 0, -1], [p, 0, 1], [-p, 0, -1], [-p, 0, 1]].map(a => a.map(n => n / 1.9)); const e = []; for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) { const d = Math.hypot(v[i][0] - v[j][0], v[i][1] - v[j][1], v[i][2] - v[j][2]); if (d < 1.1) e.push([i, j]); } return { v, e }; };
    const grid = (U, V, fn, wrapV) => { const v = [], e = []; for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { v.push(fn(i / U, j / (wrapV ? V : V - 1))); const a = i * V + j; e.push([a, ((i + 1) % U) * V + j]); if (wrapV || j < V - 1) e.push([a, i * V + (j + 1) % V]); } return { v, e }; };
    const torus = () => grid(36, 14, (u, w) => { const a = u * 6.283, b = w * 6.283; return [(0.75 + 0.3 * Math.cos(b)) * Math.cos(a), 0.3 * Math.sin(b), (0.75 + 0.3 * Math.cos(b)) * Math.sin(a)]; }, true);
    const sphere = () => grid(28, 15, (u, w) => { const a = u * 6.283, b = w * Math.PI; return [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; }, false);
    const cube = () => { const v = [], e = [], n = 5; const id = (i, j, k) => (i * n + j) * n + k; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) v.push([i / (n - 1) * 1.3 - 0.65, j / (n - 1) * 1.3 - 0.65, k / (n - 1) * 1.3 - 0.65]); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) { const edge = [i, j, k].filter(q => q === 0 || q === n - 1).length >= 2; if (!edge) continue; if (i < n - 1) e.push([id(i, j, k), id(i + 1, j, k)]); if (j < n - 1) e.push([id(i, j, k), id(i, j + 1, k)]); if (k < n - 1) e.push([id(i, j, k), id(i, j, k + 1)]); } return { v, e }; };
    return [ico(), torus(), cube(), sphere()];
  }
  function geometry() {
    const c = $('lxGeo'); if (!c) return; const x = c.getContext('2d'); const P = pointerOn(c);
    const S = shapes(); let si = 0, dots = false, spin = 1, ry = 0, rx = 0.4, vy = 0, lastX = null;
    const L = loop(c, dt => {
      const { w, h, d } = fit(c); x.clearRect(0, 0, w, h);
      if (P.down && lastX != null) vy += (P.x - lastX) * 40; lastX = P.down ? P.x : null;
      vy *= 0.94; ry += dt * (0.4 * spin + vy); const trx = P.on ? (P.y - 0.5) * 1.6 : 0.4; rx += (trx - rx) * 0.06;
      const tilt = P.on ? (P.x - 0.5) * 0.8 : 0;
      const sh = S[si], R = Math.min(w, h) * 0.36, cy = Math.cos(ry + tilt), sy = Math.sin(ry + tilt), cx = Math.cos(rx), sx = Math.sin(rx);
      const pr = sh.v.map(([a, b, z]) => { const X = a * cy - z * sy, Z1 = a * sy + z * cy; const Y = b * cx - Z1 * sx, Z = b * sx + Z1 * cx; const k = 2.6 / (2.6 + Z); return [w / 2 + X * R * k, h / 2 + Y * R * k, Z]; });
      if (dots) { for (const p of pr) { const a = (1 - p[2]) / 2; x.fillStyle = `rgba(${a > 0.5 ? '228,87,46' : '243,239,231'},${0.35 + a * 0.6})`; x.beginPath(); x.arc(p[0], p[1], (1.5 + a * 2.5) * d, 0, 6.283); x.fill(); } }
      else { x.lineWidth = 1.2 * d; for (const [i, j] of sh.e) { const a = (2 - pr[i][2] - pr[j][2]) / 4; x.strokeStyle = `rgba(${a > 0.5 ? '240,167,140' : '243,239,231'},${0.12 + a * 0.75})`; x.beginPath(); x.moveTo(pr[i][0], pr[i][1]); x.lineTo(pr[j][0], pr[j][1]); x.stroke(); } }
    });
    LABS.push(L);
    const fill = () => { const sel = $('lcShape'); const v = sel.value || 0; sel.innerHTML = (t('lcShapes') || []).map((n, i) => `<option value="${i}">${esc(n)}</option>`).join(''); sel.value = v; };
    fill(); document.addEventListener('abs:render', fill);
    $('lcShape').onchange = e => { si = +e.target.value; L.frame(); L.kick(); };
    const st = v => { dots = v; $('lcLines').setAttribute('aria-pressed', !v); $('lcDots').setAttribute('aria-pressed', v); L.frame(); };
    $('lcLines').onclick = () => st(false); $('lcDots').onclick = () => st(true);
    $('lcSpeed').oninput = e => { spin = +e.target.value; L.kick(); };
    L.frame();
  }
  function typeLab() {
    const out = $('lxType'), inp = $('lcTxt'); if (!out || !inp) return;
    let fx = 'wave', typed = false, chars = [];
    const P = pointerOn(out.parentElement);
    const build = () => {
      const txt = (inp.value || t('lcTxtDef')).slice(0, 40);
      const arabic = /[؀-ۿ]/.test(txt);
      let parts;
      if (arabic) parts = txt.split(/(\s+)/);
      else if (window.Intl && Intl.Segmenter) parts = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(txt)].map(s => s.segment);
      else parts = Array.from(txt);
      out.innerHTML = parts.map(p => /^\s+$/.test(p) ? '<span class="sp"> </span>' : `<span class="ch">${esc(p)}</span>`).join('');
      out.dir = arabic ? 'rtl' : 'ltr';
      chars = [...out.querySelectorAll('.ch')];
      style(); L.frame();
    };
    const style = () => { out.style.fontSize = $('lcSize').value + 'px'; out.style.fontWeight = $('lcWeight').value; out.style.letterSpacing = $('lcSpace').value + 'px'; };
    const L = loop(out.parentElement, (dt, time) => {
      const r = out.parentElement.getBoundingClientRect();
      chars.forEach((el, i) => {
        let tx = 0, ty = 0, s = 1, col = '';
        if (fx === 'wave') ty = Math.sin(time * 3 + i * 0.5) * 10;
        if (fx === 'magnet' && P.on) { const b = el.getBoundingClientRect(); const dx = (b.left + b.width / 2 - r.left) / r.width - P.x, dy = (b.top + b.height / 2 - r.top) / r.height - P.y; const dd = Math.hypot(dx, dy); const f = Math.max(0, 0.25 - dd) * 4; tx = dx / (dd || 1) * f * 40; ty = dy / (dd || 1) * f * 40; s = 1 + f * 0.5; }
        if (fx === 'rain') { col = `hsl(${(18 + Math.sin(time * 1.5 + i * 0.4) * 22) | 0} 85% ${(62 + Math.sin(time + i) * 12) | 0}%)`; ty = Math.sin(time * 2 + i * 0.3) * 4; }
        el.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${s.toFixed(2)})`; el.style.color = col;
      });
    });
    LABS.push(L);
    inp.oninput = () => { typed = true; build(); };
    ['lcSize', 'lcWeight', 'lcSpace'].forEach(id => $(id).oninput = style);
    document.querySelectorAll('[data-fx]').forEach(b => b.onclick = () => { fx = b.dataset.fx; document.querySelectorAll('[data-fx]').forEach(x => x.setAttribute('aria-pressed', x === b)); L.kick(); });
    document.addEventListener('abs:render', () => { if (!typed) { inp.value = ''; inp.placeholder = t('lcTxtDef'); build(); } });
    inp.placeholder = t('lcTxtDef'); build();
  }

  /* ---------- 6. GitHub ---------- */
  let GHD = null;
  const LC = { JavaScript: '#E8C547', HTML: '#E3683A', CSS: '#7B5CF6', Python: '#4B8BBE', TypeScript: '#3178C6' };
  function ago(iso) {
    const d = new Date(iso); if (isNaN(d)) return '';
    try { return new Intl.DateTimeFormat(lang() === 'bn' ? 'bn-BD' : lang() === 'ar' ? 'ar' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(d); } catch (e) { return d.toDateString(); }
  }
  function ghRender() {
    const g = $('ghGrid'), last = $('ghLast'); if (!g) return;
    if (GHD === 'err') { g.innerHTML = `<p class="ghmsg">${esc(t('ghErr'))}</p>`; last.innerHTML = ''; return; }
    if (!GHD) { g.innerHTML = `<p class="ghmsg">${esc(t('ghLoad'))}</p>`; return; }
    if (!GHD.repos.length) { g.innerHTML = `<p class="ghmsg">${esc(t('ghEmpty'))}</p>`; return; }
    last.innerHTML = GHD.last ? `<i class="pulse" aria-hidden="true"></i><b>${esc(t('ghLast'))}:</b> <span dir="ltr">${esc(GHD.last.repo)}</span> · ${esc(ago(GHD.last.at))}${GHD.last.msg ? ` · <q dir="ltr">${esc(GHD.last.msg)}</q>` : ''}` : '';
    g.innerHTML = GHD.repos.slice(0, 6).map(r => `<a class="ghcard" href="${esc(r.url)}" target="_blank" rel="noopener"><h4 dir="ltr">${esc(r.name)}</h4><p>${esc(r.desc || (r.home ? r.home.replace(/^https?:\/\//, '') : ''))}</p><div class="ghm">${r.lang ? `<span><i style="background:${LC[r.lang] || '#8B93A7'}"></i>${esc(r.lang)}</span>` : ''}<span>${esc(t('ghUpd'))} ${esc(ago(r.pushed))}</span></div></a>`).join('');
  }
  async function github() {
    if (!$('ghGrid')) return;
    try { const c = JSON.parse(sessionStorage.getItem('abs-gh') || 'null'); if (c && Date.now() - c.at < 3600e3) { GHD = c.d; ghRender(); return; } } catch (e) {}
    ghRender();
    try {
      const r = await fetch(API + '/api/github'); if (!r.ok) throw new Error(r.status);
      const d = await r.json(); if (!d || !Array.isArray(d.repos)) throw new Error('shape');
      GHD = d; try { sessionStorage.setItem('abs-gh', JSON.stringify({ at: Date.now(), d })); } catch (e) {}
    } catch (e) { GHD = 'err'; }
    ghRender();
  }

  /* ---------- 7. Contact form: real submission to /api/proposal ---------- */
  function contact() {
    const f = $('cf'); if (!f) return; const opened = Date.now();
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const v = n => f.elements[n].value.trim(), note = $('note'), b = $('cfBtn');
      const bad = []; if (v('name').length < 2) bad.push('name'); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) bad.push('email'); if (v('msg').length < 10) bad.push('msg');
      ['name', 'email', 'msg'].forEach(n => { f.elements[n].classList.toggle('bad', bad.includes(n)); f.elements[n].setAttribute('aria-invalid', bad.includes(n)); });
      if (bad.length) { note.className = 'note err'; note.textContent = t('cfNeed'); f.elements[bad[0]].focus(); return; }
      if (Date.now() - opened < 3500) { note.className = 'note err'; note.textContent = t('cfWait'); return; }
      b.disabled = true; b.classList.add('busy'); b.querySelector('span').textContent = t('fSending'); note.className = 'note'; note.textContent = '';
      try {
        const msg = (v('subject') ? '[' + v('subject') + '] ' : '') + v('msg');
        const r = await fetch(API + '/api/proposal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: v('name'), email: v('email'), type: 'Contact message', msg, website: v('website'), t: opened, lang: lang() }) });
        if (!r.ok) throw new Error(r.status);
        f.reset(); note.className = 'note ok'; note.textContent = t('cfOk');
      } catch (err) { note.className = 'note err'; note.textContent = t('cfErr'); }
      b.disabled = false; b.classList.remove('busy'); b.querySelector('span').textContent = t('cSend');
    });
  }

  /* ---------- 8. Journey: real goal as the "next" stop ---------- */
  function journeyNext() {
    const tl = $('tl'); if (!tl || !t('gD')) return;
    const li = document.createElement('li'); li.className = 'next';
    li.innerHTML = `<span class="yr">${esc(t('jNext'))}</span><div><h3>${esc(t('gT'))}</h3><p>${esc(t('gD'))}</p></div>`;
    tl.prepend(li);
  }

  /* ---------- 9. Lightbox swipe ---------- */
  function swipe() {
    const lb = $('lb'); if (!lb) return; let sx = null;
    lb.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) $(dx < 0 ? 'lbn' : 'lbp').click(); });
  }

  /* ---------- 10. Command palette (Ctrl/⌘ + K) ---------- */
  function palette() {
    const d = document.createElement('dialog'); d.className = 'cpal'; d.setAttribute('aria-label', 'Command palette');
    d.innerHTML = '<input id="cpIn" type="search" autocomplete="off" aria-controls="cpList"><ul id="cpList" role="listbox"></ul><p class="cphint" id="cpHint"></p>';
    document.body.appendChild(d);
    const items = () => [
      ['#top', 'nHome'], ['#about', 'nAbout'], ['#work', 'nProj'], ['#play', 'gmT2'], ['#skills', 'nSkills'], ['#lab', 'nLab'], ['#journey', 'nJourney'], ['#gallery', 'nGal'], ['#contact', 'nContact'],
      ['/cv', 'cpCv'], ['/odyssey', '', 'ODYSSEY'], ['/velocity', '', 'VELOCITY'], ['https://velmora-racing.vercel.app/', '', 'Velmora'], ['https://shiftcore-game.vercel.app/', '', 'SHIFT//CORE'],
      ['lang:bn', '', 'বাংলা'], ['lang:en', '', 'English'], ['lang:ar', '', 'العربية']
    ].map(([h, k, n]) => ({ h, n: n || t(k) }));
    let cur = 0, list = [];
    const draw = () => {
      const q = $('cpIn').value.trim().toLowerCase();
      list = items().filter(x => !q || x.n.toLowerCase().includes(q) || x.h.toLowerCase().includes(q));
      cur = Math.min(cur, Math.max(0, list.length - 1));
      $('cpList').innerHTML = list.length ? list.map((x, i) => `<li role="option" id="cpo${i}" aria-selected="${i === cur}" data-i="${i}">${esc(x.n)}<small dir="ltr">${esc(x.h.replace('lang:', ''))}</small></li>`).join('') : `<li class="none">${esc(t('cpNone'))}</li>`;
      $('cpIn').setAttribute('aria-activedescendant', list.length ? 'cpo' + cur : '');
    };
    const go = i => {
      const x = list[i]; if (!x) return; d.close();
      if (x.h.startsWith('lang:')) { const b = { bn: 'bBn', en: 'bEn', ar: 'bAr' }[x.h.slice(5)]; $(b) && $(b).click(); }
      else if (x.h.startsWith('#')) { const el = document.querySelector(x.h); el && el.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' }); history.replaceState(null, '', x.h); }
      else location.href = x.h;
    };
    const open = () => { $('cpIn').placeholder = t('cpPh'); $('cpHint').textContent = t('cpHint'); $('cpIn').value = ''; cur = 0; draw(); d.showModal(); $('cpIn').focus(); };
    $('cpIn').addEventListener('input', () => { cur = 0; draw(); });
    $('cpIn').addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); cur = (cur + 1) % Math.max(1, list.length); draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); cur = (cur - 1 + list.length) % Math.max(1, list.length); draw(); }
      else if (e.key === 'Enter') { e.preventDefault(); go(cur); }
    });
    $('cpList').addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) go(+li.dataset.i); });
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
    addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); d.open ? d.close() : open(); } });
    const btn = $('cpBtn'); if (btn) btn.onclick = open;
  }


  /* ---------- 11. Editorial interactions: cursor, loader, text reveals, scroll motion ---------- */
  function cursor() {
    if (!matchMedia('(hover:hover) and (pointer:fine)').matches || RM.matches) return;
    const c = document.createElement('div'); c.className = 'cur'; c.setAttribute('aria-hidden', 'true'); c.innerHTML = '<b></b>'; document.body.appendChild(c);
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
    addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; const el = e.target.closest && e.target.closest('.case .cshot, .gcard, .hs, .gal .gitem, a, button, summary, [role=tab], .kn, input, textarea, select');
      c.classList.remove('link', 'view');
      if (el && el.matches('.case .cshot, .gcard, .hs, .gal .gitem')) { c.classList.add('view'); c.querySelector('b').textContent = el.matches('.gcard, .hs') ? (t('csPlay') || 'Play') : el.matches('.gal .gitem') ? (t('curOpen') || 'Open') : (t('curView') || 'View'); }
      else if (el && !el.matches('input, textarea, select')) c.classList.add('link');
      c.classList.toggle('hide', !!(el && el.matches('input, textarea, select')) || !!e.target.closest('.labstage'));
    }, { passive: true });
    document.addEventListener('pointerleave', () => c.classList.add('hide'));
    const tick = () => { cx += (x - cx) * 0.22; cy += (y - cy) * 0.22; c.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(tick); };
    tick();
  }
  function loader() {
    const l = $('loader'); if (!l) return;
    const done = () => { l.classList.add('out'); setTimeout(() => l.remove(), 1100); try { sessionStorage.setItem('abs-loaded', '1'); } catch (e) {} };
    const tm = setTimeout(done, 1600);
    const go = () => { clearTimeout(tm); setTimeout(done, 350); };
    if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
  }
  let rvObs = null;
  function reveals() {
    if (RM.matches || !('IntersectionObserver' in window)) return;
    rvObs = rvObs || new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('rvon'); rvObs.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('.shead h2, .hero.ed .bigname .ln, .contact .cclose').forEach(h => {
      if (lang() === 'ar') { h.classList.add('rvon'); return; }
      const txt = h.textContent; if (!txt.trim() || h.dataset.rvText === txt) return;
      const kids = [...h.childNodes];
      if (kids.some(n => n.nodeType === 1 && !n.matches('span[data-k],em[data-k]'))) { h.classList.add('rvon'); return; }
      h.innerHTML = kids.map(n => n.nodeType === 3 ? esc(n.textContent).replace(/(\S+)/g, '<span class="xrv"><span>$1</span></span>') : n.outerHTML.replace(/>([^<]+)</, (m, inner) => '>' + inner.replace(/(\S+)/g, '<span class="xrv"><span>$1</span></span>') + '<')).join('');
      h.dataset.rvText = h.textContent;
      h.querySelectorAll('.xrv>span').forEach((s, i) => s.style.transitionDelay = (i * 60) + 'ms');
      h.classList.remove('rvon'); rvObs.observe(h);
    });
  }
  function scrollMotion() {
    if (RM.matches) return;
    const l2 = document.querySelector('.hero.ed .bigname .ln2'), l1 = document.querySelector('.hero.ed .bigname .ln1'), st = document.querySelector('.stamp');
    let tk = false;
    addEventListener('scroll', () => { if (tk) return; tk = true; requestAnimationFrame(() => { tk = false; const y = Math.min(scrollY, 900);
      if (l1) l1.style.transform = `translateX(${-y * 0.06}px)`; if (l2) l2.style.transform = `translateX(${y * 0.08}px)`; if (st) st.style.transform = `translateY(${y * 0.25}px) rotate(${y * 0.1}deg)`;
      const nav = document.querySelector('nav'); if (nav) nav.classList.toggle('scrolled', scrollY > 30); }); }, { passive: true });
  }

  /* ---------- boot ---------- */
  const onRender = () => { filters(); studio(); techmap(); ghRender(); const tl = $('tl'); if (tl && !tl.querySelector('.next')) journeyNext(); requestAnimationFrame(reveals); };
  function boot() {
    loader(); hero(); cursor(); scrollMotion(); labTabs(); particles(); geometry(); typeLab(); contact(); swipe(); palette(); github();
    onRender(); document.addEventListener('abs:render', onRender);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
