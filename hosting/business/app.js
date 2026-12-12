(function () {
  'use strict';
  /* Link to the voter app. Replace with the public Cloudflare Pages address after deployment. */
  var VOTER_URL = '../';

  /* ---- Illustrative pricing assumptions for this prototype (per vote / respondent) ---- */
  var SURVEY_ADDON = 1.75, TRAIT_ADD = 0.15, PILOT_N = 100, PREMIUM_MULT = 2;
  var TRAIT_PRICE = { dec: 0.40, own: 0.35, biz: 0.30 };
  function traitRate(t) { return TRAIT_PRICE[t] || TRAIT_ADD; }
  var VOL = [[10000, 0.35], [1000, 0.20], [500, 0.10]];
  function volRate(n) { for (var i = 0; i < VOL.length; i++) { if (n >= VOL[i][0]) return VOL[i][1]; } return 0; }
  var SIZES = [
    { s: 100, n: '100', d: 'Standard', off: '' },
    { s: 500, n: '500', d: 'Campaign Validation', off: '-10% volume discount' },
    { s: 1000, n: '1,000+', d: 'Multi-Market Scale', off: '-20% volume discount' },
    { s: 10000, n: '10,000+', d: 'Enterprise Study', off: '-35% enterprise discount' }
  ];
  var MARKETS = {
    t1: { name: 'Tier 1', rate: 1.25, c: ['USA', 'Canada', 'UK', 'Germany', 'Australia', 'Switzerland', 'Nordics'], w: [30, 9, 16, 15, 8, 5, 8], sub: 'USA, UK, CA, DE, AU' },
    t2: { name: 'Tier 2', rate: 0.85, c: ['France', 'Spain', 'Italy', 'Netherlands', 'Japan', 'South Korea', 'UAE'], w: [16, 14, 14, 9, 20, 14, 7], sub: 'EU & Asia' },
    t3: { name: 'Tier 3', rate: 0.50, c: ['Brazil', 'Mexico', 'India', 'Poland', 'Romania', 'Serbia', 'Other CEE'], w: [20, 15, 25, 10, 6, 4, 20], sub: 'Emerging markets, free test pool' },
    glob: { name: 'All Markets Bundle', rate: 0.75, c: ['USA', 'Germany', 'France', 'Japan', 'Brazil', 'India', 'Mexico', 'Poland', 'Other markets'], w: [14, 9, 8, 8, 12, 14, 8, 5, 22], sub: 'Balanced sample across all 150+ countries' }
  };
  var MKT_ORDER = ['t1', 't2', 't3', 'glob'];
  var GENDERS = [['all', 'All'], ['f', 'Female'], ['m', 'Male']];
  var AGES = [['all', 'All (18–55+)'], ['18', '18–24'], ['25', '25–34'], ['35', '35–44'], ['45', '45–54'], ['55', '55+']];
  var AGE_W = { 18: 22, 25: 30, 35: 20, 45: 16, 55: 12 };
  var TRAITS = [['gen', 'General Panel'], ['shop', 'Amazon / Online Shoppers'], ['game', 'Mobile Gamers'], ['par', 'Parents'], ['biz', 'Business & Tech Buyers'], ['own', 'Small-business owners'], ['dec', 'B2B decision makers']];
  function lbl(list, id) { for (var i = 0; i < list.length; i++) { if (list[i][0] === id) return list[i][1]; } return list[0][1]; }


  /* ---- art (inline SVG, viewBox 0 0 120 120) ---- */
  var ART = {
    logo: ['<rect width="120" height="120" fill="#0f172a"/><path d="M60 16l30 11v22c0 20-13 32-30 40C43 81 30 69 30 49V27z" fill="#3b82f6"/><path d="M48 40h24L48 62h24" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><text x="60" y="108" text-anchor="middle" font-family="Arial" font-weight="800" font-size="13" letter-spacing="2" fill="#fff">ZORVO</text>',
      '<rect width="120" height="120" fill="#fff7ed"/><circle cx="60" cy="50" r="30" fill="#f97316"/><path d="M62 28L46 54h12l-4 20 20-30H62z" fill="#fff"/><text x="60" y="108" text-anchor="middle" font-family="Arial" font-weight="800" font-size="13" letter-spacing="2" fill="#9a3412">ZORVO</text>'],
    game: ['<rect width="120" height="120" rx="26" fill="#6d28d9"/><path d="M60 22l8 40H52z" fill="#e9d5ff"/><rect x="42" y="62" width="36" height="7" rx="3" fill="#fbbf24"/><rect x="56" y="69" width="8" height="22" rx="3" fill="#92400e"/>',
      '<rect width="120" height="120" rx="26" fill="#15803d"/><circle cx="60" cy="62" r="30" fill="#bbf7d0"/><circle cx="49" cy="56" r="6" fill="#14532d"/><circle cx="71" cy="56" r="6" fill="#14532d"/><path d="M46 74q14 12 28 0" stroke="#14532d" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M38 38l8 12M82 38l-8 12" stroke="#bbf7d0" stroke-width="6" stroke-linecap="round"/>'],
    pack: ['<rect width="120" height="120" fill="#f8fafc"/><path d="M34 14h52l6 12v78a8 8 0 0 1-8 8H36a8 8 0 0 1-8-8V26z" fill="#1f2937"/><rect x="34" y="14" width="52" height="8" fill="#374151"/><rect x="38" y="52" width="44" height="34" rx="4" fill="#e5e7eb"/><text x="60" y="73" text-anchor="middle" font-family="Arial" font-weight="800" font-size="10" letter-spacing="1" fill="#111827">KELO</text>',
      '<rect width="120" height="120" fill="#f8fafc"/><path d="M34 14h52l6 12v78a8 8 0 0 1-8 8H36a8 8 0 0 1-8-8V26z" fill="#c9a37a"/><rect x="34" y="14" width="52" height="8" fill="#b08a62"/><circle cx="60" cy="62" r="20" fill="#4d7c0f"/><path d="M52 70c0-14 10-20 18-22-1 12-6 20-18 22z" fill="#bef264"/>'],
    pack3: ['<rect width="120" height="120" fill="#f8fafc"/><path d="M34 14h52l6 12v78a8 8 0 0 1-8 8H36a8 8 0 0 1-8-8V26z" fill="#0e7490"/><circle cx="60" cy="62" r="18" fill="#cffafe"/>',
      '<rect width="120" height="120" fill="#f8fafc"/><path d="M34 14h52l6 12v78a8 8 0 0 1-8 8H36a8 8 0 0 1-8-8V26z" fill="#be185d"/><rect x="42" y="48" width="36" height="28" rx="4" fill="#fce7f3"/>',
      '<rect width="120" height="120" fill="#f8fafc"/><path d="M34 14h52l6 12v78a8 8 0 0 1-8 8H36a8 8 0 0 1-8-8V26z" fill="#a16207"/><path d="M44 80l16-34 16 34z" fill="#fef3c7"/>'],
    book: ['<rect width="120" height="120" fill="#e2e8f0"/><rect x="26" y="8" width="68" height="104" rx="3" fill="#0f172a"/><circle cx="60" cy="48" r="16" fill="#f59e0b"/><text x="60" y="84" text-anchor="middle" font-family="Georgia" font-weight="700" font-size="11" fill="#fff">THE LAST</text><text x="60" y="97" text-anchor="middle" font-family="Georgia" font-weight="700" font-size="11" fill="#fff">LIGHTHOUSE</text>',
      '<rect width="120" height="120" fill="#e2e8f0"/><rect x="26" y="8" width="68" height="104" rx="3" fill="#fef3c7"/><path d="M26 70q34-30 68 0v42H26z" fill="#0e7490"/><text x="60" y="34" text-anchor="middle" font-family="Georgia" font-weight="700" font-size="11" fill="#78350f">THE LAST</text><text x="60" y="47" text-anchor="middle" font-family="Georgia" font-weight="700" font-size="11" fill="#78350f">LIGHTHOUSE</text>'],
    thumb: ['<rect width="120" height="120" fill="#0f172a"/><rect y="22" width="120" height="76" fill="#1e3a8a"/><circle cx="60" cy="60" r="20" fill="#fff"/><path d="M53 49l22 11-22 11z" fill="#155DFC"/>',
      '<rect width="120" height="120" fill="#fff7ed"/><rect y="22" width="120" height="76" fill="#fdba74"/><circle cx="44" cy="62" r="20" fill="#fff"/><circle cx="38" cy="58" r="3" fill="#111827"/><circle cx="50" cy="58" r="3" fill="#111827"/><path d="M36 68q8 7 16 0" stroke="#111827" stroke-width="2.5" fill="none"/><text x="92" y="66" text-anchor="middle" font-family="Arial" font-weight="900" font-size="18" fill="#c2410c">WOW!</text>'],
    ui: ['<rect width="120" height="120" fill="#fff"/><rect width="120" height="14" fill="#e2e8f0"/><rect x="14" y="24" width="60" height="9" rx="2" fill="#0f172a"/><rect x="14" y="38" width="44" height="5" rx="2" fill="#94a3b8"/><rect x="14" y="52" width="46" height="16" rx="8" fill="#155DFC"/><rect x="14" y="80" width="92" height="30" rx="4" fill="#cbd5e1"/>',
      '<rect width="120" height="120" fill="#fff"/><rect width="120" height="14" fill="#e2e8f0"/><rect x="14" y="22" width="92" height="40" rx="4" fill="#cbd5e1"/><rect x="14" y="68" width="60" height="9" rx="2" fill="#0f172a"/><rect x="14" y="82" width="44" height="5" rx="2" fill="#94a3b8"/><rect x="14" y="94" width="46" height="16" rx="8" fill="#155DFC"/>'],
    ad: ['<rect width="120" height="120" rx="8" fill="#fff7ed"/><rect width="120" height="26" fill="#fdba74"/><text x="60" y="68" text-anchor="middle" font-family="Arial" font-weight="900" font-size="26" fill="#c2410c">20% OFF</text><rect x="26" y="84" width="68" height="20" rx="10" fill="#f97316"/><text x="60" y="98" text-anchor="middle" font-family="Arial" font-weight="800" font-size="10" fill="#fff">SHOP NOW</text>',
      '<rect width="120" height="120" rx="8" fill="#0f172a"/><rect width="120" height="120" fill="#1e3a8a" opacity=".5"/><circle cx="60" cy="56" r="26" fill="#fff" opacity=".95"/><path d="M52 44l24 12-24 12z" fill="#155DFC"/><rect x="14" y="96" width="60" height="6" rx="3" fill="#93c5fd"/><rect x="14" y="106" width="38" height="5" rx="2" fill="#475569"/>'],
    store: '<rect width="120" height="120" fill="#f1f5f9"/><rect x="26" y="6" width="68" height="108" rx="10" fill="#fff" stroke="#cbd5e1"/><rect x="34" y="16" width="26" height="26" rx="7" fill="#6d28d9"/><rect x="66" y="18" width="22" height="5" rx="2" fill="#0f172a"/><rect x="66" y="27" width="16" height="4" rx="2" fill="#94a3b8"/><rect x="66" y="35" width="22" height="9" rx="4" fill="#155DFC"/><rect x="34" y="52" width="54" height="32" rx="4" fill="#ddd6fe"/><rect x="34" y="90" width="54" height="5" rx="2" fill="#e2e8f0"/><rect x="34" y="99" width="38" height="5" rx="2" fill="#e2e8f0"/>'
  };
  function svg(inner, label) { return '<svg viewBox="0 0 120 120" role="img" aria-label="' + label + '">' + inner + '</svg>'; }
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(v) { return '$' + (Math.round(v * 100) % 100 === 0 ? Math.round(v).toLocaleString('en-US') : v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })); }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function fmtTime(m) {
    if (m >= 1440) { var d = Math.round(m / 1440); return '~' + d + (d === 1 ? ' day' : ' days'); }
    if (m >= 0) return 'Within hours';
    return 'Within hours';
  }
  [].forEach.call(document.querySelectorAll('[data-voter]'), function (a) { a.href = VOTER_URL; a.target = '_blank'; a.rel = 'noopener'; });
  function bar(p, win) { return '<div class="pbar' + (win ? ' win' : '') + '"><i style="width:' + p + '%"></i><b>' + p + '%</b></div>'; }
  function opt(inner, label, p, win) { return '<div class="opt' + (win ? ' win' : '') + '">' + (win ? '<span class="badge">Winner</span>' : '') + inner + bar(p, win) + '<small>' + esc(label) + '</small></div>'; }

  /* ---- industries and what can be tested in each ---- */
  var IND = {
    ecom: { n: 'E-Commerce', ic: '🛒', trait: 'shop', budget: 9000, assets: ['product', 'pack', 'ad', 'landing', 'slogan', 'subject', 'adcopy', 'cta'], sq: 'How likely are you to buy this product at $19?', r: ['Looks more premium', 'Stands out on the shelf', 'Cleaner design', 'Feels more natural'] },
    apps: { n: 'Gaming & Apps', ic: '🎮', trait: 'game', budget: 8000, assets: ['icon', 'ad', 'thumb', 'landing', 'name', 'adcopy', 'cta'], sq: 'How interested are you in this new game concept?', r: ['Stands out in the store', 'Looks fun to play', 'Clear at small size', 'Feels high quality'] },
    biz: { n: 'Business & SaaS', ic: '💼', trait: 'biz', budget: 10000, assets: ['logo', 'name', 'domain', 'slogan', 'ad', 'landing', 'subject', 'adcopy', 'cta'], sq: 'How interested are you in this new service concept?', r: ['More trustworthy', 'Easier to remember', 'Looks more modern', 'Fits the industry'] },
    pub: { n: 'Publishing', ic: '📚', trait: 'gen', budget: 4000, assets: ['cover', 'thumb', 'landing', 'name', 'slogan', 'subject', 'cta'], sq: 'How interested are you in this book idea?', r: ['Grabs attention fast', 'Makes me curious', 'Looks professional', 'Clear genre signal'] }
  };
  var IND_ORDER = ['ecom', 'apps', 'biz', 'pub'];
  var ASSETS = {
    logo: { n: 'Logo', art: 'logo', q: 'Which logo feels more trustworthy?', a: 'Blue shield mark', b: 'Orange spark mark' },
    slogan: { n: 'Slogan / headline', copy: 1, q: 'Which slogan sounds more convincing?', a: 'Wake up to better.', b: 'Small batch, big mornings.' },
    name: { n: 'Brand / business name', copy: 1, q: 'Which brand name sounds better?', a: 'Zorvo', b: 'Lumeo' },
    landing: { n: 'Landing page', art: 'ui', q: 'Which landing page would make you more likely to sign up?', a: 'Headline first', b: 'Image first' },
    subject: { n: 'Email subject line', copy: 1, q: 'Which subject line would make you open this email?', a: 'Your cart is waiting for you', b: '20% off ends tonight' },
    adcopy: { n: 'Ad copy', copy: 1, q: 'Which ad text would make you click?', a: 'Fresh coffee, delivered weekly', b: 'Never run out of great coffee' },
    cta: { n: 'Button text (CTA)', copy: 1, q: 'Which button text would you click?', a: 'Get started free', b: 'Try it now' },
    domain: { n: 'Domain name', copy: 1, q: 'Which domain name do you prefer?', a: 'zorvo.com', b: 'getzorvo.io' },
    product: { n: 'Product image', art: 'pack', q: 'Which main product image would you click first?', a: 'Matte black pouch', b: 'Kraft paper pouch' },
    pack: { n: 'Packaging', art: 'pack3', q: 'Which package would you pick off the shelf?', a: 'Teal pack', b: 'Pink pack' },
    icon: { n: 'Game icon', art: 'game', q: 'Which mobile game icon makes you more likely to tap Install?', a: 'Purple sword icon', b: 'Green creature icon' },
    ad: { n: 'Display ad', art: 'ad', q: 'Which ad would make you click?', a: '20% off banner', b: 'Video thumbnail ad' },
    thumb: { n: 'YouTube thumbnail', art: 'thumb', q: 'Which thumbnail would make you click to watch?', a: 'Play button', b: 'Face and text' },
    cover: { n: 'Book cover', art: 'book', q: 'Which cover would make you click to read?', a: 'Dark cover with sun', b: 'Light cover with lighthouse' }
  };
  var TRIAL_ASSETS = ['logo', 'slogan'];


  /* ---------- state + pricing ---------- */
  var K_REG = 'bp_reg', K_FREE = 'bp_free_used', K_DOMS = 'bp_domains', K_EMAIL = 'bp_email';
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage may be unavailable */ } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };
  var FREE_DOMAINS = ['gmail.com', 'googlemail.com', 'yahoo.com', 'ymail.com', 'hotmail.com', 'outlook.com', 'live.com', 'msn.com', 'icloud.com', 'aol.com', 'proton.me', 'protonmail.com', 'gmx.com', 'mail.com'];
  function trialUsed() { return !!store.get(K_FREE); }
  function freshS() { return { rt: 'std', ind: 'biz', asset: 'logo', nopt: 3, size: 100, big: 1000, mk: { t1: true }, gender: 'all', age: 'all', trait: 'gen', qn: 10, q: ASSETS.logo.q, a: ASSETS.logo.a, b: ASSETS.logo.b, c: 'Variant C', d: 'Variant D', img: {} }; }
  var S = freshS();
  function isTrial(s) { return s.rt === 'trial'; }
  function isSurvey(s) { return s.rt === 'survey'; }
  function isPrem(s) { return s.rt === 'prem'; }
  function optList(s) { var l = [s.a, s.b]; if (isPrem(s)) { l.push(s.c); if (s.nopt >= 4) l.push(s.d); } return l; }
  function selMk(s) {
    if (isTrial(s)) return ['t3'];
    if (s.mk.glob) return ['glob'];
    var l = ['t1', 't2', 't3'].filter(function (k) { return s.mk[k]; });
    return l.length ? l : ['t1'];
  }
  function sampleN(s) { return isTrial(s) ? PILOT_N : (s.size >= 1000 ? s.big : s.size); }
  function splitN(n, names, w) {
    var tw = w.reduce(function (x, y) { return x + y; }, 0), used = 0;
    return names.map(function (nm, i) { var v = i === names.length - 1 ? n - used : Math.round(n * w[i] / tw); used += v; return { name: nm, n: v }; });
  }
  function calc(s) {
    var n = sampleN(s), surv = isSurvey(s), trial = isTrial(s), ids = selMk(s);
    var parts = splitN(n, ids, ids.map(function () { return 1; })).map(function (p, i) { return { id: ids[i], n: p.n, M: MARKETS[ids[i]] }; });
    var traitOn = s.trait !== 'gen' && !trial;
    var filt = (s.gender !== 'all' ? 1 : 0) + (s.age !== 'all' ? 1 : 0) + (traitOn ? 1 : 0);
    var prem = isPrem(s);
    var base = parts.reduce(function (t, p) { return t + p.n * p.M.rate; }, 0);
    var premAdd = prem ? base * (PREMIUM_MULT - 1) : 0;
    var traitAdd = traitOn ? n * traitRate(s.trait) : 0, addon = surv ? n * SURVEY_ADDON : 0;
    var sub = base + premAdd + traitAdd + addon, vr = trial ? 0 : volRate(n), vol = sub * vr, full = sub - vol, total = trial ? 0 : full, mins;
    if (trial) mins = 30;
    else if (surv) mins = Math.round((60 + n * 0.25 + s.qn * 3) * (1 + 0.15 * filt) + (ids.length - 1) * 15);
    else mins = Math.round((25 + n * 0.03) * (1 + 0.15 * filt) + (ids.length - 1) * 5 + (n >= 10000 ? 1440 : 0));
    if (prem) mins = Math.round(mins * 1.3);
    var conf = n >= 1000 ? 1 : n >= 500 ? 0.9 : 0.6;
    return { n: n, prem: prem, premAdd: premAdd, parts: parts, base: base, traitAdd: traitAdd, addon: addon, vr: vr, vol: vol, full: full, total: total, mins: mins, saved: IND[s.ind].budget * 0.18 * conf };
  }
  function mktName(c) { return c.parts.map(function (p) { return p.M.name; }).join(' + '); }

  /* ---------- builder ---------- */
  function assetsFor() { return isTrial(S) ? TRIAL_ASSETS : IND[S.ind].assets; }
  function syncInputs() { ['q', 'a', 'b', 'c', 'd'].forEach(function (id) { $('#' + id).value = S[id]; }); }
  function applyAsset(k) {
    var A = ASSETS[k]; S.asset = k; S.q = A.q; S.a = A.a; S.b = A.b; S.c = 'Variant C'; S.d = 'Variant D'; S.img = {};
    [].forEach.call(document.querySelectorAll('[data-up]'), function (f) { f.value = ''; });
    syncInputs();
  }
  function setInd(k) {
    S.ind = k;
    if (isSurvey(S)) { S.q = IND[k].sq; syncInputs(); }
    else if (assetsFor().indexOf(S.asset) < 0) applyAsset(assetsFor()[0]);
    renderPreview(); update();
  }
  function setRt(rt) {
    var prev = S.rt;
    if (rt === 'trial' && trialUsed()) return false;
    S.rt = rt;
    if (rt === 'trial') { S.size = 100; S.mk = { t3: true }; S.gender = 'all'; S.age = 'all'; S.trait = 'gen'; if (TRIAL_ASSETS.indexOf(S.asset) < 0 || prev === 'survey') applyAsset('logo'); }
    else if (rt === 'survey') { if (prev === 'trial') { S.mk = { t1: true }; } S.q = IND[S.ind].sq; S.size = Math.max(S.size, 100); syncInputs(); }
    else { if (prev === 'trial') { S.mk = { t1: true }; S.trait = 'gen'; } if (prev === 'survey' || assetsFor().indexOf(S.asset) < 0) applyAsset(assetsFor()[0]); if (rt === 'prem') { S.size = Math.max(S.size, 100); } }
    renderPreview(); update();
    return true;
  }
  function renderPreview() {
    var P = $('#preview');
    if (isSurvey(S)) {
      P.className = 'previews';
      P.innerHTML = '<div class="survprev"><b>Survey preview</b><ol><li>' + esc($('#q').value || IND[S.ind].sq) + '</li><li>Which of these best describes you? <em>(screening, single choice)</em></li><li>How likely are you to buy at the planned price? <em>(rating scale)</em></li><li class="more">+ ' + Math.max(0, S.qn - 3) + ' more questions (multi-choice and open-ended) managed by our research team</li></ol></div>';
      return;
    }
    var A = ASSETS[S.asset], prem = isPrem(S), n = prem ? S.nopt : 2, L = ['A', 'B', 'C', 'D'], ids = ['a', 'b', 'c', 'd'], out = '';
    for (var i = 0; i < n; i++) {
      var txt = $('#' + ids[i]).value || 'Option ' + L[i], art;
      if (S.img[ids[i]]) art = '<img class="upimg" src="' + S.img[ids[i]] + '" alt="Your image for option ' + L[i] + '">';
      else if (A.copy) art = '<div class="copytile">' + esc(txt) + '</div>';
      else art = '<svg viewBox="0 0 120 120" role="img" aria-label="Preview of option ' + L[i] + '"' + (i > 1 ? ' style="filter:hue-rotate(' + (i * 70) + 'deg)"' : '') + '>' + ART[A.art][i % 2] + '</svg>';
      out += (i ? '<span class="vs mono">' + (prem ? '·' : 'VS') + '</span>' : '') + '<div class="pv' + (prem ? ' sm' : '') + '"><span class="pvl">' + L[i] + '</span>' + art + '<div class="pvt">' + esc(txt) + '</div></div>';
    }
    P.innerHTML = out;
    P.className = 'previews' + (prem ? ' prem' : '');
  }
  function update() {
    var trial = isTrial(S), surv = isSurvey(S), prem = isPrem(S), used = trialUsed(), c = calc(S), huge = S.size >= 10000;
    [].forEach.call($('#rtgrid').children, function (b) { b.classList.toggle('on', b.dataset.rt === S.rt); b.disabled = b.dataset.rt === 'trial' && used; });
    $('#rtnote').textContent = used ? 'Your free trial test has been used in this browser (1 per company domain and IP). Paid tests start at 100 votes.' : trial ? 'Free trial: 1 logo or slogan test, 50 random verified votes from a market you choose, Standard Verified Reviewers.' : '';
    $('#elitebox').hidden = !prem;
    $('#inds').innerHTML = IND_ORDER.map(function (k) { return '<button type="button" class="chip' + (k === S.ind ? ' on' : '') + '" data-i="' + k + '"><span>' + IND[k].ic + '</span>' + IND[k].n + '</button>'; }).join('');
    $('#assetrow').hidden = surv;
    $('#assets').innerHTML = assetsFor().map(function (k) { return '<button type="button" class="chip' + (k === S.asset ? ' on' : '') + '" data-asset="' + k + '">' + ASSETS[k].n + '</button>'; }).join('');
    $('#qlabel').textContent = surv ? 'Research goal / main question' : 'Question';
    $('#abrow').hidden = surv; $('#qnrow').hidden = !surv;
    $('#crow').hidden = !prem; $('#drow').hidden = !(prem && S.nopt >= 4);
    $('#nopt-wrap').hidden = !prem;
    [].forEach.call($('#nopt').children, function (b) { b.classList.toggle('on', +b.dataset.n === S.nopt); });
    $('#uploadnote').hidden = surv;
    $('#mktnote').hidden = !trial;
    $('#pricenote').textContent = 'Gender and age are included free. Audience segments other than General Panel add $0.15 to $0.40 per vote, depending on how rare they are. Full surveys add $1.75 per respondent. Votes are split evenly across the selected tiers.' + (surv ? ' Tip: select several tiers to run the same survey in each market and compare the results side by side.' : '');
    $('#mkts').classList.toggle('lock', trial);
    var ids = selMk(S);
    [].forEach.call($('#mkts').children, function (b) { var on = ids.indexOf(b.dataset.k) >= 0; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('#gender').value = S.gender; $('#age').value = S.age; $('#trait').value = S.trait;
    ['gender', 'age', 'trait'].forEach(function (id) { $('#' + id).disabled = trial; });
    $('#sizebox').classList.toggle('off', trial);
    [].forEach.call($('#sizes').children, function (b) { var s = +b.dataset.s; b.classList.toggle('on', trial ? s === 100 : s === S.size); });
    $('#bigwrap').hidden = !(S.size >= 1000 && !trial);
    $('#entbox').hidden = !(huge && !trial);
    var bg = $('#big'); bg.min = huge ? 10000 : 1000; bg.max = huge ? 50000 : 9500; bg.step = huge ? 2500 : 500;
    $('#bigdisc').textContent = huge ? '35% enterprise discount applied' : '20% volume discount applied';
    $('#bigval').textContent = S.big.toLocaleString('en-US'); bg.value = S.big;
    $('#qnval').textContent = S.qn; $('#qn').value = S.qn;
    $('#gate').hidden = !trial;
    $('#launch').textContent = trial ? 'Submit my free trial test →' : 'Launch & Simulate Campaign Results';
    $('#launchnote').textContent = trial ? 'Complete the free registration above, then submit. Results usually arrive by email within hours (demo preview available).' : 'Review the live quote on the right, then launch to see a simulated report.';
    var rows = [['Research type', trial ? 'Free Trial Test (' + ASSETS[S.asset].n + ')' : surv ? 'Full Custom Survey · ' + S.qn + ' questions' : prem ? 'Premium · ' + S.nopt + ' options ranked' : 'Standard A/B · 2 options'], ['Industry', IND[S.ind].n], ['Reviewers', prem ? 'Elite Verified (Senior & Elite)' : 'Standard Verified'], ['Markets', mktName(c)]];
    c.parts.forEach(function (p) { rows.push(['  ' + p.M.name + ' · ' + p.n.toLocaleString('en-US') + (surv ? ' respondents' : ' votes') + ' × $' + p.M.rate.toFixed(2), money(p.n * p.M.rate)]); });
    rows.push(['Audience', lbl(GENDERS, S.gender) + ' · ' + lbl(AGES, S.age) + ' · ' + lbl(TRAITS, S.trait)]);
    rows.push([surv ? 'Verified respondents' : 'Verified votes', c.n.toLocaleString('en-US')]);
    rows.push(['Market price', money(c.base)]);
    if (c.premAdd) rows.push(['Premium: Elite reviewers + multi-option (+100%)', '+' + money(c.premAdd)]);
    if (c.traitAdd) rows.push(['Audience segment (+$' + traitRate(S.trait).toFixed(2) + '/vote)', '+' + money(c.traitAdd)]);
    if (c.addon) rows.push(['Survey depth (+$' + SURVEY_ADDON.toFixed(2) + '/respondent)', '+' + money(c.addon)]);
    if (c.vol) rows.push([(huge ? 'Enterprise discount' : 'Volume discount') + ' (-' + Math.round(c.vr * 100) + '%)', '-' + money(c.vol)]);
    if (trial) rows.push(['Free trial credit', '-' + money(c.full)]);
    rows.push(['Estimated turnaround', trial ? 'Within hours' : fmtTime(c.mins)]);
    $('#lines').innerHTML = rows.map(function (r) { return '<div class="stat"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('');
    $('#cost').textContent = c.total === 0 ? '$0' : money(c.total);
    $('#costnote').textContent = trial ? 'Free trial · 50 votes' : 'Exact total · $' + (c.total / c.n).toFixed(2) + (surv ? ' per respondent' : ' per vote');
    var hint;
    if (trial) hint = 'Your 1 free trial test (' + money(c.full) + ' value). One per company domain and IP.';
    else if (prem) hint = 'Premium: ' + S.nopt + ' options ranked 1st to ' + S.nopt + 'th by hand-selected Elite Verified Reviewers.';
    else if (c.n < 500) hint = 'Tip: 500 responses add an automatic 10% volume discount.';
    else if (c.n < 1000) hint = 'Tip: 1,000+ responses raise the volume discount to 20%.';
    else if (c.n < 10000) hint = 'Tip: 10,000+ responses unlock a 35% enterprise discount and a dedicated research manager.';
    else hint = 'Enterprise study: 35% discount and a dedicated research manager.';
    $('#hint').textContent = hint;
  }
  function initBuilder() {
    $('#sizes').innerHTML = SIZES.map(function (z) { return '<button type="button" data-s="' + z.s + '"><b>' + z.n + '</b><span>' + z.d + '</span>' + (z.off ? '<i>' + z.off + '</i>' : '') + '</button>'; }).join('');
    $('#mkts').innerHTML = MKT_ORDER.map(function (k) {
      var m = MARKETS[k];
      return '<button type="button" class="mkt" data-k="' + k + '" aria-pressed="false"><b>' + (k === 'glob' ? '🌍 All Markets 150+ Bundle' : m.name) + '</b><span class="mono zp">$' + m.rate.toFixed(2) + ' / vote</span><span class="mono zcc">' + m.sub + '</span></button>';
    }).join('');
    $('#gender').innerHTML = GENDERS.map(function (g) { return '<option value="' + g[0] + '">' + g[1] + '</option>'; }).join('');
    $('#age').innerHTML = AGES.map(function (g) { return '<option value="' + g[0] + '">' + g[1] + '</option>'; }).join('');
    $('#trait').innerHTML = TRAITS.map(function (g) { return '<option value="' + g[0] + '">' + g[1] + (g[0] !== 'gen' ? ' (+$' + traitRate(g[0]).toFixed(2) + '/vote)' : '') + '</option>'; }).join('');
    syncInputs(); renderPreview(); update();
    $('#rtgrid').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && !b.disabled) setRt(b.dataset.rt); });
    $('#inds').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) setInd(b.dataset.i); });
    $('#assets').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { applyAsset(b.dataset.asset); renderPreview(); update(); } });
    $('#sizes').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var s = +b.dataset.s;
      if (s >= 10000 && S.big < 10000) S.big = 10000;
      if (s === 1000 && S.big >= 10000) S.big = 1000;
      S.size = s; update();
    });
    $('#big').addEventListener('input', function () { S.big = +this.value; update(); });
    $('#qn').addEventListener('input', function () { S.qn = +this.value; renderPreview(); update(); });
    $('#mkts').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || isTrial(S)) return;
      var k = b.dataset.k;
      if (k === 'glob') { S.mk = { glob: true }; }
      else { delete S.mk.glob; S.mk[k] = !S.mk[k]; if (!S.mk.t1 && !S.mk.t2 && !S.mk.t3) S.mk[k] = true; }
      update();
    });
    ['gender', 'age', 'trait'].forEach(function (id) { $('#' + id).addEventListener('change', function () { S[id] = this.value; update(); }); });
    ['q', 'a', 'b', 'c', 'd'].forEach(function (id) { $('#' + id).addEventListener('input', function () { S[id] = this.value; renderPreview(); }); });
    $('#nopt').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; S.nopt = +b.dataset.n; renderPreview(); update(); });
    $('#f').addEventListener('submit', function (e) { e.preventDefault(); launch(); });
  }


/* ---------- simulated executive report ---------- */
  function demoRows(list, valid, A, rand, spread) {
    var tw = list.reduce(function (t, x) { return t + x[1]; }, 0), used = 0, acc = 0;
    return list.map(function (x, i) {
      var last = i === list.length - 1, v = last ? valid - used : Math.round(valid * x[1] / tw), pa;
      used += v;
      pa = last ? Math.round((A * valid - acc) / Math.max(1, v)) : Math.round(A + (rand() - 0.5) * spread);
      pa = Math.max(6, Math.min(94, pa)); acc += pa * v;
      return { name: x[0], valid: v, pa: pa, pb: 100 - pa };
    });
  }
  function abTable(title, rows) {
    return '<h4>' + title + '</h4><table class="seg-t mono"><tr><th>Group</th><th class="r">Valid</th><th>A vs B (%)</th><th class="r">Wins</th></tr>' +
      rows.map(function (x) { return '<tr><td>' + esc(x.name) + '</td><td class="r">' + x.valid.toLocaleString('en-US') + '</td><td><div class="sbar"><div style="width:' + x.pa + '%">' + x.pa + '</div><div class="b" style="width:' + x.pb + '%">' + x.pb + '</div></div></td><td class="r"><b>' + (x.pa >= x.pb ? 'A' : 'B') + '</b></td></tr>'; }).join('') + '</table>';
  }
  function intTable(title, rows) {
    return '<h4>' + title + '</h4><table class="seg-t mono"><tr><th>Group</th><th class="r">Valid</th><th>Interested</th><th class="r">Would buy</th></tr>' +
      rows.map(function (x) { return '<tr><td>' + esc(x.name) + '</td><td class="r">' + x.valid.toLocaleString('en-US') + '</td><td><div class="sbar"><div class="b" style="width:' + x.pa + '%">' + x.pa + '%</div></div></td><td class="r"><b>' + Math.round(x.pa * 0.62) + '%</b></td></tr>'; }).join('') + '</table>';
  }
  function countrySegs(c) {
    var all = [];
    c.parts.forEach(function (p) { all = all.concat(splitN(p.n, p.M.c, p.M.w)); });
    all.sort(function (x, y) { return y.n - x.n; });
    if (all.length > 8) { var rest = all.slice(7).reduce(function (t, x) { return t + x.n; }, 0); all = all.slice(0, 7).concat([{ name: 'Other countries', n: rest }]); }
    return all;
  }
  /* PickFu-style result cards: option media, rank header, votes and share, in option order */
  function optMedia(s, i) {
    var A = ASSETS[s.asset], ids = ['a', 'b', 'c', 'd'], txt = optList(s)[i];
    if (s.img[ids[i]]) return '<img class="upimg" src="' + s.img[ids[i]] + '" alt="Option ' + 'ABCD'[i] + '">';
    if (A.copy) return '<div class="copytile">' + esc(txt) + '</div>';
    return '<svg viewBox="0 0 120 120" role="img" aria-label="Option ' + 'ABCD'[i] + '"' + (i > 1 ? ' style="filter:hue-rotate(' + (i * 70) + 'deg)"' : '') + '>' + ART[A.art][i % 2] + '</svg>';
  }
  var RESP_T = ['{L} wins for me: {r}.', 'I picked {L}. {R}.', '{L} has the edge here: {r}.', 'Hard choice, but {L}: {r}.', 'Going with {L}. {R}.'], RESP_LOSE = ['{L} is fine, but {W} is better: {r}.', 'I like {L}, though {W} wins on this: {r}.'];
  function capF(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function respData(s, shares, valid) {
    var ind = IND[s.ind] || IND.biz, rand = rng(hash((s.q || '') + '|' + shares.join(',') + (s.ind || ''))), L = 'ABCD', n = shares.length, det = s.det || null;
    var ord = shares.map(function (v, i) { return i; }).sort(function (x, y) { return shares[y] - shares[x]; }), w = ord[0], sec = ord[1], rows = [];
    for (var k = 0; k < 5; k++) {
      var pickWin = k !== 3, i = pickWin ? w : ord[1 + Math.floor(rand() * (n - 1))], t;
      if (det) {
        var d = det[k % det.length];
        t = pickWin ? (k % 2 ? 'I picked Option ' + L[i] + '. ' + capF(d) + '.' : 'Option ' + L[i] + ' for me: ' + d + '.') : 'Option ' + L[i] + ' is fine, but Option ' + L[w] + ' wins because ' + det[(k + 1) % det.length] + '.';
      } else {
        var r = ind.r[(k + Math.floor(rand() * 3)) % ind.r.length].toLowerCase();
        t = (pickWin ? RESP_T[k % RESP_T.length] : RESP_LOSE[k % RESP_LOSE.length]).replace('{L}', 'Option ' + L[i]).replace('{W}', 'Option ' + L[w]).replace('{r}', r).replace('{R}', capF(r));
      }
      rows.push({ i: i, t: t });
    }
    var reasons = det ? det.slice(0, 2) : ind.r.slice(0, 2).map(function (x) { return '“' + x.toLowerCase() + '”'; });
    var sum = 'Option ' + L[w] + ' wins with ' + shares[w] + '%. ' + (det ? 'Most voters chose it because ' + det[0] + ' and ' + det[1] + '.' : 'Most voters chose it for these reasons: ' + reasons.join(' and ') + '.') +
      (det && det[2] ? ' In their responses, people also said ' + det[2] + '.' : '') +
      (valid && valid <= 50 ? ' With only ' + valid + ' votes this is a first signal, so confirm it with a larger test.' : (shares[w] - shares[sec] >= 20 ? ' The lead is clear.' : ' The lead is small, so more votes would help.'));    return { rows: rows, sum: sum, w: w };
  }
  function respPanel(s, shares, valid) {
    var d = respData(s, shares, valid);
    return '<div class="raisum"><span class="dtag">AI SUMMARY OF RESPONSES</span><p>' + esc(d.sum) + '</p></div>' +
      '<details class="rresp"><summary><b>💬 See responses (' + d.rows.length + ')</b><span class="mono">Complete</span></summary>' + d.rows.map(function (r) { return '<div><span class="rl' + (r.i === d.w ? ' w' : '') + '">' + 'ABCD'[r.i] + '</span>' + esc(r.t) + '</div>'; }).join('') + '<p class="mono fine">Sample reviewer comments, simulated. In a live test these are real answers, and the AI summary is written from them.</p></details>';
  }  function resultCards(s, shares, valid) {
    var n = shares.length, ord = shares.map(function (v, i) { return i; }).sort(function (x, y) { return shares[y] - shares[x]; }), rank = [], names = ['Winner', '2nd', '3rd', '4th'];
    ord.forEach(function (idx, r) { rank[idx] = r; });
    var cards = ord.map(function (i) {
      var v = shares[i];
      var win = rank[i] === 0, votes = Math.round(valid * v / 100);
      return '<div class="rcard' + (win ? ' win' : '') + '"><div class="rh">' + (win ? '🏆 ' : '') + names[rank[i]] + ' ' + v + '%</div><div class="rm">' + optMedia(s, i) + '</div><div class="rf"><span class="rl">' + 'ABCD'[i] + '</span><span class="rv mono">' + votes.toLocaleString('en-US') + (votes === 1 ? ' vote' : ' votes') + '</span></div><div class="rbar"><i style="width:' + v + '%"></i><b>' + v + '%</b></div></div>';
    }).join('');
    return '<div class="rwrap"><div class="rtitle"><b>' + esc(s.q) + '</b><span class="mono">' + (n === 2 ? 'Head-to-head poll' : 'Ranked poll') + '</span></div><div class="rcards n' + n + '">' + cards + '</div>' + respPanel(s, shares, valid) + '</div>';
  }
  function reportHTML(s) {
    var d = IND[s.ind], q = (s.q || '').trim(), a = (s.a || '').trim(), b = (s.b || '').trim(), surv = isSurvey(s);
    var c = calc(s);
    var seed = hash(s.ind + '|' + q + '|' + a + '|' + b + '|' + c.n + mktName(c) + s.gender + s.age + s.trait);
    var rand = rng(seed), segs = countrySegs(c), rate = 0.93, valid = 0;
    var gList = s.gender === 'all' ? [['Female', 52], ['Male', 48]] : [[lbl(GENDERS, s.gender), 1]];
    var aList = s.age === 'all' ? ['18', '25', '35', '45', '55'].map(function (k) { return [lbl(AGES, k), AGE_W[k]]; }) : [[lbl(AGES, s.age), 1]];
    var out = '<p class="eyebrow mono">' + (isTrial(s) ? 'SIMULATED FREE TRIAL REPORT' : 'SIMULATED EXECUTIVE REPORT') + ' · ' + esc(d.n.toUpperCase()) + (c.prem ? ' · PREMIUM · ELITE VERIFIED REVIEWERS' : '') + '</p>';
    if (c.prem) {
      var L4 = ['A', 'B', 'C', 'D'], opts = optList(s), no = opts.length, raw = opts.map(function () { var v = 0.35 + rand(); return v * v; });
      var rsum = raw.reduce(function (x, y) { return x + y; }, 0), sh = raw.map(function (x) { return Math.round(x / rsum * 100); });
      sh[sh.indexOf(Math.max.apply(null, sh))] += 100 - sh.reduce(function (x, y) { return x + y; }, 0);
      var ord = sh.map(function (v, i) { return i; }).sort(function (x, y) { return sh[y] - sh[x]; });
      valid = Math.round(c.n * 0.97);
      var topI = ord[0], secI = ord[1];
      var fp = function (list, tot) {
        var tw = list.reduce(function (t, x) { return t + x[1]; }, 0);
        return list.map(function (x) {
          var wi = rand() < 0.78 ? topI : secI, p = Math.max(24, Math.min(70, sh[wi] + Math.round((rand() - 0.5) * 14)));
          return { name: x[0], valid: Math.round(tot * x[1] / tw), w: L4[wi], p: p };
        });
      };
      var fpTable = function (title, rows) {
        return '<h4>' + title + '</h4><table class="seg-t mono"><tr><th>Group</th><th class="r">Valid</th><th>1st place</th><th class="r">Share</th></tr>' +
          rows.map(function (x) { return '<tr><td>' + esc(x.name) + '</td><td class="r">' + x.valid.toLocaleString('en-US') + '</td><td><b>Option ' + x.w + '</b></td><td class="r">' + x.p + '%</td></tr>'; }).join('') + '</table>';
      };
      var wr = d.r.map(function () { return 0.4 + rand(); }), wrs = wr.reduce(function (x, y) { return x + y; }, 0);
      var rr = d.r.map(function (r, i) { return { r: r, p: Math.round(wr[i] / wrs * 100) }; }).sort(function (x, y) { return y.p - x.p; });
      out += '<div class="win-h">Option ' + L4[topI] + ' ranks 1st with ' + sh[topI] + '%</div>' + resultCards(s, sh, valid) + '<h4>Ranking, ' + no + ' options</h4>' +
        ord.map(function (i, r) { return '<div class="rrow' + (r === 0 ? ' win' : '') + '"><span class="rk mono">#' + (r + 1) + '</span><span class="rn">' + L4[i] + ' · ' + esc(opts[i]) + '</span><div class="rb"><i style="width:' + sh[i] * 2 + '%"></i></div><b>' + sh[i] + '%</b></div>'; }).join('') +
        '<p class="mono cons">Ranked by Elite Verified Reviewers (Senior and Elite level). Margin of error about &plusmn;' + (98 / Math.sqrt(valid)).toFixed(1) + ' points.</p>' +
        fpTable('By country', fp(segs.map(function (x) { return [x.name, x.n]; }), valid)) + fpTable('By gender', fp(gList, valid)) + fpTable('By age group', fp(aList, valid)) +
        '<h4>Top reason tags for the winner</h4>' + rr.map(function (x) { return '<div class="rrow"><span class="rn wide">' + esc(x.r) + '</span><div class="rb"><i style="width:' + x.p * 2 + '%"></i></div><b>' + x.p + '%</b></div>'; }).join('');
    } else if (!surv) {
      var lean = 0.54 + rand() * 0.16, aFav = rand() < 0.5, totA = 0, totN = 0;
      segs.forEach(function (x) {
        var sh = Math.max(0.36, Math.min(0.80, lean + (rand() - 0.5) * 0.18));
        x.pa = Math.round((aFav ? sh : 1 - sh) * 100); x.pb = 100 - x.pa; x.valid = Math.round(x.n * rate);
        totA += x.pa * x.valid; totN += x.valid; valid += x.valid;
      });
      var A = Math.round(totA / totN), B = 100 - A, win = A >= B ? 'A' : 'B', share = Math.max(A, B);
      var agree = segs.filter(function (x) { return (x.pa >= x.pb ? 'A' : 'B') === win; }).length;
      var cons = agree === segs.length ? 'Every country group prefers Option ' + win + '.' : agree + ' of ' + segs.length + ' country groups prefer Option ' + win + '. Review the split before you localise.';
      var w = d.r.map(function () { return 0.4 + rand(); }), ws = w.reduce(function (x, y) { return x + y; }, 0);
      var rs = d.r.map(function (r, i) { return { r: r, p: Math.round(w[i] / ws * 100) }; }).sort(function (x, y) { return y.p - x.p; });
      out += '<div class="win-h">Option ' + win + ' wins with ' + share + '%</div><div class="mono">' + esc(q) + '</div>' +
        resultCards(s, [A, B], valid) +
        '<div class="mono fine">A: ' + esc(a) + '<br>B: ' + esc(b) + '</div>' +
        '<p class="mono cons">' + cons + ' Margin of error about &plusmn;' + (98 / Math.sqrt(valid)).toFixed(1) + ' points.</p>' +
        abTable('By country', segs) + abTable('By gender', demoRows(gList, valid, A, rand, 8)) + abTable('By age group', demoRows(aList, valid, A, rand, 12)) +
        '<h4>Top reason tags for the winner</h4>' + rs.map(function (x) { return '<div class="rrow"><span class="rn wide">' + esc(x.r) + '</span><div class="rb"><i style="width:' + x.p * 2 + '%"></i></div><b>' + x.p + '%</b></div>'; }).join('');
    } else {
      var tot = 0, hi = null, lo = null;
      segs.forEach(function (x) {
        x.int = Math.round(48 + rand() * 32); x.valid = Math.round(x.n * rate); x.buy = Math.max(10, x.int - Math.round(10 + rand() * 12));
        tot += x.int * x.valid; valid += x.valid;
        if (!hi || x.int > hi.int) hi = x; if (!lo || x.int < lo.int) lo = x;
      });
      var overall = Math.round(tot / valid);
      out += '<div class="win-h">' + overall + '% interested in the concept</div><div class="mono">' + esc(q) + '</div>' +
        '<p class="mono cons">Interest is highest in ' + esc(hi.name) + ' (' + hi.int + '%) and lowest in ' + esc(lo.name) + ' (' + lo.int + '%). Margin of error about &plusmn;' + (98 / Math.sqrt(valid)).toFixed(1) + ' points.</p>' +
        '<h4>By country</h4><table class="seg-t mono"><tr><th>Country</th><th class="r">Valid</th><th>Interested</th><th class="r">Would buy</th></tr>' +
        segs.map(function (x) { return '<tr><td>' + esc(x.name) + '</td><td class="r">' + x.valid.toLocaleString('en-US') + '</td><td><div class="sbar"><div class="b" style="width:' + x.int + '%">' + x.int + '%</div></div></td><td class="r"><b>' + x.buy + '%</b></td></tr>'; }).join('') + '</table>' +
        intTable('By gender', demoRows(gList, valid, overall, rand, 8)) + intTable('By age group', demoRows(aList, valid, overall, rand, 12)) +
        '<h4>Key findings</h4><ul class="find mono"><li>' + overall + '% show interest, and ' + Math.round(overall * 0.62) + '% say they would buy at the planned price.</li><li>Average completion time ' + (s.qn * 0.45).toFixed(1) + ' minutes for ' + s.qn + ' questions.</li><li>Open-text answers are summarised by your research manager in the final report.</li></ul>';
    }
    out += '<h4>Quality verification</h4><div class="vbadge"><b>✔ 100% Verified Human Responses</b><span>Zero Bots · Attention-Check Guaranteed</span></div>' +
      (c.prem ? '<div class="eliteres"><b>Elite Verified Reviewers only</b><span>ID, email and phone verification · device fingerprinting · 95%+ attention-check accuracy · proven thoughtful voting history</span></div>' : '') +
      '<div class="stat"><span>Reviewer panel</span><b>' + (c.prem ? 'Elite Verified (Senior & Elite)' : 'Standard Verified') + '</b></div>' +
      '<div class="stat"><span>Valid responses</span><b>' + valid.toLocaleString('en-US') + ' of ' + c.n.toLocaleString('en-US') + '</b></div>' +
      '<div class="stat"><span>Flagged and removed before reporting</span><b>' + (c.n - valid).toLocaleString('en-US') + '</b></div>' +
      '<div class="stat"><span>Attention checks passed</span><b>' + Math.round(94 + rand() * 4) + '%</b></div>' +
      '<div class="stat"><span>Markets</span><b>' + esc(mktName(c)) + '</b></div>' +
      '<div class="stat"><span>Audience</span><b>' + esc(lbl(GENDERS, s.gender) + ' · ' + lbl(AGES, s.age) + ' · ' + lbl(TRAITS, s.trait)) + '</b></div>' +
      '<div class="stat"><span>Time to result</span><b>' + fmtTime(c.mins) + '</b></div>' +
      '<div class="stat"><span>Price</span><b>' + (c.total === 0 ? 'Free trial test' : money(c.total)) + '</b></div>' +
      '<div class="stat"><span>Estimated ad spend saved</span><b>~' + money(Math.round(c.saved / 10) * 10) + '</b></div>' +
      '<p class="mono fine">Simulated in your browser for this demo, not a real result. Spend saved assumes about 18% of a typical ' + esc(d.n) + ' campaign (' + money(d.budget) + ') is wasted when launched untested.</p>' +
      '<div class="actions"><a class="btn" href="#" data-voter>Send to my Voter dashboard &#8599;</a>' +
      (surv ? '' : (c.prem ? '' : '<div class="upgrade"><div><b>Need to compare 3 or 4 options?</b><p>Premium tests rank 3 to 4 images or slogans in one test, answered only by hand-selected Elite Verified Reviewers.</p></div><button type="button" class="btn yel" data-rt="prem">Switch to Premium &rarr;</button></div>') + '<div class="upgrade"><div><b>Want to know why, not just which?</b><p>Upgrade to a Full Custom Survey: 10 to 20 questions, custom screening and open-text analysis, managed by a research manager.</p></div><button type="button" class="btn yel" data-rt="survey">Upgrade to a Full Custom Survey &rarr;</button></div>') + '</div>';
    return out;
  }

  /* ---------- hand-off to the voter app (demo): stored for same-domain use, text-only copy travels in the link ---------- */
  var lastCode = '';
  function codeBox(code) {
    return '<div class="codebox"><b>How to see it as a player (2 steps)</b><ol><li>Copy this test code: <input readonly value="' + esc(code) + '" aria-label="Test code"> <button type="button" class="btn small" data-copy="1">Copy</button></li><li>Open the voter app, go to <b>For Brands</b> and paste it into “Received a test from BrandPulse for Business?”. Then look for it on your dashboard and tap Start.</li></ol></div>';
  }
  function handoff(test) {
    var href = VOTER_URL;
    try {
      var list = JSON.parse(store.get('bp_tests') || '[]'), full = JSON.parse(JSON.stringify(test));
      full.id = Date.now(); full.pa = 42 + (test.a.length * 7 + test.b.length * 13 + test.brand.length) % 26;
      list.push(full); store.set('bp_tests', JSON.stringify(list.slice(-5)));
      var lite = { brand: test.brand, q: test.q, a: test.a, b: test.b, votes: test.votes, market: test.market, plan: test.plan };
      lastCode = btoa(unescape(encodeURIComponent(JSON.stringify(lite))));
      href += (VOTER_URL.indexOf('?') < 0 ? '?' : '&') + 'bptest=' + encodeURIComponent(lastCode);
    } catch (x) { /* storage unavailable, plain link still works */ }
    return href;
  }
  function pickImage(input, done) {
    var f = input.files && input.files[0];
    if (!f) return;
    if (!/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(f.type) || f.size > 5 * 1024 * 1024) { input.value = ''; alert('Please choose a PNG, JPG, WebP, GIF or SVG image under 5 MB.'); return; }
    var rd = new FileReader();
    rd.onload = function () {
      var im = new Image();
      im.onload = function () {
        var m = 240, sc = Math.min(1, m / Math.max(im.width || m, im.height || m)), cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round((im.width || m) * sc)); cv.height = Math.max(1, Math.round((im.height || m) * sc));
        var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
        done(cv.toDataURL('image/png'));
      };
      im.onerror = function () { alert('This image could not be read. Please try another file.'); };
      im.src = rd.result;
    };
    rd.readAsDataURL(f);
  }
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset && t.dataset.up) { var o = t.dataset.up; pickImage(t, function (u) { S.img[o] = u; renderPreview(); }); }
  });

  /* ---------- launch ---------- */
  var trialSnap = null;
  function fieldErr(id, msg) { var e = $('#' + id + '-e'); if (e) { e.textContent = msg; e.hidden = !msg; } return !msg; }
  function msg(t) { $('#report').innerHTML = '<p class="eyebrow">Report preview</p><p class="mono empty">' + t + '</p>'; $('#report').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  function voterLink(s) {
    if (isSurvey(s)) return VOTER_URL;
    var cc = calc(s), test = { brand: ($('#rco').value || '').trim().slice(0, 30) || 'Demo Brand Co.', q: s.q.slice(0, 90), a: s.a.slice(0, 60), b: s.b.slice(0, 60), votes: cc.n, market: mktName(cc), plan: 'paid', imgA: s.img.a || '', imgB: s.img.b || '' };
    return handoff(test);
  }
  function showReport(s, intro) {
    var R = $('#report'), surv = isSurvey(s);
    R.innerHTML = (intro || '') + reportHTML(JSON.parse(JSON.stringify(s)));
    var href = voterLink(s);
    [].forEach.call(R.querySelectorAll('[data-voter]'), function (x) { x.href = href; x.target = '_blank'; x.rel = 'noopener'; if (!surv) x.innerHTML = 'Send to my Voter dashboard &#8599;'; });
    if (!surv) {
      var act = R.querySelector('.actions');
      if (lastCode) { var cb = document.createElement('div'); cb.innerHTML = codeBox(lastCode); act.appendChild(cb.firstChild); }
      var note = document.createElement('p'); note.className = 'mono fine'; note.textContent = 'Demo hand-off: in the voter app it appears as a “Sponsored test” card, so you receive it as a player. Nothing is sent to a server.'; act.insertBefore(note, act.children[1] || null);
    }
    R.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function submitTrial() {
    var name = $('#rname').value.trim(), email = $('#remail').value.trim(), size = $('#rsize').value, ok = true;
    ok = fieldErr('rname', /\S+\s+\S+/.test(name) ? '' : 'Please enter first and last name.') && ok;
    var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), dom = emailOk ? email.split('@')[1].toLowerCase() : '', doms = [];
    try { doms = JSON.parse(store.get(K_DOMS) || '[]'); } catch (x) { doms = []; }
    var emailMsg = !emailOk ? 'Please enter a valid work email.' : FREE_DOMAINS.indexOf(dom) >= 0 ? 'Please use your work email. Free providers (Gmail, Yahoo, Hotmail and similar) are not accepted: 1 free test per company domain.' : doms.indexOf(dom) >= 0 ? 'This company domain has already claimed its free trial test.' : '';
    ok = fieldErr('remail', emailMsg) && ok;
    ok = fieldErr('rsize', size ? '' : 'Please choose your business size.') && ok;
    if (!ok) { $('#gate').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    doms.push(dom); store.set(K_DOMS, JSON.stringify(doms)); store.set(K_REG, dom); store.set(K_EMAIL, email); store.set(K_FREE, '1');
    trialSnap = JSON.parse(JSON.stringify(S));
    var href = voterLink(S);
    $('#report').innerHTML = '<p class="eyebrow">Free trial submitted</p><div class="okbar">✅ Test submitted to 50 random verified reviewers in your chosen market (simulated). Real, verified humans are voting, so your results will arrive at <b>' + esc(email) + '</b> <b>within hours</b>.<small class="mono">Your email report includes the vote breakdown, AI Insights and written reviewer answers. Demo only: nothing is actually sent.</small></div>' +
      '<div class="actions"><button type="button" class="btn" data-reveal="1">⚡ Demo Preview: View Simulated Report</button><a class="btn alt2" href="' + esc(href) + '" target="_blank" rel="noopener">Send to my Voter dashboard &#8599;</a>' + (lastCode ? codeBox(lastCode) : '') + '</div>';
    setRt('std'); renderAuth();
    $('#report').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function launch() {
    var surv = isSurvey(S), q = $('#q').value.trim(), a = $('#a').value.trim(), b = $('#b').value.trim();
    if (!q || (!surv && (!a || !b))) return msg('Please fill in the question' + (surv ? '' : ' and both options') + '.');
    if (isPrem(S) && (!$('#c').value.trim() || (S.nopt >= 4 && !$('#d').value.trim()))) return msg('Premium tests need all ' + S.nopt + ' options filled in.');
    S.q = q; S.a = a; S.b = b; S.c = $('#c').value.trim(); S.d = $('#d').value.trim();
    if (isTrial(S)) { if (trialUsed()) return msg('The free trial has already been used in this browser.'); return submitTrial(); }
    showReport(S);
  }
  /* ---------- modals ---------- */
  var MODALS = {
    privacy: '<h3 id="mtitle">Privacy Policy</h3><p class="muted">Prototype summary, not a legal document. Before any real launch a full Privacy Policy will be published.</p><ul><li>Business accounts: we plan to store only the data needed to run your studies.</li><li>Reviewers: consent-based panel, data minimisation, no resale of personal data.</li><li>EU data residency options and a data processing agreement are planned.</li><li>You can ask for your data to be exported or deleted.</li></ul><p class="mono fine">This prototype uses dummy data only and stores nothing on a server.</p>',
    terms: '<h3 id="mtitle">Terms of Service</h3><p class="muted">Prototype summary, not a legal document. Final Terms of Service will be published before any real launch.</p><ul><li>You own your assets. BrandPulse never reuses or shares them.</li><li>Reviewers accept confidentiality terms and see watermarked assets.</li><li>Results are research input, not a guarantee of campaign performance.</li><li>Pricing shown is an illustrative prototype assumption.</li></ul>',
    partners: '<h3 id="mtitle">Partner Program</h3><p class="muted">For agencies, consultants and platforms that run brand, ad or product decisions for their clients. Add real-people testing to your service and earn a share on the tests you bring in.</p><ul><li>Run tests for your clients under one partner account.</li><li>Earn a revenue share on every paid test you refer (terms to be agreed in the pilot).</li><li>Priority support and early access to new test types.</li></ul><form id="pform" novalidate><label class="mono" for="pn">Company</label><input id="pn" autocomplete="off"><label class="mono" for="pe">Work email</label><input id="pe" autocomplete="off" placeholder="name@agency.com"><button class="btn wide" type="submit" style="margin-top:14px">Apply (demo)</button><p class="mono fine" id="pok" hidden>Demo only: nothing was sent. In the real product this reaches the partnerships team.</p></form>',
    contact: '<h3 id="mtitle">Contact Enterprise Sales</h3><p class="muted">For 10,000+ response studies, a dedicated research manager and custom surveys. Demo form: nothing is sent.</p><form id="cform" novalidate><label class="mono" for="cn">Name</label><input id="cn" autocomplete="off"><label class="mono" for="cm">Message</label><input id="cm" autocomplete="off" placeholder="What would you like to test?"><button class="btn wide" type="submit" style="margin-top:14px">Send (demo)</button><p class="mono fine" id="cok" hidden>Demo only: nothing was sent. In the real product this reaches the enterprise team.</p></form>'
  };
  function openModal(k) {
    $('#mbody').innerHTML = MODALS[k];
    var pf = $('#pform'); if (pf) pf.addEventListener('submit', function (e) { e.preventDefault(); $('#pok').hidden = false; }); var cf = $('#cform'); if (cf) cf.addEventListener('submit', function (e) { e.preventDefault(); $('#cok').hidden = false; });
    var m = $('#modal'); if (m.showModal) m.showModal(); else m.setAttribute('open', '');
  }

  /* ---------- wiring ---------- */
  function goBuild() { var el = $('#build'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  document.addEventListener('click', function (e) {
    var rt = e.target.closest('[data-rt]:not(#rtgrid button)'), mo = e.target.closest('[data-modal]'), rs = e.target.closest('[data-reset]'), cp = e.target.closest('[data-copy]');
    if (rt) {
      var ok = setRt(rt.dataset.rt);
      if (!ok) { var nt = $('#rtnote'); if (nt) nt.textContent = 'Your free trial test has been used in this browser. Choose a paid test or reset the demo locks.'; }
      if (rt.tagName === 'BUTTON') goBuild();
    }
    if (rs) { e.preventDefault(); resetDemo(); }
    if (cp) { var inp = cp.parentElement.querySelector('input'); inp.select(); try { document.execCommand('copy'); cp.textContent = 'Copied ✓'; } catch (x) { cp.textContent = 'Press Ctrl+C'; } }
    if (e.target.closest('[data-reveal]') && trialSnap) {
      showReport(trialSnap, '<div class="okbar">⚡ Demo preview of the report that arrives by email within hours.</div>');
      var up = document.createElement('div'); up.className = 'lockmsg'; up.innerHTML = '<b>🔒 You have used your free trial test.</b><p>Run more tests with Standard (2 options), Premium (3–4 options) or a Full Custom Survey.</p><button type="button" class="btn small" data-rt="std">Build a paid test &darr;</button>';
      $('#report').appendChild(up);
    }
    var stb = e.target.closest('[data-soltab]');
    if (stb) { [].forEach.call(document.querySelectorAll('.soltab'), function (x) { var on = x === stb; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); }); $('#sol-visual').hidden = stb.dataset.soltab !== 'visual'; $('#sol-survey').hidden = stb.dataset.soltab !== 'survey'; }
    if (mo) openModal(mo.dataset.modal);
    if (e.target === $('#modal') || e.target.id === 'mclose') $('#modal').close();
  });
  /* ---------- hero product walkthrough (auto-playing demo) ---------- */
  (function heroDemo() {
    var box = document.getElementById('demo'); if (!box) return;
    var steps = ['Write a question', 'Add your options', 'Choose an audience', 'Collect responses', 'Get AI insights'], cur = 0, timer = null, tt = null, held = false;
    var Q = 'Which logo feels more trustworthy?', reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var reasons = [['B', 'Option B looks more established and professional.'], ['B', 'B feels warm and has more character. I would trust it.'], ['A', 'A is clean and easy to read, but B is more memorable.'], ['B', 'I like A, but B stands out more.'], ['B', 'B has a handcrafted feel that fits the brand.']];
    function qbox(typed) { return '<div class="dq"><small>Question</small><div id="dqt">' + (typed ? '' : esc(Q)) + '</div></div>'; }
    function oc(i, o) {
      var L = 'AB'[i], img = o.img ? '<div class="dopt' + (o.win ? ' win' : '') + '">' + (o.win ? '<span class="dwin">Winner</span>' : '') + svg(ART.logo[i], 'Logo ' + L) + '</div>' : '<div class="dopt empty">+ Add image</div>';
      return '<div class="doc">' + img + '<div class="dof"><span class="dl' + (i ? ' b' : '') + '">' + L + '</span><b>Option ' + L + '</b><em id="dv' + i + '">' + (o.v || 0) + ' votes</em></div><div class="dbar"><i id="db' + i + '" style="width:' + (o.p || 0) + '%"></i><b id="dp' + i + '">' + (o.p || 0) + '%</b></div></div>';
    }
    function rightPanel(state, list) {
      var badge = state === 'draft' ? 'Draft' : state === 'live' ? 'Live' : 'Complete';
      var body = state === 'draft' ? '<p class="dempty">Written feedback from real people appears here once your test is live.</p>' : '<div id="dlist">' + list.map(function (r, i) { return '<div class="dr" style="animation-delay:' + (i * 0.25) + 's"><span class="dl' + (r[0] === 'B' ? ' b' : '') + '">' + r[0] + '</span>' + esc(r[1]) + '</div>'; }).join('') + '</div>';
      return '<div class="drh"><b>Responses</b><span class="dbadge ' + state + '">' + badge + '</span></div>' + body;
    }
    function panel(n) {
      var Lh, R;
      if (n === 0) { Lh = qbox(!reduce) + '<div class="dopts">' + oc(0, {}) + oc(1, {}) + '</div>'; R = rightPanel('draft'); }
      else if (n === 1) { Lh = qbox(false) + '<div class="dopts">' + oc(0, { img: 1 }) + oc(1, { img: 1 }) + '</div>'; R = rightPanel('draft'); }
      else if (n === 2) {
        Lh = qbox(false) + '<div class="dopts sm">' + oc(0, { img: 1 }) + oc(1, { img: 1 }) + '</div><div class="daud"><small>Audience size</small><div class="dsl"><i style="left:72%"></i></div><div class="dsz"><span>15</span><span>30</span><span>50</span><b>100 people</b><span>200</span></div><small>Audience traits</small><div class="dchips"><span class="on">🌍 Tier 1</span><span class="on">All genders</span><span>+ Age</span><span>+ Country</span><span>+ Elite reviewers</span></div><div class="dlaunch"><span class="mono">Total <b>$100</b> · within hours</span><button type="button" tabindex="-1">Launch test</button></div></div>';
        R = rightPanel('draft');
      } else if (n === 3) { Lh = qbox(false) + '<div class="dopts">' + oc(0, { img: 1 }) + oc(1, { img: 1 }) + '</div><div class="dhint mono" id="dpt">Verified reviewers voting… 0 / 100</div>'; R = rightPanel('live', []); }
      else { Lh = qbox(false) + '<div class="dopts">' + oc(0, { img: 1, v: 38, p: 38 }) + oc(1, { img: 1, win: 1, v: 62, p: 62 }) + '</div><div class="dai"><span class="dtag">AI INSIGHTS</span><p>Option B wins, 62% to 38%. People call it more established, warmer and more memorable. Recommendation: go with B.</p></div>'; R = rightPanel('done', reasons); }
      return [Lh, R];
    }
    function typeQ() { var el = document.getElementById('dqt'), k = 0; if (!el) return; tt = setInterval(function () { k++; el.textContent = Q.slice(0, k); if (k >= Q.length) clearInterval(tt); }, 38); }
    function runVotes() {
      var k = 0, list = document.getElementById('dlist');
      tt = setInterval(function () {
        k += 4; if (k > 100) k = 100;
        var a = Math.round(k * 0.38), bb = k - a;
        [[0, a], [1, bb]].forEach(function (x) { var v = document.getElementById('dv' + x[0]), p = document.getElementById('dp' + x[0]), bar = document.getElementById('db' + x[0]), pc = k ? Math.round(x[1] / k * 100) : 0; if (v) v.textContent = x[1] + ' votes'; if (p) p.textContent = pc + '%'; if (bar) bar.style.width = pc + '%'; });
        var t = document.getElementById('dpt'); if (t) t.textContent = k >= 100 ? 'Done: 100 verified votes' : 'Verified reviewers voting… ' + k + ' / 100';
        var want = Math.min(reasons.length, Math.floor(k / 22)), cur2 = list ? list.children.length : 0;
        if (list && want > cur2) { var r = reasons[cur2]; var d = document.createElement('div'); d.className = 'dr'; d.innerHTML = '<span class="dl' + (r[0] === 'B' ? ' b' : '') + '">' + r[0] + '</span>' + esc(r[1]); list.appendChild(d); }
        if (k >= 100) clearInterval(tt);
      }, 90);
    }
    function show(n) {
      cur = n; clearInterval(tt);
      var p = panel(n); document.getElementById('dleft').innerHTML = p[0]; document.getElementById('dright').innerHTML = p[1];
      [].forEach.call(box.querySelectorAll('.dstep'), function (s, i) { s.classList.toggle('on', i === n); s.classList.toggle('done', i < n); });
      if (!reduce) { if (n === 0) typeQ(); if (n === 3) runVotes(); }
      else if (n === 3) { var t = document.getElementById('dpt'); if (t) t.textContent = 'Done: 100 verified votes'; }
    }
    function loop() { clearTimeout(timer); if (reduce || held) return; timer = setTimeout(function () { show((cur + 1) % 5); loop(); }, cur === 4 ? 5600 : (cur === 0 ? 3800 : (cur === 3 ? 4200 : 3200))); }
    box.querySelector('.dsteps').innerHTML = steps.map(function (s, i) { return '<button type="button" class="dstep" data-ds="' + i + '"><i></i><span>' + s + '</span></button>'; }).join('');
    box.addEventListener('click', function (e) { var bt = e.target.closest('[data-ds]'); if (bt) { held = true; clearTimeout(timer); show(+bt.dataset.ds); } });
    box.addEventListener('mouseenter', function () { held = true; clearTimeout(timer); });
    box.addEventListener('mouseleave', function () { held = false; loop(); });
    show(0); loop();
  })();
  (function menuToggle() {
    var bg = document.getElementById('burger'), nv = document.querySelector('.nav'); if (!bg) return;
    bg.addEventListener('click', function () { var o = nv.classList.toggle('open'); bg.setAttribute('aria-expanded', o); });
    document.addEventListener('click', function (e) { if (nv.classList.contains('open') && (e.target.closest('.menu a') || (!e.target.closest('.menu') && !e.target.closest('#burger')))) { nv.classList.remove('open'); bg.setAttribute('aria-expanded', 'false'); } });
  })();
  /* ================= v2: views (Home / Examples / Free test / Dashboard) ================= */
  var K_ACC = 'bp_accounts', K_SES = 'bp_session';
  function accounts() { try { return JSON.parse(store.get(K_ACC) || '{}'); } catch (e) { return {}; } }
  function saveAcc(a) { store.set(K_ACC, JSON.stringify(a)); }
  function me() { var em = store.get(K_SES); return em ? (accounts()[em] || null) : null; }
  function domOf(em) { return em.split('@')[1].toLowerCase(); }
  function domainTaken(dom) { return Object.keys(accounts()).some(function (k) { return domOf(k) === dom; }); }

  var FTYPES = {
    logo: { n: 'Logo test', ic: '🏷️', d: 'Which logo do people prefer?', asset: 'logo', vis: true, names: ['Blue shield mark', 'Orange spark mark'], q: 'Which logo feels more trustworthy?' },
    name: { n: 'Brand name test', ic: '✍️', d: 'Which name works best?', asset: 'name', vis: false, names: ['Zorvo', 'Lumeo', 'Pelto'], q: 'Which brand name do you prefer?' },
    slogan: { n: 'Slogan test', ic: '💬', d: 'Which message convinces more?', asset: 'slogan', vis: false, names: ['Wake up to better.', 'Small batch, big mornings.'], q: 'Which slogan sounds more convincing?' },
    ad: { n: 'Ad test', ic: '📣', d: 'Which ad would people click?', asset: 'ad', vis: true, names: ['Dark + headline', 'Product + discount'], q: 'Which ad would make you more likely to click on it?' },
    landing: { n: 'Landing page', ic: '🖥️', d: 'Which page converts more visitors?', asset: 'landing', vis: true, names: ['Headline first', 'Image first'], q: 'Which landing page would make you more likely to sign up?' },
    subject: { n: 'Email subject line', ic: '✉️', d: 'Which subject gets opened?', asset: 'subject', vis: false, names: ['Your cart is waiting for you', '20% off ends tonight'], q: 'Which subject line would make you open this email?' },
    adcopy: { n: 'Ad copy', ic: '📝', d: 'Which ad text gets the click?', asset: 'adcopy', vis: false, names: ['Fresh coffee, delivered weekly', 'Never run out of great coffee'], q: 'Which ad text would make you click?' },
    cta: { n: 'Button text (CTA)', ic: '👆', d: 'Which button text converts?', asset: 'cta', vis: false, names: ['Get started free', 'Try it now'], q: 'Which button text would you click?' },
    compete: { n: 'Compare with competitors', ic: '⚔️', d: 'Your product vs rivals: what would people choose?', asset: '', vis: true, names: ['Your product', 'Competitor A', 'Competitor B'], q: '' }
  };
  var FORDER = ['logo', 'name', 'slogan', 'subject', 'adcopy', 'cta', 'ad', 'landing', 'compete'];
  var COMPETE_Q = { ecom: 'When shopping online, which product would you be more likely to buy?', apps: 'Which game would you be more likely to download?', biz: 'Which service would you choose for your business?', pub: 'Which book would you pick up first?' };
  var COMPETE_ASSET = { ecom: 'product', apps: 'icon', biz: 'logo', pub: 'cover' };
  var FMK = [['t1', 'Tier 1', 'USA, UK, Germany, Canada'], ['t2', 'Tier 2', 'France, Spain, Japan'], ['t3', 'Tier 3', 'Brazil, India, Poland, Serbia'], ['glob', 'All Markets', 'Mixed, 150+ countries']];
  function mkName(k) { for (var i = 0; i < FMK.length; i++) { if (FMK[i][0] === k) return FMK[i][1]; } return 'Tier 3'; }
  var F = { mk: 't3', ind: 'ecom', type: 'logo', q: '', opts: [], img: {}, name: '', email: '', size: '', co: '', err: {} };
  function freeType(t) { F.type = t; F.q = t === 'compete' ? COMPETE_Q[F.ind] : FTYPES[t].q; F.opts = FTYPES[t].names.slice(); F.img = {}; }
  function freeInd(k) { F.ind = k; if (F.type === 'compete') F.q = COMPETE_Q[k]; }
  freeType('logo');

  function synth(t) {
    var T = FTYPES[t.type], n = t.opts.length, asset = t.type === 'compete' ? COMPETE_ASSET[t.ind] : T.asset;
    return { rt: n > 2 ? 'prem' : 'std', nopt: n, ind: t.ind, asset: asset, q: t.q, a: t.opts[0], b: t.opts[1], c: t.opts[2] || '', d: t.opts[3] || '', img: t.img || {} };
  }
  function simShares(n, rand) {
    var raw = [], i; for (i = 0; i < n; i++) { var v = 0.35 + rand(); raw.push(v * v); }
    var sum = raw.reduce(function (x, y) { return x + y; }, 0), sh = raw.map(function (x) { return Math.round(x / sum * 100); });
    sh[sh.indexOf(Math.max.apply(null, sh))] += 100 - sh.reduce(function (x, y) { return x + y; }, 0);
    return sh;
  }
  var FREE_N = 50;
  function freeCounts(pc, N) {
    var raw = pc.map(function (p) { return p * N / 100; }), c = raw.map(Math.floor), left = N - c.reduce(function (x, y) { return x + y; }, 0);
    raw.map(function (r, i) { return i; }).sort(function (x, y) { return (raw[y] - c[y]) - (raw[x] - c[x]); }).slice(0, left).forEach(function (i) { c[i]++; });
    var o = c.map(function (v, i) { return i; }).sort(function (x, y) { return c[y] - c[x]; });
    if (c[o[0]] === c[o[1]] && c[o[1]] > 0) { c[o[0]]++; c[o[c.length - 1]] = Math.max(0, c[o[c.length - 1]] - 1); if (c.reduce(function (x, y) { return x + y; }, 0) !== N) { c[o[1]]--; c[o[c.length - 1]]++; } }
    return c;
  }
  /* "What voters said": written opinions from the Voter app (same browser/domain) plus clearly marked samples */
  function opinionsBlock(t, topI) {
    var brand = ((me() || {}).company || 'Demo Brand Co.').slice(0, 30), real = [], L = ['A', 'B', 'C', 'D'], w = L[topI] || 'B';
    try { real = JSON.parse(store.get('bp_opinions') || '[]').filter(function (o) { return o.brand === brand && o.text; }).reverse().slice(0, 8); } catch (x) { real = []; }
    var samples = ['Option ' + w + ' looks clearer and is easier to understand at a glance.', 'I would trust ' + w + ' more. It feels more professional.', w + ' stands out more. The other option blends in.', 'Hard to choose, but ' + w + ' feels more memorable.'];
    var row = function (txt, tag) { return '<div style="padding:10px 12px;border:1px solid #E2E8F0;border-radius:10px;margin:6px 0;background:#fff"><span style="font-size:12px;color:#64748B;font-weight:600">' + tag + '</span><div>' + esc(txt) + '</div></div>'; };
    var html = '<h4>What voters said</h4>';
    if (real.length) html += '<p class="mono fine">Written by voters in the Voter app (demo, same browser).</p>' + real.map(function (o) { return row(o.text, '🗣️ Voter opinion · ' + esc(o.date || '')); }).join('');
    if (real.length < 3) html += '<p class="mono fine">' + (real.length ? 'More sample opinions (simulated):' : 'No written opinions yet. Sample opinions (simulated):') + '</p>' + samples.slice(0, 4 - real.length).map(function (s) { return row(s, 'Sample'); }).join('');
    return html + '<p class="mono fine">In a real test, every voter writes a short opinion that explains their choice.</p>';
  }
  function freeReport(t) {
    var s = synth(t), n = t.opts.length, rand = rng(hash(t.q + '|' + t.opts.join('|') + t.ind)), valid = FREE_N, L = ['A', 'B', 'C', 'D'], sh = freeCounts(simShares(n, rand), FREE_N).map(function (c) { return c * 100 / FREE_N; });
    var ord = sh.map(function (v, i) { return i; }).sort(function (x, y) { return sh[y] - sh[x]; }), topI = ord[0], secI = ord[1], gap = sh[topI] - sh[secI];
    var wr = IND[t.ind].r.map(function () { return 0.4 + rand(); }), wrs = wr.reduce(function (x, y) { return x + y; }, 0);
    var rr = IND[t.ind].r.map(function (r, i) { return { r: r, p: Math.round(wr[i] / wrs * 100) }; }).sort(function (x, y) { return y.p - x.p; });
    return resultCards(s, sh, valid) +
      
      '<h4>Why people chose the winner</h4>' + rr.map(function (x) { return '<div class="rrow"><span class="rn wide">' + esc(x.r) + '</span><div class="rb"><i style="width:' + x.p * 2 + '%"></i></div><b>' + x.p + '%</b></div>'; }).join('') +
      opinionsBlock(t, topI) + '<div class="lockmsg"><b>🔒 Country, gender and age breakdowns</b><p>50 votes are a quick first signal. Breakdowns by country, gender and age need 100+ votes and come with paid tests.</p></div>' +
      '<p class="mono fine">Simulated in your browser for this demo, not a real result. A real free test collects 50 verified votes, a quick first signal.</p>' +
      '<div class="upgrade"><div><b>Want more votes, other countries or Elite reviewers?</b><p>Run a paid test from $0.50 per vote, or a full market survey.</p></div><a class="btn yel" href="#build">Build a paid test &rarr;</a></div>';
  }

  /* ---------- Examples ---------- */
  var EXS = {
    ecom: { label: '🛒 E-Commerce', items: [
      { t: 'Competitor test', type: 'compete', ind: 'ecom', d: 'Your product against three rivals: which one would shoppers buy?', s: { rt: 'prem', nopt: 4, asset: 'product', q: 'When shopping online, which product would you be more likely to buy, and why?', a: 'Your pouch', b: 'Competitor A', c: 'Competitor B', d: 'Competitor C', img: {} }, sh: [3, 51, 41, 5], v: 100 },
      { t: 'Packaging test', type: 'compete', ind: 'ecom', d: 'Same product, two package designs.', s: { rt: 'std', nopt: 2, asset: 'pack', q: 'Which package would you pick off the shelf?', a: 'Teal pack', b: 'Pink pack', img: {} }, sh: [64, 36], v: 100 }] },
    logo: { label: '🏷️ Logos', items: [
      { t: 'Logo test', type: 'logo', ind: 'biz', d: 'Which logo do people prefer?', s: { rt: 'std', nopt: 2, asset: 'logo', q: 'Which logo do you prefer?', a: 'Blue shield mark', b: 'Orange spark mark', img: {} }, sh: [40, 60], v: 50 },
      { t: 'Logo trust test', type: 'logo', ind: 'biz', d: 'Which logo feels more trustworthy to buyers?', s: { rt: 'std', nopt: 2, asset: 'logo', q: 'Which logo feels more trustworthy?', a: 'Blue shield mark', b: 'Orange spark mark', img: {} }, sh: [28, 72], v: 400 }] },
    name: { label: '✍️ Names & domains', items: [
      { t: 'Brand name test', type: 'name', ind: 'biz', d: 'Three names for a cat veterinarian.', s: { rt: 'prem', nopt: 3, asset: 'name', q: 'Which business name do you prefer for a cat veterinarian?', a: 'Dr. Cat', b: 'Dorris Animal Hospital', c: 'City Kitty Care', img: {} }, sh: [20, 27, 53], v: 100 },
      { t: 'Domain name test', type: 'name', ind: 'biz', d: 'Four domain options.', s: { rt: 'prem', nopt: 4, asset: 'domain', q: 'Which domain name do you prefer for a cat veterinarian?', a: 'dr-cat.net', b: 'cat.vet', c: 'catdoc.life', d: 'cat-vets.com', img: {} }, sh: [13, 43, 3, 41], v: 100 },
      { t: 'Slogan test', type: 'slogan', ind: 'ecom', d: 'Which message convinces more?', s: { rt: 'std', nopt: 2, asset: 'slogan', q: 'Which slogan sounds more convincing?', a: 'Wake up to better.', b: 'Small batch, big mornings.', img: {} }, sh: [41, 59], v: 200 }] },
    ads: { label: '📣 Ads & video', items: [
      { t: 'Display ad test', type: 'compete', ind: 'ecom', d: 'Which ad would people click?', s: { rt: 'prem', nopt: 3, asset: 'ad', q: 'Which ad would make you more likely to click on it, and why?', a: 'Dark + headline', b: 'Product + discount', c: 'Free delivery', img: {} }, sh: [12, 59, 29], v: 100 },
      { t: 'YouTube thumbnail test', type: 'compete', ind: 'pub', d: 'Which thumbnail gets the click?', s: { rt: 'std', nopt: 2, asset: 'thumb', q: 'Which thumbnail would make you more likely to click on the YouTube video?', a: 'Play button', b: 'Face and text', img: {} }, sh: [47, 53], v: 30 }] },
    land: { label: '🖥️ Landing pages', items: [
      { t: 'Landing page test', type: 'landing', ind: 'biz', d: 'Which page would make visitors sign up?', s: { rt: 'std', nopt: 2, asset: 'landing', q: 'Which landing page would make you more likely to sign up?', a: 'Headline first', b: 'Image first', img: {} }, sh: [38, 62], v: 100 }] },
    other: { label: '✨ Others', items: [
      { t: 'Email subject line test', type: 'subject', ind: 'ecom', d: 'Which subject line gets the email opened?', s: { rt: 'std', nopt: 2, asset: 'subject', q: 'Which subject line would make you open this email?', a: 'Your cart is waiting for you', b: '20% off ends tonight', img: {} }, sh: [35, 65], v: 100 },
      { t: 'Ad copy test', type: 'adcopy', ind: 'ecom', d: 'Which ad text gets the click?', s: { rt: 'std', nopt: 2, asset: 'adcopy', q: 'Which ad text would make you click?', a: 'Fresh coffee, delivered weekly', b: 'Never run out of great coffee', img: {} }, sh: [57, 43], v: 100 },
      { t: 'Button text (CTA) test', type: 'cta', ind: 'biz', d: 'Which button text gets the tap?', s: { rt: 'std', nopt: 2, asset: 'cta', q: 'Which button text would you click?', a: 'Get started free', b: 'Try it now', img: {} }, sh: [61, 39], v: 100 }] },
    game: { label: '🎮 Gaming', items: [
      { t: 'App icon test', type: 'compete', ind: 'apps', d: 'Which store icon wins the install?', s: { rt: 'std', nopt: 2, asset: 'icon', q: 'Which app store icon would make you most likely to download and play this mobile game?', a: 'Purple sword icon', b: 'Green creature icon', img: {} }, sh: [52, 48], v: 100 }] }
  };
  var DET = {
    'Competitor test': ['the resealable zip looks practical', 'the natural kraft pouch feels organic', 'the 12 oz label is easy to read'],
    'Packaging test': ['the teal stands out on a shelf', 'the matte finish feels premium', 'the front label is simple and clear'],
    'Logo test': ['the bold orange stands out', 'the spark shape is memorable', 'it stays readable at small size'],
    'Logo trust test': ['the warm orange feels friendly', 'the spark shape is memorable', 'it stays clear at small size'],
    'Brand name test': ['the name sounds friendly and local', 'it is easy to remember and spell', '“Kitty Care” says what the business does'],
    'Domain name test': ['it is short and easy to type', '“.vet” tells you what the business is', 'it is easy to remember'],
    'Slogan test': ['“big mornings” feels energetic', 'it hints at small-batch quality', 'it is short and easy to remember'],
    'Display ad test': ['the discount is clear at a glance', 'the product photo is large and sharp', 'the button is easy to spot'],
    'YouTube thumbnail test': ['the face grabs attention', 'the big text is readable on a phone', 'it shows what the video is about'],
    'Landing page test': ['the headline is clear right away', 'the button is easy to find', 'it looks trustworthy'],
    'Email subject line test': ['“tonight” creates urgency', 'the discount is stated up front', 'it is short and easy to read'],
    'Ad copy test': ['it says what you get in a few words', 'the benefit is easy to understand', 'it sounds friendly, not pushy'],
    'Button text (CTA) test': ['“free” removes the risk', 'it is short and clear', 'it tells you what happens next'],
    'App icon test': ['the sword reads clearly at small size', 'the purple stands out in the store', 'it looks like an action game']
  };
  var EX_ORDER = ['ecom', 'logo', 'name', 'ads', 'land', 'game', 'other'], exKey = 'ecom';
  function renderExamples() {
    $('#extabs').innerHTML = EX_ORDER.map(function (k) { return '<button type="button" class="soltab' + (k === exKey ? ' on' : '') + '" data-extab="' + k + '">' + EXS[k].label + '</button>'; }).join('');
    $('#expanel').innerHTML = EXS[exKey].items.map(function (it) {
      it.s.ind = it.ind; it.s.det = DET[it.t];
      return '<article class="exitem"><div class="exhead"><div><h3>' + esc(it.t) + '</h3><p>' + esc(it.d) + '</p></div><a class="btn small" href="#free" data-try="' + it.type + '" data-tryind="' + it.ind + '">Try this free &rarr;</a></div>' + resultCards(it.s, it.sh, it.v) + '<p class="mono fine">Simulated example. Real results show real votes from verified reviewers.</p></article>';
    }).join('');
  }

  /* ---------- Free test (new tab) ---------- */
  var freeDone = null;
  function chips(list, cur, attr) { return list.map(function (k) { return '<button type="button" class="chip' + (k === cur ? ' on' : '') + '" ' + attr + '="' + k + '">' + (attr === 'data-find' ? '<span>' + IND[k].ic + '</span>' + IND[k].n : k) + '</button>'; }).join(''); }
  function renderFree() {
    var el = $('#freeflow'), u = me();
    if (freeDone) { el.innerHTML = freeDonePanel(freeDone); return; }
    if (u && u.tests.length) {
      el.innerHTML = '<div class="okbar">You already ran your free test (1 per company). <a href="#dash">Open your dashboard &rarr;</a></div><div class="lockmsg"><b>Want to run more?</b><p>Build a paid test from $0.50 per vote, or a full survey for any market.</p><a class="btn small" href="#build">Build a paid test &darr;</a></div>';
      return;
    }
    var T = FTYPES[F.type], n = F.opts.length, vis = T.vis;
    var optHtml = F.opts.map(function (v, i) {
      var lab = F.type === 'compete' ? (i === 0 ? 'Your product' : 'Competitor ' + 'ABC'[i - 1]) : F.type === 'logo' ? 'Logo ' + 'AB'[i] : F.type === 'name' ? 'Name ' + (i + 1) : F.type === 'ad' ? 'Ad ' + 'AB'[i] : F.type === 'slogan' ? 'Slogan ' + 'AB'[i] : F.type === 'landing' ? 'Page ' + 'AB'[i] : 'Option ' + 'AB'[i];
      return '<div class="fopt"><label for="fo' + i + '">' + lab + '</label><input id="fo' + i + '" data-fo="' + i + '" maxlength="60" value="' + esc(v) + '">' + (vis ? '<label class="upl">Or upload your image <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" data-fup="' + i + '"></label>' + (F.img['abcd'[i]] ? '<img class="upimg thumbs" src="' + F.img['abcd'[i]] + '" alt="">' : '') : '') + '</div>';
    }).join('');
    var e = F.err;
    el.innerHTML =
      '<div class="fstep"><span class="sn">1</span><b>Choose your industry</b></div><div class="chips">' + chips(IND_ORDER, F.ind, 'data-find') + '</div>' +
      '<div class="fstep"><span class="sn">2</span><b>What do you want to test?</b></div><div class="ftypes">' + FORDER.map(function (k) { var x = FTYPES[k]; return '<button type="button" class="ftype' + (k === F.type ? ' on' : '') + '" data-ftype="' + k + '"><i>' + x.ic + '</i><b>' + x.n + '</b><span>' + x.d + '</span></button>'; }).join('') + '</div>' +
      '<div class="fstep"><span class="sn">3</span><b>Set up your test</b></div><label for="fq">Question people will answer</label><input id="fq" maxlength="110" value="' + esc(F.q) + '"><div class="fopts n' + n + '">' + optHtml + '</div>' +
      (e.opts ? '<p class="err">' + esc(e.opts) + '</p>' : '') +
      '<p class="mono fine" style="margin:14px 0 6px">Market for your free test (50 votes from one market)</p><div class="chips">' + FMK.map(function (m) { return '<button type="button" class="chip' + (F.mk === m[0] ? ' on' : '') + '" data-fmk="' + m[0] + '"><span>🌍</span>' + m[1] + ' · ' + m[2] + '</button>'; }).join('') + '</div>' +
      '<div class="fstep"><span class="sn">4</span><b>Where should we send the results?</b></div><p class="muted small">Free registration, no credit card. Work email only (Gmail, Yahoo and Hotmail are not accepted), 1 free test per company. 50 random verified reviewers from the market you chose vote, and your results usually arrive by email within hours and in your dashboard.</p>' +
      '<div class="two"><div><label for="fname">Full name</label><input id="fname" autocomplete="off" placeholder="First and last name" value="' + esc(F.name) + '">' + (e.name ? '<p class="err">' + esc(e.name) + '</p>' : '') + '</div><div><label for="femail">Work email</label><input id="femail" type="email" autocomplete="off" placeholder="name@company.com" value="' + esc(F.email) + '">' + (e.email ? '<p class="err">' + e.email + '</p>' : '') + '</div>' +
      '<div><label for="fsize">Business size</label><select id="fsize"><option value="">Select your size</option>' + [['solo', 'Solo Founder / Creator'], ['small', 'Small Business (2–10)'], ['growing', 'Growing Business (11–50)'], ['mid', 'Mid-Market (51–250)'], ['ent', 'Enterprise (250+)']].map(function (o) { return '<option value="' + o[0] + '"' + (F.size === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' + (e.size ? '<p class="err">' + esc(e.size) + '</p>' : '') + '</div><div><label for="fco">Company name <span class="opt-l">Optional</span></label><input id="fco" autocomplete="off" value="' + esc(F.co) + '"></div></div>' +
      '<button type="button" class="btn wide" data-fsubmit="1" style="margin-top:18px">Start my free test &rarr;</button><p class="mono fine">Demo only: nothing is sent or charged. Locks are simulated in this browser.</p>';
  }
  function freeSubmit() {
    var e = {}, em = F.email.trim(), nm = F.name.trim(), emOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em), dom = emOk ? domOf(em) : '';
    if (!F.q.trim()) e.opts = 'Please write the question.';
    else if (F.opts.some(function (v) { return !v.trim(); })) e.opts = 'Please fill in every option.';
    if (!/\S+\s+\S+/.test(nm)) e.name = 'Please enter first and last name.';
    if (!emOk) e.email = 'Please enter a valid work email.';
    else if (FREE_DOMAINS.indexOf(dom) >= 0) e.email = 'Please use your work email. Free providers (Gmail, Yahoo, Hotmail and similar) are not accepted.';
    else if (domainTaken(dom)) e.email = 'This company already has an account. <a href="#dash">Log in to see your dashboard</a>.';
    if (!F.size) e.size = 'Please choose your business size.';
    F.err = e;
    if (Object.keys(e).length) { renderFree(); var f = document.querySelector('#freeflow .err'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    var acc = accounts(), t = { id: Date.now(), type: F.type, ind: F.ind, q: F.q.trim(), opts: F.opts.map(function (v) { return v.trim(); }), img: JSON.parse(JSON.stringify(F.img)), mk: F.mk, created: Date.now(), readyAt: Date.now() + 30 * 60000 };
    acc[em.toLowerCase()] = { email: em.toLowerCase(), name: nm, size: F.size, company: F.co.trim(), tests: [t] };
    try { saveAcc(acc); } catch (x) { /* storage full */ }
    if (!accounts()[em.toLowerCase()]) { t.img = {}; acc[em.toLowerCase()].tests = [t]; saveAcc(acc); }
    store.set(K_SES, em.toLowerCase()); store.set(K_FREE, '1');
    F.err = {}; freeDone = t.id; renderAuth(); renderFree(); window.scrollTo(0, 0);
  }
  function findTest(id) { var u = me(); if (!u) return null; for (var i = 0; i < u.tests.length; i++) { if (u.tests[i].id === id) return u.tests[i]; } return null; }
  function testStatus(t) {
    var left = Math.ceil((t.readyAt - Date.now()) / 60000), total = 30, pct = Math.max(4, Math.min(96, Math.round((1 - left / total) * 100)));
    if (left <= 0) return '<div class="tstate ready"><b>✅ Results ready</b></div>' + freeReport(t);
    return '<div class="tstate wait"><b>⏳ Collecting votes from 50 verified reviewers</b><p>Usually ready within hours. We will email you at <b>' + esc((me() || {}).email || 'your work email') + '</b> and show it here.</p><div class="pgbar"><i style="width:' + pct + '%"></i></div><button type="button" class="btn" data-fast="' + t.id + '">⚡ Demo: reveal results now</button></div>';
  }
  function sendLink(t) {
    if (t.opts.length < 2) return '';
    var href = handoff({ brand: ((me() || {}).company || 'Demo Brand Co.').slice(0, 30), q: t.q.slice(0, 90), a: t.opts[0].slice(0, 60), b: t.opts[1].slice(0, 60), votes: FREE_N, market: mkName(t.mk), plan: 'free', imgA: t.img.a || '', imgB: t.img.b || '' });
    return '<p class="mono fine">Want to see it as a voter? It shows up in the Voter app dashboard as a <b>New Brand Challenge</b>.</p><a class="btn alt2" href="' + esc(href) + '" target="_blank" rel="noopener">Send to my Voter dashboard &#8599;</a>';
  }
  function freeDonePanel(id) {
    var t = findTest(id); if (!t) { freeDone = null; return ''; }
    var vl = '';
    if (t.opts.length >= 2) { var href = handoff({ brand: ((me() || {}).company || 'Demo Brand Co.').slice(0, 30), q: t.q.slice(0, 90), a: t.opts[0].slice(0, 60), b: t.opts[1].slice(0, 60), votes: FREE_N, market: mkName(t.mk), plan: 'free', imgA: t.img.a || '', imgB: t.img.b || '' }); vl = '<a class="btn alt2" href="' + esc(href) + '" target="_blank" rel="noopener">Send to my Voter dashboard &#8599;</a>'; }
    return '<div class="okbar">✅ Your free test is live! Results will be emailed to <b>' + esc((me() || {}).email) + '</b> within hours and will also appear below and in your dashboard.<small class="mono">Demo only: nothing is actually sent.</small></div><h3 class="ftitle">' + esc(FTYPES[t.type].n) + ' · ' + esc(IND[t.ind].n) + ' · ' + esc(mkName(t.mk)) + '</h3><p class="muted">' + esc(t.q) + '</p><div id="freeres">' + testStatus(t) + '</div><div class="actions" style="flex-direction:row;flex-wrap:wrap">' + '<a class="btn" href="#dash">Open my dashboard &rarr;</a>' + vl + '</div>';
  }

  /* ---------- Dashboard ---------- */
  function renderDash() {
    var el = $('#dashbody'), u = me();
    if (!u) {
      el.innerHTML = '<div class="logincard"><h3>Log in to your dashboard</h3><p class="muted small">See all your tests and results in one place. Demo login: enter the work email you registered with.</p><label for="lemail">Work email</label><input id="lemail" type="email" autocomplete="off" placeholder="name@company.com"><p class="err" id="lerr" hidden></p><button type="button" class="btn wide" data-login="1" style="margin-top:14px">Log in</button><p class="mono fine">No account yet? <a href="#free">Start a free test</a> to create one.</p></div>';
      return;
    }
    var tests = u.tests.slice().sort(function (a, b) { return b.created - a.created; }), ready = tests.filter(function (t) { return t.readyAt <= Date.now(); }).length;
    el.innerHTML = '<div class="dhead"><div><h3>Welcome, ' + esc(u.name.split(' ')[0]) + '</h3><p class="muted small">' + esc(u.email) + ' · Free plan</p></div><div class="dact"><a class="btn small" href="#build">Build a paid test</a><button type="button" class="ulink" data-logout="1">Log out</button></div></div>' +
      '<div class="dstats"><div><b>' + tests.length + '</b><span>tests run</span></div><div><b>' + ready + '</b><span>results ready</span></div><div><b>' + (tests.length ? '0' : '1') + '</b><span>free tests left</span></div></div>' +
      '<h4>Your tests</h4>' + tests.map(function (t, i) { var r = t.readyAt <= Date.now(); return '<details class="tcard"' + (i === 0 ? ' open' : '') + '><summary><span class="tsum"><b>' + esc(FTYPES[t.type].n) + ' · ' + esc(IND[t.ind].n) + '</b><span>' + esc(t.q) + '</span></span><i class="chipst ' + (r ? 'ready' : 'wait') + '">' + (r ? 'Results ready' : 'Collecting votes') + '</i></summary><div class="tbody" id="tb' + t.id + '">' + testStatus(t) + sendLink(t) + '</div></details>'; }).join('') +
      '<div class="lockmsg"><b>🔓 Free plan</b><p>Your free test is used. Upgrade by running a paid test: more votes, any country tier, Elite reviewers and full surveys.</p><a class="btn small" href="#build">Build a paid test &rarr;</a></div>';
  }

  /* ---------- auth + router ---------- */
  function renderAuth() {
    var ab = $('#authbox'), u = me();
    ab.hidden = false; var dl = document.getElementById('dashlink'); if (dl) dl.hidden = !u;
    ab.innerHTML = u ? '<span class="mono">✓ ' + esc(u.email) + '</span> <button type="button" class="ulink" data-logout="1">Log out</button>' : '<a class="ulink" href="#dash">Log in</a>';
  }
  function resetDemo() { [K_REG, K_FREE, K_DOMS, K_EMAIL, K_ACC, K_SES].forEach(function (k) { store.del(k); }); trialSnap = null; freeDone = null; F.err = {}; renderAuth(); update(); route(); }
  function route() {
    var h = (location.hash || '#home').slice(1), v = (h === 'examples' || h === 'free' || h === 'dash' || h === 'pricing' || h === 'partners') ? h : 'home';
    ['home', 'examples', 'free', 'dash', 'pricing', 'partners'].forEach(function (x) { $('#view-' + x).hidden = x !== v; });
    [].forEach.call(document.querySelectorAll('[data-nav]'), function (a) { a.classList.toggle('on', a.dataset.nav === v); });
    if (v === 'examples') renderExamples();
    if (v === 'free') { if (!me()) freeDone = null; renderFree(); }
    if (v === 'dash') renderDash();
    var el = v === 'home' && h !== 'home' ? document.getElementById(h) : null;
    if (el) setTimeout(function () { el.scrollIntoView(); }, 0); else window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  document.addEventListener('submit', function (e) { if (e.target.id === 'pform2') { e.preventDefault(); $('#pok2').hidden = false; } });
  document.addEventListener('click', function (e) {
    var x;
    if ((x = e.target.closest('[data-extab]'))) { exKey = x.dataset.extab; renderExamples(); }
    if ((x = e.target.closest('[data-try]'))) { freeDone = null; freeInd(x.dataset.tryind); freeType(x.dataset.try); }
    if ((x = e.target.closest('[data-fmk]'))) { F.mk = x.dataset.fmk; renderFree(); }
    if ((x = e.target.closest('[data-find]'))) { freeInd(x.dataset.find); renderFree(); }
    if ((x = e.target.closest('[data-ftype]'))) { freeType(x.dataset.ftype); F.err = {}; renderFree(); }
    if (e.target.closest('[data-fsubmit]')) freeSubmit();
    if ((x = e.target.closest('[data-fast]'))) { var t = findTest(+x.dataset.fast), a = accounts(), u = me(); if (t && u) { a[u.email].tests.forEach(function (q) { if (q.id === t.id) q.readyAt = Date.now(); }); saveAcc(a); if (freeDone) renderFree(); else renderDash(); } }
    if (e.target.closest('[data-login]')) {
      var em = ($('#lemail').value || '').trim().toLowerCase(), acc = accounts();
      if (acc[em]) { store.set(K_SES, em); renderAuth(); renderDash(); } else { var le = $('#lerr'); le.hidden = false; le.textContent = 'No account found for this email. Start a free test to create one.'; }
    }
    if ((x = e.target.closest('[data-plan]'))) { var pn = document.getElementById('plannote'); pn.hidden = false; pn.textContent = 'Demo only: the ' + x.dataset.plan + ' plan is not connected to checkout and nothing is charged. In the real product you would pay by card or invoice here.'; }
    if (e.target.closest('[data-logout]')) { store.del(K_SES); freeDone = null; renderAuth(); location.hash = '#home'; route(); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'fq') F.q = t.value;
    else if (t.dataset && t.dataset.fo !== undefined) F.opts[+t.dataset.fo] = t.value;
    else if (t.id === 'fname') F.name = t.value;
    else if (t.id === 'femail') F.email = t.value;
    else if (t.id === 'fco') F.co = t.value;
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'fsize') F.size = t.value;
    if (t.dataset && t.dataset.fup !== undefined) { var i = +t.dataset.fup; pickImage(t, function (u) { F.img['abcd'[i]] = u; renderFree(); }); }
  });

  initBuilder(); renderAuth(); route();
})();
