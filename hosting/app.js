/* BrandPulse - prototype. Vanilla JS, no backend, no build step.
   All data (accounts, coins, streaks, votes) lives in localStorage. DEMO ONLY: never use a real password. */
(function () {
  'use strict';

  /* =========================================================
     1. Storage (localStorage with in-memory fallback)
     ========================================================= */
  const mem = {};
  const store = {
    get(k) { try { const v = localStorage.getItem(k); if (v !== null) return v; } catch (e) {} return k in mem ? mem[k] : null; },
    set(k, v) { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) {} },
    del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) {} },
    wipe() { Object.keys(mem).forEach(k => delete mem[k]); try { localStorage.clear(); } catch (e) {} }
  };
  const readJSON = (k, d) => { try { const v = store.get(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const writeJSON = (k, v) => store.set(k, JSON.stringify(v));
  const getUsers = () => readJSON('ml_users', {});
  const saveUsers = u => writeJSON('ml_users', u);

  /* =========================================================
     2. Small helpers
     ========================================================= */
  const $ = s => document.querySelector(s);
  const fmt = n => Number(n).toLocaleString('en-US');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rnd = (a, b) => a + Math.random() * (b - a);

  function toast(msg, plain) {
    const root = $('#toast-root'); const t = document.createElement('div');
    t.className = 'toast' + (plain ? ' plain' : ''); t.textContent = tr(msg, true); root.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }
  function openModal(html, sticky) {
    $('#modal-root').innerHTML = '<div class="overlay" data-act="overlay"' + (sticky ? ' data-sticky="1"' : '') + '><div class="modal" role="dialog" aria-modal="true">' + html + '</div></div>'; applyLang();
  }
  function closeModal() { $('#modal-root').innerHTML = ''; }

  /* Dates: dayOffset lets the demo "start a new day" without waiting */
  function dayStr(offset) {
    const d = new Date(); d.setDate(d.getDate() + offset);
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

  /* =========================================================
     3. Countries and inline SVG flags (emoji flags do not render on Windows)
     ========================================================= */
  const COUNTRIES = [['US', 'United States'], ['GB', 'United Kingdom'], ['DE', 'Germany'], ['BR', 'Brazil'], ['IN', 'India'], ['RS', 'Serbia'],
    ['CA', 'Canada'], ['FR', 'France'], ['ES', 'Spain'], ['ID', 'Indonesia'], ['MX', 'Mexico'], ['PL', 'Poland'], ['JP', 'Japan']];
  const countryName = c => (COUNTRIES.find(x => x[0] === c) || [c, c])[1];
  function flag(c) {
    const s = inner => '<svg class="flag" viewBox="0 0 30 20" aria-label="' + esc(countryName(c)) + '" role="img">' + inner + '</svg>';
    switch (c) {
      case 'DE': return s('<rect width="30" height="7" fill="#000"/><rect y="6.67" width="30" height="6.67" fill="#d00"/><rect y="13.33" width="30" height="6.67" fill="#ffce00"/>');
      case 'RS': return s('<rect width="30" height="7" fill="#c6363c"/><rect y="6.67" width="30" height="6.67" fill="#0c4076"/><rect y="13.33" width="30" height="6.67" fill="#fff"/>');
      case 'FR': return s('<rect width="10" height="20" fill="#0055a4"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#ef4135"/>');
      case 'ES': return s('<rect width="30" height="20" fill="#aa151b"/><rect y="5" width="30" height="10" fill="#f1bf00"/>');
      case 'ID': return s('<rect width="30" height="10" fill="#e70011"/><rect y="10" width="30" height="10" fill="#fff"/>');
      case 'JP': return s('<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>');
      case 'PL': return s('<rect width="30" height="10" fill="#fff"/><rect y="10" width="30" height="10" fill="#dc143c"/>');
      case 'MX': return s('<rect width="10" height="20" fill="#006847"/><rect x="10" width="10" height="20" fill="#fff"/><rect x="20" width="10" height="20" fill="#ce1126"/><circle cx="15" cy="10" r="2.6" fill="#8c6a2f"/>');
      case 'CA': return s('<rect width="30" height="20" fill="#fff"/><rect width="7.5" height="20" fill="#d52b1e"/><rect x="22.5" width="7.5" height="20" fill="#d52b1e"/><path d="M15 4l1.7 3.4 2.5-.9-1 4.2 2.3-.5-.3 1.7-3.2 1.9.5 2.3h-5.1l.5-2.3-3.2-1.9-.3-1.7 2.3.5-1-4.2 2.5.9z" fill="#d52b1e"/>');
      case 'BR': return s('<rect width="30" height="20" fill="#009c3b"/><polygon points="15,2 27,10 15,18 3,10" fill="#ffdf00"/><circle cx="15" cy="10" r="4.2" fill="#002776"/>');
      case 'IN': return s('<rect width="30" height="7" fill="#ff9933"/><rect y="6.67" width="30" height="6.67" fill="#fff"/><rect y="13.33" width="30" height="6.67" fill="#138808"/><circle cx="15" cy="10" r="2.4" fill="none" stroke="#000080" stroke-width=".8"/>');
      case 'US': {
        let r = ''; for (let i = 0; i < 13; i++) r += '<rect y="' + (i * 20 / 13).toFixed(2) + '" width="30" height="' + (20 / 13).toFixed(2) + '" fill="' + (i % 2 ? '#fff' : '#b22234') + '"/>';
        return s(r + '<rect width="13" height="10.8" fill="#3c3b6e"/>');
      }
      case 'GB': return s('<rect width="30" height="20" fill="#012169"/><path d="M0 0L30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0L30 20M30 0L0 20" stroke="#c8102e" stroke-width="1.6"/><path d="M15 0V20M0 10H30" stroke="#fff" stroke-width="6"/><path d="M15 0V20M0 10H30" stroke="#c8102e" stroke-width="3.6"/>');
      default: return s('<rect width="30" height="20" fill="#445"/>');
    }
  }

  /* =========================================================
     4. Per-user game data
     ========================================================= */
  let session = store.get('ml_session');
  let user = null;
  function loadUser() { return (session && getUsers()[session]) || null; }
  function save() { if (!session || !user) return; const us = getUsers(); us[session] = user; saveUsers(us); }
  function newData() {
    return { coins: 0, streak: 1, bestStreak: 1, lastCheckin: null, shield: 0, boost: false, weeklyXP: 0, welcomeSpun: false, dayOffset: 0,
      daily: { date: null, checkin: false, logo: false, slogan: false, tourn: false, chest: false, spin: false, paid: {} }, tHist: [], tags: {},
      totals: { puzzles: 0, votes: 0, games: 0 }, redemptions: [], votes: {}, seenIntro: false };
  }
  const today = () => dayStr(user.data.dayOffset || 0);
  function ensureDay() {
    const d = user.data, t = today();
    if (d.daily.date !== t) d.daily = { date: t, checkin: false, logo: false, slogan: false, tourn: false, chest: false, spin: false, paid: {} };
    if (d.xpTotal == null) d.xpTotal = d.weeklyXP || 0; if (d.trust == null) d.trust = 0;
    if (!d.totals.games) d.totals.games = 0; if (!d.tHist) d.tHist = []; if (!d.tags) d.tags = {}; if (!d.daily.paid) d.daily.paid = {}; ensureWeek();
    if (d.lastCheckin) { const gap = daysBetween(d.lastCheckin, t); if (gap > 2 || (gap === 2 && d.shield < 1)) d.streak = 0; }
    save();
  }
  /* Levels = a ladder of trust. XP is the total of all Coins ever earned. Junior shows effort and accuracy (weekly prize draw). Senior = Trusted Reviewer: unlocks the $10 payout and invites to paid work. Elite = Top Researcher: lower payout floor and the best briefs */
  const LEVELS = [
    { n: 'Junior', ic: '🌱', xp: 0, trust: 0, cash: 20000, usd: 10, mult: 1, perk: 'Prove your effort and accuracy. Weekly Prize Draw', unlock: 'Prove your effort and accuracy with daily tests. Collect 20,000 Coins to redeem a $10 gift card or virtual Visa, and enter the Weekly Prize Draw.', gets: ['Daily visual matchups, the Daily Chest and the tournament', 'Weekly Prize Draw: 50 winners are drawn every week and win a $6, $10 or $20 gift card (bigger prizes go to fewer winners)', 'Cash-out: a $10 gift card or virtual Visa at 20,000 Coins', 'Every honest, accurate vote builds your trust'] },
    { n: 'Senior', ic: '⭐', xp: 10000, trust: 10, cash: 20000, usd: 10, mult: 1, perk: 'Trusted Reviewer: PayPal and more payout methods, invites to paid work', unlock: 'Become a Trusted Reviewer: build a record of steady, honest activity and pass the attention checks. This unlocks PayPal and more payout methods, and invites to paid work.', gets: ['Trusted Reviewer badge: your honest votes have earned verified trust', 'Surveys unlock on your dashboard, plus more paid invites to reach your payout faster', 'More payout methods unlocked: PayPal and more, from $10 (20,000 Coins), funded by paid client work', 'Invites depend on brand orders. They are not daily and not guaranteed'] },
    { n: 'Elite', ic: '👑', xp: 25000, trust: 10, cash: 10000, usd: 5, mult: 1, perk: 'Top Researcher: ranked briefs and a $5 payout', unlock: 'Become a Top Researcher: reach 25,000 XP, with steady accuracy across several paid rounds (not speed). This unlocks the best briefs and a lower payout floor.', gets: ['Everything from Senior, including the Weekly Prize Draw', 'Top Researcher status: first access to ranked briefs with 3 to 4 options', 'Lower payout floor: $5 voucher at 10,000 Coins, where payout fees allow', 'Selected paid brand tests and tournaments show a cash reward set by the brand, next to your Coins'] }
  ];  function lvlIdx() { const d = user.data; let k = 0; LEVELS.forEach((l, i) => { if ((d.xpTotal || 0) >= l.xp && (d.trust || 0) >= l.trust) k = i; }); return k; }
  const lvl = () => LEVELS[lvlIdx()];
  const mult = () => Math.round(Math.min(2, 1 + 0.1 * Math.max(0, user.data.streak - 1)) * 10) / 10;

  /* Award coins: applies the streak multiplier and a one-time 2x boost if the user has one */
  function award(base, label, raw) {
    ensureWeek();   /* make sure this week's round exists before counting Coins toward it (otherwise a rollover can wipe them) */
    const d = user.data; let m = raw ? 1 : mult() * geoRate(user.country) * lvl().mult;
    if (!raw && d.boost) { m *= 2; d.boost = false; }
    const before = lvlIdx(), eligBefore = (typeof eligibleNow === 'function' && d.drop) ? eligibleNow() : 0, amt = Math.round(base * m); d.coins += amt; d.weeklyXP += amt; d.xpTotal = (d.xpTotal || 0) + amt; if (d.drop) d.drop.earned = (d.drop.earned || 0) + amt; save();
    if (lvlIdx() > before) setTimeout(() => { sfx('win'); showLevelUp(lvlIdx()); }, 900);
    sfx('coin'); toast('+' + fmt(amt) + ' ' + tr('Coins', true) + (m !== 1 ? ' (' + m.toFixed(1) + 'x)' : '') + (label ? ' - ' + tr(label, true) : ''));
    /* Weekly goal reached: nudge the player to claim the draw entry (it is not automatic) */
    if (typeof eligibleNow === 'function' && d.drop) { const eligAfter = eligibleNow(); if (eligAfter > eligBefore) setTimeout(() => { sfx('win'); toast('🎟️ ' + (eligAfter === 1 ? 'Weekly goal reached! Claim your Tuesday Draw entry (1/2).' : 'Boost unlocked! Claim your 2x Boost Entry (2/2).') + ' Find it in Rewards.', true); }, 1500); }
    return amt;
  }
  function checkIn() {
    const d = user.data, t = today(); if (d.daily.checkin) return;
    if (d.lastCheckin) {
      const gap = daysBetween(d.lastCheckin, t);
      if (gap === 1) d.streak += 1;
      else if (gap === 2 && d.shield > 0) { d.shield -= 1; d.streak += 1; toast('Streak Shield saved your streak!', true); }
      else if (gap >= 2) d.streak = 1;
    } else d.streak = Math.max(1, d.streak);
    d.lastCheckin = t; d.bestStreak = Math.max(d.bestStreak, d.streak); d.daily.checkin = true; if (d.lastTrust !== t) { if (d.lastTrust) { const miss = daysBetween(d.lastTrust, t) - 1; if (miss > 0) d.trust = Math.max(0, (d.trust || 0) - Math.floor(miss / 2)); } d.trust = (d.trust || 0) + 1; d.lastTrust = t; }
    award(50, 'Daily check-in');
    if (STREAK_BONUS[d.streak]) award(STREAK_BONUS[d.streak], 'Streak bonus', true);
  }
  const STREAK_BONUS = { 3: 100, 5: 200, 7: 500, 14: 1000 };

  /* =========================================================
     5. UI state
     ========================================================= */
  const ui = { route: null, prev: null, live: null, bm: null, tab: 'home', duel: null, puzzle: null, errs: {}, form: null, verifyEmail: null, verifiedEmail: null, lb: 'global', mp: null, safe: null, odd: null, seq: null, timer: null, tos: [], ab: null, wheel: null, redeem: null, last: null };

  /* =========================================================
     6. Routing (clean hash URLs) and the public site frame
     ========================================================= */
  const ROUTES = ['home', 'signup', 'verify', 'welcome-spin', 'verified', 'login', 'app', 'privacy', 'terms', 'cookies', 'adsense-policy', 'business-model', 'for-brands', 'about'];
  const LEGAL = ['privacy', 'terms', 'cookies', 'adsense-policy', 'business-model'];
  const fe = k => ui.errs[k] ? '<div class="err">' + esc(ui.errs[k]) + '</div>' : '';
  const loggedIn = () => !!(session && user && user.verified);
  const hashName = () => (location.hash || '').replace('#', '');

  function go(r) { if (hashName() === r) route(); else { try { location.hash = r; } catch (e) { ui.route = r; render(); } } }
  let lastRoute = null, liveT = null;
  function route() {
    let r = hashName(); if (ROUTES.indexOf(r) < 0) r = loggedIn() ? 'app' : 'home';
    if ((r === 'app' || r === 'welcome-spin') && !loggedIn()) r = 'login';
    if (r === 'welcome-spin' && user && user.data.welcomeSpun) r = 'app';
    if ((r === 'signup' || r === 'login') && loggedIn()) r = 'app';
    if (r === 'verify' && !(ui.verifyEmail && getUsers()[ui.verifyEmail])) r = 'signup';
    if (r === 'verified' && !(ui.verifiedEmail && getUsers()[ui.verifiedEmail])) r = 'signup';
    if (hashName() !== r) { try { location.replace('#' + r); return; } catch (e) { /* fall through and render */ } }
    if (r !== lastRoute) { ui.prev = lastRoute; ui.errs = {}; closeModal(); window.scrollTo(0, 0); if (r !== 'app') resetGames(); }
    lastRoute = r; ui.route = r;
    if (r === 'welcome-spin') ui.wheel = { kind: 'welcome', busy: false, spun: false };
    clearInterval(liveT); liveT = null;
    if (r === 'home') liveT = setInterval(liveTick, 3500);
    render();
  }
  function liveTick() {
    document.querySelectorAll('.live-xp').forEach(el => { const i = +el.dataset.i; ui.live[i][3] += Math.round(rnd(4, 40)); el.textContent = fmt(ui.live[i][3]) + ' XP'; });
  }

  const brandHTML = '<a class="brand" href="#home" data-keep aria-label="BrandPulse home"><div class="logo">B</div><b>Brand<span>Pulse</span></b></a>';
  function siteHeader() {
    return '<header class="site">' + brandHTML + '<nav class="site-nav" aria-label="Site"><a class="hide-s" href="#home">Home</a><a class="hide-s" href="#for-brands">For brands</a><a class="hide-s" href="#business-model">Business model</a><a class="hide-s" href="#about">About us</a>' + langSelect() +
      (loggedIn() ? '<a class="btn sm" href="#app">Open app</a>' : '<a class="hide-s" href="#login">Log in</a><a class="btn sm" href="#signup">Sign up</a>') + '</nav></header>';
  }
  function siteFooter() {
    return '<footer class="site-foot"><div class="foot-links"><a href="#privacy">Privacy Policy</a><a href="#terms">Terms of Service</a><a href="#cookies">Cookie Policy</a><a href="#adsense-policy">AdSense &amp; Fair Play</a><a href="#about">About Us</a><a href="#for-brands">For Brands</a><a href="#business-model">Business Model</a><button data-act="cookie-settings">Cookie settings</button></div>' +
      '<p class="small muted">BrandPulse is a prototype with dummy data. 18+ only.</p></footer>';
  }
  const frame = inner => siteHeader() + '<div class="page">' + inner + '</div>' + siteFooter();

  /* ---------- Landing page (#home) ---------- */
  function phoneArt() {
    return '<svg class="phone-art" viewBox="0 0 400 380" role="img" aria-label="Smartphone with gold coins and green ribbons">' +
      '<path d="M20 300 C 90 230, 120 330, 200 280 S 330 250, 380 200" fill="none" stroke="#4ADE80" stroke-width="22" stroke-linecap="round" opacity=".95"/>' +
      '<path d="M10 340 C 100 290, 150 370, 230 330 S 340 300, 390 260" fill="none" stroke="#86EFAC" stroke-width="12" stroke-linecap="round" opacity=".8"/>' +
      '<g transform="rotate(-8 200 190)"><rect x="118" y="30" width="164" height="300" rx="30" fill="#0F172A"/><rect x="128" y="44" width="144" height="272" rx="22" fill="#fff"/><rect x="170" y="36" width="60" height="8" rx="4" fill="#334155"/>' +
      '<rect x="128" y="44" width="144" height="70" rx="22" fill="#155DFC"/><rect x="128" y="90" width="144" height="24" fill="#155DFC"/>' +
      '<circle cx="152" cy="80" r="11" fill="#FBBF24"/><text x="152" y="85" text-anchor="middle" font-size="13" font-weight="900" fill="#92400E">$</text><text x="172" y="85" font-size="16" font-weight="800" fill="#fff">1,250</text>' +
      '<rect x="142" y="130" width="116" height="62" rx="14" fill="#EAF1FF"/><text x="200" y="170" text-anchor="middle" font-size="28" font-weight="900" fill="#155DFC">A or B?</text>' +
      '<rect x="142" y="204" width="54" height="46" rx="12" fill="#DCFCE7"/><rect x="204" y="204" width="54" height="46" rx="12" fill="#FEF3C7"/>' +
      '<rect x="142" y="262" width="116" height="34" rx="17" fill="#4ADE80"/><text x="200" y="285" text-anchor="middle" font-size="15" font-weight="800" fill="#052e16">VOTE</text></g>' +
      [[70, 90, 26], [330, 70, 22], [345, 200, 28], [60, 220, 20], [290, 330, 24]].map(c => '<g><circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="#FBBF24" stroke="#F59E0B" stroke-width="4"/><circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + (c[2] - 8) + '" fill="none" stroke="#FDE68A" stroke-width="2"/><text x="' + c[0] + '" y="' + (c[1] + 6) + '" text-anchor="middle" font-size="' + (c[2] - 6) + '" font-weight="900" fill="#92400E">$</text></g>').join('') + '</svg>';
  }
  function viewHome() {
    const gs = (n, ic, t, d) => '<div class="gstep"><div class="gnum">' + n + '</div><div class="gic">' + ic + '</div><h3>' + t + '</h3><p class="muted small">' + d + '</p></div>';
    return siteHeader() + ('<section class="land-hero"><div class="wrap lh-grid"><div class="lh-text"><span class="eyebrow">5-SECOND VOTES · DAILY TOURNAMENTS · EARN REAL REWARDS</span><h1>Shape tomorrow\'s brands in 5 seconds. Get rewarded.</h1>' +
      '<p class="lead">Pick the logo, ad or product you like best. Join daily tournaments and cash out via PayPal, Virtual Visa or gift cards. No screen-outs, ever.</p><div class="cta">' +
      '<a class="btn" href="#signup">Vote &amp; Earn Free</a><a class="btn sec" href="' + (/pages\.dev$/.test(location.hostname) ? 'business/' : 'https://claude.ai/artifact/W6VF8u3FRZNKhGeyuQVPdw') + '" target="_blank" rel="noopener">🏢 For Brands: Launch a Test</a><button class="btn ghost" data-act="demo-login">⚡ Instant Demo Mode</button></div>' +
      '<p class="small">Free to play. 18+. <a href="#login" style="color:#fff;text-decoration:underline">Log in</a>. Coins are a virtual currency, earned for honest feedback, never for clicking ads.</p></div>' +
      '<div class="lh-art">' + phoneArt() + '</div></div></section><div class="page">' +
      '<div class="proof"><span>🏆 $500 weekly prize pool</span><span>⚡ 5-second votes</span><span>✅ 4 quick test categories a day</span><span>🚫 No survey screen-outs</span></div>' +
      '<section class="guide-wrap"><h2>How it works</h2><div class="guide">' +
      gs(1, '✉️', 'Sign up &amp; verify', 'Create a free account and confirm your email.') +
      gs(2, '🗳️', 'Vote in 5 seconds', 'Compare logos, products, game icons and slogans. Every honest vote earns Coins, and live brand campaigns pay even more.') +
      gs(3, '🏆', 'Check back in 2-3 hours', 'The tournament closes once enough votes are in. We email you, or you visit again to see the result and claim your bonus.') +
      gs(4, '🎁', 'Redeem your way', 'Weekly Prize Draw, or PayPal, Amazon and a virtual Visa.') +
      '</div><div class="gcta"><a class="btn" href="#signup">Create Free Account →</a></div></section>' + testiSection() + voteTypes() + fairSection() + moreHome() + '</div>' + siteFooter());
  }
  /* ---------- Landing: sample player quotes (illustrative for the prototype, to be replaced by real, consented reviews before launch) ---------- */
  function testiSection() {
    const q = (n, c, lv, tx) => '<div class="xcard" style="text-align:left"><div style="color:#f59e0b;letter-spacing:2px">★★★★★</div><p style="margin:6px 0 10px;font-size:15px">“' + tx + '”</p><div class="small"><b>' + n + '</b> · ' + flag(c) + ' · <span class="muted">' + lv + '</span></div></div>';
    return '<section class="expect"><h2>Players love it</h2><p class="muted xsub">Short votes, real brands, real rewards.</p><div class="xgrid">' +
      q('Marta', 'BR', 'Senior', 'I love it, it feels like a game. I vote on my coffee break, and I get to see brands before everyone else.') +
      q('Jonas', 'DE', 'Junior', 'Five seconds per vote and I actually learn which logos and ads work. My Coins keep growing every day.') +
      q('Priya', 'IN', 'Senior', 'The special invitations are the best part. Great way to earn a little extra while having fun.') +
      '</div><p class="small muted center">Sample quotes for the prototype. Real reviews will replace them after launch.</p></section>';
  }
  /* ---------- Landing: what you can vote on (matches the 4 Dashboard categories + sponsored campaigns) ---------- */
  function voteTypes() {
    const c = (ic, t, d, r) => '<div class="xcard"><div class="gic">' + ic + '</div><h3>' + t + '</h3><p class="muted small">' + d + '</p><span class="badge reward">' + r + '</span></div>';
    return '<section class="expect votetypes"><h2>What you will vote on</h2><p class="muted xsub">Five quick test categories every day, plus paid campaigns from real brands.</p><div class="xgrid vt4">' +
      c('🏷️', 'Logos & Brand Identity', 'Which logo looks more trustworthy, memorable or premium?', '2 battles · +40 Coins') +
      c('🛒', 'E-Commerce & Packaging', 'Same product, different photos: which one would make you buy?', '3 tests · up to +75 Coins') +
      c('🎮', 'Game Icons & App Art', 'Same game, different icons and screenshots: which makes you download?', '3 tests · up to +75 Coins') +
      c('💬', 'Names, Domains & Headlines', 'Which business name, domain or headline would you pick?', '3 tests · up to +75 Coins') +
      c('📣', 'Ads, Landing Pages & YouTube', 'Same offer, different ads, landing pages and YouTube thumbnails: which wins?', '3 tests · up to +75 Coins') +
      '</div><div class="vtspons">🏢 <b>Live sponsored brand campaigns</b> from the business portal pay 200 to 300 Coins per vote (free brand tests pay 75).</div></section>';
  }
  /* ---------- Shared sections: reviewer expectations, FAQ, About page ---------- */
  function expectSection() {
    const c = (ic, t, d) => '<div class="xcard"><div class="gic">' + ic + '</div><h3>' + t + '</h3><p class="muted small">' + d + '</p></div>';
    return '<section class="expect"><h2>Real Effort. Real Influence. Real Rewards.</h2><p class="muted xsub">We don\'t ask for hours of your time, just 2 minutes of genuine human focus. Here is what makes a great BrandPulse Reviewer:</p><div class="xgrid">' +
      c('🎯', 'Honest Instincts (No Random Tapping)', 'Brands make real decisions based on your votes. Take 5 seconds to look closely at each logo or ad and share your honest opinion.') +
      c('✅', '95%+ Focus & Quality', 'Passing our quick attention checks proves you are a reliable human reviewer, the exact key to unlocking Senior Reviewer status and paid brand tests.') +
      c('📅', 'Steady Daily Consistency', 'We don\'t make fake overnight-riches promises. Showing up for 2 minutes a day builds your streak, levels up your tier, and steadily unlocks real PayPal & gift card payouts.') +
      '</div></section>';
  }
  function faqSection() {
    const q = (a, b) => '<details class="faq"><summary>' + a + '</summary><p class="muted small">' + b + '</p></details>';
    return '<section class="faqwrap"><h2>Good questions</h2>' +
      q('Is BrandPulse really free?', 'Yes. Signing up and voting cost nothing. You never need to pay or enter a payment card.') +
      q('How much can I earn?', 'Rewards grow with effort, not luck. A typical day (check-in, a few quick tests, the tournament and your Daily Chest) earns around 600 Coins, and 20,000 Coins unlock a $10 gift card or virtual Visa. Senior reviewers unlock PayPal and more, and everyone can enter the Weekly Prize Draw.') +
      q('Why are there levels?', 'Junior, Senior and Elite reflect how reliable and consistent you are. Trusted reviewers get access to more brand tests and better payout options.') +
      q('Why will nobody screen me out?', 'Votes are quick preference choices, not long surveys, so there is no screening questionnaire to fail. Attention checks only protect the quality of the results.') +
      q('How do brands use my votes?', 'Brands pay for fast A/B tests of logos, product listings, game icons and slogans. Their fees fund your rewards. You never see or share personal data with them.') +
      '</section>';
  }
  /* ---------- Industries we test for (landing + Brand Lab) ---------- */
  function industriesStrip(compact) {
    const I = [['🛍️', 'E-commerce & Marketplaces'], ['🎮', 'Mobile Gaming Studios'], ['📣', 'Ad & Marketing Agencies'], ['💳', 'Fintech & SaaS'], ['📚', 'Book Publishing'], ['📦', 'Retail Packaging']];
    return '<section class="indsec' + (compact ? ' compact' : '') + '"><h2>' + (compact ? 'Industries we test for' : 'Industries we test for') + '</h2>' + (compact ? '' : '<p class="muted xsub">Brands from these sectors use fast human votes to choose logos, ads, packaging and icons.</p>') + '<div class="indgrid">' +
      I.map(x => '<div class="ind"><span class="indic">' + x[0] + '</span><span>' + x[1] + '</span></div>').join('') + '</div></section>';
  }  /* ---------- Long-scroll content blocks (landing + about) ---------- */
  function sArt(kind) {
    if (kind === 'phone') return '<div class="sart">' + phoneArt() + '</div>';
    if (kind === 'level') return '<div class="sart lvlart"><div class="lp"><span>🌱</span><b>Junior</b><i>Gift cards + draw</i></div><div class="lp"><span>⭐</span><b>Senior</b><i>PayPal and more</i></div><div class="lp"><span>👑</span><b>Elite</b><i>VIP priority</i></div></div>';
    return '<div class="sart abart"><div class="ab"><div class="abx">A</div><div class="abbar"><i style="width:38%"></i></div></div><div class="ab"><div class="abx">B</div><div class="abbar"><i style="width:62%"></i></div></div><div class="small">Real people choose in 5 seconds</div></div>';
  }
  function splitSec(title, paras, kind, rev) {
    return '<section class="split' + (rev ? ' rev' : '') + '"><div class="sart-wrap">' + sArt(kind) + '</div><div class="stext"><h2>' + title + '</h2>' + paras.map(p => '<p class="muted">' + p + '</p>').join('') + '</div></section>';
  }
  function payBand() {
    const o = (ic, t, d) => '<div class="po"><div class="poi">' + ic + '</div><h3>' + t + '</h3><p>' + d + '</p></div>';
    return '<section class="payband"><h2>Getting paid is easy</h2><p class="paysub">Understand the payout options</p><div class="pogrid">' +
      o('🅿️', 'PayPal Cash', 'PayPal is perfect if you prefer cash. Reach Senior level, collect 20,000 Coins and we send your reward straight to your PayPal email.') +
      o('💳', 'Virtual Visa', 'A prepaid virtual Visa works on Temu, Amazon and most online stores around the world. It arrives by email.') +
      o('🎁', 'eGift cards', 'Amazon and Google Play codes are delivered by email as a digital code. Great if you want to spend your reward right away.') +
      '</div><p class="paynote">Zero withdrawal fees. One account per person.</p></section>';
  }
  function signBand() {
    return '<section class="signband"><div><h2>Sign up and start earning</h2><p>It only takes 30 seconds</p></div><a class="btn yel" href="#signup">Sign up here</a></section>';
  }
  function moreHome() {
    return splitSec('Earn rewards online. It is easy with BrandPulse.', [
      'Giving your opinion should not take 20 minutes. With BrandPulse you compare two logos, names or slogans and tap the one you prefer. It takes about five seconds.',
      'Every honest vote earns Coins. Check in, finish 3 of the 5 test categories to open your Daily Chest, pick the tournament finalist and watch your streak grow.',
      'Companies use your answers to choose better brands and products. That means your answers make a difference.',
      'Sign up with your main email address. We use it to confirm your account and to send your reward.'], 'phone', false) +
      payBand() +
      splitSec('How much can you earn?', [
        'Rewards grow with your effort. A typical day with a few quick tests, the tournament and your Daily Chest earns around 600 Coins, and 20,000 Coins equal a $10 reward.',
        'Junior reviewers can redeem gift cards and a virtual Visa and enter the Weekly Prize Draw. Senior reviewers unlock PayPal and more, and Elite reviewers get a lower payout floor.',
        'Showing up every day multiplies your Coins with streak bonuses of up to 2x.'], 'level', true) +
      splitSec('Why brands need real people', [
        'AI can create ten logos in a minute, but only real people can tell which one feels trustworthy.',
        'Brands launch a quick test, choose a market and receive a clear winner. Their fees fund your rewards.'], 'brand', false) + industriesStrip() +
      expectSection() + faqSection() + signBand();
  }
  /* ---------- Fair Play Promise: three tiers (landing + about) ---------- */
  function tierCards() {
    const c = (ic, n, tag, items, need) => '<div class="tcard"><div class="tic">' + ic + '</div><h3>' + n + '</h3><div class="ttag">' + tag + '</div><ul>' + items.map(x => '<li>' + x + '</li>').join('') + '</ul><div class="tneed small muted">' + need + '</div></div>';
    return '<div class="tiers">' +
      c('🌱', 'Junior', 'Start here · win every week', ['Weekly Prize Draw: 50 winners every Tuesday', 'All daily tests, the Daily Chest and the tournament'], 'Gift cards and Visa from 20,000 Coins') +
      '<span class="tarr" aria-hidden="true">→</span>' +
      c('⭐', 'Senior', '$10 payout at 20,000 Coins', ['Everything from Junior, including the Weekly Prize Draw', 'PayPal, Virtual Visa or eGift', 'Trusted Reviewer: Surveys and more paid invites, not daily or guaranteed'], 'Needs 10,000 XP, steady activity and passed attention checks') +
      '<span class="tarr" aria-hidden="true">→</span>' +
      c('👑', 'Elite', '$5 payout at 10,000 Coins', ['Everything from Senior, including the Weekly Prize Draw', 'Top Researcher: first access to ranked briefs with 3 to 4 options', 'Paid brand tests with a cash reward set by the brand'], 'Needs 25,000 XP and steady accuracy across paid rounds') + '</div><p class="muted small tnote">Every level keeps the same weekly rewards. The higher your level, the more extra rewards you get on top.</p>';
  }
  function fairSection() {
    return '<section class="fairsec"><h2>Fair Play Promise</h2><p class="muted xsub">Earn our trust with honest, attentive votes, and we reward you with better payout options and higher-paying brand tests.</p>' + tierCards() + '</section>';
  }
  function fairPhil() {
    return '<section class="fairsec"><h2>Our Fair Play Philosophy</h2><p class="muted xsub">We do not promise fast money. We reward attention and trust, and the more reliable you are, the better your terms get.</p>' +
      '<div class="xgrid"><div class="xcard"><div class="gic">🤝</div><h3>Trust goes both ways</h3><p class="muted small">Honest, attentive votes make results useful for brands. In return, reliable reviewers move up from Junior to Senior and Elite.</p></div>' +
      '<div class="xcard"><div class="gic">💸</div><h3>Better terms as you grow</h3><p class="muted small">Higher levels unlock more payout methods, a lower cash-out amount and priority access to paid brand tests.</p></div>' +
      '<div class="xcard"><div class="gic">🛡️</div><h3>No shortcuts</h3><p class="muted small">Attention checks and one account per person keep rewards fair. Random tapping earns nothing.</p></div></div>' + tierCards() + '</section>';
  }
  function viewAbout() {
    return frame('<article class="legal about"><h1>About BrandPulse</h1>' +
      '<p class="lead2">AI can create ten logos or ten ads in a minute. It cannot tell you which one real people prefer. BrandPulse connects brands with real human reviewers who choose between two options in about five seconds.</p>' +
      '<h2>Why we exist</h2><p>Classic online surveys waste people\'s time. They take 15 to 20 minutes and often throw you out halfway, so you earn nothing. We wanted a fairer deal: quick choices, no screen-outs, and a reward for every honest vote.</p>' +
      '<h2>How it works for everyone</h2><ul><li><b>Reviewers</b> vote on logos, names and slogans, join a daily brand tournament and earn Coins for honest feedback.</li><li><b>Brands</b> launch a quick test, pick a market and receive a clear winner within minutes.</li><li><b>Fees from brands</b> fund the rewards. That is the whole business model.</li></ul>' +
      splitSec('Why brands need real people', ['AI can create ten logos in a minute, but only real people can tell which one feels trustworthy.', 'Brands launch a quick test, choose a market and receive a clear winner. Their fees fund your rewards.'], 'brand', false) + fairPhil() + payBand() + expectSection() + faqSection() +
      '<h2>About this prototype</h2><p>This version is a prototype built with dummy data. No real brands, customers, payments or payouts are involved, and community results are simulated.</p>' +
      '</article>' + signBand());
  }
  /* ---------- For Brands (#for-brands): self-serve test demo ---------- */
  function viewBrands() {
    const tests = brandTests(), last = tests.slice(-1)[0];
    const res = last ? '<div class="card hl"><div class="eyebrow">YOUR TEST · SIMULATED RESULT</div><h3 data-keep>' + esc(last.q) + '</h3><div class="resbar"><div style="width:' + last.pa + '%">A · ' + last.pa + '%</div><div style="width:' + (100 - last.pa) + '%" class="b">B · ' + (100 - last.pa) + '%</div></div>' +
      '<p class="small muted" data-keep>A: ' + esc(last.a) + '<br>B: ' + esc(last.b) + '</p><p class="small muted" data-keep>' + (last.votes || 100) + ' votes · ' + Math.round((last.votes || 100) * 0.3) + ' min · ' + (last.market === 'ALL' || !last.market ? 'All markets' : esc(last.market)) + ' · $' + Math.round((last.votes || 100) * 0.5) + ' · ' + Math.round((last.votes || 100) * 0.07) + ' removed by bot filters (simulated)</p><p class="small muted">Your test now also appears in the Brand Lab feed for players.</p></div>' : '';
    return frame('<article class="legal"><button class="linkbtn" data-act="back" style="padding-left:0">← Back</button><h1>For Brands: test in 30 minutes</h1>' +
      '<div><p class="muted">Launch a 100-vote A/B test for <b>$50</b> ($0.50 per vote). Real people vote in about five seconds each, and bot-filtered results arrive in about 30 minutes. This is a demo: nothing is charged and results are simulated.</p>' +
      '<div class="guide"><div class="gstep"><div class="gnum">1</div><div class="gic">✍️</div><h3>Write your test</h3><p class="muted small">Two options and one question.</p></div><div class="gstep"><div class="gnum">2</div><div class="gic">🗳️</div><h3>Players vote</h3><p class="muted small">Attention checks filter bots.</p></div><div class="gstep"><div class="gnum">3</div><div class="gic">📊</div><h3>Get the result</h3><p class="muted small">A clear winner with vote shares.</p></div></div>' +
      '<div class="card conn"><h3>How the two sides connect</h3><div class="conn-row"><div class="conn-box"><b>Brands</b><span class="small muted">Set two options and pay per vote</span></div><span class="conn-arr">→</span><div class="conn-box hl"><b>BrandPulse</b><span class="small muted">Shows the test in the Brand Lab and filters bots</span></div><span class="conn-arr">→</span><div class="conn-box"><b>Players</b><span class="small muted">Vote in 5 seconds and earn Coins</span></div></div><p class="small muted">Brand fees fund the players\' rewards. Results flow back to the brand as a clear winner.</p></div>' +
      '<p class="small muted"><span class="badge">PROTOTYPE</span> A first sketch of a future business portal. The focus of this prototype is the player app.</p>' +
      res + '<div class="card hl"><h3>Received a test from BrandPulse for Business?</h3><p class="small muted">Paste the test code from the business app. The test then appears in the Brand Lab for players.</p><form data-form="importcode" novalidate><input name="code" type="text" placeholder="Paste test code here" autocomplete="off">' + fe('ic') + '<button class="btn" type="submit">Add test to Brand Lab</button></form></div>' +
      '<div class="card"><h3>Launch a demo test</h3><form data-form="brandtest" novalidate><label for="bt-b">Brand name</label><input id="bt-b" name="brand" type="text" maxlength="30" placeholder="e.g. Northwind Coffee">' +
      '<label for="bt-q">Question</label><input id="bt-q" name="q" type="text" maxlength="90" placeholder="Which slogan sounds better?">' +
      '<label for="bt-a">Option A</label><input id="bt-a" name="a" type="text" maxlength="60" placeholder="Wake up to better.">' +
      '<label for="bt-c">Option B</label><input id="bt-c" name="b" type="text" maxlength="60" placeholder="Small batch, big mornings.">' + fe('bt') +
      '<label>Market</label><div class="mkts"><label class="mk"><input type="checkbox" name="market" value="ALL" checked><span>All markets</span></label>' + COUNTRIES.map(c => '<label class="mk"><input type="checkbox" name="market" value="' + c[0] + '"><span>' + flag(c[0]) + ' ' + c[1] + '</span></label>').join('') + '</div>' +
      '<label for="bt-v">Number of votes</label><select id="bt-v" name="votes"><option value="50">50 votes · $25</option><option value="100" selected>100 votes · $50</option><option value="250">250 votes · $125</option></select>' +
      '<div style="margin-top:14px"><button class="btn" type="submit">Launch demo test (simulated)</button></div></form></div>' +
      '<h2>Why brands use it</h2><ul><li><b>Fast:</b> about 30 minutes for 100 votes.</li><li><b>Clean data:</b> attention checks, disposable-email blocking, device and IP limits, and a phone check before cash-out.</li><li><b>Simple:</b> no long survey, just a clear A or B.</li></ul></div></article>');
  }  /* ---------- Sign up (#signup), verify (#verify), login (#login) ---------- */
  function viewSignup() {
    const f = ui.form || { username: '', country: 'US', email: '', optin: false, terms: false };
    return frame('<div class="authbox"><h1>Create your free account</h1>' +
      '<div class="hook">&#127873; Verify your email to unlock your daily brand tests &amp; earn +250 Welcome Coins!</div>' +
      '<form data-form="signup" novalidate>' +
      '<label for="su-u">Username</label><input id="su-u" name="username" type="text" maxlength="20" autocomplete="username" value="' + esc(f.username) + '" placeholder="e.g. QuickFox">' + fe('username') +
      '<label for="su-e">Email</label><input id="su-e" name="email" type="email" autocomplete="email" value="' + esc(f.email) + '" placeholder="you@email.com">' + fe('email') +
      '<label for="su-p">Password</label><input id="su-p" name="password" type="password" autocomplete="new-password" placeholder="At least 8 characters">' + fe('password') +
      '<div class="small muted" style="margin-top:4px">Demo only: stored in this browser. Do not use a real password.</div>' +
      '<label for="su-c">Country</label><div class="country-row"><div class="flagbox" id="flag-prev">' + flag(f.country) + '</div><select id="su-c" name="country">' +
      COUNTRIES.map(c => '<option value="' + c[0] + '"' + (c[0] === f.country ? ' selected' : '') + '>' + c[1] + '</option>').join('') + '</select></div>' + fe('country') +
      '<div class="small muted" style="margin-top:4px">Determines your regional brand tests and available gift card currencies.</div>' +
      '<label class="check"><input type="checkbox" name="terms"' + (f.terms ? ' checked' : '') + '><span data-t>I have read and agree to the <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>. <b>(required)</b></span></label>' + fe('terms') +
      '<label class="check"><input type="checkbox" name="optin"' + (f.optin ? ' checked' : '') + '><span data-t>Yes, email me when my Brand Tournament result is ready so I can claim my bonus Coins (CAN-SPAM &amp; GDPR compliant: unsubscribe in 1 click anytime). <span class="muted">(optional)</span></span></label>' +
      '<div style="margin-top:18px"><button class="btn" type="submit">Create account</button></div></form>' +
      '<div class="center" style="margin-top:12px"><span class="muted small">Already have an account?</span> <a class="linkbtn" href="#login">Log in</a></div>' +
      '<button class="btn ghost" style="margin-top:6px" data-act="demo-login">⚡ Instant Demo Mode</button></div>');
  }
  function viewLogin() {
    return frame('<div class="authbox"><h1>Welcome back</h1><p class="muted">Log in to keep your streak alive.</p>' +
      '<form data-form="login" novalidate>' +
      '<label for="li-e">Email</label><input id="li-e" name="email" type="email" autocomplete="email" value="' + esc((ui.form && ui.form.email) || '') + '" placeholder="you@email.com">' +
      '<label for="li-p">Password</label><input id="li-p" name="password" type="password" autocomplete="current-password" placeholder="Your password">' + fe('login') +
      '<div style="text-align:right"><button type="button" class="linkbtn" data-act="forgot">Forgot password?</button></div>' +
      '<div style="margin-top:8px"><button class="btn" type="submit">Log in</button></div></form>' +
      '<button class="btn ghost" style="margin-top:12px" data-act="demo-login">⚡ 1-Click Demo Login</button>' +
      '<div class="center" style="margin-top:12px"><span class="muted small">New here?</span> <a class="linkbtn" href="#signup">Create an account</a></div></div>');
  }
  function viewVerify() {
    const em = ui.verifyEmail || '';
    const step = (n, t) => '<div style="display:flex;gap:10px;align-items:center;margin:8px 0;text-align:left"><span style="flex:none;width:26px;height:26px;border-radius:50%;background:var(--accent);color:#fff;font-weight:700;display:flex;align-items:center;justify-content:center">' + n + '</span><span>' + t + '</span></div>';
    return frame('<div class="authbox"><div style="font-size:40px;text-align:center">💲</div><h1 style="text-align:center">Congratulations!</h1>' +
      '<p class="muted" style="text-align:center">Almost there! Please check your email and click on the verification link to start earning.</p><p style="text-align:center"><b style="color:var(--text)">' + esc(em) + '</b></p>' +
      '<div style="margin:14px 0 4px;font-weight:700;text-align:center;letter-spacing:.04em" class="small">FINISHING THE REGISTRATION</div>' +
      step(1, 'Open the email we just sent you.') + step(2, 'Click the verification link inside.') + step(3, 'Spin your free Welcome Wheel and start earning Coins.') +
      '<div class="small muted" style="margin:14px 0 4px">📥 Inbox preview (simulated)</div>' +
      '<div class="mail"><div class="from">From: BrandPulse &lt;no-reply@brandpulse.example&gt;<br><span>To:</span> ' + esc(em) + '<br>Subject: Confirm your email and spin the wheel</div>' +
      '<p><b>One more step!</b></p><p>Tap the button below to confirm your email address and unlock your free Welcome Spin. If you did not sign up, just ignore this message.</p>' +
      '<button class="btn" data-act="verify-now">✅ Confirm Email Address</button><p class="small" style="color:#6b7690;margin:10px 0 0">Simulated email for the demo. Nothing is actually sent.</p></div>' +
      '<div class="center" style="margin-top:10px"><button class="linkbtn" data-act="resend">Resend email</button> <a class="linkbtn" href="#login">Back to login</a></div></div>');
  }
  function viewVerified() {
    const us = getUsers(), u = us[ui.verifiedEmail] || {};
    return frame('<div class="authbox center"><div style="font-size:44px">✅</div><h1>Email verified!</h1>' +
      '<p class="muted">Welcome' + (u.username ? ', <b style="color:var(--text)">' + esc(u.username) + '</b>' : '') + '. Your account is active and ready to earn.</p>' +
      '<div class="card hl" style="text-align:left;margin:14px 0"><b>🎁 Your Welcome Spin is waiting</b><div class="small muted">Spin the wheel once to win Coins, a Streak Shield or a 2x Boost. Then do your first daily tasks.</div></div>' +
      '<button class="btn wide" data-act="verified-go">🎡 Spin the Welcome Wheel</button></div>');
  }


  /* ---------- Welcome spin page (#welcome-spin) ---------- */
  function viewWelcomeSpin() {
    return frame('<div class="authbox center"><h1>🎉 Welcome Spin</h1><p class="muted">Your email is confirmed. Spin for your free welcome prize!</p>' + wheelBlock() +
      '<p class="small muted" style="margin:10px 0 0">Prizes are virtual Coins and perks only. No cash.</p></div>');
  }

  /* ---------- Legal and policy pages ---------- */
  const UPDATED = 'Last updated: 6 December 2026. Prototype text for demonstration, not legal advice.';
  const DOCS = {
    privacy: ['Privacy Policy', '<p>This policy explains what BrandPulse collects, why, and what rights you have under the GDPR. <b>In this prototype nothing leaves your browser</b>: all data sits in your own localStorage.</p>' +
      '<h2>1. Data minimization: what we collect</h2><ul><li><b>Account data:</b> email address, username, country and a password (stored hashed in a real version).</li><li><b>Activity data:</b> A/B votes, tournament picks, Coins, streak and redemption requests.</li><li><b>Technical data:</b> cookie/consent choices and, with consent, basic analytics.</li></ul><p>We do <b>not</b> collect your real name, precise location, payment card numbers or contacts.</p>' +
      '<h2>2. Why we use it and the legal basis</h2><ul><li><b>Contract:</b> running your account, tracking Coins and delivering rewards.</li><li><b>Consent:</b> optional streak-reminder emails, analytics cookies and personalized advertising. You can withdraw consent at any time.</li><li><b>Legitimate interests:</b> preventing fraud, bots and duplicate accounts, and keeping the service secure.</li></ul>' +
      '<h2>3. Who receives data</h2><ul><li><b>Google AdSense</b> (advertising). Ads load and personalization cookies are used only with your consent.</li><li><b>Digital reward partner</b> (for example Tremendous): receives your email and reward choice to deliver a gift card or payout.</li><li><b>Hosting provider</b> (for example Cloudflare) for serving the site.</li><li><b>Brands:</b> A/B votes are shared only in aggregated, anonymous form.</li></ul>' +
      '<h2>4. Retention</h2><p>Account and gameplay data are kept while your account is active and deleted after 24 months of inactivity or when you ask. Votes are anonymized and aggregated, and cannot be traced back to you afterwards.</p>' +
      '<h2>5. Your rights</h2><p>You can request access, correction, deletion (right to erasure), data portability, restriction and objection, and you can complain to your local data protection authority. The fastest way to erase everything is <b>Profile → Delete My Account &amp; All Data</b>. Other requests: privacy@brandpulse.example (placeholder).</p>' +
      '<h2>6. Age and security</h2><p>The service is for people aged 18 or older. We use encryption in transit and limit access to personal data. International transfers rely on standard contractual clauses where required.</p>'],
    terms: ['Terms of Service', '<h2>1. Eligibility</h2><p>You must be at least <b>18 years old</b> and legally able to enter this agreement. One account per person.</p>' +
      '<h2>2. Fair play and anti-bot policy</h2><ul><li>No bots, scripts, emulators, VPN abuse or multiple accounts.</li><li>A/B votes include attention checks. Random or automated answers earn nothing.</li><li>We may remove Coins or close accounts that break these rules.</li></ul>' +
      '<h2>3. Virtual Coins</h2><p>Coins are a virtual currency earned for honest A/B feedback, tournament picks and daily activity. Tournament results shown in the prototype are simulated. Coins have no cash value, cannot be transferred, and may be adjusted if earned unfairly.</p>' +
      '<h2>4. Redemption</h2><ul><li><b>Option A, Weekly Prize Draw:</b> earn up to 2 entries per week through activity. 50 winners share the $500 pool each week in prize tiers of $20, $10 and $6. The prize pool is fixed, odds depend on the number of entries, and no purchase is necessary.</li><li><b>Option B, direct voucher:</b> $10 gift card or PayPal payout for <b>20,000 Coins</b>. Coin rates are weighted by country.</li><li>Rewards are delivered digitally to your verified email within about 24 hours through a fulfillment partner.</li><li>Availability may vary by country. Suspected fraud can delay or cancel a redemption.</li></ul>' +
      '<h2>5. Advertising</h2><p>The service shows ads. You are never rewarded for viewing or clicking ads. See <a href="#adsense-policy">AdSense &amp; Fair Play</a>.</p>' +
      '<h2>6. Liability and changes</h2><p>The service is provided as is. We may change or end it at any time. This prototype issues no real rewards.</p>'],
    cookies: ['Cookie Policy', '<p>BrandPulse uses browser storage and, with your consent, cookies. You choose on your first visit and can change your mind any time with <b>Cookie settings</b> in the footer.</p>' +
      '<div class="card"><button class="btn sm" data-act="cookie-settings">Manage cookie preferences</button></div>' +
      '<h2>Categories</h2><table class="tbl"><tr><th>Category</th><th>Purpose</th><th>Consent</th></tr>' +
      '<tr><td>Essential</td><td>Login session, game progress, your cookie choice</td><td>Always on</td></tr>' +
      '<tr><td>Analytics</td><td>Anonymous usage statistics to improve the product</td><td>Only if you agree</td></tr>' +
      '<tr><td>Advertising</td><td>Google AdSense ad delivery, frequency capping and personalization</td><td>Only if you agree</td></tr></table>' +
      '<h2>Google Consent Mode v2</h2><p>Before you choose, all four Google consent signals are set to <b>denied</b>: <code>ad_storage</code>, <code>ad_user_data</code>, <code>ad_personalization</code> and <code>analytics_storage</code>. When you save your choice, the signals are updated to match, so ads and measurement respect it.</p>' +
      '<h2>Browser controls</h2><p>You can also block or delete cookies in Chrome (Settings → Privacy and security), Safari (Settings → Privacy) or Firefox (Settings → Privacy &amp; Security). Blocking essential storage may stop the app from remembering your progress.</p>'],
    'adsense-policy': ['AdSense & Fair Play Disclosure', '<div class="card hl"><b>Rewards are granted strictly for A/B market feedback and daily activity. They are never granted for viewing or clicking advertisements.</b></div>' +
      '<h2>What this means for you</h2><ul><li>Please do <b>not</b> click ads to support us. Accidental or encouraged clicks can get ad accounts banned and are treated as invalid activity.</li><li>Ads are clearly labelled and placed well away from game buttons, so you do not tap them by accident.</li><li>Coins never depend on ad views, ad clicks or ad revenue.</li></ul>' +
      '<h2>How we keep ads compliant</h2><ul><li>No ads inside game boards or on buttons.</li><li>No messages that ask or pressure users to click ads.</li><li>Personalized ads only after consent (see <a href="#cookies">Cookie Policy</a>).</li></ul>' +
      '<h2>About the A/B votes</h2><p>Quick A/B choices are market research for brands, shown in aggregated and anonymous form. Attention checks protect data quality, and cheating earns nothing.</p>'],
    };

  function viewLegal(r) {
    const d = DOCS[r];
    return frame('<article class="legal"><button class="linkbtn" data-act="back" style="padding-left:0">← Back</button><h1>' + d[0] + '</h1>' + (LANG !== 'en' ? '<div class="hintbox">This page is currently available in English only (prototype).</div>' : '') + '<div data-keep><p class="muted small">' + UPDATED + '</p>' + d[1] + '</div></article>');
  }

  /* ---------- Business model (#business-model) with a small editable calculator ---------- */
  const BM = [['cac', 'Cost to acquire one registered player (CAC)', 0.05, 0.6, 0.01, 0.15, '$'], ['days', 'Average active days per player', 1, 90, 1, 8, ''], ['pv', 'Page views per active day', 3, 20, 1, 9, ''],
    ['rpm', 'Ad revenue per 1,000 page views (RPM)', 1, 15, 0.5, 6, '$'], ['b2b', 'Brand revenue per active day (votes sold)', 0, 0.6, 0.01, 0.2, '$'],
    ['users', 'Weekly active players (for the weekly drop)', 1000, 1000000, 1000, 100000, ''], ['reach', 'Players who reach the $10 direct voucher', 0, 10, 0.1, 1, '%'], ['cpd', 'Coins a player earns per active day', 100, 1000, 25, 600, '']];
  function bmCalc(v) {
    const perDay = v.pv / 1000 * v.rpm + v.b2b, ad = v.days * v.pv / 1000 * v.rpm, b2b = v.days * v.b2b, rev = ad + b2b;
    const dropCost = DROP.pool / v.users * (v.days / 7), direct = v.reach / 100 * 10, cost = v.cac + dropCost + direct, m = rev - cost;
    const daysB = THRESHOLD / v.cpd, revB = daysB * perDay, needDays = (10 + v.cac) / perDay, maxCpd = THRESHOLD / needDays;
    const $$ = n => (n < 0 ? '-$' : '$') + Math.abs(n).toFixed(n !== 0 && Math.abs(n) < 0.1 ? 3 : 2);
    const rows = [['Ad revenue (AdSense)', ad], ['Brand revenue (A/B votes)', b2b], ['Total revenue', rev], ['Acquisition cost (CAC)', -v.cac], ['Option A: share of the $500 weekly pool', -dropCost], ['Option B: direct vouchers', -direct], ['Margin', m]];
    const okB = revB >= 10 + v.cac;
    return '<table class="tbl"><tr><th></th><th>Per player</th></tr>' + rows.map(r => '<tr' + (r[0] === 'Margin' || r[0] === 'Total revenue' ? ' class="tot"' : '') + '><td>' + r[0] + '</td><td>' + $$(r[1]) + '</td></tr>').join('') + '</table>' +
      '<p class="small ' + (m < 0 ? 'negtxt' : 'muted') + '" style="margin-top:8px">' + (m < 0 ? '⚠️ Negative margin with these inputs.' : '✅ Positive margin with these inputs.') + '</p>' +
      '<div class="hintbox"><b>Option A liability:</b> always <b>$500 per week</b> (about $' + (DROP.pool / v.users).toFixed(4) + ' per active player per week at ' + fmt(v.users) + ' players). It does not grow with users.</div>' +
      '<div class="hintbox ' + (okB ? '' : 'bad') + '"><b>Option B check:</b> at ' + v.cpd + ' Coins per day a player needs about <b>' + Math.round(daysB) + ' days</b> to reach 20,000 Coins and generates about <b>' + $$(revB) + '</b> by then, against a $10 voucher plus CAC. ' +
      (okB ? '✅ Positive return.' : '⚠️ Not yet positive. Keep average earning at or below <b>' + Math.floor(maxCpd) + ' Coins per day</b> (country rates and lower task payouts do this), or raise the threshold.') + '</div>';
  }
  function viewBusiness() {
    const cur = ui.bm || (ui.bm = {}); BM.forEach(b => { if (cur[b[0]] === undefined) cur[b[0]] = b[5]; });
    const sliders = BM.map(b => '<label for="bm-' + b[0] + '">' + b[1] + ': <b id="bmv-' + b[0] + '">' + (b[6] === '$' ? '$' : '') + cur[b[0]] + (b[6] === '%' ? '%' : '') + '</b></label><input type="range" id="bm-' + b[0] + '" data-bm="' + b[0] + '" min="' + b[2] + '" max="' + b[3] + '" step="' + b[4] + '" value="' + cur[b[0]] + '">').join('');
    return frame('<article class="legal"><button class="linkbtn" data-act="back" style="padding-left:0">← Back</button><h1>Business &amp; Ad Model</h1>' + (LANG !== 'en' ? '<div class="hintbox">This page is currently available in English only (prototype).</div>' : '') + '<div data-keep><p class="muted small">Executive summary for stakeholders. All figures are <b>illustrative assumptions</b> to be validated with real data, not forecasts.</p>' +
      '<h2>1. Acquire low-CPC traffic</h2><p>Simple creatives ("which logo would you pick?") travel well on social platforms and typically cost less per click than finance or lead-gen ads. A visitor can vote within one tap and finish the day in about a minute.</p>' +
      '<h2>2. Dual monetization</h2><ul><li><b>Contextual AdSense:</b> app pages hold short insights about branding, design and consumer psychology, which supports a higher RPM than pure game screens. Ads sit 150px+ from any game button.</li><li><b>B2B A/B testing:</b> the 5-second brand votes (with attention checks) are sold to brands as fast creative research. No survey screen-outs, so every player produces usable data.</li></ul>' +
      '<h2>3. A reward system that scales to 100,000+ players without risk</h2>' +
      '<div class="card hl"><b>Option A: Weekly Prize Draw (primary).</b><p class="muted small" style="margin:6px 0 0">Players earn up to 2 entries a week by staying active, for a draw of 50 rewards of $6 to $20. The pool is fixed, so company liability is capped at <b>$500 per week</b> whether 10,000 or 1,000,000 players participate. Growth only lowers each player\'s odds, never the cost.</p></div>' +
      '<div class="card"><b>Who pays for what.</b><p class="muted small" style="margin:6px 0 0">The weekly $500 Drop is a fixed pool, so it caps the baseline weekly liability whatever the number of players. Direct cash-outs for Senior and Elite players and the paid brand tests are meant to be funded by the fees brands pay for A/B tests, not by the pool. The target is a healthy gross margin, but it is not calculated yet: use the calculator below with real inputs.</p></div>' +
      '<div class="card"><b>Option B: $10 Gift Card at 20,000 Coins (guaranteed).</b><p class="muted small" style="margin:6px 0 0">A high threshold plus <b>geo-weighted Coin rates</b> (Tier 1 = 1.0x, Tier 2 = 0.7x, Tier 3 = 0.5x, following local ad value) means a player only unlocks the voucher after generating more AdSense and A/B revenue than it costs. The check below shows when that holds.</p></div>' +
      '<h2>4. Unit economics calculator</h2><p>Change the assumptions to see margin per player and whether Option B stays positive:</p>' +
      '<div class="card">' + sliders + '<div id="bm-out" style="margin-top:12px">' + bmCalc(cur) + '</div></div>' +
      '<h2>5. Risks to validate</h2><ul><li>Real RPM for brand-feedback audiences in each country.</li><li>How many Coins players really earn per day (the key cost lever for Option B).</li><li>Willingness of brands to pay for quick A/B tests (the model assumes about $0.05 to $0.50 per vote).</li><li>Fraud and multi-accounting controls, and sweepstakes rules for the weekly draw by country.</li><li>Ad policy review of reward-based apps.</li></ul>' +
      '<h2>6. Automated scalability</h2><ul><li>Static front end on a CDN, no servers to run for the prototype.</li><li>Brand pairs rotate daily from a curated set, and brands can add their own through the self-serve test tool.</li><li>Rewards fulfilled by an API partner within 24 hours, with no manual payout work.</li><li>Country leaderboards and translated content add reach without new traffic costs.</li></ul></div></article>');
  }

  const TABS = [['home', '🏠', 'Dashboard'], ['levels', '⭐', 'Levels'], ['tasks', '🔥', 'Streak & Chest'], ['lab', '🧪', 'Tests & Surveys'], ['tourn', '🏆', 'Tournament'], ['earn', '💡', 'Earn More'], ['rewards', '🎁', 'Rewards'], ['pay', '💳', 'Pay Options'], ['invites', '📋', 'Surveys & Invitations'], ['board', '🏅', 'Leaderboard'], ['profile', '👤', 'Profile']];
  /* ---------- Sound (Web Audio API, generated tones, no audio files) ---------- */
  let audioCtx = null, soundOn = store.get('ml_sound') !== 'off';
  function tone(f, dur, type, vol, delay) {
    const c = audioCtx, t0 = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function sfx(name) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume();
      switch (name) {
        case 'tap': tone(520, 0.06, 'triangle', 0.06); break;
        case 'coin': tone(880, 0.09, 'square', 0.04); tone(1320, 0.16, 'square', 0.04, 0.08); break;
        case 'win': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.07, i * 0.1)); break;
        case 'fail': tone(220, 0.18, 'sawtooth', 0.05); tone(160, 0.25, 'sawtooth', 0.05, 0.12); break;
        case 'tick': tone(1000, 0.03, 'square', 0.03); break;
        default: if (name.indexOf('pad') === 0) tone([262, 330, 392, 523][+name.slice(3)], 0.3, 'sine', 0.1);
      }
    } catch (e) { /* audio is optional */ }
  }
  function spinTicks() { let t = 0, gap = 60; const step = () => { sfx('tick'); t += gap; gap *= 1.07; if (t < 4000 && ui.tos) ui.tos.push(setTimeout(step, gap)); }; step(); }

  /* Vector nav icons (Lucide-style paths, inline so there are no external files) */
  const ICONS = { invites: '<path d="M4 6h16v12H4z"/><path d="M4 7l8 6 8-6"/>',
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    levels: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    board: '<path d="M7 21V11"/><path d="M12 21V4"/><path d="M17 21v-7"/>',
    tasks: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>',
    lab: '<path d="M10 3h4"/><path d="M11 3v6L5.5 18.5A2 2 0 0 0 7.2 21h9.6a2 2 0 0 0 1.7-2.5L13 9V3"/><path d="M8 15h8"/>',
    tourn: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a2 2 0 0 0 3 4"/><path d="M16 6h3a2 2 0 0 1-3 4"/><path d="M12 13v4"/><path d="M9 21h6"/>',
    earn: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10"/><path d="M15 9.5c0-1-1.3-1.7-3-1.7s-3 .7-3 1.9c0 2.6 6 1.2 6 3.8 0 1.2-1.3 1.9-3 1.9s-3-.8-3-1.8"/>',
    rewards: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M5 12v8h14v-8"/><path d="M12 8c-2.5 0-4-1-4-2.5S9.3 3 10.5 3C12 3 12 5 12 8c0-3 0-5 1.5-5C14.7 3 16 4 16 5.5S14.5 8 12 8z"/>',
    pay: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18"/><path d="M7 15h3"/>',
    profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
  };
  const icon = id => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[id] || '') + '</svg>';
  function viewApp() {
    ensureDay(); const d = user.data;
    document.documentElement.style.setProperty('--av', AV_COLORS[user.avatar || 0]);
    const hdr = '<header class="hdr"><div class="hdr-row"><button class="hdr-user" data-act="tab" data-tab="profile" aria-label="Profile" title="Profile"><div class="avatar">' + flag(user.country) + '</div><b>' + esc(user.username) + '</b></button><div class="hdr-actions">' +
      '<button class="icon-btn" data-act="ads-toggle" aria-label="Sponsored links ' + (adsOn() ? 'on' : 'off') + '" title="Sponsored links: ' + (adsOn() ? 'on, click to hide' : 'off, click to show') + '">' + (adsOn() ? '📢' : '🔕') + '</button>' + '<button class="icon-btn" data-act="sound" aria-label="' + (soundOn ? 'Sound on' : 'Sound off') + '" title="' + (soundOn ? 'Sound on' : 'Sound off') + '">' + (soundOn ? '🔊' : '🔇') + '</button>' +
      '<a class="pill" href="#business-model" title="Business &amp; Ad Model">📊 <span class="lbl">Business &amp; Ad Model</span></a></div><button class="burger" data-act="menu" aria-label="Menu">☰</button></div>' +
      '<div class="chips"><button class="chip coin clk" data-act="' + (lvlIdx() >= 1 ? 'cur-toggle" title="Tap to switch between Coins and dollars' : 'tab" data-tab="rewards') + '">' + coinChip() + '</button><button class="chip clk" data-act="tab" data-tab="pay">💳 Pay Options</button><button class="chip lvlchip" data-act="tab" data-tab="levels">' + lvl().ic + ' <span>' + lvl().n + '</span></button>' + entryPill(true) + '</div></header>';
    let body = { home: viewDash, levels: viewLevels, earn: () => pageTabs('earn', [['earn', '💡 Ways to earn'], ['tasks', '🔥 Streak & Chest']]) + viewEarn(), lab: () => (ui.duel ? '' : pageTabs('lab', [['lab', '🧪 Brand tests'], ['invites', '📋 Surveys & Invitations']])) + viewLab(), tourn: viewTourn, tasks: () => pageTabs('tasks', [['earn', '💡 Ways to earn'], ['tasks', '🔥 Streak & Chest']]) + viewTasks(), rewards: viewRewards, pay: viewPay, invites: () => (ui.inv ? '' : pageTabs('invites', [['lab', '🧪 Brand tests'], ['invites', '📋 Surveys & Invitations']])) + viewInvites(), board: viewBoard, profile: viewProfile }[ui.tab]();
    if (adsOn() && ['home', 'invites', 'tasks'].indexOf(ui.tab) < 0 && !ui.duel) body = (['levels', 'board', 'earn', 'rewards', 'pay', 'profile'].indexOf(ui.tab) > -1 ? sponsoredSlot('top') : '') + body + sponsoredLinks();
    const nav = '<nav class="nav" aria-label="Main">' + TABS.filter(t => ['home', 'tourn', 'levels', 'rewards'].indexOf(t[0]) > -1).map(t => '<button data-act="tab" data-tab="' + t[0] + '" class="' + (ui.tab === t[0] ? 'on' : '') + '" style="position:relative"><span class="ic">' + icon(t[0]) + '</span>' + t[2] + (t[0] === 'tourn' && newTourn() ? '<em class="gbadge" style="position:absolute;top:0;right:6%;font-size:9px;padding:1px 5px">NEW</em>' : '') + '</button>').join('') + '</nav>';
    const side = '<aside class="side' + (ui.menu ? ' open' : '') + '" aria-label="Menu"><div class="side-top"><a class="side-brand" href="#home" data-keep><span class="logo">🧩</span><b>BrandPulse</b></a><button class="side-x" data-act="menu" aria-label="Close menu">✕</button></div>' +
      '<button class="side-user" data-act="tab" data-tab="profile"><div class="avatar">' + flag(user.country) + '</div><span><b>' + esc(user.username) + '</b><small>🪙 ' + fmt(d.coins) + ' Coins</small></span></button>' +
      '<nav class="side-nav" aria-label="Sections">' + [['Play', ['home', 'tourn', 'earn']], ['Progress', ['levels', 'board', 'rewards']], ['My account', ['profile']]].map(g => '<div class="side-h">' + g[0] + '</div>' + g[1].map(id => { const t = TABS.filter(x => x[0] === id)[0]; return '<button data-act="tab" data-tab="' + t[0] + '" class="' + ((ui.tab === t[0] || (t[0] === 'home' && (ui.tab === 'lab' || ui.tab === 'invites')) || (t[0] === 'rewards' && ui.tab === 'pay') || (t[0] === 'earn' && ui.tab === 'tasks')) ? 'on' : '') + '"><span class="ic">' + icon(t[0]) + '</span><span class="tx">' + t[2] + '</span>' + (id === 'rewards' ? '<em class="gbadge">' + fmt(d.coins) + '</em>' : '') + (id === 'tourn' && newTourn() ? '<em class="gbadge">New brand test</em>' : '') + '</button>'; }).join('')).join('') + '</nav>' +
      '<div class="side-bot"><a class="side-link" href="#for-brands">🏢 For Brands</a><a class="side-link" href="#business-model">📊 Business &amp; Ad Model</a><button class="side-link" data-act="ads-toggle">' + (adsOn() ? '📢 Sponsored links: On' : '🔕 Sponsored links: Off') + '</button><button class="side-link" data-act="sound">' + (soundOn ? '🔊 Sound on' : '🔇 Sound off') + '</button><button class="side-link" data-act="logout">🚪 Log out</button></div></aside><div class="side-ov' + (ui.menu ? ' open' : '') + '" data-act="menu"></div>';
    return side + '<div class="content">' + hdr + '<main class="main' + ((ui.tab === 'lab' && ui.duel) ? ' game-mode' : '') + '">' + body + siteFooter() + '</main></div>' + nav;
  }

  /* Slim "Sponsored links" slot (top and middle of a page). Placeholder only, labeled, never tied to Coins */
  const adsOn = () => { try { return localStorage.getItem('ml_ads') !== 'off'; } catch (e) { return true; } };
  const sponsoredSlot = pos => !adsOn() ? '' : '<div class="ad-slot" style="max-width:728px" role="complementary" aria-label="Sponsored links placeholder"><span class="ad-label">Sponsored links</span><div class="ad-box">[Sponsored links slot - ' + pos + ' - 728x90 or 320x100]</div></div>';
  /* Optional "Sponsored links" slot: always after a text block (so it stays away from buttons), clearly labeled, never tied to Coins */
  function sponsoredLinks() {
    if (!adsOn()) return '';
    return '<section class="card buffer"><h3>Sponsored links</h3><p class="muted">Optional sponsored links can appear here. They are clearly labeled, never required, and you never earn Coins for clicking them.</p></section>' +
      '<div class="ad-slot" role="complementary" aria-label="Sponsored links placeholder"><span class="ad-label">Sponsored links</span><div class="ad-box">[Sponsored links slot - 320x100 or 728x90]</div></div>';
  }
  /* Ads: a placeholder only ever appears after a >=160px non-interactive text block, so it is always 150px+ away from game buttons */
  function adBlock(title, text) {
    return '<section class="card buffer"><h3>' + title + '</h3><p class="muted">' + text + '</p></section>' +
      '<div class="ad-slot" role="complementary" aria-label="Advertisement placeholder"><span class="ad-label">Advertisement</span><div class="ad-box">[Google AdSense Display Slot - 320x100]</div></div>';
  }

  /* ---------- Play tab ---------- */
  /* Puzzle sets rotate every day: a new pair of matchstick puzzles and a new safe code */
  const PUZZLES = {
    p1: { title: 'Matchstick Equation', level: 'Easy', icon: '🔥', reward: 100, tip: 'Focus tip: when you get stuck, change the question. Instead of "what is wrong?", ask "which symbol could give up a piece?".' },
    p2: { title: 'Matchstick Puzzle #2', level: 'Medium', icon: '🧩', reward: 150, tip: 'Brain tip: puzzles that look similar often share a trick. Spotting patterns is a skill that grows with daily practice.' }
  };
  const MS_SETS = [
    { p1: { t: [6, '+', 4, '=', 4], h: ['Look at the + sign. Does it really need both of its sticks?', 'Take the upright stick out of the + and put it on the first number. What does 6 become?', 'Solution: 6 + 4 = 4 becomes 8 - 4 = 4. The stick from the + moves into the 6, turning it into an 8.'] },
      p2: { t: [5, '+', 7, '=', 2], h: ['One of the symbols can lose a stick without becoming invalid.', 'A 5 becomes a 9 when you add one stick in the right place.', 'Solution: 5 + 7 = 2 becomes 9 - 7 = 2. The stick from the + goes to the top right of the 5.'] } },
    { p1: { t: [2, '-', 1, '=', 2], h: ['The stick does not have to leave its number.', 'Move a stick inside the first number: a 2 can turn into a 3.', 'Solution: 2 - 1 = 2 becomes 3 - 1 = 2. The bottom left stick of the 2 moves to the bottom right.'] },
      p2: { t: [3, '+', 9, '=', 6], h: ['Two of the numbers can swap a stick between them.', 'Take a stick from the 9 and give it to the 6.', 'Solution: 3 + 9 = 6 becomes 3 + 5 = 8. The top right stick of the 9 jumps into the 6, making an 8.'] } },
    { p1: { t: [1, '+', 5, '=', 0], h: ['The result is the odd one out. Can it change inside itself?', 'A 0 becomes a 6 when its top right stick drops to the middle.', 'Solution: 1 + 5 = 0 becomes 1 + 5 = 6. The top right stick of the 0 moves to the middle.'] },
      p2: { t: [9, '-', 0, '=', 7], h: ['Look at the 0 and the 7: one can give, the other can take.', 'The top stick of the 7 can help the 0 become an 8.', 'Solution: 9 - 0 = 7 becomes 9 - 8 = 1. The top of the 7 moves into the 0, making an 8, and the 7 becomes a 1.'] } },
    { p1: { t: [6, '-', 5, '=', 3], h: ['Only one number needs to change, and it can do it alone.', 'Move a stick inside the 5 so that it becomes a 3.', 'Solution: 6 - 5 = 3 becomes 6 - 3 = 3. The top left stick of the 5 moves to the top right.'] },
      p2: { t: [0, '-', 8, '=', 2], h: ['The first two numbers can trade a stick.', 'Give the 0 a stick from the 8. What do they become?', 'Solution: 0 - 8 = 2 becomes 8 - 6 = 2. The top right stick of the 8 moves into the middle of the 0.'] } }
  ];
  const NUMW = ['No', 'One', 'Two', 'Three'];
  function clueText(ip, wr) {
    if (!ip && !wr) return 'Nothing is correct';
    const parts = [];
    if (ip) parts.push(NUMW[ip] + ' digit' + (ip > 1 ? 's are' : ' is') + ' right and in ' + (ip > 1 ? 'their places' : 'its place'));
    if (wr) parts.push((ip ? NUMW[wr].toLowerCase() : NUMW[wr]) + ' digit' + (wr > 1 ? 's are' : ' is') + ' right but in the ' + (wr > 1 ? 'wrong places' : 'wrong place'));
    return parts.join(', ');
  }
  const mk = (g, ip, wr) => ({ g, inPlace: ip, wrong: wr, t: clueText(ip, wr) });
  const SAFE_SETS = [
    [mk([6, 8, 2], 1, 0), mk([6, 1, 4], 0, 1), mk([2, 0, 6], 0, 2)],
    [mk([7, 8, 3], 0, 2), mk([2, 8, 7], 1, 0), mk([9, 2, 1], 0, 1), mk([1, 8, 0], 0, 1)],
    [mk([6, 4, 7], 1, 1), mk([4, 2, 1], 0, 1), mk([9, 4, 2], 2, 0)],
    [mk([2, 1, 4], 1, 0), mk([1, 7, 0], 1, 0), mk([7, 4, 3], 0, 1), mk([9, 1, 5], 1, 0)]
  ];
  const dayIdx = () => user ? Math.max(0, daysBetween(user.created || today(), today())) : 0;
  const safeSet = () => SAFE_SETS[dayIdx() % SAFE_SETS.length];
  function puzzleDef(id) {
    const set = MS_SETS[dayIdx() % MS_SETS.length][id], b = PUZZLES[id];
    return { id, title: b.title, level: b.level, icon: b.icon, reward: b.reward, tip: b.tip, tokens: set.t, hints: set.h,
      intro: 'The equation ' + set.t.join(' ') + ' is wrong. Move exactly ONE matchstick to make it true. Tap a stick to pick it up, then tap an empty spot to place it.' };
  }
  const SAFE_REWARD = 150;

  function statusBadge(done, reward) { return done ? '<span class="badge ok">Done today ✓</span>' : '<span class="badge reward">' + reward + '</span>'; }
  function ring(n, total) {
    const c = 2 * Math.PI * 26;
    return '<svg class="ring" viewBox="0 0 64 64" role="img" aria-label="' + n + ' of ' + total + ' tasks done"><circle cx="32" cy="32" r="26" class="rg-bg"/><circle cx="32" cy="32" r="26" class="rg-fg" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - n / total)).toFixed(1) + '" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle" class="rg-t">' + n + '/' + total + '</text></svg>';
  }
  const gameCard = (ic, col, title, sub, done, rew, attrs) => '<div class="game" ' + attrs + ' role="button" tabindex="0"><div class="gic" style="background:' + col + '">' + ic + '</div><div class="gb"><b>' + title + '</b><div class="small muted">' + sub + '</div></div>' + statusBadge(done, rew) + '</div>';

  function viewPlay() {
    if (ui.puzzle === 'p1' || ui.puzzle === 'p2') return viewMatch();
    if (ui.puzzle === 'safe') return viewSafe();
    if (ui.puzzle === 'odd') return viewOdd();
    if (ui.puzzle === 'seq') return viewSeq();
    const dl = user.data.daily, list = tasksList(), n = list.filter(t => t.done).length, nx = list.find(t => !t.done);
    const hero = '<div class="card hero mission"><div class="hero-top">' + ring(n, 5) + '<div><div class="eyebrow">TODAY\'S MISSION</div><h2>' + (nx ? n + ' of 5 tasks done' : 'All 5 tasks done! 🎉') + '</h2><div class="muted small">' +
      (nx ? 'Next: <b style="color:var(--text)">' + nx.t + '</b>' : 'Open your Daily Chest for a bonus.') + '</div></div></div>' +
      (nx ? '<button class="btn" data-act="start-next">' + (nx.id === 'checkin' ? '☀️ Check in now (+50 Coins)' : '▶ Start: ' + nx.t) + '</button>' : '<button class="btn" data-act="tab" data-tab="tasks">🎁 Go to Daily Chest</button>') + '<button class="btn sec" data-act="tab" data-tab="tasks" style="margin-top:10px">📋 Daily Tasks</button></div>';
    const intro = user.data.seenIntro ? '' : '<div class="card steps"><h3>How it works</h3>' +
      '<div class="step"><b>1</b><span data-t><b>Play</b> 5 short daily tasks. About 5 minutes in total.</span></div>' +
      '<div class="step"><b>2</b><span data-t><b>Earn Coins</b> for every task, puzzle and vote.</span></div>' +
      '<div class="step"><b>3</b><span data-t><b>Win:</b> enter the Weekly Prize Draw, or save 20,000 Coins for a $10 gift card.</span></div>' +
      '<button class="btn sm sec" data-act="intro-ok" style="margin-top:6px">Got it</button></div>';
    const games = '<section class="gsec"><h3 class="grp">⚡ Quick games <span class="muted small">(1 minute)</span></h3><div class="glist">' +
      gameCard('🔍', '#2b3f66', 'Odd One Out', 'Spot the different tile in 30 seconds', dl.quick, 'up to +150', 'data-act="open-puzzle" data-id="odd"') +
      gameCard('🎵', '#4b3a7a', 'Sequence Memory', 'Repeat the pattern of lights', dl.quick, 'up to +150', 'data-act="open-puzzle" data-id="seq"') + '</div></section>' +
      '<section class="gsec"><h3 class="grp">🧠 Brain puzzles</h3><div class="glist">' +
      gameCard('🔥', '#7a3a1c', 'Matchstick Equation', 'Easy: move 1 matchstick', dl.p1, '+100', 'data-act="open-puzzle" data-id="p1"') +
      gameCard('🧩', '#6b3a1f', 'Matchstick Puzzle #2', 'Medium: move 1 matchstick', dl.p2, '+150', 'data-act="open-puzzle" data-id="p2"') +
      gameCard('🔐', '#2f4a63', 'Logic Safe Cracker', 'Find the 3-digit code from clues', dl.safe, '+150', 'data-act="open-puzzle" data-id="safe"') + '</div></section>' +
      '<section class="gsec"><h3 class="grp">🗳️ Quick votes</h3><div class="glist">' +
      gameCard('👍', '#1f4a73', 'Quick A/B Votes', 'Pick the design you prefer. 5 taps', dl.ab, '+150', 'data-act="tab" data-tab="ab"') + '</div></section>';
    return '<div class="pagehead"><h2>🎮 Games</h2><p class="muted">Pick a game, play for a minute, collect Coins.</p></div>' + games + '<button class="btn ghost" data-act="share" style="margin-top:6px">📤 Share Score</button>' +
      adBlock('Why daily games help your focus', 'Short, regular challenges train attention and working memory. Five minutes a day is enough to build a habit, and a streak makes it easier to keep. Playing also teaches patience, which research on consumer decision making links to better choices later on.');
  }

  const SV = (bg, inner) => '<svg data-keep viewBox="0 0 120 120" role="img"><rect width="120" height="120" rx="14" fill="' + bg + '"/>' + inner + '</svg>';
  /* ---------- Dashboard (home) ---------- */
  function pendingResults() { return (user.data.tHist || []).filter(h => h.date < today() && !h.claimed); }
  function viewDash() {
    const d = user.data, list = tasksList(), n = list.filter(t => t.done).length, nx = list.find(t => !t.done);
    const left = Math.max(0, THRESHOLD - d.coins), pct = Math.min(100, d.coins / THRESHOLD * 100), pend = pendingResults();
    const cn = chestN(), dl0 = d.daily;
    const heroBtn = !dl0.checkin ? '<button class="btn" data-act="checkin">☀️ Daily Check-in (+50 Coins)</button>' :
      chestReady() && !dl0.chest ? '<button class="btn" data-act="chest">🎁 Open Daily Chest (+' + chestAmt() + ' Coins)</button>' :
      false ? '<button class="btn" data-act="spin-daily">🎡 Daily Spin unlocked, spin now</button>' :
      nx ? '<button class="btn" data-act="start-next">▶ Start: ' + nx.t + '</button>' : '<button class="btn" data-act="tab" data-tab="rewards">🎁 See your rewards</button>';
    const hero = '<div class="card hero mission"><div class="hero-top">' + ring(cn, 4) + '<div><div class="eyebrow">TODAY\'S MISSION</div><h2>' + (chestReady() ? 'Daily Chest ready! 🎁' : cn + ' of 4 steps to your Daily Chest') + '</h2><div class="muted small">' +
      (chestReady() ? (dl0.chest ? 'Chest opened. Nice work today!' : 'Open it for +' + chestAmt() + ' Coins.') : 'Check in and finish any 3 of the 5 test categories below.') + '</div></div></div>' + heroBtn + '<div class="center" style="margin-top:8px"><button class="linkbtn" data-act="tab" data-tab="tasks">🔥 Streak &amp; Chest →</button></div></div>' + (nx ? '' : doneCard());
    const banner = pend.length ? '<div class="card feat"><div class="feat-t"><div class="eyebrow">TOURNAMENT RESULT</div><h2>Your result is ready!</h2><p class="muted">See how the community voted and claim your bonus.</p></div><button class="btn" data-act="tab" data-tab="tourn">🏆 See result</button></div>' :
      '<div class="card feat"><div class="feat-t"><div class="eyebrow">BRAND LAB</div><h2>Which one would you pick?</h2><p class="muted">Choose your favourite brand design in 5 seconds. Your vote helps brands, and you earn Coins.</p></div><button class="btn" data-act="duel-start" data-kind="logo">🧪 Vote now (+100 Coins)</button></div>';
    const tile = (tab, ic, t, s) => '<button class="qtile" data-act="tab" data-tab="' + tab + '"><span class="qic">' + ic + '</span><b>' + t + '</b><small>' + s + '</small></button>';
    const tiles = '<div class="qtiles">' + tile('lab', '🧪', 'Brand Lab', 'Logos, names and slogans') + tile('tourn', '🏆', 'Tournament', 'Pick a finalist, earn +200') + tile('tasks', '✅', 'Daily Tasks', n + ' of 4 done') + tile('earn', '💡', 'Earn More', 'Ways to earn and tips') + '</div>';
    const prog = '<div class="card"><b>🎁 Your next reward</b><p class="small muted">' + (lvlIdx() === 0 ? 'Reach Senior (' + fmt(LEVELS[1].xp) + ' XP) to unlock PayPal and more payout methods. Gift cards are open now, and you can enter the weekly draw.' : (left ? fmt(left) + ' Coins to go for a $10 gift card.' : 'You unlocked the $10 gift card!')) + '</p><div class="bar big"><i style="width:' + pct + '%"></i></div><div class="small muted" style="margin-top:6px">' + fmt(Math.min(d.coins, THRESHOLD)) + ' / ' + fmt(THRESHOLD) + ' Coins</div><button class="btn sec" data-act="tab" data-tab="rewards" style="margin-top:12px">Open Rewards</button></div>';
    const stats = '<div class="stats"><div class="stat"><b>' + fmt(d.coins) + '</b><span>Total Coins</span></div><div class="stat"><b>🔥 ' + d.streak + '</b><span>Day streak</span></div><div class="stat"><b>' + d.totals.votes + '</b><span>Brand votes cast</span></div><div class="stat"><b>' + d.tHist.length + '</b><span>Tournament picks</span></div></div>';
    return sponsoredSlot('top') + '<div class="pagehead"><h2><span>👋 Hi,</span> ' + esc(user.username) + '</h2><p class="muted">Here is your day at a glance.</p></div>' + hero + dashTasks(list) + spPrompt() + dashSurveys() + dashTourn(list) + (pend.length ? banner : '') + sponsoredSection() + sponsoredSlot('middle') + '<div class="dpair">' + dashLevel() + earnCard() + '</div>' + sponsoredLinks();
  }

  /* Today's 4 daily tasks as side-by-side cards (1 column on phones, 2 on tablets, 4 on desktop) */
  function dashTasks(list) {
    const cm = (k, w) => catN(k) + ' ' + w + ' · +' + catUp(k) + ' Coins', meta = { logo: ['🏷️', 'Logos & Brand Identity', cm('logo', 'Logo Battles')], shop: ['🛒', 'E-Commerce & Packaging', cm('shop', 'Product & Store Tests')], game: ['🎮', 'Game Icons & App Art', cm('game', 'Gaming Tests')], slogan: ['💬', 'Names, Domains & Headlines', cm('slogan', 'Name & Copy Tests')], ads: ['📣', 'Ads, Landing Pages & YouTube', cm('ads', 'Ad & Page Tests')] };
    const bts = brandTests(), bt = bts.length ? bts[bts.length - 1] : null, cards = [], chips = [];
    const chip = n => chips.push('<span class="badge" style="background:#DCFCE7;color:#166534;font-weight:600">✓ ' + n + '</span>');
    if (bt) { if (user.data.daily.brand) chip((bt.plan === 'paid' ? 'Special invitation' : 'Bonus task') + ' (partner brand)'); else cards.push('<div class="dtask"' + (bt.plan === 'paid' ? ' style="border:2px solid #f59e0b;background:#fffbeb"' : '') + '><div class="dt-top"><span class="dt-ic">🏢</span><span class="dt-n" style="width:auto;padding:0 8px">' + 'VERIFIED BRIEF' + '</span></div><b class="dt-t">' + 'E-Commerce Product Packaging Vote' + '</b><div class="small muted" style="margin:2px 0 4px">' + (bt.plan === 'paid' ? 'Blind brand test · Short written reason required' : 'Blind brand test · Written reason optional') + '</div><span class="badge reward dt-r">' + (bt.plan === 'paid' ? 'Paid Reward: ' + toUsd(brandPts()) + ' (' + brandPts() + ' Coins)' : 'Reward: +' + brandPts() + ' Coins') + '</span><button class="btn sm" data-act="duel-start" data-kind="brand">Start Vote →</button></div>'); }
    list.filter(t => meta[t.id]).forEach((t, i) => {
      const m = meta[t.id];
      if (t.done) return chip(m[1]);
      cards.push('<div class="dtask"><div class="dt-top"><span class="dt-ic">' + m[0] + '</span><span class="dt-n" style="width:auto;padding:0 8px">Daily</span></div><b class="dt-t">' + m[1] + '</b><span class="badge reward dt-r">' + m[2] + '</span><button class="btn sm" data-act="task-go" data-go="' + t.go + '">Start Vote →</button></div>');
    });
    return (cards.length ? '<div class="dtasks">' + cards.join('') + '</div>' : '') +
      (chips.length ? '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:4px 0 14px"><span class="small muted">Completed today:</span>' + chips.join('') + '</div>' : '');
  }
  /* Dashboard "Surveys" row: locked for Junior (unlock at Senior), open for Senior and Elite */
  function dashSurveys() {
    const d = user.data, li = lvlIdx(), inv = d.inv || (d.inv = { done: [] }), L1 = LEVELS[1];
    const tile = x => { const done = inv.done.includes(x.id), ok = li >= 1;
      return '<div class="dtask' + (done ? ' done' : '') + '" style="' + (ok ? '' : 'background:#6b7280;color:#fff') + '"><div class="dt-top"><span class="dt-ic">' + (ok ? x.ic : '🔒') + '</span></div><b class="dt-t"' + (ok ? '' : ' style="color:#fff"') + '>' + (ok ? x.ttl : 'Paid invitation') + '</b>' + (ok ? '<span class="badge reward dt-r" data-keep>' + invLabel(x) + '</span>' : '') +
        (done ? '<span class="dt-done">Done ✓</span>' : ok ? '<button class="btn sm" data-act="inv-start" data-id="' + x.id + '">Open →</button>' : '<button class="btn sm" data-act="tab" data-tab="levels">Unlock</button>') + '</div>'; };
    if (li < 1) {
      const xp = d.xpTotal || 0, pct = Math.min(100, Math.floor(xp / L1.xp * 100)), tr = Math.min(1, (d.trust || 0) / (L1.trust || 1)), tw = tr >= 1 ? 'Trusted' : tr >= 0.7 ? 'Almost there' : tr >= 0.3 ? 'Growing' : 'Building';
      const perk = (ic, t) => '<div style="display:flex;gap:8px;align-items:center;margin:4px 0"><span>' + ic + '</span><span class="small">' + t + '</span></div>';
      return '<div class="card"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>🚀 Your goal: reach Senior</b><span class="badge reward">' + pct + '% there</span></div>' +
        '<div class="small muted" style="margin:4px 0 10px">Senior unlocks paid surveys and other paid invitations, so you reach your payout faster.</div>' +
        '<div style="display:flex;justify-content:space-between"><span class="small muted">XP to Senior</span><b data-keep>' + fmt(Math.min(xp, L1.xp)) + ' / ' + fmt(L1.xp) + '</b></div><div class="bar big"><i style="width:' + Math.max(2, Math.min(100, xp / L1.xp * 100)) + '%"></i></div>' +
        '<div style="display:flex;justify-content:space-between;margin-top:8px"><span class="small muted">Trust</span><b>' + tw + '</b></div><div class="bar"><i style="width:' + Math.max(2, Math.min(100, tr * 100)) + '%"></i></div>' +
        '<div class="small" style="margin:12px 0 4px"><b>What you unlock at Senior:</b></div>' + perk('📋', 'Paid surveys and invitations (not daily, not guaranteed)') + perk('📧', 'Paid invitation alerts: as a Senior you get an email whenever a new paid invitation is ready, so you can be among the first to join') + perk('💸', 'More ways to reach your payout faster') + perk('🎁', 'More payout options') +
        '<div class="small" style="margin:12px 0 4px"><b>How to get there:</b></div>' + perk('✅', 'Finish your daily tests to earn XP') + perk('📅', 'Come back regularly to build Trust') + perk('🎯', 'Answer honestly and pay attention') +
        '<button class="btn wide" style="margin-top:10px" data-act="tab" data-tab="levels">See how to unlock →</button></div>';
    }
    return '<div class="card"><b>📋 Surveys and other paid invitations</b>' + (li >= 1 ? '<div class="small muted" style="margin:4px 0 8px">Short paid surveys and invitations. New ones appear from time to time.</div>' : '<div class="small muted" style="margin:4px 0 8px">🔒 Unlock surveys and other paid invitations at Senior. Reach your payout faster (' + fmt(Math.min(d.xpTotal || 0, L1.xp)) + ' / ' + fmt(L1.xp) + ' XP).</div>') +
      '<div class="dtasks">' + INVITES.map(tile).join('') + '</div><div style="margin-top:8px"><button class="linkbtn" data-act="tab" data-tab="invites">' + (li >= 1 ? 'See all invitations →' : 'See how to unlock →') + '</button></div></div>';
  }
  /* Brand Tournament: its own slim row under the 4 category cards */
  function dashTourn(list) {
    const t = list.find(x => x.id === 'tourn'), p = tPair();
    const opt = (k, h) => '<div class="ab-opt" style="pointer-events:none">' + h + '<div class="lab">Option ' + k + '</div></div>';
    return '<div class="card dtourn2"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3 style="margin:0">🏆 Today\'s Tournament</h3><span class="badge reward">+50 Coins now · bonus later</span></div>' +
      '<p class="small muted" style="margin:6px 0 10px">Which one wins? Pick your favourite. Results come in about 2 to 3 hours.</p>' +
      '<div class="ab-grid" style="margin-bottom:10px">' + opt('A', p.a) + opt('B', p.b) + '</div>' +
      (t.done ? '<div class="center"><span class="dt-done">Done ✓ · check back for the result</span></div>' : '<button class="btn wide" data-act="task-go" data-go="tourn">Pick the winner →</button>') + '</div>';
  }  /* Live sponsored campaigns: tests that brands launched from BrandPulse for Business */
  function sponsoredSection() {
    const tests = brandTests(), dl = user.data.daily; if (tests.length) return '';
    const head = '<div class="sponshead"><h3>🏢 ' + (tests.length ? 'Bonus Task from a partner brand' : 'Bonus Tasks') + '</h3><span class="badge reward">' + (tests.length ? 'NEW · ' : '') + 'Bonus 75 Coins · Special invitations 200 to 300 Coins</span></div>';
    if (!tests.length) return '<div class="card spons">' + head + '<p class="small muted">No brand challenges right now. When a brand launches a test in BrandPulse for Business, it appears here as a New Brand Challenge and you earn Coins for voting.</p><p class="small muted">Have a test code from the Business portal? Paste it on the <a href="#for-brands">For Brands</a> page.</p></div>';
    const b = tests[tests.length - 1];
    return '<div class="card spons">' + head + '<div class="sponsrow"><div class="dt-ic">🏢</div><div class="dtb"><b>' + esc(b.brand) + '</b><div class="small muted">' + esc(b.q) + '</div><div class="small muted">' + esc(b.market || 'ALL') + ' · ' + fmt(b.votes || 0) + ' voters wanted</div></div>' +
      (dl.brand ? '<span class="dt-done">Done ✓</span>' : '<button class="btn sm" data-act="duel-start" data-kind="brand">Vote (+' + brandPts() + ' Coins)</button>') + '</div></div>';
  }
  /* "How you earn and get paid" explainer (Dashboard and Rewards) */
  function earnCard() {
    return '<div class="card earnx"><h3>💰 How you earn &amp; get paid</h3>' +
      '<div class="ex"><b>Why we pay you</b><p class="small muted">Brands and agencies pay to test their logos, ads and packaging before launching campaigns. We share that revenue, plus ad revenue, with you for honest 5-second feedback.</p></div>' +
      '<div class="ex"><b>Two ways to win</b><p class="small muted">Weekly Prize Draw from day one: 50 winners share $500 every Tuesday.</p><p class="small muted">Redeem a $10 gift card or virtual Visa at 20,000 Coins. PayPal and more unlock at Senior.</p></div>' +
      '<div class="ex"><b>Pro tip</b><p class="small muted">Keep your daily streak for up to 2.0x Coins, and vote carefully: quality checks protect your rewards.</p></div></div>';
  }
  const AV_COLORS = ['#DBEAFE', '#DCFCE7', '#FEF3C7', '#FCE7F3'];

  /* ---------- Levels ---------- */
  const DAILY_EST = 600;   /* rough Coins per day when all 4 tasks are done (our own estimate) */
  function lvlProgress(i) {
    const d = user.data, L = LEVELS[i], xp = d.xpTotal || 0;
    return { xp: Math.min(100, L.xp ? xp / L.xp * 100 : 100), st: Math.min(100, L.trust ? (d.trust || 0) / L.trust * 100 : 100), ok: i <= lvlIdx() };
  }
  function dashLevel(noBtn) {
    const li = lvlIdx(), L = lvl(), nxt = LEVELS[li + 1], d = user.data, xp = d.xpTotal || 0;
    const head = '<div class="lv-head"><span class="lv-ic">' + L.ic + '</span><div><div class="eyebrow">YOUR LEVEL</div><h2><span>' + L.n + '</span></h2></div></div>';
    const body = nxt ? '<div class="lv-line"><span><span>Next: </span><b>' + nxt.n + '</b></span><span class="muted small" data-keep>' + fmt(Math.min(xp, nxt.xp)) + ' / ' + fmt(nxt.xp) + ' XP</span></div><div class="bar big"><i style="width:' + Math.min(100, xp / nxt.xp * 100) + '%"></i></div><p class="small muted">' + nxt.unlock + '</p><p class="small muted">Keep your votes honest and accurate to build trust: Surveys, more paid invites and more payout options.</p>' : '<p class="small muted">Top level reached. Thank you for being an honest voter!</p>';
    return '<div class="card lvcard">' + head + body + (noBtn ? '' : '<button class="btn sec" data-act="tab" data-tab="levels">See all tier perks →</button>') + '</div>';
  }
  function viewLevels() {
    const d = user.data, li = lvlIdx(), xp = d.xpTotal || 0;
    const steps = [['☀️', 'Check in every day', 'Keeps your streak alive and pays +50 Coins'], ['🧪', 'Vote in the Brand Lab', 'Test votes pay +15 Coins each, plus a finish bonus. Live brand campaigns pay 200 to 300 Coins per vote (free brand tests pay 75)'], ['🏆', 'Pick a tournament finalist', '+50 Coins now, and a bonus when the result is revealed'], ['🎁', 'Check in and finish 3 of 5 test categories', 'Opens the Daily Chest (+50 Coins)']];
    const cards = LEVELS.map((l, i) => {
      const p = lvlProgress(i), state = i < li ? 'done' : i === li ? 'now' : 'next';
      const days = i ? Math.max(1, Math.ceil(Math.max(0, l.xp - xp) / DAILY_EST)) : 0;
      const req = i ? '<div class="lv-req"><div class="lv-r"><span><span>XP needed</span></span><b data-keep>' + fmt(Math.min(xp, l.xp)) + ' / ' + fmt(l.xp) + '</b></div><div class="bar"><i style="width:' + p.xp + '%"></i></div>' +
        '<div class="lv-r"><span><span>Trust</span></span><b data-keep>' + (p.st >= 100 ? 'Trusted' : p.st >= 70 ? 'Almost there' : p.st >= 35 ? 'Growing' : 'Building') + '</b></div><div class="bar"><i style="width:' + p.st + '%"></i></div>' +
        '' + '</div>' : '<p class="small muted">Everyone starts here.</p>';
      const gets = l.gets.map(g => '<li>' + g + '</li>').join('');
      return '<div class="card lvl-card ' + state + '"><div class="lv-head"><span class="lv-ic">' + (state === 'next' ? '🔒' : l.ic) + '</span><div style="flex:1"><div class="eyebrow">LEVEL ' + (i + 1) + '</div><h2><span>' + l.n + '</span></h2></div>' + (state === 'now' ? '<span class="badge reward">YOU ARE HERE</span>' : state === 'done' ? '<span class="badge">DONE</span>' : '') + '</div>' +
        '<h4>How to get there</h4>' + req + '<h4>What you get</h4><ul class="lv-list">' + gets + '</ul></div>';
    }).join('');
    const how = '<div class="card"><h3>How to earn XP</h3><p class="small muted">XP is the total of all Coins you have ever earned. Spending Coins never lowers your level.</p>' + steps.map(s => '<div class="way"><span class="wic">' + s[0] + '</span><div class="wb"><b>' + s[1] + '</b><div class="small muted">' + s[2] + '</div></div></div>').join('') + '</div>';
    return '<div class="pagehead"><h2>⭐ Levels</h2><p class="muted">Junior: prove your effort and accuracy. Senior: become a Trusted Reviewer. Elite: Top Researcher. Brands pay for honest opinions, so the more you are trusted, the more paid work reaches you, and the whole team earns.</p></div>' + dashLevel(true) + how + cards +
      '<p class="small muted center">Level requirements are prototype settings and would be tuned with real player data. Paid invites depend on brand orders and are not daily or guaranteed. In the live product, Elite also checks steady accuracy across paid rounds.</p>';
  }

  /* ---------- Earn More (ways + tips) ---------- */
  /* Invite friends (Earn More). Hidden rule: only the first 2 invited friends can earn the inviter bonus; this limit is never shown to users. */
  function inviteCard() {
    const g = geoRate(user.country), fr = Math.round(50 * g), me = Math.round(500 * g);
    const ref = 'https://brandpulse.example/join?ref=' + encodeURIComponent(user.username);
    const step = (n, t, s) => '<div class="tip"><b>' + n + ' ' + t + '</b><span class="small muted"> ' + s + '</span></div>';
    return '<div class="card"><h3>📤 Invite friends</h3><p class="small muted">Know someone who would enjoy giving quick opinions? Share your personal link. You both get Coins.</p>' +
      '<div class="refbox"><span id="ref-text">' + esc(ref) + '</span><button class="btn sm" data-act="copy-ref">Copy</button></div>' +
      '<div class="small" style="margin:12px 0 4px"><b>How it works</b></div>' +
      step('1️⃣', 'Your friend joins with your link.', 'They register and confirm their account. They get <b>+' + fr + ' Coins</b> as a welcome gift.') +
      step('2️⃣', 'They complete the daily tests.', 'They do the daily tests on <b>3 days in a row</b>.') +
      step('3️⃣', 'You get your reward.', 'You receive <b>+' + fmt(me) + ' Coins</b> once your friend has finished step 2.') +
      '<div class="small" style="margin:12px 0 4px"><b>Your invited friends</b></div>' +
      '<div class="way"><span class="wic">👤</span><div class="wb"><b>Sample friend</b><div class="small muted">Registered · day 2 of 3 · demo data</div><div class="bar"><i style="width:66%"></i></div></div><span class="badge reward">+' + fmt(me) + '</span></div>' +
      '<p class="small muted" style="margin-top:10px">Rules: one account per person. Duplicate or fake accounts do not count. Rewards are credited after a short review and can be withheld in case of abuse. Friends invited from the same device or household may not qualify.</p></div>';
  }

  function viewEarn() {
    const way = (ic, t, s, r) => '<div class="way"><span class="wic">' + ic + '</span><div class="wb"><b>' + t + '</b><div class="small muted">' + s + '</div></div><span class="badge reward">' + r + '</span></div>';
    const st = user.data.streak, d = user.data;
    const sRows = [3, 5, 7, 14].map(n => '<div class="srow' + (st >= n ? ' got' : '') + '"><span class="sday">Day ' + n + '</span><span class="sbar"><i style="width:' + Math.min(100, st / n * 100) + '%"></i></span><span class="sval">+' + fmt(STREAK_BONUS[n]) + ' Coins</span><span class="sst">' + (st >= n ? '✓' : '🔒') + '</span></div>').join('');
    const goals = '<div class="card goals"><h3>🎯 Your goals</h3>' +
      '<div class="goal"><b>Weekly Prize Draw</b><span class="small muted"> Reach the weekly goal with your votes and tasks, then claim your entry.</span><div class="small" style="margin-top:4px">This week: <b>' + fmt(d.weeklyXP) + '</b> Coins toward the goal</div></div>' +
      '<div class="goal"><b>$10 voucher</b><span class="small muted"> Save 20,000 Coins and redeem it any time.</span><div class="bar big"><i style="width:' + Math.min(100, d.coins / THRESHOLD * 100) + '%"></i></div><div class="small muted" style="margin-top:4px">' + fmt(Math.min(d.coins, THRESHOLD)) + ' / ' + fmt(THRESHOLD) + ' Coins</div></div></div>' +
      '<div class="card"><h3>🔥 Streak bonuses</h3><p class="small muted">Check in every day. Reach a day to unlock the bonus. You are on day <b>' + st + '</b>. Your multiplier also grows by 0.1x per day, up to 2x.</p>' +
      '<div class="shead"><span>Streak</span><span>Progress</span><span>Bonus</span><span></span></div>' + sRows + '</div>';
    return '<div class="pagehead"><h2>💡 Earn More</h2><p class="muted">Simple ways to collect more Coins, plus tips to keep your streak.</p></div>' + goals + inviteCard() +
      '<div class="card"><h3>Ways to earn</h3>' +
      way('☀️', 'Daily check-in', 'Open the app once a day.', '+50') +
      way('🏷️', 'Logos & Brand Identity', '2 to 3 logo battles: 10 to 20 Coins per vote (changes daily), plus a finishing bonus.', 'up to +75') +
      way('🛒', 'E-Commerce & Packaging', '3 to 4 product and store tests: 10 to 20 Coins per vote (changes daily), plus a finishing bonus.', 'up to +100') +
      way('🎮', 'Game Icons & App Art', '3 to 4 gaming tests: 10 to 20 Coins per vote (changes daily), plus a finishing bonus.', 'up to +100') +
      way('💬', 'Names, Domains & Headlines', '3 to 4 name and copy tests: 10 to 20 Coins per vote (changes daily), plus a finishing bonus.', 'up to +100') +
      way('📣', 'Ads, Landing Pages & YouTube', '3 to 4 ad and video tests: 10 to 20 Coins per vote (changes daily), plus a finishing bonus.', 'up to +100') +
      way('🏆', 'Brand Tournament', '+50 for your pick, plus a result bonus when you come back.', '+50 and more') +
      way('🎁', 'Daily Chest', 'Check in and finish 3 of the 5 test categories.', '+50') +
      '<button class="btn" data-act="tab" data-tab="home" style="margin-top:12px">📋 Go to today\'s tests</button></div>' +
      '<div class="card"><h3>Tips</h3>' +
      '<div class="tip"><b>🔥 Keep your streak.</b><span class="small muted"> A longer streak raises your multiplier, up to 2x.</span></div>' +
      '<div class="tip"><b>🛡️ Use a Streak Shield.</b><span class="small muted"> It saves your streak if you miss a day.</span></div>' +
      '<div class="tip"><b>🏆 Check back in a few hours.</b><span class="small muted"> Your tournament closes once enough votes are in, usually within 2-3 hours. Come back to see how many Coins you earned and what extra bonus you got.</span></div>' +
      '<div class="tip"><b>🎯 Vote honestly.</b><span class="small muted"> Brands pay for real opinions, and quality checks protect your rewards.</span></div>' +
      '<div class="tip"><b>📤 Invite friends.</b><span class="small muted"> Share your link from this page or your Profile.</span></div></div>';
  }

  /* ---------- Brand Lab: Logo A/B Battle and Name & Slogan Showdown ---------- */
  const VOTE_PTS = 15, LOGO_BONUS = 70, SLOGAN_BONUS = 10, TOURN_PICK = 50, TOURN_WIN = 300, TOURN_LOSE = 100;
  const TXT = (b, t) => '<div class="txtopt"><b>' + b + '</b><span>' + t + '</span></div>';
  /* logo/image sent from BrandPulse for Business (only data:image URLs are accepted) */
  const IMGOPT = (src, b, t) => /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(src || '') ? '<div class="txtopt"><img class="timg" src="' + src + '" alt="' + t + '"><span>' + t + '</span></div>' : TXT(b, t);
  const SLOGANS = [
    { id: 's1', ind: 'Business Name Test', q: 'Which business name do you prefer for a cat veterinarian?', opts: [TXT('Dr. Cat', ''), TXT('Dorris Animal Hospital', ''), TXT('City Kitty Care', '')], base: [23, 47, 30] },
    { id: 's2', ind: 'Domain Name Test', q: 'Which domain name do you prefer for a cat veterinarian?', opts: [TXT('dr-cat.net', ''), TXT('cat.vet', ''), TXT('catdoc.life', ''), TXT('cat-vets.com', '')], base: [13, 43, 3, 41] },
    { id: 's3', ind: 'Ad Headline Test', q: 'Same coffee brand: which ad headline would make you click?', opts: [TXT('Ember Roast', 'Wake up to better.'), TXT('Ember Roast', 'Small batch, big mornings.'), TXT('Ember Roast', 'Fresh roasted, shipped today.')], base: [30, 44, 26] }
  ];
  /* Streak bonus tasks: extra rounds that unlock as the daily streak grows (dummy brands). Each pays 15 Coins per vote plus a completion bonus. */
  const EXTRA = {
    b1: [
      { id: 'x11', q: 'Which brand name sounds more premium?', base: [54, 46], a: TXT('Kelo', 'Coffee roasters'), b: TXT('Lumeo', 'Coffee roasters') },
      { id: 'x12', q: 'Which name is easier to remember?', base: [48, 52], a: TXT('Zorvo', 'Fintech app'), b: TXT('Pelto', 'Fintech app') },
      { id: 'x13', q: 'Which name fits a fitness brand better?', base: [61, 39], a: TXT('Vimo', 'Fitness gear'), b: TXT('Orbik', 'Fitness gear') }
    ],
    b2: [
      { id: 'x21', q: 'Which headline is more convincing?', base: [52, 48], a: TXT('Kelo', 'Fresh beans, delivered.'), b: TXT('Kelo', 'Your best morning yet.') },
      { id: 'x22', q: 'Which headline would you click?', base: [45, 55], a: TXT('Pelto', 'Save more, stress less.'), b: TXT('Pelto', 'Money made simple.') },
      { id: 'x23', q: 'Which headline feels more motivating?', base: [58, 42], a: TXT('Vimo', 'Train smarter today.'), b: TXT('Vimo', 'Your stronger self starts now.') }
    ],
    b3: [
      { id: 'x31', q: 'Which tagline is easier to remember?', base: [50, 50], a: TXT('Lumeo', 'Taste the glow.'), b: TXT('Lumeo', 'Pure and simple.') },
      { id: 'x32', q: 'Which tagline sounds more trustworthy?', base: [56, 44], a: TXT('Zorvo', 'Safe by design.'), b: TXT('Zorvo', 'Money you can trust.') },
      { id: 'x33', q: 'Which tagline sounds more modern?', base: [47, 53], a: TXT('Orbik', 'Move your way.'), b: TXT('Orbik', 'Built for tomorrow.') }
    ]
  };
  const BONUS_TASKS = [
    { id: 'b1', at: 3, bonus: 60, t: 'Bonus task: Name Round (3 pairs)', r: 'up to +105' },
    { id: 'b2', at: 5, bonus: 90, t: 'Bonus task: Headline Round (3 pairs)', r: 'up to +135' },
    { id: 'b3', at: 7, bonus: 120, t: 'Bonus task: Tagline Round (3 pairs)', r: 'up to +165' }
  ];
  const TAGS = ['More Modern', 'More Trustworthy', 'Cleaner Look'];
  const brandTests = () => readJSON('bp_tests', []).filter(x => x.plan !== 'paid' || (user && lvlIdx() >= 1)); /* free tests reach every voter, paid tests only Senior and Elite */
  /* demo hand-off from BrandPulse for Business: a base64 test code (from a link or pasted). Returns the brand name or '' */
  function importTest(code) {
    try {
      const t = JSON.parse(decodeURIComponent(escape(atob(String(code).trim().replace(/\s+/g, ''))))), s = (x, n) => String(x || '').slice(0, n);
      const brand = s(t.brand, 30) || 'Demo Brand Co.', qq = s(t.q, 90), a = s(t.a, 60), b = s(t.b, 60);
      if (!qq || !a || !b) return '';
      const tests = readJSON('bp_tests', []);
      tests.push({ id: Date.now(), brand: brand, q: qq, a: a, b: b, pa: 42 + (a.length * 7 + b.length * 13 + brand.length) % 26, votes: Math.min(parseInt(t.votes, 10) || 100, 50000), market: s(t.market, 60) || 'ALL', plan: t.plan === 'paid' ? 'paid' : 'free' });
      writeJSON('bp_tests', tests.slice(-5));
      return brand;
    } catch (e) { return ''; }
  }
  const duelRounds = k => EXTRA[k] ? EXTRA[k] : k === 'brand' ? brandTests().slice(-1).map(b => ({ id: 'bt' + b.id, q: b.q, req: b.plan === 'paid', base: [b.pa, 100 - b.pa], a: IMGOPT(b.imgA, esc(b.brand), esc(b.a)), b: IMGOPT(b.imgB, esc(b.brand), esc(b.b)) })) : isLab(k) ? (a => labIds(k).map(id => a.filter(r => r.id === id)[0]).map(r => PRO0[r.id] ? Object.assign({}, r, { opts: PRO0[r.id]() }) : r))(L6().concat(L6X(), LAND())) : daySet() === 2 ? SLOGANS_X[1].concat(SLOGANS.slice(0, 1)) : daySet() ? SLOGANS_X[0] : SLOGANS;
  const pageTabs = (cur, items) => '<div class="seg" style="margin-bottom:12px">' + items.map(x => '<button data-act="tab" data-tab="' + x[0] + '" class="' + (cur === x[0] ? 'on' : '') + '">' + x[1] + '</button>').join('') + '</div>';
  function viewLab() {
    const s = ui.duel, dl = user.data.daily;
    if (!s) {
      const IND = [['all', 'All'], ['brand', 'Brands & Logos'], ['shop', 'E-commerce'], ['pack', 'Packaging'], ['game', 'Gaming'], ['ads', 'Ads & Copy']];
      const KIND_IND = { logo: ['brand'], shop: ['shop', 'pack'], game: ['game'], slogan: ['ads'], ads: ['ads'], brand: ['brand'] };
      const fi = ui.labInd || 'all', show = k => fi === 'all' || (KIND_IND[k] || []).indexOf(fi) > -1;
      const chips = '<div style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 14px">' + IND.map(x => '<button data-act="lab-ind" data-v="' + x[0] + '" style="border:1px solid ' + (fi === x[0] ? '#2563EB' : '#D5DCE8') + ';background:' + (fi === x[0] ? '#2563EB' : '#fff') + ';color:' + (fi === x[0] ? '#fff' : '#0F172A') + ';border-radius:999px;padding:7px 14px;font-weight:700;font-size:13px;cursor:pointer">' + x[1] + '</button>').join('') + '</div>';
      const order = ['logo', 'shop', 'game', 'slogan', 'ads'], next = order.filter(k => !dl[k])[0];
      const NM = { logo: LAB_SECTIONS.logo.name, shop: LAB_SECTIONS.shop.name, game: LAB_SECTIONS.game.name, slogan: 'Names, Domains & Headlines', ads: LAB_SECTIONS.ads.name }, IC = { logo: LAB_SECTIONS.logo.ic, shop: LAB_SECTIONS.shop.ic, game: LAB_SECTIONS.game.ic, slogan: '💬', ads: LAB_SECTIONS.ads.ic };
      const hero = next ? '<div class="card hl" style="display:flex;align-items:center;gap:12px"><div style="font-size:30px">' + IC[next] + '</div><div style="flex:1;min-width:0"><div class="small muted"><b>⭐ PICK OF THE DAY</b></div><b>' + NM[next] + '</b><div class="small muted">About 30 seconds · Coins for every honest vote</div></div><button class="btn sm" data-act="duel-start" data-kind="' + next + '">Start →</button></div>' : '<div class="card hl center"><b>✅ You finished all of today\'s tests.</b><div class="small muted">Come back tomorrow for new brand choices.</div></div>';
      const card = (kind, ic, title, sub, done, rew) => !show(kind) ? '' : '<div class="card duelcard"><div class="dic">' + ic + '</div><div class="db"><b>' + title + '</b><div class="small muted">' + sub + '</div></div>' +
        (done ? '<span class="badge ok">Done today ✓</span>' : '<span class="badge reward">' + rew + '</span>') + '<button class="btn sm" style="width:auto;min-width:84px" data-act="duel-start" data-kind="' + kind + '">' + (done ? 'Vote again' : 'Start') + '</button></div>';
      return '<div class="pagehead"><h2>🧪 Brand Lab</h2><p class="muted">Choose what you want to test. Real brand choices, about five seconds each.</p></div>' + hero + chips +
        ['logo', 'shop', 'game'].map(k => card(k, LAB_SECTIONS[k].ic, LAB_SECTIONS[k].name, LAB_SECTIONS[k].sub.replace(/^\d/, catN(k)), dl[k], 'up to +' + catUp(k))).join('') +
        card('slogan', '💬', 'Names, Domains & Headlines', catN('slogan') + ' tests: business name, domain, ad headline', dl.slogan, 'up to +' + catUp('slogan')) +
        card('ads', LAB_SECTIONS.ads.ic, LAB_SECTIONS.ads.name, LAB_SECTIONS.ads.sub.replace(/^\d/, catN('ads')), dl.ads, 'up to +' + catUp('ads')) +
        (brandTests().length ? card('brand', '🏢', 'New Brand Challenge', '<span>A brand wants your opinion:</span> <span data-keep>' + esc(brandTests().slice(-1)[0].brand) + '</span>', dl.brand, '+' + brandPts() + ' Bonus') : '') +
        (fi !== 'all' ? '' : '<div class="card duelcard"><div class="dic">🏆</div><div class="db"><b>Brand Tournament</b><div class="small muted">Pick the finalist. Results unlock once enough votes are in, usually within 2-3 hours.</div></div>' +
        (dl.tourn ? '<span class="badge ok">Done today ✓</span>' : '<span class="badge reward">+50 now, more later</span>') + '<button class="btn" data-act="tab" data-tab="tourn">' + (dl.tourn ? 'View your pick and result' : 'Open tournament') + '</button></div>') +
        paidTests() +
        '<div class="card"><b>💼 How this makes money</b><p class="muted small" style="margin:4px 0 0">Brands pay for fast creative tests. You get Coins for each honest vote, and we use quality checks to filter bots.</p></div>' +
        adBlock('What is A/B testing?', 'A/B testing shows two versions of a design to different people and counts which one wins. Brands use it to choose logos, packaging and ads. Your quick taps are anonymous and help them decide faster than a long questionnaire.');
    }
    const rounds = duelRounds(s.kind), total = rounds.length;
    if (s.done) {
      return '<div class="card hl center"><div style="font-size:44px">🏁</div><h2>All votes in!</h2><p class="muted">' + ((s.paid || s.bonus) ? 'You earned <b style="color:var(--accent2)">+' + fmt(s.paid + s.bonus) + ' Coins</b> for this task.' : 'Thanks for voting! Coins for this task were already earned today.') + '</p>' +
        '<button class="btn" data-act="duel-exit">Back to Dashboard</button>' + '</div>' + weeklyNudge() +
        adBlock('Why brands love fast feedback', 'Quick visual votes show first impressions, which are often what decides a purchase. Aggregated and anonymous, they help brands improve designs before launch.');
    }
    const p = rounds[s.round], picked = s.picked, O = p.opts || [p.a, p.b], lab6 = isLab(s.kind);
    const opt = (k, i) => '<div class="ab-opt' + (picked ? (picked === k ? ' chosen' : ' lost') : '') + (!lab6 ? ' txt' : '') + '" ' + (picked ? '' : 'data-act="duel-pick" data-k="' + k + '" role="button" tabindex="0"') + '>' + (lab6 && !p.check ? frameOpt(p.id, O[i]) : O[i]) +
      '<div class="lab">Option ' + k.toUpperCase() + '</div>' + (p.caps ? '<div class="cap">' + p.caps[i] + '</div>' : '') + '</div>';
    const need = (lab6 || s.kind === 'brand') && !p.check && cmtReq(p), cl = (s.cmt || '').trim().length;
    const cmtBox = !s.tag ? '' : need ? '<div class="small" style="margin-top:10px"><b>Required for Senior and Elite reviewers:</b> <span>explain your choice (at least ' + CMT_MIN + ' characters).</span></div><input id="duel-cmt" class="cmt" type="text" maxlength="140" value="' + esc(s.cmt || '') + '" autocomplete="off"><div id="cmt-count" class="small muted">' + cl + ' / ' + CMT_MIN + '</div>' :
      '<div class="small muted" style="margin-top:10px"><span>' + (s.kind === 'brand' ? 'Your opinion for the brand: tell them why you chose it. 3 or more words earn' : 'Optional: add your own words, 3 or more words earn') + '</span> <b data-keep>+' + CMT_BONUS + '</b> <span>Coins</span></div><input id="duel-cmt" class="cmt" type="text" maxlength="140" value="' + esc(s.cmt || '') + '" autocomplete="off">';
    const tags = (picked && !p.check) ? '<div class="tags"><div class="small muted center">Why? Tap one reason to continue</div><div class="tagrow">' + (lab6 && p.tags ? p.tags : s.kind === 'slogan' ? ['Clearer Benefit', 'More Memorable', 'Sounds Trustworthy'] : TEXT_TAGS).map(t => '<button class="tag' + (s.tag === t ? ' on' : '') + '" data-act="duel-tag" data-t="' + t + '">' + t + '</button>').join('') + '</div>' + cmtBox + '</div>' : '';
    const realN = rounds.slice(0, s.round + 1).filter(r => !r.check).length, realT = rounds.filter(r => !r.check).length;
    const nextOff = !p.check && (!s.tag || (need && cl < CMT_MIN));
    return '<div class="sectionhead"><h2>' + (lab6 ? LAB_SECTIONS[s.kind].name : s.kind === 'slogan' ? 'Names, Domains & Headlines' : EXTRA[s.kind] ? 'Streak bonus task' : 'New Brand Challenge') + '</h2><button class="linkbtn" data-act="duel-exit">Quit</button></div>' +
      (lab6 ? '<div class="small muted center">' + (p.check ? 'Quality check' : 'Round ' + realN + ' of ' + realT) + '</div>' : '') +
      '<div class="dots">' + (lab6 ? rounds.filter(r => !r.check).map((_, i) => '<i class="' + (i < realN ? 'on' : '') + '"></i>').join('') : rounds.map((_, i) => '<i class="' + (i <= s.round ? 'on' : '') + '"></i>').join('')) + '</div>' +
      '<div class="card' + (p.check ? ' hl' : '') + '">' + (p.ind ? '<div class="indbadge">' + esc(p.ind) + '</div>' + (lab6 && !p.check ? ' <span class="simbadge">Sample campaign simulation</span>' : '') + '<br>' : '') + '<b>' + esc(p.q) + '</b>' + (s.warn ? '<div class="status bad" style="margin-top:10px">That was not the right option. Quality check: please read the instruction and try again.</div>' : '') +
      '<div class="ab-grid n' + O.length + '">' + O.map((_, i) => opt('abcd'[i], i)).join('') + '</div>' +
      (picked ? (p.check ? '<div class="status good">✅ Quality check passed. Thanks for paying attention!</div>' : '<div class="small muted center" style="margin-bottom:10px">✅ Vote saved. Brands see the combined result of all voters, never yours alone.</div>') + tags +
        '<button class="btn" id="duel-next" data-act="duel-next"' + (nextOff ? ' disabled' : '') + '>' + (s.round === total - 1 ? 'Finish' : 'Next →') + '</button>' : '<div class="small muted center">Tap the one you prefer</div>') + '</div>' +
      adBlock('First impressions in five seconds', 'People form an opinion about a logo or package in a fraction of a second. That is why short visual votes are so useful: they capture the gut reaction before overthinking starts.');
  }

  /* ---------- Brand Tournament ---------- */
  const TPAIRS = [
    { id: 't1', brand: 'Aurora Bank', win: 'a', share: 58,
      a: SV('#0b3b8f', '<circle cx="60" cy="60" r="30" fill="none" stroke="#7dd3fc" stroke-width="8"/><path d="M42 74l18-36 18 36" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>'),
      b: SV('#065f46', '<path d="M60 22c22 6 30 24 22 44-6 14-20 22-22 32-2-10-16-18-22-32-8-20 0-38 22-44z" fill="#6ee7b7"/><circle cx="60" cy="56" r="9" fill="#065f46"/>') },
    { id: 't2', brand: 'Volt Mobility', win: 'b', share: 61,
      a: SV('#fef3c7', '<circle cx="38" cy="78" r="14" fill="none" stroke="#1f2937" stroke-width="7"/><circle cx="84" cy="78" r="14" fill="none" stroke="#1f2937" stroke-width="7"/><path d="M38 78l18-34h20l8 34M56 44l-6-10h-8" fill="none" stroke="#1f2937" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'),
      b: SV('#4f46e5', '<path d="M30 80c6-30 30-46 60-40-4 28-24 48-60 40z" fill="#c7d2fe"/><path d="M34 78c14-12 26-20 44-30" stroke="#4f46e5" stroke-width="5" fill="none" stroke-linecap="round"/>') },
    { id: 't3', brand: 'Lumo Skincare', win: 'a', share: 54,
      a: SV('#fdf2f8', '<rect x="44" y="30" width="32" height="64" rx="12" fill="#f472b6"/><rect x="50" y="20" width="20" height="14" rx="4" fill="#9d174d"/><circle cx="60" cy="64" r="8" fill="#fff"/>'),
      b: SV('#f0fdf4', '<rect x="38" y="36" width="44" height="58" rx="8" fill="#14532d"/><rect x="44" y="24" width="32" height="14" rx="4" fill="#bbf7d0"/><rect x="46" y="56" width="28" height="4" fill="#bbf7d0"/><rect x="46" y="66" width="20" height="4" fill="#bbf7d0"/>') },
    { id: 't4', brand: 'Pixelforge Games', win: 'b', share: 63,
      a: SV('#1e1b4b', '<rect x="30" y="38" width="60" height="38" rx="14" fill="#a78bfa"/><rect x="40" y="52" width="14" height="5" fill="#1e1b4b"/><rect x="44" y="48" width="5" height="14" fill="#1e1b4b"/><circle cx="76" cy="50" r="4" fill="#1e1b4b"/><circle cx="68" cy="60" r="4" fill="#1e1b4b"/>'),
      b: SV('#0f172a', '<path d="M60 18l10 24 24 4-18 16 6 26-22-14-22 14 6-26-18-16 24-4z" fill="#22d3ee"/>') }
  ];
  /* a client's free test from BrandPulse for Business also becomes today's tournament (the newest test wins over the sample pairs) */
  const btPair = b => ({ id: 'bt' + b.id, brand: b.brand, q: b.q, client: true, win: b.pa >= 50 ? 'a' : 'b', share: Math.max(b.pa, 100 - b.pa), a: IMGOPT(b.imgA, esc(b.brand), esc(b.a)), b: IMGOPT(b.imgB, esc(b.brand), esc(b.b)) });
  const tPair = () => { const bt = brandTests().filter(x => x.plan !== 'paid').slice(-1)[0]; return bt ? btPair(bt) : TPAIRS[dayIdx() % TPAIRS.length]; };
  const newTourn = () => !!(user && !user.data.daily.tourn && tPair().client);
  const tById = id => TPAIRS.filter(p => p.id === id)[0] || (readJSON('bp_tests', []).filter(x => 'bt' + x.id === id).map(btPair)[0]) || TPAIRS[0];
  function viewTourn() {
    const d = user.data, dl = d.daily, pair = tPair(), pend = pendingResults();
    const fig = (p, k, cls) => '<div class="ab-opt' + (cls ? ' ' + cls : '') + '"' + (cls === 'pickable' ? ' data-act="tourn-pick" data-k="' + k + '" role="button" tabindex="0"' : '') + '>' + (k === 'a' ? p.a : p.b) + '<div class="lab">Option ' + k.toUpperCase() + '</div></div>';
    const spinCard = ui.tSpin ? '<div class="card hl center spincard"><div class="spinwheel">🎡</div><h3>Bonus spin: double your bonus!</h3><p class="muted"><span>Spin once for a 50% chance to double your tournament bonus of</span> <b data-keep>+' + ui.tSpin.amt + '</b> <span>Coins. You keep your Coins either way.</span></p><button class="btn" data-act="tourn-spin">🎡 Spin to double</button></div>' :
      (ui.tFlow ? (function () {
        const f = ui.tFlow, left = tasksList().filter(t => !t.done).length;
        return '<div class="card hl center"><div style="font-size:40px">' + (f.won ? '🏆' : '🗳️') + '</div><h3>' + (f.won ? 'Your pick matched the community winner!' : 'Not the winner this time. Thanks for voting!') + '</h3><p class="muted"><span>You earned</span> <b data-keep>+' + f.amt + '</b> <span>Coins</span></p>' +
          (f.spin ? (f.spin.won ? '<h3>Doubled!</h3><p class="muted"><span>You won</span> <b data-keep>+' + f.spin.amt + '</b> <span>extra Coins.</span></p>' : '<h3>No double this time</h3><p class="muted">Your Coins are safe!</p>') : '') + '</div>' + weeklyNudge() +
          (left ? '<button class="btn" data-act="tab" data-tab="home">Back to Dashboard</button><div class="center" style="margin:8px 0 14px"><button class="linkbtn" data-act="tab" data-tab="rewards">See your progress</button></div>' : '<button class="btn" data-act="tab" data-tab="rewards">See your progress →</button>');
      })() : '');    const tAmt = (h, won) => h.amt || (h.amt = won ? 200 + 25 * Math.floor(Math.random() * 5) : TOURN_LOSE);
    const results = pend.map(h => {
      const p = tById(h.pid), won = h.pick === p.win, pct = h.pick === p.win ? p.share : 100 - p.share;
      return '<div class="card hl"><div class="eyebrow"><span>RESULT</span> · <span data-keep>' + esc(p.brand.toUpperCase()) + '</span></div><h2>Community result</h2>' +
        '<div class="ab-grid">' + fig(p, 'a', p.win === 'a' ? 'chosen' : 'lost') + fig(p, 'b', p.win === 'b' ? 'chosen' : 'lost') + '</div>' +
        '<p class="muted small"><span>Winner:</span> <b data-keep>Option ' + p.win.toUpperCase() + ' · ' + p.share + '%</b> <span>of community votes (simulated in this demo)</span></p><p class="muted small"><span>Your pick:</span> <b data-keep>Option ' + h.pick.toUpperCase() + ' · ' + pct + '%</b></p>' +
        '<p class="status' + (won ? ' good' : '') + '">' + (won ? 'Your pick matched the community winner!' : 'Not the winner this time. Thanks for voting!') + '</p><p class="muted small">A winning pick can unlock a bonus spin that may double your bonus.</p><button class="btn" data-act="tourn-claim" data-d="' + h.date + '">🪙 Claim +' + tAmt(h, won) + ' Coins</button></div>';
    }).join('');
    let today_ = '';
    if (dl.tourn) {
      const h = d.tHist[d.tHist.length - 1];
      today_ = '<div class="card center"><div style="font-size:40px">🔒</div><h3>Your pick is locked in</h3><p class="muted"><span>Your pick:</span> <b data-keep>Option ' + h.pick.toUpperCase() + ' · ' + esc(pair.brand) + '</b></p><p class="muted"><span>The tournament closes once enough votes are in, in the next few hours or even sooner. We will email you, or visit again in 2-3 hours to see the community result, how many Coins you earned and what extra bonus you got.</span></p>' +
        '<button class="btn" data-act="demo-round">⚡ Demo: Complete Round &amp; Send Result Email</button></div>';
    } else {
      today_ = '<div class="card"><div class="eyebrow"><span>TODAY\'S SEMI-FINAL</span> · <span data-keep>' + esc(pair.brand.toUpperCase()) + '</span></div><b>' + (pair.client ? esc(pair.q) : 'Which logo should reach the final?') + '</b><div class="ab-grid">' + fig(pair, 'a', 'pickable') + fig(pair, 'b', 'pickable') + '</div>' +
        '<div class="small muted center">Results stay hidden until the round closes, so everyone votes on their own taste.</div></div>' +
        '<div class="card center"><button class="btn" data-act="demo-round">⚡ Demo: Complete Round &amp; Send Result Email</button><p class="small muted" style="margin:8px 0 0">For reviewers: casts a random pick, closes the round and shows the result email and bonus claim.</p></div>';
    }
    const hist = d.tHist.filter(h => h.claimed).slice(-5).reverse().map(h => '<div class="way"><span class="wic">🗳️</span><div class="wb"><b>' + esc(tById(h.pid).brand) + '</b><div class="small muted" data-keep>' + h.date + ' · Option ' + h.pick.toUpperCase() + '</div></div><span class="badge ok">Claimed</span></div>').join('');
    return '<div class="pagehead"><h2>🏆 Brand Tournament</h2><p class="muted">Pick the finalist. Check back in 2-3 hours to see if the community agreed.</p></div>' + spinCard + results + today_ +
      '<div class="card"><h3>How it works</h3><div class="step"><b>1</b><span>Pick the logo you prefer. You earn +' + TOURN_PICK + ' Coins now.</span></div><div class="step"><b>2</b><span>Check back in 2-3 hours. The round closes once enough votes are in, and we email you as soon as results unlock.</span></div><div class="step"><b>3</b><span>Come back to see how many Coins you earned and what extra bonus you got. Some days a bonus spin can even double it.</span></div></div>' +
      '<div class="hintbox">Depending on which industries request tests, some days have 2 or 3 tournaments. Check this tab for the latest round.</div>' +
      (hist ? '<div class="card"><h3>Past results</h3>' + hist + '</div>' : '') +
      adBlock('How brands pick a winner', 'Brands often narrow many designs down to two finalists and let real people choose. A tournament format makes the result easy to understand and easy to act on.');
  }
  /* ---------- Quick game 1: Odd One Out ---------- */
  const ODD_PAIRS = [['🍊', '🍑'], ['🐶', '🐺'], ['😀', '🙂'], ['⭐', '🌟'], ['🔶', '🔸'], ['🐱', '🐯'], ['🍎', '🍅'], ['🌕', '🌝'], ['🔵', '🟣'], ['🐸', '🐢']];
  function oddBoard(score) {
    const n = score < 3 ? 3 : score < 7 ? 4 : 5, p = ODD_PAIRS[Math.floor(Math.random() * ODD_PAIRS.length)], flip = Math.random() < 0.5;
    return { n, base: flip ? p[1] : p[0], odd: flip ? p[0] : p[1], idx: Math.floor(Math.random() * n * n) };
  }
  const backGames = '<button class="linkbtn" data-act="back-puzzle" style="padding-left:0">← Back to games</button>';
  const stepRow = (n, t) => '<div class="step"><b>' + n + '</b><span data-t>' + t + '</span></div>';
  function viewOdd() {
    const s = ui.odd || (ui.odd = { phase: 'intro' });
    const tail = adBlock('Visual attention in daily life', 'Spotting small differences quickly trains selective attention, the same skill used when scanning a shelf for a product or comparing two similar designs.');
    if (s.phase === 'intro') return backGames + '<div class="card hero center"><div style="font-size:54px">🔍</div><h2>Odd One Out</h2><p class="muted">Find the tile that looks different. You have 30 seconds.</p><div class="steps" style="text-align:left">' +
      stepRow(1, 'Tap the tile that is different.') + stepRow(2, 'Correct tap = +1 point. Wrong tap = -1 point.') + stepRow(3, 'Reach <b>5 points</b> to finish the task. Each point is 10 Coins (max 150).') + '</div><button class="btn" data-act="odd-start">Start</button></div>' + tail;
    if (s.phase === 'over') {
      const msg = s.first ? '🎉 Task done! You earned <b style="color:var(--accent2)">+' + fmt(s.paid) + ' Coins</b>.' : s.score >= 5 ? 'Nice score! Coins for this task were already earned today.' : 'You need 5 points to finish the task. Try again!';
      return backGames + '<div class="card hero center"><div style="font-size:54px">' + (s.score >= 5 ? '🏆' : '⏱️') + '</div><h2>Score: ' + s.score + '</h2><p class="muted">' + msg + '</p><div class="row"><button class="btn sec" data-act="back-puzzle">Back</button><button class="btn" data-act="odd-start">Play again</button></div></div>' + tail;
    }
    const b = s.board, fs = b.n === 3 ? 40 : b.n === 4 ? 32 : 26;
    let tiles = ''; for (let i = 0; i < b.n * b.n; i++) tiles += '<button class="tile" data-act="odd-tap" data-i="' + i + '" style="font-size:' + fs + 'px" aria-label="Tile ' + (i + 1) + '">' + (i === b.idx ? b.odd : b.base) + '</button>';
    return backGames + '<div class="sectionhead"><h2>Score: ' + s.score + '</h2><span class="chip" id="odd-time">⏱ ' + s.left + 's</span></div><div class="card"><div class="odd-grid" style="grid-template-columns:repeat(' + b.n + ',1fr)">' + tiles + '</div><div class="small center" style="color:var(--danger);min-height:20px;margin-top:8px">' + (s.msg || '') + '</div></div>';
  }

  /* ---------- Quick game 2: Sequence Memory ---------- */
  const PADS = ['#F2703A', '#4aa3ff', '#ffd23f', '#a78bfa'];
  function viewSeq() {
    const s = ui.seq || (ui.seq = { phase: 'intro' });
    const tail = adBlock('Working memory in everyday life', 'Holding a short pattern in mind while you repeat it is a classic memory exercise. It is the same mental muscle you use to remember a phone number or a shopping list.');
    if (s.phase === 'intro') return backGames + '<div class="card hero center"><div style="font-size:54px">🎵</div><h2>Sequence Memory</h2><p class="muted">Watch the lights, then repeat them.</p><div class="steps" style="text-align:left">' +
      stepRow(1, 'Watch the colored pads light up in order.') + stepRow(2, 'Tap the pads in the same order.') + stepRow(3, 'Each round adds one more light. Reach <b>round 3</b> to finish the task. Each round is 20 Coins (max 150).') + '</div><button class="btn" data-act="seq-start">Start</button></div>' + tail;
    if (s.phase === 'over') {
      const done = s.seq.length - 1;
      const msg = s.first ? '🎉 Task done! You earned <b style="color:var(--accent2)">+' + fmt(s.paid) + ' Coins</b>.' : done >= 3 ? 'Great memory! Coins for this task were already earned today.' : 'Reach round 3 to finish the task. Try again!';
      return backGames + '<div class="card hero center"><div style="font-size:54px">' + (done >= 3 ? '🏆' : '🧠') + '</div><h2>You completed ' + done + ' round' + (done === 1 ? '' : 's') + '</h2><p class="muted">' + msg + '</p><div class="row"><button class="btn sec" data-act="back-puzzle">Back</button><button class="btn" data-act="seq-start">Play again</button></div></div>' + tail;
    }
    const st = s.phase === 'show' ? '👀 Watch carefully...' : s.phase === 'wait' ? '✅ Correct! Get ready...' : '👆 Your turn: repeat the pattern';
    return backGames + '<div class="sectionhead"><h2>Round ' + s.seq.length + '</h2><span class="chip" id="seq-prog">' + s.pos + ' / ' + s.seq.length + '</span></div><div class="card"><div class="status" id="seq-status">' + st + '</div><div class="pads">' +
      PADS.map((c, i) => '<button class="pad" style="background:' + c + '" data-i="' + i + '"' + (s.phase === 'input' ? ' data-act="seq-tap"' : '') + ' aria-label="Pad ' + (i + 1) + '"></button>').join('') + '</div></div>';
  }

  /* ---------- Matchstick engine ---------- */
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  const SEGS = 'abcdefg'.split('');
  const maskOf = n => SEGS.map(c => SEG[n].indexOf(c) > -1);
  function digitOf(mask) { const s = SEGS.filter((c, i) => mask[i]).join(''); for (const k in SEG) if (SEG[k] === s) return +k; return null; }
  /* slot geometry inside a 56 x 104 digit: [x, y, w, h, orientation] */
  const G = { a: [8, 0, 40, 8, 'h'], b: [48, 4, 8, 44, 'v'], c: [48, 56, 8, 44, 'v'], d: [8, 96, 40, 8, 'h'], e: [0, 56, 8, 44, 'v'], f: [0, 4, 8, 44, 'v'], g: [8, 48, 40, 8, 'h'] };

  function mpInit(def) {
    const toks = def.tokens.map(t => typeof t === 'number' ? { k: 'd', m: maskOf(t) } : (t === '+' || t === '-') ? { k: 'o', v: t === '+' } : { k: 'e' });
    return { def, toks, orig: JSON.parse(JSON.stringify(toks)), held: null, solved: false, hint: 0, msg: '', bad: false };
  }
  function stick(x, y, w, h, o, on, a) {
    a = a || {}; const live = a.ti !== undefined && !a.solved;
    let s = '<g' + (live ? ' class="slot" data-act="mp-tap" data-ti="' + a.ti + '" data-si="' + a.si + '"' : '') + '>';
    if (on) {
      s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" class="wood"/>';
      s += o === 'h' ? '<rect x="' + x + '" y="' + y + '" width="12" height="' + h + '" rx="4" class="head"/>' : '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="12" rx="4" class="head"/>';
    } else if (a.holding) {
      s += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" class="ghost"/>';
    }
    if (live && (on || a.holding)) s += '<rect x="' + (x - 5) + '" y="' + (y - 5) + '" width="' + (w + 10) + '" height="' + (h + 10) + '" fill="transparent"/>';
    return s + '</g>';
  }
  function mpSVG(mp) {
    const parts = []; let x = 10; const holding = !!mp.held;
    mp.toks.forEach((t, ti) => {
      if (t.k === 'd') SEGS.forEach((c, si) => { const g = G[c]; parts.push(stick(x + g[0], 10 + g[1], g[2], g[3], g[4], t.m[si], { ti, si, holding, solved: mp.solved })); });
      else if (t.k === 'o') {
        parts.push(stick(x + 8, 10 + 48, 40, 8, 'h', true));
        parts.push(stick(x + 24, 10 + 30, 8, 44, 'v', t.v, { ti, si: 'v', holding, solved: mp.solved }));
      } else { parts.push(stick(x + 8, 10 + 38, 40, 8, 'h', true)); parts.push(stick(x + 8, 10 + 58, 40, 8, 'h', true)); }
      x += 70;
    });
    return '<svg class="mp" viewBox="0 0 356 124" role="img" aria-label="Matchstick equation puzzle">' + parts.join('') + '</svg>';
  }
  function mpEval(mp) {
    let moves = 0;
    mp.toks.forEach((t, i) => { const o = mp.orig[i]; if (t.k === 'd') t.m.forEach((v, j) => { if (v && !o.m[j]) moves++; }); else if (t.k === 'o' && t.v && !o.v) moves++; });
    const nums = mp.toks.filter(t => t.k === 'd').map(t => digitOf(t.m)); const op = mp.toks[1].v ? '+' : '-';
    const ok = nums.every(n => n !== null) && (op === '+' ? nums[0] + nums[1] : nums[0] - nums[1]) === nums[2];
    return { moves, ok };
  }
  function viewMatch() {
    const def = puzzleDef(ui.puzzle); if (!ui.mp || ui.mp.def.id !== def.id) ui.mp = mpInit(def);
    const mp = ui.mp; let status, cls = '';
    if (mp.solved) { cls = ' good'; status = ui.last && ui.last.amt > 0 ? '🎉 Solved! +' + fmt(ui.last.amt) + ' Coins' : '🎉 Solved! (Already completed today, so no extra coins.)'; }
    else status = esc(mp.msg || (mp.held ? 'Tap an empty spot to place the matchstick.' : 'Tap a matchstick to pick it up.'));
    if (!mp.solved && mp.bad) cls = ' bad';
    return '<button class="linkbtn" data-act="back-puzzle" style="padding-left:0">← Back to games</button>' +
      '<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><h2>' + def.title + '</h2><span class="badge">' + def.level + '</span></div>' +
      '<p class="muted small">' + esc(def.intro) + '</p>' + mpSVG(mp) +
      '<div class="status' + cls + '" role="status">' + status + '</div>' +
      (mp.hint > 0 ? '<div class="hintbox">💡 ' + esc(def.hints[Math.min(mp.hint, 3) - 1]) + '</div>' : '') +
      (mp.solved ? '<div class="hintbox">🧠 ' + esc(def.tip) + '</div><button class="btn" data-act="back-puzzle">Back to games</button>' :
        '<div class="row"><button class="btn sec" data-act="mp-hint">Hint (' + Math.min(mp.hint, 3) + '/3)</button><button class="btn sec" data-act="mp-reset">Reset</button></div>') + '</div>' +
      adBlock('The science of mental flexibility', 'Matchstick puzzles train "set shifting": the ability to drop an assumption and look at a problem from another side. It is the same skill people use when comparing products or choosing between two designs.');
  }

  /* ---------- Safe cracker ---------- */
  function clueOK(code, c) {
    let inPlace = 0, wrong = 0; const rem = [];
    for (let i = 0; i < 3; i++) { if (c.g[i] === code[i]) inPlace++; else rem.push(code[i]); }
    for (let i = 0; i < 3; i++) { if (c.g[i] !== code[i]) { const j = rem.indexOf(c.g[i]); if (j > -1) { wrong++; rem.splice(j, 1); } } }
    return inPlace === c.inPlace && wrong === c.wrong;
  }
  function viewSafe() {
    if (!ui.safe) ui.safe = { d: [0, 0, 0], tries: 0, msg: '', solved: false };
    const s = ui.safe;
    const clues = safeSet().map(c => '<div class="clue"><div class="code">' + c.g.map(n => '<span>' + n + '</span>').join('<span class="muted">-</span>') + '</div><div class="small">' + c.t + '</div></div>').join('');
    const dials = '<div class="dials">' + s.d.map((n, i) => '<div class="dial"><button data-act="safe-up" data-i="' + i + '" aria-label="Increase digit ' + (i + 1) + '"' + (s.solved ? ' disabled' : '') + '>▲</button><div class="num">' + n + '</div><button data-act="safe-down" data-i="' + i + '" aria-label="Decrease digit ' + (i + 1) + '"' + (s.solved ? ' disabled' : '') + '>▼</button></div>').join('') + '</div>';
    let status, cls = '';
    if (s.solved) { cls = ' good'; status = ui.last && ui.last.amt > 0 ? '🔓 Cracked! +' + fmt(ui.last.amt) + ' Coins' : '🔓 Cracked! (Already completed today, so no extra coins.)'; }
    else { status = s.msg || 'Use the clues to deduce the 3-digit code.'; if (s.msg) cls = ' bad'; }
    return '<button class="linkbtn" data-act="back-puzzle" style="padding-left:0">← Back to games</button>' +
      '<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline"><h2>Logic Safe Cracker</h2><span class="badge">Hard</span></div>' +
      '<p class="muted small">Every clue is a guess that was checked against the real code. Find the one code that fits all the clues.</p>' + clues + dials +
      '<div class="status' + cls + '" role="status">' + esc(status) + '</div>' +
      (s.solved ? '<div class="hintbox">🧠 Brain tip: eliminating digits that cannot be right is faster than guessing. Detectives and analysts use the same trick.</div><button class="btn" data-act="back-puzzle">Back to games</button>' :
        '<button class="btn" data-act="safe-try">Try code (attempts: ' + s.tries + ')</button>') + '</div>' +
      adBlock('Deduction and everyday decisions', 'Ruling out options step by step is a core reasoning skill. It helps in everything from solving riddles to comparing offers, because you learn to test one idea at a time.');
  }

  /* ---------- A/B Brand Lab ---------- */
  /* SV moved up */
  const PAIRS = [
    /* Pair 1: fintech brand logo (fictional brand "Zorvo") */
    { id: 'logo', q: 'Which logo feels more trustworthy for a fintech brand?', base: [57, 43],
      a: SV('#0f172a', '<path d="M60 14l30 11v22c0 20-13 32-30 40C43 79 30 67 30 47V25z" fill="#3b82f6"/><path d="M48 38h24L48 60h24" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><text x="60" y="108" text-anchor="middle" font-family="Arial" font-weight="800" font-size="14" letter-spacing="2" fill="#fff">ZORVO</text>'),
      b: SV('#ecfeff', '<circle cx="60" cy="48" r="30" fill="#0d9488"/><path d="M34 50h14l7-16 11 32 7-16h13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><text x="60" y="108" text-anchor="middle" font-family="Arial" font-weight="800" font-size="14" letter-spacing="2" fill="#0f766e">ZORVO</text>') },
    /* Pair 2: social media ad creative banner */
    { id: 'banner', q: 'Which social media ad would make you click?', base: [46, 54],
      a: SV('#fff7ed', '<rect x="10" y="12" width="100" height="96" rx="10" fill="#fff" stroke="#fed7aa"/><rect x="10" y="12" width="100" height="22" rx="10" fill="#fdba74"/><text x="60" y="55" text-anchor="middle" font-family="Arial" font-weight="900" font-size="19" fill="#c2410c">20% Off</text><text x="60" y="71" text-anchor="middle" font-family="Arial" font-size="11" fill="#78716c">First Order</text><rect x="26" y="80" width="68" height="20" rx="10" fill="#f97316"/><text x="60" y="94" text-anchor="middle" font-family="Arial" font-weight="800" font-size="10" fill="#fff">SHOP NOW</text>'),
      b: SV('#eff6ff', '<rect x="10" y="12" width="100" height="96" rx="10" fill="#fff" stroke="#bfdbfe"/><rect x="10" y="12" width="100" height="22" rx="10" fill="#93c5fd"/><text x="60" y="52" text-anchor="middle" font-family="Arial" font-weight="900" font-size="12" fill="#1e3a8a">Free Express</text><text x="60" y="68" text-anchor="middle" font-family="Arial" font-weight="900" font-size="12" fill="#1e3a8a">Shipping</text><rect x="26" y="80" width="68" height="20" rx="10" fill="#2563eb"/><text x="60" y="94" text-anchor="middle" font-family="Arial" font-weight="800" font-size="9" fill="#fff">ORDER NOW</text>') },
    { id: 'check', check: true, correct: 'b', q: 'Quality Check: Tap Option B (the Blue Shield) to verify you are paying attention', base: [50, 50],
      a: SV('#1f2937', '<circle cx="60" cy="60" r="30" fill="#F2703A"/>'),
      b: SV('#1f2937', '<path d="M60 16l34 12v26c0 24-16 38-34 48C42 92 26 78 26 54V28z" fill="#3b82f6"/><path d="M44 58l12 12 22-24" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>') },
    /* Pair 3: e-commerce product packaging (coffee / supplement pouch) */
    { id: 'pack', q: 'Which pouch design looks more premium?', base: [64, 36],
      a: SV('#f8fafc', '<path d="M34 20h52l6 12v66a8 8 0 0 1-8 8H36a8 8 0 0 1-8-8V32z" fill="#1f2937"/><rect x="34" y="20" width="52" height="8" fill="#374151"/><rect x="38" y="52" width="44" height="34" rx="4" fill="#e5e7eb"/><text x="60" y="68" text-anchor="middle" font-family="Arial" font-weight="800" font-size="9" letter-spacing="1" fill="#111827">KELO</text><text x="60" y="80" text-anchor="middle" font-family="Arial" font-size="5.5" fill="#6b7280">MATTE BLACK</text>'),
      b: SV('#f8fafc', '<path d="M34 20h52l6 12v66a8 8 0 0 1-8 8H36a8 8 0 0 1-8-8V32z" fill="#c9a37a"/><rect x="34" y="20" width="52" height="8" fill="#b08a62"/><circle cx="60" cy="62" r="20" fill="#4d7c0f"/><path d="M52 70c0-14 10-20 18-22-1 12-6 20-18 22z" fill="#bef264"/><text x="60" y="98" text-anchor="middle" font-family="Arial" font-weight="800" font-size="8" letter-spacing="1" fill="#3f2d1b">ORGANIC</text>') },
    /* Pair 4: mobile app / game icon */
    { id: 'icon', q: 'Which app icon would you tap first?', base: [55, 45],
      a: SV('#4f46e5', '<path d="M60 16c16 12 20 36 12 56H48C40 52 44 28 60 16z" fill="#fff"/><path d="M60 16c16 12 20 36 12 56H60z" fill="#c7d2fe"/><circle cx="60" cy="44" r="7" fill="#4f46e5"/><path d="M48 62l-14 16 16-4zM72 62l14 16-16-4z" fill="#fb923c"/><path d="M53 74h14l-7 22z" fill="#fbbf24"/>'),
      b: SV('#0b1020', '<path d="M70 18L40 68h20l-6 38 32-52H64z" fill="none" stroke="#e879f9" stroke-width="6" stroke-linejoin="round" opacity=".7" transform="translate(3 3)"/><path d="M70 18L40 68h20l-6 38 32-52H64z" fill="#22d3ee" stroke="#a5f3fc" stroke-width="3" stroke-linejoin="round"/>') }
  ];
  function abPct(p, i) { const v = (user.data.votes[p.id] || [0, 0]); const a = p.base[0] + v[0], b = p.base[1] + v[1]; const tot = a + b; return i === 0 ? Math.round(a / tot * 100) : 100 - Math.round(a / tot * 100); }

  function viewAB() {
    const info = '<div class="card"><b>💼 How this makes money</b><p class="muted small" style="margin:4px 0 0">No survey screen-outs. Brands pay for rapid creative A/B testing alongside Google AdSense revenue.</p></div>';
    const ab = ui.ab; const dl = user.data.daily;
    if (!ab) {
      return '<div class="sectionhead"><h2>Quick A/B Choices</h2><span class="badge reward">Brand Lab</span></div>' +
        '<div class="card hl"><h3>5 rapid choices, about 25 seconds</h3><p class="muted">Pick the design you like more. See what the community chose. Finish all 5 for <b style="color:var(--accent2)">+150 Coins</b>' + (dl.ab ? ' (already earned today)' : '') + '.</p>' +
        '<button class="btn" data-act="ab-start">' + (dl.ab ? 'Play again (no coins)' : 'Start Brand Lab') + '</button></div>' + info +
        adBlock('What is A/B testing?', 'A/B testing shows two versions of a design to different people and counts which one wins. Brands use it to choose logos, packaging and ads. Your quick taps are anonymous and help them decide faster than a long questionnaire.');
    }
    if (ab.done) {
      return '<div class="card hl center"><div style="font-size:44px">🏁</div><h2>All 5 choices done!</h2><p class="muted">' + (ab.paid ? 'You earned <b style="color:var(--accent2)">+' + fmt(ab.paid) + ' Coins</b> for passing the quality check.' : 'Thanks for voting! Coins for this challenge were already earned today.') + '</p>' +
        '<button class="btn" data-act="ab-exit">Done</button></div>' + info +
        adBlock('Why brands love fast feedback', 'Quick visual votes show first impressions, which are often what decides a purchase. Aggregated and anonymous, they help brands improve designs before launch.');
    }
    const p = PAIRS[ab.round]; const picked = ab.picked;
    const opt = (k, i) => '<div class="ab-opt' + (picked ? (picked === k ? ' chosen' : ' lost') : '') + '" ' + (picked ? '' : 'data-act="ab-pick" data-k="' + k + '" role="button" tabindex="0"') + '>' + (k === 'a' ? p.a : p.b) +
      '<div class="lab">Option ' + k.toUpperCase() + '</div>' + '' + '</div>';
    return '<div class="sectionhead"><h2>Round ' + (ab.round + 1) + ' of 5</h2><button class="linkbtn" data-act="ab-exit">Quit</button></div>' +
      '<div class="dots">' + PAIRS.map((_, i) => '<i class="' + (i <= ab.round ? 'on' : '') + '"></i>').join('') + '</div>' +
      '<div class="card' + (p.check ? ' hl' : '') + '"><b>' + esc(p.q) + '</b>' + (ab.warn ? '<div class="status bad" style="margin-top:10px">That was not Option B. Quality check: please read the instruction and try again.</div>' : '') +
      '<div class="ab-grid">' + opt('a', 0) + opt('b', 1) + '</div>' +
      (picked ? (p.check ? '<div class="status good">✅ Quality check passed. Thanks for paying attention!</div>' : '<div class="small muted center" style="margin-bottom:10px">✅ Vote saved. Brands see the combined result of all voters, never yours alone.</div>') +
        '<button class="btn" data-act="ab-next">' + (ab.round === 4 ? 'Finish' : 'Next →') + '</button>' : '<div class="small muted center">Tap the design you prefer</div>') + '</div>' + info +
      adBlock('First impressions in five seconds', 'People form an opinion about a logo or package in a fraction of a second. That is why short visual votes are so useful: they capture the gut reaction before overthinking starts.');
  }

  /* ---------- Brand Lab: 6 multi-industry rounds (visuals are inline SVG, results are simulated demo data) ---------- */
  const T_ = (x, y, s, w, f, t, a) => '<text x="' + x + '" y="' + y + '" text-anchor="' + (a || 'middle') + '" font-family="Arial" font-weight="' + w + '" font-size="' + s + '" fill="' + f + '">' + t + '</text>';
  const listing = (col, dark, name, price, stars) => SV('#f8fafc', '<rect x="8" y="8" width="104" height="104" rx="10" fill="#fff" stroke="#e2e8f0"/><rect x="34" y="16" width="52" height="46" rx="12" fill="' + col + '"/><rect x="44" y="40" width="32" height="16" rx="5" fill="' + dark + '"/><path d="M46 20q14-12 28 0" fill="none" stroke="' + dark + '" stroke-width="4"/>' + T_(60, 76, 9.5, 800, '#0f172a', name) + T_(60, 88, 9, 700, '#f59e0b', stars) + T_(60, 103, 11, 900, '#0f172a', price));
  const gallery = (bg, main, thumbs, name, price) => SV(bg, '<rect x="8" y="8" width="76" height="76" rx="8" fill="#fff"/>' + main + [0, 1, 2].map(i => '<rect x="90" y="' + (8 + i * 26) + '" width="24" height="23" rx="5" fill="#fff"/>' + thumbs[i]).join('') + T_(8, 100, 9.5, 800, '#0f172a', name, 'start') + T_(8, 112, 10, 900, '#16a34a', price, 'start'));
  /* e-commerce image test: the SAME product, name, price and rating in every option, only the main image style differs */
  const bp = (x, y, s, c, d) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><rect x="-22" y="-26" width="44" height="52" rx="14" fill="' + c + '"/><rect x="-14" y="2" width="28" height="16" rx="5" fill="' + d + '"/><path d="M-12 -26q12-14 24 0" fill="none" stroke="' + d + '" stroke-width="4"/></g>';
  const shopImg = st => {
    let art;
    if (st === 'studio') art = '<rect x="8" y="8" width="104" height="66" rx="8" fill="#fff"/><ellipse cx="60" cy="66" rx="26" ry="4" fill="#e2e8f0"/>' + bp(60, 38, 1.05, '#16a34a', '#14532d');
    else if (st === 'life') art = '<rect x="8" y="8" width="104" height="66" rx="8" fill="#bae6fd"/><path d="M8 74V52l24-20 20 22 22-26 38 30v16z" fill="#4ade80"/><circle cx="96" cy="22" r="8" fill="#fde047"/><path d="M8 74h104v-6q-30-10-60-2t-44 2z" fill="#a16207"/>' + bp(58, 54, .62, '#16a34a', '#14532d');
    else if (st === 'info') art = '<rect x="8" y="8" width="104" height="66" rx="8" fill="#f1f5f9"/>' + bp(60, 42, .95, '#16a34a', '#14532d') + '<path d="M82 24l14-6M84 44h12M82 60l14 8" stroke="#94a3b8" stroke-width="1.5"/>' + T_(97, 17, 7.5, 800, '#0f172a', '25L', 'start') + T_(98, 43, 7, 800, '#0f172a', 'Dry', 'start') + T_(97, 74, 7, 800, '#0f172a', '0.8kg', 'start');
    else art = '<rect x="8" y="8" width="104" height="66" rx="8" fill="#fff"/>' + bp(60, 34, .85, '#16a34a', '#14532d') + [['#16a34a', 30], ['#2563eb', 50], ['#f59e0b', 70], ['#7c3aed', 90]].map(c => '<circle cx="' + c[1] + '" cy="65" r="5" fill="' + c[0] + '"/>').join('');
    return SV('#f8fafc', '<rect x="4" y="4" width="112" height="112" rx="10" fill="#fff" stroke="#e2e8f0"/>' + art + T_(60, 90, 10, 800, '#0f172a', 'Trail Pack 25L') + T_(60, 102, 8.5, 700, '#f59e0b', '★★★★★ 4.7') + T_(60, 114, 10.5, 900, '#0f172a', '$49'));
  };
  /* click test: 4 search results for the same product type, voter taps the one they would click first */
  const srp = (c, d, name, price, stars, tag) => SV('#f8fafc', '<rect x="4" y="4" width="112" height="112" rx="10" fill="#fff" stroke="#e2e8f0"/><rect x="10" y="10" width="100" height="62" rx="8" fill="#f1f5f9"/>' + bp(60, 40, .95, c, d) + (tag ? '<rect x="10" y="10" width="56" height="13" rx="4" fill="#dc2626"/>' + T_(38, 19.5, 7, 900, '#fff', tag) : '') + T_(60, 86, 9, 800, '#0f172a', name) + T_(60, 99, 8.5, 700, '#f59e0b', stars) + T_(60, 111, 10.5, 900, '#0f172a', price));
  /* same-product variants: game icon (same hero, different look), screenshot frames, packaging bag */
  const hero = (bg, mood) => SV(bg, (mood === 'rays' ? '<path d="M60 66L0 20h40zM60 66L120 20H80zM60 66L0 110V70zM60 66l60 44V70z" fill="#fff" opacity=".18"/>' : '') + '<circle cx="60" cy="68" r="32" fill="#fbbf24"/><path d="M26 60a34 34 0 0168 0z" fill="#94a3b8"/><rect x="56" y="22" width="8" height="24" rx="3" fill="#ef4444"/><circle cx="48" cy="66" r="4" fill="#1f2937"/><circle cx="72" cy="66" r="4" fill="#1f2937"/>' + (mood === 'calm' ? '<path d="M46 82q14 10 28 0" stroke="#1f2937" stroke-width="3.5" fill="none" stroke-linecap="round"/>' : '<path d="M42 58l12 5M78 58l-12 5" stroke="#1f2937" stroke-width="3.5" stroke-linecap="round"/><path d="M44 80q16 18 32 0z" fill="#7f1d1d"/>') + '<path d="M38 78q22-8 44 0" stroke="#b45309" stroke-width="5" fill="none" stroke-linecap="round"/>');
  const shot = (bg, h1, h2, art) => SV('#0f172a', '<rect x="34" y="5" width="52" height="110" rx="7" fill="' + bg + '" stroke="#334155" stroke-width="2"/>' + T_(60, 20, 6.5, 900, '#fff', h1) + T_(60, 29, 6.5, 900, '#fde047', h2) + art);
  const bag = (col, dark, flav) => SV('#f8fafc', '<rect x="30" y="10" width="60" height="98" rx="7" fill="' + col + '"/><rect x="30" y="10" width="60" height="9" rx="4" fill="' + dark + '"/><circle cx="60" cy="50" r="17" fill="#fde68a"/><path d="M46 40l5 8-9 0zM74 40l-5 8 9 0z" fill="#92400e"/><circle cx="54" cy="50" r="2.5" fill="#1f2937"/><circle cx="66" cy="50" r="2.5" fill="#1f2937"/><path d="M57 57h6l-3 4z" fill="#be185d"/>' + T_(60, 80, 9, 900, '#fff', 'WILD CAT') + T_(60, 92, 7, 700, '#fff', flav) + '<rect x="42" y="97" width="36" height="7" rx="3" fill="' + dark + '"/>');
  const hp = (c, x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-22 4v-8a22 22 0 0144 0v8" fill="none" stroke="' + c + '" stroke-width="5"/><rect x="-28" y="2" width="12" height="20" rx="5" fill="' + c + '"/><rect x="16" y="2" width="12" height="20" rx="5" fill="' + c + '"/></g>';
  const mic = (c, x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><rect x="-9" y="-24" width="18" height="30" rx="9" fill="' + c + '"/><path d="M-15 -2v6a15 15 0 0030 0v-6" fill="none" stroke="' + c + '" stroke-width="4"/><path d="M0 22v10M-10 32h20" stroke="' + c + '" stroke-width="4" stroke-linecap="round"/></g>';
  const L6 = () => {
    const P = id => PAIRS.filter(p => p.id === id)[0];
    return [
      { id: 'l1', ind: 'Fintech Brand Logo', q: 'Which logo feels more trustworthy for a fintech brand?', opts: [P('logo').a, P('logo').b], caps: ['Zorvo Shield', 'Zorvo Pulse'], base: [57, 43], tags: TAGS,
        w: 'The shield shape signals security and stability, which matters most when people hand over money.', l: 'The pulse mark feels friendlier and more modern, but less "bank-grade".', tip: 'Keep the shield, and borrow the pulse line as a secondary graphic.' },
      { id: 'l1b', ind: 'Coffee Brand Logo', q: 'Which logo suits a specialty coffee brand better?',
        opts: [SV('#3b2314', '<circle cx="60" cy="48" r="32" fill="#f59e0b"/><path d="M60 24c8 12 14 16 14 26a14 14 0 01-28 0c0-6 4-10 8-14 0 6 3 8 6 8 0-8-2-14 0-20z" fill="#7c2d12"/>' + T_(60, 104, 13, 800, '#fde68a', 'EMBER ROAST')), SV('#fef3c7', '<ellipse cx="60" cy="48" rx="24" ry="34" transform="rotate(25 60 48)" fill="#78350f"/><path d="M50 22q24 22 6 52" stroke="#fef3c7" stroke-width="4" fill="none"/>' + T_(60, 104, 13, 800, '#78350f', 'Ember Roast'))],
        caps: ['Flame mark', 'Coffee bean mark'], base: [38, 62], tags: ['More Memorable', 'Looks Premium', 'Cleaner Look'],
        w: 'The bean says "coffee" at a glance, so people recognise the category before they read the name.', l: 'The flame is distinctive and warm, but it could belong to any fuel or grill brand.', tip: 'Use the bean as the main mark and keep the flame as an accent.' },
      { id: 'l2', ind: 'Social Ad Creative', q: 'Which social media ad would make you click?', opts: [P('banner').a, P('banner').b], caps: ['20% Off First Order', 'Free Express Delivery'], base: [46, 54], tags: ['Clearer Offer', 'More Eye-Catching', 'More Relevant'],
        w: 'A concrete delivery promise removes the biggest checkout worry, so it earns more clicks.', l: 'A discount is easy to grasp, but many people have seen the same offer before.', tip: 'Test "Free Express Delivery" first and keep the discount for retargeting.' },
      P('check'),
      { id: 'l3', ind: 'E-Commerce Competitor Test', q: 'Same product, same price: which main image makes you most likely to buy?', req: true, opts: [shopImg('studio'), shopImg('life'), shopImg('info'), shopImg('colors')], caps: ['Clean studio photo', 'Lifestyle photo', 'Feature infographic', 'Color variants'], base: [51, 34, 10, 5], tags: ['Shows Product Clearly', 'Feels Trustworthy', 'Makes Me Want It'],
        w: 'The product, price and rating are identical, so the image alone decides the click.', l: 'Another image style wins a different kind of shopper.', tip: 'Test your main image first: it is the cheapest change that can lift sales.' },
      { id: 'l4', ind: 'Product Image Gallery', q: 'Same headphones, same price: which photo gallery makes you more likely to buy?', opts: [gallery('#e2e8f0', hp('#1e293b', 46, 38, 1.15), [hp('#475569', 102, 20, .35), hp('#94a3b8', 102, 46, .3), '<rect x="94" y="76" width="16" height="6" rx="2" fill="#64748b"/>'], 'Studio Headphones', '$129'), gallery('#fef3c7', '<circle cx="46" cy="30" r="13" fill="#f59e0b"/><path d="M22 84q0-30 24-30t24 30z" fill="#b45309"/>' + hp('#1e293b', 46, 32, .62), ['<rect x="90" y="8" width="24" height="23" rx="5" fill="#dcfce7"/>' + T_(102, 23, 9, 900, '#166534', '40h'), '<rect x="90" y="34" width="24" height="23" rx="5" fill="#dbeafe"/>' + T_(102, 49, 9, 900, '#1e40af', 'ANC'), '<rect x="90" y="60" width="24" height="23" rx="5" fill="#fee2e2"/>' + T_(102, 75, 8, 900, '#991b1b', 'Case')], 'Studio Headphones', '$129')], caps: ['Studio hero + angles', 'Lifestyle + key features'], base: [41, 59], tags: ['Shows More Detail', 'Cleaner Look', 'Feels Premium'],
        w: 'Seeing the product worn and its key features in the side images answers "why this one?" before the buyer asks.', l: 'Clean angles look premium, but the buyer learns less about what it does.', tip: 'Give each thumbnail a different job: angle, feature, in use.' },
      { id: 'l7', ind: 'Search Results Click Test', q: 'You search "hiking backpack". Which result do you click first?', opts: [srp('#16a34a', '#14532d', 'Trail Pack 25L', '$49', '★★★★★ 4.7', 'BEST SELLER'), srp('#f97316', '#9a3412', 'Trail Pack 25L', '$49', '★★★★☆ 4.5', ''), srp('#2563eb', '#1e3a8a', 'Trail Pack 25L', '$49', '★★★★★ 4.8', ''), srp('#334155', '#0f172a', 'Trail Pack 25L', '$49', '★★★★☆ 4.4', '-20%')], caps: ['Green + badge', 'Orange', 'Blue', 'Dark + discount'], base: [38, 18, 30, 14], tags: ['Eye-Catching Image', 'Looks Trustworthy', 'Best Value'],
        w: 'Same product and price: color and a badge decide which result gets the first click.', l: 'Plain results blend into the page and get skipped.', tip: 'Test the thumbnail color and badge: they decide the click before the title is read.' },
      { id: 'l9', ind: 'Packaging Design Test', q: 'Same pet food, two bag designs: which would you pick off the shelf?', opts: [bag('#2563eb', '#1e3a8a', 'with Chicken'), bag('#db2777', '#831843', 'with Salmon')], caps: ['Blue bag', 'Pink bag'], base: [64, 36], tags: ['Stands Out', 'Looks Premium', 'Feels Trustworthy'],
        w: 'Blue signals trust and quality in this category, so it gets picked more often.', l: 'Pink stands out on the shelf but reads as less serious.', tip: 'Test bag color first: it is the cheapest packaging change.' },
      { id: 'd1', ind: 'Display Ad Test', q: 'Same coffee offer, three display ads: which would you click?', opts: [
        SV('#1f2937', '<rect x="10" y="12" width="100" height="96" rx="8" fill="#111827"/><circle cx="60" cy="38" r="14" fill="#f59e0b"/><ellipse cx="60" cy="38" rx="5" ry="9" transform="rotate(25 60 38)" fill="#78350f"/>' + T_(60, 68, 10.5, 900, '#fff', 'Wake up to better') + '<rect x="34" y="82" width="52" height="16" rx="8" fill="#f59e0b"/>' + T_(60, 93.5, 8.5, 900, '#111827', 'Shop now')),
        SV('#fef3c7', '<rect x="10" y="12" width="100" height="96" rx="8" fill="#fff7ed"/><path d="M36 50h42v22a14 14 0 01-14 14H50a14 14 0 01-14-14z" fill="#92400e"/><path d="M78 56h8a7 7 0 010 14h-8" fill="none" stroke="#92400e" stroke-width="4"/><circle cx="92" cy="26" r="15" fill="#dc2626"/>' + T_(92, 31, 11, 900, '#fff', '-20%') + T_(50, 100, 9, 900, '#78350f', 'Ember Roast', 'start')),
        SV('#ea580c', '<rect x="10" y="12" width="100" height="96" rx="8" fill="#f97316"/>' + T_(60, 40, 12, 900, '#fff', 'FREE') + T_(60, 56, 12, 900, '#fff', 'DELIVERY') + T_(60, 72, 8, 700, '#ffedd5', 'on your first order') + '<rect x="30" y="82" width="60" height="16" rx="8" fill="#fff"/>' + T_(60, 93.5, 8.5, 900, '#c2410c', 'Claim offer'))], caps: ['Dark + headline', 'Product + discount', 'Free delivery'], base: [22, 53, 25], tags: ['Clearer Offer', 'Eye-Catching', 'Makes Me Click'],
        w: 'x', l: 'x', tip: 'x' },
      { id: 'y1', ind: 'YouTube Thumbnail Test', q: 'Same video, two thumbnails: which makes you more likely to click?', opts: [
        SV('#0f172a', '<rect x="6" y="22" width="108" height="76" rx="6" fill="#92400e"/><circle cx="84" cy="58" r="17" fill="#fbbf24"/><circle cx="78" cy="55" r="2.5" fill="#1f2937"/><circle cx="90" cy="55" r="2.5" fill="#1f2937"/><path d="M78 66q6 4 12 0" stroke="#1f2937" stroke-width="2" fill="none"/>' + T_(12, 46, 8, 800, '#fff', 'How to roast', 'start') + T_(12, 58, 8, 800, '#fff', 'coffee at home', 'start')),
        SV('#0f172a', '<rect x="6" y="22" width="108" height="76" rx="6" fill="#b45309"/><circle cx="86" cy="58" r="20" fill="#fbbf24"/><circle cx="79" cy="53" r="3.5" fill="#1f2937"/><circle cx="93" cy="53" r="3.5" fill="#1f2937"/><ellipse cx="86" cy="68" rx="7" ry="5" fill="#7f1d1d"/><path d="M80 40q6-8 14 0" stroke="#1f2937" stroke-width="2" fill="none"/>' + T_(12, 44, 12, 900, '#fde047', 'PRO', 'start') + T_(12, 58, 12, 900, '#fff', 'TIPS', 'start') + T_(12, 72, 7, 800, '#fff', 'like a barista', 'start'))], caps: ['Calm, small text', 'Excited face, big text'], base: [38, 62], tags: ['Makes Me Curious', 'Clear Topic', 'Eye-Catching'],
        w: 'x', l: 'x', tip: 'x' },
      { id: 'l5', ind: 'Mobile RPG Game Icon', q: 'Same game, three store icons: which one makes you most want to download it?', req: true, opts: [hero('#6d28d9', 'calm'), hero('#b91c1c', 'angry'), hero('#0891b2', 'rays')], caps: ['Purple, calm hero', 'Red, angry hero', 'Teal, bright rays'], base: [18, 52, 30], tags: ['Looks Fun', 'Stands Out', 'Clear Genre'],
        w: 'The same hero reads very differently with a warm, high-energy background and an aggressive face.', l: 'Calm or cool backgrounds feel softer, which suits casual games more than action RPGs.', tip: 'Keep the hero identical and test only background color and expression.' },
      { id: 'l8', ind: 'Store Screenshot Test', q: 'Same game, four screenshots: which one makes you most want to download it?', opts: [
        shot('#365314', 'Skill Combos', 'Clear The Screen', '<path d="M60 100L40 50M60 100L80 54M60 100V44" stroke="#bef264" stroke-width="3"/><circle cx="40" cy="48" r="4" fill="#fff"/><circle cx="80" cy="52" r="4" fill="#fff"/><circle cx="60" cy="42" r="4" fill="#fff"/>'),
        shot('#581c87', 'Stronger', 'Than Your Foes', '<circle cx="60" cy="68" r="13" fill="#f97316"/><circle cx="44" cy="90" r="6" fill="#fde047"/><circle cx="76" cy="90" r="6" fill="#fde047"/><circle cx="60" cy="52" r="5" fill="#ef4444"/>'),
        shot('#713f12', 'Every Choice', 'Is A Surprise', '<rect x="40" y="46" width="18" height="30" rx="4" fill="#fbbf24"/><rect x="62" y="46" width="18" height="30" rx="4" fill="#fbbf24"/><circle cx="49" cy="61" r="4" fill="#7c2d12"/><circle cx="71" cy="61" r="4" fill="#7c2d12"/>'),
        shot('#7f1d1d', 'Epic VFX', 'Smooth Controls', '<path d="M42 100q20-20 36-8t-12-30q-22-14 6-26" stroke="#fb923c" stroke-width="4" fill="none"/><circle cx="72" cy="38" r="5" fill="#fde047"/>')], caps: ['Skill Combos', 'Stronger Than Foes', 'Surprise Choices', 'Epic VFX'], base: [44, 20, 24, 12], tags: ['Looks Fun', 'Shows The Gameplay', 'Makes Me Curious'],
        w: 'A clear promise plus visible action tells the player what they will do in the first seconds.', l: 'Vague headlines hide the gameplay.', tip: 'Put your strongest screenshot first: most people never scroll past it.' },
      { id: 'l6', ind: 'Game Art-Style Direction', q: 'Which visual style would you prefer for a mobile strategy game?', opts: [
        SV('#111827', '<path d="M0 90L20 60 34 76 52 40 70 72 86 50 120 92V120H0z" fill="#374151"/><path d="M0 100h120v20H0z" fill="#1f2937"/><circle cx="92" cy="26" r="10" fill="#9ca3af" opacity=".5"/><rect x="26" y="84" width="3" height="20" fill="#6b7280"/><path d="M29 84l14 5-14 5z" fill="#b91c1c"/><path d="M0 70q30-14 60 0t60 0" stroke="#4b5563" stroke-width="4" fill="none" opacity=".6"/>'),
        SV('#bae6fd', '<circle cx="94" cy="26" r="12" fill="#fde047"/><circle cx="30" cy="30" r="9" fill="#fff"/><circle cx="42" cy="28" r="12" fill="#fff"/><circle cx="54" cy="31" r="8" fill="#fff"/><path d="M0 92q30-30 60-6t60-16v50H0z" fill="#4ade80"/><rect x="50" y="62" width="22" height="22" rx="4" fill="#f9a8d4"/><path d="M46 64l15-14 15 14z" fill="#ef4444"/>'),
        SV('#f5f0e6', '<ellipse cx="60" cy="60" rx="48" ry="34" fill="none" stroke="#d6cbb0" stroke-width="2"/><ellipse cx="60" cy="60" rx="32" ry="22" fill="none" stroke="#d6cbb0" stroke-width="2"/><ellipse cx="60" cy="60" rx="15" ry="10" fill="none" stroke="#c4b79a" stroke-width="2"/><path d="M22 84C40 70 48 78 62 62S92 52 100 38" fill="none" stroke="#92400e" stroke-width="2" stroke-dasharray="4 4"/><circle cx="22" cy="84" r="4" fill="#92400e"/><circle cx="100" cy="38" r="4" fill="#b91c1c"/>')], caps: ['Gritty Dark Realism', 'Vibrant Stylized Cartoon', 'Minimalist Map Art'], base: [24, 46, 30], tags: ['Fits The Genre', 'Easy To Read', 'More Appealing'],
        w: 'The bright cartoon style is the most inviting for casual players and reads clearly on small phone screens.', l: 'Gritty realism has a loyal core audience but looks busy on a phone, and the minimalist map is clean but less emotional.', tip: 'Go cartoon for the main store listing and test realism as an ad variant for core gamers.' }
    ];
  };
  /* ---------- Pro visual kit for the extra daily test sets (fictional brands only; gradients, shadows, real-looking layouts) ---------- */
  let pN = 0;
  const pT = (x, y, s, w, f, t, a, ls, ff) => '<text x="' + x + '" y="' + y + '" text-anchor="' + (a || 'middle') + '" font-family="' + (ff || 'Helvetica Neue,Arial,sans-serif') + '" font-weight="' + w + '" font-size="' + s + '" fill="' + f + '"' + (ls ? ' letter-spacing="' + ls + '"' : '') + '>' + t + '</text>';
  const pG = (a, b, d) => { const i = 'k' + (++pN); return { u: 'url(#' + i + ')', d: '<linearGradient id="' + i + '" x1="0" y1="0" ' + (d === 'h' ? 'x2="1" y2="0"' : d === 'd' ? 'x2="1" y2="1"' : 'x2="0" y2="1"') + '><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>' }; };
  const pR = (a, b) => { const i = 'k' + (++pN); return { u: 'url(#' + i + ')', d: '<radialGradient id="' + i + '" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></radialGradient>' }; };
  const pS = () => { const i = 'k' + (++pN); return { u: 'url(#' + i + ')', d: '<filter id="' + i + '" x="-25%" y="-25%" width="150%" height="160%"><feDropShadow dx="0" dy="2.4" stdDeviation="2.2" flood-color="#000" flood-opacity=".3"/></filter>' }; };
  const pSvg = (defs, body) => '<svg data-keep viewBox="0 0 120 120" role="img"><defs>' + defs + '</defs>' + body + '</svg>';
  const pBg = f => '<rect width="120" height="120" rx="14" fill="' + f + '"/>';
  const pBtn = (x, y, w, h, f, l, c, s) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + h / 2 + '" fill="' + f + '"/>' + pT(x + w / 2, y + h / 2 + (s || 6.5) * .36, s || 6.5, 800, c, l);
  const pStar = (x, y, r, f) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * rr).toFixed(1) + ' ' + (y + Math.sin(a) * rr).toFixed(1); } return '<path d="' + d + 'Z" fill="' + f + '"/>'; };
  /* ---- logos ---- */
  const pLogo = kind => {
    if (kind === 'lumiA') { const g = pG('#fdf8ec', '#efe3c6', 'd'); return pSvg(g.d, pBg(g.u) + '<circle cx="60" cy="42" r="23" fill="none" stroke="#2f6b4f" stroke-width="2.2"/><path d="M60 60C46 54 44 38 60 25c16 13 14 29 0 35z" fill="#2f6b4f"/><path d="M60 58V36" stroke="#fdf8ec" stroke-width="1.6"/>' + pT(60, 86, 17, 400, '#1f3d2e', 'lumi', 'middle', 2, 'Georgia,serif') + pT(60, 99, 6, 700, '#2f6b4f', 'BOTANICS', 'middle', 3)); }
    if (kind === 'lumiB') { const g = pG('#14532d', '#052e16', 'd'); let r = ''; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; r += '<path d="M' + (60 + Math.cos(a) * 17).toFixed(1) + ' ' + (42 + Math.sin(a) * 17).toFixed(1) + 'L' + (60 + Math.cos(a) * 24).toFixed(1) + ' ' + (42 + Math.sin(a) * 24).toFixed(1) + '" stroke="#f5d27a" stroke-width="2.4" stroke-linecap="round"/>'; } return pSvg(g.d, pBg(g.u) + r + '<circle cx="60" cy="42" r="11" fill="#f5d27a"/>' + pT(60, 90, 15, 800, '#fff', 'LUMI', 'middle', 5) + pT(60, 102, 5.5, 600, '#86efac', 'NATURAL SKINCARE', 'middle', 1.4)); }
    if (kind === 'rushA') { const g = pG('#0b1030', '#262a7a', 'd'), h = pG('#fb923c', '#ec4899', 'd'); return pSvg(g.d + h.d, pBg(g.u) + '<path d="M60 14l22 12.5v25L60 64 38 51.5v-25z" fill="' + h.u + '"/><path d="M64 22L50 46h9l-3 16 15-26h-9z" fill="#fff"/>' + pT(60, 92, 19, 900, '#fff', 'RUSH', 'middle', 3) + pT(60, 104, 6, 700, '#fb923c', 'ENERGY DRINK', 'middle', 2)); }
    if (kind === 'rushB') { const g = pG('#ecfccb', '#a3e635', 'd'); return pSvg(g.d, pBg(g.u) + '<path d="M16 76q22-16 44 0t44 0" stroke="#365314" stroke-width="3" fill="none" stroke-linecap="round" opacity=".35"/>' + pT(58, 58, 30, 900, '#1a2e05', 'rush', 'middle', -1) + '<path d="M18 68q40 10 84-2" stroke="#1a2e05" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="102" cy="40" r="5" fill="#1a2e05"/><path d="M103 36l-4 6h3l-1 5 4-6h-3z" fill="#a3e635"/>' + pT(60, 98, 6.5, 800, '#365314', 'PLANT-POWERED ENERGY', 'middle', 1.2)); }
    if (kind === 'wanA') { const g = pG('#38bdf8', '#0369a1', 'd'); return pSvg(g.d, pBg(g.u) + '<circle cx="60" cy="40" r="22" fill="none" stroke="#fff" stroke-width="2.4"/><ellipse cx="60" cy="40" rx="9" ry="22" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M38 40h44M42 29h36M42 51h36" stroke="#fff" stroke-width="1.4"/><path d="M82 22a9 9 0 0118 0c0 8-9 16-9 16s-9-8-9-16z" fill="#fbbf24"/><circle cx="91" cy="22" r="3.4" fill="#0369a1"/>' + pT(58, 92, 15, 800, '#fff', 'wanderly', 'middle', .5)); }
    if (kind === 'wanB') { const g = pG('#fb7185', '#f97316', 'd'); return pSvg(g.d, pBg('#ffffff') + '<rect x="32" y="12" width="56" height="56" rx="15" fill="' + g.u + '"/><path d="M44 36l32-12-8 34-10-9-8 6-1-12z" fill="#fff"/><path d="M57 45l19-21" stroke="#f97316" stroke-width="1.6"/>' + pT(60, 90, 15, 800, '#0f172a', 'Wanderly', 'middle', .3) + pT(60, 102, 6, 700, '#94a3b8', 'TRAVEL MADE SIMPLE', 'middle', 1.4)); }
    if (kind === 'forA') return pSvg('', pBg('#fff7ed') + '<path d="M36 70V44a24 24 0 0148 0v26z" fill="#b91c1c"/><path d="M60 66c-9-5-10-14-3-22 1 5 4 6 6 6-1-4 0-8 3-11 6 8 7 20-6 27z" fill="#fbbf24"/><rect x="30" y="70" width="60" height="5" rx="2" fill="#7f1d1d"/>' + pT(60, 92, 14, 800, '#7f1d1d', 'FORNELLO', 'middle', 1.5) + pT(60, 103, 5.5, 700, '#b45309', 'WOOD-FIRED PIZZA', 'middle', 1.6));
    const g = pG('#dc2626', '#991b1b', 'd'); return pSvg(g.d, pBg('#fdf2e3') + '<circle cx="60" cy="60" r="44" fill="' + g.u + '"/><circle cx="60" cy="60" r="38" fill="none" stroke="#fdf2e3" stroke-width="1.4"/>' + pStar(60, 32, 8, '#fbbf24') + pT(60, 64, 10.5, 800, '#fdf2e3', 'FORNELLO', 'middle', .6) + pT(60, 76, 6, 700, '#fbbf24', 'PIZZERIA', 'middle', 2.5) + pT(60, 92, 5.5, 600, '#fdf2e3', 'EST. 1987', 'middle', 1.5));
  };
  /* ---- shop products ---- */
  const pSneaker = (x, y, s, body, accent, sole) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-40 14h78q4 0 4 5v2q0 4-4 4H-36q-4 0-4-4z" fill="' + sole + '"/><path d="M-38 14C-38 2-31-8-21-10l10-3 6 6c6 2 15 2 21 8l17 4c6 2 9 6 9 9z" fill="' + body + '"/><path d="M-38 14C-38 8-35 4-31 1l6 13z" fill="' + accent + '" opacity=".9"/><path d="M-22 8q18 8 44-1" stroke="' + accent + '" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M-14 -5l6 4M-8 -8l6 4M-2 -9l6 4" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/></g>';
  const pCard = (art, name, price, stars, defs) => pSvg(defs || '', pBg('#f1f5f9') + '<rect x="4" y="4" width="112" height="112" rx="11" fill="#fff" stroke="#e2e8f0"/>' + art + pT(60, 88, 9.5, 800, '#0f172a', name) + (stars ? pT(60, 99, 8, 700, '#f59e0b', stars) : '') + pT(60, 111, 10.5, 900, '#0f172a', price));
  const pShoe = st => {
    let art = '', defs = '';
    if (st === 'studio') { const g = pG('#ffffff', '#e5e7eb'); defs = g.d; art = '<rect x="8" y="8" width="104" height="64" rx="8" fill="' + g.u + '"/><ellipse cx="60" cy="63" rx="36" ry="4.5" fill="#000" opacity=".13"/>' + pSneaker(60, 38, 1.05, '#ef4444', '#111827', '#f8fafc'); }
    else if (st === 'life') { const g = pG('#fb923c', '#7c3aed'); defs = g.d; art = '<rect x="8" y="8" width="104" height="64" rx="8" fill="' + g.u + '"/><circle cx="92" cy="26" r="9" fill="#fde68a"/><circle cx="92" cy="26" r="14" fill="#fde68a" opacity=".25"/><path d="M8 56h104v8a8 8 0 01-8 8H16a8 8 0 01-8-8z" fill="#1f2937"/><path d="M20 64h12M44 64h12M68 64h12M92 64h10" stroke="#f8fafc" stroke-width="1.5" opacity=".7"/><path d="M14 36h14M18 43h12M14 50h10" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>' + pSneaker(58, 42, .85, '#ef4444', '#111827', '#f8fafc'); }
    else if (st === 'info') art = '<rect x="8" y="8" width="104" height="64" rx="8" fill="#f1f5f9"/>' + pSneaker(44, 42, .72, '#ef4444', '#111827', '#f8fafc') + '<path d="M58 34l22-10M46 52l34 6" stroke="#94a3b8" stroke-width="1.2"/><circle cx="58" cy="34" r="1.8" fill="#ef4444"/><circle cx="46" cy="52" r="1.8" fill="#ef4444"/>' + pT(76, 22, 6, 800, '#0f172a', 'Mesh upper', 'start') + pT(83, 60, 6.5, 800, '#0f172a', 'Air sole', 'start') + pT(14, 22, 6.5, 800, '#0f172a', '240 g', 'start');
    else art = '<rect x="8" y="8" width="104" height="64" rx="8" fill="#fff" stroke="#f1f5f9"/>' + pSneaker(60, 32, .85, '#2563eb', '#f59e0b', '#f8fafc') + [['#ef4444', 33], ['#2563eb', 51], ['#16a34a', 69], ['#f59e0b', 87]].map(c => '<circle cx="' + c[1] + '" cy="62" r="4.6" fill="' + c[0] + '"/>').join('');
    return pCard(art, 'Stride Runner', '$89', '★★★★★ 4.6', defs);
  };
  const pCarton = kind => {
    const sd = pS();
    if (kind === 'green') { const f = pG('#22c55e', '#065f46'); return pSvg(f.d + sd.d, pBg('#e8f5e9') + '<ellipse cx="60" cy="108" rx="36" ry="4" fill="#000" opacity=".12"/><g filter="' + sd.u + '"><rect x="32" y="34" width="48" height="72" rx="2" fill="' + f.u + '"/><path d="M80 34l12-6v72l-12 6z" fill="#064e3b"/><path d="M32 34l12-6h48l-12 6z" fill="#4ade80"/></g><path d="M56 100V70" stroke="#fde68a" stroke-width="1.6"/><ellipse cx="52" cy="76" rx="2" ry="4.2" fill="#fde68a" transform="rotate(-28 52 76)"/><ellipse cx="60" cy="82" rx="2" ry="4.2" fill="#fde68a" transform="rotate(28 60 82)"/><ellipse cx="52" cy="88" rx="2" ry="4.2" fill="#fde68a" transform="rotate(-28 52 88)"/><ellipse cx="56" cy="66" rx="2" ry="4.2" fill="#fde68a"/>' + pT(56, 52, 15, 800, '#fff', 'mora', 'middle', .5, 'Trebuchet MS,Arial,sans-serif') + pT(56, 60, 5, 800, '#bbf7d0', 'OAT DRINK', 'middle', 1.2)); }
    const o = pG('#fb923c', '#f97316');
    return pSvg(o.d + sd.d, pBg('#f3f4f6') + '<ellipse cx="60" cy="108" rx="36" ry="4" fill="#000" opacity=".12"/><g filter="' + sd.u + '"><rect x="32" y="34" width="48" height="72" rx="2" fill="#fffaf0"/><path d="M80 34l12-6v72l-12 6z" fill="#e8dcc4"/><path d="M32 34l12-6h48l-12 6z" fill="#f5ecd8"/></g><path d="M32 80q6-5 12 0t12 0t12 0t12 0V104H32z" fill="' + o.u + '"/>' + pT(56, 52, 13, 700, '#1f2937', 'Mora', 'middle', .3, 'Georgia,serif') + pT(56, 62, 5.2, 700, '#6b7280', 'Oat Drink · Barista', 'middle', .6));
  };
  const pBuds = (cx, cy, s, c) => '<g transform="translate(' + cx + ' ' + cy + ') scale(' + s + ')"><rect x="-17" y="-2" width="34" height="22" rx="10" fill="' + c + '"/><path d="M-17 8h34" stroke="#000" stroke-opacity=".18"/><circle cx="0" cy="8" r="2" fill="#fff" opacity=".7"/><rect x="-11" y="-16" width="6" height="18" rx="3" fill="' + c + '"/><circle cx="-8" cy="-17" r="6.5" fill="' + c + '"/><rect x="5" y="-16" width="6" height="18" rx="3" fill="' + c + '"/><circle cx="8" cy="-17" r="6.5" fill="' + c + '"/></g>';
  const pBuy = v => {
    let art;
    if (v === 'A') art = '<rect x="8" y="8" width="104" height="64" rx="8" fill="#e5e7eb"/>' + pBuds(60, 46, 1.2, '#111827') + '<path d="M8 8h50l-9 12H8z" fill="#dc2626"/>' + pT(29, 18, 5.6, 900, '#fff', 'BEST SELLER');
    else if (v === 'B') art = '<rect x="8" y="8" width="104" height="64" rx="8" fill="#fce7f3"/>' + pBuds(60, 46, 1.2, '#be185d') + '<circle cx="94" cy="26" r="13" fill="#dc2626"/>' + pT(94, 30, 10, 900, '#fff', '-30%');
    else if (v === 'C') art = '<rect x="8" y="8" width="104" height="64" rx="8" fill="#dbeafe"/>' + pBuds(60, 42, 1.2, '#2563eb') + '<rect x="8" y="56" width="104" height="16" fill="#16a34a"/>' + pT(60, 67, 7, 900, '#fff', 'FREE SHIPPING', 'middle', .6);
    else art = '<rect x="8" y="8" width="104" height="64" rx="8" fill="#f1f5f9"/>' + pBuds(60, 46, 1.2, '#475569');
    return pCard(art, 'Pulse Buds Pro', '$59', v === 'A' ? '★★★★★ 4.7' : v === 'B' ? '★★★★☆ 4.5' : v === 'C' ? '★★★★★ 4.8' : '★★★★☆ 4.4');
  };
  const pBottle = (cx, cy, s, glass, cap, lab) => '<g transform="translate(' + cx + ' ' + cy + ') scale(' + s + ')"><rect x="-6" y="-34" width="12" height="13" rx="4" fill="' + cap + '"/><rect x="-5" y="-21" width="10" height="8" fill="' + glass + '"/><rect x="-14" y="-14" width="28" height="44" rx="8" fill="' + glass + '"/><rect x="-14" y="-14" width="9" height="44" rx="6" fill="#fff" opacity=".22"/><rect x="-9" y="-2" width="18" height="20" rx="3" fill="#fff" opacity=".92"/>' + (lab ? pT(0, 6, 4.8, 900, '#0f172a', lab) + pT(0, 13, 3, 700, '#64748b', 'SERUM') : '') + '</g>';
  const pGal = (bgf, main, thumbs, defs) => pSvg(defs || '', pBg('#f1f5f9') + '<rect x="8" y="8" width="76" height="76" rx="8" fill="' + bgf + '"/>' + main + thumbs.map((t, i) => '<rect x="90" y="' + (8 + i * 26) + '" width="24" height="23" rx="5" fill="#fff" stroke="#e2e8f0"/>' + t).join('') + pT(8, 100, 9.5, 800, '#0f172a', 'Aura Glow Serum', 'start') + pT(8, 112, 10, 900, '#16a34a', '$34', 'start'));
  const pSerum = v => {
    if (v === 'studio') { const g = pG('#ffffff', '#e2e8f0'); return pGal(g.u, '<ellipse cx="46" cy="76" rx="24" ry="3.6" fill="#000" opacity=".13"/>' + pBottle(46, 52, 1.05, '#fbbf24', '#111827', 'AURA'), [pBottle(102, 27, .32, '#fbbf24', '#111827', ''), pBottle(102, 53, .32, '#f59e0b', '#374151', ''), '<circle cx="102" cy="79" r="6" fill="#fbbf24"/><circle cx="102" cy="79" r="2.4" fill="#fff" opacity=".8"/>'], g.d); }
    const g = pG('#fde8d4', '#f6c9a6');
    return pGal(g.u, '<path d="M8 84q18-26 24-60l8 6q-12 30-32 54z" fill="#65a30d" opacity=".55"/><path d="M84 84q-16-20-20-48l-8 8q10 22 28 40z" fill="#4d7c0f" opacity=".5"/><ellipse cx="46" cy="75" rx="22" ry="5" fill="#fff" opacity=".7"/>' + pBottle(46, 52, 1.05, '#fbbf24', '#111827', 'AURA'), ['<rect x="92" y="10" width="20" height="19" rx="4" fill="#dcfce7"/>' + pT(102, 22, 6, 900, '#166534', 'Vit C'), '<rect x="92" y="36" width="20" height="19" rx="4" fill="#fef3c7"/>' + pT(102, 48, 5.6, 900, '#92400e', 'Vegan'), '<rect x="92" y="62" width="20" height="19" rx="4" fill="#dbeafe"/>' + pT(102, 74, 5.6, 900, '#1e40af', '0 acid')], g.d);
  };
  const pBag = kind => {
    const sd = pS();
    if (kind === 'kraft') { const g = pG('#d6a96b', '#a47c48', 'h'); return pSvg(g.d + sd.d, pBg('#f3ece0') + '<ellipse cx="60" cy="110" rx="32" ry="3.6" fill="#000" opacity=".14"/><g filter="' + sd.u + '"><path d="M30 18h60l3 88q0 4-4 4H31q-4 0-4-4z" fill="' + g.u + '"/><rect x="30" y="14" width="60" height="9" rx="2" fill="#8b6636"/><rect x="40" y="46" width="40" height="42" rx="3" fill="#111827"/></g>' + pT(60, 62, 9.5, 900, '#fff', 'KILN', 'middle', 2) + pT(60, 72, 9.5, 900, '#fbbf24', '& CO', 'middle', 2) + pT(60, 83, 4.8, 600, '#d1d5db', 'SINGLE ORIGIN', 'middle', 1)); }
    const g = pG('#14b8a6', '#134e4a');
    return pSvg(g.d + sd.d, pBg('#fff7ed') + '<ellipse cx="60" cy="110" rx="32" ry="3.6" fill="#000" opacity=".14"/><g filter="' + sd.u + '"><path d="M30 18h60l3 88q0 4-4 4H31q-4 0-4-4z" fill="' + g.u + '"/><rect x="30" y="14" width="60" height="9" rx="2" fill="#0f3d3a"/></g><circle cx="60" cy="52" r="15" fill="#fb923c"/><path d="M30 64q15-9 30 0t30 0v10q-15-9-30 0t-30 0z" fill="#fde68a" opacity=".9"/>' + pT(60, 92, 11, 800, '#fff7ed', 'Kiln & Co', 'middle', .5, 'Georgia,serif') + pT(60, 102, 4.6, 700, '#99f6e4', 'MEDIUM ROAST', 'middle', 1));
  };
  const pWater = v => {
    const bot = '<rect x="46" y="14" width="28" height="9" rx="3" fill="#0f172a"/><rect x="42" y="22" width="36" height="46" rx="9" fill="#0ea5e9"/><rect x="42" y="22" width="11" height="46" rx="7" fill="#fff" opacity=".25"/><rect x="48" y="36" width="24" height="16" rx="3" fill="#fff" opacity=".92"/>' + pT(60, 47, 5.4, 900, '#0369a1', 'HYDRA');
    let art = '<rect x="8" y="8" width="104" height="64" rx="8" fill="#e0f2fe"/>' + bot;
    if (v === 'A') art += '<rect x="8" y="56" width="104" height="16" fill="#16a34a"/>' + pT(60, 67, 7, 900, '#fff', 'FREE SHIPPING', 'middle', .6);
    else if (v === 'B') art += '<circle cx="94" cy="26" r="13" fill="#dc2626"/>' + pT(94, 30, 10, 900, '#fff', '-25%');
    else if (v === 'C') art += '<path d="M8 8h50l-9 12H8z" fill="#f59e0b"/>' + pT(29, 18, 5.6, 900, '#fff', 'BEST SELLER');
    return pCard(art, 'Hydra Bottle 750 ml', '$24', v === 'D' ? '★★★★☆ 4.4' : '★★★★★ 4.7');
  };
  /* ---- display ads and thumbnails ---- */
  const pFit = v => {
    if (v === 'A') { const g = pG('#0f172a', '#4338ca', 'd'), s = pG('#1e293b', '#0f172a'); return pSvg(g.d + s.d, pBg(g.u) + pT(10, 19, 7, 800, '#fff', 'PulseFit', 'start') + pT(10, 60, 40, 900, '#fde047', '30', 'start', -1) + pT(10, 72, 7.2, 800, '#fff', 'DAY CHALLENGE', 'start', .2) + pT(10, 82, 5, 600, '#c7d2fe', 'Build strength at home', 'start') + pBtn(10, 90, 50, 17, '#fde047', 'Start free', '#111827', 7) + '<rect x="70" y="24" width="40" height="80" rx="8" fill="#0b1020" stroke="#64748b" stroke-width="1.6"/><rect x="74" y="30" width="32" height="68" rx="5" fill="' + s.u + '"/><circle cx="90" cy="56" r="11" fill="none" stroke="#334155" stroke-width="4"/><path d="M90 45a11 11 0 019.5 16.5" stroke="#22c55e" stroke-width="4" fill="none" stroke-linecap="round"/>' + pT(90, 60, 6, 900, '#fff', '76%') + '<rect x="78" y="76" width="24" height="4" rx="2" fill="#334155"/><rect x="78" y="84" width="16" height="4" rx="2" fill="#334155"/>'); }
    const g = pG('#fb923c', '#db2777', 'd');
    return pSvg(g.d, pBg(g.u) + '<circle cx="60" cy="92" r="30" fill="#fff" opacity=".12"/><path d="M14 46h18M88 46h18" stroke="#1f2937" stroke-width="3" stroke-linecap="round"/><path d="M14 40v12M32 40v12M88 40v12M106 40v12" stroke="#1f2937" stroke-width="3.4" stroke-linecap="round"/><circle cx="60" cy="52" r="8" fill="#1f2937"/><path d="M50 62l-8-12M70 62l8-12" stroke="#1f2937" stroke-width="5" stroke-linecap="round"/><path d="M48 62h24l4 30h-8l-4-14-4 14h-8l-4 14h-8z" fill="#1f2937"/>' + pT(60, 18, 9, 900, '#fff', 'Your first workout') + pT(60, 29, 9, 900, '#fde047', 'is free') + pBtn(36, 98, 48, 15, '#fff', 'Join now', '#be185d', 7) + pT(60, 114, 4.8, 700, '#fff', 'PulseFit', 'middle', 1));
  };
  const pMatt = (cx, cy, s) => '<g transform="translate(' + cx + ' ' + cy + ') scale(' + s + ')"><ellipse cx="0" cy="18" rx="40" ry="4" fill="#000" opacity=".15"/><rect x="-36" y="6" width="72" height="9" rx="3" fill="#1e3a8a"/><rect x="-36" y="-2" width="72" height="9" rx="3" fill="#60a5fa"/><rect x="-36" y="-12" width="72" height="12" rx="6" fill="#f8fafc"/><ellipse cx="-18" cy="-16" rx="13" ry="6" fill="#fff" stroke="#e2e8f0"/></g>';
  const pSleep = v => {
    if (v === 'A') { const g = pG('#dbeafe', '#bfdbfe'); return pSvg(g.d, pBg(g.u) + pT(10, 17, 8.5, 800, '#1e3a8a', 'Nordic Sleep', 'start') + pT(10, 27, 5.6, 700, '#3b82f6', 'SPRING SALE', 'start', 1) + pMatt(60, 62, 1.2) + '<circle cx="98" cy="30" r="15" fill="#dc2626"/>' + pT(98, 35, 12, 900, '#fff', '-30%') + pBtn(34, 94, 52, 17, '#1e3a8a', 'Shop sale', '#fff', 7)); }
    if (v === 'B') { const g = pG('#0b1026', '#312e81'); return pSvg(g.d, pBg(g.u) + '<circle cx="90" cy="26" r="13" fill="#fde68a"/><circle cx="96" cy="22" r="11" fill="#1e1b4b"/>' + [[18, 20, 1.4], [34, 34, 1], [60, 14, 1.2], [74, 40, 1], [24, 52, 1.2], [104, 56, 1]].map(s => '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="' + s[2] + '" fill="#fff"/>').join('') + pT(10, 17, 6.5, 800, '#a5b4fc', 'Nordic Sleep', 'start', .5) + pT(60, 72, 12.5, 900, '#fff', 'Sleep better') + pT(60, 86, 12.5, 900, '#c7d2fe', 'tonight.') + pBtn(28, 96, 64, 17, '#a5b4fc', 'Try 100 nights', '#1e1b4b', 7)); }
    return pSvg('', pBg('#ffffff') + '<rect width="120" height="120" rx="14" fill="none" stroke="#e2e8f0"/>' + pT(10, 17, 8.5, 800, '#1e3a8a', 'Nordic Sleep', 'start') + pT(60, 40, 7, 700, '#64748b', 'Mattresses from') + pT(60, 70, 32, 900, '#1e3a8a', '$399') + pT(60, 83, 7, 800, '#16a34a', 'Free 100-night trial') + pMatt(40, 100, .5) + pBtn(66, 92, 44, 15, '#1e3a8a', 'See offers', '#fff', 6));
  };
  const pFace = (cx, cy, r, mood) => {
    const hair = '<path d="M' + (cx - r) + ' ' + (cy - 2) + 'a' + r + ' ' + r + ' 0 0 1 ' + (2 * r) + ' 0q-' + (r * .5) + ' -' + (r * .55) + ' -' + r + ' -' + (r * .45) + 'q-' + (r * .5) + ' ' + (-r * .1) + ' -' + r + ' ' + (r * .45) + 'z" fill="#3b2314"/>';
    const eyes = mood === 'wow' ? '<ellipse cx="' + (cx - r * .38) + '" cy="' + (cy + 1) + '" rx="' + r * .21 + '" ry="' + r * .26 + '" fill="#fff"/><ellipse cx="' + (cx + r * .38) + '" cy="' + (cy + 1) + '" rx="' + r * .21 + '" ry="' + r * .26 + '" fill="#fff"/><circle cx="' + (cx - r * .38) + '" cy="' + (cy + 2) + '" r="' + r * .1 + '" fill="#1f2937"/><circle cx="' + (cx + r * .38) + '" cy="' + (cy + 2) + '" r="' + r * .1 + '" fill="#1f2937"/><ellipse cx="' + cx + '" cy="' + (cy + r * .55) + '" rx="' + r * .26 + '" ry="' + r * .3 + '" fill="#7f1d1d"/>' : '<circle cx="' + (cx - r * .36) + '" cy="' + cy + '" r="' + r * .09 + '" fill="#1f2937"/><circle cx="' + (cx + r * .36) + '" cy="' + cy + '" r="' + r * .09 + '" fill="#1f2937"/><path d="M' + (cx - r * .4) + ' ' + (cy + r * .45) + 'q' + r * .4 + ' ' + r * .38 + ' ' + r * .8 + ' 0" stroke="#7f1d1d" stroke-width="2" fill="none" stroke-linecap="round"/>';
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#fcd9b6"/>' + hair + eyes;
  };
  const pTime = t => '<rect x="94" y="80" width="18" height="9" rx="2" fill="#000" opacity=".8"/>' + pT(103, 87, 5.6, 700, '#fff', t);
  const pThumb1 = v => {
    if (v === 'A') { const g = pG('#7c3aed', '#db2777', 'd'); return pSvg(g.d, pBg('#0f172a') + '<rect x="6" y="26" width="108" height="66" rx="6" fill="' + g.u + '"/>' + pFace(86, 60, 19, 'wow') + pT(12, 52, 15, 900, '#fde047', 'NO', 'start') + pT(12, 68, 15, 900, '#fff', 'PHONE', 'start') + pT(12, 80, 8.5, 800, '#fde047', '24 HOURS', 'start') + pTime('12:04')); }
    return pSvg('', pBg('#0f172a') + '<rect x="6" y="26" width="108" height="66" rx="6" fill="#0b1220" stroke="#1e293b"/><rect x="51" y="38" width="18" height="32" rx="3.5" fill="none" stroke="#e5e7eb" stroke-width="2.2"/><circle cx="60" cy="54" r="22" fill="none" stroke="#ef4444" stroke-width="3.4"/><path d="M45 69L75 39" stroke="#ef4444" stroke-width="3.4"/>' + pT(60, 86, 5.4, 700, '#e5e7eb', 'I quit my phone for a day') + pTime('12:04'));
  };
  const pPalm = '<path d="M20 112q4-34 8-60" stroke="#111827" stroke-width="3" fill="none"/><path d="M28 52q-16-4-24 8q12-6 24-8zM28 52q-4-14-18-14q12 4 18 14zM28 52q10-12 24-8q-14 0-24 8zM28 52q14 0 22 12q-10-8-22-12z" fill="#111827"/>';
  const pWander = v => {
    if (v === 'A') { const s = pG('#fb923c', '#a21caf'), w = pG('#1e3a8a', '#0c4a6e'); return pSvg(s.d + w.d, pBg(s.u) + '<circle cx="64" cy="66" r="22" fill="#fde68a" opacity=".3"/><circle cx="64" cy="66" r="13" fill="#fde68a"/><rect x="0" y="70" width="120" height="50" fill="' + w.u + '"/><path d="M52 74h24M56 80h16M59 86h10" stroke="#fde68a" stroke-width="2" stroke-linecap="round" opacity=".8"/>' + pPalm + pT(10, 14, 6.5, 800, '#fff', 'wanderly', 'start', .4) + '<rect x="66" y="8" width="46" height="17" rx="8" fill="#fde047"/>' + pT(89, 20, 8.5, 900, '#111827', 'from $39') + pBtn(34, 98, 52, 16, '#fff', 'Book now', '#a21caf', 7)); }
    const sk = pG('#38bdf8', '#e0f2fe');
    return pSvg(sk.d, pBg('#0f172a') + '<rect x="30" y="8" width="60" height="64" rx="28" fill="#cbd5e1"/><rect x="34" y="12" width="52" height="56" rx="24" fill="' + sk.u + '"/><ellipse cx="52" cy="40" rx="11" ry="5" fill="#fff"/><ellipse cx="66" cy="44" rx="12" ry="5" fill="#fff" opacity=".9"/><path d="M34 66q22-14 52-6v8q0 0-26 0z" fill="#94a3b8"/>' + pT(60, 88, 12, 900, '#fff', 'Where next?') + pBtn(30, 96, 60, 16, '#38bdf8', 'Explore deals', '#0f172a', 7));
  };
  const pBurger = (cx, cy, s) => '<g transform="translate(' + cx + ' ' + cy + ') scale(' + s + ')"><ellipse cx="0" cy="22" rx="30" ry="3.4" fill="#000" opacity=".18"/><path d="M-26 0a26 19 0 0152 0z" fill="#f59e0b"/><path d="M-26 0a26 19 0 0152 0z" fill="#fff" opacity=".12"/><ellipse cx="-8" cy="-12" rx="2.2" ry="1.2" fill="#fef3c7"/><ellipse cx="6" cy="-15" rx="2.2" ry="1.2" fill="#fef3c7"/><ellipse cx="14" cy="-8" rx="2.2" ry="1.2" fill="#fef3c7"/><path d="M-28 1q4 6 9 0t9 0t9 0t9 0t9 0t9 0v3H-28z" fill="#22c55e"/><rect x="-27" y="5" width="54" height="8" rx="4" fill="#7c2d12"/><rect x="-26" y="14" width="52" height="7" rx="3.5" fill="#f59e0b"/></g>';
  const pBrava = v => {
    if (v === 'A') { const g = pG('#dc2626', '#7f1d1d'); return pSvg(g.d, pBg(g.u) + pT(60, 17, 11, 900, '#fff', 'The Brava') + pT(60, 30, 11, 900, '#fde047', 'Double') + pBurger(60, 66, 1.3) + pBtn(34, 98, 52, 16, '#fde047', 'Order now', '#7f1d1d', 7)); }
    if (v === 'B') return pSvg('', pBg('#facc15') + pT(60, 22, 12, 900, '#7f1d1d', '2 FOR') + pT(60, 68, 46, 900, '#991b1b', '$9', 'middle', -2) + pBurger(60, 92, .62) + pT(60, 113, 5.4, 800, '#7f1d1d', 'BRAVA BURGERS', 'middle', 1.2));
    const r = pR('#f97316', '#111827');
    return pSvg(r.d, pBg('#111827') + '<rect width="120" height="120" rx="14" fill="' + r.u + '" opacity=".55"/>' + pT(60, 18, 9.5, 800, '#fff', 'Tonight you') + pT(60, 30, 9.5, 800, '#fdba74', 'deserve it.') + pBurger(60, 66, 1.15) + pBtn(34, 98, 52, 16, '#f97316', 'Order now', '#111827', 7));
  };
  const pBowls = (y, cs) => cs.map((c, i) => '<rect x="' + (12 + i * 32) + '" y="' + y + '" width="28" height="14" rx="5" fill="#f8fafc"/><rect x="' + (14 + i * 32) + '" y="' + (y + 2) + '" width="24" height="5" rx="2.5" fill="' + c[0] + '"/><rect x="' + (14 + i * 32) + '" y="' + (y + 7) + '" width="12" height="5" rx="2.5" fill="' + c[1] + '"/><rect x="' + (27 + i * 32) + '" y="' + (y + 7) + '" width="11" height="5" rx="2.5" fill="' + c[2] + '"/>').join('');
  const pThumb2 = v => {
    const cs = [['#f59e0b', '#ef4444', '#84cc16'], ['#fde68a', '#16a34a', '#f97316'], ['#fb923c', '#a3e635', '#fef3c7']];
    if (v === 'A') { const g = pG('#16a34a', '#064e3b', 'd'); return pSvg(g.d, pBg('#0f172a') + '<rect x="6" y="26" width="108" height="66" rx="6" fill="' + g.u + '"/>' + pT(12, 54, 28, 900, '#fde047', '$30', 'start') + pT(12, 66, 11, 900, '#fff', 'A WEEK', 'start') + pBowls(70, cs) + pTime('9:41')); }
    return pSvg('', pBg('#0f172a') + '<rect x="6" y="26" width="108" height="66" rx="6" fill="#fef3c7"/>' + pFace(90, 52, 16, 'smile') + pT(12, 46, 13, 900, '#1f2937', 'MEAL PREP', 'start') + pT(12, 58, 7.5, 800, '#dc2626', 'for beginners', 'start') + pBowls(66, cs.slice(0, 2)) + pTime('9:41'));
  };
  /* ---- game icons, screenshots, art styles ---- */
  const pGem = bgk => {
    let g, extra = '';
    if (bgk === 'purple') g = pR('#7c3aed', '#1e1b4b');
    else if (bgk === 'blue') { g = pG('#38bdf8', '#2563eb', 'd'); extra = [[20, 24, 3], [98, 20, 2.4], [92, 96, 3], [24, 92, 2.2]].map(s => pStar(s[0], s[1], s[2] * 2.2, '#fff')).join(''); }
    else { g = pG('#fde68a', '#b45309', 'd'); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; extra += '<path d="M60 62L' + (60 + Math.cos(a) * 90).toFixed(1) + ' ' + (62 + Math.sin(a) * 90).toFixed(1) + 'L' + (60 + Math.cos(a + .16) * 90).toFixed(1) + ' ' + (62 + Math.sin(a + .16) * 90).toFixed(1) + 'z" fill="#fff" opacity=".18"/>'; } }
    const gm = pG('#67e8f9', '#0891b2'), gl = pG('#a5f3fc', '#22d3ee');
    return pSvg(g.d + gm.d + gl.d, '<rect width="120" height="120" rx="22" fill="' + g.u + '"/>' + extra + '<path d="M60 28L88 52L60 96L32 52Z" fill="' + gm.u + '"/><path d="M60 28L48 52L60 96L72 52Z" fill="' + gl.u + '"/><path d="M32 52H88" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"/><path d="M60 28L48 52M60 28L72 52" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/><path d="M0 0h120v44q-60 16-120 0z" fill="#fff" opacity=".1"/>');
  };
  const pCar = (x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><ellipse cx="0" cy="22" rx="42" ry="4" fill="#000" opacity=".3"/><path d="M-42 12v-6q0-8 9-10l12-3 10-11q3-3 8-3h18q6 0 9 4l11 11 9 3q6 2 6 9v6z" fill="#ef4444"/><path d="M-16 -4l8-9h16v9zM12 -4v-9h8l8 9z" fill="#bfdbfe"/><path d="M-42 8h86" stroke="#7f1d1d" stroke-width="1.4"/><circle cx="-24" cy="14" r="9" fill="#111827"/><circle cx="-24" cy="14" r="4" fill="#9ca3af"/><circle cx="26" cy="14" r="9" fill="#111827"/><circle cx="26" cy="14" r="4" fill="#9ca3af"/></g>';
  const pRace = bgk => {
    if (bgk === 'sunset') { const g = pG('#fb923c', '#be185d'); return pSvg(g.d, '<rect width="120" height="120" rx="22" fill="' + g.u + '"/><circle cx="60" cy="56" r="26" fill="#fde68a" opacity=".85"/><rect y="74" width="120" height="46" fill="#1f2937"/><path d="M0 92h120" stroke="#fde68a" stroke-width="2" stroke-dasharray="10 8"/><path d="M6 60h22M2 68h18M96 62h20" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>' + pCar(60, 64, .95)); }
    if (bgk === 'neon') { const g = pG('#0b0f2a', '#3b0764'); let l = ''; for (let i = 0; i < 7; i++) l += '<path d="M60 70L' + (-20 + i * 30) + ' 120" stroke="#22d3ee" stroke-width="1.2" opacity=".7"/>'; return pSvg(g.d, '<rect width="120" height="120" rx="22" fill="' + g.u + '"/><path d="M0 70h120" stroke="#e879f9" stroke-width="1.6"/>' + l + '<circle cx="60" cy="40" r="22" fill="#e879f9" opacity=".25"/>' + pCar(60, 64, .95)); }
    const g = pG('#60a5fa', '#dbeafe');
    return pSvg(g.d, '<rect width="120" height="120" rx="22" fill="' + g.u + '"/><circle cx="96" cy="24" r="10" fill="#fde047"/><ellipse cx="30" cy="30" rx="16" ry="6" fill="#fff"/><ellipse cx="46" cy="26" rx="12" ry="5" fill="#fff"/><path d="M0 76q30-16 60-4t60-8v56H0z" fill="#4ade80"/><rect y="84" width="120" height="36" fill="#475569"/><path d="M0 100h120" stroke="#fff" stroke-width="2" stroke-dasharray="10 8"/>' + pCar(60, 70, .95));
  };
  const pPhone = (c1, c2, h1, h2, art) => { const g = pG(c1, c2); return pSvg(g.d, pBg('#0b1020') + '<rect x="28" y="5" width="64" height="110" rx="9" fill="#111827" stroke="#334155" stroke-width="1.6"/><rect x="31" y="8" width="58" height="104" rx="7" fill="' + g.u + '"/><rect x="50" y="9.5" width="20" height="3.4" rx="1.7" fill="#0b1020"/>' + pT(60, 25, 5.6, 900, '#fff', h1) + pT(60, 34, 5.6, 900, '#fde047', h2) + art); };
  const pTiles = (() => { const c = ['#f43f5e', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7']; let s = ''; for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) s += '<rect x="' + (38 + q * 16.5) + '" y="' + (50 + r * 16.5) + '" width="14" height="14" rx="3.5" fill="' + c[(r * 3 + q * 2) % 5] + '"/>'; return s + '<rect x="38" y="83" width="30" height="14" rx="3.5" fill="#fde047"/><rect x="71" y="83" width="14" height="14" rx="3.5" fill="#fb923c"/>'; })();
  const pScreens1 = v => ({
    a: () => pPhone('#4c1d95', '#be185d', 'Merge & Build', 'Your Kingdom', pTiles),
    b: () => pPhone('#0c4a6e', '#0f766e', 'Defend The', 'Castle', '<rect x="52" y="56" width="16" height="36" fill="#cbd5e1"/><path d="M50 56h20v-6h-4v3h-3v-3h-6v3h-3v-3h-4z" fill="#e2e8f0"/><path d="M60 50V38l9 3-9 3" fill="#ef4444"/><circle cx="40" cy="88" r="3.4" fill="#ef4444"/><circle cx="82" cy="80" r="3.4" fill="#ef4444"/><circle cx="36" cy="74" r="3.4" fill="#ef4444"/><path d="M38 86l12-10M80 78L68 72" stroke="#fde047" stroke-width="1.4" stroke-dasharray="2 2"/>'),
    c: () => pPhone('#7c2d12', '#b45309', 'Collect Epic', 'Heroes', [['#a855f7', 0], ['#f59e0b', 1], ['#22c55e', 2]].map(h => '<rect x="' + (37 + h[1] * 17) + '" y="52" width="15" height="40" rx="4" fill="#fff" opacity=".92"/><circle cx="' + (44.5 + h[1] * 17) + '" cy="64" r="5" fill="' + h[0] + '"/><rect x="' + (40 + h[1] * 17) + '" y="72" width="9" height="12" rx="3" fill="' + h[0] + '"/>').join('') + '<rect x="37" y="95" width="48" height="9" rx="4.5" fill="#fde047"/>'),
    d: () => pPhone('#1e3a8a', '#7c3aed', 'Play With', 'Friends', '<rect x="38" y="48" width="34" height="13" rx="6" fill="#fff"/><rect x="50" y="65" width="34" height="13" rx="6" fill="#fde047"/><rect x="38" y="82" width="26" height="13" rx="6" fill="#fff"/><circle cx="42" cy="104" r="4.6" fill="#f472b6"/><circle cx="55" cy="104" r="4.6" fill="#34d399"/><circle cx="68" cy="104" r="4.6" fill="#fbbf24"/><circle cx="81" cy="104" r="4.6" fill="#60a5fa"/>')
  }[v])();
  const pScreens2 = v => ({
    a: () => pPhone('#450a0a', '#7c2d12', 'Slay Giant', 'Bosses', '<path d="M60 46l10 6 18-8-8 18 4 14-12-6-12 20-12-20-12 6 4-14-8-18 18 8z" fill="#dc2626"/><circle cx="54" cy="64" r="2.6" fill="#fde047"/><circle cx="66" cy="64" r="2.6" fill="#fde047"/><rect x="40" y="97" width="40" height="6" rx="3" fill="#22c55e"/>'),
    b: () => pPhone('#1e293b', '#475569', 'Craft Epic', 'Gear', '<path d="M60 44l5 6-2 30h-6l-2-30z" fill="#e2e8f0"/><rect x="50" y="80" width="20" height="4" rx="2" fill="#f59e0b"/><rect x="58" y="84" width="4" height="10" fill="#92400e"/><path d="M38 60h18v18q0 8-9 12-9-4-9-12z" fill="#3b82f6" opacity=".95"/><path d="M47 64v22" stroke="#fde047" stroke-width="2"/>'),
    c: () => pPhone('#064e3b', '#0f766e', 'Join A', 'Guild', [38, 52, 66].map((x, i) => '<circle cx="' + (x + 4) + '" cy="58" r="7" fill="' + ['#f472b6', '#fbbf24', '#60a5fa'][i] + '"/><rect x="' + (x - 2) + '" y="68" width="14" height="22" rx="5" fill="#fff" opacity=".9"/>').join('') + '<rect x="38" y="96" width="44" height="9" rx="4.5" fill="#fde047"/>'),
    d: () => pPhone('#312e81', '#6d28d9', 'New Events', 'Every Week', [0, 1, 2, 3].map(i => '<rect x="' + (38 + (i % 2) * 24) + '" y="' + (48 + Math.floor(i / 2) * 26) + '" width="21" height="22" rx="5" fill="' + ['#f59e0b', '#22c55e', '#ef4444', '#06b6d4'][i] + '"/>').join('') + '<rect x="38" y="102" width="44" height="6" rx="3" fill="#fff" opacity=".8"/>')
  }[v])();
  const pFarm = st => {
    if (st === 'pixel') { let s = '<rect width="120" height="120" rx="14" fill="#7dd3fc"/><rect x="88" y="14" width="14" height="14" fill="#fde047"/><rect x="14" y="22" width="22" height="8" fill="#fff"/><rect x="22" y="16" width="14" height="8" fill="#fff"/><rect y="74" width="120" height="46" fill="#4ade80"/>'; for (let i = 0; i < 12; i++) s += '<rect x="' + (i * 10) + '" y="' + (74 + (i % 3) * 14) + '" width="10" height="10" fill="#22c55e"/>'; s += '<rect x="26" y="52" width="40" height="26" fill="#ef4444"/><rect x="22" y="42" width="48" height="10" fill="#7f1d1d"/><rect x="30" y="38" width="40" height="6" fill="#7f1d1d"/><rect x="40" y="62" width="10" height="16" fill="#78350f"/><rect x="56" y="58" width="8" height="8" fill="#bfdbfe"/><rect x="84" y="62" width="8" height="18" fill="#78350f"/><rect x="76" y="46" width="24" height="18" fill="#15803d"/><rect x="80" y="40" width="16" height="8" fill="#15803d"/>'; return pSvg('', '<g shape-rendering="crispEdges">' + s + '</g>'); }
    if (st === 'cartoon') { const sk = pG('#7dd3fc', '#e0f2fe'), hl = pG('#86efac', '#16a34a'), rf = pG('#f87171', '#b91c1c'); return pSvg(sk.d + hl.d + rf.d, pBg(sk.u) + '<circle cx="94" cy="24" r="11" fill="#fde047"/><circle cx="94" cy="24" r="17" fill="#fde047" opacity=".3"/><ellipse cx="30" cy="26" rx="16" ry="6" fill="#fff"/><ellipse cx="44" cy="22" rx="11" ry="5" fill="#fff"/><path d="M0 78q30-22 60-8t60-10v60H0z" fill="' + hl.u + '"/><ellipse cx="50" cy="96" rx="40" ry="5" fill="#000" opacity=".1"/><rect x="26" y="58" width="42" height="34" rx="5" fill="#fef3c7"/><path d="M20 60l27-24 27 24z" fill="' + rf.u + '"/><rect x="42" y="72" width="11" height="20" rx="3" fill="#92400e"/><rect x="30" y="66" width="9" height="9" rx="2" fill="#bae6fd"/><rect x="84" y="68" width="6" height="24" rx="3" fill="#92400e"/><circle cx="87" cy="62" r="14" fill="#22c55e"/><circle cx="80" cy="68" r="9" fill="#16a34a"/>'); }
    return pSvg('', pBg('#fef3c7') + '<circle cx="92" cy="26" r="11" fill="#f59e0b"/><rect y="78" width="120" height="42" fill="#a3b18a"/><rect x="26" y="52" width="42" height="30" fill="#bc6c25"/><path d="M20 54l27-22 27 22z" fill="#6b705c"/><rect x="42" y="64" width="11" height="18" fill="#fefae0"/><path d="M80 80l10-28 10 28z" fill="#386641"/><rect x="88" y="80" width="4" height="8" fill="#6b705c"/>');
  };
  const pSpace = st => {
    const ship = (c, a) => '<path d="M60 30l8 28 14 14-14-3-8 12-8-12-14 3 14-14z" fill="' + c + '"/><circle cx="60" cy="52" r="4" fill="' + a + '"/>';
    if (st === 'neon') { const g = pG('#05010f', '#1e0a4a'); return pSvg(g.d, pBg(g.u) + '<path d="M60 30l8 28 14 14-14-3-8 12-8-12-14 3 14-14z" fill="none" stroke="#22d3ee" stroke-width="2.4" stroke-linejoin="round"/><circle cx="60" cy="52" r="4" fill="none" stroke="#e879f9" stroke-width="2"/><path d="M30 20l8 8M90 18l-8 10M20 90h20M84 94h18M40 104h40" stroke="#e879f9" stroke-width="2" stroke-linecap="round" opacity=".8"/><circle cx="20" cy="50" r="12" fill="none" stroke="#22d3ee" stroke-width="1.6" opacity=".7"/><path d="M60 84v20" stroke="#22d3ee" stroke-width="3" stroke-linecap="round"/>'); }
    if (st === 'cartoon') { const g = pG('#6d28d9', '#0ea5e9'), p = pG('#fb923c', '#facc15'); return pSvg(g.d + p.d, pBg(g.u) + '<circle cx="26" cy="30" r="14" fill="' + p.u + '"/><ellipse cx="26" cy="30" rx="22" ry="4" fill="none" stroke="#fff" stroke-width="1.6" opacity=".7" transform="rotate(-20 26 30)"/><circle cx="96" cy="86" r="9" fill="#f472b6"/>' + [[20, 80], [100, 30], [70, 100], [44, 14]].map(s => '<circle cx="' + s[0] + '" cy="' + s[1] + '" r="1.8" fill="#fff"/>').join('') + ship('#f8fafc', '#38bdf8') + '<path d="M54 82l6 18 6-18z" fill="#f97316"/>'); }
    const g = pG('#020617', '#1e293b'), n = pR('#4c1d95', '#020617');
    return pSvg(g.d + n.d, pBg(g.u) + '<ellipse cx="60" cy="40" rx="50" ry="34" fill="' + n.u + '" opacity=".7"/>' + [3, 11, 17, 25, 33, 41, 50, 58, 66, 74, 84, 92, 99, 106].map((x, i) => '<circle cx="' + x + '" cy="' + ((i * 53) % 108 + 6) + '" r="' + (0.6 + (i % 3) * .4) + '" fill="#fff" opacity=".8"/>').join('') + '<path d="M60 28l7 26 16 16-16-3-7 12-7-12-16 3 16-16z" fill="#64748b"/><path d="M60 28l7 26-7 2-7-2z" fill="#94a3b8"/><path d="M60 54v22" stroke="#38bdf8" stroke-width="3" stroke-linecap="round" opacity=".8"/><circle cx="60" cy="56" r="3" fill="#38bdf8"/><path d="M56 84l4 14 4-14z" fill="#f97316" opacity=".9"/>');
  };
  /* ---- test definitions for day sets 2 and 3 (day set 1 = the original tests) ---- */
  const L6X = () => [
    /* ===== day set 2 ===== */
    { id: 'n1', ind: 'Skincare Logo Test', q: 'Same natural skincare brand, two logos: which one would you trust more?', req: true, opts: [pLogo('lumiA'), pLogo('lumiB')], caps: ['Elegant, serif, leaf mark', 'Bold sunburst, caps'], base: [63, 37], tags: ['Looks Trustworthy', 'Looks Natural', 'Premium Feel'],
      w: 'Soft serif type and an organic leaf mark signal calm, natural care, which is what skincare buyers look for.', l: 'The bold sunburst feels energetic but less gentle, which is a weaker fit for skincare.', tip: 'Test the logo on a product bottle and on a small social avatar, not only on a flat background.' },
    { id: 'n2', ind: 'Energy Drink Logo Test', q: 'Same energy drink, two logos: which one makes you more likely to pick it up?', opts: [pLogo('rushA'), pLogo('rushB')], caps: ['Dark, hexagon bolt', 'Light green, hand-drawn'], base: [41, 59], tags: ['Stands Out', 'Fits The Category', 'Memorable'],
      w: 'The fresh, hand-drawn wordmark feels lighter and more plant-based, which fits where the category is heading.', l: 'The dark bolt logo is the classic energy-drink look, so it blends in with many competitors.', tip: 'Check how each logo looks on a shelf next to three competitors.' },
    { id: 'n3', ind: 'Product Shot Test', q: 'Same sneaker, four product photos: which one makes you most likely to buy?', req: true, opts: [pShoe('studio'), pShoe('life'), pShoe('info'), pShoe('color')], caps: ['Clean studio shot', 'Lifestyle scene', 'Info callouts', 'Color options'], base: [33, 28, 17, 22], tags: ['Looks Premium', 'Shows The Product', 'Makes Me Want It'],
      w: 'A clean studio shot shows the product clearly, which most shoppers want before anything else.', l: 'Lifestyle scenes add mood but can hide details, and callouts can look busy on a small phone screen.', tip: 'Use the studio shot as the main image and put lifestyle and details in the gallery.' },
    { id: 'n4', ind: 'Oat Drink Packaging Test', q: 'Same oat drink, two packages: which one would you pick up on the shelf?', opts: [pCarton('green'), pCarton('cream')], caps: ['Bold green, stalk art', 'Cream, minimal wave'], base: [38, 62], tags: ['Looks Premium', 'Looks Natural', 'Stands Out'],
      w: 'The cream minimal pack feels premium and café-quality, which wins in the oat drink category.', l: 'The bold green pack stands out on the shelf but reads as more mass-market.', tip: 'Keep the product name large and the flavor easy to find on the front.' },
    { id: 'n5', ind: 'Search Result Click Test', q: 'Four listings for the same earbuds: which one would you click first?', opts: [pBuy('A'), pBuy('B'), pBuy('C'), pBuy('D')], caps: ['Best Seller badge', '-30% discount', 'Free shipping', 'Plain listing'], base: [34, 30, 28, 8], tags: ['Catches My Eye', 'Builds Trust', 'Good Value'],
      w: 'A Best Seller badge acts as social proof, so shoppers feel the choice is safe.', l: 'Discounts and free shipping also work, but the plain listing barely gets noticed.', tip: 'Test badges one at a time to learn which one drives the most clicks.' },
    { id: 'n6', ind: 'Fitness App Social Ad', q: 'Same fitness app, two social ads: which would make you tap?', req: true, opts: [pFit('A'), pFit('B')], caps: ['30-day challenge, app preview', 'Free first workout, offer'], base: [58, 42], tags: ['Makes Me Curious', 'Clear Offer', 'Eye-Catching'],
      w: 'A concrete 30-day challenge with a visible app preview shows exactly what you get.', l: 'The free-workout ad is friendly but vaguer about the product itself.', tip: 'Show the product screen in the first frame and keep the button label specific.' },
    { id: 'n7', ind: 'Mattress Display Ad', q: 'Same mattress brand, three display ads: which one would you click?', opts: [pSleep('A'), pSleep('B'), pSleep('C')], caps: ['Spring sale, -30%', 'Night sky, emotional', 'Price, free trial'], base: [27, 49, 24], tags: ['Looks Trustworthy', 'Makes Me Curious', 'Stands Out'],
      w: 'The calm night-sky ad speaks to the benefit (better sleep) instead of only the price.', l: 'Sale and price ads attract bargain hunters but feel more generic.', tip: 'Use the emotional ad for awareness and the price ad for retargeting.' },
    { id: 'n8', ind: 'YouTube Thumbnail Test', q: 'Same video, two thumbnails: which makes you more likely to click?', opts: [pThumb1('A'), pThumb1('B')], caps: ['Excited face, big text', 'Calm icon, small text'], base: [66, 34], tags: ['Makes Me Curious', 'Clear Topic', 'Eye-Catching'],
      w: 'A human reaction plus three big words is the proven recipe for clicks.', l: 'Calm, text-light thumbnails look clean but disappear in a busy feed.', tip: 'Keep the text to four words or fewer and make the face large.' },
    { id: 'n9', ind: 'Puzzle Game Icon', q: 'Same puzzle game, three store icons: which one makes you most want to download it?', req: true, opts: [pGem('purple'), pGem('blue'), pGem('rays')], caps: ['Purple, glowing gem', 'Blue, sparkles', 'Gold, sunburst'], base: [22, 31, 47], tags: ['Looks Fun', 'Stands Out', 'Clear Genre'],
      w: 'Warm gold with rays pops on a store page full of blue and purple icons.', l: 'Cool backgrounds are pleasant but look like many other puzzle games.', tip: 'Keep the gem identical and test only the background color.' },
    { id: 'n10', ind: 'Store Screenshot Test', q: 'Same merge game, four screenshots: which one makes you most want to download it?', opts: [pScreens1('a'), pScreens1('b'), pScreens1('c'), pScreens1('d')], caps: ['Merge & Build', 'Defend The Castle', 'Collect Heroes', 'Play With Friends'], base: [41, 23, 24, 12], tags: ['Looks Fun', 'Shows The Gameplay', 'Makes Me Curious'],
      w: 'The first screenshot shows the core loop in one glance, and most people never scroll further.', l: 'Social features matter, but players first want to see what the game is.', tip: 'Lead with gameplay and move social proof to the third screenshot.' },
    { id: 'n11', ind: 'Farm Game Art Style', q: 'Which visual style would you prefer for a mobile farming game?', opts: [pFarm('pixel'), pFarm('cartoon'), pFarm('flat')], caps: ['Retro pixel art', 'Soft 3D cartoon', 'Flat minimal'], base: [18, 61, 21], tags: ['Fits The Genre', 'Easy To Read', 'More Appealing'],
      w: 'Soft cartoon visuals feel warm and welcoming, which suits relaxing farm games.', l: 'Pixel art has a loyal niche and flat minimal looks clean but less inviting.', tip: 'Use cartoon for the main listing and test pixel art as an ad variant for nostalgic players.' },
    /* ===== day set 3 ===== */
    { id: 'm1', ind: 'Travel App Logo Test', q: 'Same travel app, two logos: which one would you trust to book a trip?', req: true, opts: [pLogo('wanA'), pLogo('wanB')], caps: ['Globe and pin, deep blue', 'Paper plane, warm gradient'], base: [44, 56], tags: ['Looks Trustworthy', 'Feels Friendly', 'Memorable'],
      w: 'The paper-plane icon is simple and friendly and still works at app-icon size.', l: 'The globe is clear but busier and more generic, like many travel brands.', tip: 'Shrink each logo to 32 px to see which one stays readable.' },
    { id: 'm2', ind: 'Pizzeria Logo Test', q: 'Same pizzeria, two logos: which one makes you want to eat there?', opts: [pLogo('forA'), pLogo('forB')], caps: ['Oven arch, flame', 'Round emblem, since 1987'], base: [36, 64], tags: ['Makes Me Hungry', 'Feels Authentic', 'Memorable'],
      w: 'A round emblem with a founding year signals tradition, and tradition sells in food.', l: 'The oven logo is charming but less distinctive.', tip: 'Put the round emblem on boxes and windows where it is seen at a glance.' },
    { id: 'm3', ind: 'Serum Product Photo Test', q: 'Same skincare serum, two main photos: which one would you buy?', req: true, opts: [pSerum('studio'), pSerum('life')], caps: ['White studio, gallery', 'Warm scene, benefit badges'], base: [46, 54], tags: ['Looks Premium', 'Shows The Product', 'Builds Trust'],
      w: 'Warm lighting and benefit badges answer the buyer question "what does it do?" at a glance.', l: 'The studio shot is clean but silent about ingredients and benefits.', tip: 'Add three short benefit badges to the thumbnails whatever you choose for the main photo.' },
    { id: 'm4', ind: 'Coffee Bag Packaging Test', q: 'Same coffee roaster, two bags: which one would you take home?', opts: [pBag('kraft'), pBag('teal')], caps: ['Kraft paper, black label', 'Teal, illustrated sun'], base: [54, 46], tags: ['Looks Premium', 'Looks Authentic', 'Stands Out'],
      w: 'Kraft with a black label feels artisan and honest, which specialty coffee buyers like.', l: 'The teal bag stands out more but looks less handcrafted.', tip: 'Ask which version looks better next to your top three competitors.' },
    { id: 'm5', ind: 'Search Result Click Test', q: 'Four listings for the same water bottle: which one would you click first?', opts: [pWater('A'), pWater('B'), pWater('C'), pWater('D')], caps: ['Free shipping bar', '-25% badge', 'Best Seller tag', 'Plain listing'], base: [31, 37, 24, 8], tags: ['Catches My Eye', 'Good Value', 'Builds Trust'],
      w: 'The visible discount badge gets the most clicks, because it makes the value instantly clear.', l: 'Shipping and best-seller labels still help, but the plain listing is hardly noticed.', tip: 'Keep the badge text under three words and place it in the top corner.' },
    { id: 'm6', ind: 'Travel Social Ad', q: 'Same travel brand, two social ads: which one makes you want to book?', opts: [pWander('A'), pWander('B')], caps: ['Sunset beach, from $39', 'Airplane window, explore'], base: [62, 38], tags: ['Makes Me Dream', 'Clear Offer', 'Eye-Catching'],
      w: 'A real destination with a clear price makes the trip feel both desirable and affordable.', l: 'The airplane-window ad is lovely but does not show where you would go or what it costs.', tip: 'Lead with a destination photo and put the lowest price in a badge.' },
    { id: 'm7', ind: 'Burger Display Ad', q: 'Same burger chain, three ads: which one makes you hungry enough to order?', req: true, opts: [pBrava('A'), pBrava('B'), pBrava('C')], caps: ['Red, product hero', 'Yellow, 2 for $9', 'Dark, emotional'], base: [35, 47, 18], tags: ['Makes Me Hungry', 'Clear Offer', 'Eye-Catching'],
      w: 'A bold price offer on a bright background is read in under a second.', l: 'The dark emotional ad looks premium but is the weakest at driving orders.', tip: 'Run the price ad at lunch and the product-hero ad in the evening.' },
    { id: 'm8', ind: 'YouTube Thumbnail Test', q: 'Same video, two thumbnails: which makes you more likely to click?', opts: [pThumb2('A'), pThumb2('B')], caps: ['Big $30 number, bowls', 'Smiling face, beginners'], base: [57, 43], tags: ['Makes Me Curious', 'Clear Topic', 'Eye-Catching'],
      w: 'A specific number promises a clear result, and numbers earn clicks.', l: 'The friendly face is warm but the topic is less concrete.', tip: 'Use one big number and no more than four words of text.' },
    { id: 'm9', ind: 'Racing Game Icon', q: 'Same racing game, three store icons: which one makes you most want to download it?', opts: [pRace('sunset'), pRace('neon'), pRace('day')], caps: ['Sunset road', 'Neon grid', 'Sunny day track'], base: [29, 51, 20], tags: ['Looks Fun', 'Stands Out', 'Clear Genre'],
      w: 'The neon grid says speed and arcade fun, and the contrast pops on a store page.', l: 'The sunset and daylight versions are pleasant but feel more casual.', tip: 'Keep the car identical and test only the background and color glow.' },
    { id: 'm10', ind: 'Store Screenshot Test', q: 'Same RPG, four screenshots: which one makes you most want to download it?', opts: [pScreens2('a'), pScreens2('b'), pScreens2('c'), pScreens2('d')], caps: ['Slay Giant Bosses', 'Craft Epic Gear', 'Join A Guild', 'New Events Weekly'], base: [46, 22, 19, 13], tags: ['Looks Fun', 'Shows The Gameplay', 'Makes Me Curious'],
      w: 'Big boss fights are the thrill players expect from an RPG, so they lead with the strongest promise.', l: 'Crafting, guilds and events matter after players are hooked, not before.', tip: 'Put the boss-fight screenshot first and events last.' },
    { id: 'm11', ind: 'Space Game Art Style', q: 'Which visual style would you prefer for a mobile space shooter?', opts: [pSpace('real'), pSpace('neon'), pSpace('cartoon')], caps: ['Realistic dark space', 'Neon outline', 'Bright cartoon'], base: [24, 52, 24], tags: ['Fits The Genre', 'Easy To Read', 'More Appealing'],
      w: 'Neon outlines are readable on small screens and give the game a clear identity.', l: 'Realistic space is moody but dark and busy, and the cartoon look suits casual players more.', tip: 'Go neon for the listing and test cartoon as an ad variant for casual players.' }
  ];
  /* coins rotate every day: each category pays 10, 15 or 20 per vote (plus 5 per test for finishing); a live brand test pays 200 to 300 */
  const votePts = k => [15, 20, 10][(dayIdx() + ['logo', 'shop', 'ads', 'game', 'slogan'].indexOf(k)) % 3];
  const CPD = 2000; /* Coins per US dollar: 20,000 Coins = $10 */
function toUsd(c) { return '$' + (c / CPD).toFixed(2); }
function invLabel(x) { const c = invEst(x); return toUsd(c) + ' (' + fmt(c) + ' Coins)'; }
function coinChip() { const c = user.data.coins; if (lvlIdx() < 1) return '🪙 ' + fmt(c) + ' Coins'; return (user.data.showUsd ? '💵 ' + toUsd(c) : '🪙 ' + fmt(c) + ' Coins') + ' ⇄'; }
function brandPts() { const b = brandTests().slice(-1)[0]; if (b && b.plan !== 'paid') return 75; return b ? 200 + ((String(b.brand).length + String(b.q).length) % 5) * 25 : 200; }
  const catN = k => duelRounds(k).filter(r => !r.check).length, catBonus = k => 5 * catN(k), catUp = k => catN(k) * (votePts(k) + 5);
  /* which tests each category shows on which day (day set = days since registration, rotating through 3 sets) */
  /* ---------- landing page tests (inside the Ads category): browser-window mockups, fictional brands ---------- */
  const pLand = o => {
    const g = pG(o.c1, o.c2, 'd'), sh = pS(), nav = '<rect x="6" y="22" width="108" height="14" fill="#fff"/>' + pT(13, 31.5, 6, 800, '#111827', o.brand, 'start') + '<rect x="78" y="28" width="9" height="2.4" rx="1.2" fill="#cbd5e1"/><rect x="90" y="28" width="9" height="2.4" rx="1.2" fill="#cbd5e1"/><rect x="102" y="26.5" width="9" height="5.5" rx="2.7" fill="' + o.c1 + '"/>';
    let page = '';
    if (o.lay === 'text') page = pT(13, 52, 7.4, 800, '#111827', o.h1, 'start') + pT(13, 61, 7.4, 800, o.c1, o.h2, 'start') + pT(13, 70, 5.2, 500, '#64748b', o.sub, 'start') + pBtn(13, 78, 44, 12, o.c1, o.cta, '#fff', 5.8) + '<rect x="72" y="42" width="36" height="62" rx="7" fill="' + g.u + '"/><circle cx="90" cy="64" r="10" fill="#fff" opacity=".85"/><rect x="77" y="82" width="26" height="4" rx="2" fill="#fff" opacity=".7"/><rect x="78" y="90" width="18" height="4" rx="2" fill="#fff" opacity=".5"/>';
    else if (o.lay === 'hero') page = '<rect x="6" y="36" width="108" height="46" fill="' + g.u + '"/>' + pT(60, 53, 8.6, 800, '#fff', o.h1) + pT(60, 62, 8.6, 800, '#fde68a', o.h2) + pBtn(40, 68, 40, 11, '#fff', o.cta, o.c1, 5.8) + '<rect x="14" y="88" width="28" height="18" rx="3" fill="#e2e8f0"/><rect x="46" y="88" width="28" height="18" rx="3" fill="#e2e8f0"/><rect x="78" y="88" width="28" height="18" rx="3" fill="#e2e8f0"/>' + pT(28, 99, 4.6, 700, '#475569', o.f1) + pT(60, 99, 4.6, 700, '#475569', o.f2) + pT(92, 99, 4.6, 700, '#475569', o.f3);
    else if (o.lay === 'form') page = pT(60, 51, 8.4, 800, '#111827', o.h1) + pT(60, 60, 8.4, 800, o.c1, o.h2) + pT(60, 69, 5.2, 500, '#64748b', o.sub) + '<rect x="16" y="76" width="58" height="12" rx="6" fill="#fff" stroke="#cbd5e1"/>' + pT(23, 83.6, 5, 500, '#94a3b8', 'Your email', 'start') + pBtn(76, 76, 28, 12, o.c1, o.cta, '#fff', 5.2) + pT(60, 102, 5.2, 700, '#f59e0b', '★★★★★') + pT(60, 108, 4.6, 600, '#64748b', o.proof);
    else page = pT(13, 50, 8, 800, '#111827', o.h1, 'start') + pT(13, 59, 8, 800, o.c1, o.h2, 'start') + pT(13, 70, 5.4, 600, '#334155', '✓ ' + o.f1, 'start') + pT(13, 78, 5.4, 600, '#334155', '✓ ' + o.f2, 'start') + pT(13, 86, 5.4, 600, '#334155', '✓ ' + o.f3, 'start') + pBtn(13, 93, 44, 12, o.c1, o.cta, '#fff', 5.8) + '<rect x="74" y="46" width="34" height="50" rx="6" fill="#fff" filter="' + sh.u + '" stroke="#e2e8f0"/>' + pT(91, 59, 5.6, 700, '#f59e0b', '★★★★★') + pT(91, 70, 4.6, 600, '#475569', o.q1) + pT(91, 77, 4.6, 600, '#475569', o.q2) + '<circle cx="91" cy="87" r="4.5" fill="' + o.c1 + '"/>' + pT(91, 98, 4.2, 700, '#64748b', o.q3);
    return pSvg(g.d + sh.d, pBg('#cbd5e1') + '<rect x="6" y="10" width="108" height="102" rx="6" fill="#fff" filter="' + sh.u + '"/><path d="M6 16a6 6 0 0 1 6-6h96a6 6 0 0 1 6 6v6H6z" fill="#e2e8f0"/><circle cx="12" cy="16" r="1.6" fill="#f87171"/><circle cx="17" cy="16" r="1.6" fill="#fbbf24"/><circle cx="22" cy="16" r="1.6" fill="#4ade80"/><rect x="30" y="12.5" width="64" height="7" rx="3.5" fill="#fff"/>' + pT(62, 17.6, 4.6, 600, '#64748b', o.url) + nav + page);
  };
  const LAND = () => [
    { id: 'p1', ind: 'Landing Page Test', q: 'Same fitness app, two landing pages: which one would make you sign up?', req: true,
      opts: [pLand({ brand: 'Fitly', url: 'fitly.app', c1: '#16a34a', c2: '#065f46', lay: 'text', h1: 'Get fit in', h2: '10 minutes a day', sub: 'Workouts that fit', cta: 'Start free' }), pLand({ brand: 'Fitly', url: 'fitly.app', c1: '#16a34a', c2: '#065f46', lay: 'hero', h1: 'Your 30-day', h2: 'fitness challenge', cta: 'Join free', f1: 'Plans', f2: 'Coaches', f3: 'Progress' })],
      caps: ['Headline left, app image right', 'Big hero banner, three features'], base: [44, 56], tags: ['Clear Offer', 'Looks Trustworthy', 'Makes Me Curious'],
      w: 'The full-width hero with a concrete 30-day challenge tells visitors what they get in one glance.', l: 'The split layout is tidy, but the promise is vaguer and the image does not explain the product.', tip: 'Put one clear promise and one button above the fold, and test the headline before the layout.' },
    { id: 'p2', ind: 'Landing Page Test', q: 'Same coffee subscription, three landing pages: which one would you stay on?', opts: [pLand({ brand: 'Brewly', url: 'brewly.co', c1: '#b45309', c2: '#78350f', lay: 'form', h1: 'Fresh coffee,', h2: 'at your door', sub: 'Join 12,000 coffee lovers', cta: 'Join', proof: '4.8 from 12k reviews' }), pLand({ brand: 'Brewly', url: 'brewly.co', c1: '#b45309', c2: '#78350f', lay: 'proof', h1: 'Great coffee', h2: 'every week', f1: 'Free delivery', f2: 'Skip anytime', f3: 'Roasted this week', cta: 'Get started', q1: 'Best coffee', q2: 'I have had', q3: 'Anna' }), pLand({ brand: 'Brewly', url: 'brewly.co', c1: '#b45309', c2: '#78350f', lay: 'text', h1: 'Small batch,', h2: 'big mornings', sub: 'Roasted weekly', cta: 'Shop now' })],
      caps: ['Email sign-up, reviews', 'Benefits and a customer quote', 'Headline and product image'], base: [26, 52, 22], tags: ['Looks Trustworthy', 'Clear Offer', 'Easy To Understand'],
      w: 'Concrete benefits plus a real customer quote build trust before asking for anything.', l: 'An email box with no explanation asks too much too early.', tip: 'Add social proof near the main button and list two or three clear benefits.' },
    { id: 'p3', ind: 'Landing Page Test', q: 'Same plant delivery brand, two landing pages: which makes you want to order?', opts: [pLand({ brand: 'Plantly', url: 'plantly.shop', c1: '#15803d', c2: '#14532d', lay: 'hero', h1: 'Plants that', h2: 'thrive at home', cta: 'Shop plants', f1: 'Easy care', f2: 'Free pot', f3: '30-day promise' }), pLand({ brand: 'Plantly', url: 'plantly.shop', c1: '#15803d', c2: '#14532d', lay: 'proof', h1: 'Easy plants,', h2: 'delivered', f1: 'Beginner friendly', f2: 'Arrives healthy', f3: '30-day promise', cta: 'Order now', q1: 'Arrived', q2: 'perfect!', q3: 'Tom' })],
      caps: ['Hero banner, three features', 'Benefits list and a review'], base: [41, 59], tags: ['Looks Trustworthy', 'Clear Offer', 'Eye-Catching'],
      w: 'Naming the guarantee and showing a real review lowers the fear of ordering plants online.', l: 'The hero looks great but gives less proof that the plants arrive healthy.', tip: 'For first-time buyers, put the guarantee next to the main button.' }
  ];  const DAYSETS = {
    logo: [['l1', 'l1b', 'check'], ['n1', 'n2', 'l1', 'check'], ['m1', 'm2', 'check']],
    shop: [['l3', 'l9', 'l7'], ['n3', 'n4', 'n5', 'm4'], ['m3', 'm4', 'm5']],
    ads: [['l2', 'p1', 'y1'], ['n6', 'n7', 'p2', 'n8'], ['m6', 'm7', 'p3', 'm8']],
    game: [['l5', 'l8', 'l6'], ['n9', 'n10', 'n11', 'l6'], ['m9', 'm10', 'm11']]
  };
  const daySet = () => dayIdx() % 3;
  const labIds = k => DAYSETS[k][daySet()];
  /* ---------- Day-set 1 visuals: same tests and captions as before, redrawn in the pro style ---------- */
  const pBackpack = (x, y, s, c, d) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><ellipse cx="0" cy="31" rx="26" ry="3.6" fill="#000" opacity=".14"/><path d="M-9-27q0-8 9-8t9 8" fill="none" stroke="' + d + '" stroke-width="3.4"/><path d="M-22-12q0-17 22-17t22 17v38q0 6-6 6h-32q-6 0-6-6z" fill="' + c + '"/><path d="M-22-12q0-17 22-17t22 17v6q-22 8-44 0z" fill="#fff" opacity=".14"/><rect x="-14" y="2" width="28" height="20" rx="6" fill="' + d + '"/><path d="M-14 8h28" stroke="#fff" stroke-opacity=".5" stroke-width="1.2"/><circle cx="0" cy="8" r="1.7" fill="#fff"/><path d="M-26-4v22q0 4 3 4v-24q-3 0-3 0zM26-4v22q0 4-3 4v-24q3 0 3 0z" fill="' + d + '"/></g>';
  const pBpShot = st => {
    let art = '', defs = '';
    if (st === 'studio') { const g = pG('#ffffff', '#e5e7eb'); defs = g.d; art = '<rect x="8" y="8" width="104" height="64" rx="8" fill="' + g.u + '"/>' + pBackpack(60, 38, 1, '#16a34a', '#14532d'); }
    else if (st === 'life') { const g = pG('#7dd3fc', '#e0f2fe'); defs = g.d; art = '<rect x="8" y="8" width="104" height="64" rx="8" fill="' + g.u + '"/><circle cx="94" cy="24" r="8" fill="#fde047"/><path d="M8 62l26-30 18 20 20-26 40 36v10a8 8 0 01-8 8H16a8 8 0 01-8-8z" fill="#15803d"/><path d="M8 66q40-12 104 0v6a8 8 0 01-8 8H16a8 8 0 01-8-8z" fill="#a16207" opacity=".85"/>' + pBackpack(60, 46, .72, '#16a34a', '#14532d'); }
    else if (st === 'info') art = '<rect x="8" y="8" width="104" height="64" rx="8" fill="#f1f5f9"/>' + pBackpack(48, 40, .88, '#16a34a', '#14532d') + '<path d="M60 22l22-8M62 40h20M60 56l22 8" stroke="#94a3b8" stroke-width="1.2"/><circle cx="60" cy="22" r="1.8" fill="#16a34a"/><circle cx="62" cy="40" r="1.8" fill="#16a34a"/><circle cx="60" cy="56" r="1.8" fill="#16a34a"/>' + pT(84, 16, 6.2, 800, '#0f172a', '25 L', 'start') + pT(84, 42, 6.2, 800, '#0f172a', 'Dry', 'start') + pT(84, 68, 6.2, 800, '#0f172a', '0.8 kg', 'start');
    else art = '<rect x="8" y="8" width="104" height="64" rx="8" fill="#fff" stroke="#f1f5f9"/>' + pBackpack(60, 32, .72, '#16a34a', '#14532d') + [['#16a34a', 33], ['#2563eb', 51], ['#f59e0b', 69], ['#7c3aed', 87]].map(c => '<circle cx="' + c[1] + '" cy="62" r="4.6" fill="' + c[0] + '"/>').join('');
    return pCard(art, 'Trail Pack 25L', '$49', '★★★★★ 4.7', defs);
  };
  const pBpList = (c, d, stars, tag, nm) => pCard('<rect x="8" y="8" width="104" height="64" rx="8" fill="#f1f5f9"/>' + pBackpack(60, 40, .88, c, d) + (tag === 'BEST SELLER' ? '<path d="M8 8h56l-9 12H8z" fill="#dc2626"/>' + pT(30, 18, 5.6, 900, '#fff', 'BEST SELLER') : tag ? '<circle cx="94" cy="26" r="13" fill="#dc2626"/>' + pT(94, 30, 10, 900, '#fff', tag) : ''), 'Trail Pack 25L', '$49', stars);
  const pPetBag = (c1, c2, flav, ic) => { const g = pG(c1, c2), sd = pS(); return pSvg(g.d + sd.d, pBg('#f1f5f9') + '<ellipse cx="60" cy="110" rx="32" ry="3.6" fill="#000" opacity=".14"/><g filter="' + sd.u + '"><path d="M30 14h60l4 94H26z" fill="' + g.u + '"/><path d="M30 14h60l1 8H29z" fill="#000" opacity=".2"/><path d="M26 108l4-94h6l-4 94z" fill="#fff" opacity=".14"/></g><rect x="38" y="30" width="44" height="32" rx="6" fill="#fff" opacity=".95"/>' + ic + pT(60, 78, 12, 900, '#fff', 'BARKO', 'middle', 1) + pT(60, 90, 6.4, 800, '#fff', flav, 'middle', .4) + pT(60, 102, 4.8, 700, '#fff', 'ADULT DOG FOOD', 'middle', .8)); };
  /* ---- day-set 1 test visuals by test id ---- */
  const PRO0 = {
    l1: () => { const g = pG('#0b1226', '#1e3a8a', 'd'), s = pG('#60a5fa', '#2563eb'), t = pG('#ccfbf1', '#f0fdfa'), c = pG('#14b8a6', '#0f766e'); return [pSvg(g.d + s.d, pBg(g.u) + '<path d="M60 12l30 11v24c0 20-13 32-30 40C43 79 30 67 30 47V23z" fill="' + s.u + '"/><path d="M60 12l30 11v24c0 20-13 32-30 40z" fill="#000" opacity=".12"/><path d="M47 40h26L47 62h26" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>' + pT(60, 100, 15, 900, '#fff', 'ZORVO', 'middle', 3) + pT(60, 111, 5.2, 700, '#93c5fd', 'SECURE BANKING', 'middle', 1.4)), pSvg(t.d + c.d, pBg(t.u) + '<circle cx="60" cy="46" r="31" fill="' + c.u + '"/><path d="M34 48h14l7-16 11 32 7-16h13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' + pT(60, 100, 18, 800, '#134e4a', 'zorvo', 'middle', .5) + pT(60, 111, 5.2, 700, '#0d9488', 'MONEY, SIMPLIFIED', 'middle', 1.2))]; },
    l1b: () => { const g = pG('#3b2314', '#1c0f08'), f = pG('#fbbf24', '#f97316'), c = pG('#fef3c7', '#fde68a'), b = pG('#92400e', '#451a03'); return [pSvg(g.d + f.d, pBg(g.u) + '<circle cx="60" cy="46" r="32" fill="' + f.u + '"/><path d="M60 22c9 12 15 17 15 28a15 15 0 01-30 0c0-6 4-11 8-15 0 6 3 9 7 9 0-9-2-15 0-22z" fill="#7c2d12"/><path d="M60 40c4 6 7 8 7 13a7 7 0 01-14 0c0-3 2-5 4-7 0 3 1 4 3 4z" fill="#fde68a"/>' + pT(60, 100, 12.5, 900, '#fde68a', 'EMBER ROAST', 'middle', 1.4) + pT(60, 111, 5, 700, '#d6a96b', 'SPECIALTY COFFEE', 'middle', 1.6)), pSvg(c.d + b.d, pBg(c.u) + '<ellipse cx="60" cy="46" rx="25" ry="34" transform="rotate(25 60 46)" fill="' + b.u + '"/><path d="M50 20q26 24 6 54" stroke="#fef3c7" stroke-width="4.5" fill="none" stroke-linecap="round"/>' + pT(60, 100, 14, 400, '#78350f', 'Ember Roast', 'middle', .6, 'Georgia,serif') + pT(60, 111, 5, 700, '#b45309', 'SMALL BATCH · EST. 2014', 'middle', 1.2))]; },
    l2: () => { const o = pG('#fb923c', '#e11d48', 'd'), b = pG('#0ea5e9', '#1d4ed8', 'd'); return [pSvg(o.d, pBg(o.u) + pT(10, 19, 7, 800, '#fff', 'NOVA SHOP', 'start', 1) + pT(10, 54, 25, 900, '#fff', '20%', 'start', -1) + pT(10, 68, 12, 900, '#fde047', 'OFF', 'start') + pT(10, 80, 7, 700, '#ffe4e6', 'your first order', 'start') + pBtn(10, 90, 52, 17, '#fff', 'Shop now', '#be123c', 7) + '<g transform="translate(8 0)"><rect x="70" y="36" width="38" height="34" rx="4" fill="#fde047"/><rect x="70" y="30" width="38" height="10" rx="3" fill="#facc15"/><rect x="86" y="30" width="6" height="40" fill="#e11d48"/><path d="M89 30c-10-10-18-2-8 0zM89 30c10-10 18-2 8 0z" fill="#e11d48"/></g>'), pSvg(b.d, pBg(b.u) + pT(10, 19, 7, 800, '#fff', 'NOVA SHOP', 'start', 1) + pT(10, 46, 11.5, 900, '#fff', 'FREE', 'start') + pT(10, 60, 11.5, 900, '#fde047', 'EXPRESS', 'start') + pT(10, 73, 11.5, 900, '#fff', 'DELIVERY', 'start') + pBtn(10, 90, 52, 17, '#fff', 'Order today', '#1d4ed8', 6.4) + '<g transform="translate(30 30) scale(.68)"><path d="M66 82h30l8 -12h8v22H66z" fill="#fff"/><path d="M96 70l8 12h-8z" fill="#bfdbfe"/><circle cx="76" cy="94" r="5" fill="#0f172a" stroke="#fff" stroke-width="1.6"/><circle cx="102" cy="94" r="5" fill="#0f172a" stroke="#fff" stroke-width="1.6"/><path d="M62 62h10M58 70h12M62 78h8" stroke="#bae6fd" stroke-width="2" stroke-linecap="round"/></g>')]; },
    d1: () => { const d = pG('#1c1917', '#44270f'), p = pG('#fed7aa', '#fdba74'), o = pG('#fb923c', '#ea580c', 'd'); const cup = (x, y, s) => '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-16 0h32l-4 26q-1 4-5 4h-14q-4 0-5-4z" fill="#fff"/><path d="M-15 8h30l-1.4 9h-27.2z" fill="#92400e"/><path d="M16 5q9 1 8 8t-9 8" fill="none" stroke="#fff" stroke-width="3.2"/><path d="M-6-4q-3-6 0-10M3-4q-3-6 0-10" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7"/></g>'; return [pSvg(d.d, pBg(d.u) + pT(60, 22, 6.5, 800, '#fbbf24', 'EMBER ROAST', 'middle', 1.4) + pT(60, 42, 12.5, 900, '#fff', 'Wake up to') + pT(60, 56, 12.5, 900, '#fbbf24', 'better.') + cup(60, 68, 1) + pBtn(36, 98, 48, 15, '#fbbf24', 'Shop now', '#1c1917', 6.6)), pSvg(p.d, pBg(p.u) + pT(10, 17, 7, 800, '#7c2d12', 'EMBER ROAST', 'start', 1) + '<path d="M44 26h32l4 78H40z" fill="#78350f"/><path d="M44 26h32l1 8H43z" fill="#000" opacity=".25"/><rect x="48" y="52" width="24" height="26" rx="3" fill="#fef3c7"/>' + pT(60, 62, 6.5, 900, '#78350f', 'EMBER') + pT(60, 71, 6.5, 900, '#ea580c', 'ROAST') + '<circle cx="97" cy="32" r="14" fill="#dc2626"/>' + pT(97, 37, 12, 900, '#fff', '-25%') + pBtn(70, 92, 40, 15, '#7c2d12', 'Buy now', '#fff', 6.4)), pSvg(o.d, pBg(o.u) + '<path d="M0 110l120-60V120H0z" fill="#000" opacity=".08"/>' + pT(60, 20, 7, 800, '#fff', 'EMBER ROAST', 'middle', 1.4) + pT(60, 42, 12, 900, '#fff', 'FREE') + pT(60, 56, 12, 900, '#fff', 'DELIVERY') + pT(60, 67, 6.4, 700, '#ffedd5', 'on your first order') + '<path d="M26 92h30l6-9h9v17H26z" fill="#fff"/><circle cx="36" cy="102" r="4.4" fill="#1c1917"/><circle cx="58" cy="102" r="4.4" fill="#1c1917"/>' + pBtn(66, 86, 44, 15, '#fff', 'Claim offer', '#c2410c', 6.2))]; },
    y1: () => { const a = pG('#78350f', '#451a03', 'd'), b = pG('#b45309', '#7c2d12', 'd'); return [pSvg(a.d, pBg('#0f172a') + '<rect x="6" y="22" width="108" height="76" rx="6" fill="' + a.u + '"/>' + pFace(86, 60, 17, 'smile') + pT(12, 46, 8.5, 800, '#fff', 'How to roast', 'start') + pT(12, 58, 8.5, 800, '#fff', 'coffee at home', 'start') + pTime('8:21')), pSvg(b.d, pBg('#0f172a') + '<rect x="6" y="22" width="108" height="76" rx="6" fill="' + b.u + '"/>' + pFace(86, 58, 20, 'wow') + pT(12, 46, 16, 900, '#fde047', 'PRO', 'start') + pT(12, 62, 16, 900, '#fff', 'TIPS', 'start') + pT(12, 76, 7.5, 800, '#fde68a', 'like a barista', 'start') + pTime('8:21'))]; },
    l3: () => ['studio', 'life', 'info', 'colors'].map(pBpShot),
    l7: () => [pBpList('#16a34a', '#14532d', '★★★★★ 4.7', 'BEST SELLER'), pBpList('#f97316', '#9a3412', '★★★★☆ 4.5', ''), pBpList('#2563eb', '#1e3a8a', '★★★★★ 4.8', ''), pBpList('#334155', '#0f172a', '★★★★☆ 4.4', '-20%')],
    l9: () => [pPetBag('#3b82f6', '#1e3a8a', 'with Chicken', '<path d="M50 52q-4-12 4-16t14 2q6 4 2 12l-4 4z" fill="#f59e0b"/><circle cx="64" cy="40" r="1.6" fill="#1e3a8a"/><path d="M69 42l6 2-5 2z" fill="#ef4444"/>'), pPetBag('#ec4899', '#831843', 'with Salmon', '<path d="M46 46q12-12 28-4l6-5v18l-6-5q-16 8-28-4z" fill="#fb923c"/><circle cx="52" cy="44" r="1.5" fill="#831843"/>')],
    l5: () => { const hero = (c1, c2, mood) => { const g = pR(c1, c2), m = pG('#e2e8f0', '#94a3b8'); let rays = ''; if (mood === 'rays') for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; rays += '<path d="M60 64L' + (60 + Math.cos(a) * 90).toFixed(1) + ' ' + (64 + Math.sin(a) * 90).toFixed(1) + 'L' + (60 + Math.cos(a + .2) * 90).toFixed(1) + ' ' + (64 + Math.sin(a + .2) * 90).toFixed(1) + 'z" fill="#fff" opacity=".2"/>'; } const face = mood === 'angry' ? '<path d="M45 70l11 4M75 70l-11 4" stroke="#1f2937" stroke-width="3" stroke-linecap="round"/><circle cx="51" cy="77" r="2.4" fill="#1f2937"/><circle cx="69" cy="77" r="2.4" fill="#1f2937"/><path d="M52 90q8-5 16 0" stroke="#7f1d1d" stroke-width="2.4" fill="none" stroke-linecap="round"/>' : mood === 'rays' ? '<circle cx="51" cy="76" r="3.4" fill="#fff"/><circle cx="69" cy="76" r="3.4" fill="#fff"/><circle cx="51" cy="76.5" r="1.8" fill="#1f2937"/><circle cx="69" cy="76.5" r="1.8" fill="#1f2937"/><path d="M50 86q10 8 20 0" stroke="#7f1d1d" stroke-width="2.4" fill="none" stroke-linecap="round"/>' : '<path d="M46 76q5-3 10 0M64 76q5-3 10 0" stroke="#1f2937" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M52 88q8 4 16 0" stroke="#7f1d1d" stroke-width="2.4" fill="none" stroke-linecap="round"/>'; return pSvg(g.d + m.d, '<rect width="120" height="120" rx="22" fill="' + g.u + '"/>' + rays + '<path d="M14 120q4-28 46-28t46 28z" fill="#475569"/><path d="M14 120q4-28 46-28" fill="none" stroke="#fbbf24" stroke-width="2.4"/><rect x="44" y="64" width="32" height="34" rx="13" fill="#fcd9b6"/><path d="M38 70V58a22 22 0 0144 0v12h-8V62H46v8z" fill="' + m.u + '"/><path d="M60 30q-8-12 8-18-2 9 5 15z" fill="#ef4444"/><path d="M60 36v22" stroke="#64748b" stroke-width="2"/>' + face + '<path d="M0 0h120v40q-60 14-120 0z" fill="#fff" opacity=".08"/>'); }; return [hero('#8b5cf6', '#2e1065', 'calm'), hero('#ef4444', '#450a0a', 'angry'), hero('#22d3ee', '#0e7490', 'rays')]; },
    l8: () => [
      pPhone('#365314', '#14532d', 'Skill Combos', 'Clear The Screen', '<path d="M60 100L40 56M60 100L80 60M60 100V50" stroke="#bef264" stroke-width="3" stroke-linecap="round"/><circle cx="40" cy="54" r="5" fill="#fff"/><circle cx="80" cy="58" r="5" fill="#fff"/><circle cx="60" cy="48" r="5" fill="#fff"/><path d="M36 70l8-4M76 74l8-4" stroke="#fde047" stroke-width="2"/>'),
      pPhone('#581c87', '#1e1b4b', 'Stronger', 'Than Your Foes', '<circle cx="60" cy="72" r="14" fill="#f97316"/><circle cx="60" cy="72" r="22" fill="#f97316" opacity=".25"/><circle cx="44" cy="96" r="6" fill="#fde047"/><circle cx="76" cy="96" r="6" fill="#fde047"/><circle cx="60" cy="54" r="5" fill="#ef4444"/>'),
      pPhone('#713f12', '#451a03', 'Every Choice', 'Is A Surprise', '<rect x="38" y="50" width="20" height="32" rx="4" fill="#fbbf24"/><rect x="62" y="50" width="20" height="32" rx="4" fill="#fbbf24"/><circle cx="48" cy="66" r="4.6" fill="#7c2d12"/><circle cx="72" cy="66" r="4.6" fill="#7c2d12"/><rect x="40" y="92" width="40" height="8" rx="4" fill="#fde047"/>'),
      pPhone('#7f1d1d', '#431407', 'Epic VFX', 'Smooth Controls', '<path d="M42 102q22-22 38-8t-12-34q-24-16 6-28" stroke="#fb923c" stroke-width="4.4" fill="none" stroke-linecap="round"/><circle cx="74" cy="42" r="6" fill="#fde047"/><circle cx="74" cy="42" r="11" fill="#fde047" opacity=".3"/>')],
    l6: () => { const d = pG('#0b1220', '#1f2937'), c = pG('#7dd3fc', '#bae6fd'), h = pG('#86efac', '#16a34a'); return [pSvg(d.d, pBg(d.u) + '<circle cx="92" cy="26" r="11" fill="#9ca3af" opacity=".45"/><path d="M0 88L20 58l14 16 18-34 18 32 16-20 34 36v32H0z" fill="#374151"/><path d="M0 88L20 58l14 16 18-34 18 32z" fill="#4b5563" opacity=".7"/><path d="M0 100h120v20H0z" fill="#111827"/><rect x="26" y="78" width="3" height="24" fill="#6b7280"/><path d="M29 78l16 5-16 5z" fill="#b91c1c"/><path d="M0 70q30-14 60 0t60 0" stroke="#4b5563" stroke-width="3" fill="none" opacity=".6"/>'), pSvg(c.d + h.d, pBg(c.u) + '<circle cx="94" cy="26" r="12" fill="#fde047"/><circle cx="94" cy="26" r="19" fill="#fde047" opacity=".3"/><ellipse cx="30" cy="30" rx="16" ry="6" fill="#fff"/><ellipse cx="44" cy="26" rx="11" ry="5" fill="#fff"/><path d="M0 92q30-30 60-6t60-16v50H0z" fill="' + h.u + '"/><rect x="48" y="62" width="26" height="26" rx="4" fill="#f9a8d4"/><path d="M44 64l17-16 17 16z" fill="#ef4444"/><rect x="56" y="74" width="9" height="14" rx="2" fill="#92400e"/>'), pSvg('', pBg('#f5f0e6') + '<ellipse cx="60" cy="60" rx="48" ry="34" fill="none" stroke="#d6cbb0" stroke-width="2"/><ellipse cx="60" cy="60" rx="32" ry="22" fill="none" stroke="#d6cbb0" stroke-width="2"/><ellipse cx="60" cy="60" rx="15" ry="10" fill="none" stroke="#c4b79a" stroke-width="2"/><path d="M22 84C40 70 48 78 62 62S92 52 100 38" fill="none" stroke="#92400e" stroke-width="2" stroke-dasharray="4 4"/><circle cx="22" cy="84" r="4" fill="#92400e"/><circle cx="100" cy="38" r="4" fill="#b91c1c"/>')]; }
  };
  /* ---------- Realistic frames: the same art shown inside an app-store card, a social feed post or a product mockup ---------- */
  const FR = {
    l5: ['app', 'Hero Quest', 'Strategy · RPG', '4.7'], n9: ['app', 'Gem Rush', 'Puzzle · Casual', '4.6'], m9: ['app', 'Turbo Drift', 'Racing · Arcade', '4.5'],
    l2: ['feed', 'Nova Shop', 'novashop.com', 'Shop Now →'], d1: ['feed', 'Ember Roast', 'emberroast.com', 'Shop Now →'], n6: ['feed', 'PulseFit', 'pulsefit.app', 'Join Now →'],
    n7: ['feed', 'Nordic Sleep', 'nordicsleep.com', 'Shop Now →'], m6: ['feed', 'Wanderly', 'wanderly.com', 'Book Now →'], m7: ['feed', 'Brava Burgers', 'bravaburgers.com', 'Order Now →'],
    l1: ['card'], l1b: ['pouch'], n1: ['box'], n2: ['can'], m1: ['appicon', 'Wanderly'], m2: ['pizza']
  };
  const FR_COL = ['#2563eb', '#db2777', '#16a34a', '#ea580c', '#7c3aed', '#0891b2'];
  function frameOpt(id, svg) {
    const f = FR[id]; if (!f) return svg;
    if (f[0] === 'app') return '<div class="fr-app">' + svg + '<div class="fr-t"><b>' + f[1] + '</b><span>' + f[2] + '</span><em>' + f[3] + ' ★ · 1M+</em><i>Install</i></div></div>';
    if (f[0] === 'feed') return '<div class="fr-feed"><div class="fr-h"><span class="fr-av" style="background:' + FR_COL[(f[1].length * 3) % 6] + '">' + f[1][0] + '</span><div><b>' + f[1] + '</b><small>Sample ad · 🌐</small></div></div>' + svg + '<div class="fr-f"><span>' + f[2] + '</span><i>' + f[3] + '</i></div></div>';
    if (f[0] === 'card') return '<div class="mk-card"><div class="mk-logo">' + svg + '</div><div class="mk-chip"></div><div class="mk-num">•••• •••• •••• 4821</div><div class="mk-sub">DEBIT</div></div>';
    if (f[0] === 'pouch') return '<div class="mk-pouch"><div class="mk-zip"></div><div class="mk-lab">' + svg + '</div></div>';
    if (f[0] === 'box') return '<div class="mk-box"><div class="mk-lid"></div><div class="mk-front">' + svg + '</div></div>';
    if (f[0] === 'can') return '<div class="mk-can"><div class="mk-lab">' + svg + '</div><div class="mk-shine"></div></div>';
    if (f[0] === 'appicon') return '<div class="mk-phone"><div class="mk-grid"><i></i><i></i><i></i><div class="mk-ic">' + svg + '<small>' + f[1] + '</small></div><i></i><i></i></div></div>';
    return '<div class="mk-pizza"><div class="mk-plid">' + svg + '</div></div>';
  }
  const SLOGANS_X = [
    [{ id: 's4', ind: 'Business Name Test', q: 'Which business name do you prefer for a vegan bakery?', opts: [TXT('Green Crumb', ''), TXT('Oat & Honey', ''), TXT('Rise Bakehouse', '')], base: [22, 28, 50] },
      { id: 's5', ind: 'Domain Name Test', q: 'Which domain name do you prefer for a yoga studio?', opts: [TXT('flow.yoga', ''), TXT('yogaflow.com', ''), TXT('om-studio.net', ''), TXT('stretch.fit', '')], base: [41, 34, 5, 20] },
      { id: 's6', ind: 'Ad Headline Test', q: 'Same running shoe brand: which ad headline would make you click?', opts: [TXT('Stride', 'Run farther, feel lighter.'), TXT('Stride', 'Your fastest mile starts here.'), TXT('Stride', 'Built for the last kilometre.')], base: [28, 47, 25] }],
    [{ id: 's7', ind: 'Business Name Test', q: 'Which business name do you prefer for a dog groomer?', opts: [TXT('Happy Tails Spa', ''), TXT('Pawfect Wash', ''), TXT('The Fluffy Lab', '')], base: [35, 25, 40] },
      { id: 's8', ind: 'Domain Name Test', q: 'Which domain name do you prefer for a language-learning app?', opts: [TXT('lingo.app', ''), TXT('speakeasy.io', ''), TXT('learnfast.com', ''), TXT('tongue.school', '')], base: [46, 24, 18, 12] },
      { id: 's9', ind: 'Ad Headline Test', q: 'Same mattress brand: which ad headline would make you click?', opts: [TXT('Nordic Sleep', 'Sleep better tonight.'), TXT('Nordic Sleep', '100 nights to fall in love.'), TXT('Nordic Sleep', 'The bed you will not want to leave.')], base: [30, 52, 18] }]
  ];
  /* shared result and AI insights panel (simulated, from fixed demo percentages) */
  function labResult(p, k) {
    const idx = 'abcd'.indexOf(k), pc = p.base, win = pc.indexOf(Math.max.apply(null, pc)), mine = idx === win;
    const rows = pc.map((v, i) => '<div class="resrow' + (i === win ? ' win' : '') + (i === idx ? ' me' : '') + '"><span class="rl">' + 'ABCD'[i] + '</span><span class="rb"><i style="width:' + v + '%"></i></span><b>' + v + '%</b>' + (i === win ? '<em>Winner</em>' : '') + '</div>').join('');
    const ins = '<b>' + p.caps[win] + '</b> leads with ' + pc[win] + '%. ' + p.w + ' ' + (mine ? 'You voted with the majority.' : 'Your pick (' + p.caps[idx] + ') is the minority view. ' + p.l) + ' <i>Next step: ' + p.tip + '</i>';
    return '<div class="labres"><div class="reshead"><b>What other voters chose</b><span class="simbadge">Simulated demo data</span></div>' + rows + '<div class="aibox"><div class="aihead">🤖 AI Insights <span class="simbadge">Simulated demo data</span></div><p class="small">' + ins + '</p></div></div>';
  }
  /* three separate Brand Lab sections: design (logo + ad), e-commerce shop test, gaming */
  const LAB_SECTIONS = {
    logo: { name: 'Logos & Brand Identity', ic: '🏷️', sub: '2 logo battles and a quick quality check', ids: ['l1', 'l1b', 'check'], bonus: 10, up: 40 },
    shop: { name: 'E-Commerce & Packaging', ic: '🛒', sub: '3 quick tests: product photo, packaging, search results', ids: ['l3', 'l9', 'l7'], bonus: 20, up: 65 },
    ads: { name: 'Ads, Landing Pages & YouTube', ic: '📣', sub: '3 to 4 quick tests: social ad, display ad, landing page, YouTube thumbnail', ids: ['l2', 'd1', 'y1'], bonus: 20, up: 65 },
    game: { name: 'Game Icons & App Art', ic: '🎮', sub: '3 quick tests: store icon, screenshots, art style', ids: ['l5', 'l8', 'l6'], bonus: 20, up: 65 }
  };
  function isLab(k) { return !!LAB_SECTIONS[k]; }
  const cmtReq = p => !!p.req && lvlIdx() >= 1;
  const CMT_MIN = 15;

  /* ---------- Tasks ---------- */
  function tasksList() {
    const dl = user.data.daily;
    return [
      { id: 'checkin', t: 'Daily check-in', r: '+50', done: dl.checkin, go: null },
      { id: 'logo', t: 'Logos & Brand Identity (' + catN('logo') + ' logo battles)', r: 'up to +' + catUp('logo'), done: dl.logo, go: 'logo' },
      { id: 'shop', t: 'E-Commerce & Packaging (' + catN('shop') + ' tests)', r: 'up to +' + catUp('shop'), done: dl.shop, go: 'shop' },
      { id: 'game', t: 'Game Icons & App Art (' + catN('game') + ' tests)', r: 'up to +' + catUp('game'), done: dl.game, go: 'game' },
      { id: 'slogan', t: 'Names, Domains & Headlines (' + catN('slogan') + ' tests)', r: 'up to +' + catUp('slogan'), done: dl.slogan, go: 'slogan' },
      { id: 'ads', t: 'Ads, Landing Pages & YouTube (' + catN('ads') + ' tests)', r: 'up to +' + catUp('ads'), done: dl.ads, go: 'ads' },
      { id: 'tourn', t: 'Brand Tournament: pick today\'s finalist', r: '+50', x: '(+ bonus when round closes)', done: dl.tourn, go: 'tourn' }
    ];
  }
  /* Daily Chest: check in and finish any 3 of the 5 test categories (the tournament is a separate bonus) */
  const CATS = ['logo', 'shop', 'game', 'slogan', 'ads'], CHEST_CATS = 3;
  function chestN() { const dl = user.data.daily; return (dl.checkin ? 1 : 0) + Math.min(CHEST_CATS, CATS.filter(k => dl[k]).length); }
  const chestReady = () => chestN() >= 1 + CHEST_CATS;
  /* Shown once all daily tasks and the tournament pick are done */
  function doneCard() {
    return '<div class="card hl center"><div style="font-size:40px">🙏</div><h3>Successfully completed for now!</h3><p class="muted">Thank you for voting honestly. There are no new tasks at the moment, but new ones are coming soon. We will notify you by email.</p></div>' + '<div class="card hl"><b>🎟️ Your weekly reward is getting closer</b><p class="muted small" style="margin:4px 0 8px">50 winners share the $500 Weekly Drop. Every Coin you earn this week gets you closer to unlocking entries.</p>' + dropTiers() + qualifyBar() + '</div>';
  }
  /* Active days pay more: the streak multiplier grows, and bonus tasks unlock at streak days 3, 5 and 7 */
  function streakNote() {
    return '<p class="muted small" style="margin:10px 0 0">Check in every day. Each extra day adds +0.1x to all your Coin rewards (max 2.0x). Your streak is ' + user.data.streak + ' day' + (user.data.streak === 1 ? '' : 's') + ', so you earn <b style="color:var(--blue)">' + mult().toFixed(1) + 'x</b>. Your country rate is <b>' + geoRate(user.country).toFixed(1) + 'x</b> (' + tierOf(user.country) + ', based on local ad value).' + (user.data.boost ? ' <b style="color:var(--accent2)">2x Boost ready for your next reward!</b>' : '') + (user.data.shield ? ' 🛡️ Streak Shields: ' + user.data.shield + '.' : '') + '</p>';
  }
  function streakLadder() {
    const d = user.data, dl = d.daily, st = d.streak;
    const steps = [[1, '1.0x'], [2, '1.1x'], [3, '1.2x'], [5, '1.4x'], [7, '1.6x'], [11, '2.0x']];
    const ladder = '<div class="ladder">' + steps.map(s => '<div class="lstep' + (st >= s[0] ? ' on' : '') + '"><span>Day</span> <b data-keep>' + s[0] + (s[0] === 11 ? '+' : '') + '</b><i data-keep>' + s[1] + '</i></div>').join('') + '</div>';
    const rows = BONUS_TASKS.map(b => { const open = st >= b.at, done = dl[b.id];
      return '<div class="task' + (done ? ' done' : '') + (open ? '' : ' lock') + '"><div class="tick">' + (done ? '✓' : '') + '</div><div class="tb"><b>' + b.t + '</b><div class="small muted">' + (open ? b.r + ' Coins' : '<span>Unlocks at streak day</span> <b data-keep>' + b.at + '</b>') + '</div></div>' +
        (done ? '<span class="badge ok">Done</span>' : open ? '<button class="btn sm sec" data-act="task-go" data-go="' + b.id + '">Go</button>' : '<span class="badge" data-keep>🔒</span>') + '</div>'; }).join('');
    return '<div class="card"><b>Grow your Coins every day</b><p class="muted small" style="margin:4px 0 0">The more days in a row you are active, the more Coins every task pays, and new bonus tasks unlock.</p>' + ladder + streakNote() + '</div>' +
      '<div class="card"><b>Streak bonus tasks</b><p class="muted small" style="margin:4px 0 8px">Extra tasks unlock as your streak grows. They do not block the Daily Chest.</p>' + rows + '</div>';
  }
  function viewTasks() {
    const dl = user.data.daily, cn = chestN();
    const chest = chestReady() ? (dl.chest ? '<span class="badge ok">Chest opened ✓</span>' : '<button class="btn" data-act="chest">🎁 Open Daily Chest (+' + chestAmt() + ' Coins)</button>') : '<span class="muted small">Check in and finish any 3 of the 5 test categories to unlock the Daily Chest (+' + chestAmt() + ' Coins).</span>';
    const spin = '';
    return '<div class="pagehead"><h2>🔥 Streak &amp; Chest</h2><p class="muted">Your daily bonuses. Do today\'s tests on the Dashboard, then come back here to open your Chest.</p></div>' +
      '<div class="card hl"><b>🎁 Daily Chest</b><div class="small muted" style="margin:4px 0 8px">' + cn + ' of 4 steps done: check in and finish any 3 of the 5 test categories.</div><div class="bar"><i style="width:' + (cn * 25) + '%"></i></div><div style="margin-top:12px">' + chest + spin + '</div>' +
      (chestReady() ? '' : '<button class="btn sec" data-act="tab" data-tab="home" style="margin-top:12px">Go to today\'s tests →</button>') + '</div>' + streakLadder();
  }

  /* ---------- Rewards: Option A weekly prize pool + Option B high-threshold voucher ---------- */
  const THRESHOLD = 20000;
  const DROP = { pool: 500, winners: 50, prize: 5, cost: 500, max: 2, base: 18400 };   /* base = simulated entries from other players */
  const REWARDS = [{ id: 'paypal', ic: '🅿️', name: 'PayPal Cash', badge: 'Most popular', sub: 'Direct transfer to your PayPal email' }, { id: 'visa', ic: '💳', name: 'Prepaid Virtual Visa', badge: 'Works globally', sub: 'Spend on Temu, Amazon and any online store' }, { id: 'amazon', ic: '🎁', name: 'Amazon / Google Play eGift', badge: 'Instant', sub: 'Digital code delivered to your email' }];
  /* Payout options depend on the player's country. These are examples for the prototype; the real list depends on the payout provider. */
  const OPT = {
    paypal: REWARDS[0], visa: REWARDS[1], amazon: REWARDS[2],
    paypaleur: { id: 'paypal', ic: '🅿️', name: 'PayPal Cash', badge: 'Most popular', sub: 'Euro payout to your PayPal email' },
    apple: { id: 'apple', ic: '📱', name: 'Apple / Google Play eGift', badge: 'Instant', sub: 'Digital code for apps, games and music' },
    gplay: { id: 'gplay', ic: '▶️', name: 'Google Play eGift', badge: 'Instant', sub: 'Digital code for apps, games and music' },
    steam: { id: 'steam', ic: '🎮', name: 'Steam / Gaming Voucher', badge: 'Gaming', sub: 'Digital code for PC games and gaming content' },
    topup: { id: 'topup', ic: '📶', name: 'Mobile Top-Up', badge: 'Local', sub: 'Credit added directly to your phone number' }
  };
  const REGIONS = {
    anglo: { label: 'USA, UK, Canada & Australia', c: ['US', 'GB', 'CA', 'AU'], o: ['paypal', 'amazon', 'visa', 'apple'] },
    eu: { label: 'European Union', c: ['DE', 'FR', 'ES', 'IT', 'NL', 'PT'], o: ['paypaleur', 'amazon', 'visa'] },
    bal: { label: 'Serbia, Balkans & CEE', c: ['RS', 'BA', 'ME', 'MK', 'HR', 'PL'], o: ['visa', 'steam', 'paypal'] },
    glob: { label: 'Global, LatAm & Asia', c: [], o: ['visa', 'paypal', 'gplay', 'topup'] }
  };
  const regionOf = c => Object.keys(REGIONS).find(k => REGIONS[k].c.includes(c)) || 'glob';
  const rewardsFor = c => REGIONS[regionOf(c)].o.map(k => OPT[k]);
  /* Geo-weighted point rates follow local ad value (RPM) so that Coins always track the revenue a player really generates */
  const GEO = { US: 1, GB: 1, CA: 1, DE: 1, FR: 1, ES: 0.7, PL: 0.7, MX: 0.7, BR: 0.7, IN: 0.5, ID: 0.5, RS: 0.5, JP: 1 };
  const geoRate = c => GEO[c] || 0.5;
  const tierOf = c => geoRate(c) === 1 ? 'Tier 1' : geoRate(c) === 0.7 ? 'Tier 2' : 'Tier 3';
  /* Weekly rounds start every Tuesday. To unlock entries, a player earns a low number of Coins in the current round (about two active days). Entries still cost Coins, and XP never goes down. */
  const QUAL = [1500, 1500, 1500];   /* Coins to earn (and spend on the first entry) in the weekly round: the same for every level */
  const qualAmt = () => QUAL[lvlIdx()] || QUAL[0];
  /* A weekly round ends on Tuesday 20:00 UTC (the draw), and the next round starts right after */
  const DAY_MS = 86400000, nowMs = () => Date.now() + (user.data.dayOffset || 0) * DAY_MS;
  function drawEnd() { const sh = new Date(nowMs() - 20 * 3600000); sh.setUTCHours(0, 0, 0, 0); sh.setUTCDate(sh.getUTCDate() - (sh.getUTCDay() + 5) % 7); return sh.getTime() + 7 * DAY_MS + 20 * 3600000; }
  function weekKey() { return new Date(drawEnd() - 7 * DAY_MS - 20 * 3600000).toISOString().slice(0, 10); }
  function countdown() { const ms = Math.max(0, drawEnd() - nowMs()), d = Math.floor(ms / DAY_MS), h = Math.floor(ms % DAY_MS / 3600000), m = Math.floor(ms % 3600000 / 60000), p2 = n => String(n).padStart(2, '0'); return (d ? d + 'd ' : '') + p2(h) + 'h ' + p2(m) + 'm'; }
  function drawLocal() { try { return new Date(drawEnd()).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  /* Entries are earned, not bought: entry 1 at the level goal, entry 2 after 1,000 more Coins. Max 2 per week. */
  const EXTRA2 = 1000;
  /* Entries are CLAIMED with one click: the player reaches the Coin goal (eligible), then taps the claim button (claimed). Unclaimed entries do not count in Tuesday's draw. */
  const eligibleNow = () => { const e = (user.data.drop && user.data.drop.earned) || 0, Q = qualAmt(); return e >= Q + EXTRA2 ? 2 : e >= Q ? 1 : 0; };
  const entriesNow = () => Math.min((user.data.drop && user.data.drop.claimed) || 0, eligibleNow());
  const claimableNow = () => eligibleNow() - entriesNow();
  const entryCost = () => entriesNow() === 0 ? qualAmt() : EXTRA2; /* claiming an entry spends Coins from the balance; XP is never reduced */
  const claimBtn = cls => claimableNow() > 0 ? '<button class="btn claim' + (cls ? ' ' + cls : '') + '" data-act="claim-entry">' + (entriesNow() === 0 ? '🎟️ Claim Tuesday Draw Entry (1/2)' : '🎟️ Claim 2x Boost Entry (2/2)') + ' · −' + fmt(entryCost()) + ' Coins' + '</button>' : '';
  /* grey but tappable: explains how many Coins are still missing; turns into the green claim button at the goal */
  const lockBtn = (need, label) => '<button type="button" class="btn claim locked wide" data-act="claim-locked" data-need="' + Math.max(0, Math.round(need)) + '" style="margin-top:10px">🔒 Earn ' + fmt(Math.max(0, Math.round(need))) + ' more task Coins this week to ' + label + '</button>';
  const qualified = () => entriesNow() >= 1;
  function daysToTuesday() { const dow = new Date(today() + 'T00:00:00Z').getUTCDay(); return (2 - dow + 7) % 7 || 7; }
  /* Top bar: a permanent live Weekly Draw pill (grey progress, green when it can be claimed, green check once claimed) */
  function drawPill() {
    ensureWeek(); const n = entriesNow(), Q = qualAmt(), e = (user.data.drop && user.data.drop.earned) || 0;
    if (claimableNow() > 0) return '<button class="entpill clk claimchip" data-act="claim-entry" aria-label="Claim your Weekly Draw entry">🎟️ ' + (n === 0 ? 'Claim Weekly Entry (1/2)!' : 'Claim Weekly 2x Boost (2/2)!') + '</button>';
    if (n === 0) return '<button class="entpill clk dropchip" data-act="draw-go" aria-label="Weekly Draw progress, open Rewards">🎟️ Weekly Draw: ' + fmt(Math.min(e, Q)) + ' / ' + fmt(Q) + '</button>';
    return '<button class="entpill clk" data-act="draw-go" aria-label="Weekly Draw entered, open Rewards">' + (n === 1 ? '✅ In Tuesday Draw (1/2)' : '✅ 2x Max Chance (2/2)') + '</button>';
  }
  function entryPill(clk) { return clk ? drawPill() : entryPillBase(false, entriesNow()); }
  function entryPillBase(clk, n) { return n === 0 ? '' : (clk ? '<button class="entpill clk" data-act="draw-info" aria-label="Weekly Draw status">' : '<span class="entpill">') + (n === 1 ? '🎟️ Entered: Tuesday Draw (1/2)' : '🎟️ 2x Max Chance (2/2)') + (clk ? '</button>' : '</span>'); }
  /* Short Weekly Drop status shown right after a task */
  function weeklyNudge() {
    const Q = qualAmt(), earned = (user.data.drop && user.data.drop.earned) || 0, ent = entriesNow(), bar = (a, b) => '<div class="bar"><i style="width:' + Math.min(100, a / b * 100) + '%"></i></div>';
    let body;
    if (claimableNow() > 0) body = '<b>' + (ent === 0 ? 'You reached your weekly Coin goal!' : 'You unlocked your 2x Boost Entry!') + '</b><div class="small muted" style="margin:4px 0 10px">Claiming spends ' + fmt(entryCost()) + ' Coins from your balance (your XP and level progress stay). Unclaimed entries do not count in the draw.</div>' + claimBtn();
    else if (ent === 0) body = '<b><span>Weekly Drop progress:</span> <span data-keep>' + fmt(earned) + ' / ' + fmt(Q) + '</span></b>' + bar(earned, Q) + '<div class="small muted"><span>Only</span> <b data-keep>' + fmt(Q - earned) + '</b> <span>more task Coins to enter Tuesday\'s $500 draw.</span></div>' + lockBtn(Q - earned, 'Claim Entry (1/2)');
    else if (ent === 1) body = '<b><span>You\'re in Tuesday\'s draw (1/2).</span></b>' + bar(earned - Q, EXTRA2) + '<div class="small muted"><span>Only</span> <b data-keep>' + fmt(Q + EXTRA2 - earned) + '</b> <span>Coins to go to double your chances.</span></div>' + lockBtn(Q + EXTRA2 - earned, 'Claim 2x Boost Entry (2/2)');
    else body = entryPill() + '<div class="small muted" style="margin-top:6px"><span>You\'re all set for Tuesday\'s draw. Thank you for staying active!</span></div>';
    return '<div class="card hl">🎟️ ' + body + '</div>';
  }
  function qualifyBar() {
    const Q = qualAmt(), earned = (user.data.drop && user.data.drop.earned) || 0, ent = entriesNow(), hint = 'Earn Coins from your daily tasks. About 3 active days are enough.';
    const bar = (a, b) => '<div class="bar"><i style="width:' + Math.min(100, a / b * 100) + '%"></i></div>';
    const e2 = Math.max(0, Math.min(EXTRA2, earned - Q));
    const big = '<div class="cdstrip" style="display:flex;align-items:center;justify-content:space-between;gap:10px;background:linear-gradient(135deg,#fff4d6,#ffe3b0);border:1px solid #f3c969;border-radius:12px;padding:10px 12px;margin:0 0 10px"><div><div class="small" style="color:#7a5200"><b>⏳ Weekly draw closes in</b></div><div class="cd-big" style="font-size:24px;font-weight:800;color:#5a3b00" data-keep>' + countdown() + '</div></div><div class="small" style="text-align:right;color:#7a5200">Draw: Tue 20:00 UTC<br>🏆 50 winners · $500 prizes</div></div>';
    return '<div class="qbar">' + big + entryPill() +
      (claimableNow() > 0 ? '<div class="small muted" style="margin:6px 0 10px"><b>' + (ent === 0 ? '🎉 You reached your weekly Coin goal!' : '🎉 You unlocked your 2x Boost Entry!') + '</b> Claiming spends ' + fmt(entryCost()) + ' Coins from your balance (your XP stays). Unclaimed entries do not count.</div>' + claimBtn('wide') : ent === 0 ? '<div style="display:flex;justify-content:space-between"><b>Weekly draw progress (task Coins)</b><b style="color:var(--accent2)" data-keep>' + fmt(Math.min(earned, Q)) + ' / ' + fmt(Q) + '</b></div>' + bar(earned, Q) + '<div class="small muted">' + hint + ' <span>Counts Coins you earn this week from your daily tasks and tournaments. Spin Coins count too. Your balance of</span> <b data-keep>' + fmt(user.data.coins) + '</b> <span>Coins is separate and counts toward your payout.</span></div>' + lockBtn(Q - earned, 'Claim Entry (1/2)')
        : '<div style="display:flex;justify-content:space-between;gap:8px"><b>+1,000 Coins for 2x Win Chance — Max 2/2 Entries</b><b style="color:var(--accent2)" data-keep>' + fmt(e2) + ' / ' + fmt(EXTRA2) + '</b></div>' + bar(e2, EXTRA2) + (ent === 1 ? lockBtn(Q + EXTRA2 - earned, 'Claim 2x Boost Entry (2/2)') : '')) +
      '<div class="small muted"><b>Fair Draw Guarantee:</b> <span>Having 2 entries doubles your odds of winning, and each user can win at most 1 prize per weekly draw so 50 unique reviewers win every Tuesday.</span></div>' +
      '<div class="small muted"><span>Next draw:</span> <b data-keep>Tue 20:00 UTC</b> · <span>Ends in:</span> <b data-keep>' + countdown() + '</b></div></div>';
  }  const DROP_TIERS = [[10, 20], [15, 10], [25, 6]];   /* 50 winners, 500 USD in total */
  const DROP_KINDS = ['Gift Card', 'Virtual Visa', 'PayPal Cash'], CONSOL = 250;   /* prize type rotates weekly; players who are not selected get Coins back */
  const kindIdx = wk => Math.floor(Date.parse(wk) / 604800000) % 3;
  /* Junior rotates Gift Card and Virtual Visa only; PayPal Cash is for Senior and Elite */
  const kindFor = (wk, off) => lvlIdx() >= 1 ? 'PayPal Cash' : DROP_KINDS[(kindIdx(wk) + (off || 0)) % 2];
  function dropPrize() { let r = Math.floor(Math.random() * DROP.winners); for (const t of DROP_TIERS) { if (r < t[0]) return t[1]; r -= t[0]; } return 2; }
  function dropTiers() { return '<div class="stats" style="margin:8px 0">' + DROP_TIERS.map(t => '<div class="stat"><b data-keep>$' + t[1] + '</b><span data-keep>' + t[0] + '</span> <span>winners</span></div>').join('') + '</div>'; }
  const dropChance = n => n > 0 ? 1 - Math.pow(1 - DROP.winners / (DROP.base + n), n) : 0;
  function ensureWeek() {
    const d = user.data, wk = weekKey();
    if (!d.drop) d.drop = { wk, entries: 0, results: [], earned: 0 };
    if (d.drop.earned == null) d.drop.earned = 0;
    if (d.drop.claimed == null) d.drop.claimed = 0;
    if (d.drop.wk !== wk) {   /* a new week started: settle last week's draw */
      const ent = entriesNow(); if (ent > 0) { const won = Math.random() < dropChance(ent); d.drop.results.push({ wk: d.drop.wk, entries: ent, won }); let prize = 0; if (won) { prize = dropPrize(); d.redemptions.push({ id: 'drop', name: '$' + prize + ' ' + kindFor(d.drop.wk) + ' (Weekly Drop win)', date: today() }); } else d.coins += CONSOL; const lr = d.drop.results[d.drop.results.length - 1]; lr.prize = prize; if (!won) lr.consol = CONSOL; }
      d.drop.wk = wk; d.drop.entries = 0; d.drop.earned = 0; d.drop.claimed = 0;
    }
  }
  /* Clear comparison of the three levels */
  function levelTable() {
    const li = lvlIdx(), cell = (i, t) => '<td' + (i === li ? ' style="background:#EEF4FF;font-weight:700"' : '') + '>' + t + '</td>';
    const row = (h, a) => '<tr><td><b>' + h + '</b></td>' + a.map((t, i) => cell(i, t)).join('') + '</tr>';
    return '<div class="card"><span class="badge">COMPARE LEVELS</span><h2 style="margin-top:8px">What each level gets</h2>' +
      '<table class="tbl"><tr><th></th><th data-keep>🌱 Junior</th><th data-keep>⭐ Senior</th><th data-keep>👑 Elite</th></tr>' +
      row('How to reach', ['Start here', '10,000 XP + steady activity', '25,000 XP + steady accuracy']) +
      row('Weekly Prize Draw: Coins to earn', ['1,500 Coins (about 3 active days)', '1,500 Coins (about 3 active days)', '1,500 Coins (about 3 active days)']) +
      row('Cash-out', ['Gift cards and Visa, $10 at 20,000 Coins', 'Plus PayPal and more, $10 at 20,000 Coins', '$5 at 10,000 Coins, where payout fees allow']) +
      row('Perks', ['Daily tasks and the Weekly Prize Draw', 'Trusted Reviewer: PayPal and more, plus invites to paid work (not guaranteed)', 'Top Researcher: ranked briefs and a lower payout floor']) + '</table>' +
      '<div class="hintbox" style="margin:10px 0 0"><b>Active Weekly Rule:</b> <span>Every level must reach its weekly Coin goal to qualify for the Weekly Prize Draw. Inactive accounts never enter the weekly pool.</span></div></div>';
  }
  function poolOwnerPanel() {
    return '<div class="ownerbox"><b>👔 Owner view: how the weekly pool really works</b>' +
      '<p class="small">Players see <b>Weekly Prize Draw</b>. In the system the pool is not a fixed $500: it follows how much the app earns.</p>' +
      '<div class="orow"><span>Weekly pool</span><b>about 20% of last week\'s net ad revenue, capped at $500</b></div>' +
      '<div class="orow"><span>Example</span><b>net ad revenue $1,000 → pool $200</b></div>' +
      '<div class="orow"><span>Early weeks</span><b>start at $25 to $50, grow with traffic</b></div>' +
      '<div class="orow"><span>Payout</span><b>7 to 14 days, after fraud checks</b></div>' +
      '<p class="small muted">Prototype assumptions, to be validated in the pilot. The cost can never go above $500 a week.</p></div>';
  }
  /* ---------- Pay Options: what is locked and unlocked per level, and how payouts work per country (prototype, based on Tremendous's public catalog) ---------- */
  const PAY = {
    US: { jun: ['Gift cards (Amazon.com and 2,000+ brands)', 'Prepaid Visa (virtual, US-issued)'], sen: ['PayPal', 'Venmo'], eli: ['ACH bank transfer', 'Instant debit transfer', 'Cash App', 'Charity donation'] },
    GB: { jun: ['Gift cards (Amazon.co.uk, Primark and more)', 'Prepaid Visa (virtual, US-issued)'], sen: ['PayPal'], eli: ['Bank transfer (GBP)', 'Charity donation'] },
    DE: { jun: ['Gift cards (Amazon.de, Zalando and more)', 'Prepaid Visa (virtual, US-issued)'], sen: ['PayPal'], eli: ['Bank transfer (EUR)', 'Charity donation'] },
    FR: { jun: ['Gift cards (Amazon.fr and more)', 'Prepaid Visa (virtual, US-issued)'], sen: ['PayPal'], eli: ['Bank transfer (EUR)', 'Charity donation'] },
    ES: { jun: ['Gift cards (Amazon.es and more)', 'Prepaid Visa (virtual, US-issued)'], sen: ['PayPal'], eli: ['Bank transfer (EUR)', 'Charity donation'] },
    CA: { jun: ['Gift cards (Amazon.ca and more)', 'Prepaid Visa (virtual, US-issued)'], sen: ['PayPal'], eli: ['Bank transfer (CAD)', 'Charity donation'] },
    BR: { jun: ['Gift cards (Uber, Renner and more)', 'Prepaid Visa (virtual, US-issued)'], sen: ['PayPal'], eli: ['Bank transfer (BRL) via PIX', 'Charity donation'] },
    MX: { jun: ['Gift cards (Amazon.com.mx and more)', 'Prepaid Visa (virtual, US-issued)'], sen: ['PayPal'], eli: ['Bank transfer (MXN)', 'Charity donation'] },
    IN: { jun: ['Gift cards (Flipkart, Amazon Pay, Nykaa and more)'], sen: ['PayPal'], eli: ['Charity donation'] },
    ID: { jun: ['Gift cards (Grab Food, Zalora, Trip.com)'], sen: ['Digital wallets (DANA, OVO, GoPay, ShopeePay, LinkAja)', 'PayPal'], eli: ['Charity donation'] },
    PL: { jun: ['Gift cards (Amazon.pl and more)', 'Prepaid Visa (virtual, US-issued)'], sen: ['PayPal'], eli: ['Bank transfer (EUR)', 'Charity donation'] },
    RS: { jun: ['Gift cards (Uber Ride EUR)', 'Prepaid Visa (virtual, US-issued)'], sen: ['PayPal'], eli: ['Charity donation'] },
    JP: { jun: ['Gift cards (Amazon.jp, Uber Eats Japan)', 'Prepaid Visa (virtual, US-issued)'], sen: ['PayPal', 'Digital wallets (AU PAY, QUO Card Pay)'], eli: ['Charity donation'] }
  };  const payIc = t => /gift|amazon/i.test(t) ? '🎁' : /visa/i.test(t) ? '💳' : /paypal/i.test(t) ? '🅿️' : /venmo|cash app/i.test(t) ? '💵' : /bank|ach|debit/i.test(t) ? '🏦' : /charity/i.test(t) ? '💚' : /wallet|dana|ovo/i.test(t) ? '📱' : '🎟️';
  const paySub = t => /visa/i.test(t) ? 'Spend on Temu, Amazon and any online store' : /gift/i.test(t) ? 'Digital code delivered to your email' : /paypal/i.test(t) ? 'Direct transfer to your PayPal email' : /venmo/i.test(t) ? 'Direct transfer to your Venmo' : /cash app/i.test(t) ? 'Direct transfer to Cash App' : /bank|ach|debit/i.test(t) ? 'Transfer to your bank account' : /charity/i.test(t) ? 'Donate your reward to a cause' : /wallet|dana|ovo/i.test(t) ? 'Transfer to your digital wallet' : '';
  /* One list for Pay Options and Rewards: Junior methods are open, Senior adds more, Elite adds the rest with a lower floor */
  function payItems(cc) {
    const P = PAY[cc] || { jun: ['Gift cards'], sen: [], eli: [] }, out = [];
    [['jun', 0], ['sen', 1], ['eli', 2]].forEach(g => (P[g[0]] || []).forEach(t => out.push({ id: 'pm' + out.length, ic: payIc(t), name: t, badge: LEVELS[g[1]].n, sub: paySub(t), need: g[1] })));
    return out;
  }
  function viewPay() {
    const d = user.data, li = lvlIdx(), xp = d.xpTotal || 0, cc = ui.payCountry || (PAY[user.country] ? user.country : 'US'), items = payItems(cc), grp = n => items.filter(x => x.need === n);
    const card = r => { const ok = li >= r.need, L2 = ok ? lvl() : LEVELS[Math.max(1, r.need)];
      return '<div class="paycard ' + (ok ? (li === 2 ? 'vip' : 'standard') : 'locked') + '"><div class="pay-top"><span class="pay-ic">' + r.ic + '</span><span class="pay-badge">' + r.badge + '</span></div><b class="pay-name">' + r.name + '</b>' + (r.sub ? '<div class="small muted">' + r.sub + '</div>' : '') +
        '<div class="pay-amt" data-keep>$' + L2.usd + ' · ' + fmt(L2.cash) + ' Coins</div><div class="pay-chip">' + (ok ? '✅ Unlocked' : '🔒 Unlocks at ' + r.badge) + '</div>' + (ok ? '<button class="btn sm' + (d.coins >= lvl().cash ? '' : ' sec') + '" data-act="redeem" data-id="' + r.id + '">Redeem</button>' : '<button class="btn sm sec" disabled>Locked</button>') + '</div>'; };
    const chips = COUNTRIES.map(c => '<button class="chip' + (c[0] === cc ? ' on' : '') + '" style="' + (c[0] === cc ? 'background:#2563EB;color:#fff' : 'background:#F1F5F9;color:#0F172A') + '" data-act="pay-country" data-c="' + c[0] + '">' + flag(c[0]) + ' ' + c[1] + '</button>').join('');
    const nxt = LEVELS[li + 1];
    const lvlLine = nxt ? '<div style="display:flex;justify-content:space-between"><b>' + lvl().ic + ' ' + lvl().n + '</b><span class="small muted">Next: ' + nxt.n + ' (' + fmt(Math.min(xp, nxt.xp)) + ' / ' + fmt(nxt.xp) + ' XP)</span></div><div class="bar"><i style="width:' + Math.min(100, xp / nxt.xp * 100) + '%"></i></div>' : '<b>' + lvl().ic + ' ' + lvl().n + '</b><div class="small muted">Top level reached.</div>';
    return '<div class="pagehead"><h2>💳 Pay Options</h2><p class="muted">Real payout options in ' + esc(countryName(cc)) + ', paid out via our partner <b>Tremendous</b>. Higher levels unlock more methods and a lower payout amount.</p></div>' +
      '<div class="card"><div class="chips" style="flex-wrap:wrap">' + chips + '</div></div>' +
      '<div class="card">' + lvlLine + '<div class="small muted" style="margin-top:8px">🌱 Junior: gift cards and Visa · ⭐ Senior: PayPal and more · 👑 Elite: lower payout of $5</div></div>' +
      '<div class="card paysec"><div class="paygrid">' + items.map(card).join('') + '</div><button class="btn wide" style="margin-top:12px" data-act="tab" data-tab="rewards">Go to Rewards to redeem →</button></div>' +
      '<p class="small muted center">Payouts are sent via our partner Tremendous. Options per country were checked against the Tremendous catalog in December 2026 and are confirmed again when payouts go live. Cash methods (PayPal, bank, Venmo) may carry a 4 to 6% fee, while gift cards and prepaid cards do not. Surveys and more paid invites come with Senior and are not daily or guaranteed.</p>';
  }
  /* ---------- Paid invites for Seniors (sample invites in the prototype) ---------- */
  const LIKERT = ['Not at all', 'A little', 'Somewhat', 'Very much'];
  const INVITES = [
    { id: 'i1', ic: '☕', ttl: 'Coffee habits survey', kind: 'Quick survey · 3 questions', min: 1, coins: 500, q: [{ t: 'How do you usually drink coffee?', o: ['At home', 'At work', 'At a cafe', 'On the go'] }, { t: 'How many cups a day?', o: ['0 to 1', '2 to 3', '4 or more'] }, { t: 'What matters most when you pick a coffee?', o: ['Taste', 'Price', 'Brand', 'Packaging'] }] },
    { id: 'i2', ic: '💪', ttl: 'Fitness and wellbeing survey', kind: 'Short survey · 5 questions', min: 2, coins: 1000, q: [{ t: 'How often do you work out?', o: ['Rarely', '1 to 2 times a week', '3 to 4 times a week', 'Almost daily'] }, { t: 'What would make you try a new fitness app?', o: ['Free trial', 'Friend recommendation', 'Coach plans', 'Low price'] }, { t: 'How much would you pay per month?', o: ['Nothing', 'Up to $5', '$5 to $10', 'More than $10'] }, { t: 'How important is tracking progress?', o: LIKERT }, { t: 'How likely are you to recommend an app you like?', o: LIKERT }] },
    { id: 'i3', ic: '✈️', ttl: 'Travel booking habits', kind: 'Short survey · 6 questions', min: 3, coins: 1200, q: [{ t: 'How many trips do you take a year?', o: ['0 to 1', '2 to 3', '4 or more'] }, { t: 'Where do you usually book?', o: ['Booking site', 'Airline or hotel site', 'Travel agent', 'Friends and family'] }, { t: 'What decides your choice?', o: ['Price', 'Reviews', 'Location', 'Flexible cancellation'] }, { t: 'How far ahead do you plan?', o: ['Last minute', '1 month', '3 months', '6 months or more'] }, { t: 'How much do reviews matter?', o: LIKERT }, { t: 'Would you pay extra for free cancellation?', o: ['Yes', 'Maybe', 'No'] }] },
    { id: 'i4', ic: '🛍️', ttl: 'Online shopping survey', kind: 'Short survey · 5 questions', min: 2, coins: 900, q: [{ t: 'How often do you shop online?', o: ['Weekly', 'Monthly', 'A few times a year'] }, { t: 'What matters most?', o: ['Price', 'Fast delivery', 'Reviews', 'Free returns'] }, { t: 'How do you usually pay?', o: ['Card', 'PayPal', 'Cash on delivery', 'Wallet or app'] }, { t: 'How much do reviews matter?', o: LIKERT }, { t: 'Would you use a store with free returns?', o: ['Yes', 'Maybe', 'No'] }] }
  ];
  const invEst = x => Math.round(x.coins * geoRate(user.country));
  function viewInvites() {
    const d = user.data, li = lvlIdx(), inv = d.inv || (d.inv = { done: [] }), L1 = LEVELS[1], cur = ui.inv && INVITES.filter(x => x.id === ui.inv.id)[0];
    const head = sponsoredSlot('top') + '<div class="pagehead"><h2>📋 Surveys and other paid invitations</h2><p class="muted">Short paid surveys and invitations. Rewards are Coins that count toward your payout and your level.</p></div>';
    if (li < 1) {
      const xp = d.xpTotal || 0;
      return head + '<div class="card"><b>🔒 Unlocks at Senior · Trusted Reviewer</b><div class="small muted" style="margin:6px 0">Build trust with steady, honest activity and reach ' + fmt(L1.xp) + ' XP.</div><div style="display:flex;justify-content:space-between"><span class="small muted">Your XP</span><b data-keep>' + fmt(Math.min(xp, L1.xp)) + ' / ' + fmt(L1.xp) + '</b></div><div class="bar"><i style="width:' + Math.min(100, xp / L1.xp * 100) + '%"></i></div></div>' +
        '' +
        '<p class="small muted center">Sample surveys. New surveys are not daily and are not guaranteed.</p>' + sponsoredLinks();
    }
    if (cur) {
      const i = ui.inv.i, q = cur.q[i];
      return head + '<div class="card"><div style="display:flex;justify-content:space-between"><b>' + cur.ic + ' ' + cur.ttl + '</b><button class="btn sm sec" data-act="inv-quit">Quit</button></div><div class="bar" style="margin:10px 0"><i style="width:' + (i / cur.q.length * 100) + '%"></i></div>' +
        '<div class="small muted">Question ' + (i + 1) + ' of ' + cur.q.length + '</div><h3 style="margin:6px 0 12px">' + q.t + '</h3>' + q.o.map((o, k) => '<button class="btn sec wide" style="margin-bottom:8px" data-act="inv-ans" data-o="' + k + '">' + o + '</button>').join('') + '</div>';
    }
    const open = INVITES.filter(x => !inv.done.includes(x.id)), done = INVITES.filter(x => inv.done.includes(x.id));
    const card = (x, ok) => '<div class="paycard ' + (ok ? 'standard' : 'locked') + '"><div class="pay-top"><span class="pay-ic">' + x.ic + '</span><span class="pay-badge">' + (ok ? 'New' : 'Done') + '</span></div><b class="pay-name">' + x.ttl + '</b><div class="small muted">' + x.kind + ' · about ' + x.min + ' min</div><div class="pay-amt" data-keep>' + invLabel(x) + '</div>' +
      (ok ? '<button class="btn sm" data-act="inv-start" data-id="' + x.id + '">Start</button>' : '<div class="pay-chip">✅ Completed</div>') + '</div>';
    return head + '<div class="card"><b>✅ You are a Trusted Reviewer</b><div class="small muted">' + open.length + ' open invitation' + (open.length === 1 ? '' : 's') + '. New ones appear from time to time.</div></div>' +
      (open.length ? '<div class="paygrid">' + open.map(x => card(x, true)).join('') + '</div>' : '<div class="card"><div class="small muted">No open surveys right now. New surveys appear here from time to time.</div></div>') +
      (done.length ? '<div class="small muted" style="margin:10px 0 6px"><b>Completed</b></div><div class="paygrid">' + done.map(x => card(x, false)).join('') + '</div>' : '') +
      '<p class="small muted center">Prototype: sample surveys. New surveys are not daily and are not guaranteed. Honest answers matter: low quality answers can remove future surveys.</p>' + sponsoredLinks();
  }
  /* ---------- Weekly winners table (sample data in the prototype) ---------- */
  const WIN_NAMES = [['Luka_RS', 'RS'], ['AnaB', 'BR'], ['Mike_T', 'US'], ['Priya', 'IN'], ['Jonas', 'DE'], ['Sofia_M', 'BR'], ['Dragan', 'RS'], ['EmmaW', 'GB'], ['Raj_K', 'IN'], ['Lena', 'DE'], ['OliverG', 'GB'], ['Chloe', 'FR'], ['Jake_US', 'US'], ['Budi', 'ID'], ['Maple_Eh', 'CA'], ['Carlos', 'MX'], ['Kasia', 'PL'], ['Yuki', 'JP'], ['Marta_ES', 'ES'], ['Nico', 'FR']];
  const WIN_CMT = ['Did not expect this, thank you!', 'Chose the Amazon card. Love the daily tests.', 'First win after 3 weeks of playing.', 'The Visa card arrived in minutes.', 'Keep it up, great app!', 'Played every day, finally lucky!'];
  function winnersOf(k) {
    return Array.from({ length: 50 }, (_, i) => { const n = WIN_NAMES[(i * 7 + k * 3) % WIN_NAMES.length]; return { name: n[0] + (i > 19 ? (i + k * 5) : ''), cc: n[1], prize: i < 10 ? 20 : i < 25 ? 10 : 6, cmt: (i % 4 === 0 || i < 3) ? WIN_CMT[(i + k) % WIN_CMT.length] : '' }; });
  }
  function drawDate(k) { const t = new Date(); t.setDate(t.getDate() - ((t.getDay() + 5) % 7) - 7 * k); return t.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); }
  function winnersCard() {
    const k = ui.winWk === 1 ? 1 : 0, d = user.data, last = d.drop.results[d.drop.results.length - 1], mine = k === 0 && last && last.won ? last : null;
    let rows = winnersOf(k);
    const show = ui.winAll ? rows : rows.slice(0, 10);
    const tr = w => '<tr><td>' + flag(w.cc) + ' ' + esc(w.name) + '</td><td><b>$' + w.prize + '</b></td><td class="small muted">' + esc(w.cmt || '') + '</td></tr>';
    const me = mine ? '<tr style="background:#EEF4FF"><td>' + flag(user.country) + ' <b>You</b></td><td><b>$' + (mine.prize || 5) + '</b></td><td class="small">' + esc(mine.cmt || '') + '</td></tr>' : '';
    const box = mine && !mine.cmt ? '<div class="hintbox" style="margin:10px 0">🎉 <b>You won $' + (mine.prize || 5) + '!</b> <span>Leave a short comment for the community (optional, up to 140 characters). It shows next to your nickname.</span><input id="win-cmt" class="cmt" type="text" maxlength="140" autocomplete="off" style="margin-top:8px"><button class="btn sm" data-act="win-comment" style="margin-top:8px">Post comment</button></div>' : '';
    const chip = (i, t) => '<button class="chip" style="' + (k === i ? 'background:#2563EB;color:#fff' : 'background:#F1F5F9;color:#0F172A') + '" data-act="win-wk" data-w="' + i + '">' + t + '</button>';
    return '<div class="card"><span class="badge">WINNERS</span><h2 style="margin-top:8px">🏆 Weekly Prize Draw winners</h2>' +
      '<div class="chips" style="margin:8px 0">' + chip(0, 'Latest draw · ' + drawDate(0)) + chip(1, 'Previous draw · ' + drawDate(1)) + '</div>' + box +
      '<table class="tbl"><tr><th>Winner</th><th>Prize</th><th>Comment</th></tr>' + me + show.map(tr).join('') + '</table>' +
      '<button class="btn sm sec" data-act="win-all" style="margin-top:8px">' + (ui.winAll ? 'Show top 10' : 'Show all 50 winners') + '</button>' +
      '<p class="small muted" style="margin-top:8px">Prototype: the winners and comments shown here are sample data. When live, winners appear by nickname only, winners choose whether to leave a comment, and comments are checked before they show.</p></div>';
  }
  function viewRewards() {
    ensureWeek(); user.data.drop.entries = entriesNow(); const d = user.data, c = d.coins, dr = d.drop, pct = Math.min(100, c / THRESHOLD * 100), chance = dropChance(dr.entries) * 100;
    const stat = (b, s) => '<div class="stat"><b>' + b + '</b><span>' + s + '</span></div>';
    const A_ = '<div class="card hl"><span class="badge reward">OPTION A · Weekly prize pool</span><h2 style="margin-top:8px">🎟️ Weekly Prize Draw</h2>' +
      '<p class="muted small">50 winners share the $500 pool in three prize tiers. Earn up to 2 entries a week by staying active. The draw runs every Tuesday. Free to play, no purchase necessary.</p>' +
      '<div class="stats" style="margin:10px 0">' + '<button type="button" class="stat statbtn" data-act="pool-info"><b>$500</b><span>Fixed prize pool <u>' + (ui.poolInfo ? '▲ hide' : 'ⓘ owner view') + '</u></span></button>' + stat('50', 'Winners per week') + stat('2', 'Max entries per week') + stat(dr.entries + ' / ' + DROP.max, 'Your entries this week') + '</div>' +
      (ui.poolInfo ? poolOwnerPanel() : '') + dropTiers() + '<div class="small muted"><span>Winners choose their reward: Amazon eGift Card, Prepaid Virtual Visa, or PayPal Cash (from Senior level).</span></div><div class="small muted" style="margin-bottom:8px"><span>Not selected? You still get</span> <b data-keep>' + CONSOL + '</b> <span>Coins back.</span></div>' + (lvlIdx() >= 1 ? '<div class="small muted" style="margin-bottom:8px">💸 <span>Senior and Elite winners get the prize as PayPal Cash, or can choose a Virtual Visa or gift card.</span></div>' : '<div class="small muted" style="margin-bottom:8px">🔒 <span>Reach Senior to receive Weekly Drop prizes as PayPal Cash.</span></div>') + '<div class="status">Your chance to win this week: <b style="color:var(--accent2)">' + (dr.entries ? chance.toFixed(1) + '%' : '0%') + '</b>. Odds depend on how many players enter.</div>' +
      '<div class="small muted" style="margin:6px 0">🚀 <span>Boost your chance:</span> <span>1 entry</span> <b data-keep>' + (dropChance(1) * 100).toFixed(2) + '%</b> → <span>2 entries</span> <b data-keep>' + (dropChance(2) * 100).toFixed(2) + '%</b> · <span>about 2x, simulated odds</span></div>' +
      qualifyBar() +
      '<div class="hintbox" data-t style="margin:12px 0 0">🛡️ <b>Why this is safe for the company:</b> the prize pool is capped. Whether 10,000 or 1,000,000 players take part, we never pay more than <b>$500 per week</b>. More players only lower each player\'s odds, never our cost.</div>' +
      (dr.results.length ? '<div class="small muted" style="margin-top:10px"><b>Past draws</b>' + dr.results.slice(-4).reverse().map(r => '<div>Week of ' + esc(r.wk) + ': ' + r.entries + ' entries · ' + (r.won ? '🎉 You won $' + (r.prize || 5) + '!' : 'not selected' + (r.consol ? ' · <span data-keep>+' + r.consol + '</span> <span>Coins back</span>' : '')) + '</div>').join('') + '</div>' : '') + '</div>';
    const li = lvlIdx(), L = lvl(), nxt = LEVELS[li + 1], xp = d.xpTotal || 0;
    const lvlRows = LEVELS.map((l, i) => '<div class="lvlrow' + (i === li ? ' on' : '') + (i > li ? ' lock' : '') + '"><div class="lvic">' + (i > li ? '🔒' : l.ic) + '</div><div style="flex:1"><b>' + l.n + '</b><div class="small muted">' + (i ? fmt(l.xp) + ' XP' : 'Starting level') + '</div><div class="small">' + l.perk + '</div></div></div>').join('');
    const needTxt = nxt ? '<div style="display:flex;justify-content:space-between"><b>' + L.ic + ' <span>' + L.n + '</span></b><span class="small muted"><span>Next: </span><span>' + nxt.n + '</span> <span data-keep>(' + fmt(Math.min(xp, nxt.xp)) + ' / ' + fmt(nxt.xp) + ' XP)</span></span></div><div class="bar"><i style="width:' + (nxt ? Math.min(100, xp / nxt.xp * 100) : 100) + '%"></i></div>' : '<b>' + L.ic + ' <span>' + L.n + '</span></b><div class="small muted">Top level reached. Thank you for being an honest voter!</div>';
    const LV_ = '<div class="card"><span class="badge">YOUR LEVEL</span><h2 style="margin-top:8px">Level up to unlock more rewards</h2><p class="muted small">Honest, loyal voters unlock better rewards. XP is the total of all Coins you have ever earned, so spending Coins never lowers your level.</p>' + needTxt + '<div class="lvls">' + lvlRows + '</div></div>';
    const TH = L.cash, USD = L.usd, pct2 = TH ? Math.min(100, c / TH * 100) : 0;
    const status = li === 0 ? 'junior' : li === 1 ? 'standard' : 'vip';
    const shownTH = TH || LEVELS[1].cash, shownUSD = USD || LEVELS[1].usd;
    const chipTxt = { junior: '✅ Gift cards and Visa unlocked', standard: '✅ Unlocked · Standard 3-5 day payout', vip: '⚡ VIP priority 24h payout' }[status];
    const banner = status === 'junior' ? '<div class="paybanner ok"><b>✅ Gift cards and Prepaid Visa are unlocked.</b> <span>PayPal and more unlock at Senior. Elite gets a lower payout floor.</span></div>' : '<div class="paybanner ok"><b>' + chipTxt + '</b></div>';
    const payCards = payItems(user.country).map(r => { const ok = li >= r.need, L2 = ok ? lvl() : LEVELS[Math.max(1, r.need)];
      return '<div class="paycard ' + (ok ? (li === 2 ? 'vip' : 'standard') : 'locked') + '"><div class="pay-top"><span class="pay-ic">' + r.ic + '</span><span class="pay-badge">' + r.badge + '</span></div><b class="pay-name">' + r.name + '</b>' + (r.sub ? '<div class="small muted">' + r.sub + '</div>' : '') +
        '<div class="pay-amt" data-keep>$' + L2.usd + ' · ' + fmt(L2.cash) + ' Coins</div><div class="pay-chip">' + (ok ? '✅ Unlocked' : '🔒 Unlocks at ' + r.badge) + '</div>' +
        (ok ? '<button class="btn sm' + (c >= lvl().cash ? '' : ' sec') + '" data-act="redeem" data-id="' + r.id + '">Redeem</button>' : '<button class="btn sm sec" disabled>Locked</button>') + '</div>'; }).join('');    const B_ = '<div class="card paysec"><span class="badge">PAYOUT METHODS</span><h2 style="margin-top:8px">Cash out your Coins</h2>' + banner +
      '<div style="display:flex;justify-content:space-between;margin-top:12px"><b>Progress</b><b style="color:var(--accent2)" data-keep>' + fmt(Math.min(c, shownTH)) + ' / ' + fmt(shownTH) + '</b></div><div class="bar"><i style="width:' + Math.min(100, c / shownTH * 100) + '%"></i></div>' +
      '<div class="small muted">' + (c >= shownTH ? 'You can redeem a reward now!' : fmt(shownTH - c) + ' more Coins to unlock.') + '</div>' +
      (status === 'junior' ? '<div class="paycard open" style="margin-top:14px"><div class="pay-top"><span class="pay-ic">🎟️</span><span class="pay-badge" style="background:#DCFCE7;color:#166534">Available now</span></div><b class="pay-name">Weekly Prize Draw</b><div class="small muted">50 winners share $500 every Tuesday. Open to every level.</div><div class="pay-amt" data-keep>' + dr.entries + ' / ' + DROP.max + '</div>' + (entryPill() || '<div class="small muted"><span>Earn Coins this week to unlock your entry.</span></div>') + '</div>' : '') +
      '<div class="small muted" style="margin-top:12px"><span>Available in your country:</span> <b>' + flag(user.country) + ' ' + esc(countryName(user.country)) + '</b> · <span>' + REGIONS[regionOf(user.country)].label + '</span></div><div class="paygrid">' + payCards + '</div><div class="small muted"><span>Payouts are sent via our partner Tremendous. Options follow its catalog and are confirmed per country when live. Elite payouts start at $5 where payout fees allow.</span></div>' +
      '<div class="hintbox" style="margin:12px 0 0"><span data-t>🌍 <b>Geo-weighted Coin rates:</b> Coins follow the ad value of each country, so every player earns their voucher with revenue they generated.</span><div style="margin-top:6px">Your country: <b>' + esc(countryName(user.country)) + '</b> · ' + tierOf(user.country) + ' · ' + geoRate(user.country).toFixed(1) + 'x</div>' +
      '<table class="tbl"><tr><th>Tier</th><th>Rate</th><th>Examples</th></tr><tr><td>Tier 1</td><td>1.0x</td><td>US, UK, Canada, Germany, France</td></tr><tr><td>Tier 2</td><td>0.7x</td><td>Spain, Poland, Mexico, Brazil</td></tr><tr><td>Tier 3</td><td>0.5x</td><td>India, Indonesia, Serbia</td></tr></table></div></div>';
    const trust = '<div class="card trust"><h3>🛡️ How payouts work</h3><ul><li><b>Zero withdrawal fees.</b> <span>You get the full value of your reward.</span></li><li><b>One account per person.</b> <span>We verify this to keep rewards fair for everyone.</span></li><li><b>Global payout partners.</b> <span>Rewards are fulfilled digitally through payout partners, and the options you see depend on your country.</span></li><li><b>Automated digital delivery.</b> <span>Your reward is sent to your email address.</span></li></ul></div>';
    const hist = d.redemptions.length ? '<div class="card"><b>Your rewards</b>' + d.redemptions.slice().reverse().map(r => '<div class="small muted" style="margin-top:6px">' + esc(r.date) + ' · ' + esc(r.name) + ' · <span style="color:var(--blue)">Processing</span></div>').join('') + '</div>' : '';
    return '<div class="sectionhead"><h2>Rewards</h2></div>' + A_ + B_ + dashLevel() + earnCard() + levelTable() + cashCard() + hist + trust + '<p class="small muted center">Coins are awarded for puzzles, A/B feedback and daily activity only, never for clicking ads.</p>';
  }
  function rewardsPreview() {
    return '<div class="grid3"><div class="card hl"><div class="ric" style="font-size:30px">🎟️</div><b>Weekly Prize Draw</b><div class="small muted">50 winners share $500 every week. Earn up to 2 entries by staying active.</div></div>' +
      REWARDS.map(r => '<div class="card reward"><div class="ric">' + r.ic + '</div><div class="rb"><b>$10 ' + r.name + '</b><div class="small muted">Senior level · ' + fmt(THRESHOLD) + ' Coins</div></div></div>').join('') + '</div>' +
      '<p class="small muted">Two ways to win: a fixed weekly prize pool, or a guaranteed $10 voucher at 20,000 Coins. Examples for the prototype. Delivered digitally within 24 hours.</p>';
  }

  /* ---------- Leaderboard ---------- */
  const DUMMY = [['Luka_RS', 'RS', 12, 9840], ['AnaB', 'BR', 9, 9215], ['Mike_T', 'US', 21, 8760], ['Priya', 'IN', 15, 8420], ['Jonas', 'DE', 6, 7990], ['Sofia_M', 'BR', 11, 7650], ['Dragan', 'RS', 4, 7210], ['EmmaW', 'GB', 8, 6880], ['Raj_K', 'IN', 3, 6420], ['Lena', 'DE', 17, 5990], ['OliverG', 'GB', 5, 5430], ['Chloe', 'FR', 2, 4970], ['Jake_US', 'US', 7, 4400], ['Budi', 'ID', 10, 3980], ['Maple_Eh', 'CA', 1, 3250]];
  const BLV = [2, 1, 2, 1, 1, 1, 1, 0, 1, 0, 0, 0, 1, 0, 0];
  function viewBoard() {
    const d = user.data, li = lvlIdx(), me = { n: user.username, c: user.country, l: li, t: d.weeklyXP || 0, s: d.streak || 0, x: d.xpTotal || 0, w: d.wins || 0, me: true };
    let all = DUMMY.map((r, i) => ({ n: r[0], c: r[1], l: BLV[i], s: r[2], x: BLV[i] === 2 ? 25000 + r[3] * 3 : BLV[i] === 1 ? 10000 + r[3] * 2 : Math.round(r[3] * 1.2), w: BLV[i] === 2 ? 2 + (i % 3) : BLV[i] === 1 ? i % 3 : (i % 4 === 0 ? 1 : 0), t: Math.round(r[3] / 4 / 5) * 5 })); all.push(me);
    if (ui.lb === 'country') all = all.filter(r => r.c === user.country);
    all.sort((a, b) => b.t - a.t); const meIdx = all.findIndex(r => r.me); const full = all; if (ui.lb === 'global') all = all.slice(0, 15);
    const bd = l => '<span class="badge" style="font-size:11px;padding:1px 7px;margin-left:6px;' + (l ? 'background:#fff4d6;color:#92600a' : '') + '">' + LEVELS[l].ic + ' ' + LEVELS[l].n + '</span>';
    const P = all.length >= 3 ? 3 : 0;
    const pod = (r, i) => { const big = i === 0, med = ['🥇', '🥈', '🥉'][i], bg = ['#fff4d6', '#eef1f6', '#fbe9dc'][i], bdc = ['#f3c969', '#cfd6e2', '#e8b48c'][i]; return '<div style="flex:1;min-width:0;text-align:center;background:' + bg + ';border:1px solid ' + bdc + ';border-radius:14px;padding:' + (big ? '16px 6px 12px' : '10px 6px') + ';' + (r.me ? 'outline:2px solid var(--accent2);' : '') + '"><div style="font-size:' + (big ? 30 : 24) + 'px">' + med + '</div><div style="margin:2px 0">' + flag(r.c) + '</div><div style="font-weight:800;font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(r.n) + (r.me ? ' (You)' : '') + '</div><div style="font-weight:800;color:var(--accent2);font-size:' + (big ? 16 : 14) + 'px">+' + fmt(r.t) + '</div><div style="font-size:11px;font-weight:700">' + LEVELS[r.l].ic + ' ' + LEVELS[r.l].n + '</div><div style="font-size:11px" class="muted">🔥 ' + r.s + ' · ⚡ ' + fmt(r.x) + ' XP</div><div style="font-size:11px" class="muted">🏆 ' + r.w + 'x winner</div></div>'; };
    const podium = P ? '<div style="grid-column:1/-1;width:100%;margin:12px 0;display:flex;align-items:flex-end;gap:8px">' + pod(all[1], 1) + pod(all[0], 0) + pod(all[2], 2) + '</div>' : '';
    const rows = (meIdx > 14 && ui.lb === 'global' ? all.slice(P).concat([{ sep: 1 }, Object.assign({ rank: meIdx + 1 }, full[meIdx])]) : all.slice(P)).map((r, i) => r.sep ? '<div class="small muted center" style="margin:4px 0">· · ·</div>' : '<div class="lb' + (r.me ? ' me' : '') + '"><div class="rk">' + (r.rank || i + 1 + P) + '</div>' + flag(r.c) + '<div class="nm">' + esc(r.n) + (r.me ? ' (You)' : '') + bd(r.l) + '<div class="st">🔥 ' + r.s + '-day streak · ⚡ ' + fmt(r.x) + ' XP · 🏆 Reward winner ' + r.w + (r.w === 1 ? ' time' : ' times') + '</div></div><div class="xp">+' + fmt(r.t) + '</div></div>').join('');
    const sen = full.filter(r => r.l >= 1).length, ahead = meIdx > 0 ? full[meIdx - 1] : null;
    let promo;
    if (li < 1) {
      const L1 = LEVELS[1], left = Math.max(0, L1.xp - (d.xpTotal || 0)), pct = Math.min(100, Math.floor((d.xpTotal || 0) / L1.xp * 100));
      const pk = (ic, t) => '<div style="display:flex;gap:8px;align-items:center;margin:4px 0"><span>' + ic + '</span><span class="small">' + t + '</span></div>';
      promo = '<div class="card" style="border:2px solid #f59e0b;background:#fffbeb"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><b>⭐ The Senior Club</b><span class="badge reward">' + sen + ' of ' + full.length + ' players on this board are Senior or higher</span></div>' +
        '<div class="small muted" style="margin:4px 0 8px">Seniors play the same game, but they get the good stuff:</div>' + pk('💰', 'Paid brand tests: 200 to 300 Coins per vote (Juniors: 75)') + pk('📧', 'Email alert when a new paid invitation is ready, so you join first') + pk('💸', 'PayPal and more payout methods') +
        '<div style="display:flex;justify-content:space-between;margin-top:10px"><span class="small muted">Your road to Senior</span><b>' + fmt(left) + ' XP to go</b></div><div class="bar big"><i style="width:' + Math.max(2, pct) + '%"></i></div>' +
        '<div style="margin-top:10px"><button class="btn sm" data-act="tab" data-tab="levels">See what Senior unlocks →</button></div></div>';
    } else promo = '<div class="card"><b>' + LEVELS[li].ic + ' You are ' + LEVELS[li].n + '</b><div class="small muted">' + (li < 2 ? 'Next: Elite, with ranked briefs and a $5 payout (' + fmt(Math.max(0, LEVELS[2].xp - (d.xpTotal || 0))) + ' XP to go).' : 'Top level reached. Keep your accuracy high.') + '</div></div>';
    const nudge = ahead ? '<p class="small center" style="margin:6px 0"><b>' + fmt(Math.max(1, ahead.t - me.t + 5)) + ' more Coins</b> this week to pass ' + esc(ahead.n) + '</p>' : '<p class="small center" style="margin:6px 0"><b>You lead this board.</b> Keep it up!</p>';
    return '<div class="sectionhead"><h2>Weekly Leaderboard</h2><span class="muted small">Resets Monday</span></div>' + promo +
      '<div class="seg" style="margin-top:12px"><button data-act="lb" data-v="global" class="' + (ui.lb === 'global' ? 'on' : '') + '">🌍 Global</button><button data-act="lb" data-v="country" class="' + (ui.lb === 'country' ? 'on' : '') + '">' + flag(user.country) + ' My Country</button></div>' + podium + nudge + rows +
      (all.length < 2 && ui.lb === 'country' ? '<p class="muted small center">Be the first from ' + esc(countryName(user.country)) + ' to climb the board!</p>' : '') +
      '<p class="small muted center">Sample players for the demo. Ranked by Coins earned this week, with each player\'s level. Quality checks apply.</p>' +
      adBlock('Friendly competition keeps habits alive', 'Leaderboards turn a solo activity into a shared one. Seeing players from your own country makes it easy to set a realistic goal for the week.');
  }
  /* ---------- Profile ---------- */
  /* ---------- Senior profile (short, optional matching details; stays in this browser in the prototype) ---------- */
  const SP_Q = [['games', 'Do you play mobile or video games?'], ['shop', 'Do you shop online at least once a month?'], ['kids', 'Do you have children under 18?'], ['biz', 'Do you run or work in a business?'], ['travel', 'Did you travel abroad in the past year?']];
  const SP_WORK = ['Employed', 'Self-employed or business owner', 'Student', 'Not working', 'Retired'], SP_GENDER = ['Female', 'Male', 'Other', 'Prefer not to say'], SP_YN = ['Yes', 'No', 'Prefer not to say'];
  const spSel = (id, label, opts, val) => '<label class="small" style="display:block;margin-top:10px"><b>' + label + '</b><select id="' + id + '" style="width:100%;margin-top:4px;padding:10px;border:1px solid #D5DCE8;border-radius:10px;font:inherit;background:#fff"><option value="">Select</option>' + opts.map(o => '<option' + (o === val ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select></label>';
  function spPrompt() {
    if (lvlIdx() < 1 || user.data.sp) return '';
    return '<div class="card hl" style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><div style="font-size:28px">📝</div><div style="flex:1;min-width:180px"><b>Complete your Senior profile</b><div class="small muted">Takes about a minute. Helps us match you with surveys that fit you. +100 Coins.</div></div><button class="btn sm" data-act="sp-open">Start profile →</button></div>';
  }
  function spCard() {
    const d = user.data, sp = d.sp;
    if (lvlIdx() < 1) return '<div class="card"><b>🔒 Senior profile</b><p class="small muted">Unlocks at Senior. A few short questions help us match you with surveys that fit you, and you earn +100 Coins.</p></div>';
    if (!sp) return '<div class="card"><b>📝 Senior profile</b><p class="small muted">Not completed yet. A few short questions help us match you with surveys that fit you. +100 Coins.</p><button class="btn" data-act="sp-open">Start profile →</button></div>';
    const row = (k, v) => '<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px solid #EEF1F6"><span class="small muted">' + k + '</span><b class="small">' + esc(v || '-') + '</b></div>';
    return '<div class="card"><b>📝 Your profile data</b><p class="small muted">Used only to match you with surveys and brand tests. Brands see grouped results, never your individual answers.</p>' +
      row('Gender', sp.g) + row('Birth year', sp.y) + row('Work status', sp.w) + SP_Q.map(q => row(q[1], (sp.q || {})[q[0]])).join('') +
      '<div class="row" style="margin-top:10px"><button class="btn sec" data-act="sp-open">Edit</button><button class="btn danger" data-act="sp-del">Delete my profile data</button></div></div>';
  }
  function viewProfile() {
    const d = user.data; const ref = 'https://brandpulse.example/join?ref=' + encodeURIComponent(user.username);
    return '<div class="card pf-hero"><div class="avatar">' + flag(user.country) + '</div><div style="flex:1;min-width:0"><b>' + esc(user.username) + '</b><div class="small">' + esc(countryName(user.country)) + ' · ' + esc(session) + '</div></div><button class="btn sec sm" data-act="logout">Log out</button></div>' +
      '<div class="card"><b>' + lvl().ic + ' <span>Level: </span><span>' + lvl().n + '</span></b><div class="small muted"><span data-keep>' + fmt(d.xpTotal || 0) + ' XP · streak ' + d.bestStreak + '.</span> <span>See the Rewards tab for what each level unlocks.</span></div></div><div class="stats"><div class="stat"><b>' + fmt(d.coins) + '</b><span>Total Coins</span></div><div class="stat"><b>' + d.totals.votes + '</b><span>Brand votes cast</span></div><div class="stat"><b>' + d.tHist.length + '</b><span>Tournament picks</span></div><div class="stat"><b>🔥 ' + d.streak + '</b><span>Current streak (best ' + d.bestStreak + ')</span></div></div>' +
      '<div class="pgrid"><div class="col">' + spCard() + '<div class="card"><b>Invite friends</b><p class="small muted">Share your link (demo, not a real link).</p><div class="refbox"><span id="ref-text">' + esc(ref) + '</span><button class="btn sm" data-act="copy-ref">Copy</button></div></div>' +
      '<div class="card"><b>Avatar colour</b><p class="small muted">No photo uploads, to keep your profile private. Pick a colour for your badge.</p><div class="avsw">' + AV_COLORS.map((c, i) => '<button class="avdot' + ((user.avatar || 0) === i ? ' on' : '') + '" style="background:' + c + '" data-act="avatar" data-i="' + i + '" aria-label="Colour ' + (i + 1) + '"></button>').join('') + '</div></div>' +
      '<div class="card"><b>Email reminders</b><label class="check" style="margin-top:8px"><input type="checkbox" data-act="toggle-optin"' + (user.optin ? ' checked' : '') + '><span>Tournament result emails (unsubscribe anytime)</span></label></div></div><div class="col">' +
      '<div class="card"><b>🧪 Demo tools</b><p class="small muted">For reviewers testing the prototype.</p><div class="row" style="flex-direction:column"><button class="btn sec" data-act="demo-daily">✅ Demo: Complete daily voting (click again = next day)</button><button class="btn sec" data-act="demo-1500">🎟️ Demo: Reach 1,500 Coins (weekly goal)</button><button class="btn sec" data-act="demo-level">⬆️ Demo: Level Up</button><button class="btn sec" data-act="add-coins">💰 Demo: +20,000 Coins</button><button class="btn sec" data-act="new-day">⏭️ Demo: Simulate Tomorrow (day ' + (d.dayOffset + 1) + ')</button><button class="btn sec" data-act="demo-draw">🎰 Demo: Run Weekly Draw (you win)</button><button class="btn sec" data-act="ads-toggle">' + (adsOn() ? '🔕 Hide Sponsored links' : '📢 Show Sponsored links') + '</button></div></div>' +
      '<div class="card"><b>Your data (GDPR)</b><p class="small muted">You can delete your account and every piece of data stored in this browser at any time.</p><button class="btn danger" data-act="delete">🗑️ Delete My Account &amp; All Data</button></div></div></div>';
  }

  /* =========================================================
     9. Wheel (welcome spin and daily spin)
     ========================================================= */
  const WHEEL = [
    { label: '+100', sub: 'Coins', w: 30, coins: 100, color: '#243455' },
    { label: '+150', sub: 'Coins', w: 25, coins: 150, color: '#F2703A' },
    { label: '2x', sub: 'Boost', w: 12, boost: true, color: '#243455' },
    { label: '+200', sub: 'Coins', w: 18, coins: 200, color: '#F2703A' },
    { label: 'Streak', sub: 'Shield', w: 10, shield: true, color: '#243455' },
    { label: '+500', sub: 'JACKPOT', w: 5, coins: 500, color: '#d9531f' }
  ];
  function wheelSVG() {
    const R = 100, pt = (deg, r) => [(r * Math.sin(deg * Math.PI / 180)).toFixed(2), (-r * Math.cos(deg * Math.PI / 180)).toFixed(2)];
    let s = '<svg viewBox="-104 -104 208 208" role="img" aria-label="Spin wheel">';
    WHEEL.forEach((w, i) => {
      const a = pt(i * 60, R), b = pt((i + 1) * 60, R);
      s += '<path d="M0 0L' + a[0] + ' ' + a[1] + 'A' + R + ' ' + R + ' 0 0 1 ' + b[0] + ' ' + b[1] + 'Z" fill="' + w.color + '" stroke="#fff" stroke-width="1.5"/>';
      s += '<g transform="rotate(' + (i * 60 + 30) + ') translate(0,-64)"><text text-anchor="middle" font-family="Arial" font-weight="900" font-size="' + (w.label.length > 5 ? 13 : 16) + '" fill="#fff">' + w.label + '</text><text y="14" text-anchor="middle" font-family="Arial" font-weight="700" font-size="9" fill="#ffe6d6">' + w.sub + '</text></g>';
    });
    return s + '<circle r="12" fill="#fff"/><circle r="6" fill="#F2703A"/></svg>';
  }
  function wheelBlock() { return '<div class="wheel-wrap"><div class="ptr"></div><div id="wheel">' + wheelSVG() + '</div></div><div class="win" id="win"></div><button class="btn" id="wheel-btn" data-act="wheel-spin">SPIN</button>'; }
  function openWheel(kind) {
    ui.wheel = { kind, busy: false, spun: false };
    openModal('<h2 class="center">🎡 Daily Spin</h2><p class="center muted">You finished all daily tasks. Enjoy a bonus spin!</p>' + wheelBlock() + '<p class="small muted center" style="margin:10px 0 0">Prizes are virtual Coins and perks only. No cash.</p>', true);
  }
  function pickSegment() {
    const tot = WHEEL.reduce((a, w) => a + w.w, 0); let r = Math.random() * tot;
    for (let i = 0; i < WHEEL.length; i++) { r -= WHEEL[i].w; if (r <= 0) return i; }
    return 0;
  }

  /* =========================================================
     10. Actions (click handlers) and forms
     ========================================================= */
  const A = {}, F = {};
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]'); if (!el) return;
    const act = el.dataset.act;
    if (act === 'overlay') { if (e.target === el && !el.dataset.sticky) closeModal(); return; }
    if (A[act]) { if (el.tagName === 'A') e.preventDefault(); A[act](el, e); }
  });
  document.addEventListener('submit', e => { const f = e.target.closest('form[data-form]'); if (!f) return; e.preventDefault(); F[f.dataset.form](f); });
  document.addEventListener('change', e => {
    if (e.target.name === 'market') {   /* "All markets" and single countries exclude each other */
      const boxes = [].slice.call(document.querySelectorAll('input[name="market"]')), all = boxes[0];
      if (e.target === all && all.checked) boxes.slice(1).forEach(b => { b.checked = false; });
      else if (e.target !== all && e.target.checked) all.checked = false;
      if (!boxes.some(b => b.checked)) all.checked = true;
    }
    if (e.target.name === 'country') { const b = $('#flag-prev'); if (b) b.innerHTML = flag(e.target.value); }
    if (e.target.dataset && e.target.dataset.act === 'toggle-optin') { user.optin = e.target.checked; save(); toast(user.optin ? 'Reminders on' : 'Reminders off', true); }
  });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.ab-opt[data-act], .game[data-act]')) { e.preventDefault(); e.target.click(); } });

  document.addEventListener('input', e => {
    if (e.target.id === 'duel-cmt' && ui.duel) {
      const s = ui.duel, p = duelRounds(s.kind)[s.round], n = e.target.value.trim().length; s.cmt = e.target.value;
      const cc = document.getElementById('cmt-count'), nb = document.getElementById('duel-next');
      if (cc) cc.textContent = n + ' / ' + CMT_MIN;
      if (nb && p && !p.check) nb.disabled = !s.tag || (isLab(s.kind) && cmtReq(p) && n < CMT_MIN);
    }
    const f = e.target.form;
    if (f && f.dataset.form === 'signup') {
      ui.form = Object.assign({ username: '', country: 'US', email: '', optin: false, terms: false }, ui.form || {}); const n = e.target.name;
      if (n === 'username' || n === 'email' || n === 'country') ui.form[n] = e.target.value;
      if (n === 'terms' || n === 'optin') ui.form[n] = e.target.checked;
    }
    if (e.target.dataset && e.target.dataset.bm) {
      const k = e.target.dataset.bm, b = BM.find(x => x[0] === k); ui.bm[k] = +e.target.value;
      $('#bmv-' + k).textContent = (b[6] === '$' ? '$' : '') + e.target.value + (b[6] === '%' ? '%' : ''); $('#bm-out').innerHTML = bmCalc(ui.bm); applyLang();
    }
  });

  function startSession(email) {
    session = email; store.set('ml_session', email); user = loadUser(); resetGames();
    ui.tab = 'home'; ui.puzzle = null; ui.ab = null; ui.errs = {}; ui.form = null; ui.verifyEmail = null;
    go(user.data.welcomeSpun ? 'app' : 'welcome-spin');
  }

  F.signup = f => {
    const v = {}; new FormData(f).forEach((val, k) => { v[k] = val; });
    const form = { username: (v.username || '').trim(), country: v.country || '', email: (v.email || '').trim().toLowerCase(), optin: !!v.optin, terms: !!v.terms }; ui.form = form;
    const er = {}; const us = getUsers();
    if (form.username.length < 3 || form.username.length > 20) er.username = 'Username must be 3-20 characters.';
    if (!form.country) er.country = 'Choose your country.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'Enter a valid email.';
    else if (us[form.email]) er.email = 'This email already has an account. Log in instead.';
    if (!v.password || v.password.length < 8) er.password = 'Password must be at least 8 characters.';
    if (!form.terms) er.terms = 'You must accept the Terms of Service and Privacy Policy.';
    ui.errs = er; if (Object.keys(er).length) return render();
    us[form.email] = { username: form.username, country: form.country, pw: v.password, optin: form.optin, verified: false, created: dayStr(0), data: newData() };
    saveUsers(us); ui.verifyEmail = form.email; ui.form = null; go('verify');
  };
  F.login = f => {
    const email = (f.elements.email.value || '').trim().toLowerCase(), pw = f.elements.password.value; const us = getUsers(); const u = us[email];
    if (!u || u.pw !== pw) { ui.errs = { login: 'Wrong email or password.' }; ui.form = { email }; return render(); }
    if (!u.verified) { ui.verifyEmail = email; ui.errs = {}; return go('verify'); }
    startSession(email);
  };
  F.importcode = f => {
    const brand = importTest(f.elements.code.value);
    if (!brand) { ui.errs = { ic: 'That test code is not valid. Copy it again from BrandPulse for Business.' }; return render(); }
    ui.errs = {}; sfx('win'); render(); toast('New Brand Challenge from ' + brand + ' added to your dashboard.', true);
  };
  F.brandtest = f => {
    const v = n => (f.elements[n].value || '').trim(), brand = v('brand'), q = v('q'), a = v('a'), b = v('b');
    if (!brand || !q || !a || !b) { ui.errs = { bt: 'Please fill in all four fields.' }; return render(); }
    const votes = parseInt(f.elements.votes.value, 10) || 100, mk = [].slice.call(f.querySelectorAll('input[name="market"]:checked')).map(x => x.value), market = (!mk.length || mk.indexOf('ALL') > -1) ? 'ALL' : mk.join(', ');
    const pa = 42 + (a.length * 7 + b.length * 13 + brand.length) % 26, tests = brandTests(); tests.push({ id: Date.now(), brand: brand, q: q, a: a, b: b, pa: pa, votes: votes, market: market }); writeJSON('bp_tests', tests.slice(-5));
    ui.errs = {}; sfx('win'); render(); toast('Demo test launched. Result ready (simulated).', true);
  };
  F.forgot = f => { const em = (f.elements.email.value || '').trim(); closeModal(); toast('If an account exists for ' + em + ', a reset link was sent (simulated).', true); };
  A.forgot = () => openModal('<h2>Reset your password</h2><p class="muted small">Enter your email and we will send a reset link. (Simulated in the demo.)</p><form data-form="forgot"><input type="email" name="email" placeholder="you@email.com" required><div class="row" style="margin-top:12px"><button class="btn sec" type="button" data-act="close">Cancel</button><button class="btn" type="submit">Send reset link</button></div></form>');
  A['demo-login'] = () => {
    const us = getUsers(), em = 'demo@brandpulse.test';
    if (!us[em]) { us[em] = { username: 'DemoPlayer', country: 'US', pw: 'demo-only', optin: false, verified: true, created: dayStr(0), data: newData() }; saveUsers(us); }
    startSession(em);
  };
  A['verify-now'] = () => { const us = getUsers(); if (!us[ui.verifyEmail]) return; us[ui.verifyEmail].verified = true; saveUsers(us); ui.verifiedEmail = ui.verifyEmail; go('verified'); };
  A['verified-go'] = () => { const em = ui.verifiedEmail; if (!em || !getUsers()[em]) return go('signup'); ui.verifiedEmail = null; startSession(em); };
  A.resend = () => toast('Confirmation email sent again (simulated)', true);
  A.close = closeModal;
  /* First-time welcome modal: shown once, on the first Dashboard visit after the Welcome Spin */
  function showWelcome() {
    const st = (n, t, d) => '<li><span class="wn">' + n + '</span><div><b>' + t + '</b><p class="muted small">' + d + '</p></div></li>';
    openModal('<h2>👋 <span>Welcome to BrandPulse,</span> <span data-keep>' + esc(user.username) + '</span>!</h2><p class="muted">Here is how to start earning in 3 quick steps:</p><ol class="wsteps">' +
      st(1, 'Complete your Daily Tasks & Tournament', 'Check in, vote in 3 of the 5 test categories and pick your finalist in the Brand Tournament. It takes about 2 minutes, with zero screen-outs.') +
      st(2, 'Come back for your result', 'The tournament closes once enough votes are in, usually within a few hours. We email you, or you visit again in 2-3 hours to see the result and claim your bonus Coins.') +
      st(3, 'Build trust, unlock more', 'Vote honestly and accurately to build trust. As a Trusted Reviewer (Senior) you unlock the $10 payout and Surveys and more paid invites, which are not daily and not guaranteed. Elite is for our top researchers.') +
      '</ol><button class="btn" data-act="welcome-go">Start Daily Tasks & Tournament →</button>', true);
  }
  A['welcome-go'] = () => { closeModal(); A.tab({ dataset: { tab: 'home' } }); };
  /* Level-up popups: Senior unlocks cash-out, Elite lowers the threshold and adds paid brand tests */
  function showLevelUp(i) {
    const L = LEVELS[i]; if (!L || i < 1) return;
    const st = (t, dsc) => '<li><span class="wn" data-keep>✓</span><div><b>' + t + '</b><p class="muted small">' + dsc + '</p></div></li>';
    if (i === 1) {
      openModal('<h2>🎉 <span>You reached Senior!</span></h2><p class="muted">You are now a Trusted Reviewer. PayPal and more payout methods are unlocked.</p><ol class="wsteps">' +
        st('Cash out at $10', 'Reach 20,000 Coins ($10) and you can cash out.') +
        st('Pick how you get paid', 'Receive it via PayPal Cash, or request a Prepaid Virtual Visa or an Amazon / Google Play eGift card.') +
        st('Invites to paid work', 'Paid surveys and more paid invites. As a Senior you get an email whenever a new paid invitation is ready, so you can be among the first to join. Invitations are not daily or guaranteed.') + '</ol>' +
        '<div class="status"><span>Your balance:</span> <b data-keep>' + fmt(user.data.coins) + ' / ' + fmt(L.cash) + '</b></div>' +
        '<div class="row"><button class="btn sec" data-act="close">Later</button><button class="btn" data-act="lvl-go" data-tab="rewards">See payout options →</button></div>');
    } else {
      openModal('<h2>👑 <span>You reached Elite!</span></h2><p class="muted">You are now a Top Researcher.</p><ol class="wsteps">' +
        st('Lower cash-out: $5', 'Cash out already at 10,000 Coins ($5).') +
        st('Ranked briefs', 'First access to briefs with 3 to 4 options from brands.') +
        st('Paid brand tests', 'Next to Coins, selected tournaments and brand tests show a cash reward set by the brand, added to your cash balance.') + '</ol>' +
        '<div class="row"><button class="btn sec" data-act="close">Later</button><button class="btn" data-act="lvl-go" data-tab="lab">See paid brand tests →</button></div>');
    }
  }
  A['lvl-go'] = el => { closeModal(); A.tab({ dataset: { tab: el.dataset.tab } }); }; A['pay-country'] = el => { ui.payCountry = el.dataset.c; render(); };

  /* Elite: paid brand tests and tournaments with cash rewards (dummy brands). Cash is kept in cents. */
  const CASH_MIN = 500;
  const PAID_TESTS = [
    { id: 'p1', brand: 'Zorvo', tour: true, usd: 0.5, q: 'Which tagline feels more trustworthy?', a: 'Banking in seconds', b: 'Your smart money app' },
    { id: 'p2', brand: 'Kelo Coffee', tour: false, usd: 0.3, q: 'Which pouch looks more premium?', a: 'Matte black', b: 'Kraft paper' },
    { id: 'p3', brand: 'Lumeo', tour: false, usd: 0.2, q: 'Which brand name sounds better?', a: 'Lumeo', b: 'Zorvo' }
  ];
  const usd = c => '$' + (c / 100).toFixed(2);
  function paidTests() {
    const d = user.data, dl = d.daily, cd = dl.cashDone || (dl.cashDone = {});
    if (lvlIdx() < 2) return '<div class="card"><b>👑 <span>Elite only: paid brand tests</span></b><p class="muted small" style="margin:4px 0 8px">Selected tournaments and brand tests pay real cash next to your Coins, with the reward set by the brand. Reach Elite to unlock them.</p><button class="btn sm sec" data-act="tab" data-tab="levels">See levels</button></div>';
    return '<div class="card hl"><span class="badge reward">Elite only</span><h3 style="margin:8px 0 2px">💵 <span>Paid brand tests</span></h3><p class="muted small">Real cash next to your Coins, up to $0.50 per vote.</p>' +
      PAID_TESTS.map(t => '<div class="ptest"><div class="small muted"><span data-keep>' + t.brand + '</span> <span data-keep>·</span> <span>' + (t.tour ? 'Sponsored tournament' : 'Brand test') + '</span> <span data-keep>· $' + t.usd.toFixed(2) + '</span></div><b>' + t.q + '</b>' +
        (cd[t.id] ? '<div class="status good"><span>Paid</span> <b data-keep>+$' + t.usd.toFixed(2) + '</b></div>' :
          '<div class="row"><button class="btn sec sm" data-act="paid-vote" data-id="' + t.id + '" data-k="a">' + t.a + '</button><button class="btn sec sm" data-act="paid-vote" data-id="' + t.id + '" data-k="b">' + t.b + '</button></div>') + '</div>').join('') +
      '<div class="small muted" style="margin-top:8px"><span>Cash balance:</span> <b data-keep>' + usd(d.cashC || 0) + '</b></div><div class="small muted">Cash out from $5 in the Rewards tab.</div></div>';
  }
  A['paid-vote'] = el => {
    const d = user.data, t = PAID_TESTS.find(x => x.id === el.dataset.id), cd = d.daily.cashDone || (d.daily.cashDone = {});
    if (!t || lvlIdx() < 2 || cd[t.id]) return;
    cd[t.id] = el.dataset.k; d.cashC = (d.cashC || 0) + Math.round(t.usd * 100); save(); sfx('coin'); toast('Paid test reward added!', true); render();
  };
  function cashCard() {
    const d = user.data, c = d.cashC || 0; if (lvlIdx() < 2 && !c) return '';
    const ok = c >= CASH_MIN;
    return '<div class="card"><span class="badge">Paid test earnings</span><h2 style="margin-top:8px">💵 <span>Cash from paid brand tests</span></h2><div style="display:flex;justify-content:space-between"><b>Progress</b><b style="color:var(--accent2)" data-keep>' + usd(c) + ' / $5.00</b></div><div class="bar"><i style="width:' + Math.min(100, c / CASH_MIN * 100) + '%"></i></div>' +
      '<div class="small muted">' + (ok ? 'You can cash out now via PayPal!' : 'Earn more cash to reach $5.00.') + '</div><button class="btn' + (ok ? '' : ' sec') + '" data-act="cash-out"' + (ok ? '' : ' disabled') + '>Cash out via PayPal</button></div>';
  }
  A['cash-out'] = () => {
    const c = user.data.cashC || 0; if (c < CASH_MIN) return toast('You need $5.00 to cash out', true);
    openModal('<h2><span>Cash out</span> <b data-keep>' + usd(c) + '</b> <span>via PayPal?</span></h2><p class="muted">This sends your paid-test earnings to your PayPal email. Simulated in this demo, nothing is sent.</p><div class="row"><button class="btn sec" data-act="close">Cancel</button><button class="btn" data-act="cash-confirm">Confirm</button></div>');
  };
  A['cash-confirm'] = () => {
    const d = user.data, c = d.cashC || 0; if (c < CASH_MIN) return closeModal();
    d.cashC = 0; d.redemptions.push({ id: 'cash', name: usd(c) + ' PayPal Cash (paid brand tests)', date: today() }); save();
    openModal('<div class="center"><div style="font-size:48px">💵</div><h2>Cash requested!</h2><p><b data-keep>' + usd(c) + '</b> <span>will be sent to your PayPal email within 24 hours (simulated in this demo, nothing is sent).</span></p></div><button class="btn" data-act="close-render">Great</button>');
  };
  A.back = () => go(ui.prev && ui.prev !== ui.route && ROUTES.indexOf(ui.prev) > -1 ? ui.prev : 'home');
  A['ads-toggle'] = () => { try { localStorage.setItem('ml_ads', adsOn() ? 'off' : 'on'); } catch (e) { } sfx('tap'); render(); toast(adsOn() ? 'Sponsored links shown' : 'Sponsored links hidden', true); };
  A['sp-open'] = () => {
    if (lvlIdx() < 1) return; const sp = user.data.sp || {}, q = sp.q || {}, yrs = []; for (let y = 2008; y >= 1940; y--) yrs.push(String(y));
    openModal('<h2>Your Senior profile</h2><p class="small muted">A few short details so we can invite you to surveys that fit you. We never show your answers individually to brands. You can edit or delete them at any time.</p>' +
      spSel('sp-g', 'Gender', SP_GENDER, sp.g) + spSel('sp-y', 'Birth year', yrs, sp.y) + spSel('sp-w', 'Work status', SP_WORK, sp.w) +
      SP_Q.map(x => spSel('sp-q-' + x[0], x[1], SP_YN, q[x[0]])).join('') +
      '<div id="sp-err" class="small" style="color:#C0392B;margin-top:8px"></div><div class="row" style="margin-top:12px"><button class="btn sec" data-act="close">Cancel</button><button class="btn" data-act="sp-save">' + (user.data.spPaid ? 'Save' : 'Save · +100 Coins') + '</button></div>');
  };
  A['sp-save'] = () => {
    const g = $('#sp-g').value, y = $('#sp-y').value, w = $('#sp-w').value;
    if (!g || !y || !w) { $('#sp-err').textContent = 'Please choose your gender, birth year and work status.'; return; }
    const q = {}; SP_Q.forEach(x => { q[x[0]] = $('#sp-q-' + x[0]).value; });
    const d = user.data; d.sp = { g: g, y: y, w: w, q: q };
    let msg = 'Profile saved';
    if (!d.spPaid) { d.spPaid = 1; d.coins += 100; msg = 'Profile saved. +100 Coins'; }
    save(); closeModal(); sfx('win'); render(); toast(msg, true);
  };
  A['sp-del'] = () => openModal('<h2>Delete your profile data?</h2><p>This erases your gender, birth year, work status and survey answers. Your Coins and account stay. You will not get the +100 Coins again.</p><div class="row"><button class="btn sec" data-act="close">Cancel</button><button class="btn danger" data-act="sp-del-ok">Delete</button></div>');
  A['sp-del-ok'] = () => { delete user.data.sp; save(); closeModal(); render(); toast('Profile data deleted', true); };
  A['lab-ind'] = el => { ui.labInd = el.dataset.v; sfx('tap'); render(); };
  A['inv-start'] = el => { if (lvlIdx() < 1) return; ui.inv = { id: el.dataset.id, i: 0 }; ui.tab = 'invites'; sfx('tap'); render(); window.scrollTo(0, 0); };
  A['inv-quit'] = () => { ui.inv = null; ui.tab = 'home'; render(); window.scrollTo(0, 0); };
  A['inv-ans'] = () => { const c = INVITES.filter(x => x.id === (ui.inv || {}).id)[0]; if (!c) return; ui.inv.i++; sfx('tap'); if (ui.inv.i >= c.q.length) { const d = user.data; (d.inv || (d.inv = { done: [] })).done.push(c.id); ui.inv = null; ui.tab = 'home'; award(c.coins, 'Paid invite'); save(); window.scrollTo(0, 0); } render(); };
  A['win-wk'] = el => { ui.winWk = +el.dataset.w; sfx('tap'); render(); };
  A['win-all'] = () => { ui.winAll = !ui.winAll; sfx('tap'); render(); };
  A['win-comment'] = () => { const d = user.data, last = d.drop.results[d.drop.results.length - 1], ci = document.getElementById('win-cmt'), t = ci ? ci.value.trim().slice(0, 140) : ''; if (!last || !last.won || !t) return toast('Write a short comment first', true); last.cmt = t; save(); sfx('win'); toast('Comment posted', true); render(); };
  A['pool-info'] = () => { ui.poolInfo = !ui.poolInfo; sfx('tap'); render(); };
  A.sound = () => { soundOn = !soundOn; store.set('ml_sound', soundOn ? 'on' : 'off'); sfx('tap'); render(); };

  function shareText() {
    const d = user.data, list = tasksList(), n = list.filter(t => t.done).length, icons = ['☀️', '🏷️', '🛒', '🎮', '💬', '🗳️'];
    return 'BrandPulse #' + (dayIdx() + 1) + ' 🔥' + d.streak + '\n' + list.map(t => t.done ? '🟧' : '⬛').join('') + ' ' + n + '/' + list.length + '\n' +
      list.map((t, i) => icons[i] + (t.done ? '✅' : '⬜')).join(' ') + '\n🪙 ' + fmt(d.coins) + ' Coins\nPlay: https://brandpulse.example';
  }
  setInterval(() => { document.querySelectorAll('.cd-big').forEach(el => { el.textContent = countdown(); }); }, 30000);
  A.share = () => openModal('<h2>Share your score</h2><pre class="share" id="share-text">' + esc(shareText()) + '</pre><div class="row"><button class="btn sec" data-act="close">Close</button><button class="btn" data-act="share-copy">📋 Copy</button></div>');
  A['share-copy'] = () => {
    const txt = ($('#share-text') || {}).textContent || ''; const ok = () => toast('Score copied to clipboard!', true);
    const fb = () => { try { const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); ok(); } catch (e) { toast('Select the text and press Ctrl+C', true); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, fb); else fb();
  };

  A.menu = () => { ui.menu = !ui.menu; render(); };
  A.tab = el => { ui.tFlow = null; resetGames(); ui.menu = false; ui.tab = el.dataset.tab; ui.puzzle = null; render(); window.scrollTo(0, 0); };
  A['open-puzzle'] = el => { resetGames(); ui.puzzle = el.dataset.id; ui.last = null; render(); window.scrollTo(0, 0); };
  A['back-puzzle'] = () => { resetGames(); ui.puzzle = null; render(); window.scrollTo(0, 0); };
  A['task-go'] = el => { const g = el.dataset.go; ui.tFlow = null; resetGames(); ui.puzzle = null; if (g === 'tourn') ui.tab = 'tourn'; else { ui.tab = 'lab'; ui.duel = newDuel(g); } render(); window.scrollTo(0, 0); };
  const TEXT_TAGS = ['More Memorable', 'Clearer Message', 'More Trustworthy'], CMT_BONUS = 5, CMT_DAILY_MAX = 10;
  const newDuel = kind => ({ kind: kind, round: 0, picked: null, tag: null, warn: false, done: false, paid: 0, real: 0, bonus: 0 });
  A['duel-start'] = el => { resetGames(); ui.menu = false; ui.tab = 'lab'; ui.duel = newDuel(el.dataset.kind); render(); window.scrollTo(0, 0); };
  A['duel-exit'] = () => { ui.duel = null; ui.tab = 'home'; render(); window.scrollTo(0, 0); };
  A['duel-pick'] = el => {
    const s = ui.duel; if (!s || s.picked) return; const p = duelRounds(s.kind)[s.round], k = el.dataset.k;
    if (p.check && k !== p.correct) { s.warn = true; sfx('fail'); return render(); }
    s.picked = k; s.warn = false; sfx('tap');
    if (!p.check) {
      const vi = 'abcd'.indexOf(k), v = user.data.votes[p.id] || [0, 0]; v[vi] = (v[vi] || 0) + 1; user.data.votes[p.id] = v; user.data.totals.votes++;
      const dl = user.data.daily, idx = s.real++;
      if (idx >= (dl.paid[s.kind] || 0)) { dl.paid[s.kind] = idx + 1; s.paid += award(s.kind === 'brand' ? brandPts() : (isLab(s.kind) || s.kind === 'slogan') ? votePts(s.kind) : VOTE_PTS, s.kind === 'brand' ? 'Sponsored vote' : 'Vote'); }
      save();
    }
    render();
  };
  A['duel-tag'] = el => { const s = ui.duel; if (!s || !s.picked || s.tag) return; const ci = document.getElementById('duel-cmt'); if (ci) s.cmt = ci.value; s.tag = el.dataset.t; user.data.tags[s.tag] = (user.data.tags[s.tag] || 0) + 1; save(); sfx('tap'); render(); };
  A['duel-next'] = () => {
    const s = ui.duel; if (!s || !s.picked) return; const rounds = duelRounds(s.kind);
    if (!rounds[s.round].check && !s.tag) return;
    const reqNow = (isLab(s.kind) || s.kind === 'brand') && !rounds[s.round].check && cmtReq(rounds[s.round]);
    { const ci = document.getElementById('duel-cmt'), txt = ((ci ? ci.value : s.cmt) || '').trim(), words = txt.split(/\s+/).filter(Boolean).length, dl = user.data.daily, seen = user.data.cmts || (user.data.cmts = []);
      if (reqNow && txt.length < CMT_MIN) return;
      if (s.kind === 'brand' && txt && !rounds[s.round].check) { try { const bn0 = brandTests().slice(-1)[0], op = JSON.parse(localStorage.getItem('bp_opinions') || '[]'); op.push({ brand: bn0 ? bn0.brand : '', text: txt, date: today() }); localStorage.setItem('bp_opinions', JSON.stringify(op.slice(-50))); } catch (x) { /* storage unavailable */ } }
      if (!rounds[s.round].check && !reqNow && words >= 3 && !seen.includes(txt.toLowerCase()) && (dl.cmtN || 0) < CMT_DAILY_MAX) { seen.push(txt.toLowerCase()); if (seen.length > 200) seen.shift(); dl.cmtN = (dl.cmtN || 0) + 1; award(CMT_BONUS, 'Comment bonus'); if (dl.cmtN >= 4 && !dl.qday) { dl.qday = 1; const dd = user.data; dd.trust = (dd.trust || 0) + 1; dd.xpTotal = (dd.xpTotal || 0) + 150; dd.coins += 150; } } s.cmt = ''; }
    if (s.round < rounds.length - 1) { s.round++; s.picked = null; s.tag = null; s.warn = false; }
    else { s.done = true; const dl = user.data.daily; if (!dl[s.kind]) { dl[s.kind] = true; const bn = (isLab(s.kind) || s.kind === 'slogan') ? catBonus(s.kind) : EXTRA[s.kind] ? BONUS_TASKS.find(b => b.id === s.kind).bonus : 0; if (bn) s.bonus = award(bn, 'Task complete'); } save(); }
    render(); window.scrollTo(0, 0);
  };
  A['tourn-pick'] = el => {
    const d = user.data, dl = d.daily; if (dl.tourn) return; const pair = tPair();
    d.tHist.push({ date: today(), pid: pair.id, pick: el.dataset.k, claimed: false, won: null }); dl.tourn = true; d.totals.votes++;
    award(TOURN_PICK, 'Tournament pick'); sfx('win'); save(); render();
  };
  A['tourn-spin'] = () => {
    const s = ui.tSpin; if (!s) return; ui.tSpin = null;
    const won = Math.random() < 0.5; if (ui.tFlow) ui.tFlow.spin = { won, amt: s.amt };
    if (won) { award(s.amt, 'Bonus spin: doubled!', true); sfx('win'); } else sfx('fail');
    save(); render();
  };
  A['tourn-spin-ok'] = () => { ui.tFlow = null; render(); };
  A['tourn-claim'] = el => {
    const h = user.data.tHist.filter(x => x.date === el.dataset.d && !x.claimed)[0]; if (!h) return;
    const p = tById(h.pid), won = h.pick === p.win; h.claimed = true; h.won = won;
    const amt = h.amt || (won ? 200 + 25 * Math.floor(Math.random() * 5) : TOURN_LOSE); h.amt = amt;
    award(amt, won ? 'Winning pick' : 'Thanks for voting', true); ui.tSpinRes = null; ui.tSpin = null; ui.tFlow = { won, amt, spin: null }; if (won && (!user.data.tSpinSeen || Math.random() < 0.5)) { ui.tSpin = { amt }; user.data.tSpinSeen = true; } sfx('win'); save(); render(); window.scrollTo(0, 0);
  };
  A['email-results'] = () => { closeModal(); ui.tab = 'tourn'; render(); window.scrollTo(0, 0); };
  A['email-unsub'] = () => { user.optin = false; save(); closeModal(); toast('You are unsubscribed from result emails', true); };

  function onPuzzleSolved(id) { sfx('win');
    const d = user.data, reward = id === 'safe' ? SAFE_REWARD : PUZZLES[id].reward;
    if (!d.daily[id]) { d.daily[id] = true; d.totals.puzzles++; ui.last = { id, amt: award(reward, 'Puzzle solved') }; } else ui.last = { id, amt: 0 };
    save();
  }
  A['mp-tap'] = el => {
    const mp = ui.mp; if (!mp || mp.solved) return;
    const ti = +el.dataset.ti, si = el.dataset.si, t = mp.toks[ti], isD = t.k === 'd', idx = isD ? +si : 0;
    const get = () => isD ? t.m[idx] : t.v, set = v => { if (isD) t.m[idx] = v; else t.v = v; };
    mp.bad = false; sfx('tap');
    if (!mp.held) {
      if (get()) { set(false); mp.held = { ti, si }; mp.msg = 'Matchstick picked up. Tap an empty spot to place it.'; }
    } else if (get()) { mp.msg = 'You are already holding a matchstick. Place it first.'; mp.bad = true; }
    else {
      set(true); mp.held = null; const r = mpEval(mp);
      if (r.moves === 0) mp.msg = 'Back where it started. Try a different move.';
      else if (r.moves > 1) { mp.msg = 'Only 1 matchstick may move. Press Reset and try again.'; mp.bad = true; sfx('fail'); }
      else if (r.ok) { mp.solved = true; mp.msg = ''; onPuzzleSolved(ui.puzzle); }
      else { mp.msg = 'Not a true equation yet. Try a different move.'; mp.bad = true; sfx('fail'); }
    }
    render();
  };
  A['mp-hint'] = () => { if (ui.mp) { ui.mp.hint = Math.min(3, ui.mp.hint + 1); render(); } };
  A['mp-reset'] = () => { if (ui.mp) { ui.mp = mpInit(ui.mp.def); render(); } };

  A['safe-up'] = el => { const s = ui.safe, i = +el.dataset.i; s.d[i] = (s.d[i] + 1) % 10; s.msg = ''; sfx('tap'); render(); };
  A['safe-down'] = el => { const s = ui.safe, i = +el.dataset.i; s.d[i] = (s.d[i] + 9) % 10; s.msg = ''; sfx('tap'); render(); };
  A['safe-try'] = () => {
    const s = ui.safe; s.tries++;
    if (safeSet().every(c => clueOK(s.d, c))) { s.solved = true; s.msg = ''; onPuzzleSolved('safe'); }
    else { const bad = safeSet().findIndex(c => !clueOK(s.d, c)); sfx('fail'); s.msg = 'Locked. Your code breaks clue ' + (bad + 1) + '. Re-read it and try again.'; }
    render();
  };

  A['ab-start'] = () => { ui.ab = { round: 0, picked: null, warn: false, done: false, paid: 0 }; render(); window.scrollTo(0, 0); };
  A['ab-exit'] = () => { ui.ab = null; render(); };
  A['ab-pick'] = el => {
    const ab = ui.ab; if (!ab || ab.picked) return; const p = PAIRS[ab.round], k = el.dataset.k;
    if (p.check && k !== p.correct) { ab.warn = true; sfx('fail'); return render(); }
    ab.picked = k; ab.warn = false; sfx('tap');
    if (!p.check) { const v = user.data.votes[p.id] || [0, 0]; v[k === 'a' ? 0 : 1]++; user.data.votes[p.id] = v; user.data.totals.votes++; save(); }
    render();
  };
  A['ab-next'] = () => {
    const ab = ui.ab; if (!ab || !ab.picked) return;
    if (ab.round < 4) { ab.round++; ab.picked = null; ab.warn = false; }
    else { ab.done = true; if (!user.data.daily.ab) { user.data.daily.ab = true; ab.paid = award(150, 'A/B Brand Lab'); } save(); }
    render(); window.scrollTo(0, 0);
  };

  /* ---------- Quick games logic + new actions ---------- */
  function stopTimers() { if (ui.timer) { clearInterval(ui.timer); ui.timer = null; } (ui.tos || []).forEach(clearTimeout); ui.tos = []; }
  function resetGames() { ui.duel = null; stopTimers(); ui.odd = null; ui.seq = null; ui.mp = null; ui.safe = null; }
  A['intro-ok'] = () => { user.data.seenIntro = true; save(); render(); };
  A['intro-show'] = () => { user.data.seenIntro = false; save(); render(); window.scrollTo(0, 0); };
  A['start-next'] = () => {
    const nx = tasksList().find(t => !t.done); if (!nx) return;
    if (nx.id === 'checkin') { checkIn(); render(); } else A['task-go']({ dataset: { go: nx.go } });
  };

  function oddFinish() {
    stopTimers(); const s = ui.odd, d = user.data; s.phase = 'over'; s.paid = 0; s.first = false; d.totals.games++;
    if (s.score >= 5 && !d.daily.quick) { d.daily.quick = true; s.paid = award(Math.min(150, s.score * 10), 'Odd One Out'); s.first = true; }
    save(); render();
  }
  A['odd-start'] = () => {
    stopTimers(); ui.odd = { phase: 'play', score: 0, left: 30, board: oddBoard(0), msg: '', paid: 0 };
    ui.timer = setInterval(() => {
      const s = ui.odd; if (!s || s.phase !== 'play') return stopTimers();
      s.left--; const t = $('#odd-time'); if (t) t.textContent = '⏱ ' + Math.max(0, s.left) + 's';
      if (s.left <= 0) oddFinish();
    }, 1000);
    render();
  };
  A['odd-tap'] = el => {
    const s = ui.odd; if (!s || s.phase !== 'play') return;
    if (+el.dataset.i === s.board.idx) { s.score++; s.msg = ''; sfx('tap'); } else { sfx('fail'); s.score = Math.max(0, s.score - 1); s.msg = 'Not that one! -1'; }
    s.board = oddBoard(s.score); render();
  };

  function seqFlash(i) { sfx('pad' + i);
    const el = document.querySelector('.pad[data-i="' + i + '"]');
    if (el) { el.classList.add('lit'); ui.tos.push(setTimeout(() => el.classList.remove('lit'), 360)); }
  }
  function seqPlay() {
    stopTimers(); const s = ui.seq; s.phase = 'show'; s.pos = 0; render();
    s.seq.forEach((p, i) => ui.tos.push(setTimeout(() => seqFlash(p), 800 + i * 650)));
    ui.tos.push(setTimeout(() => { s.phase = 'input'; render(); }, 800 + s.seq.length * 650));
  }
  function seqFinish() {
    stopTimers(); const s = ui.seq, d = user.data, done = s.seq.length - 1; s.phase = 'over'; s.paid = 0; s.first = false; d.totals.games++;
    if (done >= 3 && !d.daily.quick) { d.daily.quick = true; s.paid = award(Math.min(150, done * 20), 'Sequence Memory'); s.first = true; }
    save(); render();
  }
  A['seq-start'] = () => { stopTimers(); ui.seq = { phase: 'show', seq: [Math.floor(Math.random() * 4)], pos: 0, paid: 0 }; seqPlay(); };
  A['seq-tap'] = el => {
    const s = ui.seq; if (!s || s.phase !== 'input') return; const i = +el.dataset.i;
    if (i !== s.seq[s.pos]) return seqFinish();
    seqFlash(i); s.pos++; const pr = $('#seq-prog'); if (pr) pr.textContent = s.pos + ' / ' + s.seq.length;
    if (s.pos === s.seq.length) {
      s.phase = 'wait'; s.seq.push(Math.floor(Math.random() * 4)); const st = $('#seq-status'); if (st) st.textContent = tr('✅ Correct! Get ready...', true);
      ui.tos.push(setTimeout(seqPlay, 900));
    }
  };

  A.checkin = () => { checkIn(); render(); };
  A['cur-toggle'] = () => { user.data.showUsd = !user.data.showUsd; save(); render(); }; function chestAmt() { return 50; } A.chest = () => { const d = user.data; if (d.daily.chest) return; d.daily.chest = true; d.daily.spin = true; award(chestAmt(), 'Daily Chest'); render(); if (tasksList().some(x => !x.done)) A['start-next'](); };
  A['spin-daily'] = () => { if (!user.data.daily.spin) openWheel('daily'); };
  A['wheel-spin'] = () => {
    const w = ui.wheel; if (!w || w.busy || w.spun) return; w.busy = true;
    const d = user.data, idx = pickSegment(), seg = WHEEL[idx];
    if (w.kind === 'welcome') d.welcomeSpun = true; else d.daily.spin = true;
    let msg;
    if (seg.coins) { ensureWeek(); d.coins += seg.coins; d.xpTotal = (d.xpTotal || 0) + seg.coins; d.weeklyXP = (d.weeklyXP || 0) + seg.coins; if (d.drop) d.drop.earned = (d.drop.earned || 0) + seg.coins; msg = '🎉 You won ' + fmt(seg.coins) + ' Coins' + (seg.coins === 500 ? ' (JACKPOT)!' : '!'); }
    else if (seg.boost) { d.boost = true; msg = '⚡ 2x Boost! Your next reward counts double.'; }
    else { d.shield += 1; msg = '🛡️ Streak Shield! It protects one missed day.'; }
    save();
    const deg = 360 * 6 + (360 - (idx * 60 + 30)) + rnd(-18, 18);
    const wh = $('#wheel'); wh.style.transition = 'transform 4s cubic-bezier(.12,.6,.1,1)'; wh.style.transform = 'rotate(' + deg + 'deg)';
    const btn = $('#wheel-btn'); btn.disabled = true; btn.textContent = tr('Spinning...', true); spinTicks();
    setTimeout(() => {
      w.spun = true; w.busy = false; sfx('win'); const win = $('#win'); if (win) win.textContent = tr(msg, true);
      const b = $('#wheel-btn'); if (b) { b.disabled = false; b.textContent = tr('Continue', true); b.dataset.act = 'wheel-close'; }
    }, 4300);
  };
  A['wheel-close'] = () => { const k = ui.wheel && ui.wheel.kind; closeModal(); ui.wheel = null; if (k === 'welcome') go('app'); else render(); };

  A.redeem = el => {
    const r = payItems(user.country).find(x => x.id === el.dataset.id) || rewardsFor(user.country).find(x => x.id === el.dataset.id) || REWARDS.find(x => x.id === el.dataset.id), c = user.data.coins;
    const TH = lvl().cash; if (!TH) { toast('Reach Senior level to unlock vouchers', true); return; }
    if (c < TH) { toast('You need ' + fmt(TH - c) + ' more Coins', true); return; }
    ui.redeem = r;
    openModal('<h2>Redeem $' + lvl().usd + ' ' + r.name + '?</h2><p>This uses <b>' + fmt(TH) + ' Coins</b>. Your balance after: <b>' + fmt(c - TH) + '</b>.</p><div class="row"><button class="btn sec" data-act="close">Cancel</button><button class="btn" data-act="redeem-confirm">Confirm</button></div>');
  };
  A['redeem-confirm'] = () => {
    const r = ui.redeem, d = user.data, TH = lvl().cash; if (!r || !TH || d.coins < TH) return closeModal();
    const nm = '$' + lvl().usd + ' ' + r.name;
    d.coins -= TH; d.redemptions.push({ id: r.id, name: nm, date: today() }); save();
    openModal('<div class="center"><div style="font-size:48px">🎁</div><h2>Reward requested!</h2><p><b>' + nm + '</b> will be delivered automatically to <b>' + esc(session) + '</b> within 24 hours via Tremendous eGift digital delivery (simulated in this demo, nothing is sent).</p></div><button class="btn" data-act="close-render">Great</button>');
  };
  A['close-render'] = () => { closeModal(); render(); };

  A['draw-info'] = () => {
    const Q = qualAmt(), earned = (user.data.drop && user.data.drop.earned) || 0, ent = entriesNow(), e2 = Math.max(0, Math.min(EXTRA2, earned - Q));
    const bar = (a, b) => '<div class="bar"><i style="width:' + Math.min(100, a / b * 100) + '%"></i></div>';
    openModal('<h2>🎟️ Weekly Draw status</h2>' +
      '<div class="card hl center"><div class="small muted"><span>Ends in:</span></div><div id="cd-live" style="font-size:28px;font-weight:800" data-keep>' + countdown() + '</div><div class="small muted"><span>Next draw:</span> <b data-keep>Tue 20:00 UTC</b>' + (drawLocal() ? ' · <span>Your time:</span> <b data-keep>' + esc(drawLocal()) + '</b>' : '') + '</div></div>' +
      '<div style="margin:12px 0"><b>' + (ent === 2 ? '2/2 Max Chance Active' : ent === 1 ? '1/2 Entries Active' : '0/2 Entries Active') + '</b></div>' +
      (claimableNow() > 0 ? '<div style="margin:0 0 12px">' + claimBtn('wide') + '</div>' : '') +
      (ent === 0 ? '<div style="display:flex;justify-content:space-between"><b>Unlock entries</b><b data-keep>' + fmt(Math.min(earned, Q)) + ' / ' + fmt(Q) + '</b></div>' + bar(earned, Q)
        : '<div style="display:flex;justify-content:space-between;gap:8px"><b>+1,000 Coins for 2x Win Chance — Max 2/2 Entries</b><b data-keep>' + fmt(e2) + ' / ' + fmt(EXTRA2) + '</b></div>' + bar(e2, EXTRA2)) +
      '<div class="small muted" style="margin-top:10px"><b>Fair Draw Guarantee:</b> <span>Having 2 entries doubles your odds of winning, and each user can win at most 1 prize per weekly draw so 50 unique reviewers win every Tuesday.</span></div>' +
      '<div class="row" style="margin-top:14px"><button class="btn sec" data-act="close">Close</button><button class="btn" data-act="draw-go">Open Rewards</button></div>');
    clearInterval(window.__cdTimer); window.__cdTimer = setInterval(() => { const el = document.getElementById('cd-live'); if (!el) return clearInterval(window.__cdTimer); el.textContent = countdown(); }, 15000);
  };
  A['claim-locked'] = el => toast('🔒 Earn ' + fmt(+el.dataset.need || 0) + ' more Coins this week to unlock this entry. Daily tasks, Brand Lab votes, the Tournament and the Daily Spin all count.', true);
  A['claim-entry'] = () => {
    ensureWeek(); const d = user.data; if (claimableNow() <= 0) return;
    const cost = entryCost(); if (d.coins < cost) return toast('You need ' + fmt(cost) + ' Coins in your balance to claim this entry', true);
    d.coins -= cost; d.drop.claimed = (d.drop.claimed || 0) + 1; d.drop.entries = entriesNow(); save(); sfx('win'); closeModal();
    toast(d.drop.claimed === 1 ? '🎟️ Entry claimed (−' + fmt(cost) + ' Coins)! You are in Tuesday\'s $500 draw (1/2).' : '🎟️ 2x Boost claimed (−' + fmt(cost) + ' Coins)! Your chances are doubled (2/2).', true); render();
  };
  A['draw-go'] = () => { closeModal(); ui.tFlow = null; resetGames(); ui.tab = 'rewards'; ui.puzzle = null; render(); window.scrollTo(0, 0); };
  A['drop-enter'] = () => { return toast('Entries are earned by staying active', true);
    const d = user.data; ensureWeek();
    if (!qualified()) return toast('Earn more Coins this week to unlock Weekly Drop entries', true);
    if (d.drop.entries >= DROP.max) return toast('You reached the weekly limit of ' + DROP.max + ' entries', true);
    if (d.coins < DROP.cost) return toast('You need ' + fmt(DROP.cost - d.coins) + ' more Coins to enter', true);
    d.coins -= DROP.cost; d.drop.entries++; save(); sfx('coin'); toast('🎟️ Entry added! Good luck in Tuesday\'s draw', true); render();
  };
  A.avatar = el => { user.avatar = +el.dataset.i || 0; save(); render(); };
  A['demo-daily'] = () => { const d = user.data; if (d.daily.checkin && CATS.every(k => d.daily[k])) { d.dayOffset += 1; resetGames(); ui.puzzle = null; ui.ab = null; ensureDay(); } ensureWeek(); checkIn(); let sum = 0, n = 0; CATS.forEach(k => { if (!d.daily[k]) { d.daily[k] = true; sum += catUp(k); n++; } }); if (sum) award(sum, 'Daily tests (demo)'); save(); sfx('win'); ui.tab = 'home'; render(); window.scrollTo(0, 0); toast(n ? 'Demo: all daily tests done. Next: open your Daily Chest!' : 'Today\'s voting is already complete', true); }; A['demo-1500'] = () => { const d = user.data; ensureWeek(); const need = Math.max(0, qualAmt() - ((d.drop && d.drop.earned) || 0)); if (need > 0) award(need, 'Weekly goal (demo)', true); if (d.coins < qualAmt() && entriesNow() === 0) d.coins = qualAmt(); save(); sfx('win'); ui.tab = 'rewards'; render(); window.scrollTo(0, 0); toast(need > 0 ? 'Demo: weekly goal reached. Claim your entry now!' : 'Weekly goal is already reached', true); };
  A['demo-level'] = () => { const d = user.data, n = LEVELS[lvlIdx() + 1]; if (!n) return toast('You are already Elite', true); d.xpTotal = Math.max(d.xpTotal || 0, n.xp); d.trust = Math.max(d.trust || 0, n.trust); save(); sfx('win'); render(); showLevelUp(lvlIdx()); };
  A['demo-draw'] = () => {
    const d = user.data; ensureWeek();
    if (!d.drop.entries) return toast('Enter the Weekly Drop first (Rewards tab)', true);
    d.drop.results.push({ wk: d.drop.wk, entries: d.drop.entries, won: true, prize: 20 }); d.redemptions.push({ id: 'drop', name: '$20 Gift Card (Weekly Drop win)', date: today() }); d.drop.entries = 0; save(); sfx('win');
    openModal('<div class="center"><div style="font-size:48px">🎉</div><h2>You won the Weekly Drop!</h2><p>Demo draw: you are one of the 50 winners of a <b>$5 gift card</b>. It will be delivered to <b>' + esc(session) + '</b> within 24 hours (simulated).</p></div><button class="btn" data-act="close-render">Great</button>');
  };
  A.lb = el => { ui.lb = el.dataset.v; render(); };
  A['copy-ref'] = () => {
    const txt = ($('#ref-text') || {}).textContent || '';
    const ok = () => toast('Link copied!', true);
    const fb = () => { try { const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); ok(); } catch (e) { toast('Press Ctrl+C to copy', true); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, fb); else fb();
  };
  A['add-coins'] = () => { user.data.coins += 20000; save(); toast('+20,000 test Coins added', true); render(); };
  /* Demo shortcut: pick for the player if needed, close the round and show the result email regardless of opt-in */
  A['demo-round'] = () => {
    const d = user.data;
    if (!d.daily.tourn) A['tourn-pick']({ dataset: { k: Math.random() < 0.5 ? 'a' : 'b' } });
    d.dayOffset += 1; resetGames(); ui.puzzle = null; ui.ab = null; save(); render();
    openModal(emailHTML());
  };
  A['new-day'] = () => {
    user.data.dayOffset += 1; resetGames(); ui.puzzle = null; ui.ab = null; save(); render();
    if (pendingResults().length && user.optin) openModal(emailHTML()); else if (pendingResults().length) toast('A new day has started. Your tournament result is ready.', true); else toast('A new day has started', true);
  };
  function emailHTML() {
    return '<h2>📥 Inbox (simulated)</h2><div class="mail"><div class="from">From: BrandPulse &lt;no-reply@brandpulse.example&gt;<br><span>To:</span> ' + esc(session) + '<br>Subject: 🏆 Your Brand Tournament result is in!</div>' +
      '<p><b>The community has voted.</b></p><p>Yesterday\'s Brand Tournament has closed. Open the app to see the community result and claim your Coins.</p>' +
      '<button class="btn" data-act="email-results">See my result</button>' +
      '<p class="small" style="color:#6b7690;margin:12px 0 0">You get this email because you opted in. <button class="linkbtn" data-act="email-unsub">Unsubscribe in 1 click</button><br>BrandPulse Demo Ltd, Example Street 1, 1000 Demo City (dummy address). Nothing is actually sent.</p></div>' +
      '<div class="row" style="margin-top:12px"><button class="btn sec" data-act="close">Close</button></div>';
  }
  A.logout = () => { resetGames(); session = null; user = null; store.del('ml_session'); go('home'); };
  A.delete = () => openModal('<h2>Delete everything?</h2><p>This permanently erases your account, Coins, streak and votes from this browser. It cannot be undone.</p><div class="row"><button class="btn sec" data-act="close">Cancel</button><button class="btn danger" data-act="delete-confirm">Delete</button></div>');
  A['delete-confirm'] = () => { store.wipe(); session = null; user = null; closeModal(); ui.form = null; ui.errs = {}; cookieBanner(); go('signup'); toast('Your account and data were deleted', true); };

  /* ---------- Cookie consent (banner, preferences, Google Consent Mode v2 signals) ---------- */
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', wait_for_update: 500 });
  function getConsent() {
    const raw = store.get('ml_cookie'); if (!raw) return null;
    try { const c = JSON.parse(raw); if (c && typeof c === 'object') return c; } catch (e) { /* legacy string value */ }
    return raw === 'all' ? { analytics: true, ads: true } : { analytics: false, ads: false };
  }
  function applyConsent(c) {
    const g = x => x ? 'granted' : 'denied';
    gtag('consent', 'update', { ad_storage: g(c.ads), ad_user_data: g(c.ads), ad_personalization: g(c.ads), analytics_storage: g(c.analytics) });
    /* A real build would load the AdSense script here, only when c.ads is true. */
  }
  function setConsent(c) { store.set('ml_cookie', JSON.stringify(c)); applyConsent(c); cookieBanner(); }
  function cookieBanner() {
    if (getConsent()) { $('#cookie-root').innerHTML = ''; return; }
    $('#cookie-root').innerHTML = '<div class="cookie" role="dialog" aria-label="Cookie consent"><p>We use essential storage to run this app. With your consent we would also use analytics and advertising cookies (Google AdSense). Read our <a href="#cookies">Cookie Policy</a>.</p>' +
      '<div class="cookie-btns"><button class="btn sm" data-act="cookie-all">Accept All</button><button class="btn sm sec" data-act="cookie-reject">Reject Non-Essential</button><button class="btn sm ghost" data-act="cookie-settings">Customize</button></div></div>';
    applyLang();
  }
  A['cookie-all'] = () => { setConsent({ analytics: true, ads: true }); closeModal(); toast('Cookie preferences saved: all cookies', true); };
  A['cookie-reject'] = () => { setConsent({ analytics: false, ads: false }); closeModal(); toast('Cookie preferences saved: essential only', true); };
  A['cookie-save'] = () => { setConsent({ analytics: $('#ck-an').checked, ads: $('#ck-ad').checked }); closeModal(); toast('Cookie preferences saved', true); };
  A['cookie-settings'] = () => {
    const c = getConsent() || { analytics: false, ads: false };
    openModal('<h2>Cookie preferences</h2><p class="muted small">Choose which cookies we may use. You can change this any time from the footer.</p>' +
      '<div class="ck"><div><b>Essential</b><div class="small muted">Needed to run the app: login, progress and this choice. Always on.</div></div><input type="checkbox" checked disabled aria-label="Essential"></div>' +
      '<div class="ck"><div><b>Analytics</b><div class="small muted">Anonymous usage statistics (analytics_storage).</div></div><input type="checkbox" id="ck-an" aria-label="Analytics"' + (c.analytics ? ' checked' : '') + '></div>' +
      '<div class="ck"><div><b>Advertising</b><div class="small muted">Google AdSense ads and personalization (ad_storage, ad_user_data, ad_personalization).</div></div><input type="checkbox" id="ck-ad" aria-label="Advertising"' + (c.ads ? ' checked' : '') + '></div>' +
      '<div class="row" style="margin-top:14px"><button class="btn sec" data-act="cookie-reject">Reject non-essential</button><button class="btn" data-act="cookie-save">Save preferences</button></div>');
    applyLang();
  };

  /* =========================================================
     11. Render + boot
     ========================================================= */
  /* =========================================================
     Translations (i18n): English is the source text. Each row of TR is [English, Srpski, Deutsch, Espanol, Portugues, Francais].
     Text nodes, placeholders and aria labels are translated after every render; elements marked data-t are translated as a whole sentence.
     ========================================================= */
  const LANGS = [['en', 'English'], ['sr', 'Srpski'], ['de', 'Deutsch'], ['es', 'Español'], ['pt', 'Português'], ['fr', 'Français']];
  const TITLE_EN = 'BrandPulse - 5-second brand votes, daily tournaments and rewards';
  let LANG = store.get('ml_lang') || (navigator.language || 'en').slice(0, 2).toLowerCase();
  if (!LANGS.some(l => l[0] === LANG)) LANG = 'en';
  const I18N = {}, PAT = {}, OUT = {}, MISSING = {};
  window.__i18nMissing = MISSING;
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function buildI18N() {
    LANGS.forEach((l, i) => { if (i) { I18N[l[0]] = {}; PAT[l[0]] = []; OUT[l[0]] = {}; } });
    TR.forEach(row => {
      for (let i = 1; i < LANGS.length; i++) {
        const code = LANGS[i][0], en = row[0], t = row[i]; if (!t) continue;
        if (en.indexOf('{#}') > -1) PAT[code].push([new RegExp('^' + en.split('{#}').map(escRe).join('([\\d.,-]+)') + '$'), t]);
        else I18N[code][en] = t;
        OUT[code][t.replace(/\d[\d.,]*/g, '{#}')] = 1;
      }
    });
  }
  function tr(s, quiet) {
    if (LANG === 'en' || !s) return s;
    const m = I18N[LANG][s]; if (m !== undefined) return m;
    for (let i = 0; i < PAT[LANG].length; i++) { const x = PAT[LANG][i][0].exec(s); if (x) { let k = 0; return PAT[LANG][i][1].replace(/\{#\}/g, () => x[++k]); } }
    if (!quiet && /[A-Za-z]{2}/.test(s) && !OUT[LANG][s.replace(/\d[\d.,]*/g, '{#}')]) MISSING[s.replace(/\d[\d.,]*/g, '{#}')] = 1;
    return s;
  }
  const NOTRANS = /^(SCRIPT|STYLE|PRE|TEXTAREA|CODE)$/;
  function walkLang(el) {
    el.querySelectorAll('[data-t]').forEach(e => {
      if (e.dataset.done) return; const key = e.innerHTML.trim(), t = tr(key); if (t !== key) e.innerHTML = t; e.dataset.done = '1';
    });
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = []; let n;
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(nd => {
      const raw = nd.nodeValue, s = raw.trim(); if (!s) return; const p = nd.parentElement;
      if (!p || NOTRANS.test(p.tagName) || p.closest('[data-t]') || p.closest('[data-keep]')) return;
      const t = tr(s); if (t !== s) nd.nodeValue = raw.replace(s, t);
    });
    el.querySelectorAll('[placeholder],[aria-label],[title]').forEach(e => ['placeholder', 'aria-label', 'title'].forEach(a => { const v = e.getAttribute(a); if (v) { const t = tr(v); if (t !== v) e.setAttribute(a, t); } }));
  }
  function applyLang() {
    document.documentElement.lang = LANG; document.title = tr(TITLE_EN, true);
    ['#app', '#modal-root', '#toast-root', '#cookie-root'].forEach(sel => { const el = $(sel); if (el) walkLang(el); });
  }
  const langSelect = () => '<select class="lang-sel" data-lang aria-label="Language">' + LANGS.map(l => '<option value="' + l[0] + '"' + (l[0] === LANG ? ' selected' : '') + '>' + l[1] + '</option>').join('') + '</select>';
  document.addEventListener('change', e => {
    if (e.target.dataset && e.target.dataset.lang !== undefined) { LANG = e.target.value; store.set('ml_lang', LANG); closeModal(); render(); cookieBanner(); }
  });
  const TR = [
    ["${#} Amazon eGift Card", "${#} Amazon eGift kartica", "${#} Amazon eGift-Karte", "Tarjeta regalo Amazon de ${#}", "Vale-presente Amazon de ${#}", "Carte cadeau Amazon de ${#}"],
    ["${#} PayPal Payout", "${#} isplata preko PayPal-a", "${#} PayPal-Auszahlung", "Pago de ${#} por PayPal", "Pagamento de ${#} via PayPal", "Paiement PayPal de ${#}"],
    ["${#} Prepaid Virtual Visa", "${#} prepaid virtuelna Visa", "${#} virtuelle Prepaid-Visa", "Visa virtual prepago de ${#}", "Visa virtual pré-paga de ${#}", "Visa virtuelle prépayée de ${#}"],
    ["${#} gift card", "${#} poklon kartica", "${#}-Geschenkkarte", "tarjeta regalo de ${#}", "vale-presente de ${#}", "carte cadeau de ${#}"],
    ["(Tier {#} based on local ad value).", "(nivo {#} prema lokalnoj vrednosti oglasa).", "(Stufe {#} nach lokalem Anzeigenwert).", "(nivel {#} según el valor local de los anuncios).", "(nível {#} conforme o valor local dos anúncios).", "(palier {#} selon la valeur publicitaire locale)."],
    ["({#} minute)", "({#} minut)", "({#} Minute)", "({#} minuto)", "({#} minuto)", "({#} minute)"],
    ["({#} minutes)", "({#} minuta)", "({#} Minuten)", "({#} minutos)", "({#} minutos)", "({#} minutes)"],
    ["+{#} Coins", "+{#} novčića", "+{#} Münzen", "+{#} monedas", "+{#} moedas", "+{#} pièces"],
    ["+{#} Coins ({#}x) - Daily check-in", "+{#} novčića ({#}x) - dnevna prijava", "+{#} Münzen ({#}x) - tägliches Einchecken", "+{#} monedas ({#}x) - registro diario", "+{#} moedas ({#}x) - check-in diário", "+{#} pièces ({#}x) - connexion quotidienne"],
    ["+{#} test Coins added", "Dodato +{#} test novčića", "+{#} Test-Münzen hinzugefügt", "Se añadieron +{#} monedas de prueba", "+{#} moedas de teste adicionadas", "+{#} pièces de test ajoutées"],
    [". It will be delivered to", ". Biće isporučeno na", ". Es wird zugestellt an", ". Se entregará a", ". Será entregue a", ". Elle sera envoyée à"],
    [". Odds depend on how many players enter.", ". Šanse zavise od toga koliko igrača učestvuje.", ". Die Chancen hängen davon ab, wie viele Spieler teilnehmen.", ". Las probabilidades dependen de cuántos jugadores participen.", ". As chances dependem de quantos jogadores participam.", ". Les chances dépendent du nombre de joueurs inscrits."],
    [". Your balance after:", ". Tvoj saldo posle:", ". Dein Kontostand danach:", ". Tu saldo después:", ". Seu saldo depois:", ". Ton solde après :"],
    [". Your country rate is", ". Stopa za tvoju zemlju je", ". Der Satz für dein Land ist", ". La tasa de tu país es", ". A taxa do seu país é", ". Le taux de ton pays est de"],
    ["<b>Earn Coins</b> for every task, puzzle and vote.", "<b>Zarađuj novčiće</b> za svaki zadatak, zagonetku i glas.", "<b>Sammle Münzen</b> für jede Aufgabe, jedes Rätsel und jede Abstimmung.", "<b>Gana monedas</b> por cada tarea, acertijo y voto.", "<b>Ganhe moedas</b> por cada tarefa, enigma e voto.", "<b>Gagne des pièces</b> pour chaque tâche, énigme et vote."],
    ["<b>Play</b> {#} short daily tasks. About {#} minutes in total.", "<b>Igraj</b> {#} kratkih dnevnih zadataka. Oko {#} minuta ukupno.", "<b>Spiele</b> {#} kurze Tagesaufgaben. Etwa {#} Minuten insgesamt.", "<b>Juega</b> {#} tareas diarias cortas. Unos {#} minutos en total.", "<b>Jogue</b> {#} tarefas diárias curtas. Cerca de {#} minutos no total.", "<b>Joue</b> à {#} courtes tâches quotidiennes. Environ {#} minutes au total."],
    ["<b>Win:</b> enter the Weekly ${#} Gift Card Drop, or save {#} Coins for a ${#} gift card.", "<b>Osvoji:</b> uđi u nedeljno izvlačenje poklon kartica od ${#}, ili sačuvaj {#} novčića za poklon karticu od ${#}.", "<b>Gewinne:</b> nimm an der wöchentlichen ${#}-Geschenkkarten-Verlosung teil oder spare {#} Münzen für eine ${#}-Geschenkkarte.", "<b>Gana:</b> entra en el sorteo semanal de tarjetas regalo de ${#} o ahorra {#} monedas para una tarjeta regalo de ${#}.", "<b>Ganhe:</b> participe do sorteio semanal de vales-presente de ${#} ou junte {#} moedas para um vale-presente de ${#}.", "<b>Gagne :</b> participe au tirage hebdomadaire de cartes cadeaux de ${#} ou économise {#} pièces pour une carte cadeau de ${#}."],
    ["A new day has started", "Počeo je novi dan", "Ein neuer Tag hat begonnen", "Ha comenzado un nuevo día", "Um novo dia começou", "Un nouveau jour a commencé"],
    ["A/B Vote", "A/B glasanje", "A/B-Abstimmung", "Voto A/B", "Voto A/B", "Vote A/B"],
    ["A/B testing shows two versions of a design to different people and counts which one wins. Brands use it to choose logos, packaging and ads. Your quick taps are anonymous and help them decide faster than a long questionnaire.", "A/B testiranje pokazuje dve verzije dizajna različitim ljudima i broji koja pobeđuje. Brendovi ga koriste za izbor logotipa, ambalaže i oglasa. Tvoji brzi dodiri su anonimni i pomažu im da odluče brže nego dugačak upitnik.", "Beim A/B-Test sehen verschiedene Personen zwei Varianten eines Designs, und es wird gezählt, welche gewinnt. Marken nutzen das, um Logos, Verpackungen und Anzeigen auszuwählen. Deine schnellen Tipps sind anonym und helfen ihnen, schneller zu entscheiden als mit einem langen Fragebogen.", "Una prueba A/B muestra dos versiones de un diseño a personas distintas y cuenta cuál gana. Las marcas la usan para elegir logotipos, envases y anuncios. Tus toques rápidos son anónimos y les ayudan a decidir más rápido que con un cuestionario largo.", "O teste A/B mostra duas versões de um design a pessoas diferentes e conta qual vence. As marcas usam isso para escolher logotipos, embalagens e anúncios. Seus toques rápidos são anônimos e ajudam a decidir mais rápido do que um questionário longo.", "Un test A/B montre deux versions d'un design à des personnes différentes et compte laquelle l'emporte. Les marques l'utilisent pour choisir logos, emballages et publicités. Tes choix rapides sont anonymes et les aident à décider plus vite qu'un long questionnaire."],
    ["A/B votes cast", "Odabranih A/B glasova", "Abgegebene A/B-Stimmen", "Votos A/B emitidos", "Votos A/B dados", "Votes A/B donnés"],
    ["AdSense & Fair Play", "AdSense i fer plej", "AdSense & Fair Play", "AdSense y juego limpio", "AdSense e jogo limpo", "AdSense et fair-play"],
    ["AdSense & Fair Play Disclosure", "AdSense i fer plej - obaveštenje", "AdSense & Fair Play - Hinweis", "AdSense y juego limpio: aviso", "AdSense e jogo limpo: aviso", "AdSense et fair-play : mentions"],
    ["Advertisement", "Reklama", "Werbung", "Publicidad", "Publicidade", "Publicité"],
    ["Advertisement placeholder", "Mesto za reklamu", "Werbeplatzhalter", "Espacio publicitario", "Espaço publicitário", "Emplacement publicitaire"],
    ["Advertising", "Oglašavanje", "Werbung", "Publicidad", "Publicidade", "Publicité"],
    ["Already have an account?", "Već imaš nalog?", "Du hast schon ein Konto?", "¿Ya tienes una cuenta?", "Já tem uma conta?", "Tu as déjà un compte ?"],
    ["At least {#} characters", "Najmanje {#} znakova", "Mindestens {#} Zeichen", "Al menos {#} caracteres", "Pelo menos {#} caracteres", "Au moins {#} caractères"],
    ["Back", "Nazad", "Zurück", "Atrás", "Voltar", "Retour"],
    ["Back to login", "Nazad na prijavu", "Zurück zur Anmeldung", "Volver a iniciar sesión", "Voltar ao login", "Retour à la connexion"],
    ["Boost", "Pojačanje", "Boost", "Impulso", "Impulso", "Boost"],
    ["Brand Lab", "Brend laboratorija", "Marken-Labor", "Laboratorio de marcas", "Laboratório de marcas", "Labo des marques"],
    ["Brazil", "Brazil", "Brasilien", "Brasil", "Brasil", "Brésil"],
    ["Business & Ad Model", "Poslovni model i oglasi", "Geschäfts- & Werbemodell", "Modelo de negocio y publicidad", "Modelo de negócio e anúncios", "Modèle économique et publicité"],
    ["Business Model", "Poslovni model", "Geschäftsmodell", "Modelo de negocio", "Modelo de negócio", "Modèle économique"],
    ["Business model", "Poslovni model", "Geschäftsmodell", "Modelo de negocio", "Modelo de negócio", "Modèle économique"],
    ["Canada", "Kanada", "Kanada", "Canadá", "Canadá", "Canada"],
    ["Cancel", "Otkaži", "Abbrechen", "Cancelar", "Cancelar", "Annuler"],
    ["Check in", "Prijavi se", "Einchecken", "Registrarse", "Fazer check-in", "Se connecter"],
    ["Check in every day. Each extra day adds +{#}x to all your Coin rewards (max {#}x). Your streak is {#} day, so you earn", "Prijavi se svaki dan. Svaki dodatni dan dodaje +{#}x na sve tvoje nagrade u novčićima (najviše {#}x). Tvoj niz je {#} dan, pa zarađuješ", "Checke jeden Tag ein. Jeder weitere Tag erhöht alle deine Münzbelohnungen um +{#}x (max. {#}x). Deine Serie beträgt {#} Tag, du erhältst also", "Regístrate cada día. Cada día extra suma +{#}x a todas tus recompensas en monedas (máx. {#}x). Tu racha es de {#} día, así que ganas", "Faça check-in todos os dias. Cada dia extra soma +{#}x a todas as suas recompensas em moedas (máx. {#}x). Sua sequência é de {#} dia, então você ganha", "Connecte-toi chaque jour. Chaque jour supplémentaire ajoute +{#}x à toutes tes récompenses en pièces (max. {#}x). Ta série est de {#} jour, tu gagnes donc"],
    ["Check in every day. Each extra day adds +{#}x to all your Coin rewards (max {#}x). Your streak is {#} days, so you earn", "Prijavi se svaki dan. Svaki dodatni dan dodaje +{#}x na sve tvoje nagrade u novčićima (najviše {#}x). Tvoj niz je {#} dana, pa zarađuješ", "Checke jeden Tag ein. Jeder weitere Tag erhöht alle deine Münzbelohnungen um +{#}x (max. {#}x). Deine Serie beträgt {#} Tage, du erhältst also", "Regístrate cada día. Cada día extra suma +{#}x a todas tus recompensas en monedas (máx. {#}x). Tu racha es de {#} días, así que ganas", "Faça check-in todos os dias. Cada dia extra soma +{#}x a todas as suas recompensas em moedas (máx. {#}x). Sua sequência é de {#} dias, então você ganha", "Connecte-toi chaque jour. Chaque jour supplémentaire ajoute +{#}x à toutes tes récompenses en pièces (max. {#}x). Ta série est de {#} jours, tu gagnes donc"],
    ["Check your inbox", "Proveri svoje sanduče", "Prüfe dein Postfach", "Revisa tu bandeja de entrada", "Verifique sua caixa de entrada", "Vérifie ta boîte mail"],
    ["Choose which cookies we may use. You can change this any time from the footer.", "Izaberi koje kolačiće smemo da koristimo. To možeš da promeniš u bilo kom trenutku u podnožju stranice.", "Wähle, welche Cookies wir verwenden dürfen. Du kannst das jederzeit in der Fußzeile ändern.", "Elige qué cookies podemos usar. Puedes cambiarlo en cualquier momento desde el pie de página.", "Escolha quais cookies podemos usar. Você pode mudar isso a qualquer momento no rodapé.", "Choisis les cookies que nous pouvons utiliser. Tu peux modifier ce choix à tout moment depuis le pied de page."],
    ["Coins", "Novčići", "Münzen", "Monedas", "Moedas", "Pièces"],
    ["Coins are awarded for puzzles, A/B feedback and daily activity only, never for clicking ads.", "Novčići se dobijaju samo za zagonetke, A/B povratne informacije i dnevnu aktivnost, nikada za klikanje na oglase.", "Münzen gibt es nur für Rätsel, A/B-Feedback und tägliche Aktivität, niemals für Klicks auf Werbung.", "Las monedas se otorgan solo por acertijos, opiniones A/B y actividad diaria, nunca por hacer clic en anuncios.", "As moedas são concedidas apenas por enigmas, feedback A/B e atividade diária, nunca por clicar em anúncios.", "Les pièces sont attribuées uniquement pour les énigmes, les avis A/B et l'activité quotidienne, jamais pour des clics sur des publicités."],
    ["Coins per entry", "Novčića po prijavi", "Münzen pro Teilnahme", "Monedas por participación", "Moedas por participação", "Pièces par participation"],
    ["Confirm", "Potvrdi", "Bestätigen", "Confirmar", "Confirmar", "Confirmer"],
    ["Confirm it to unlock your free Welcome Spin.", "Potvrdi ga da otključaš besplatno Welcome okretanje.", "Bestätige sie, um deinen kostenlosen Willkommens-Dreh freizuschalten.", "Confírmalo para desbloquear tu giro de bienvenida gratis.", "Confirme para liberar seu giro de boas-vindas grátis.", "Confirme-la pour débloquer ton tour de bienvenue gratuit."],
    ["Confirmation email sent again (simulated)", "Potvrda je ponovo poslata (simulacija)", "Bestätigungs-E-Mail erneut gesendet (simuliert)", "Correo de confirmación reenviado (simulado)", "E-mail de confirmação reenviado (simulado)", "E-mail de confirmation renvoyé (simulé)"],
    ["Cookie Policy", "Politika kolačića", "Cookie-Richtlinie", "Política de cookies", "Política de cookies", "Politique relative aux cookies"],
    ["Cookie preferences", "Podešavanja kolačića", "Cookie-Einstellungen", "Preferencias de cookies", "Preferências de cookies", "Préférences en matière de cookies"],
    ["Cookie settings", "Podešavanja kolačića", "Cookie-Einstellungen", "Ajustes de cookies", "Configurações de cookies", "Paramètres des cookies"],
    ["Copy", "Kopiraj", "Kopieren", "Copiar", "Copiar", "Copier"],
    ["Correct tap = +{#} point. Wrong tap = -{#} point.", "Tačan dodir = +{#} poen. Pogrešan dodir = -{#} poen.", "Richtiger Tipp = +{#} Punkt. Falscher Tipp = -{#} Punkt.", "Toque correcto = +{#} punto. Toque incorrecto = -{#} punto.", "Toque certo = +{#} ponto. Toque errado = -{#} ponto.", "Bon choix = +{#} point. Mauvais choix = -{#} point."],
    ["Country", "Zemlja", "Land", "País", "País", "Pays"],
    ["Crack the Safe", "Provali sef", "Knacke den Safe", "Abre la caja fuerte", "Abra o cofre", "Crochète le coffre"],
    ["Create a free account, confirm your email and spin for up to {#} Coins.", "Napravi besplatan nalog, potvrdi e-poštu i okreni točak za do {#} novčića.", "Erstelle ein kostenloses Konto, bestätige deine E-Mail und drehe für bis zu {#} Münzen.", "Crea una cuenta gratis, confirma tu correo y gira por hasta {#} monedas.", "Crie uma conta grátis, confirme seu e-mail e gire por até {#} moedas.", "Crée un compte gratuit, confirme ton e-mail et tourne la roue pour gagner jusqu'à {#} pièces."],
    ["Create account", "Napravi nalog", "Konto erstellen", "Crear cuenta", "Criar conta", "Créer un compte"],
    ["Create an account", "Napravi nalog", "Konto erstellen", "Crear una cuenta", "Criar uma conta", "Créer un compte"],
    ["Create your free account", "Napravi besplatan nalog", "Erstelle dein kostenloses Konto", "Crea tu cuenta gratis", "Crie sua conta grátis", "Crée ton compte gratuit"],
    ["Current streak (best {#})", "Trenutni niz (najbolji {#})", "Aktuelle Serie (beste {#})", "Racha actual (mejor {#})", "Sequência atual (melhor {#})", "Série actuelle (meilleure {#})"],
    ["DAILY PUZZLES · QUICK VOTES · REWARDS", "DNEVNE ZAGONETKE · BRZI GLASOVI · NAGRADE", "TÄGLICHE RÄTSEL · SCHNELLE ABSTIMMUNGEN · BELOHNUNGEN", "ACERTIJOS DIARIOS · VOTOS RÁPIDOS · RECOMPENSAS", "ENIGMAS DIÁRIOS · VOTOS RÁPIDOS · RECOMPENSAS", "ÉNIGMES QUOTIDIENNES · VOTES RAPIDES · RÉCOMPENSES"],
    ["Daily", "Dnevno", "Täglich", "Diario", "Diário", "Quotidien"],
    ["Daily Tasks", "Dnevni zadaci", "Tägliche Aufgaben", "Tareas diarias", "Tarefas diárias", "Tâches quotidiennes"],
    ["Daily check-in", "Dnevna prijava", "Tägliches Einchecken", "Registro diario", "Check-in diário", "Connexion quotidienne"],
    ["Tournament result emails (unsubscribe anytime)", "Podsetnici za dnevni niz (odjava u bilo kom trenutku)", "Erinnerungen an die Tagesserie (jederzeit abbestellbar)", "Recordatorios de racha diaria (cancela cuando quieras)", "Lembretes da sequência diária (cancele quando quiser)", "Rappels de série quotidienne (désinscription à tout moment)"],
    ["Decrease digit {#}", "Smanji cifru {#}", "Ziffer {#} verringern", "Reducir el dígito {#}", "Diminuir o dígito {#}", "Diminuer le chiffre {#}"],
    ["Deduction and everyday decisions", "Dedukcija i svakodnevne odluke", "Deduktion und Alltagsentscheidungen", "Deducción y decisiones cotidianas", "Dedução e decisões do dia a dia", "Déduction et décisions du quotidien"],
    ["Delete", "Obriši", "Löschen", "Eliminar", "Excluir", "Supprimer"],
    ["Delete everything?", "Obrisati sve?", "Alles löschen?", "¿Eliminar todo?", "Excluir tudo?", "Tout supprimer ?"],
    ["Delivered by email", "Isporučuje se e-poštom", "Per E-Mail zugestellt", "Se entrega por correo", "Entregue por e-mail", "Envoyée par e-mail"],
    ["Demo draw: you are one of the {#} winners of a", "Demo izvlačenje: ti si jedan od {#} dobitnika", "Demo-Ziehung: Du bist einer der {#} Gewinner einer", "Sorteo de prueba: eres uno de los {#} ganadores de una", "Sorteio de demonstração: você é um dos {#} ganhadores de um", "Tirage de démonstration : tu es l'un des {#} gagnants d'une"],
    ["Demo only: stored in this browser. Do not use a real password.", "Samo demo: čuva se u ovom pregledaču. Ne koristi pravu lozinku.", "Nur Demo: wird in diesem Browser gespeichert. Verwende kein echtes Passwort.", "Solo demostración: se guarda en este navegador. No uses una contraseña real.", "Apenas demonstração: fica salvo neste navegador. Não use uma senha real.", "Démo uniquement : stocké dans ce navigateur. N'utilise pas de vrai mot de passe."],
    ["Sample players for the demo. Ranked by active days this week, not by number of votes. Quality checks apply.", "Lažni igrači za demo. XP = novčići zarađeni ove nedelje.", "Fiktive Spieler für die Demo. XP = diese Woche verdiente Münzen.", "Jugadores ficticios para la demo. XP = monedas ganadas esta semana.", "Jogadores fictícios para a demonstração. XP = moedas ganhas nesta semana.", "Joueurs fictifs pour la démo. XP = pièces gagnées cette semaine."],
    ["Done", "Gotovo", "Fertig", "Hecho", "Pronto", "Terminé"],
    ["Each round adds one more light. Reach <b>round {#}</b> to finish the task. Each round is {#} Coins (max {#}).", "Svaki krug dodaje još jedno svetlo. Stigni do <b>kruga {#}</b> da završiš zadatak. Svaki krug vredi {#} novčića (najviše {#}).", "Jede Runde fügt ein weiteres Licht hinzu. Erreiche <b>Runde {#}</b>, um die Aufgabe abzuschließen. Jede Runde bringt {#} Münzen (max. {#}).", "Cada ronda añade una luz más. Llega a la <b>ronda {#}</b> para completar la tarea. Cada ronda vale {#} monedas (máx. {#}).", "Cada rodada acrescenta mais uma luz. Chegue à <b>rodada {#}</b> para concluir a tarefa. Cada rodada vale {#} moedas (máx. {#}).", "Chaque manche ajoute une lumière. Atteins la <b>manche {#}</b> pour terminer la tâche. Chaque manche rapporte {#} pièces (max. {#})."],
    ["Earn Rewards in {#} Seconds a Day.", "Zaradi nagrade za {#} sekundi dnevno.", "Verdiene Belohnungen in {#} Sekunden pro Tag.", "Gana recompensas en {#} segundos al día.", "Ganhe recompensas em {#} segundos por dia.", "Gagne des récompenses en {#} secondes par jour."],
    ["Easy", "Lako", "Leicht", "Fácil", "Fácil", "Facile"],
    ["Easy: move {#} matchstick", "Lako: pomeri {#} šibicu", "Leicht: {#} Streichholz bewegen", "Fácil: mueve {#} cerilla", "Fácil: mova {#} palito de fósforo", "Facile : déplace {#} allumette"],
    ["Medium: move {#} matchstick", "Srednje: pomeri {#} šibicu", "Mittel: {#} Streichholz bewegen", "Medio: mueve {#} cerilla", "Médio: mova {#} palito de fósforo", "Moyen : déplace {#} allumette"],
    ["Email", "E-pošta", "E-Mail", "Correo electrónico", "E-mail", "E-mail"],
    ["Email reminders", "Podsetnici e-poštom", "E-Mail-Erinnerungen", "Recordatorios por correo", "Lembretes por e-mail", "Rappels par e-mail"],
    ["Enter a valid email.", "Unesi ispravnu e-adresu.", "Gib eine gültige E-Mail-Adresse ein.", "Introduce un correo válido.", "Digite um e-mail válido.", "Saisis un e-mail valide."],
    ["Enter your email and we will send a reset link. (Simulated in the demo.)", "Unesi e-adresu i poslaćemo ti link za resetovanje. (Simulirano u demou.)", "Gib deine E-Mail ein und wir senden dir einen Link zum Zurücksetzen. (In der Demo simuliert.)", "Introduce tu correo y te enviaremos un enlace para restablecerla. (Simulado en la demo.)", "Digite seu e-mail e enviaremos um link de redefinição. (Simulado na demonstração.)", "Saisis ton e-mail et nous t'enverrons un lien de réinitialisation. (Simulé dans la démo.)"],
    ["Essential", "Neophodni", "Notwendig", "Esenciales", "Essenciais", "Essentiels"],
    ["Every clue is a guess that was checked against the real code. Find the one code that fits all the clues.", "Svaki trag je pokušaj koji je proveren u odnosu na pravi kod. Pronađi jedini kod koji odgovara svim tragovima.", "Jeder Hinweis ist ein Tipp, der mit dem echten Code verglichen wurde. Finde den einen Code, der zu allen Hinweisen passt.", "Cada pista es un intento comprobado con el código real. Encuentra el único código que encaja con todas las pistas.", "Cada pista é um palpite que foi conferido com o código real. Encontre o único código que combina com todas as pistas.", "Chaque indice est un essai vérifié avec le vrai code. Trouve le seul code qui correspond à tous les indices."],
    ["Examples", "Primeri", "Beispiele", "Ejemplos", "Exemplos", "Exemples"],
    ["Find the tile that looks different. You have {#} seconds.", "Pronađi pločicu koja izgleda drugačije. Imaš {#} sekundi.", "Finde das Feld, das anders aussieht. Du hast {#} Sekunden.", "Encuentra la casilla que se ve diferente. Tienes {#} segundos.", "Encontre o bloco que parece diferente. Você tem {#} segundos.", "Trouve la case qui est différente. Tu as {#} secondes."],
    ["Find the {#}-digit code from clues", "Pronađi {#}-cifreni kod iz tragova", "Finde den {#}-stelligen Code anhand von Hinweisen", "Encuentra el código de {#} dígitos con pistas", "Encontre o código de {#} dígitos pelas pistas", "Trouve le code à {#} chiffres grâce aux indices"],
    ["Finish all {#} tasks to unlock the Daily Chest (+{#} Coins) and a bonus spin.", "Završi svih {#} zadataka da otključaš Dnevni kovčeg (+{#} novčića) i bonus okretanje.", "Schließe alle {#} Aufgaben ab, um die Tagestruhe (+{#} Münzen) und einen Bonus-Dreh freizuschalten.", "Completa las {#} tareas para desbloquear el Cofre diario (+{#} monedas) y un giro extra.", "Conclua as {#} tarefas para liberar o Baú diário (+{#} moedas) e um giro bônus.", "Termine les {#} tâches pour débloquer le coffre quotidien (+{#} pièces) et un tour bonus."],
    ["First impressions in five seconds", "Prvi utisak za pet sekundi", "Der erste Eindruck in fünf Sekunden", "Primeras impresiones en cinco segundos", "Primeiras impressões em cinco segundos", "Les premières impressions en cinq secondes"],
    ["Five short tasks a day: puzzles, quick games and {#}-second brand votes.", "Pet kratkih zadataka dnevno: zagonetke, brze igre i glasanje o brendovima od {#} sekundi.", "Fünf kurze Aufgaben pro Tag: Rätsel, Schnellspiele und {#}-Sekunden-Markenabstimmungen.", "Cinco tareas cortas al día: acertijos, juegos rápidos y votos de marcas de {#} segundos.", "Cinco tarefas curtas por dia: enigmas, jogos rápidos e votos de marcas de {#} segundos.", "Cinq courtes tâches par jour : énigmes, jeux rapides et votes de marques de {#} secondes."],
    ["Fixed prize pool", "Fiksni fond nagrada", "Fester Preispool", "Bolsa de premios fija", "Prêmio total fixo", "Cagnotte fixe"],
    ["For reviewers testing the prototype.", "Za recenzente koji testiraju prototip.", "Für Prüfer, die den Prototyp testen.", "Para revisores que prueban el prototipo.", "Para revisores que testam o protótipo.", "Pour les évaluateurs qui testent le prototype."],
    ["Forgot password?", "Zaboravljena lozinka?", "Passwort vergessen?", "¿Olvidaste tu contraseña?", "Esqueceu a senha?", "Mot de passe oublié ?"],
    ["France", "Francuska", "Frankreich", "Francia", "França", "France"],
    ["Free to play. {#}+. Coins are a virtual currency, earned for puzzles and feedback, never for clicking ads.", "Besplatno za igranje. {#}+. Novčići su virtuelna valuta, zarađuju se za zagonetke i povratne informacije, nikada za klikanje na oglase.", "Kostenlos spielbar. {#}+. Münzen sind eine virtuelle Währung, die man für Rätsel und Feedback erhält, niemals für Klicks auf Werbung.", "Gratis. {#}+. Las monedas son una moneda virtual que se gana con acertijos y opiniones, nunca por hacer clic en anuncios.", "Gratuito. {#}+. As moedas são uma moeda virtual, ganha com enigmas e feedback, nunca por clicar em anúncios.", "Gratuit. {#}+. Les pièces sont une monnaie virtuelle gagnée grâce aux énigmes et aux avis, jamais pour des clics sur des publicités."],
    ["Friendly competition keeps habits alive", "Prijateljsko takmičenje održava navike", "Freundlicher Wettbewerb hält Gewohnheiten am Leben", "La competencia amistosa mantiene vivos los hábitos", "A competição amigável mantém os hábitos vivos", "La compétition amicale entretient les habitudes"],
    ["From: BrandPulse <no-reply@brandpulse.example>", "Od: BrandPulse <no-reply@brandpulse.example>", "Von: BrandPulse <no-reply@brandpulse.example>", "De: BrandPulse <no-reply@brandpulse.example>", "De: BrandPulse <no-reply@brandpulse.example>", "De : BrandPulse <no-reply@brandpulse.example>"],
    ["Germany", "Nemačka", "Deutschland", "Alemania", "Alemanha", "Allemagne"],
    ["Get Started Free (Sign Up)", "Počni besplatno (registracija)", "Kostenlos starten (Registrieren)", "Empieza gratis (regístrate)", "Comece grátis (cadastre-se)", "Commence gratuitement (inscription)"],
    ["Go", "Kreni", "Los", "Ir", "Ir", "Aller"],
    ["Google AdSense ads and personalization (ad_storage, ad_user_data, ad_personalization).", "Google AdSense oglasi i personalizacija (ad_storage, ad_user_data, ad_personalization).", "Google-AdSense-Anzeigen und Personalisierung (ad_storage, ad_user_data, ad_personalization).", "Anuncios de Google AdSense y personalización (ad_storage, ad_user_data, ad_personalization).", "Anúncios do Google AdSense e personalização (ad_storage, ad_user_data, ad_personalization).", "Annonces Google AdSense et personnalisation (ad_storage, ad_user_data, ad_personalization)."],
    ["Got it", "Razumem", "Verstanden", "Entendido", "Entendi", "Compris"],
    ["Great", "Odlično", "Super", "Genial", "Ótimo", "Super"],
    ["Hard", "Teško", "Schwer", "Difícil", "Difícil", "Difficile"],
    ["Hint ({#}/{#})", "Nagoveštaj ({#}/{#})", "Hinweis ({#}/{#})", "Pista ({#}/{#})", "Dica ({#}/{#})", "Indice ({#}/{#})"],
    ["Holding a short pattern in mind while you repeat it is a classic memory exercise. It is the same mental muscle you use to remember a phone number or a shopping list.", "Pamćenje kratkog obrasca dok ga ponavljaš klasična je vežba za pamćenje. To je isti mentalni mišić koji koristiš da zapamtiš broj telefona ili spisak za kupovinu.", "Ein kurzes Muster im Kopf zu behalten, während man es wiederholt, ist eine klassische Gedächtnisübung. Es ist derselbe geistige Muskel, mit dem du dir eine Telefonnummer oder eine Einkaufsliste merkst.", "Mantener un patrón corto en la mente mientras lo repites es un ejercicio de memoria clásico. Es el mismo músculo mental que usas para recordar un número de teléfono o una lista de la compra.", "Manter um padrão curto na cabeça enquanto o repete é um exercício clássico de memória. É o mesmo músculo mental que você usa para lembrar um número de telefone ou uma lista de compras.", "Garder un court motif en tête pendant qu'on le répète est un exercice de mémoire classique. C'est le même muscle mental qui te sert à retenir un numéro de téléphone ou une liste de courses."],
    ["Home", "Početna", "Start", "Inicio", "Início", "Accueil"],
    ["How does this work?", "Kako ovo funkcioniše?", "Wie funktioniert das?", "¿Cómo funciona?", "Como isso funciona?", "Comment ça marche ?"],
    ["How it works", "Kako funkcioniše", "So funktioniert's", "Cómo funciona", "Como funciona", "Comment ça marche"],
    ["I have read and agree to the <a href=\"#terms\">Terms of Service</a> and <a href=\"#privacy\">Privacy Policy</a>. <b>(required)</b>", "Pročitao/la sam i slažem se sa <a href=\"#terms\">Uslovima korišćenja</a> i <a href=\"#privacy\">Politikom privatnosti</a>. <b>(obavezno)</b>", "Ich habe die <a href=\"#terms\">Nutzungsbedingungen</a> und die <a href=\"#privacy\">Datenschutzerklärung</a> gelesen und stimme zu. <b>(erforderlich)</b>", "He leído y acepto los <a href=\"#terms\">Términos del servicio</a> y la <a href=\"#privacy\">Política de privacidad</a>. <b>(obligatorio)</b>", "Li e concordo com os <a href=\"#terms\">Termos de Serviço</a> e a <a href=\"#privacy\">Política de Privacidade</a>. <b>(obrigatório)</b>", "J'ai lu et j'accepte les <a href=\"#terms\">Conditions d'utilisation</a> et la <a href=\"#privacy\">Politique de confidentialité</a>. <b>(obligatoire)</b>"],
    ["If an account exists for x@y.com, a reset link was sent (simulated).", "Ako nalog za x@y.com postoji, poslat je link za resetovanje (simulacija).", "Falls ein Konto für x@y.com existiert, wurde ein Link zum Zurücksetzen gesendet (simuliert).", "Si existe una cuenta para x@y.com, se envió un enlace de restablecimiento (simulado).", "Se existir uma conta para x@y.com, um link de redefinição foi enviado (simulado).", "Si un compte existe pour x@y.com, un lien de réinitialisation a été envoyé (simulé)."],
    ["Increase digit {#}", "Povećaj cifru {#}", "Ziffer {#} erhöhen", "Aumentar el dígito {#}", "Aumentar o dígito {#}", "Augmenter le chiffre {#}"],
    ["India", "Indija", "Indien", "India", "Índia", "Inde"],
    ["India, Indonesia, Serbia", "Indija, Indonezija, Srbija", "Indien, Indonesien, Serbien", "India, Indonesia, Serbia", "Índia, Indonésia, Sérvia", "Inde, Indonésie, Serbie"],
    ["Indonesia", "Indonezija", "Indonesien", "Indonesia", "Indonésia", "Indonésie"],
    ["Invite friends", "Pozovi prijatelje", "Freunde einladen", "Invita a tus amigos", "Convide amigos", "Invite tes amis"],
    ["JACKPOT", "DŽEKPOT", "JACKPOT", "PREMIO GORDO", "JACKPOT", "JACKPOT"],
    ["Language", "Jezik", "Sprache", "Idioma", "Idioma", "Langue"],
    ["Leaderboard", "Rang lista", "Rangliste", "Clasificación", "Classificação", "Classement"],
    ["Leaderboards turn a solo activity into a shared one. Seeing players from your own country makes it easy to set a realistic goal for the week.", "Rang liste pretvaraju samostalnu aktivnost u zajedničku. Kada vidiš igrače iz svoje zemlje, lako je postaviti realan cilj za nedelju.", "Ranglisten machen aus einer Einzelaktivität eine gemeinsame. Spieler aus dem eigenen Land zu sehen, hilft dabei, sich ein realistisches Wochenziel zu setzen.", "Las clasificaciones convierten una actividad individual en una compartida. Ver a jugadores de tu propio país facilita fijar una meta realista para la semana.", "Os rankings transformam uma atividade solo em algo compartilhado. Ver jogadores do seu país facilita definir uma meta realista para a semana.", "Les classements transforment une activité solo en activité partagée. Voir des joueurs de ton pays aide à te fixer un objectif réaliste pour la semaine."],
    ["Link copied!", "Link je kopiran!", "Link kopiert!", "¡Enlace copiado!", "Link copiado!", "Lien copié !"],
    ["Live community votes", "Glasovi zajednice uživo", "Live-Abstimmungen der Community", "Votos de la comunidad en directo", "Votos da comunidade ao vivo", "Votes de la communauté en direct"],
    ["Live preview with dummy players.", "Pregled uživo sa lažnim igračima.", "Live-Vorschau mit fiktiven Spielern.", "Vista previa en vivo con jugadores ficticios.", "Prévia ao vivo com jogadores fictícios.", "Aperçu en direct avec des joueurs fictifs."],
    ["Locked. Your code breaks clue {#} Re-read it and try again.", "Zaključano. Tvoj kod krši trag {#} Pročitaj ga ponovo i pokušaj opet.", "Verschlossen. Dein Code verletzt Hinweis {#} Lies ihn noch einmal und versuche es erneut.", "Bloqueado. Tu código incumple la pista {#} Vuelve a leerla e inténtalo de nuevo.", "Trancado. Seu código quebra a pista {#} Releia e tente de novo.", "Verrouillé. Ton code enfreint l'indice {#} Relis-le et réessaie."],
    ["Log In", "Prijavi se", "Anmelden", "Iniciar sesión", "Entrar", "Se connecter"],
    ["Log in", "Prijavi se", "Anmelden", "Iniciar sesión", "Entrar", "Se connecter"],
    ["Log in to keep your streak alive.", "Prijavi se da sačuvaš svoj niz.", "Melde dich an, um deine Serie am Leben zu halten.", "Inicia sesión para mantener viva tu racha.", "Entre para manter sua sequência viva.", "Connecte-toi pour garder ta série."],
    ["Log out", "Odjavi se", "Abmelden", "Cerrar sesión", "Sair", "Se déconnecter"],
    ["Logic", "Logika", "Logik", "Lógica", "Lógica", "Logique"],
    ["Logic Safe Cracker", "Provala sefa logikom", "Logik-Safeknacker", "Abre la caja fuerte con lógica", "Quebra-cofre lógico", "Crocheteur de coffre logique"],
    ["Main", "Glavno", "Haupt", "Principal", "Principal", "Principal"],
    ["Make {#} Quick A/B Votes", "Daj {#} brzih A/B glasova", "Gib {#} schnelle A/B-Stimmen ab", "Emite {#} votos A/B rápidos", "Dê {#} votos A/B rápidos", "Fais {#} votes A/B rapides"],
    ["Match", "Šibice", "Streichhölzer", "Cerillas", "Palitos", "Allumettes"],
    ["BrandPulse home", "BrandPulse početna", "BrandPulse Startseite", "Inicio de BrandPulse", "Início do BrandPulse", "Accueil de BrandPulse"],
    ["BrandPulse is a prototype with dummy data. {#}+ only.", "BrandPulse je prototip sa lažnim podacima. Samo za {#}+.", "BrandPulse ist ein Prototyp mit Testdaten. Nur ab {#}.", "BrandPulse es un prototipo con datos ficticios. Solo para mayores de {#}.", "O BrandPulse é um protótipo com dados fictícios. Somente {#}+.", "BrandPulse est un prototype avec des données fictives. Réservé aux {#} ans et plus."],
    ["Matchstick Equation", "Jednačina od šibica", "Streichholz-Gleichung", "Ecuación con cerillas", "Equação com palitos", "Équation d'allumettes"],
    ["Matchstick Puzzle #{#}", "Zagonetka sa šibicama #{#}", "Streichholz-Rätsel #{#}", "Acertijo de cerillas #{#}", "Enigma de palitos #{#}", "Énigme d'allumettes #{#}"],
    ["Matchstick equation puzzle", "Zagonetka sa jednačinom od šibica", "Streichholz-Gleichungsrätsel", "Acertijo de ecuación con cerillas", "Enigma de equação com palitos", "Énigme d'équation en allumettes"],
    ["Matchstick picked up. Tap an empty spot to place it.", "Šibica je podignuta. Dodirni prazno mesto da je spustiš.", "Streichholz aufgenommen. Tippe auf eine freie Stelle, um es abzulegen.", "Cerilla recogida. Toca un hueco vacío para colocarla.", "Palito pego. Toque em um espaço vazio para colocá-lo.", "Allumette prise. Touche un emplacement vide pour la poser."],
    ["Matchstick puzzles train \"set shifting\": the ability to drop an assumption and look at a problem from another side. It is the same skill people use when comparing products or choosing between two designs.", "Zagonetke sa šibicama treniraju „prebacivanje misaonog okvira”: sposobnost da odbaciš pretpostavku i pogledaš problem sa druge strane. To je ista veština koju ljudi koriste kada upoređuju proizvode ili biraju između dva dizajna.", "Streichholz-Rätsel trainieren den „Perspektivwechsel“: die Fähigkeit, eine Annahme loszulassen und ein Problem von einer anderen Seite zu betrachten. Es ist dieselbe Fähigkeit, die man beim Vergleichen von Produkten oder beim Wählen zwischen zwei Designs nutzt.", "Los acertijos de cerillas entrenan el «cambio de enfoque»: la capacidad de dejar una suposición y mirar un problema desde otro lado. Es la misma habilidad que se usa al comparar productos o elegir entre dos diseños.", "Os enigmas de palitos treinam a «flexibilidade mental»: a capacidade de abandonar uma suposição e olhar um problema por outro lado. É a mesma habilidade usada para comparar produtos ou escolher entre dois designs.", "Les énigmes d'allumettes entraînent la « flexibilité mentale » : savoir abandonner une hypothèse et regarder un problème sous un autre angle. C'est la même compétence qu'on utilise pour comparer des produits ou choisir entre deux designs."],
    ["Medium", "Srednje", "Mittel", "Medio", "Médio", "Moyen"],
    ["Mexico", "Meksiko", "Mexiko", "México", "México", "Mexique"],
    ["Move just {#} matchstick to fix {#} + {#} = {#} Can you see it?", "Pomeri samo {#} šibicu da popraviš {#} + {#} = {#} Vidiš li kako?", "Bewege nur {#} Streichholz und repariere {#} + {#} = {#} Siehst du es?", "Mueve solo {#} cerilla para arreglar {#} + {#} = {#} ¿Lo ves?", "Mova apenas {#} palito para consertar {#} + {#} = {#} Consegue ver?", "Déplace seulement {#} allumette pour corriger {#} + {#} = {#} Tu vois comment ?"],
    ["Move just {#} matchstick to fix {#} - {#} = {#} Can you see it?", "Pomeri samo {#} šibicu da popraviš {#} - {#} = {#} Vidiš li kako?", "Bewege nur {#} Streichholz und repariere {#} - {#} = {#} Siehst du es?", "Mueve solo {#} cerilla para arreglar {#} - {#} = {#} ¿Lo ves?", "Mova apenas {#} palito para consertar {#} - {#} = {#} Consegue ver?", "Déplace seulement {#} allumette pour corriger {#} - {#} = {#} Tu vois comment ?"],
    ["My Country", "Moja zemlja", "Mein Land", "Mi país", "Meu país", "Mon pays"],
    ["Needed to run the app: login, progress and this choice. Always on.", "Potrebno za rad aplikacije: prijava, napredak i ovaj izbor. Uvek uključeno.", "Wird für den Betrieb der App benötigt: Anmeldung, Fortschritt und diese Auswahl. Immer aktiv.", "Necesarias para que funcione la app: inicio de sesión, progreso y esta elección. Siempre activas.", "Necessários para o app funcionar: login, progresso e esta escolha. Sempre ativos.", "Nécessaires au fonctionnement de l'application : connexion, progression et ce choix. Toujours actifs."],
    ["New here?", "Prvi put ovde?", "Neu hier?", "¿Eres nuevo?", "Novo por aqui?", "Nouveau ici ?"],
    ["Next →", "Dalje →", "Weiter →", "Siguiente →", "Próximo →", "Suivant →"],
    ["Next:", "Sledeće:", "Als Nächstes:", "Siguiente:", "Próximo:", "Ensuite :"],
    ["No survey screen-outs. Brands pay for rapid creative A/B testing alongside Google AdSense revenue.", "Bez isključivanja iz anketa. Brendovi plaćaju brzo A/B testiranje kreativa, uz prihod od Google AdSense-a.", "Keine Umfrage-Ausschlüsse. Marken zahlen für schnelle kreative A/B-Tests, zusätzlich zu den Google-AdSense-Einnahmen.", "Sin descartes en encuestas. Las marcas pagan por pruebas A/B creativas rápidas, además de los ingresos de Google AdSense.", "Sem desqualificações em pesquisas. As marcas pagam por testes A/B criativos rápidos, além da receita do Google AdSense.", "Aucune exclusion de sondage. Les marques paient des tests A/B créatifs rapides, en plus des revenus Google AdSense."],
    ["Not a true equation yet. Try a different move.", "Još nije tačna jednačina. Probaj drugi potez.", "Noch keine wahre Gleichung. Versuche einen anderen Zug.", "Aún no es una ecuación verdadera. Prueba otro movimiento.", "Ainda não é uma equação verdadeira. Tente outro movimento.", "Ce n'est pas encore une équation juste. Essaie un autre déplacement."],
    ["Not that one! -{#}", "Nije taj! -{#}", "Nicht dieses! -{#}", "¡Ese no! -{#}", "Esse não! -{#}", "Pas celui-là ! -{#}"],
    ["OPTION A · Weekly prize pool", "OPCIJA A · Nedeljni fond nagrada", "OPTION A · Wöchentlicher Preispool", "OPCIÓN A · Bolsa semanal de premios", "OPÇÃO A · Prêmio semanal", "OPTION A · Cagnotte hebdomadaire"],
    ["OPTION B · Direct voucher", "OPCIJA B · Direktni vaučer", "OPTION B · Direkter Gutschein", "OPCIÓN B · Cupón directo", "OPÇÃO B · Vale direto", "OPTION B · Bon direct"],
    ["Odd One Out", "Pronađi uljeza", "Das ungleiche Feld", "El diferente", "O diferente", "L'intrus"],
    ["One digit is right and in its place", "Jedna cifra je tačna i na svom mestu", "Eine Ziffer ist richtig und steht an der richtigen Stelle", "Un dígito es correcto y está en su lugar", "Um dígito está certo e no lugar certo", "Un chiffre est juste et bien placé"],
    ["One digit is right but in the wrong place", "Jedna cifra je tačna, ali na pogrešnom mestu", "Eine Ziffer ist richtig, steht aber an der falschen Stelle", "Un dígito es correcto pero está en el lugar equivocado", "Um dígito está certo, mas no lugar errado", "Un chiffre est juste mais mal placé"],
    ["One digit is right and in its place, one digit is right but in the wrong place", "Jedna cifra je tačna i na svom mestu, jedna je tačna ali na pogrešnom mestu", "Eine Ziffer ist richtig und steht an der richtigen Stelle, eine Ziffer ist richtig, steht aber an der falschen Stelle", "Un dígito es correcto y está en su lugar, otro es correcto pero está en el lugar equivocado", "Um dígito está certo e no lugar certo, outro está certo, mas no lugar errado", "Un chiffre est juste et bien placé, un chiffre est juste mais mal placé"],
    ["Two digits are right and in their places", "Dve cifre su tačne i na svojim mestima", "Zwei Ziffern sind richtig und stehen an der richtigen Stelle", "Dos dígitos son correctos y están en su lugar", "Dois dígitos estão certos e nos lugares certos", "Deux chiffres sont justes et bien placés"],
    ["Two digits are right but in the wrong places", "Dve cifre su tačne, ali na pogrešnim mestima", "Zwei Ziffern sind richtig, stehen aber an der falschen Stelle", "Dos dígitos son correctos pero están en lugares equivocados", "Dois dígitos estão certos, mas nos lugares errados", "Deux chiffres sont justes mais mal placés"],
    ["Nothing is correct", "Ništa nije tačno", "Nichts ist richtig", "Nada es correcto", "Nada está certo", "Rien n'est juste"],
    ["One more step!", "Još jedan korak!", "Noch ein Schritt!", "¡Un paso más!", "Mais um passo!", "Encore une étape !"],
    ["Open app", "Otvori aplikaciju", "App öffnen", "Abrir la app", "Abrir o app", "Ouvrir l'appli"],
    ["Option A", "Opcija A", "Option A", "Opción A", "Opção A", "Option A"],
    ["Option B", "Opcija B", "Option B", "Opción B", "Opção B", "Option B"],
    ["Pad {#}", "Polje {#}", "Feld {#}", "Botón {#}", "Botão {#}", "Pavé {#}"],
    ["Password", "Lozinka", "Passwort", "Contraseña", "Senha", "Mot de passe"],
    ["Password must be at least {#} characters.", "Lozinka mora imati najmanje {#} znakova.", "Das Passwort muss mindestens {#} Zeichen lang sein.", "La contraseña debe tener al menos {#} caracteres.", "A senha deve ter pelo menos {#} caracteres.", "Le mot de passe doit comporter au moins {#} caractères."],
    ["Past draws", "Prošla izvlačenja", "Vergangene Ziehungen", "Sorteos anteriores", "Sorteios anteriores", "Tirages précédents"],
    ["People form an opinion about a logo or package in a fraction of a second. That is why short visual votes are so useful: they capture the gut reaction before overthinking starts.", "Ljudi stvore mišljenje o logotipu ili ambalaži za delić sekunde. Zato su kratka vizuelna glasanja toliko korisna: beleže prvu reakciju pre nego što počne preterano razmišljanje.", "Menschen bilden sich in Sekundenbruchteilen eine Meinung über ein Logo oder eine Verpackung. Deshalb sind kurze visuelle Abstimmungen so nützlich: Sie erfassen die spontane Reaktion, bevor das Grübeln beginnt.", "Las personas se forman una opinión de un logotipo o un envase en una fracción de segundo. Por eso los votos visuales cortos son tan útiles: captan la reacción instintiva antes de pensarlo demasiado.", "As pessoas formam uma opinião sobre um logotipo ou embalagem em uma fração de segundo. Por isso votos visuais curtos são tão úteis: captam a reação instintiva antes de pensar demais.", "Les gens se font une opinion sur un logo ou un emballage en une fraction de seconde. C'est pourquoi les votes visuels courts sont si utiles : ils captent la réaction spontanée avant que la réflexion ne prenne le dessus."],
    ["Pick the design you like more. See what the community chose. Finish all {#} for", "Izaberi dizajn koji ti se više sviđa. Vidi šta je zajednica izabrala. Završi svih {#} za", "Wähle das Design, das dir besser gefällt. Sieh, was die Community gewählt hat. Schließe alle {#} ab für", "Elige el diseño que más te guste. Mira lo que eligió la comunidad. Completa los {#} para", "Escolha o design de que mais gosta. Veja o que a comunidade escolheu. Conclua os {#} para", "Choisis le design que tu préfères. Découvre le choix de la communauté. Termine les {#} pour"],
    ["Pick the design you prefer. {#} taps", "Izaberi dizajn koji više voliš. {#} dodira", "Wähle das Design, das du bevorzugst. {#} Tipps", "Elige el diseño que prefieras. {#} toques", "Escolha o design que prefere. {#} toques", "Choisis le design que tu préfères. {#} choix"],
    ["Play", "Igraj", "Spielen", "Jugar", "Jogar", "Jouer"],
    ["Play a Quick Game", "Odigraj brzu igru", "Spiele ein Schnellspiel", "Juega una partida rápida", "Jogue um jogo rápido", "Joue à un jeu rapide"],
    ["Play again", "Igraj ponovo", "Nochmal spielen", "Jugar de nuevo", "Jogar de novo", "Rejouer"],
    ["Poland", "Poljska", "Polen", "Polonia", "Polônia", "Pologne"],
    ["Privacy Policy", "Politika privatnosti", "Datenschutzerklärung", "Política de privacidad", "Política de Privacidade", "Politique de confidentialité"],
    ["Prizes are virtual Coins and perks only. No cash.", "Nagrade su samo virtuelni novčići i pogodnosti. Bez gotovine.", "Preise sind nur virtuelle Münzen und Vorteile. Kein Bargeld.", "Los premios son solo monedas virtuales y ventajas. Sin dinero en efectivo.", "Os prêmios são apenas moedas virtuais e vantagens. Sem dinheiro.", "Les prix sont uniquement des pièces virtuelles et des avantages. Pas d'argent."],
    ["Processing", "U obradi", "In Bearbeitung", "Procesando", "Processando", "En cours"],
    ["Profile", "Profil", "Profil", "Perfil", "Perfil", "Profil"],
    ["Progress", "Napredak", "Fortschritt", "Progreso", "Progresso", "Progression"],
    ["Puzzles solved", "Rešenih zagonetki", "Gelöste Rätsel", "Acertijos resueltos", "Enigmas resolvidos", "Énigmes résolues"],
    ["Quality Check: Tap Option B (the Blue Shield) to verify you are paying attention", "Provera pažnje: dodirni opciju B (plavi štit) da potvrdiš da si pažljiv/a", "Aufmerksamkeitstest: Tippe auf Option B (das blaue Schild), um zu zeigen, dass du aufpasst", "Control de atención: toca la opción B (el escudo azul) para confirmar que estás atento", "Verificação de atenção: toque na opção B (o escudo azul) para confirmar que está atento", "Contrôle d'attention : touche l'option B (le bouclier bleu) pour montrer que tu es attentif"],
    ["Quick A/B Choices", "Brzi A/B izbori", "Schnelle A/B-Entscheidungen", "Elecciones A/B rápidas", "Escolhas A/B rápidas", "Choix A/B rapides"],
    ["Quick A/B Votes", "Brzi A/B glasovi", "Schnelle A/B-Abstimmungen", "Votos A/B rápidos", "Votos A/B rápidos", "Votes A/B rapides"],
    ["QuickFox (You)", "QuickFox (ti)", "QuickFox (du)", "QuickFox (tú)", "QuickFox (você)", "QuickFox (toi)"],
    ["Quit", "Izađi", "Beenden", "Salir", "Sair", "Quitter"],
    ["Rate", "Stopa", "Satz", "Tasa", "Taxa", "Taux"],
    ["Reach <b>{#} points</b> to finish the task. Each point is {#} Coins (max {#}).", "Skupi <b>{#} poena</b> da završiš zadatak. Svaki poen vredi {#} novčića (najviše {#}).", "Erreiche <b>{#} Punkte</b>, um die Aufgabe abzuschließen. Jeder Punkt bringt {#} Münzen (max. {#}).", "Consigue <b>{#} puntos</b> para completar la tarea. Cada punto vale {#} monedas (máx. {#}).", "Alcance <b>{#} pontos</b> para concluir a tarefa. Cada ponto vale {#} moedas (máx. {#}).", "Atteins <b>{#} points</b> pour terminer la tâche. Chaque point rapporte {#} pièces (max. {#})."],
    ["Reach round {#} to finish the task. Try again!", "Stigni do kruga {#} da završiš zadatak. Pokušaj ponovo!", "Erreiche Runde {#}, um die Aufgabe abzuschließen. Versuche es noch einmal!", "Llega a la ronda {#} para completar la tarea. ¡Inténtalo de nuevo!", "Chegue à rodada {#} para concluir a tarefa. Tente de novo!", "Atteins la manche {#} pour terminer la tâche. Réessaie !"],
    ["Ready in {#} seconds?", "Spreman za {#} sekundi?", "Bereit in {#} Sekunden?", "¿Listo en {#} segundos?", "Pronto em {#} segundos?", "Prêt en {#} secondes ?"],
    ["Redeem", "Iskoristi", "Einlösen", "Canjear", "Resgatar", "Échanger"],
    ["Redeem ${#} Amazon eGift Card?", "Iskoristi ${#} Amazon eGift karticu?", "${#}-Amazon-eGift-Karte einlösen?", "¿Canjear la tarjeta regalo Amazon de ${#}?", "Resgatar o vale-presente Amazon de ${#}?", "Échanger la carte cadeau Amazon de ${#} ?"],
    ["Redeem ${#} Prepaid Virtual Visa?", "Iskoristi ${#} prepaid virtuelnu Visa karticu?", "${#} virtuelle Prepaid-Visa einlösen?", "¿Canjear la Visa virtual prepago de ${#}?", "Resgatar o Visa virtual pré-pago de ${#}?", "Échanger la Visa virtuelle prépayée de ${#} ?"],
    ["Redeem ${#} PayPal Payout?", "Iskoristi ${#} isplatu preko PayPal-a?", "${#}-PayPal-Auszahlung einlösen?", "¿Canjear el pago de ${#} por PayPal?", "Resgatar o pagamento de ${#} via PayPal?", "Échanger le paiement PayPal de ${#} ?"],
    ["Reject non-essential", "Odbij nepotrebne", "Nicht notwendige ablehnen", "Rechazar no esenciales", "Rejeitar não essenciais", "Refuser les non essentiels"],
    ["Reject Non-Essential", "Odbij nepotrebne", "Nicht notwendige ablehnen", "Rechazar no esenciales", "Rejeitar não essenciais", "Refuser les non essentiels"],
    ["Accept All", "Prihvati sve", "Alle akzeptieren", "Aceptar todas", "Aceitar todos", "Tout accepter"],
    ["Customize", "Prilagodi", "Anpassen", "Personalizar", "Personalizar", "Personnaliser"],
    ["Repeat the pattern of lights", "Ponovi obrazac svetala", "Wiederhole das Lichtmuster", "Repite el patrón de luces", "Repita o padrão de luzes", "Répète la séquence de lumières"],
    ["Resend email", "Ponovo pošalji e-poštu", "E-Mail erneut senden", "Reenviar correo", "Reenviar e-mail", "Renvoyer l'e-mail"],
    ["Reset", "Resetuj", "Zurücksetzen", "Reiniciar", "Reiniciar", "Réinitialiser"],
    ["Reset your password", "Resetuj lozinku", "Passwort zurücksetzen", "Restablece tu contraseña", "Redefina sua senha", "Réinitialise ton mot de passe"],
    ["Resets Monday", "Resetuje se u ponedeljak", "Wird montags zurückgesetzt", "Se reinicia el lunes", "Reinicia na segunda-feira", "Réinitialisé le lundi"],
    ["Reward requested!", "Nagrada je zatražena!", "Belohnung angefordert!", "¡Recompensa solicitada!", "Recompensa solicitada!", "Récompense demandée !"],
    ["Rewards", "Nagrade", "Belohnungen", "Recompensas", "Recompensas", "Récompenses"],
    ["Rewards you can unlock", "Nagrade koje možeš da otključaš", "Belohnungen, die du freischalten kannst", "Recompensas que puedes desbloquear", "Recompensas que você pode liberar", "Récompenses à débloquer"],
    ["Round {#}", "Krug {#}", "Runde {#}", "Ronda {#}", "Rodada {#}", "Manche {#}"],
    ["Round {#} of {#}", "Krug {#} od {#}", "Runde {#} von {#}", "Ronda {#} de {#}", "Rodada {#} de {#}", "Manche {#} sur {#}"],
    ["Ruling out options step by step is a core reasoning skill. It helps in everything from solving riddles to comparing offers, because you learn to test one idea at a time.", "Isključivanje opcija korak po korak je ključna veština zaključivanja. Pomaže u svemu, od rešavanja zagonetki do poređenja ponuda, jer učiš da proveravaš jednu ideju po jednu.", "Optionen Schritt für Schritt auszuschließen ist eine zentrale Denkfähigkeit. Sie hilft bei allem, vom Rätsellösen bis zum Vergleichen von Angeboten, weil du lernst, eine Idee nach der anderen zu prüfen.", "Descartar opciones paso a paso es una habilidad básica de razonamiento. Ayuda en todo, desde resolver acertijos hasta comparar ofertas, porque aprendes a probar una idea a la vez.", "Descartar opções passo a passo é uma habilidade central de raciocínio. Ajuda em tudo, de resolver enigmas a comparar ofertas, porque você aprende a testar uma ideia por vez.", "Éliminer les options étape par étape est une compétence de raisonnement essentielle. Elle sert à tout, de la résolution d'énigmes à la comparaison d'offres, car on apprend à tester une idée à la fois."],
    ["SPIN", "OKRENI", "DREHEN", "GIRAR", "GIRAR", "TOURNER"],
    ["STEP {#}", "KORAK {#}", "SCHRITT {#}", "PASO {#}", "PASSO {#}", "ÉTAPE {#}"],
    ["Save preferences", "Sačuvaj podešavanja", "Einstellungen speichern", "Guardar preferencias", "Salvar preferências", "Enregistrer les préférences"],
    ["Save {#} Coins and redeem a ${#} voucher. No luck needed.", "Sakupi {#} novčića i iskoristi vaučer od ${#}. Sreća ti ne treba.", "Spare {#} Münzen und löse einen ${#}-Gutschein ein. Glück ist nicht nötig.", "Ahorra {#} monedas y canjea un cupón de ${#}. No hace falta suerte.", "Junte {#} moedas e resgate um vale de ${#}. Sem depender de sorte.", "Économise {#} pièces et échange-les contre un bon de ${#}. Pas besoin de chance."],
    ["Score: {#}", "Rezultat: {#}", "Punkte: {#}", "Puntuación: {#}", "Pontuação: {#}", "Score : {#}"],
    ["Send reset link", "Pošalji link za resetovanje", "Link zum Zurücksetzen senden", "Enviar enlace de restablecimiento", "Enviar link de redefinição", "Envoyer le lien de réinitialisation"],
    ["Sent to your PayPal email", "Šalje se na tvoju PayPal e-adresu", "An deine PayPal-E-Mail gesendet", "Se envía a tu correo de PayPal", "Enviado para o seu e-mail do PayPal", "Envoyé à ton e-mail PayPal"],
    ["Sequence Memory", "Pamćenje redosleda", "Sequenz-Gedächtnis", "Memoria de secuencias", "Memória de sequência", "Mémoire de séquence"],
    ["Serbia", "Srbija", "Serbien", "Serbia", "Sérvia", "Serbie"],
    ["Serbia · test@mail.com", "Srbija · test@mail.com", "Serbien · test@mail.com", "Serbia · test@mail.com", "Sérvia · test@mail.com", "Serbie · test@mail.com"],
    ["Share your link (demo, not a real link).", "Podeli svoj link (demo, nije pravi link).", "Teile deinen Link (Demo, kein echter Link).", "Comparte tu enlace (demo, no es un enlace real).", "Compartilhe seu link (demonstração, não é um link real).", "Partage ton lien (démo, ce n'est pas un vrai lien)."],
    ["Shield", "Štit", "Schild", "Escudo", "Escudo", "Bouclier"],
    ["Short, regular challenges train attention and working memory. Five minutes a day is enough to build a habit, and a streak makes it easier to keep. Playing also teaches patience, which research on consumer decision making links to better choices later on.", "Kratki, redovni izazovi treniraju pažnju i radnu memoriju. Pet minuta dnevno je dovoljno da se izgradi navika, a niz je lakše održavati. Igranje uči i strpljenju, što istraživanja o potrošačkom odlučivanju povezuju sa boljim izborima kasnije.", "Kurze, regelmäßige Herausforderungen trainieren Aufmerksamkeit und Arbeitsgedächtnis. Fünf Minuten am Tag reichen, um eine Gewohnheit aufzubauen, und eine Serie erleichtert das Dranbleiben. Spielen lehrt auch Geduld, die laut Forschung zum Konsumentenverhalten mit besseren späteren Entscheidungen zusammenhängt.", "Los retos cortos y regulares entrenan la atención y la memoria de trabajo. Cinco minutos al día bastan para crear un hábito, y una racha facilita mantenerlo. Jugar también enseña paciencia, que según la investigación sobre decisiones de consumo se asocia con mejores elecciones más adelante.", "Desafios curtos e regulares treinam a atenção e a memória de trabalho. Cinco minutos por dia bastam para criar um hábito, e uma sequência ajuda a mantê-lo. Jogar também ensina paciência, que pesquisas sobre decisões de consumo associam a melhores escolhas no futuro.", "Des défis courts et réguliers entraînent l'attention et la mémoire de travail. Cinq minutes par jour suffisent pour créer une habitude, et une série aide à la garder. Jouer apprend aussi la patience, que les recherches sur les décisions d'achat associent à de meilleurs choix par la suite."],
    ["Sign Up & Spin the Welcome Wheel", "Registruj se i okreni Welcome točak", "Registriere dich und drehe das Willkommensrad", "Regístrate y gira la ruleta de bienvenida", "Cadastre-se e gire a roleta de boas-vindas", "Inscris-toi et tourne la roue de bienvenue"],
    ["Sign up", "Registracija", "Registrieren", "Registrarse", "Cadastrar", "S'inscrire"],
    ["Simulated email for the demo. Nothing is actually sent.", "Simulirana e-pošta za demo. Ništa se zapravo ne šalje.", "Simulierte E-Mail für die Demo. Es wird nichts tatsächlich gesendet.", "Correo simulado para la demo. En realidad no se envía nada.", "E-mail simulado para a demonstração. Nada é realmente enviado.", "E-mail simulé pour la démo. Rien n'est réellement envoyé."],
    ["Site", "Sajt", "Website", "Sitio", "Site", "Site"],
    ["Solve Daily Logic & A/B Tests", "Rešavaj dnevnu logiku i A/B testove", "Löse tägliche Logik- & A/B-Tests", "Resuelve lógica diaria y pruebas A/B", "Resolva lógica diária e testes A/B", "Résous la logique du jour et des tests A/B"],
    ["Solve Daily Matchstick Puzzles & Quick A/B Brand Choices.", "Rešavaj dnevne zagonetke sa šibicama i brze A/B izbore brendova.", "Löse tägliche Streichholz-Rätsel & schnelle A/B-Markenentscheidungen.", "Resuelve acertijos diarios de cerillas y elige rápido entre marcas A/B.", "Resolva enigmas diários de palitos e escolhas A/B rápidas de marcas.", "Résous des énigmes d'allumettes quotidiennes et fais des choix A/B rapides entre marques."],
    ["Solve a Matchstick puzzle", "Reši zagonetku sa šibicama", "Löse ein Streichholz-Rätsel", "Resuelve un acertijo de cerillas", "Resolva um enigma de palitos", "Résous une énigme d'allumettes"],
    ["Sound on", "Zvuk uključen", "Ton an", "Sonido activado", "Som ligado", "Son activé"],
    ["Sound off", "Zvuk isključen", "Ton aus", "Sonido desactivado", "Som desligado", "Son désactivé"],
    ["Spain", "Španija", "Spanien", "España", "Espanha", "Espagne"],
    ["Spain, Poland, Mexico, Brazil", "Španija, Poljska, Meksiko, Brazil", "Spanien, Polen, Mexiko, Brasilien", "España, Polonia, México, Brasil", "Espanha, Polônia, México, Brasil", "Espagne, Pologne, Mexique, Brésil"],
    ["Spend Coins on the Weekly ${#} Gift Card Drop, or save {#} Coins for a guaranteed ${#} gift card.", "Potroši novčiće na nedeljno izvlačenje poklon kartica od ${#}, ili sačuvaj {#} novčića za zagarantovanu poklon karticu od ${#}.", "Gib Münzen für die wöchentliche ${#}-Geschenkkarten-Verlosung aus oder spare {#} Münzen für eine garantierte ${#}-Geschenkkarte.", "Gasta monedas en el sorteo semanal de tarjetas regalo de ${#} o ahorra {#} monedas para una tarjeta regalo de ${#} garantizada.", "Gaste moedas no sorteio semanal de vales-presente de ${#} ou junte {#} moedas para um vale-presente de ${#} garantido.", "Dépense des pièces pour le tirage hebdomadaire de cartes cadeaux de ${#} ou économise {#} pièces pour une carte cadeau de ${#} garantie."],
    ["Spin wheel", "Okreni točak", "Rad drehen", "Girar la ruleta", "Girar a roleta", "Tourner la roue"],
    ["Spot the different tile in {#} seconds", "Uoči drugačiju pločicu za {#} sekundi", "Finde das andere Feld in {#} Sekunden", "Encuentra la casilla diferente en {#} segundos", "Encontre o bloco diferente em {#} segundos", "Repère la case différente en {#} secondes"],
    ["Spotting small differences quickly trains selective attention, the same skill used when scanning a shelf for a product or comparing two similar designs.", "Brzo uočavanje malih razlika trenira selektivnu pažnju, istu veštinu koju koristiš kada tražiš proizvod na polici ili poredi dva slična dizajna.", "Kleine Unterschiede schnell zu erkennen trainiert die selektive Aufmerksamkeit, dieselbe Fähigkeit, die man beim Absuchen eines Regals nach einem Produkt oder beim Vergleich zweier ähnlicher Designs braucht.", "Detectar pequeñas diferencias con rapidez entrena la atención selectiva, la misma habilidad que se usa al buscar un producto en una estantería o comparar dos diseños parecidos.", "Notar pequenas diferenças rapidamente treina a atenção seletiva, a mesma habilidade usada ao procurar um produto na prateleira ou comparar dois designs parecidos.", "Repérer vite de petites différences entraîne l'attention sélective, la même compétence qu'on utilise pour chercher un produit en rayon ou comparer deux designs similaires."],
    ["Start", "Počni", "Start", "Empezar", "Começar", "Commencer"],
    ["Start Brand Lab", "Pokreni brend laboratoriju", "Marken-Labor starten", "Iniciar el laboratorio de marcas", "Iniciar o laboratório de marcas", "Lancer le labo des marques"],
    ["Streak", "Niz", "Serie", "Racha", "Sequência", "Série"],
    ["Streak bonus", "Bonus za niz", "Serien-Bonus", "Bono de racha", "Bônus de sequência", "Bonus de série"],
    ["Streak multiplier", "Množilac niza", "Serien-Multiplikator", "Multiplicador de racha", "Multiplicador de sequência", "Multiplicateur de série"],
    ["Subject: Confirm your email and spin the wheel", "Naslov: Potvrdi e-poštu i okreni točak", "Betreff: Bestätige deine E-Mail und drehe das Rad", "Asunto: Confirma tu correo y gira la ruleta", "Assunto: Confirme seu e-mail e gire a roleta", "Objet : Confirme ton e-mail et tourne la roue"],
    ["TODAY'S MISSION", "DANAŠNJA MISIJA", "HEUTIGE MISSION", "MISIÓN DE HOY", "MISSÃO DE HOJE", "MISSION DU JOUR"],
    ["Tap a matchstick to pick it up.", "Dodirni šibicu da je podigneš.", "Tippe auf ein Streichholz, um es aufzunehmen.", "Toca una cerilla para recogerla.", "Toque em um palito para pegá-lo.", "Touche une allumette pour la prendre."],
    ["Tap the button below to confirm your email address and unlock your free Welcome Spin. If you did not sign up, just ignore this message.", "Dodirni dugme ispod da potvrdiš e-adresu i otključaš besplatno Welcome okretanje. Ako se nisi registrovao/la, ignoriši ovu poruku.", "Tippe auf die Schaltfläche unten, um deine E-Mail-Adresse zu bestätigen und deinen kostenlosen Willkommens-Dreh freizuschalten. Falls du dich nicht registriert hast, ignoriere diese Nachricht.", "Toca el botón de abajo para confirmar tu correo y desbloquear tu giro de bienvenida gratis. Si no te registraste, ignora este mensaje.", "Toque no botão abaixo para confirmar seu e-mail e liberar seu giro de boas-vindas grátis. Se você não se cadastrou, ignore esta mensagem.", "Touche le bouton ci-dessous pour confirmer ton adresse e-mail et débloquer ton tour de bienvenue gratuit. Si tu ne t'es pas inscrit, ignore ce message."],
    ["Tap the design you prefer", "Dodirni dizajn koji više voliš", "Tippe auf das Design, das du bevorzugst", "Toca el diseño que prefieras", "Toque no design que prefere", "Touche le design que tu préfères"],
    ["Tap the pads in the same order.", "Dodiruj polja istim redosledom.", "Tippe die Felder in derselben Reihenfolge an.", "Toca los botones en el mismo orden.", "Toque nos botões na mesma ordem.", "Touche les pavés dans le même ordre."],
    ["Tap the tile that is different.", "Dodirni pločicu koja je drugačija.", "Tippe auf das Feld, das anders ist.", "Toca la casilla que es diferente.", "Toque no bloco que é diferente.", "Touche la case qui est différente."],
    ["Tasks", "Zadaci", "Aufgaben", "Tareas", "Tarefas", "Tâches"],
    ["Terms of Service", "Uslovi korišćenja", "Nutzungsbedingungen", "Términos del servicio", "Termos de Serviço", "Conditions d'utilisation"],
    ["That was not Option B. Quality check: please read the instruction and try again.", "To nije bila opcija B. Provera pažnje: pročitaj uputstvo i pokušaj ponovo.", "Das war nicht Option B. Aufmerksamkeitstest: Bitte lies die Anweisung und versuche es erneut.", "Esa no era la opción B. Control de atención: lee la instrucción e inténtalo de nuevo.", "Essa não era a opção B. Verificação de atenção: leia a instrução e tente de novo.", "Ce n'était pas l'option B. Contrôle d'attention : lis la consigne et réessaie."],
    ["The equation {#} + {#} = {#} is wrong. Move exactly ONE matchstick to make it true. Tap a stick to pick it up, then tap an empty spot to place it.", "Jednačina {#} + {#} = {#} je netačna. Pomeri tačno JEDNU šibicu da bude tačna. Dodirni šibicu da je podigneš, pa dodirni prazno mesto da je spustiš.", "Die Gleichung {#} + {#} = {#} ist falsch. Bewege genau EIN Streichholz, damit sie stimmt. Tippe auf ein Streichholz, um es aufzunehmen, und dann auf eine freie Stelle, um es abzulegen.", "La ecuación {#} + {#} = {#} es incorrecta. Mueve exactamente UNA cerilla para que sea cierta. Toca una cerilla para recogerla y luego toca un hueco vacío para colocarla.", "A equação {#} + {#} = {#} está errada. Mova exatamente UM palito para torná-la verdadeira. Toque em um palito para pegá-lo e depois em um espaço vazio para colocá-lo.", "L'équation {#} + {#} = {#} est fausse. Déplace exactement UNE allumette pour la rendre juste. Touche une allumette pour la prendre, puis touche un emplacement vide pour la poser."],
    ["The equation {#} - {#} = {#} is wrong. Move exactly ONE matchstick to make it true. Tap a stick to pick it up, then tap an empty spot to place it.", "Jednačina {#} - {#} = {#} je netačna. Pomeri tačno JEDNU šibicu da bude tačna. Dodirni šibicu da je podigneš, pa dodirni prazno mesto da je spustiš.", "Die Gleichung {#} - {#} = {#} ist falsch. Bewege genau EIN Streichholz, damit sie stimmt. Tippe auf ein Streichholz, um es aufzunehmen, und dann auf eine freie Stelle, um es abzulegen.", "La ecuación {#} - {#} = {#} es incorrecta. Mueve exactamente UNA cerilla para que sea cierta. Toca una cerilla para recogerla y luego toca un hueco vacío para colocarla.", "A equação {#} - {#} = {#} está errada. Mova exatamente UM palito para torná-la verdadeira. Toque em um palito para pegá-lo e depois em um espaço vazio para colocá-lo.", "L'équation {#} - {#} = {#} est fausse. Déplace exactement UNE allumette pour la rendre juste. Touche une allumette pour la prendre, puis touche un emplacement vide pour la poser."],
    ["The science of mental flexibility", "Nauka o mentalnoj fleksibilnosti", "Die Wissenschaft der geistigen Flexibilität", "La ciencia de la flexibilidad mental", "A ciência da flexibilidade mental", "La science de la flexibilité mentale"],
    ["This page is currently available in English only (prototype).", "Ova stranica je trenutno dostupna samo na engleskom (prototip).", "Diese Seite ist derzeit nur auf Englisch verfügbar (Prototyp).", "Esta página solo está disponible en inglés por ahora (prototipo).", "Esta página está disponível apenas em inglês por enquanto (protótipo).", "Cette page n'est disponible qu'en anglais pour l'instant (prototype)."],
    ["This permanently erases your account, Coins, streak and votes from this browser. It cannot be undone.", "Ovo trajno briše tvoj nalog, novčiće, niz i glasove iz ovog pregledača. Ne može se poništiti.", "Dadurch werden dein Konto, deine Münzen, deine Serie und deine Stimmen dauerhaft aus diesem Browser gelöscht. Das lässt sich nicht rückgängig machen.", "Esto borra de forma permanente tu cuenta, monedas, racha y votos de este navegador. No se puede deshacer.", "Isso apaga permanentemente sua conta, moedas, sequência e votos deste navegador. Não pode ser desfeito.", "Cela efface définitivement ton compte, tes pièces, ta série et tes votes de ce navigateur. Impossible d'annuler."],
    ["This uses", "Ovo troši", "Das kostet", "Esto usa", "Isso usa", "Cela utilise"],
    ["This week's top players", "Najbolji igrači ove nedelje", "Die besten Spieler dieser Woche", "Los mejores jugadores de esta semana", "Os melhores jogadores desta semana", "Les meilleurs joueurs de la semaine"],
    ["Tier", "Nivo", "Stufe", "Nivel", "Nível", "Palier"],
    ["Tier {#}", "Nivo {#}", "Stufe {#}", "Nivel {#}", "Nível {#}", "Palier {#}"],
    ["Tile {#}", "Pločica {#}", "Feld {#}", "Casilla {#}", "Bloco {#}", "Case {#}"],
    ["Total Coins", "Ukupno novčića", "Münzen gesamt", "Monedas totales", "Total de moedas", "Total des pièces"],
    ["Try code (attempts: {#})", "Probaj kod (pokušaja: {#})", "Code testen (Versuche: {#})", "Probar código (intentos: {#})", "Testar código (tentativas: {#})", "Essayer le code (essais : {#})"],
    ["Two ways to win: a fixed weekly prize pool, or a guaranteed ${#} voucher at {#} Coins. Examples for the prototype. Delivered digitally within {#} hours.", "Dva načina da pobediš: fiksni nedeljni fond nagrada ili zagarantovan vaučer od ${#} za {#} novčića. Primeri za prototip. Isporučuje se digitalno u roku od {#} sata.", "Zwei Wege zu gewinnen: ein fester wöchentlicher Preispool oder ein garantierter ${#}-Gutschein für {#} Münzen. Beispiele für den Prototyp. Digitale Zustellung innerhalb von {#} Stunden.", "Dos formas de ganar: una bolsa semanal fija de premios o un cupón garantizado de ${#} por {#} monedas. Ejemplos del prototipo. Entrega digital en {#} horas.", "Duas formas de ganhar: um prêmio semanal fixo ou um vale garantido de ${#} por {#} moedas. Exemplos do protótipo. Entrega digital em até {#} horas.", "Deux façons de gagner : une cagnotte hebdomadaire fixe ou un bon garanti de ${#} pour {#} pièces. Exemples pour le prototype. Livraison numérique sous {#} heures."],
    ["US, UK, Canada, Germany, France", "SAD, UK, Kanada, Nemačka, Francuska", "USA, UK, Kanada, Deutschland, Frankreich", "EE. UU., Reino Unido, Canadá, Alemania, Francia", "EUA, Reino Unido, Canadá, Alemanha, França", "États-Unis, Royaume-Uni, Canada, Allemagne, France"],
    ["United Kingdom", "Ujedinjeno Kraljevstvo", "Vereinigtes Königreich", "Reino Unido", "Reino Unido", "Royaume-Uni"],
    ["United States", "Sjedinjene Američke Države", "Vereinigte Staaten", "Estados Unidos", "Estados Unidos", "États-Unis"],
    ["United States · demo@brandpulse.test", "Sjedinjene Američke Države · demo@brandpulse.test", "Vereinigte Staaten · demo@brandpulse.test", "Estados Unidos · demo@brandpulse.test", "Estados Unidos · demo@brandpulse.test", "États-Unis · demo@brandpulse.test"],
    ["Use the clues to deduce the {#}-digit code.", "Pomoću tragova otkrij {#}-cifreni kod.", "Finde mit den Hinweisen den {#}-stelligen Code heraus.", "Usa las pistas para deducir el código de {#} dígitos.", "Use as pistas para deduzir o código de {#} dígitos.", "Utilise les indices pour déduire le code à {#} chiffres."],
    ["Username", "Korisničko ime", "Benutzername", "Nombre de usuario", "Nome de usuário", "Nom d'utilisateur"],
    ["Username must be {#}-{#} characters.", "Korisničko ime mora imati {#}-{#} znakova.", "Der Benutzername muss {#}-{#} Zeichen lang sein.", "El nombre de usuario debe tener entre {#} y {#} caracteres.", "O nome de usuário deve ter de {#} a {#} caracteres.", "Le nom d'utilisateur doit comporter entre {#} et {#} caractères."],
    ["Verify your email to unlock a FREE Welcome Spin (up to {#} Coins)!", "Potvrdi e-poštu i otključaj BESPLATNO Welcome okretanje (do {#} novčića)!", "Bestätige deine E-Mail und schalte einen KOSTENLOSEN Willkommens-Dreh frei (bis zu {#} Münzen)!", "¡Verifica tu correo y desbloquea un giro de bienvenida GRATIS (hasta {#} monedas)!", "Confirme seu e-mail e libere um giro de boas-vindas GRÁTIS (até {#} moedas)!", "Confirme ton e-mail pour débloquer un tour de bienvenue GRATUIT (jusqu'à {#} pièces) !"],
    ["Visual attention in daily life", "Vizuelna pažnja u svakodnevnom životu", "Visuelle Aufmerksamkeit im Alltag", "Atención visual en la vida diaria", "Atenção visual no dia a dia", "L'attention visuelle au quotidien"],
    ["Watch the colored pads light up in order.", "Gledaj kako se obojena polja redom pale.", "Sieh zu, wie die farbigen Felder nacheinander aufleuchten.", "Observa cómo se iluminan los botones de colores en orden.", "Observe os botões coloridos acenderem em ordem.", "Regarde les pavés colorés s'allumer dans l'ordre."],
    ["Watch the lights, then repeat them.", "Gledaj svetla, pa ih ponovi.", "Sieh dir die Lichter an und wiederhole sie dann.", "Mira las luces y luego repítelas.", "Observe as luzes e depois repita-as.", "Regarde les lumières, puis répète-les."],
    ["We sent a confirmation link to:", "Poslali smo link za potvrdu na:", "Wir haben einen Bestätigungslink gesendet an:", "Hemos enviado un enlace de confirmación a:", "Enviamos um link de confirmação para:", "Nous avons envoyé un lien de confirmation à :"],
    ["Week of {#}-{#}-{#}: {#} entries · 🎉 You won ${#}!", "Nedelja {#}-{#}-{#}: {#} prijava · 🎉 Osvojio/la si ${#}!", "Woche vom {#}-{#}-{#}: {#} Teilnahmen · 🎉 Du hast ${#} gewonnen!", "Semana del {#}-{#}-{#}: {#} participaciones · 🎉 ¡Ganaste ${#}!", "Semana de {#}-{#}-{#}: {#} participações · 🎉 Você ganhou ${#}!", "Semaine du {#}-{#}-{#} : {#} participations · 🎉 Tu as gagné ${#} !"],
    ["Week of {#}-{#}-{#}: {#} entries · not selected", "Nedelja {#}-{#}-{#}: {#} prijava · nisi izvučen/a", "Woche vom {#}-{#}-{#}: {#} Teilnahmen · nicht gezogen", "Semana del {#}-{#}-{#}: {#} participaciones · no seleccionado", "Semana de {#}-{#}-{#}: {#} participações · não sorteado", "Semaine du {#}-{#}-{#} : {#} participations · non tiré"],
    ["Weekly ${#} Gift Card Drop", "Nedeljno izvlačenje poklon kartica od ${#}", "Wöchentliche ${#}-Geschenkkarten-Verlosung", "Sorteo semanal de tarjetas regalo de ${#}", "Sorteio semanal de vales-presente de ${#}", "Tirage hebdomadaire de cartes cadeaux de ${#}"],
    ["Weekly Leaderboard", "Nedeljna rang lista", "Wöchentliche Rangliste", "Clasificación semanal", "Ranking semanal", "Classement hebdomadaire"],
    ["Welcome back", "Dobrodošao/la nazad", "Willkommen zurück", "Bienvenido de nuevo", "Bem-vindo de volta", "Bon retour"],
    ["What is A/B testing?", "Šta je A/B testiranje?", "Was ist A/B-Testing?", "¿Qué es una prueba A/B?", "O que é teste A/B?", "Qu'est-ce qu'un test A/B ?"],
    ["Which app icon would you tap first?", "Koju ikonicu aplikacije bi prvu dodirnuo/la?", "Auf welches App-Symbol würdest du zuerst tippen?", "¿Qué icono de app tocarías primero?", "Em qual ícone de app você tocaria primeiro?", "Sur quelle icône d'appli toucherais-tu en premier ?"],
    ["Which logo fits a coffee brand better?", "Koji logotip bolje pristaje brendu kafe?", "Welches Logo passt besser zu einer Kaffeemarke?", "¿Qué logotipo encaja mejor con una marca de café?", "Qual logotipo combina mais com uma marca de café?", "Quel logo convient le mieux à une marque de café ?"],
    ["Why daily games help your focus", "Zašto dnevne igre pomažu fokusu", "Warum tägliche Spiele deinen Fokus verbessern", "Por qué los juegos diarios ayudan a tu concentración", "Por que jogos diários ajudam seu foco", "Pourquoi les jeux quotidiens aident ta concentration"],
    ["Win & Redeem Gift Cards", "Osvoji i iskoristi poklon kartice", "Gewinne & löse Geschenkkarten ein", "Gana y canjea tarjetas regalo", "Ganhe e resgate vales-presente", "Gagne et échange des cartes cadeaux"],
    ["Winners per week", "Dobitnika nedeljno", "Gewinner pro Woche", "Ganadores por semana", "Ganhadores por semana", "Gagnants par semaine"],
    ["Working memory in everyday life", "Radna memorija u svakodnevnom životu", "Arbeitsgedächtnis im Alltag", "La memoria de trabajo en la vida diaria", "Memória de trabalho no dia a dia", "La mémoire de travail au quotidien"],
    ["Works on Temu and global stores", "Radi na Temu-u i u svetskim prodavnicama", "Funktioniert bei Temu und globalen Shops", "Funciona en Temu y tiendas de todo el mundo", "Funciona na Temu e em lojas do mundo todo", "Fonctionne sur Temu et dans les boutiques du monde entier"],
    ["Wrong email or password.", "Pogrešna e-adresa ili lozinka.", "Falsche E-Mail oder falsches Passwort.", "Correo o contraseña incorrectos.", "E-mail ou senha incorretos.", "E-mail ou mot de passe incorrect."],
    ["Yes, send me daily email reminders to protect my Daily Streak (CAN-SPAM &amp; GDPR compliant: unsubscribe in {#} click anytime). <span class=\"muted\">(optional)</span>", "Da, šaljite mi dnevne podsetnike e-poštom da zaštitim svoj dnevni niz (u skladu sa CAN-SPAM i GDPR: odjava jednim klikom u bilo kom trenutku). <span class=\"muted\">(opciono)</span>", "Ja, sendet mir tägliche E-Mail-Erinnerungen, um meine Tagesserie zu schützen (CAN-SPAM- und DSGVO-konform: jederzeit mit {#} Klick abbestellbar). <span class=\"muted\">(optional)</span>", "Sí, envíame recordatorios diarios por correo para proteger mi racha diaria (cumple con CAN-SPAM y RGPD: cancela con {#} clic cuando quieras). <span class=\"muted\">(opcional)</span>", "Sim, enviem-me lembretes diários por e-mail para proteger minha sequência diária (em conformidade com CAN-SPAM e LGPD/GDPR: cancele com {#} clique quando quiser). <span class=\"muted\">(opcional)</span>", "Oui, envoyez-moi des rappels quotidiens par e-mail pour protéger ma série quotidienne (conforme CAN-SPAM et RGPD : désinscription en {#} clic à tout moment). <span class=\"muted\">(facultatif)</span>"],
    ["You can delete your account and every piece of data stored in this browser at any time.", "Svoj nalog i sve podatke sačuvane u ovom pregledaču možeš da obrišeš u bilo kom trenutku.", "Du kannst dein Konto und alle in diesem Browser gespeicherten Daten jederzeit löschen.", "Puedes eliminar tu cuenta y todos los datos guardados en este navegador en cualquier momento.", "Você pode excluir sua conta e todos os dados salvos neste navegador a qualquer momento.", "Tu peux supprimer ton compte et toutes les données stockées dans ce navigateur à tout moment."],
    ["You can redeem a reward now!", "Sada možeš da iskoristiš nagradu!", "Du kannst jetzt eine Belohnung einlösen!", "¡Ya puedes canjear una recompensa!", "Você já pode resgatar uma recompensa!", "Tu peux maintenant échanger une récompense !"],
    ["You completed {#} rounds", "Završio/la si {#} krugova", "Du hast {#} Runden geschafft", "Completaste {#} rondas", "Você concluiu {#} rodadas", "Tu as terminé {#} manches"],
    ["You must accept the Terms of Service and Privacy Policy.", "Moraš da prihvatiš Uslove korišćenja i Politiku privatnosti.", "Du musst die Nutzungsbedingungen und die Datenschutzerklärung akzeptieren.", "Debes aceptar los Términos del servicio y la Política de privacidad.", "Você deve aceitar os Termos de Serviço e a Política de Privacidade.", "Tu dois accepter les Conditions d'utilisation et la Politique de confidentialité."],
    ["You need {#} more Coins", "Treba ti još {#} novčića", "Dir fehlen noch {#} Münzen", "Te faltan {#} monedas", "Faltam {#} moedas", "Il te manque {#} pièces"],
    ["You won the Weekly Drop!", "Osvojio/la si nedeljno izvlačenje!", "Du hast die Wochenverlosung gewonnen!", "¡Ganaste el sorteo semanal!", "Você ganhou o sorteio semanal!", "Tu as gagné le tirage hebdomadaire !"],
    ["Your chance to win this week:", "Tvoja šansa da pobediš ove nedelje:", "Deine Gewinnchance diese Woche:", "Tu probabilidad de ganar esta semana:", "Sua chance de ganhar nesta semana:", "Tes chances de gagner cette semaine :"],
    ["Your country:", "Tvoja zemlja:", "Dein Land:", "Tu país:", "Seu país:", "Ton pays :"],
    ["Your data (GDPR)", "Tvoji podaci (GDPR)", "Deine Daten (DSGVO)", "Tus datos (RGPD)", "Seus dados (LGPD/GDPR)", "Tes données (RGPD)"],
    ["Your email is confirmed. Spin for your free welcome prize!", "Tvoja e-pošta je potvrđena. Okreni točak za besplatnu dobrodošlicu!", "Deine E-Mail ist bestätigt. Drehe für deinen kostenlosen Willkommenspreis!", "Tu correo está confirmado. ¡Gira para tu premio de bienvenida gratis!", "Seu e-mail foi confirmado. Gire para ganhar seu prêmio de boas-vindas grátis!", "Ton e-mail est confirmé. Tourne la roue pour ton cadeau de bienvenue gratuit !"],
    ["Your entries this week", "Tvoje prijave ove nedelje", "Deine Teilnahmen diese Woche", "Tus participaciones esta semana", "Suas participações nesta semana", "Tes participations cette semaine"],
    ["Your first Welcome Spin is waiting.", "Tvoje prvo Welcome okretanje te čeka.", "Dein erster Willkommens-Dreh wartet.", "Tu primer giro de bienvenida te espera.", "Seu primeiro giro de boas-vindas está esperando.", "Ton premier tour de bienvenue t'attend."],
    ["Your password", "Tvoja lozinka", "Dein Passwort", "Tu contraseña", "Sua senha", "Ton mot de passe"],
    ["Your rewards", "Tvoje nagrade", "Deine Belohnungen", "Tus recompensas", "Suas recompensas", "Tes récompenses"],
    ["[Google AdSense Display Slot - {#}x{#}]", "[Google AdSense reklamni prostor - {#}x{#}]", "[Google-AdSense-Anzeigenplatz - {#}x{#}]", "[Espacio de anuncio Google AdSense - {#}x{#}]", "[Espaço de anúncio Google AdSense - {#}x{#}]", "[Emplacement Google AdSense - {#}x{#}]"],
    ["e.g. QuickFox", "npr. QuickFox", "z. B. QuickFox", "p. ej., QuickFox", "ex.: QuickFox", "p. ex. QuickFox"],
    ["up to +{#}", "do +{#}", "bis zu +{#}", "hasta +{#}", "até +{#}", "jusqu'à +{#}"],
    ["up to +{#} Coins", "do +{#} novčića", "bis zu +{#} Münzen", "hasta +{#} monedas", "até +{#} moedas", "jusqu'à +{#} pièces"],
    ["will be delivered automatically to", "biće automatski isporučeno na", "wird automatisch zugestellt an", "se entregará automáticamente a", "será entregue automaticamente a", "sera envoyée automatiquement à"],
    ["within {#} hours (simulated).", "u roku od {#} sata (simulacija).", "innerhalb von {#} Stunden (simuliert).", "en {#} horas (simulado).", "em até {#} horas (simulado).", "sous {#} heures (simulé)."],
    ["within {#} hours via Tremendous eGift digital delivery (simulated in this demo, nothing is sent).", "u roku od {#} sata preko Tremendous eGift digitalne isporuke (simulirano u ovom demou, ništa se ne šalje).", "innerhalb von {#} Stunden per digitaler Tremendous-eGift-Zustellung (in dieser Demo simuliert, es wird nichts gesendet).", "en {#} horas mediante la entrega digital Tremendous eGift (simulado en esta demo, no se envía nada).", "em até {#} horas pela entrega digital Tremendous eGift (simulado nesta demonstração, nada é enviado).", "sous {#} heures via la livraison numérique Tremendous eGift (simulé dans cette démo, rien n'est envoyé)."],
    ["{#} Coins", "{#} novčića", "{#} Münzen", "{#} monedas", "{#} moedas", "{#} pièces"],
    ["{#} XP", "{#} XP", "{#} XP", "{#} XP", "{#} XP", "{#} XP"],
    ["{#} more Coins to unlock.", "Još {#} novčića do otključavanja.", "Noch {#} Münzen bis zur Freischaltung.", "Faltan {#} monedas para desbloquear.", "Faltam {#} moedas para liberar.", "Encore {#} pièces pour débloquer."],
    ["{#} of {#} tasks done", "{#} od {#} zadataka urađeno", "{#} von {#} Aufgaben erledigt", "{#} de {#} tareas hechas", "{#} de {#} tarefas concluídas", "{#} tâches sur {#} terminées"],
    ["{#} rapid choices, about {#} seconds", "{#} brzih izbora, oko {#} sekundi", "{#} schnelle Entscheidungen, etwa {#} Sekunden", "{#} elecciones rápidas, unos {#} segundos", "{#} escolhas rápidas, cerca de {#} segundos", "{#} choix rapides, environ {#} secondes"],
    ["{#} winners x ${#} every week. Spend Coins to enter.", "{#} dobitnika x ${#} svake nedelje. Potroši novčiće da učestvuješ.", "{#} Gewinner x ${#} jede Woche. Gib Münzen aus, um teilzunehmen.", "{#} ganadores x ${#} cada semana. Gasta monedas para participar.", "{#} ganhadores x ${#} toda semana. Gaste moedas para participar.", "{#} gagnants x ${#} chaque semaine. Dépense des pièces pour participer."],
    ["{#} winners x ${#} gift card. Earn up to 2 entries a week by staying active. The draw runs every Tuesday. Free to play, no purchase necessary.", "{#} dobitnika x poklon kartica od ${#}. Potroši novčiće da učestvuješ. Izvlačenje je svakog utorka. Besplatno za igranje, kupovina nije potrebna.", "{#} Gewinner x ${#}-Geschenkkarte. Gib Münzen aus, um teilzunehmen. Die Ziehung findet jeden Dienstag statt. Kostenlos spielbar, kein Kauf nötig.", "{#} ganadores x tarjeta regalo de ${#}. Gasta monedas para participar. El sorteo es cada martes. Gratis, sin compra necesaria.", "{#} ganhadores x vale-presente de ${#}. Gaste moedas para participar. O sorteio acontece toda terça. Gratuito, sem necessidade de compra.", "{#} gagnants x carte cadeau de ${#}. Dépense des pièces pour participer. Le tirage a lieu chaque mardi. Gratuit, aucun achat requis."],
    ["{#}-{#}-{#} · ${#} Amazon eGift Card ·", "{#}-{#}-{#} · ${#} Amazon eGift kartica ·", "{#}-{#}-{#} · ${#}-Amazon-eGift-Karte ·", "{#}-{#}-{#} · Tarjeta regalo Amazon de ${#} ·", "{#}-{#}-{#} · Vale-presente Amazon de ${#} ·", "{#}-{#}-{#} · Carte cadeau Amazon de ${#} ·"],
    ["{#}-{#}-{#} · ${#} Prepaid Virtual Visa ·", "{#}-{#}-{#} · ${#} prepaid virtuelna Visa ·", "{#}-{#}-{#} · ${#} virtuelle Prepaid-Visa ·", "{#}-{#}-{#} · Visa virtual prepago de ${#} ·", "{#}-{#}-{#} · Visa virtual pré-paga de ${#} ·", "{#}-{#}-{#} · Visa virtuelle prépayée de ${#} ·"],
    ["{#}-{#}-{#} · ${#} PayPal Payout ·", "{#}-{#}-{#} · ${#} isplata preko PayPal-a ·", "{#}-{#}-{#} · ${#} PayPal-Auszahlung ·", "{#}-{#}-{#} · Pago de ${#} por PayPal ·", "{#}-{#}-{#} · Pagamento de ${#} via PayPal ·", "{#}-{#}-{#} · Paiement PayPal de ${#} ·"],
    ["{#}-{#}-{#} · ${#} Gift Card (Weekly Drop win) ·", "{#}-{#}-{#} · poklon kartica od ${#} (dobitak iz nedeljnog izvlačenja) ·", "{#}-{#}-{#} · ${#}-Geschenkkarte (Wochenverlosung gewonnen) ·", "{#}-{#}-{#} · Tarjeta regalo de ${#} (premio del sorteo semanal) ·", "{#}-{#}-{#} · Vale-presente de ${#} (prêmio do sorteio semanal) ·", "{#}-{#}-{#} · Carte cadeau de ${#} (gagnée au tirage hebdomadaire) ·"],
    ["{#}/{#} completed", "{#}/{#} završeno", "{#}/{#} abgeschlossen", "{#}/{#} completadas", "{#}/{#} concluídas", "{#}/{#} terminées"],
    ["· Tier {#} · {#}x", "· nivo {#} · {#}x", "· Stufe {#} · {#}x", "· nivel {#} · {#}x", "· nível {#} · {#}x", "· palier {#} · {#}x"],
    ["← Back", "← Nazad", "← Zurück", "← Atrás", "← Voltar", "← Retour"],
    ["← Back to games", "← Nazad na igre", "← Zurück zu den Spielen", "← Volver a los juegos", "← Voltar aos jogos", "← Retour aux jeux"],
    ["⏭️ Demo: Simulate Next Day (day {#})", "⏭️ Demo: simuliraj sledeći dan (dan {#})", "⏭️ Demo: Nächsten Tag simulieren (Tag {#})", "⏭️ Demo: simular el día siguiente (día {#})", "⏭️ Demo: simular o próximo dia (dia {#})", "⏭️ Démo : simuler le jour suivant (jour {#})"],
    ["☀️ Check in now (+{#} Coins)", "☀️ Prijavi se sada (+{#} novčića)", "☀️ Jetzt einchecken (+{#} Münzen)", "☀️ Regístrate ahora (+{#} monedas)", "☀️ Faça check-in agora (+{#} moedas)", "☀️ Connecte-toi maintenant (+{#} pièces)"],
    ["⚡ Instant Demo Mode", "⚡ Trenutni demo režim", "⚡ Sofort-Demo-Modus", "⚡ Modo demo instantáneo", "⚡ Modo demonstração instantâneo", "⚡ Mode démo instantané"],
    ["⚡ Quick games", "⚡ Brze igre", "⚡ Schnellspiele", "⚡ Juegos rápidos", "⚡ Jogos rápidos", "⚡ Jeux rapides"],
    ["⚡ {#}-Click Demo Login", "⚡ Demo prijava jednim klikom", "⚡ {#}-Klick-Demo-Anmeldung", "⚡ Inicio de sesión demo con {#} clic", "⚡ Login de demonstração com {#} clique", "⚡ Connexion démo en {#} clic"],
    ["✅ Confirm Email Address", "✅ Potvrdi e-adresu", "✅ E-Mail-Adresse bestätigen", "✅ Confirmar correo electrónico", "✅ Confirmar endereço de e-mail", "✅ Confirmer l'adresse e-mail"],
    ["🌍 <b>Geo-weighted Coin rates:</b> Coins follow the ad value of each country, so every player earns their voucher with revenue they generated.", "🌍 <b>Stope novčića prema zemlji:</b> novčići prate vrednost oglasa u svakoj zemlji, pa svaki igrač zarađuje svoj vaučer prihodom koji je sam stvorio.", "🌍 <b>Geo-gewichtete Münzraten:</b> Münzen richten sich nach dem Anzeigenwert jedes Landes, sodass jeder Spieler seinen Gutschein mit selbst erzeugten Einnahmen verdient.", "🌍 <b>Tasas de monedas por país:</b> las monedas siguen el valor publicitario de cada país, así que cada jugador gana su cupón con ingresos que él mismo generó.", "🌍 <b>Taxas de moedas por país:</b> as moedas acompanham o valor dos anúncios de cada país, então cada jogador ganha seu vale com a receita que ele mesmo gerou.", "🌍 <b>Taux de pièces selon le pays :</b> les pièces suivent la valeur publicitaire de chaque pays, ainsi chaque joueur gagne son bon avec les revenus qu'il a générés."],
    ["🌍 Global", "🌍 Globalno", "🌍 Weltweit", "🌍 Global", "🌍 Global", "🌍 Monde"],
    ["🎁 ${#} Gift Card, guaranteed", "🎁 Poklon kartica od ${#}, zagarantovano", "🎁 ${#}-Geschenkkarte, garantiert", "🎁 Tarjeta regalo de ${#}, garantizada", "🎁 Vale-presente de ${#}, garantido", "🎁 Carte cadeau de ${#}, garantie"],
    ["🎉 Welcome Spin", "🎉 Welcome okretanje", "🎉 Willkommens-Dreh", "🎉 Giro de bienvenida", "🎉 Giro de boas-vindas", "🎉 Tour de bienvenue"],
    ["🎟️ Enter the Drop ({#} Coins)", "🎟️ Uđi u izvlačenje ({#} novčića)", "🎟️ An der Verlosung teilnehmen ({#} Münzen)", "🎟️ Entrar al sorteo ({#} monedas)", "🎟️ Entrar no sorteio ({#} moedas)", "🎟️ Participer au tirage ({#} pièces)"],
    ["🎟️ Entry added! Good luck in Tuesday's draw", "🎟️ Prijava dodata! Srećno na nedeljnom izvlačenju", "🎟️ Teilnahme hinzugefügt! Viel Glück bei der Dienstagsziehung", "🎟️ ¡Participación añadida! Suerte en el sorteo del martes", "🎟️ Participação adicionada! Boa sorte no sorteio de terça", "🎟️ Participation ajoutée ! Bonne chance pour le tirage de mardi"],
    ["🎟️ Weekly ${#} Gift Card Drop", "🎟️ Nedeljno izvlačenje poklon kartica od ${#}", "🎟️ Wöchentliche ${#}-Geschenkkarten-Verlosung", "🎟️ Sorteo semanal de tarjetas regalo de ${#}", "🎟️ Sorteio semanal de vales-presente de ${#}", "🎟️ Tirage hebdomadaire de cartes cadeaux de ${#}"],
    ["🎰 Demo: Run Weekly Draw (you win)", "🎰 Demo: pokreni nedeljno izvlačenje (ti pobeđuješ)", "🎰 Demo: Wochenziehung starten (du gewinnst)", "🎰 Demo: ejecutar el sorteo semanal (tú ganas)", "🎰 Demo: executar o sorteio semanal (você ganha)", "🎰 Démo : lancer le tirage hebdomadaire (tu gagnes)"],
    ["👀 Watch carefully...", "👀 Gledaj pažljivo...", "👀 Sieh genau hin...", "👀 Mira con atención...", "👀 Observe com atenção...", "👀 Regarde bien..."],
    ["👆 Your turn: repeat the pattern", "👆 Tvoj red: ponovi obrazac", "👆 Du bist dran: Wiederhole das Muster", "👆 Tu turno: repite el patrón", "👆 Sua vez: repita o padrão", "👆 À toi : répète la séquence"],
    ["💰 Demo: +{#} Coins", "💰 Demo: +{#} novčića", "💰 Demo: +{#} Münzen", "💰 Demo: +{#} monedas", "💰 Demo: +{#} moedas", "💰 Démo : +{#} pièces"],
    ["💼 How this makes money", "💼 Kako ovo zarađuje", "💼 So verdient das Geld", "💼 Cómo gana dinero esto", "💼 Como isso gera dinheiro", "💼 Comment ça rapporte"],
    ["📤 Share Score", "📤 Podeli rezultat", "📤 Punktzahl teilen", "📤 Compartir puntuación", "📤 Compartilhar pontuação", "📤 Partager le score"],
    ["📥 Inbox preview (simulated)", "📥 Pregled sandučeta (simulacija)", "📥 Posteingangsvorschau (simuliert)", "📥 Vista previa de la bandeja (simulada)", "📥 Prévia da caixa de entrada (simulada)", "📥 Aperçu de la boîte de réception (simulé)"],
    ["🔥 {#} Day", "🔥 {#} dan", "🔥 {#} Tag", "🔥 {#} día", "🔥 {#} dia", "🔥 {#} jour"],
    ["🔥 {#} Days", "🔥 {#} dana", "🔥 {#} Tage", "🔥 {#} días", "🔥 {#} dias", "🔥 {#} jours"],
    ["🔥 {#}-day streak", "🔥 niz od {#} dana", "🔥 {#}-Tage-Serie", "🔥 racha de {#} días", "🔥 sequência de {#} dias", "🔥 série de {#} jours"],
    ["🗑️ Delete My Account & All Data", "🗑️ Obriši moj nalog i sve podatke", "🗑️ Mein Konto & alle Daten löschen", "🗑️ Eliminar mi cuenta y todos los datos", "🗑️ Excluir minha conta e todos os dados", "🗑️ Supprimer mon compte et toutes mes données"],
    ["🗳️ Quick votes", "🗳️ Brzi glasovi", "🗳️ Schnelle Abstimmungen", "🗳️ Votos rápidos", "🗳️ Votos rápidos", "🗳️ Votes rapides"],
    ["🛡️ <b>Why this is safe for the company:</b> the prize pool is fixed. Whether {#} or {#} players take part, we pay out exactly <b>${#} per week</b>. More players only lower each player's odds, never our cost.", "🛡️ <b>Zašto je ovo bezbedno za kompaniju:</b> fond nagrada je fiksan. Bilo da učestvuje {#} ili {#} igrača, isplaćujemo tačno <b>${#} nedeljno</b>. Više igrača samo smanjuje šanse svakog igrača, nikada naš trošak.", "🛡️ <b>Warum das für das Unternehmen sicher ist:</b> Der Preispool ist fest. Ob {#} oder {#} Spieler teilnehmen, wir zahlen genau <b>${#} pro Woche</b> aus. Mehr Spieler senken nur die Chancen jedes Einzelnen, nie unsere Kosten.", "🛡️ <b>Por qué esto es seguro para la empresa:</b> la bolsa de premios es fija. Participen {#} o {#} jugadores, pagamos exactamente <b>${#} por semana</b>. Más jugadores solo reducen las probabilidades de cada uno, nunca nuestro coste.", "🛡️ <b>Por que isso é seguro para a empresa:</b> o prêmio total é fixo. Participem {#} ou {#} jogadores, pagamos exatamente <b>${#} por semana</b>. Mais jogadores só reduzem a chance de cada um, nunca o nosso custo.", "🛡️ <b>Pourquoi c'est sûr pour l'entreprise :</b> la cagnotte est fixe. Que {#} ou {#} joueurs participent, nous versons exactement <b>${#} par semaine</b>. Plus de joueurs réduisent seulement les chances de chacun, jamais notre coût."],
    ["🧠 Brain puzzles", "🧠 Zagonetke za mozak", "🧠 Denkrätsel", "🧠 Acertijos mentales", "🧠 Enigmas mentais", "🧠 Casse-têtes"],
    ["🧪 Demo tools", "🧪 Demo alati", "🧪 Demo-Werkzeuge", "🧪 Herramientas de demostración", "🧪 Ferramentas de demonstração", "🧪 Outils de démonstration"],
    ["🪙 {#} Coins", "🪙 {#} novčića", "🪙 {#} Münzen", "🪙 {#} monedas", "🪙 {#} moedas", "🪙 {#} pièces"],
    ["Analytics", "Analitika", "Analyse", "Analítica", "Análise", "Statistiques"],
    ["Anonymous usage statistics (analytics_storage).", "Anonimna statistika korišćenja (analytics_storage).", "Anonyme Nutzungsstatistiken (analytics_storage).", "Estadísticas de uso anónimas (analytics_storage).", "Estatísticas de uso anônimas (analytics_storage).", "Statistiques d'utilisation anonymes (analytics_storage)."],
    ["You need {#} more Coins to enter", "Treba ti još {#} novčića da učestvuješ", "Dir fehlen noch {#} Münzen zur Teilnahme", "Te faltan {#} monedas para participar", "Faltam {#} moedas para participar", "Il te manque {#} pièces pour participer"],
    ["You reached the weekly limit of {#} entries", "Dostigao/la si nedeljni limit od {#} prijava", "Du hast das Wochenlimit von {#} Teilnahmen erreicht", "Has alcanzado el límite semanal de {#} participaciones", "Você atingiu o limite semanal de {#} participações", "Tu as atteint la limite hebdomadaire de {#} participations"],
    ["Enter the Weekly Drop first (Rewards tab)", "Prvo uđi u nedeljno izvlačenje (kartica Nagrade)", "Nimm zuerst an der Wochenverlosung teil (Tab Belohnungen)", "Primero entra en el sorteo semanal (pestaña Recompensas)", "Primeiro entre no sorteio semanal (aba Recompensas)", "Participe d'abord au tirage hebdomadaire (onglet Récompenses)"],
    ["{#}x Boost ready for your next reward!", "{#}x pojačanje je spremno za tvoju sledeću nagradu!", "{#}x-Boost bereit für deine nächste Belohnung!", "¡Impulso {#}x listo para tu próxima recompensa!", "Impulso {#}x pronto para sua próxima recompensa!", "Boost {#}x prêt pour ta prochaine récompense !"],
    ["(Tier {#} based on local ad value). 🛡️ Streak Shields: {#}", "(nivo {#} prema lokalnoj vrednosti oglasa). 🛡️ Štitovi za niz: {#}", "(Stufe {#} nach lokalem Anzeigenwert). 🛡️ Serien-Schilde: {#}", "(nivel {#} según el valor local de los anuncios). 🛡️ Escudos de racha: {#}", "(nível {#} conforme o valor local dos anúncios). 🛡️ Escudos de sequência: {#}", "(palier {#} selon la valeur publicitaire locale). 🛡️ Boucliers de série : {#}"],
    [" 🛡️ Streak Shields: {#}", " 🛡️ Štitovi za niz: {#}", " 🛡️ Serien-Schilde: {#}", " 🛡️ Escudos de racha: {#}", " 🛡️ Escudos de sequência: {#}", " 🛡️ Boucliers de série : {#}"],
    ["🛡️ Streak Shields: {#}", "🛡️ Štitovi za niz: {#}", "🛡️ Serien-Schilde: {#}", "🛡️ Escudos de racha: {#}", "🛡️ Escudos de sequência: {#}", "🛡️ Boucliers de série : {#}"],
    ["Streak Shield saved your streak!", "Štit za niz je spasao tvoj niz!", "Das Serien-Schild hat deine Serie gerettet!", "¡El escudo de racha salvó tu racha!", "O escudo de sequência salvou sua sequência!", "Le bouclier de série a sauvé ta série !"],
    ["Reminders on", "Podsetnici uključeni", "Erinnerungen an", "Recordatorios activados", "Lembretes ativados", "Rappels activés"],
    ["Reminders off", "Podsetnici isključeni", "Erinnerungen aus", "Recordatorios desactivados", "Lembretes desativados", "Rappels désactivés"],
    ["Score copied to clipboard!", "Rezultat je kopiran u klipbord!", "Punktzahl in die Zwischenablage kopiert!", "¡Puntuación copiada al portapapeles!", "Pontuação copiada para a área de transferência!", "Score copié dans le presse-papiers !"],
    ["Select the text and press Ctrl+C", "Izaberi tekst i pritisni Ctrl+C", "Markiere den Text und drücke Strg+C", "Selecciona el texto y pulsa Ctrl+C", "Selecione o texto e pressione Ctrl+C", "Sélectionne le texte et appuie sur Ctrl+C"],
    ["Press Ctrl+C to copy", "Pritisni Ctrl+C da kopiraš", "Drücke Strg+C zum Kopieren", "Pulsa Ctrl+C para copiar", "Pressione Ctrl+C para copiar", "Appuie sur Ctrl+C pour copier"],
    ["Share your score", "Podeli svoj rezultat", "Teile deine Punktzahl", "Comparte tu puntuación", "Compartilhe sua pontuação", "Partage ton score"],
    ["📋 Copy", "📋 Kopiraj", "📋 Kopieren", "📋 Copiar", "📋 Copiar", "📋 Copier"],
    ["Close", "Zatvori", "Schließen", "Cerrar", "Fechar", "Fermer"],
    ["You are already holding a matchstick. Place it first.", "Već držiš šibicu. Prvo je spusti.", "Du hältst bereits ein Streichholz. Lege es zuerst ab.", "Ya tienes una cerilla en la mano. Colócala primero.", "Você já está segurando um palito. Coloque-o primeiro.", "Tu tiens déjà une allumette. Pose-la d'abord."],
    ["Back where it started. Try a different move.", "Vratilo se na početak. Probaj drugi potez.", "Zurück am Anfang. Versuche einen anderen Zug.", "Volvió al punto de partida. Prueba otro movimiento.", "Voltou ao início. Tente outro movimento.", "De retour au point de départ. Essaie un autre déplacement."],
    ["Only {#} matchstick may move. Press Reset and try again.", "Sme da se pomeri samo {#} šibica. Pritisni Resetuj i pokušaj ponovo.", "Es darf nur {#} Streichholz bewegt werden. Drücke Zurücksetzen und versuche es erneut.", "Solo se puede mover {#} cerilla. Pulsa Reiniciar e inténtalo de nuevo.", "Só {#} palito pode se mover. Pressione Reiniciar e tente de novo.", "Une seule allumette peut bouger ({#}). Appuie sur Réinitialiser et réessaie."],
    ["Tap an empty spot to place the matchstick.", "Dodirni prazno mesto da spustiš šibicu.", "Tippe auf eine freie Stelle, um das Streichholz abzulegen.", "Toca un hueco vacío para colocar la cerilla.", "Toque em um espaço vazio para colocar o palito.", "Touche un emplacement vide pour poser l'allumette."],
    ["Puzzle solved", "Zagonetka rešena", "Rätsel gelöst", "Acertijo resuelto", "Enigma resolvido", "Énigme résolue"],
    ["🎉 Solved! +{#} Coins", "🎉 Rešeno! +{#} novčića", "🎉 Gelöst! +{#} Münzen", "🎉 ¡Resuelto! +{#} monedas", "🎉 Resolvido! +{#} moedas", "🎉 Résolu ! +{#} pièces"],
    ["🎉 Solved! (Already completed today, so no extra coins.)", "🎉 Rešeno! (Već završeno danas, pa nema dodatnih novčića.)", "🎉 Gelöst! (Heute schon abgeschlossen, daher keine zusätzlichen Münzen.)", "🎉 ¡Resuelto! (Ya completado hoy, así que no hay monedas extra.)", "🎉 Resolvido! (Já concluído hoje, então sem moedas extras.)", "🎉 Résolu ! (Déjà terminé aujourd'hui, donc pas de pièces en plus.)"],
    ["🔓 Cracked! +{#} Coins", "🔓 Provaljeno! +{#} novčića", "🔓 Geknackt! +{#} Münzen", "🔓 ¡Abierta! +{#} monedas", "🔓 Aberto! +{#} moedas", "🔓 Crocheté ! +{#} pièces"],
    ["🔓 Cracked! (Already completed today, so no extra coins.)", "🔓 Provaljeno! (Već završeno danas, pa nema dodatnih novčića.)", "🔓 Geknackt! (Heute schon abgeschlossen, daher keine zusätzlichen Münzen.)", "🔓 ¡Abierta! (Ya completado hoy, así que no hay monedas extra.)", "🔓 Aberto! (Já concluído hoje, então sem moedas extras.)", "🔓 Crocheté ! (Déjà terminé aujourd'hui, donc pas de pièces en plus.)"],
    ["🧠 Brain tip: eliminating digits that cannot be right is faster than guessing. Detectives and analysts use the same trick.", "🧠 Savet za mozak: eliminisanje cifara koje ne mogu biti tačne brže je od nagađanja. Detektivi i analitičari koriste isti trik.", "🧠 Denk-Tipp: Ziffern auszuschließen, die nicht stimmen können, ist schneller als Raten. Detektive und Analysten nutzen denselben Trick.", "🧠 Consejo mental: descartar los dígitos que no pueden ser es más rápido que adivinar. Detectives y analistas usan el mismo truco.", "🧠 Dica mental: eliminar dígitos que não podem estar certos é mais rápido do que chutar. Detetives e analistas usam o mesmo truque.", "🧠 Astuce : éliminer les chiffres impossibles est plus rapide que deviner. Les détectives et les analystes utilisent la même technique."],
    ["Focus tip: when you get stuck, change the question. Instead of \"what is wrong?\", ask \"which symbol could give up a piece?\".", "Savet za fokus: kad zapneš, promeni pitanje. Umesto „šta je pogrešno?”, pitaj „koji simbol može da se odrekne jednog dela?”.", "Fokus-Tipp: Wenn du feststeckst, ändere die Frage. Statt „Was ist falsch?“ frage „Welches Zeichen könnte ein Stück abgeben?“.", "Consejo de enfoque: cuando te atasques, cambia la pregunta. En vez de «¿qué está mal?», pregunta «¿qué símbolo podría ceder una pieza?».", "Dica de foco: quando travar, mude a pergunta. Em vez de «o que está errado?», pergunte «qual símbolo poderia ceder uma peça?».", "Astuce de concentration : quand tu bloques, change la question. Au lieu de « qu'est-ce qui ne va pas ? », demande-toi « quel symbole pourrait céder une pièce ? »."],
    ["Brain tip: puzzles that look similar often share a trick. Spotting patterns is a skill that grows with daily practice.", "Savet za mozak: zagonetke koje liče često dele isti trik. Uočavanje obrazaca je veština koja raste uz svakodnevnu vežbu.", "Denk-Tipp: Ähnlich aussehende Rätsel haben oft denselben Trick. Muster zu erkennen ist eine Fähigkeit, die mit täglichem Üben wächst.", "Consejo mental: los acertijos que se parecen suelen compartir un truco. Detectar patrones es una habilidad que crece con la práctica diaria.", "Dica mental: enigmas parecidos costumam compartilhar um truque. Perceber padrões é uma habilidade que cresce com a prática diária.", "Astuce : les énigmes qui se ressemblent partagent souvent la même technique. Repérer des motifs est une compétence qui progresse avec la pratique quotidienne."],
    ["All {#} tasks done! 🎉", "Svih {#} zadataka je urađeno! 🎉", "Alle {#} Aufgaben erledigt! 🎉", "¡Las {#} tareas están hechas! 🎉", "As {#} tarefas foram concluídas! 🎉", "Les {#} tâches sont terminées ! 🎉"],
    ["Open your Daily Chest for a bonus.", "Otvori Dnevni kovčeg za bonus.", "Öffne deine Tagestruhe für einen Bonus.", "Abre tu Cofre diario para conseguir un bono.", "Abra seu Baú diário para ganhar um bônus.", "Ouvre ton coffre quotidien pour un bonus."],
    ["▶ Start:", "▶ Počni:", "▶ Starten:", "▶ Empezar:", "▶ Começar:", "▶ Commencer :"],
    ["🎁 Go to Daily Chest", "🎁 Idi na Dnevni kovčeg", "🎁 Zur Tagestruhe", "🎁 Ir al Cofre diario", "🎁 Ir ao Baú diário", "🎁 Aller au coffre quotidien"],
    ["🎁 Open Daily Chest (+{#} Coins)", "🎁 Otvori Dnevni kovčeg (+{#} novčića)", "🎁 Tagestruhe öffnen (+{#} Münzen)", "🎁 Abrir Cofre diario (+{#} monedas)", "🎁 Abrir Baú diário (+{#} moedas)", "🎁 Ouvrir le coffre quotidien (+{#} pièces)"],
    ["Chest opened ✓", "Kovčeg otvoren ✓", "Truhe geöffnet ✓", "Cofre abierto ✓", "Baú aberto ✓", "Coffre ouvert ✓"],
    ["Daily Chest", "Dnevni kovčeg", "Tagestruhe", "Cofre diario", "Baú diário", "Coffre quotidien"],
    ["🎉 Task done! You earned", "🎉 Zadatak završen! Zaradio/la si", "🎉 Aufgabe erledigt! Du hast", "🎉 ¡Tarea completada! Has ganado", "🎉 Tarefa concluída! Você ganhou", "🎉 Tâche terminée ! Tu as gagné"],
    ["Nice score! Coins for this task were already earned today.", "Lep rezultat! Novčići za ovaj zadatak su već zarađeni danas.", "Schöne Punktzahl! Die Münzen für diese Aufgabe hast du heute schon erhalten.", "¡Buena puntuación! Las monedas de esta tarea ya se ganaron hoy.", "Boa pontuação! As moedas desta tarefa já foram ganhas hoje.", "Beau score ! Les pièces de cette tâche ont déjà été gagnées aujourd'hui."],
    ["You need {#} points to finish the task. Try again!", "Treba ti {#} poena da završiš zadatak. Pokušaj ponovo!", "Du brauchst {#} Punkte, um die Aufgabe abzuschließen. Versuche es noch einmal!", "Necesitas {#} puntos para completar la tarea. ¡Inténtalo de nuevo!", "Você precisa de {#} pontos para concluir a tarefa. Tente de novo!", "Il te faut {#} points pour terminer la tâche. Réessaie !"],
    ["Great memory! Coins for this task were already earned today.", "Odlično pamćenje! Novčići za ovaj zadatak su već zarađeni danas.", "Tolles Gedächtnis! Die Münzen für diese Aufgabe hast du heute schon erhalten.", "¡Gran memoria! Las monedas de esta tarea ya se ganaron hoy.", "Ótima memória! As moedas desta tarefa já foram ganhas hoje.", "Belle mémoire ! Les pièces de cette tâche ont déjà été gagnées aujourd'hui."],
    ["✅ Correct! Get ready...", "✅ Tačno! Pripremi se...", "✅ Richtig! Mach dich bereit...", "✅ ¡Correcto! Prepárate...", "✅ Correto! Prepare-se...", "✅ Correct ! Prépare-toi..."],
    ["Which ad headline is more convincing?", "Koji naslov oglasa je ubedljiviji?", "Welche Anzeigenüberschrift überzeugt mehr?", "¿Qué titular de anuncio es más convincente?", "Qual título de anúncio é mais convincente?", "Quel titre de publicité est le plus convaincant ?"],
    ["Which package design looks more premium?", "Koji dizajn ambalaže izgleda premijumnije?", "Welches Verpackungsdesign wirkt hochwertiger?", "¿Qué diseño de envase parece más premium?", "Qual design de embalagem parece mais premium?", "Quel design d'emballage fait le plus haut de gamme ?"],
    ["(already earned today)", "(već zarađeno danas)", "(heute schon erhalten)", "(ya ganado hoy)", "(já ganho hoje)", "(déjà gagné aujourd'hui)"],
    ["Play again (no coins)", "Igraj ponovo (bez novčića)", "Nochmal spielen (keine Münzen)", "Jugar de nuevo (sin monedas)", "Jogar de novo (sem moedas)", "Rejouer (sans pièces)"],
    ["You earned", "Zaradio/la si", "Du hast", "Has ganado", "Você ganhou", "Tu as gagné"],
    ["for passing the quality check.", "za prolazak provere pažnje.", "für das Bestehen des Aufmerksamkeitstests erhalten.", "por superar el control de atención.", "por passar na verificação de atenção.", "pour avoir réussi le contrôle d'attention."],
    ["Thanks for voting! Coins for this challenge were already earned today.", "Hvala na glasanju! Novčići za ovaj izazov su već zarađeni danas.", "Danke fürs Abstimmen! Die Münzen für diese Herausforderung hast du heute schon erhalten.", "¡Gracias por votar! Las monedas de este reto ya se ganaron hoy.", "Obrigado por votar! As moedas deste desafio já foram ganhas hoje.", "Merci d'avoir voté ! Les pièces de ce défi ont déjà été gagnées aujourd'hui."],
    ["Why brands love fast feedback", "Zašto brendovi vole brze povratne informacije", "Warum Marken schnelles Feedback lieben", "Por qué las marcas aman el feedback rápido", "Por que as marcas adoram feedback rápido", "Pourquoi les marques adorent les retours rapides"],
    ["Quick visual votes show first impressions, which are often what decides a purchase. Aggregated and anonymous, they help brands improve designs before launch.", "Brzi vizuelni glasovi pokazuju prve utiske, koji su često presudni za kupovinu. Agregirani i anonimni, pomažu brendovima da poboljšaju dizajn pre lansiranja.", "Schnelle visuelle Abstimmungen zeigen den ersten Eindruck, der oft über einen Kauf entscheidet. Aggregiert und anonym helfen sie Marken, Designs vor dem Start zu verbessern.", "Los votos visuales rápidos muestran las primeras impresiones, que a menudo deciden una compra. Agregados y anónimos, ayudan a las marcas a mejorar sus diseños antes del lanzamiento.", "Votos visuais rápidos mostram as primeiras impressões, que muitas vezes decidem uma compra. Agregados e anônimos, ajudam as marcas a melhorar os designs antes do lançamento.", "Les votes visuels rapides montrent les premières impressions, qui décident souvent d'un achat. Agrégés et anonymes, ils aident les marques à améliorer leurs designs avant le lancement."],
    ["✅ Quality check passed. Thanks for paying attention!", "✅ Provera pažnje uspešna. Hvala što si pažljiv/a!", "✅ Aufmerksamkeitstest bestanden. Danke fürs Aufpassen!", "✅ Control de atención superado. ¡Gracias por prestar atención!", "✅ Verificação de atenção aprovada. Obrigado por prestar atenção!", "✅ Contrôle d'attention réussi. Merci de ton attention !"],
    ["Daily Spin used. Come back tomorrow!", "Dnevno okretanje je iskorišćeno. Vrati se sutra!", "Täglicher Dreh verbraucht. Komm morgen wieder!", "Giro diario usado. ¡Vuelve mañana!", "Giro diário usado. Volte amanhã!", "Tour quotidien utilisé. Reviens demain !"],
    ["🎡 Daily Spin unlocked, spin now", "🎡 Dnevno okretanje otključano, okreni sada", "🎡 Täglicher Dreh freigeschaltet, jetzt drehen", "🎡 Giro diario desbloqueado, gira ahora", "🎡 Giro diário liberado, gire agora", "🎡 Tour quotidien débloqué, tourne maintenant"],
    ["🎡 Daily Spin", "🎡 Dnevno okretanje", "🎡 Täglicher Dreh", "🎡 Giro diario", "🎡 Giro diário", "🎡 Tour quotidien"],
    ["You finished all daily tasks. Enjoy a bonus spin!", "Završio/la si sve dnevne zadatke. Uživaj u bonus okretanju!", "Du hast alle Tagesaufgaben erledigt. Genieße einen Bonus-Dreh!", "Terminaste todas las tareas diarias. ¡Disfruta de un giro extra!", "Você concluiu todas as tarefas diárias. Aproveite um giro bônus!", "Tu as terminé toutes les tâches du jour. Profite d'un tour bonus !"],
    ["Spinning...", "Okreće se...", "Dreht sich...", "Girando...", "Girando...", "La roue tourne..."],
    ["Continue", "Nastavi", "Weiter", "Continuar", "Continuar", "Continuer"],
    ["🎉 You won {#} Coins!", "🎉 Osvojio/la si {#} novčića!", "🎉 Du hast {#} Münzen gewonnen!", "🎉 ¡Has ganado {#} monedas!", "🎉 Você ganhou {#} moedas!", "🎉 Tu as gagné {#} pièces !"],
    ["🎉 You won {#} Coins (JACKPOT)!", "🎉 Osvojio/la si {#} novčića (DŽEKPOT)!", "🎉 Du hast {#} Münzen gewonnen (JACKPOT)!", "🎉 ¡Has ganado {#} monedas (PREMIO GORDO)!", "🎉 Você ganhou {#} moedas (JACKPOT)!", "🎉 Tu as gagné {#} pièces (JACKPOT) !"],
    ["⚡ 2x Boost! Your next reward counts double.", "⚡ 2x pojačanje! Tvoja sledeća nagrada vredi duplo.", "⚡ 2x-Boost! Deine nächste Belohnung zählt doppelt.", "⚡ ¡Impulso 2x! Tu próxima recompensa cuenta el doble.", "⚡ Impulso 2x! Sua próxima recompensa vale em dobro.", "⚡ Boost 2x ! Ta prochaine récompense compte double."],
    ["🛡️ Streak Shield! It protects one missed day.", "🛡️ Štit za niz! Štiti jedan propušteni dan.", "🛡️ Serien-Schild! Es schützt einen verpassten Tag.", "🛡️ ¡Escudo de racha! Protege un día perdido.", "🛡️ Escudo de sequência! Protege um dia perdido.", "🛡️ Bouclier de série ! Il protège un jour manqué."],
    ["A/B Brand Lab", "A/B laboratorija brendova", "A/B-Marken-Labor", "Laboratorio de marcas A/B", "Laboratório de marcas A/B", "Labo de marques A/B"],
    ["Choose your country.", "Izaberi svoju zemlju.", "Wähle dein Land.", "Elige tu país.", "Escolha seu país.", "Choisis ton pays."],
    ["This email already has an account. Log in instead.", "Ova e-adresa već ima nalog. Prijavi se umesto toga.", "Für diese E-Mail gibt es bereits ein Konto. Melde dich stattdessen an.", "Este correo ya tiene una cuenta. Inicia sesión en su lugar.", "Este e-mail já tem uma conta. Entre com ele.", "Cet e-mail a déjà un compte. Connecte-toi plutôt."],
    ["Your account and data were deleted", "Tvoj nalog i podaci su obrisani", "Dein Konto und deine Daten wurden gelöscht", "Tu cuenta y tus datos se eliminaron", "Sua conta e seus dados foram excluídos", "Ton compte et tes données ont été supprimés"],
    ["Cookie preferences saved: all cookies", "Podešavanja kolačića sačuvana: svi kolačići", "Cookie-Einstellungen gespeichert: alle Cookies", "Preferencias de cookies guardadas: todas las cookies", "Preferências de cookies salvas: todos os cookies", "Préférences enregistrées : tous les cookies"],
    ["Cookie preferences saved: essential only", "Podešavanja kolačića sačuvana: samo neophodni", "Cookie-Einstellungen gespeichert: nur notwendige", "Preferencias de cookies guardadas: solo esenciales", "Preferências de cookies salvas: somente essenciais", "Préférences enregistrées : cookies essentiels uniquement"],
    ["Cookie preferences saved", "Podešavanja kolačića sačuvana", "Cookie-Einstellungen gespeichert", "Preferencias de cookies guardadas", "Preferências de cookies salvas", "Préférences enregistrées"],
    ["Cookie consent", "Saglasnost za kolačiće", "Cookie-Einwilligung", "Consentimiento de cookies", "Consentimento de cookies", "Consentement aux cookies"],
    ["We use essential storage to run this app. With your consent we would also use analytics and advertising cookies (Google AdSense). Read our", "Koristimo neophodno skladištenje da bi aplikacija radila. Uz tvoju saglasnost koristili bismo i kolačiće za analitiku i oglašavanje (Google AdSense). Pročitaj našu", "Wir nutzen notwendigen Speicher, damit die App funktioniert. Mit deiner Einwilligung würden wir auch Analyse- und Werbe-Cookies (Google AdSense) verwenden. Lies unsere", "Usamos almacenamiento esencial para que la app funcione. Con tu consentimiento también usaríamos cookies de analítica y publicidad (Google AdSense). Lee nuestra", "Usamos armazenamento essencial para o app funcionar. Com o seu consentimento, também usaríamos cookies de análise e publicidade (Google AdSense). Leia nossa", "Nous utilisons un stockage essentiel pour faire fonctionner l'appli. Avec ton accord, nous utiliserions aussi des cookies d'analyse et de publicité (Google AdSense). Lis notre"],
    ["${#} Gift Card (Weekly Drop win)", "Poklon kartica od ${#} (dobitak iz nedeljnog izvlačenja)", "${#}-Geschenkkarte (Wochenverlosung gewonnen)", "Tarjeta regalo de ${#} (premio del sorteo semanal)", "Vale-presente de ${#} (prêmio do sorteio semanal)", "Carte cadeau de ${#} (gagnée au tirage hebdomadaire)"],
    ["Sound off", "Zvuk isključen", "Ton aus", "Sonido desactivado", "Som desligado", "Son désactivé"],
    ["To:", "Za:", "An:", "Para:", "Para:", "À :"],
    ["Play smart games. Earn real rewards.", "Igraj pametne igre. Zaradi prave nagrade.", "Spiele clevere Spiele. Verdiene echte Belohnungen.", "Juega juegos inteligentes. Gana recompensas reales.", "Jogue jogos inteligentes. Ganhe recompensas reais.", "Joue à des jeux malins. Gagne de vraies récompenses."],
    ["Matchstick puzzles, memory games and {#}-second brand votes. Collect loyalty coins and redeem gift cards, all in about a minute a day.", "Zagonetke sa šibicama, igre pamćenja i glasanje o brendovima od {#} sekundi. Skupljaj novčiće lojalnosti i iskoristi ih za poklon kartice, sve to za oko minut dnevno.", "Streichholz-Rätsel, Gedächtnisspiele und {#}-Sekunden-Markenabstimmungen. Sammle Treuemünzen und löse Geschenkkarten ein, alles in etwa einer Minute pro Tag.", "Acertijos de cerillas, juegos de memoria y votos de marcas de {#} segundos. Reúne monedas de fidelidad y canjea tarjetas regalo, todo en un minuto al día.", "Enigmas de palitos, jogos de memória e votos de marcas de {#} segundos. Junte moedas de fidelidade e resgate vales-presente, tudo em cerca de um minuto por dia.", "Énigmes d'allumettes, jeux de mémoire et votes de marques en {#} secondes. Collecte des pièces de fidélité et échange-les contre des cartes cadeaux, en une minute par jour environ."],
    ["Sign Up & Spin Free", "Registruj se i okreni besplatno", "Registrieren & gratis drehen", "Regístrate y gira gratis", "Cadastre-se e gire grátis", "Inscris-toi et tourne gratuitement"],
    ["Pick a daily challenge", "Izaberi dnevni izazov", "Wähle eine Tagesherausforderung", "Elige un reto diario", "Escolha um desafio diário", "Choisis un défi du jour"],
    ["Matchstick puzzles and memory games, fresh every day.", "Zagonetke sa šibicama i igre pamćenja, nove svaki dan.", "Streichholz-Rätsel und Gedächtnisspiele, jeden Tag neu.", "Acertijos de cerillas y juegos de memoria, nuevos cada día.", "Enigmas de palitos e jogos de memória, novos todo dia.", "Des énigmes d'allumettes et des jeux de mémoire, renouvelés chaque jour."],
    ["Play & vote in {#} seconds", "Igraj i glasaj za {#} sekundi", "Spiele & stimme in {#} Sekunden ab", "Juega y vota en {#} segundos", "Jogue e vote em {#} segundos", "Joue et vote en {#} secondes"],
    ["Quick A/B brand choices that take five seconds each.", "Brzi A/B izbori brendova od po pet sekundi.", "Schnelle A/B-Markenentscheidungen, die jeweils fünf Sekunden dauern.", "Elecciones A/B rápidas de marcas que duran cinco segundos cada una.", "Escolhas A/B rápidas de marcas que levam cinco segundos cada.", "Des choix A/B rapides de marques qui prennent cinq secondes chacun."],
    ["Collect loyalty coins", "Skupljaj novčiće lojalnosti", "Sammle Treuemünzen", "Reúne monedas de fidelidad", "Junte moedas de fidelidade", "Collecte des pièces de fidélité"],
    ["Build a daily streak and spin the Welcome Wheel for bonus coins.", "Gradi dnevni niz i okreni Welcome točak za bonus novčiće.", "Baue eine Tagesserie auf und drehe das Willkommensrad für Bonusmünzen.", "Crea una racha diaria y gira la ruleta de bienvenida para ganar monedas extra.", "Crie uma sequência diária e gire a roleta de boas-vindas para ganhar moedas bônus.", "Construis une série quotidienne et tourne la roue de bienvenue pour des pièces bonus."],
    ["Redeem your way", "Iskoristi kako ti odgovara", "Löse nach deiner Wahl ein", "Canjea a tu manera", "Resgate do seu jeito", "Échange à ta façon"],
    ["Weekly gift card drop, or PayPal, Amazon and a virtual Visa.", "Nedeljno izvlačenje poklon kartica, ili PayPal, Amazon i virtuelna Visa.", "Wöchentliche Geschenkkarten-Verlosung oder PayPal, Amazon und eine virtuelle Visa.", "Sorteo semanal de tarjetas regalo, o PayPal, Amazon y una Visa virtual.", "Sorteio semanal de vales-presente, ou PayPal, Amazon e um Visa virtual.", "Tirage hebdomadaire de cartes cadeaux, ou PayPal, Amazon et une Visa virtuelle."],
    ["Create Free Account →", "Napravi besplatan nalog →", "Kostenloses Konto erstellen →", "Crear cuenta gratis →", "Criar conta grátis →", "Créer un compte gratuit →"],
    ["Next reward", "Sledeća nagrada", "Nächste Belohnung", "Próxima recompensa", "Próxima recompensa", "Prochaine récompense"],
    ["{#} / {#} Coins", "{#} / {#} novčića", "{#} / {#} Münzen", "{#} / {#} monedas", "{#} / {#} moedas", "{#} / {#} pièces"],
    ["📋 Daily Tasks", "📋 Dnevni zadaci", "📋 Tägliche Aufgaben", "📋 Tareas diarias", "📋 Tarefas diárias", "📋 Tâches quotidiennes"],
    ["Smartphone with gold coins and green ribbons", "Pametni telefon sa zlatnim novčićima i zelenim trakama", "Smartphone mit Goldmünzen und grünen Bändern", "Smartphone con monedas de oro y cintas verdes", "Smartphone com moedas de ouro e fitas verdes", "Smartphone avec des pièces d'or et des rubans verts"],
    ["Weekly Draw status", "Status nedeljnog izvlačenja", "Status der Wochenverlosung", "Estado del sorteo semanal", "Status do sorteio semanal", "Statut du tirage hebdo"],
    ["Boost your chance:", "Povećaj svoju šansu:", "Erhöhe deine Chance:", "Aumenta tu probabilidad:", "Aumente sua chance:", "Augmente tes chances :"],
    ["1 entry", "1 ulaz", "1 Teilnahme", "1 participación", "1 participação", "1 participation"],
    ["2 entries", "2 ulaza", "2 Teilnahmen", "2 participaciones", "2 participações", "2 participations"],
    ["about 2x, simulated odds", "oko 2x, simulirana šansa", "etwa 2x, simulierte Chancen", "aprox. 2x, probabilidades simuladas", "cerca de 2x, chances simuladas", "environ 2x, probabilités simulées"],
    ["Next draw:", "Sledeće izvlačenje:", "Nächste Ziehung:", "Próximo sorteo:", "Próximo sorteio:", "Prochain tirage :"],
    ["Ends in:", "Završava se za:", "Endet in:", "Termina en:", "Termina em:", "Se termine dans :"],
    ["Your time:", "Tvoje vreme:", "Deine Zeit:", "Tu hora:", "Seu horário:", "Ton heure :"],
    ["🎟️ Weekly Draw status", "🎟️ Status nedeljnog izvlačenja", "🎟️ Status der Wochenverlosung", "🎟️ Estado del sorteo semanal", "🎟️ Status do sorteio semanal", "🎟️ Statut du tirage hebdo"],
    ["1/2 Entries Active", "1/2 aktivnih ulaza", "1/2 aktive Teilnahmen", "1/2 participaciones activas", "1/2 participações ativas", "1/2 participations actives"],
    ["2/2 Max Chance Active", "2/2 maksimalna šansa aktivna", "2/2 Maximalchance aktiv", "2/2 máxima probabilidad activa", "2/2 chance máxima ativa", "2/2 chance maximale active"],
    ["0/2 Entries Active", "0/2 aktivnih ulaza", "0/2 aktive Teilnahmen", "0/2 participaciones activas", "0/2 participações ativas", "0/2 participations actives"],
    ["Open Rewards", "Otvori nagrade", "Prämien öffnen", "Abrir recompensas", "Abrir recompensas", "Ouvrir les récompenses"],
    ["A new day has started. Your tournament result is ready.", "Počeo je novi dan. Rezultat tvog turnira je spreman.", "Ein neuer Tag hat begonnen. Dein Turnierergebnis ist bereit.", "Ha empezado un nuevo día. El resultado de tu torneo está listo.", "Um novo dia começou. O resultado do seu torneio está pronto.", "Un nouveau jour a commencé. Le résultat de ton tournoi est prêt."],
    ["Back to Daily Tasks", "Nazad na dnevne zadatke", "Zurück zu den Tagesaufgaben", "Volver a las tareas diarias", "Voltar às tarefas diárias", "Retour aux tâches du jour"],
    ["See your progress", "Pogledaj svoj napredak", "Deinen Fortschritt ansehen", "Ver tu progreso", "Ver seu progresso", "Voir ta progression"],
    ["See your progress →", "Pogledaj svoj napredak →", "Deinen Fortschritt ansehen →", "Ver tu progreso →", "Ver seu progresso →", "Voir ta progression →"],
    ["You earned", "Zaradio si", "Du hast verdient", "Ganaste", "Você ganhou", "Tu as gagné"],
    ["A winning pick can unlock a bonus spin that may double your bonus.", "Pogođen izbor može da otključa bonus spin koji može da udvostruči tvoj bonus.", "Ein Gewinner-Tipp kann einen Bonus-Dreh freischalten, der deinen Bonus verdoppeln kann.", "Una elección ganadora puede desbloquear un giro extra que puede duplicar tu bonus.", "Uma escolha vencedora pode liberar um giro bônus que pode dobrar seu bônus.", "Un choix gagnant peut débloquer un tour bonus qui peut doubler ton bonus."],
    ["Weekly Drop progress:", "Napredak do nedeljne nagrade:", "Fortschritt zur Wochenverlosung:", "Progreso del sorteo semanal:", "Progresso do sorteio semanal:", "Progression du tirage hebdo :"],
    ["Only", "Još samo", "Nur noch", "Solo faltan", "Faltam só", "Plus que"],
    ["Coins to go to enter Tuesday's $500 draw.", "novčića do ulaska u utorkovo izvlačenje od $500.", "Coins bis zur Teilnahme an der $500-Ziehung am Dienstag.", "monedas para entrar en el sorteo de $500 del martes.", "moedas para entrar no sorteio de $500 de terça.", "pièces pour entrer dans le tirage de 500 $ de mardi."],
    ["You're in Tuesday's draw (1/2).", "Prijavljen si na utorkovo izvlačenje (1/2).", "Du bist bei der Dienstagsziehung dabei (1/2).", "Estás en el sorteo del martes (1/2).", "Você está no sorteio de terça (1/2).", "Tu es dans le tirage de mardi (1/2)."],
    ["Coins to go to double your chances.", "novčića do udvostručenja šanse.", "Coins, um deine Chancen zu verdoppeln.", "monedas para duplicar tus probabilidades.", "moedas para dobrar suas chances.", "pièces pour doubler tes chances."],
    ["You're all set for Tuesday's draw. Thank you for staying active!", "Spreman si za utorkovo izvlačenje. Hvala što ostaješ aktivan!", "Du bist bereit für die Dienstagsziehung. Danke, dass du aktiv bleibst!", "Todo listo para el sorteo del martes. ¡Gracias por seguir activo!", "Tudo pronto para o sorteio de terça. Obrigado por continuar ativo!", "Tout est prêt pour le tirage de mardi. Merci de rester actif !"],
    ["Comment bonus", "Bonus za komentar", "Kommentar-Bonus", "Bonus por comentario", "Bônus de comentário", "Bonus de commentaire"],
    ["Why? Tap one reason to continue", "Zašto? Dodirni jedan razlog da nastaviš", "Warum? Tippe einen Grund an, um fortzufahren", "¿Por qué? Toca un motivo para continuar", "Por quê? Toque em um motivo para continuar", "Pourquoi ? Touche une raison pour continuer"],
    ["Optional: add your own words, 3 or more words earn", "Opciono: dodaj svojim rečima, 3 ili više reči donose", "Optional: schreibe in eigenen Worten, 3 oder mehr Wörter bringen", "Opcional: añade tus propias palabras, 3 o más palabras dan", "Opcional: escreva com suas palavras, 3 ou mais palavras rendem", "Facultatif : ajoute tes propres mots, 3 mots ou plus rapportent"],
    ["More Memorable", "Pamtljivije", "Einprägsamer", "Más memorable", "Mais memorável", "Plus mémorable"],
    ["Clearer Message", "Jasnija poruka", "Klarere Botschaft", "Mensaje más claro", "Mensagem mais clara", "Message plus clair"],
    ["🎟️ Entered: Tuesday Draw (1/2)", "🎟️ Prijavljen: utorak izvlačenje (1/2)", "🎟️ Angemeldet: Dienstagsziehung (1/2)", "🎟️ Inscrito: sorteo del martes (1/2)", "🎟️ Inscrito: sorteio de terça (1/2)", "🎟️ Inscrit : tirage du mardi (1/2)"],
    ["🎟️ 2x Max Chance (2/2)", "🎟️ 2x maksimalna šansa (2/2)", "🎟️ 2x Maximalchance (2/2)", "🎟️ 2x máxima probabilidad (2/2)", "🎟️ 2x chance máxima (2/2)", "🎟️ 2x chance maximale (2/2)"],
    ["+1,000 Coins for 2x Win Chance — Max 2/2 Entries", "+1,000 novčića za 2x veću šansu — maks. 2/2 ulaza", "+1.000 Coins für 2x Gewinnchance — max. 2/2 Teilnahmen", "+1.000 monedas para 2x probabilidad — máx. 2/2 participaciones", "+1.000 moedas para 2x chance — máx. 2/2 participações", "+1 000 pièces pour 2x plus de chances — max. 2/2 participations"],
    ["Fair Draw Guarantee:", "Garancija fer izvlačenja:", "Faire-Ziehung-Garantie:", "Garantía de sorteo justo:", "Garantia de sorteio justo:", "Garantie de tirage équitable :"],
    ["Having 2 entries doubles your odds of winning, and each user can win at most 1 prize per weekly draw so 50 unique reviewers win every Tuesday.", "Sa 2 ulaza tvoja šansa za pobedu se udvostručuje, a svaki korisnik može da osvoji najviše 1 nagradu po nedeljnom izvlačenju, pa svakog utorka pobeđuje 50 različitih ocenjivača.", "Mit 2 Teilnahmen verdoppeln sich deine Gewinnchancen, und jeder Nutzer kann pro Wochenziehung höchstens 1 Preis gewinnen, sodass jeden Dienstag 50 verschiedene Tester gewinnen.", "Con 2 participaciones duplicas tus probabilidades de ganar, y cada usuario puede ganar como máximo 1 premio por sorteo semanal, así que ganan 50 evaluadores distintos cada martes.", "Com 2 participações você dobra suas chances de ganhar, e cada usuário pode ganhar no máximo 1 prêmio por sorteio semanal, então 50 avaliadores diferentes vencem toda terça.", "Avec 2 participations, tes chances de gagner doublent, et chaque utilisateur ne peut gagner qu'1 seul lot par tirage hebdo, donc 50 testeurs différents gagnent chaque mardi."],
    ["Max entries per week", "Maks. ulaza nedeljno", "Max. Teilnahmen pro Woche", "Máx. participaciones por semana", "Máx. participações por semana", "Participations max. par semaine"],
    ["50 winners share the $500 pool in three prize tiers. Earn up to 2 entries a week by staying active. The draw runs every Tuesday. Free to play, no purchase necessary.", "50 dobitnika deli fond od $500 kroz tri nivoa nagrada. Zaradi do 2 ulaza nedeljno aktivnošću. Izvlačenje je svakog utorka. Besplatno, bez kupovine.", "50 Gewinner teilen sich den $500-Pool in drei Preisstufen. Verdiene bis zu 2 Teilnahmen pro Woche durch Aktivität. Die Ziehung ist jeden Dienstag. Kostenlos, kein Kauf nötig.", "50 ganadores se reparten la bolsa de $500 en tres niveles de premio. Gana hasta 2 participaciones por semana siendo activo. El sorteo es cada martes. Gratis, sin compra.", "50 ganhadores dividem o prêmio de $500 em três faixas. Ganhe até 2 participações por semana sendo ativo. O sorteio é toda terça. Grátis, sem compra.", "50 gagnants se partagent les 500 $ en trois niveaux de gain. Gagne jusqu'à 2 participations par semaine en restant actif. Tirage chaque mardi. Gratuit, sans achat."],
    ["50 winners share $500 every week. Earn up to 2 entries by staying active.", "50 dobitnika deli $500 svake nedelje. Zaradi do 2 ulaza aktivnošću.", "50 Gewinner teilen sich jede Woche $500. Verdiene bis zu 2 Teilnahmen durch Aktivität.", "50 ganadores se reparten $500 cada semana. Gana hasta 2 participaciones siendo activo.", "50 ganhadores dividem $500 por semana. Ganhe até 2 participações sendo ativo.", "50 gagnants se partagent 500 $ chaque semaine. Gagne jusqu'à 2 participations en restant actif."],
    ["Earn Coins this week to unlock your entry.", "Zaradi novčiće ove nedelje da otključaš svoj ulaz.", "Verdiene diese Woche Coins, um deine Teilnahme freizuschalten.", "Gana monedas esta semana para desbloquear tu participación.", "Ganhe moedas esta semana para liberar sua participação.", "Gagne des pièces cette semaine pour débloquer ta participation."],
    ["Entries are earned by staying active", "Ulazi se zarađuju aktivnošću", "Teilnahmen verdient man durch Aktivität", "Las participaciones se ganan siendo activo", "As participações são ganhas sendo ativo", "Les participations se gagnent en restant actif"],
    ["COMPARE LEVELS", "UPOREDI NIVOE", "LEVEL VERGLEICHEN", "COMPARAR NIVELES", "COMPARAR NÍVEIS", "COMPARER LES NIVEAUX"],
    ["What each level gets", "Šta dobija svaki nivo", "Was jedes Level bietet", "Qué obtiene cada nivel", "O que cada nível recebe", "Ce que chaque niveau offre"],
    ["How to reach", "Kako do njega", "So erreichst du es", "Cómo llegar", "Como chegar", "Comment l'atteindre"],
    ["Weekly Drop: Coins to earn", "Nedeljna nagrada: novčići za zaradu", "Wochenverlosung: zu verdienende Coins", "Sorteo semanal: monedas por ganar", "Sorteio semanal: moedas a ganhar", "Tirage hebdo : pièces à gagner"],
    ["Direct cash-out", "Direktna isplata", "Direkte Auszahlung", "Cobro directo", "Saque direto", "Retrait direct"],
    ["Perks", "Pogodnosti", "Vorteile", "Ventajas", "Vantagens", "Avantages"],
    ["10,000 XP + 3-day streak", "10,000 XP + niz od 3 dana", "10.000 XP + 3-Tage-Serie", "10.000 XP + racha de 3 días", "10.000 XP + sequência de 3 dias", "5 000 XP + série de 3 jours"],
    ["25,000 XP + 7-day streak", "25,000 XP + niz od 7 dana", "25.000 XP + 7-Tage-Serie", "25.000 XP + racha de 7 días", "25.000 XP + sequência de 7 dias", "25 000 XP + série de 7 jours"],
    ["1,500 Coins (about 3 active days)", "1,500 novčića (oko 3 aktivna dana)", "1.500 Coins (etwa 3 aktive Tage)", "1.500 monedas (unos 3 días activos)", "1.500 moedas (cerca de 3 dias ativos)", "1 500 pièces (environ 3 jours actifs)"],
    ["1,000 Coins (about 2 active days)", "1,000 novčića (oko 2 aktivna dana)", "1.000 Coins (etwa 2 aktive Tage)", "1.000 monedas (unos 2 días activos)", "1.000 moedas (cerca de 2 dias ativos)", "1 000 pièces (environ 2 jours actifs)"],
    ["500 Coins (about 1 active day)", "500 novčića (oko 1 aktivan dan)", "500 Coins (etwa 1 aktiver Tag)", "500 monedas (cerca de 1 día activo)", "500 moedas (cerca de 1 dia ativo)", "500 pièces (environ 1 jour actif)"],
    ["Unlocks at Senior", "Otključava se na Senior nivou", "Wird bei Senior freigeschaltet", "Se desbloquea en Senior", "Liberado no Senior", "Débloqué au niveau Senior"],
    ["$10 at 20,000 Coins", "$10 za 20,000 novčića", "$10 ab 20.000 Coins", "$10 con 20.000 monedas", "$10 com 20.000 moedas", "10 $ pour 50 000 pièces"],
    ["$5 at 10,000 Coins, 24h priority payout", "$5 za 10,000 novčića, prioritetna isplata za 24h", "$5 ab 10.000 Coins, Prioritätsauszahlung in 24 Std.", "$5 con 10.000 monedas, pago prioritario en 24 h", "$5 com 10.000 moedas, pagamento prioritário em 24h", "5 $ pour 25 000 pièces, paiement prioritaire en 24 h"],
    ["Daily tasks, spin wheel and the Weekly Drop", "Dnevni zadaci, točak sreće i nedeljna nagrada", "Tagesaufgaben, Glücksrad und die Wochenverlosung", "Tareas diarias, ruleta y el sorteo semanal", "Tarefas diárias, roleta e o sorteio semanal", "Tâches du jour, roue et tirage hebdo"],
    ["Everything in Junior, plus cash-out via PayPal, Virtual Visa or eGift", "Sve iz Juniora, plus isplata preko PayPal-a, virtuelne Visa kartice ili eGift-a", "Alles aus Junior, plus Auszahlung per PayPal, Virtual Visa oder eGift", "Todo lo de Junior, más cobro por PayPal, Visa virtual o eGift", "Tudo do Junior, mais saque via PayPal, Visa virtual ou eGift", "Tout Junior, plus retrait via PayPal, Visa virtuelle ou eGift"],
    ["Everything in Senior, plus paid brand tests up to $0.50 per vote and 1.2x Coins", "Sve iz Seniora, plus plaćeni testovi brendova do $0.50 po glasu i 1.2x novčića", "Alles aus Senior, plus bezahlte Markentests bis $0,50 pro Vote und 1,2x Coins", "Todo lo de Senior, más pruebas de marca pagadas de hasta $0,50 por voto y 1,2x monedas", "Tudo do Senior, mais testes de marca pagos de até $0,50 por voto e 1,2x moedas", "Tout Senior, plus tests de marque payés jusqu'à 0,50 $ par vote et 1,2x pièces"],
    ["Active Weekly Rule:", "Pravilo nedeljne aktivnosti:", "Aktive Wochenregel:", "Regla de actividad semanal:", "Regra de atividade semanal:", "Règle d'activité hebdo :"],
    ["Every level must reach its weekly Coin goal to qualify for the Weekly Prize Draw. Inactive accounts never enter the weekly pool.", "Svaki nivo mora da dostigne svoj nedeljni cilj u novčićima da bi se kvalifikovao za nedeljnu nagradu od $500. Neaktivni nalozi nikad ne ulaze u nedeljni fond.", "Jedes Level muss sein wöchentliches Coin-Ziel erreichen, um sich für die $500-Wochenverlosung zu qualifizieren. Inaktive Konten kommen nie in den Wochenpool.", "Cada nivel debe alcanzar su meta semanal de monedas para participar en el sorteo semanal de $500. Las cuentas inactivas nunca entran en el fondo semanal.", "Cada nível deve atingir sua meta semanal de moedas para participar do sorteio semanal de $500. Contas inativas nunca entram no fundo semanal.", "Chaque niveau doit atteindre son objectif hebdo de pièces pour se qualifier au tirage de 500 $. Les comptes inactifs n'entrent jamais dans la cagnotte hebdo."],
    ["Earn Coins from your daily tasks. About 3 active days are enough.", "Zaradi novčiće iz dnevnih zadataka. Dovoljno je oko 3 aktivna dana.", "Verdiene Coins mit deinen Tagesaufgaben. Etwa 3 aktive Tage reichen aus.", "Gana monedas con tus tareas diarias. Bastan unos 3 días activos.", "Ganhe moedas com suas tarefas diárias. Cerca de 3 dias ativos são suficientes.", "Gagne des pièces avec tes tâches du jour. Environ 3 jours actifs suffisent."],
    ["Earn Coins from your daily tasks. About one active day is enough.", "Zaradi novčiće iz dnevnih zadataka. Dovoljan je oko jedan aktivan dan.", "Verdiene Coins mit deinen Tagesaufgaben. Etwa ein aktiver Tag reicht aus.", "Gana monedas con tus tareas diarias. Basta con un día activo.", "Ganhe moedas com suas tarefas diárias. Cerca de um dia ativo é suficiente.", "Gagne des pièces avec tes tâches du jour. Environ un jour actif suffit."],
    ["Earn more Coins this week to unlock Weekly Drop entries", "Zaradi još novčića ove nedelje da otključaš ulaze u nedeljnu nagradu", "Verdiene diese Woche mehr Coins, um Teilnahmen an der Wochenverlosung freizuschalten", "Gana más monedas esta semana para desbloquear participaciones en el sorteo semanal", "Ganhe mais moedas esta semana para liberar participações no sorteio semanal", "Gagne plus de pièces cette semaine pour débloquer les participations au tirage hebdo"],
    ["(+ bonus when round closes)", "(+ bonus kad se runda zatvori)", "(+ Bonus nach Rundenende)", "(+ bonus al cerrar la ronda)", "(+ bônus quando a rodada fechar)", "(+ bonus à la clôture de la manche)"],
    ["Apple / Google Play eGift", "Apple / Google Play poklon kod", "Apple / Google Play eGift", "Apple / Google Play eGift", "Apple / Google Play eGift", "Apple / Google Play eGift"],
    ["Google Play eGift", "Google Play poklon kod", "Google Play eGift", "Google Play eGift", "Google Play eGift", "Google Play eGift"],
    ["Steam / Gaming Voucher", "Steam / gejming vaučer", "Steam- / Gaming-Gutschein", "Steam / Cupón gaming", "Steam / Vale gamer", "Steam / Bon gaming"],
    ["Mobile Top-Up", "Dopuna mobilnog", "Handy-Aufladung", "Recarga móvil", "Recarga de celular", "Recharge mobile"],
    ["Euro payout to your PayPal email", "Isplata u evrima na tvoj PayPal e-mail", "Euro-Auszahlung an deine PayPal-E-Mail", "Pago en euros a tu correo de PayPal", "Pagamento em euros para seu e-mail do PayPal", "Versement en euros sur ton e-mail PayPal"],
    ["Digital code for apps, games and music", "Digitalni kod za aplikacije, igre i muziku", "Digitaler Code für Apps, Spiele und Musik", "Código digital para apps, juegos y música", "Código digital para apps, jogos e música", "Code numérique pour applis, jeux et musique"],
    ["Digital code for PC games and gaming content", "Digitalni kod za PC igre i gejming sadržaj", "Digitaler Code für PC-Spiele und Gaming-Inhalte", "Código digital para juegos de PC y contenido gaming", "Código digital para jogos de PC e conteúdo gamer", "Code numérique pour jeux PC et contenu gaming"],
    ["Credit added directly to your phone number", "Kredit se dodaje direktno na tvoj broj telefona", "Guthaben wird direkt deiner Telefonnummer gutgeschrieben", "Saldo añadido directamente a tu número de teléfono", "Crédito adicionado direto ao seu número de telefone", "Crédit ajouté directement à ton numéro de téléphone"],
    ["Gaming", "Gejming", "Gaming", "Gaming", "Gaming", "Gaming"],
    ["Local", "Lokalno", "Lokal", "Local", "Local", "Local"],
    ["USA, UK, Canada & Australia", "SAD, UK, Kanada i Australija", "USA, UK, Kanada & Australien", "EE. UU., Reino Unido, Canadá y Australia", "EUA, Reino Unido, Canadá e Austrália", "États-Unis, Royaume-Uni, Canada et Australie"],
    ["European Union", "Evropska unija", "Europäische Union", "Unión Europea", "União Europeia", "Union européenne"],
    ["Serbia, Balkans & CEE", "Srbija, Balkan i CEE", "Serbien, Balkan & CEE", "Serbia, Balcanes y Europa Central y del Este", "Sérvia, Bálcãs e Europa Central e Oriental", "Serbie, Balkans et Europe centrale et orientale"],
    ["Global, LatAm & Asia", "Svet, Latinska Amerika i Azija", "Global, Lateinamerika & Asien", "Global, Latinoamérica y Asia", "Global, América Latina e Ásia", "Monde, Amérique latine et Asie"],
    ["Available in your country:", "Dostupno u tvojoj zemlji:", "In deinem Land verfügbar:", "Disponible en tu país:", "Disponível no seu país:", "Disponible dans ton pays :"],
    ["Examples for the prototype. The exact list depends on the payout provider.", "Primeri za prototip. Tačna lista zavisi od provajdera isplate.", "Beispiele für den Prototyp. Die genaue Liste hängt vom Auszahlungsanbieter ab.", "Ejemplos del prototipo. La lista exacta depende del proveedor de pagos.", "Exemplos do protótipo. A lista exata depende do provedor de pagamentos.", "Exemples du prototype. La liste exacte dépend du prestataire de paiement."],
    ["Global payout partners.", "Globalni partneri za isplatu.", "Globale Auszahlungspartner.", "Socios de pago globales.", "Parceiros de pagamento globais.", "Partenaires de paiement mondiaux."],
    ["Rewards are fulfilled digitally through payout partners, and the options you see depend on your country.", "Nagrade se isporučuju digitalno preko partnera za isplatu, a opcije koje vidiš zavise od tvoje zemlje.", "Prämien werden digital über Auszahlungspartner geliefert; die angezeigten Optionen hängen von deinem Land ab.", "Las recompensas se entregan digitalmente a través de socios de pago, y las opciones que ves dependen de tu país.", "As recompensas são entregues digitalmente por parceiros de pagamento, e as opções exibidas dependem do seu país.", "Les récompenses sont livrées numériquement via des partenaires de paiement, et les options affichées dépendent de ton pays."],
    ["Redeem ${#} Amazon / Google Play eGift?", "Iskoristi ${#} Amazon / Google Play poklon kod?", "${#} Amazon- / Google-Play-eGift einlösen?", "¿Canjear ${#} de Amazon / Google Play eGift?", "Resgatar ${#} Amazon / Google Play eGift?", "Échanger ${#} Amazon / Google Play eGift ?"],
    ["Redeem ${#} PayPal Cash?", "Iskoristi ${#} PayPal gotovinu?", "${#} PayPal-Guthaben einlösen?", "¿Canjear ${#} en PayPal?", "Resgatar ${#} no PayPal?", "Échanger ${#} sur PayPal ?"],
    ["Redeem ${#} Apple / Google Play eGift?", "Iskoristi ${#} Apple / Google Play poklon kod?", "${#} Apple- / Google-Play-eGift einlösen?", "¿Canjear ${#} de Apple / Google Play eGift?", "Resgatar ${#} Apple / Google Play eGift?", "Échanger ${#} Apple / Google Play eGift ?"],
    ["Redeem ${#} Google Play eGift?", "Iskoristi ${#} Google Play poklon kod?", "${#} Google-Play-eGift einlösen?", "¿Canjear ${#} de Google Play eGift?", "Resgatar ${#} Google Play eGift?", "Échanger ${#} Google Play eGift ?"],
    ["Redeem ${#} Steam / Gaming Voucher?", "Iskoristi ${#} Steam / gejming vaučer?", "${#} Steam- / Gaming-Gutschein einlösen?", "¿Canjear ${#} de Steam / Cupón gaming?", "Resgatar ${#} Steam / Vale gamer?", "Échanger ${#} Steam / Bon gaming ?"],
    ["Redeem ${#} Mobile Top-Up?", "Iskoristi ${#} dopunu mobilnog?", "${#} Handy-Aufladung einlösen?", "¿Canjear ${#} en recarga móvil?", "Resgatar ${#} em recarga de celular?", "Échanger ${#} en recharge mobile ?"],
    ["{#}-{#}-{#} · ${#} Apple / Google Play eGift ·", "{#}-{#}-{#} · ${#} Apple / Google Play poklon kod ·", "{#}-{#}-{#} · ${#} Apple- / Google-Play-eGift ·", "{#}-{#}-{#} · ${#} Apple / Google Play eGift ·", "{#}-{#}-{#} · ${#} Apple / Google Play eGift ·", "{#}-{#}-{#} · ${#} Apple / Google Play eGift ·"],
    ["{#}-{#}-{#} · ${#} Google Play eGift ·", "{#}-{#}-{#} · ${#} Google Play poklon kod ·", "{#}-{#}-{#} · ${#} Google-Play-eGift ·", "{#}-{#}-{#} · ${#} Google Play eGift ·", "{#}-{#}-{#} · ${#} Google Play eGift ·", "{#}-{#}-{#} · ${#} Google Play eGift ·"],
    ["{#}-{#}-{#} · ${#} Steam / Gaming Voucher ·", "{#}-{#}-{#} · ${#} Steam / gejming vaučer ·", "{#}-{#}-{#} · ${#} Steam- / Gaming-Gutschein ·", "{#}-{#}-{#} · ${#} Steam / Cupón gaming ·", "{#}-{#}-{#} · ${#} Steam / Vale gamer ·", "{#}-{#}-{#} · ${#} Steam / Bon gaming ·"],
    ["{#}-{#}-{#} · ${#} Mobile Top-Up ·", "{#}-{#}-{#} · ${#} dopuna mobilnog ·", "{#}-{#}-{#} · ${#} Handy-Aufladung ·", "{#}-{#}-{#} · ${#} recarga móvil ·", "{#}-{#}-{#} · ${#} recarga de celular ·", "{#}-{#}-{#} · ${#} recharge mobile ·"],
    ["Week of {#}-{#}-{#}: {#} entries · not selected ·", "Nedelja od {#}-{#}-{#}: {#} prijava · nisi izvučen ·", "Woche ab {#}-{#}-{#}: {#} Teilnahmen · nicht gezogen ·", "Semana del {#}-{#}-{#}: {#} participaciones · no seleccionado ·", "Semana de {#}-{#}-{#}: {#} participações · não sorteado ·", "Semaine du {#}-{#}-{#} : {#} participations · non tiré au sort ·"],
    ["This week's prize:", "Nagrada ove nedelje:", "Preis dieser Woche:", "Premio de esta semana:", "Prêmio desta semana:", "Prix de cette semaine :"],
    ["Next week:", "Sledeće nedelje:", "Nächste Woche:", "La próxima semana:", "Na próxima semana:", "La semaine prochaine :"],
    ["Gift Card", "Poklon kartica", "Geschenkkarte", "Tarjeta regalo", "Vale-presente", "Carte cadeau"],
    ["Not selected? You still get", "Nisi izvučen? Ipak dobijaš", "Nicht gezogen? Du bekommst trotzdem", "¿No saliste? Igualmente recibes", "Não foi sorteado? Você ainda ganha", "Pas tiré au sort ? Tu reçois quand même"],
    ["Coins back.", "novčića nazad.", "Coins zurück.", "monedas de vuelta.", "moedas de volta.", "pièces en retour."],
    ["Coins back", "novčića nazad", "Coins zurück", "monedas de vuelta", "moedas de volta", "pièces en retour"],
    ["Senior and Elite winners get the prize as PayPal Cash, or can choose a Virtual Visa or gift card.", "Senior i Elite dobitnici dobijaju nagradu na PayPal, a mogu da izaberu i virtuelnu Visa karticu ili poklon karticu.", "Senior- und Elite-Gewinner erhalten den Preis als PayPal-Guthaben oder wählen eine Virtual Visa oder Geschenkkarte.", "Los ganadores Senior y Elite reciben el premio en PayPal o pueden elegir una Visa virtual o tarjeta regalo.", "Ganhadores Senior e Elite recebem o prêmio no PayPal ou podem escolher um Visa virtual ou vale-presente.", "Les gagnants Senior et Elite reçoivent le gain sur PayPal, ou peuvent choisir une Visa virtuelle ou une carte cadeau."],
    ["Reach Senior to receive Weekly Drop prizes as PayPal Cash.", "Dostigni Senior da bi nagrade iz nedeljnog izvlačenja primao na PayPal.", "Erreiche Senior, um Wochenverlosungs-Preise als PayPal-Guthaben zu erhalten.", "Llega a Senior para recibir los premios del sorteo semanal en PayPal.", "Chegue ao Senior para receber os prêmios do sorteio semanal no PayPal.", "Atteins Senior pour recevoir les gains du tirage hebdo sur PayPal."],
    ["{#}-{#}-{#} · ${#} Virtual Visa (Weekly Drop win) ·", "{#}-{#}-{#} · virtuelna Visa od ${#} (dobitak iz nedeljnog izvlačenja) ·", "{#}-{#}-{#} · ${#}-Virtual-Visa (Wochenverlosung gewonnen) ·", "{#}-{#}-{#} · Visa virtual de ${#} (premio del sorteo semanal) ·", "{#}-{#}-{#} · Visa virtual de ${#} (prêmio do sorteio semanal) ·", "{#}-{#}-{#} · Visa virtuelle de ${#} (gagnée au tirage hebdomadaire) ·"],
    ["{#}-{#}-{#} · ${#} PayPal Cash (Weekly Drop win) ·", "{#}-{#}-{#} · PayPal gotovina od ${#} (dobitak iz nedeljnog izvlačenja) ·", "{#}-{#}-{#} · ${#} PayPal-Guthaben (Wochenverlosung gewonnen) ·", "{#}-{#}-{#} · ${#} en PayPal (premio del sorteo semanal) ·", "{#}-{#}-{#} · ${#} no PayPal (prêmio do sorteio semanal) ·", "{#}-{#}-{#} · ${#} sur PayPal (gagnée au tirage hebdomadaire) ·"],
    ["Weekly Prize Draw from day one: 50 winners share $500 every Tuesday.", "Nedeljna nagrada od $500 od prvog dana: 50 dobitnika deli $500 svakog utorka.", "Wöchentlicher $500-Drop ab Tag eins: 50 Gewinner teilen sich jeden Dienstag $500.", "Sorteo semanal de $500 desde el primer día: 50 ganadores se reparten $500 cada martes.", "Sorteio semanal de $500 desde o primeiro dia: 50 ganhadores dividem $500 toda terça.", "Tirage hebdo de 500 $ dès le premier jour : 50 gagnants se partagent 500 $ chaque mardi."],
    ["winners", "dobitnika", "Gewinner", "ganadores", "ganhadores", "gagnants"],
    ["50 winners share $500 every Tuesday. Open to every level.", "50 dobitnika deli $500 svakog utorka. Otvoreno za sve nivoe.", "50 Gewinner teilen sich jeden Dienstag $500. Offen für alle Level.", "50 ganadores se reparten $500 cada martes. Abierto a todos los niveles.", "50 ganhadores dividem $500 toda terça. Aberto a todos os níveis.", "50 gagnants se partagent 500 $ chaque mardi. Ouvert à tous les niveaux."],
    ["🎟️ Your weekly reward is getting closer", "🎟️ Tvoja nedeljna nagrada se približava", "🎟️ Deine Wochenbelohnung rückt näher", "🎟️ Tu recompensa semanal se acerca", "🎟️ Sua recompensa semanal está chegando", "🎟️ Ta récompense hebdo se rapproche"],
    ["50 winners share the $500 Weekly Drop. Every Coin you earn this week gets you closer to unlocking entries.", "50 dobitnika deli nedeljnu nagradu od $500. Svaki novčić koji zaradiš ove nedelje te približava otključavanju ulaza.", "50 Gewinner teilen sich den wöchentlichen $500-Drop. Jeder Coin diese Woche bringt dich näher an die Freischaltung.", "50 ganadores se reparten el sorteo semanal de $500. Cada moneda de esta semana te acerca a desbloquear participaciones.", "50 ganhadores dividem o sorteio semanal de $500. Cada moeda desta semana te aproxima de liberar participações.", "50 gagnants se partagent le tirage hebdo de 500 $. Chaque pièce gagnée cette semaine te rapproche du déblocage."],
    ["Entries unlocked this week", "Ulazi su otključani ove nedelje", "Teilnahmen diese Woche freigeschaltet", "Participaciones desbloqueadas esta semana", "Participações liberadas esta semana", "Participations débloquées cette semaine"],
    ["Unlock entries", "Otključaj ulaze", "Teilnahmen freischalten", "Desbloquear participaciones", "Liberar participações", "Débloquer les participations"],
    ["Earn Coins from your daily tasks. About two active days are enough.", "Zaradi novčiće iz dnevnih zadataka. Dovoljno je oko dva aktivna dana.", "Verdiene Coins mit deinen Tagesaufgaben. Etwa zwei aktive Tage reichen aus.", "Gana monedas con tus tareas diarias. Bastan unos dos días activos.", "Ganhe moedas com suas tarefas diárias. Cerca de dois dias ativos são suficientes.", "Gagne des pièces avec tes tâches du jour. Environ deux jours actifs suffisent."],
    ["A new weekly round starts every Tuesday, in", "Nova nedeljna runda počinje svakog utorka, za", "Eine neue Wochenrunde beginnt jeden Dienstag, in", "Una nueva ronda semanal empieza cada martes, en", "Uma nova rodada semanal começa toda terça, em", "Une nouvelle manche hebdo commence chaque mardi, dans"],
    ["day", "dan", "Tag", "día", "dia", "jour"],
    ["days", "dana", "Tagen", "días", "dias", "jours"],
    ["Earn 1,000 Coins this week to unlock Weekly Drop entries", "Zaradi 1,000 novčića ove nedelje da otključaš ulaze u nedeljnu nagradu", "Verdiene diese Woche 1.000 Coins, um Teilnahmen an der Wochenverlosung freizuschalten", "Gana 1.000 monedas esta semana para desbloquear participaciones en el sorteo semanal", "Ganhe 1.000 moedas esta semana para liberar participações no sorteio semanal", "Gagne 1 000 pièces cette semaine pour débloquer les participations au tirage hebdo"],
    ["🎁 See your rewards", "🎁 Vidi svoje nagrade", "🎁 Deine Prämien ansehen", "🎁 Ver tus recompensas", "🎁 Ver suas recompensas", "🎁 Voir tes récompenses"],
    ["Successfully completed for now!", "Uspešno si završio za sada!", "Vorerst erfolgreich abgeschlossen!", "¡Completado con éxito por ahora!", "Concluído com sucesso por enquanto!", "Terminé avec succès pour le moment !"],
    ["Thank you for voting honestly. There are no new tasks at the moment, but new ones are coming soon. We will notify you by email.", "Hvala na iskrenom glasanju. Trenutno nema novih zadataka, ali uskoro stižu novi. Obavestićemo te putem mejla.", "Danke für deine ehrliche Abstimmung. Im Moment gibt es keine neuen Aufgaben, aber bald kommen neue. Wir benachrichtigen dich per E-Mail.", "Gracias por votar con honestidad. Por ahora no hay tareas nuevas, pero pronto llegarán más. Te avisaremos por correo.", "Obrigado por votar com honestidade. No momento não há novas tarefas, mas novas chegarão em breve. Avisaremos você por e-mail.", "Merci d'avoir voté honnêtement. Il n'y a pas de nouvelles tâches pour le moment, mais d'autres arrivent bientôt. Nous te préviendrons par e-mail."],
    ["+50, more later Coins", "+50, još kasnije novčića", "+50, später mehr Coins", "+50, más después monedas", "+50, mais depois moedas", "+50, plus tard pièces"],
    ["Aurora Bank", "Aurora Bank", "Aurora Bank", "Aurora Bank", "Aurora Bank", "Aurora Bank"],
    ["Bonus spin: double your bonus!", "Bonus spin: udvostruči svoj bonus!", "Bonus-Drehung: verdopple deinen Bonus!", "¡Giro extra: duplica tu bono!", "Giro bônus: dobre seu bônus!", "Tour bonus : double ton bonus !"],
    ["Spin once for a 50% chance to double your tournament bonus of", "Zavrti jednom i imaš 50% šanse da udvostručiš svoj turnirski bonus od", "Drehe einmal und verdopple mit 50 % Chance deinen Turnierbonus von", "Gira una vez y tendrás un 50 % de probabilidad de duplicar tu bono de torneo de", "Gire uma vez e tenha 50% de chance de dobrar seu bônus de torneio de", "Tourne une fois pour avoir 50 % de chances de doubler ton bonus de tournoi de"],
    ["Coins. You keep your Coins either way.", "novčića. U oba slučaja zadržavaš svoje novčiće.", "Coins. Deine Coins behältst du in jedem Fall.", "monedas. Conservas tus monedas en cualquier caso.", "moedas. Você fica com suas moedas de qualquer forma.", "pièces. Tu gardes tes pièces dans tous les cas."],
    ["Doubled!", "Udvostručeno!", "Verdoppelt!", "¡Duplicado!", "Dobrado!", "Doublé !"],
    ["You won", "Osvojio si", "Du hast gewonnen", "Has ganado", "Você ganhou", "Tu as gagné"],
    ["extra Coins.", "dodatnih novčića.", "zusätzliche Coins.", "monedas extra.", "moedas extras.", "pièces en plus."],
    ["No double this time", "Ovaj put bez udvostručavanja", "Diesmal keine Verdopplung", "Esta vez sin duplicar", "Desta vez sem dobrar", "Pas de double cette fois"],
    ["Your Coins are safe!", "Tvoji novčići su sigurni!", "Deine Coins sind sicher!", "¡Tus monedas están a salvo!", "Suas moedas estão seguras!", "Tes pièces sont en sécurité !"],
    ["A winning pick can unlock a bonus spin that may double your bonus.", "Neki rezultati otključavaju i bonus spin koji može da udvostruči tvoj bonus.", "Manche Ergebnisse schalten auch eine Bonus-Drehung frei, die deinen Bonus verdoppeln kann.", "Algunos resultados también desbloquean un giro extra que puede duplicar tu bono.", "Alguns resultados também liberam um giro bônus que pode dobrar seu bônus.", "Certains résultats débloquent aussi un tour bonus qui peut doubler ton bonus."],
    ["Day", "Dan", "Tag", "Día", "Dia", "Jour"],
    ["Grow your Coins every day", "Povećavaj novčiće svakog dana", "Steigere deine Coins jeden Tag", "Aumenta tus monedas cada día", "Aumente suas moedas todos os dias", "Fais grandir tes pièces chaque jour"],
    ["The more days in a row you are active, the more Coins every task pays, and new bonus tasks unlock.", "Što više dana zaredom si aktivan, to svaki zadatak donosi više novčića i otključavaju se novi bonus zadaci.", "Je mehr Tage in Folge du aktiv bist, desto mehr Coins bringt jede Aufgabe und neue Bonusaufgaben werden freigeschaltet.", "Cuantos más días seguidos estés activo, más monedas paga cada tarea y se desbloquean nuevas tareas extra.", "Quanto mais dias seguidos você estiver ativo, mais moedas cada tarefa paga e novas tarefas bônus são liberadas.", "Plus tu es actif de jours d'affilée, plus chaque tâche rapporte de pièces et de nouvelles tâches bonus se débloquent."],
    ["Streak bonus tasks", "Bonus zadaci za niz", "Serien-Bonusaufgaben", "Tareas extra por racha", "Tarefas bônus da sequência", "Tâches bonus de série"],
    ["Extra tasks unlock as your streak grows. They do not block the Daily Chest.", "Dodatni zadaci se otključavaju kako tvoj niz raste. Ne blokiraju dnevni kovčeg.", "Zusatzaufgaben werden mit deiner Serie freigeschaltet. Sie blockieren die Tagestruhe nicht.", "Las tareas extra se desbloquean a medida que crece tu racha. No bloquean el cofre diario.", "Tarefas extras são liberadas conforme sua sequência cresce. Elas não bloqueiam o baú diário.", "Les tâches supplémentaires se débloquent à mesure que ta série grandit. Elles ne bloquent pas le coffre quotidien."],
    ["Unlocks at streak day", "Otključava se na danu niza", "Wird an Serientag freigeschaltet", "Se desbloquea en el día de racha", "Libera no dia da sequência", "Se débloque au jour de série"],
    ["Bonus task: Name Round (3 pairs)", "Bonus zadatak: runda imena (3 para)", "Bonusaufgabe: Namensrunde (3 Paare)", "Tarea extra: ronda de nombres (3 pares)", "Tarefa bônus: rodada de nomes (3 pares)", "Tâche bonus : manche de noms (3 paires)"],
    ["Bonus task: Headline Round (3 pairs)", "Bonus zadatak: runda naslova (3 para)", "Bonusaufgabe: Schlagzeilenrunde (3 Paare)", "Tarea extra: ronda de titulares (3 pares)", "Tarefa bônus: rodada de manchetes (3 pares)", "Tâche bonus : manche de titres (3 paires)"],
    ["Bonus task: Tagline Round (3 pairs)", "Bonus zadatak: runda slogana (3 para)", "Bonusaufgabe: Sloganrunde (3 Paare)", "Tarea extra: ronda de eslóganes (3 pares)", "Tarefa bônus: rodada de slogans (3 pares)", "Tâche bonus : manche de slogans (3 paires)"],
    ["up to +105 Coins", "do +105 novčića", "bis zu +105 Coins", "hasta +105 monedas", "até +105 moedas", "jusqu'à +105 pièces"],
    ["up to +135 Coins", "do +135 novčića", "bis zu +135 Coins", "hasta +135 monedas", "até +135 moedas", "jusqu'à +135 pièces"],
    ["up to +165 Coins", "do +165 novčića", "bis zu +165 Coins", "hasta +165 monedas", "até +165 moedas", "jusqu'à +165 pièces"],
    ["Streak bonus task", "Bonus zadatak za niz", "Serien-Bonusaufgabe", "Tarea extra por racha", "Tarefa bônus da sequência", "Tâche bonus de série"],
    ["Which brand name sounds more premium?", "Koje ime brenda zvuči premium?", "Welcher Markenname klingt hochwertiger?", "¿Qué nombre de marca suena más premium?", "Qual nome de marca soa mais premium?", "Quel nom de marque sonne plus haut de gamme ?"],
    ["Which name is easier to remember?", "Koje ime je lakše zapamtiti?", "Welchen Namen kann man sich leichter merken?", "¿Qué nombre es más fácil de recordar?", "Qual nome é mais fácil de lembrar?", "Quel nom est le plus facile à retenir ?"],
    ["Which name fits a fitness brand better?", "Koje ime bolje pristaje fitnes brendu?", "Welcher Name passt besser zu einer Fitnessmarke?", "¿Qué nombre encaja mejor con una marca de fitness?", "Qual nome combina mais com uma marca fitness?", "Quel nom convient mieux à une marque de fitness ?"],
    ["Which headline is more convincing?", "Koji naslov je ubedljiviji?", "Welche Schlagzeile überzeugt mehr?", "¿Qué titular es más convincente?", "Qual manchete é mais convincente?", "Quel titre est le plus convaincant ?"],
    ["Which headline would you click?", "Na koji naslov bi kliknuo?", "Auf welche Schlagzeile würdest du klicken?", "¿En qué titular harías clic?", "Em qual manchete você clicaria?", "Sur quel titre cliquerais-tu ?"],
    ["Which headline feels more motivating?", "Koji naslov deluje motivišuće?", "Welche Schlagzeile wirkt motivierender?", "¿Qué titular resulta más motivador?", "Qual manchete parece mais motivadora?", "Quel titre est le plus motivant ?"],
    ["Which tagline is easier to remember?", "Koji slogan je lakše zapamtiti?", "Welchen Slogan kann man sich leichter merken?", "¿Qué eslogan es más fácil de recordar?", "Qual slogan é mais fácil de lembrar?", "Quel slogan est le plus facile à retenir ?"],
    ["Which tagline sounds more trustworthy?", "Koji slogan zvuči pouzdanije?", "Welcher Slogan klingt vertrauenswürdiger?", "¿Qué eslogan suena más confiable?", "Qual slogan soa mais confiável?", "Quel slogan paraît plus fiable ?"],
    ["Which tagline sounds more modern?", "Koji slogan zvuči modernije?", "Welcher Slogan klingt moderner?", "¿Qué eslogan suena más moderno?", "Qual slogan soa mais moderno?", "Quel slogan sonne plus moderne ?"],
    ["Coffee roasters", "Pržionica kafe", "Kaffeerösterei", "Tostadores de café", "Torrefadores de café", "Torréfacteurs de café"],
    ["Fintech app", "Fintek aplikacija", "Fintech-App", "App fintech", "App fintech", "Appli fintech"],
    ["Fitness gear", "Fitnes oprema", "Fitnessausrüstung", "Equipo de fitness", "Equipamentos de fitness", "Équipement de fitness"],
    ["Fresh beans, delivered.", "Sveža zrna, dostavljena.", "Frische Bohnen, geliefert.", "Granos frescos, a tu puerta.", "Grãos frescos, entregues.", "Des grains frais, livrés."],
    ["Your best morning yet.", "Tvoje najbolje jutro do sada.", "Dein bester Morgen bisher.", "Tu mejor mañana hasta ahora.", "Sua melhor manhã até agora.", "Ton meilleur matin."],
    ["Save more, stress less.", "Štedi više, brini manje.", "Mehr sparen, weniger Stress.", "Ahorra más, estresa menos.", "Economize mais, estresse menos.", "Épargne plus, stresse moins."],
    ["Money made simple.", "Novac na jednostavan način.", "Geld einfach gemacht.", "El dinero, simplificado.", "Dinheiro sem complicação.", "L'argent en toute simplicité."],
    ["Train smarter today.", "Treniraj pametnije danas.", "Trainiere heute klüger.", "Entrena más inteligente hoy.", "Treine com mais inteligência hoje.", "Entraîne-toi plus malin aujourd'hui."],
    ["Your stronger self starts now.", "Tvoje jače ja počinje sada.", "Dein stärkeres Ich beginnt jetzt.", "Tu versión más fuerte empieza ahora.", "Sua versão mais forte começa agora.", "Ta version plus forte commence maintenant."],
    ["Taste the glow.", "Oseti sjaj.", "Schmecke den Glanz.", "Prueba el brillo.", "Sinta o brilho.", "Goûte l'éclat."],
    ["Pure and simple.", "Čisto i jednostavno.", "Rein und einfach.", "Puro y simple.", "Puro e simples.", "Pur et simple."],
    ["Safe by design.", "Bezbedno po dizajnu.", "Sicher von Grund auf.", "Seguro por diseño.", "Seguro por design.", "Sûr par conception."],
    ["Money you can trust.", "Novac kome možeš da veruješ.", "Geld, dem du vertrauen kannst.", "Dinero en el que puedes confiar.", "Dinheiro em que você pode confiar.", "De l'argent en qui tu peux avoir confiance."],
    ["Move your way.", "Kreći se na svoj način.", "Beweg dich auf deine Art.", "Muévete a tu manera.", "Mova-se do seu jeito.", "Bouge à ta façon."],
    ["Built for tomorrow.", "Napravljeno za sutra.", "Gebaut für morgen.", "Creado para el mañana.", "Feito para o amanhã.", "Conçu pour demain."],
    ["Kelo", "Kelo", "Kelo", "Kelo", "Kelo", "Kelo"],
    ["Lumeo", "Lumeo", "Lumeo", "Lumeo", "Lumeo", "Lumeo"],
    ["Zorvo", "Zorvo", "Zorvo", "Zorvo", "Zorvo", "Zorvo"],
    ["Pelto", "Pelto", "Pelto", "Pelto", "Pelto", "Pelto"],
    ["Vimo", "Vimo", "Vimo", "Vimo", "Vimo", "Vimo"],
    ["Orbik", "Orbik", "Orbik", "Orbik", "Orbik", "Orbik"],
    ["Kelo Coffee", "Kelo Coffee", "Kelo Coffee", "Kelo Coffee", "Kelo Coffee", "Kelo Coffee"],
    ["Start here · win every week", "Počni ovde · osvajaj svake nedelje", "Starte hier · gewinne jede Woche", "Empieza aquí · gana cada semana", "Comece aqui · ganhe toda semana", "Commence ici · gagne chaque semaine"],
    ["Weekly Prize Draw: 50 winners every Tuesday", "Nedeljna nagrada od $500: 50 dobitnika svakog utorka", "Wöchentliche $500-Verlosung: 50 Gewinner jeden Dienstag", "Sorteo semanal de $500: 50 ganadores cada martes", "Sorteio semanal de $500: 50 vencedores toda terça", "Tirage hebdo de 500 $ : 50 gagnants chaque mardi"],
    ["Cash-out unlocks at Senior", "Isplata se otključava na nivou Senior", "Auszahlung wird bei Senior freigeschaltet", "El cobro se desbloquea en Senior", "O saque é liberado no Senior", "Le retrait se débloque au niveau Senior"],
    ["You reached Senior!", "Stigao si do nivoa Senior!", "Du hast Senior erreicht!", "¡Has llegado a Senior!", "Você chegou ao Senior!", "Tu as atteint Senior !"],
    ["Cash-out is now unlocked.", "Isplata je sada otključana.", "Die Auszahlung ist jetzt freigeschaltet.", "El cobro ya está desbloqueado.", "O saque agora está liberado.", "Le retrait est maintenant débloqué."],
    ["Cash out at $10", "Isplata od $10", "Auszahlung ab 10 $", "Cobra desde $10", "Saque a partir de $10", "Retrait dès 10 $"],
    ["Reach 20,000 Coins ($10) and you can cash out.", "Skupi 20.000 novčića ($10) i možeš da podigneš novac.", "Erreiche 20.000 Coins (10 $) und du kannst auszahlen.", "Llega a 20.000 monedas ($10) y podrás cobrar.", "Chegue a 20.000 moedas ($10) e você poderá sacar.", "Atteins 50 000 pièces (10 $) et tu pourras retirer."],
    ["Pick how you get paid", "Izaberi kako želiš da budeš isplaćen", "Wähle, wie du bezahlt wirst", "Elige cómo cobrar", "Escolha como receber", "Choisis comment être payé"],
    ["Receive it via PayPal Cash, or request a Prepaid Virtual Visa or an Amazon / Google Play eGift card.", "Primi novac preko PayPal-a ili zatraži prepaid virtuelnu Visa karticu ili Amazon / Google Play poklon karticu.", "Erhalte es per PayPal oder fordere eine Prepaid-Virtual-Visa oder eine Amazon- / Google-Play-eGift-Karte an.", "Recíbelo por PayPal o pide una Visa virtual prepago o una tarjeta regalo de Amazon / Google Play.", "Receba pelo PayPal ou peça um Visa virtual pré-pago ou um cartão-presente Amazon / Google Play.", "Reçois-le par PayPal, ou demande une Visa virtuelle prépayée ou une carte cadeau Amazon / Google Play."],
    ["Priority brand tests", "Prioritetni testovi brendova", "Vorrangige Markentests", "Pruebas de marca prioritarias", "Testes de marca prioritários", "Tests de marques prioritaires"],
    ["Senior reviewers get priority invites to new brand tests.", "Senior recenzenti dobijaju prioritetne pozive za nove testove brendova.", "Senior-Prüfer erhalten bevorzugt Einladungen zu neuen Markentests.", "Los revisores Senior reciben invitaciones prioritarias a nuevas pruebas de marca.", "Avaliadores Senior recebem convites prioritários para novos testes de marca.", "Les testeurs Senior reçoivent des invitations prioritaires aux nouveaux tests de marques."],
    ["Your balance:", "Tvoj saldo:", "Dein Guthaben:", "Tu saldo:", "Seu saldo:", "Ton solde :"],
    ["Later", "Kasnije", "Später", "Más tarde", "Mais tarde", "Plus tard"],
    ["See payout options →", "Vidi opcije isplate →", "Auszahlungsoptionen ansehen →", "Ver opciones de cobro →", "Ver opções de saque →", "Voir les options de retrait →"],
    ["You reached Elite!", "Stigao si do nivoa Elite!", "Du hast Elite erreicht!", "¡Has llegado a Elite!", "Você chegou ao Elite!", "Tu as atteint Elite !"],
    ["Better terms, and a new way to earn.", "Bolji uslovi i novi način zarade.", "Bessere Konditionen und eine neue Verdienstmöglichkeit.", "Mejores condiciones y una nueva forma de ganar.", "Condições melhores e uma nova forma de ganhar.", "De meilleures conditions et une nouvelle façon de gagner."],
    ["Lower cash-out: $5", "Niža isplata: $5", "Niedrigere Auszahlung: 5 $", "Cobro más bajo: $5", "Saque menor: $5", "Retrait réduit : 5 $"],
    ["Cash out already at 10,000 Coins ($5).", "Podigni novac već sa 10.000 novčića ($5).", "Zahle schon ab 10.000 Coins (5 $) aus.", "Cobra ya con 10.000 monedas ($5).", "Saque já com 10.000 moedas ($5).", "Retire dès 25 000 pièces (5 $)."],
    ["1.2x Coins", "1.2x novčića", "1,2x Coins", "1,2x monedas", "1,2x moedas", "1,2x pièces"],
    ["Every vote earns 20% more Coins.", "Svaki glas donosi 20% više novčića.", "Jede Stimme bringt 20 % mehr Coins.", "Cada voto da un 20 % más de monedas.", "Cada voto rende 20% mais moedas.", "Chaque vote rapporte 20 % de pièces en plus."],
    ["Paid brand tests", "Plaćeni testovi brendova", "Bezahlte Markentests", "Pruebas de marca pagadas", "Testes de marca pagos", "Tests de marques rémunérés"],
    ["Next to Coins, selected tournaments and brand tests show a cash reward set by the brand, added to your cash balance.", "Pored novčića, neki turniri i testovi brendova prikazuju novčanu nagradu do $0.50 po glasu, koja se dodaje na tvoj novčani saldo.", "Neben Coins zeigen ausgewählte Turniere und Markentests eine Geldprämie von bis zu 0,50 $ pro Stimme, die deinem Geldguthaben gutgeschrieben wird.", "Junto a las monedas, algunos torneos y pruebas de marca muestran una recompensa en efectivo de hasta $0.50 por voto, que se suma a tu saldo en efectivo.", "Além das moedas, alguns torneios e testes de marca mostram uma recompensa em dinheiro de até $0.50 por voto, somada ao seu saldo em dinheiro.", "En plus des pièces, certains tournois et tests de marques affichent une récompense en argent jusqu'à 0,50 $ par vote, ajoutée à ton solde en argent."],
    ["See paid brand tests →", "Vidi plaćene testove brendova →", "Bezahlte Markentests ansehen →", "Ver pruebas de marca pagadas →", "Ver testes de marca pagos →", "Voir les tests de marques rémunérés →"],
    ["Elite only: paid brand tests", "Samo za Elite: plaćeni testovi brendova", "Nur für Elite: bezahlte Markentests", "Solo Elite: pruebas de marca pagadas", "Somente Elite: testes de marca pagos", "Réservé à Elite : tests de marques rémunérés"],
    ["Selected tournaments and brand tests pay real cash next to your Coins, with the reward set by the brand. Reach Elite to unlock them.", "Neki turniri i testovi brendova plaćaju pravi novac pored novčića, do $0.50 po glasu. Dostigni Elite da ih otključaš.", "Ausgewählte Turniere und Markentests zahlen neben Coins echtes Geld, bis zu 0,50 $ pro Stimme. Erreiche Elite, um sie freizuschalten.", "Algunos torneos y pruebas de marca pagan dinero real junto a las monedas, hasta $0.50 por voto. Llega a Elite para desbloquearlos.", "Alguns torneios e testes de marca pagam dinheiro real além das moedas, até $0.50 por voto. Chegue ao Elite para liberá-los.", "Certains tournois et tests de marques paient de l'argent réel en plus des pièces, jusqu'à 0,50 $ par vote. Atteins Elite pour les débloquer."],
    ["See levels", "Vidi nivoe", "Stufen ansehen", "Ver niveles", "Ver níveis", "Voir les niveaux"],
    ["Elite only", "Samo za Elite", "Nur für Elite", "Solo Elite", "Somente Elite", "Réservé à Elite"],
    ["Real cash next to your Coins, up to $0.50 per vote.", "Pravi novac pored novčića, do $0.50 po glasu.", "Echtes Geld neben deinen Coins, bis zu 0,50 $ pro Stimme.", "Dinero real junto a tus monedas, hasta $0.50 por voto.", "Dinheiro real além das suas moedas, até $0.50 por voto.", "De l'argent réel en plus de tes pièces, jusqu'à 0,50 $ par vote."],
    ["Sponsored tournament", "Sponzorisani turnir", "Gesponsertes Turnier", "Torneo patrocinado", "Torneio patrocinado", "Tournoi sponsorisé"],
    ["Brand test", "Test brenda", "Markentest", "Prueba de marca", "Teste de marca", "Test de marque"],
    ["Which tagline feels more trustworthy?", "Koji slogan deluje pouzdanije?", "Welcher Slogan wirkt vertrauenswürdiger?", "¿Qué eslogan parece más confiable?", "Qual slogan parece mais confiável?", "Quel slogan paraît le plus fiable ?"],
    ["Which pouch looks more premium?", "Koja kesica izgleda premium?", "Welcher Beutel wirkt hochwertiger?", "¿Qué bolsa parece más premium?", "Qual embalagem parece mais premium?", "Quel sachet paraît plus haut de gamme ?"],
    ["Which brand name sounds better?", "Koje ime brenda zvuči bolje?", "Welcher Markenname klingt besser?", "¿Qué nombre de marca suena mejor?", "Qual nome de marca soa melhor?", "Quel nom de marque sonne mieux ?"],
    ["Banking in seconds", "Bankarstvo za nekoliko sekundi", "Banking in Sekunden", "Banca en segundos", "Banco em segundos", "La banque en quelques secondes"],
    ["Your smart money app", "Tvoja pametna aplikacija za novac", "Deine smarte Geld-App", "Tu app inteligente de dinero", "Seu app inteligente de dinheiro", "Ton appli d'argent intelligente"],
    ["Matte black", "Mat crna", "Mattschwarz", "Negro mate", "Preto fosco", "Noir mat"],
    ["Kraft paper", "Kraft papir", "Kraftpapier", "Papel kraft", "Papel kraft", "Papier kraft"],
    ["Lumeo", "Lumeo", "Lumeo", "Lumeo", "Lumeo", "Lumeo"],
    ["Zorvo", "Zorvo", "Zorvo", "Zorvo", "Zorvo", "Zorvo"],
    ["Paid", "Plaćeno", "Bezahlt", "Pagado", "Pago", "Payé"],
    ["Cash balance:", "Novčani saldo:", "Geldguthaben:", "Saldo en efectivo:", "Saldo em dinheiro:", "Solde en argent :"],
    ["Cash out from $5 in the Rewards tab.", "Isplata od $5 u odeljku Nagrade.", "Auszahlung ab 5 $ im Tab Prämien.", "Cobra desde $5 en la pestaña Recompensas.", "Saque a partir de $5 na aba Recompensas.", "Retrait dès 5 $ dans l'onglet Récompenses."],
    ["Paid test earnings", "Zarada od plaćenih testova", "Verdienst aus bezahlten Tests", "Ganancias de pruebas pagadas", "Ganhos de testes pagos", "Gains des tests rémunérés"],
    ["Cash from paid brand tests", "Novac od plaćenih testova brendova", "Geld aus bezahlten Markentests", "Dinero de pruebas de marca pagadas", "Dinheiro de testes de marca pagos", "Argent des tests de marques rémunérés"],
    ["You can cash out now via PayPal!", "Sada možeš da podigneš novac preko PayPal-a!", "Du kannst jetzt per PayPal auszahlen!", "¡Ya puedes cobrar por PayPal!", "Você já pode sacar via PayPal!", "Tu peux maintenant retirer via PayPal !"],
    ["Earn more cash to reach $5.00.", "Zaradi još novca da dostigneš $5.00.", "Verdiene mehr Geld, um 5,00 $ zu erreichen.", "Gana más efectivo para llegar a $5.00.", "Ganhe mais dinheiro para chegar a $5.00.", "Gagne plus d'argent pour atteindre 5,00 $."],
    ["Cash out via PayPal", "Podigni novac preko PayPal-a", "Per PayPal auszahlen", "Cobrar por PayPal", "Sacar via PayPal", "Retirer via PayPal"],
    ["Cash out", "Podigni", "Auszahlen", "Cobrar", "Sacar", "Retirer"],
    ["via PayPal?", "preko PayPal-a?", "per PayPal?", "por PayPal?", "via PayPal?", "via PayPal ?"],
    ["This sends your paid-test earnings to your PayPal email. Simulated in this demo, nothing is sent.", "Ovo šalje tvoju zaradu od plaćenih testova na tvoj PayPal mejl. Simulirano u ovoj demo verziji, ništa se ne šalje.", "Dies sendet deinen Verdienst aus bezahlten Tests an deine PayPal-E-Mail. In dieser Demo simuliert, es wird nichts gesendet.", "Esto envía tus ganancias de pruebas pagadas a tu correo de PayPal. Simulado en esta demo, no se envía nada.", "Isto envia seus ganhos de testes pagos ao seu e-mail do PayPal. Simulado nesta demo, nada é enviado.", "Cela envoie tes gains de tests rémunérés à ton e-mail PayPal. Simulé dans cette démo, rien n'est envoyé."],
    ["Cash requested!", "Isplata zatražena!", "Auszahlung angefordert!", "¡Cobro solicitado!", "Saque solicitado!", "Retrait demandé !"],
    ["will be sent to your PayPal email within 24 hours (simulated in this demo, nothing is sent).", "biće poslato na tvoj PayPal mejl u roku od 24 sata (simulirano u ovoj demo verziji, ništa se ne šalje).", "wird innerhalb von 24 Stunden an deine PayPal-E-Mail gesendet (in dieser Demo simuliert, es wird nichts gesendet).", "se enviará a tu correo de PayPal en 24 horas (simulado en esta demo, no se envía nada).", "será enviado ao seu e-mail do PayPal em até 24 horas (simulado nesta demo, nada é enviado).", "sera envoyé à ton e-mail PayPal sous 24 heures (simulé dans cette démo, rien n'est envoyé)."],
    ["Paid test reward added!", "Nagrada za plaćeni test je dodata!", "Prämie für bezahlten Test hinzugefügt!", "¡Recompensa de prueba pagada añadida!", "Recompensa de teste pago adicionada!", "Récompense du test rémunéré ajoutée !"],
    ["You need $5.00 to cash out", "Potrebno je $5.00 za isplatu", "Du brauchst 5,00 $ für die Auszahlung", "Necesitas $5.00 para cobrar", "Você precisa de $5.00 para sacar", "Il te faut 5,00 $ pour retirer"],
    ["Paid brand tests and tournaments with cash rewards of up to $0.50 per vote, next to your Coins. Rewards vary by country and industry and come from the brand fee.", "Plaćeni testovi brendova i turniri sa novčanim nagradama do $0.50 po glasu, pored novčića. Nagrade variraju po zemlji i industriji i dolaze iz naknade brenda.", "Bezahlte Markentests und Turniere mit Geldprämien von bis zu 0,50 $ pro Stimme, zusätzlich zu deinen Coins. Die Prämien variieren je nach Land und Branche und stammen aus der Markengebühr.", "Pruebas de marca y torneos pagados con recompensas en efectivo de hasta $0.50 por voto, además de tus monedas. Las recompensas varían según el país y el sector y provienen de la tarifa de la marca.", "Testes de marca e torneios pagos com recompensas em dinheiro de até $0.50 por voto, além das suas moedas. As recompensas variam por país e setor e vêm da taxa da marca.", "Tests de marques et tournois rémunérés avec des récompenses en argent jusqu'à 0,50 $ par vote, en plus de tes pièces. Les récompenses varient selon le pays et le secteur et proviennent des frais de la marque."],
    ["Paid brand tests with cash rewards, up to $0.50 per vote", "Plaćeni testovi brendova sa novčanim nagradama, do $0.50 po glasu", "Bezahlte Markentests mit Geldprämien, bis zu 0,50 $ pro Stimme", "Pruebas de marca pagadas con recompensas en efectivo, hasta $0.50 por voto", "Testes de marca pagos com recompensas em dinheiro, até $0.50 por voto", "Tests de marques rémunérés avec récompenses en argent, jusqu'à 0,50 $ par vote"],
    ["Everything from Junior, including the Weekly Prize Draw", "Sve iz Juniora, uključujući nedeljnu nagradu od $500", "Alles aus Junior, inklusive der wöchentlichen $500-Verlosung", "Todo lo de Junior, incluido el sorteo semanal de $500", "Tudo do Junior, incluindo o sorteio semanal de $500", "Tout de Junior, y compris le tirage hebdo de 500 $"],
    ["Everything from Senior, including the Weekly Prize Draw", "Sve iz Seniora, uključujući nedeljnu nagradu od $500", "Alles aus Senior, inklusive der wöchentlichen $500-Verlosung", "Todo lo de Senior, incluido el sorteo semanal de $500", "Tudo do Senior, incluindo o sorteio semanal de $500", "Tout de Senior, y compris le tirage hebdo de 500 $"],
    ["Weekly Prize Draw, the same for every level", "Nedeljna nagrada od $500, ista za sve nivoe", "Wöchentliche $500-Verlosung, für jede Stufe gleich", "Sorteo semanal de $500, igual para todos los niveles", "Sorteio semanal de $500, igual para todos os níveis", "Tirage hebdo de 500 $, identique pour chaque niveau"],
    ["Every level keeps the same weekly rewards. The higher your level, the more extra rewards you get on top.", "Svaki nivo zadržava iste nedeljne nagrade. Što je tvoj nivo viši, to dobijaš više dodatnih nagrada povrh toga.", "Jede Stufe behält dieselben wöchentlichen Prämien. Je höher deine Stufe, desto mehr Extra-Prämien bekommst du obendrauf.", "Todos los niveles mantienen las mismas recompensas semanales. Cuanto más alto tu nivel, más recompensas extra recibes encima.", "Todos os níveis mantêm as mesmas recompensas semanais. Quanto mais alto seu nível, mais recompensas extras você recebe por cima.", "Chaque niveau garde les mêmes récompenses hebdomadaires. Plus ton niveau est haut, plus tu obtiens de récompenses en plus."],
    ["Industries we test for", "Industrije za koje testiramo", "Branchen, für die wir testen", "Industrias para las que probamos", "Setores para os quais testamos", "Secteurs pour lesquels nous testons"],
    ["Brands from these sectors use fast human votes to choose logos, ads, packaging and icons.", "Brendovi iz ovih sektora koriste brze ljudske glasove da biraju logoe, reklame, ambalažu i ikonice.", "Marken aus diesen Branchen nutzen schnelle menschliche Stimmen, um Logos, Anzeigen, Verpackungen und Icons auszuwählen.", "Las marcas de estos sectores usan votos humanos rápidos para elegir logotipos, anuncios, envases e iconos.", "Marcas desses setores usam votos humanos rápidos para escolher logotipos, anúncios, embalagens e ícones.", "Les marques de ces secteurs utilisent des votes humains rapides pour choisir logos, pubs, emballages et icônes."],
    ["E-commerce & Marketplaces", "E-trgovina i marketplace-ovi", "E-Commerce & Marktplätze", "Comercio electrónico y marketplaces", "E-commerce e marketplaces", "E-commerce et places de marché"],
    ["Mobile Gaming Studios", "Studiji za mobilne igre", "Mobile-Gaming-Studios", "Estudios de juegos móviles", "Estúdios de jogos mobile", "Studios de jeux mobiles"],
    ["Ad & Marketing Agencies", "Reklamne i marketinške agencije", "Werbe- & Marketingagenturen", "Agencias de publicidad y marketing", "Agências de publicidade e marketing", "Agences de pub et de marketing"],
    ["Fintech & SaaS", "Fintech i SaaS", "Fintech & SaaS", "Fintech y SaaS", "Fintech e SaaS", "Fintech et SaaS"],
    ["Book Publishing", "Izdavaštvo knjiga", "Buchverlage", "Editoriales de libros", "Editoras de livros", "Édition de livres"],
    ["Retail Packaging", "Maloprodajna ambalaža", "Handelsverpackungen", "Envases para retail", "Embalagens para varejo", "Emballages de vente au détail"],
    ["Targeted paid brand campaigns with higher rewards per response", "Ciljane plaćene kampanje brendova sa većom nagradom po odgovoru", "Gezielte bezahlte Markenkampagnen mit höheren Prämien pro Antwort", "Campañas de marca pagadas y segmentadas con mayores recompensas por respuesta", "Campanhas de marca pagas e segmentadas com recompensas maiores por resposta", "Campagnes de marque ciblées et payées avec de meilleures récompenses par réponse"],
    ["Targeted paid brand campaigns with higher rewards per response. Rewards vary by country and industry and come from the brand fee.", "Ciljane plaćene kampanje brendova sa većom nagradom po odgovoru. Nagrade zavise od zemlje i industrije i dolaze iz naknade brenda.", "Gezielte bezahlte Markenkampagnen mit höheren Prämien pro Antwort. Die Prämien variieren je nach Land und Branche und stammen aus der Markengebühr.", "Campañas de marca pagadas y segmentadas con mayores recompensas por respuesta. Varían según país e industria y provienen de la tarifa de la marca.", "Campanhas de marca pagas e segmentadas com recompensas maiores por resposta. Variam por país e setor e vêm da taxa da marca.", "Campagnes de marque ciblées et payées avec de meilleures récompenses par réponse. Elles varient selon le pays et le secteur et viennent des frais de la marque."],
    ["The tournament closes once enough votes are in, in the next few hours or even sooner. We will email you, or visit again in 2-3 hours to see the community result, how many Coins you earned and what extra bonus you got.", "Turnir se zatvara čim se skupi dovoljno glasova, za nekoliko sati ili čak ranije. Poslaćemo ti e-poštu, ili se vrati za 2-3 sata da vidiš rezultat zajednice, koliko si novčića zaradio/la i koji si dodatni bonus dobio/la.", "Das Turnier endet, sobald genug Stimmen da sind, in den nächsten Stunden oder noch früher. Wir mailen dir, oder schau in 2-3 Stunden wieder vorbei, um das Community-Ergebnis zu sehen, wie viele Münzen du verdient hast und welchen Extra-Bonus du bekommen hast.", "El torneo se cierra cuando hay suficientes votos, en unas horas o incluso antes. Te escribimos por correo, o vuelve en 2-3 horas para ver el resultado de la comunidad, cuántas monedas ganaste y qué bono extra obtuviste.", "O torneio fecha quando há votos suficientes, em algumas horas ou até antes. Enviamos um e-mail, ou volte em 2-3 horas para ver o resultado da comunidade, quantas moedas você ganhou e qual bônus extra recebeu.", "Le tournoi se termine dès qu'il y a assez de votes, dans quelques heures ou même avant. Nous t'écrivons, ou reviens dans 2-3 heures voir le résultat de la communauté, combien de pièces tu as gagnées et quel bonus en plus tu as obtenu."],
    ["to see the community result, how many Coins you earned and what extra bonus you got.", "da vidiš rezultat zajednice, koliko si novčića zaradio/la i koji si dodatni bonus dobio/la.", "um das Community-Ergebnis zu sehen, wie viele Münzen du verdient hast und welchen Extra-Bonus du bekommen hast.", "para ver el resultado de la comunidad, cuántas monedas ganaste y qué bono extra obtuviste.", "para ver o resultado da comunidade, quantas moedas você ganhou e qual bônus extra recebeu.", "pour voir le résultat de la communauté, combien de pièces tu as gagnées et quel bonus en plus tu as obtenu."],
    ["The tournament closes once enough votes are in, in the next few hours or even sooner. We will email you, or visit again in 2-3 hours", "Turnir se zatvara čim se skupi dovoljno glasova, za nekoliko sati ili čak ranije. Poslaćemo ti e-poštu, ili se vrati za 2-3 sata", "Das Turnier endet, sobald genug Stimmen da sind, in den nächsten Stunden oder noch früher. Wir mailen dir, oder schau in 2-3 Stunden wieder vorbei", "El torneo se cierra cuando hay suficientes votos, en unas horas o incluso antes. Te escribimos por correo, o vuelve en 2-3 horas", "O torneio fecha quando há votos suficientes, em algumas horas ou até antes. Enviamos um e-mail, ou volte em 2-3 horas", "Le tournoi se termine dès qu'il y a assez de votes, dans quelques heures ou même avant. Nous t'écrivons, ou reviens dans 2-3 heures"],
    ["Come back to see how many Coins you earned and what extra bonus you got. Some days a bonus spin can even double it.", "Vrati se da vidiš koliko si novčića zaradio/la i koji si dodatni bonus dobio/la. Nekih dana bonus spin može čak i da ga udvostruči.", "Komm zurück, um zu sehen, wie viele Münzen du verdient hast und welchen Extra-Bonus du bekommen hast. An manchen Tagen kann ein Bonus-Dreh ihn sogar verdoppeln.", "Vuelve para ver cuántas monedas ganaste y qué bono extra obtuviste. Algunos días un giro extra puede incluso duplicarlo.", "Volte para ver quantas moedas você ganhou e qual bônus extra recebeu. Em alguns dias um giro bônus pode até dobrá-lo.", "Reviens voir combien de pièces tu as gagnées et quel bonus en plus tu as obtenu. Certains jours, un tour bonus peut même le doubler."],
    ["Come back to see how many Coins you earned and what extra bonus you got.", "Vrati se da vidiš koliko si novčića zaradio/la i koji si dodatni bonus dobio/la.", "Komm zurück, um zu sehen, wie viele Münzen du verdient hast und welchen Extra-Bonus du bekommen hast.", "Vuelve para ver cuántas monedas ganaste y qué bono extra obtuviste.", "Volte para ver quantas moedas você ganhou e qual bônus extra recebeu.", "Reviens voir combien de pièces tu as gagnées et quel bonus en plus tu as obtenu."],
    ["Your tournament closes once enough votes are in, usually within 2-3 hours. Come back to see how many Coins you earned and what extra bonus you got.", "Tvoj turnir se zatvara čim se skupi dovoljno glasova, obično za 2-3 sata. Vrati se da vidiš koliko si novčića zaradio/la i koji si dodatni bonus dobio/la.", "Dein Turnier endet, sobald genug Stimmen da sind, meist innerhalb von 2-3 Stunden. Komm zurück, um zu sehen, wie viele Münzen du verdient hast und welchen Extra-Bonus du bekommen hast.", "Tu torneo se cierra cuando hay suficientes votos, normalmente en 2-3 horas. Vuelve para ver cuántas monedas ganaste y qué bono extra obtuviste.", "Seu torneio fecha quando há votos suficientes, normalmente em 2-3 horas. Volte para ver quantas moedas você ganhou e qual bônus extra recebeu.", "Ton tournoi se termine dès qu'il y a assez de votes, en général sous 2-3 heures. Reviens voir combien de pièces tu as gagnées et quel bonus en plus tu as obtenu."],
    ["+50 for your pick, plus a result bonus when you come back.", "+50 za tvoj izbor, plus bonus za rezultat kad se vratiš.", "+50 für deine Wahl, plus Ergebnisbonus, wenn du zurückkommst.", "+50 por tu elección, más un bono de resultado cuando vuelvas.", "+50 pela sua escolha, mais um bônus de resultado quando voltar.", "+50 pour ton choix, plus un bonus de résultat à ton retour."],
    ["+50 and more", "+50 i više", "+50 und mehr", "+50 y más", "+50 e mais", "+50 et plus"],
    ["+50 now, more later", "+50 odmah, još kasnije", "+50 sofort, mehr später", "+50 ahora, más después", "+50 agora, mais depois", "+50 maintenant, plus plus tard"],
    ["+50, more later", "+50, još kasnije", "+50, mehr später", "+50, más después", "+50, mais depois", "+50, plus plus tard"],
    ["Bonus spin!", "Bonus okretanje!", "Bonus-Dreh!", "¡Giro extra!", "Giro bônus!", "Tour bonus !"],
    ["Spin once for a chance to double your tournament bonus. You keep your Coins either way.", "Okreni jednom za šansu da udvostručiš turnirski bonus. Novčiće zadržavaš u svakom slučaju.", "Dreh einmal für die Chance, deinen Turnierbonus zu verdoppeln. Deine Münzen behältst du in jedem Fall.", "Gira una vez para tener la oportunidad de duplicar tu bono del torneo. Conservas tus monedas en cualquier caso.", "Gire uma vez para ter a chance de dobrar seu bônus do torneio. Você mantém suas moedas de qualquer jeito.", "Tourne une fois pour une chance de doubler ton bonus de tournoi. Tu gardes tes pièces dans tous les cas."],
    ["🎡 Spin to double", "🎡 Okreni da udvostručiš", "🎡 Zum Verdoppeln drehen", "🎡 Girar para duplicar", "🎡 Girar para dobrar", "🎡 Tourner pour doubler"],
    ["Bonus spin: doubled!", "Bonus okretanje: udvostručeno!", "Bonus-Dreh: verdoppelt!", "Giro extra: ¡duplicado!", "Giro bônus: dobrado!", "Tour bonus : doublé !"],
    ["Bonus spin: no double this time. Your Coins are safe!", "Bonus okretanje: ovog puta nema dupliranja. Tvoji novčići su sigurni!", "Bonus-Dreh: diesmal keine Verdopplung. Deine Münzen sind sicher!", "Giro extra: esta vez sin duplicar. ¡Tus monedas están a salvo!", "Giro bônus: desta vez sem dobrar. Suas moedas estão seguras!", "Tour bonus : pas de doublement cette fois. Tes pièces sont en sécurité !"],
    ["+50 now, +100 or +300 later", "+50 odmah, +100 ili +300 kasnije", "+50 sofort, +100 oder +300 später", "+50 ahora, +100 o +300 después", "+50 agora, +100 ou +300 depois", "+50 maintenant, +100 ou +300 plus tard"],
    ["+50, then +100 or +300 later", "+50, pa +100 ili +300 kasnije", "+50, dann +100 oder +300 später", "+50, luego +100 o +300 después", "+50, depois +100 ou +300", "+50, puis +100 ou +300 plus tard"],
    ["+50 for your pick, then +300 if it matches the community winner or +100 if not.", "+50 za tvoj izbor, pa +300 ako se poklopi sa pobednikom zajednice ili +100 ako ne.", "+50 für deine Wahl, dann +300, wenn sie dem Community-Gewinner entspricht, sonst +100.", "+50 por tu elección, luego +300 si coincide con el ganador de la comunidad o +100 si no.", "+50 pela sua escolha, depois +300 se coincidir com o vencedor da comunidade ou +100 se não.", "+50 pour ton choix, puis +300 s'il correspond au gagnant de la communauté ou +100 sinon."],
    ["+150 to +350", "+150 do +350", "+150 bis +350", "+150 a +350", "+150 a +350", "+150 à +350"],
    ["Your tournament closes once enough votes are in, usually within 2-3 hours. A pick that matches the community winner earns +300 Coins, any other pick +100.", "Tvoj turnir se zatvara čim se skupi dovoljno glasova, obično za 2-3 sata. Izbor koji se poklopi sa pobednikom zajednice donosi +300 novčića, svaki drugi +100.", "Dein Turnier endet, sobald genug Stimmen da sind, meist innerhalb von 2-3 Stunden. Eine Wahl, die dem Community-Gewinner entspricht, bringt +300 Münzen, jede andere +100.", "Tu torneo se cierra cuando hay suficientes votos, normalmente en 2-3 horas. Una elección que coincide con el ganador de la comunidad da +300 monedas, cualquier otra +100.", "Seu torneio fecha quando há votos suficientes, normalmente em 2-3 horas. Uma escolha que coincide com o vencedor da comunidade rende +300 moedas, qualquer outra +100.", "Ton tournoi se termine dès qu'il y a assez de votes, en général sous 2-3 heures. Un choix qui correspond au gagnant de la communauté rapporte +300 pièces, tout autre +100."],
    ["(+300 if your pick wins)", "(+300 ako tvoj izbor pobedi)", "(+300, wenn deine Wahl gewinnt)", "(+300 si tu elección gana)", "(+300 se sua escolha vencer)", "(+300 si ton choix gagne)"],
    ["Claim your bonus when you see the result: +300 Coins if your pick matches the community winner, +100 Coins if not.", "Preuzmi bonus kad vidiš rezultat: +300 novčića ako se tvoj izbor poklopi sa pobednikom zajednice, +100 novčića ako ne.", "Hol dir deinen Bonus, wenn du das Ergebnis siehst: +300 Münzen, wenn deine Wahl dem Community-Gewinner entspricht, sonst +100 Münzen.", "Reclama tu bono al ver el resultado: +300 monedas si tu elección coincide con el ganador de la comunidad, +100 si no.", "Resgate seu bônus ao ver o resultado: +300 moedas se sua escolha coincidir com o vencedor da comunidade, +100 se não.", "Récupère ton bonus en voyant le résultat : +300 pièces si ton choix correspond au gagnant de la communauté, +100 sinon."],
    ["Your pick matched the community winner!", "Tvoj izbor se poklopio sa pobednikom zajednice!", "Deine Wahl entsprach dem Community-Gewinner!", "¡Tu elección coincidió con el ganador de la comunidad!", "Sua escolha coincidiu com o vencedor da comunidade!", "Ton choix correspond au gagnant de la communauté !"],
    ["Not the winner this time. Thanks for voting!", "Ovog puta nije pobedio. Hvala što si glasao/la!", "Diesmal nicht der Gewinner. Danke fürs Abstimmen!", "Esta vez no ganó. ¡Gracias por votar!", "Desta vez não venceu. Obrigado por votar!", "Pas le gagnant cette fois. Merci d'avoir voté !"],
    ["Winning pick", "Pobednički izbor", "Gewinner-Wahl", "Elección ganadora", "Escolha vencedora", "Choix gagnant"],
    ["+50 for your pick, then +300 if it matches the community winner or +100 if not.", "+50 za tvoj izbor, pa +300 ako se poklopi sa pobednikom zajednice ili +100 ako ne.", "+50 für deine Wahl, dann +300, wenn sie dem Community-Gewinner entspricht, sonst +100.", "+50 por tu elección, luego +300 si coincide con el ganador de la comunidad o +100 si no.", "+50 pela sua escolha, depois +300 se coincidir com o vencedor da comunidade ou +100 se não.", "+50 pour ton choix, puis +300 s'il correspond au gagnant de la communauté ou +100 sinon."],
    ["Pick the finalist. Results unlock once enough votes are in, usually within 2-3 hours.", "Izaberi finalistu. Rezultati se otključavaju kad se skupi dovoljno glasova, obično za 2-3 sata.", "Wähle den Finalisten. Ergebnisse erscheinen, sobald genug Stimmen da sind, meist in 2-3 Stunden.", "Elige al finalista. Los resultados se desbloquean cuando hay suficientes votos, normalmente en 2-3 horas.", "Escolha o finalista. Os resultados saem quando há votos suficientes, normalmente em 2-3 horas.", "Choisis le finaliste. Les résultats se débloquent dès qu'il y a assez de votes, en général sous 2-3 heures."],
    ["+50 now, +150 later", "+50 odmah, +150 kasnije", "+50 sofort, +150 später", "+50 ahora, +150 después", "+50 agora, +150 depois", "+50 maintenant, +150 plus tard"],
    ["View your pick and result", "Vidi svoj izbor i rezultat", "Deine Wahl und das Ergebnis ansehen", "Ver tu elección y resultado", "Ver sua escolha e resultado", "Voir ton choix et le résultat"],
    ["Open tournament", "Otvori turnir", "Turnier öffnen", "Abrir torneo", "Abrir torneio", "Ouvrir le tournoi"],
    ["RESULT", "REZULTAT", "ERGEBNIS", "RESULTADO", "RESULTADO", "RÉSULTAT"],
    ["of community votes (simulated in this demo)", "glasova zajednice (simulirano u ovom demu)", "der Community-Stimmen (in diesem Demo simuliert)", "de los votos de la comunidad (simulado en esta demo)", "dos votos da comunidade (simulado nesta demo)", "des votes de la communauté (simulé dans cette démo)"],
    ["Check back in 2-3 hours", "Navrati se za 2-3 sata", "Schau in 2-3 Stunden wieder vorbei", "Vuelve en 2-3 horas", "Volte em 2-3 horas", "Reviens dans 2-3 heures"],
    ["The tournament closes once enough votes are in. We email you, or you visit again to see the result and claim your bonus.", "Turnir se zatvara čim se skupi dovoljno glasova. Šaljemo ti e-poštu, ili se vratiš da vidiš rezultat i preuzmeš bonus.", "Das Turnier endet, sobald genug Stimmen da sind. Wir mailen dir, oder du schaust wieder vorbei, um das Ergebnis zu sehen und deinen Bonus abzuholen.", "El torneo se cierra cuando hay suficientes votos. Te escribimos por correo, o vuelves a ver el resultado y reclamar tu bono.", "O torneio fecha quando há votos suficientes. Enviamos um e-mail, ou você volta para ver o resultado e resgatar seu bônus.", "Le tournoi se termine dès qu'il y a assez de votes. Nous t'écrivons, ou tu reviens voir le résultat et récupérer ton bonus."],
    ["Check back in a few hours to see your tournament result.", "Vrati se za nekoliko sati da vidiš rezultat turnira.", "Schau in ein paar Stunden wieder vorbei, um dein Turnierergebnis zu sehen.", "Vuelve en unas horas para ver el resultado de tu torneo.", "Volte em algumas horas para ver o resultado do torneio.", "Reviens dans quelques heures pour voir le résultat du tournoi."],
    ["🏆 Check back in a few hours.", "🏆 Navrati se za nekoliko sati.", "🏆 Schau in ein paar Stunden wieder vorbei.", "🏆 Vuelve en unas horas.", "🏆 Volte em algumas horas.", "🏆 Reviens dans quelques heures."],
    ["Your tournament closes once enough votes are in, usually within 2-3 hours. Everyone earns the same bonus.", "Tvoj turnir se zatvara čim se skupi dovoljno glasova, obično za 2-3 sata. Svi zarađuju isti bonus.", "Dein Turnier endet, sobald genug Stimmen da sind, meist innerhalb von 2-3 Stunden. Alle erhalten denselben Bonus.", "Tu torneo se cierra cuando hay suficientes votos, normalmente en 2-3 horas. Todos ganan el mismo bono.", "Seu torneio fecha quando há votos suficientes, normalmente em 2-3 horas. Todos ganham o mesmo bônus.", "Ton tournoi se termine dès qu'il y a assez de votes, en général sous 2-3 heures. Tout le monde gagne le même bonus."],
    ["The tournament closes once enough votes are in, in the next few hours or even sooner. We will email you, or visit again in 2-3 hours to see the community result and claim", "Turnir se zatvara čim se skupi dovoljno glasova, za nekoliko sati ili čak ranije. Poslaćemo ti e-poštu, ili se vrati za 2-3 sata da vidiš rezultat zajednice i preuzmeš", "Das Turnier endet, sobald genug Stimmen da sind, in den nächsten Stunden oder noch früher. Wir mailen dir, oder schau in 2-3 Stunden wieder vorbei, um das Community-Ergebnis zu sehen und abzuholen:", "El torneo se cierra cuando hay suficientes votos, en unas horas o incluso antes. Te escribimos por correo, o vuelve en 2-3 horas para ver el resultado de la comunidad y reclamar", "O torneio fecha quando há votos suficientes, em algumas horas ou até antes. Enviamos um e-mail, ou volte em 2-3 horas para ver o resultado da comunidade e resgatar", "Le tournoi se termine dès qu'il y a assez de votes, dans quelques heures ou même avant. Nous t'écrivons, ou reviens dans 2-3 heures voir le résultat de la communauté et récupérer"],
    ["⏭️ Demo: Close the round", "⏭️ Demo: zatvori rundu", "⏭️ Demo: Runde beenden", "⏭️ Demo: cerrar la ronda", "⏭️ Demo: encerrar a rodada", "⏭️ Démo : clore la manche"],
    ["Results stay hidden until the round closes, so everyone votes on their own taste.", "Rezultati ostaju skriveni dok se runda ne zatvori, pa svako glasa po sopstvenom ukusu.", "Ergebnisse bleiben verborgen, bis die Runde endet, damit jeder nach eigenem Geschmack abstimmt.", "Los resultados se ocultan hasta que cierra la ronda, así cada uno vota según su gusto.", "Os resultados ficam ocultos até a rodada fechar, para cada um votar pelo próprio gosto.", "Les résultats restent cachés jusqu'à la fin de la manche, pour que chacun vote selon ses goûts."],
    ["Pick the finalist. Check back in 2-3 hours to see if the community agreed.", "Izaberi finalistu. Vrati se za 2-3 sata da vidiš da li se zajednica složila.", "Wähle den Finalisten. Schau in 2-3 Stunden wieder vorbei, um zu sehen, ob die Community zugestimmt hat.", "Elige al finalista. Vuelve en 2-3 horas para ver si la comunidad estuvo de acuerdo.", "Escolha o finalista. Volte em 2-3 horas para ver se a comunidade concordou.", "Choisis le finaliste. Reviens dans 2-3 heures voir si la communauté était d'accord."],
    ["Check back in 2-3 hours. The round closes once enough votes are in, and we email you as soon as results unlock.", "Vrati se za 2-3 sata. Runda se zatvara čim se skupi dovoljno glasova, a mi ti šaljemo e-poštu čim se rezultati otključaju.", "Schau in 2-3 Stunden wieder vorbei. Die Runde endet, sobald genug Stimmen da sind, und wir mailen dir, sobald die Ergebnisse da sind.", "Vuelve en 2-3 horas. La ronda cierra cuando hay suficientes votos y te escribimos en cuanto se desbloqueen los resultados.", "Volte em 2-3 horas. A rodada fecha quando há votos suficientes e enviamos um e-mail assim que os resultados saírem.", "Reviens dans 2-3 heures. La manche se termine dès qu'il y a assez de votes, et nous t'écrivons dès que les résultats sont là."],
    ["Depending on which industries request tests, some days have 2 or 3 tournaments. Check this tab for the latest round.", "U zavisnosti od toga koje industrije traže testove, nekih dana ima 2 ili 3 turnira. Proveri ovaj tab za najnoviju rundu.", "Je nachdem, welche Branchen Tests anfragen, gibt es an manchen Tagen 2 oder 3 Turniere. Schau hier nach der neuesten Runde.", "Según las industrias que pidan pruebas, algunos días hay 2 o 3 torneos. Revisa esta pestaña para la última ronda.", "Dependendo de quais setores pedem testes, alguns dias têm 2 ou 3 torneios. Veja esta aba para a rodada mais recente.", "Selon les secteurs qui demandent des tests, certains jours comptent 2 ou 3 tournois. Consulte cet onglet pour la dernière manche."],
    ["+50, and +150 later", "+50, i +150 kasnije", "+50 und +150 später", "+50 y +150 después", "+50 e +150 depois", "+50, et +150 plus tard"],
    ["The tournament closes once enough votes are in, usually within a few hours. We email you, or you visit again in 2-3 hours to see the result and claim your bonus Coins.", "Turnir se zatvara čim se skupi dovoljno glasova, obično za nekoliko sati. Šaljemo ti e-poštu, ili se vratiš za 2-3 sata da vidiš rezultat i preuzmeš bonus novčiće.", "Das Turnier endet, sobald genug Stimmen da sind, meist in wenigen Stunden. Wir mailen dir, oder du schaust in 2-3 Stunden wieder vorbei, um das Ergebnis zu sehen und deine Bonus-Münzen abzuholen.", "El torneo se cierra cuando hay suficientes votos, normalmente en unas horas. Te escribimos por correo, o vuelves en 2-3 horas para ver el resultado y reclamar tus monedas de bono.", "O torneio fecha quando há votos suficientes, normalmente em algumas horas. Enviamos um e-mail, ou você volta em 2-3 horas para ver o resultado e resgatar suas moedas de bônus.", "Le tournoi se termine dès qu'il y a assez de votes, en général en quelques heures. Nous t'écrivons, ou tu reviens dans 2-3 heures voir le résultat et récupérer tes pièces bonus."],
    ["Welcome to BrandPulse,", "Dobrodošao/la u BrandPulse,", "Willkommen bei BrandPulse,", "Te damos la bienvenida a BrandPulse,", "Bem-vindo ao BrandPulse,", "Bienvenue sur BrandPulse,"],
    ["Here is how to start earning in 3 quick steps:", "Evo kako da počneš da zarađuješ u 3 brza koraka:", "So startest du in 3 schnellen Schritten:", "Así empiezas a ganar en 3 pasos rápidos:", "Veja como começar a ganhar em 3 passos rápidos:", "Voici comment commencer à gagner en 3 étapes rapides :"],
    ["Complete your Daily Tasks & Tournament", "Završi dnevne zadatke i turnir", "Erledige Tagesaufgaben & Turnier", "Completa tus tareas diarias y el torneo", "Conclua suas tarefas diárias e o torneio", "Termine tes tâches du jour et le tournoi"],
    ["Finish your 4 daily tasks and pick your finalist in the Brand Tournament. It takes about 2 minutes, with zero screen-outs.", "Završi 4 dnevna zadatka i izaberi finalistu u turniru brendova. Treba ti oko 2 minuta, bez ikakvog isključivanja.", "Erledige deine 4 Tagesaufgaben und wähle deinen Finalisten im Marken-Turnier. Es dauert etwa 2 Minuten, ganz ohne Ausschlüsse.", "Completa tus 4 tareas diarias y elige a tu finalista en el torneo de marcas. Lleva unos 2 minutos, sin descartes.", "Conclua suas 4 tarefas diárias e escolha seu finalista no torneio de marcas. Leva cerca de 2 minutos, sem desqualificações.", "Termine tes 4 tâches du jour et choisis ton finaliste dans le tournoi de marques. Cela prend environ 2 minutes, sans aucune exclusion."],
    ["Come back for your result", "Vrati se po svoj rezultat", "Komm für dein Ergebnis zurück", "Vuelve por tu resultado", "Volte para ver seu resultado", "Reviens pour ton résultat"],
    ["Tomorrow you see the community result of your tournament pick and can claim your bonus Coins.", "Sutra vidiš rezultat zajednice za svoj izbor u turniru i možeš da preuzmeš bonus novčiće.", "Morgen siehst du das Community-Ergebnis deiner Turnierwahl und kannst deine Bonus-Münzen abholen.", "Mañana verás el resultado de la comunidad de tu elección y podrás reclamar tus monedas de bono.", "Amanhã você vê o resultado da comunidade da sua escolha e pode resgatar suas moedas de bônus.", "Demain tu vois le résultat de la communauté pour ton choix et peux récupérer tes pièces bonus."],
    ["Level up for better payouts", "Napreduj za bolje isplate", "Steige auf für bessere Auszahlungen", "Sube de nivel para mejores pagos", "Suba de nível para melhores pagamentos", "Monte de niveau pour de meilleurs paiements"],
    ["Vote honestly and accurately to build trust. As a Trusted Reviewer (Senior) you unlock the $10 payout and Surveys and more paid invites, which are not daily and not guaranteed. Elite is for our top researchers.", "Prođi provere pažnje i čuvaj dnevni niz da dostigneš Senior: isplate od $10 i prioritetni testovi brendova. Elite dodaje isplate od $5 i VIP 24h.", "Bestehe die Aufmerksamkeitsprüfungen und halte deine Serie, um Senior zu erreichen: $10-Auszahlungen und bevorzugte Markentests. Elite bringt $5-Auszahlungen und VIP 24 Std.", "Supera los controles de atención y mantén tu racha diaria para llegar a Senior: pagos de $10 y pruebas de marca prioritarias. Elite añade pagos de $5 y VIP 24 h.", "Passe nas verificações de atenção e mantenha a sequência diária para chegar a Senior: pagamentos de $10 e testes de marca prioritários. Elite traz pagamentos de $5 e VIP 24h.", "Réussis les contrôles d'attention et garde ta série quotidienne pour atteindre Senior : paiements de 10 $ et tests de marque prioritaires. Elite ajoute des paiements de 5 $ et VIP 24 h."],
    ["Start Daily Tasks & Tournament →", "Počni dnevne zadatke i turnir →", "Tagesaufgaben & Turnier starten →", "Empezar tareas diarias y torneo →", "Começar tarefas diárias e torneio →", "Commencer tâches du jour et tournoi →"],
    ["Fair Play Promise", "Obećanje fer igre", "Fair-Play-Versprechen", "Promesa de juego limpio", "Promessa de jogo limpo", "Promesse de fair-play"],
    ["Earn our trust with honest, attentive votes, and we reward you with better payout options and higher-paying brand tests.", "Zaradi naše poverenje iskrenim i pažljivim glasovima, a mi te nagrađujemo boljim opcijama isplate i bolje plaćenim testovima brendova.", "Verdiene unser Vertrauen mit ehrlichen, aufmerksamen Stimmen, und wir belohnen dich mit besseren Auszahlungsoptionen und besser bezahlten Markentests.", "Gánate nuestra confianza con votos honestos y atentos, y te recompensamos con mejores opciones de pago y pruebas de marca mejor pagadas.", "Ganhe nossa confiança com votos honestos e atentos, e nós recompensamos você com melhores opções de pagamento e testes de marca mais bem pagos.", "Gagne notre confiance avec des votes honnêtes et attentifs, et nous te récompensons avec de meilleures options de paiement et des tests de marque mieux payés."],
    ["Start here", "Počni ovde", "Hier starten", "Empieza aquí", "Comece aqui", "Commence ici"],
    ["Weekly Prize Draw", "Nedeljna nagrada od $500", "Wöchentliche $500-Verlosung", "Sorteo semanal de $500", "Sorteio semanal de $500", "Tirage hebdo de 500 $"],
    ["Daily spin wheel", "Dnevni točak sreće", "Tägliches Glücksrad", "Ruleta diaria", "Roleta diária", "Roue quotidienne"],
    ["All 4 daily tasks and the tournament", "Sva 4 dnevna zadatka i turnir", "Alle 4 Tagesaufgaben und das Turnier", "Las 4 tareas diarias y el torneo", "As 4 tarefas diárias e o torneio", "Les 4 tâches du jour et le tournoi"],
    ["No cash-out yet. Level up to unlock it.", "Još nema isplate. Podigni nivo da je otključaš.", "Noch keine Auszahlung. Steige auf, um sie freizuschalten.", "Aún sin cobro. Sube de nivel para desbloquearlo.", "Ainda sem saque. Suba de nível para liberar.", "Pas encore de retrait. Monte de niveau pour le débloquer."],
    ["$10 payout at 20,000 Coins", "Isplata od $10 za 20.000 novčića", "$10-Auszahlung bei 20.000 Münzen", "Pago de $10 con 20.000 monedas", "Pagamento de $10 com 20.000 moedas", "Paiement de 10 $ à 50 000 pièces"],
    ["PayPal, Virtual Visa or eGift", "PayPal, virtuelna Visa ili poklon kod", "PayPal, Virtual Visa oder eGift", "PayPal, Visa virtual o eGift", "PayPal, Visa virtual ou eGift", "PayPal, Visa virtuelle ou eGift"],
    ["Priority invites to new brand tests", "Prioritetni pozivi na nove testove brendova", "Bevorzugte Einladungen zu neuen Markentests", "Invitaciones prioritarias a nuevas pruebas de marca", "Convites prioritários para novos testes de marca", "Invitations prioritaires aux nouveaux tests de marque"],
    ["Needs 10,000 XP and a 3-day best streak", "Potrebno 10.000 XP i najbolji niz od 3 dana", "Benötigt 10.000 XP und eine beste Serie von 3 Tagen", "Requiere 10.000 XP y una mejor racha de 3 días", "Exige 10.000 XP e melhor sequência de 3 dias", "Requiert 5 000 XP et une meilleure série de 3 jours"],
    ["$5 payout at 10,000 Coins", "Isplata od $5 za 10.000 novčića", "$5-Auszahlung bei 10.000 Münzen", "Pago de $5 con 10.000 monedas", "Pagamento de $5 com 10.000 moedas", "Paiement de 5 $ à 25 000 pièces"],
    ["VIP priority 24h payout", "VIP prioritetna isplata za 24h", "VIP-Priorität: Auszahlung in 24 Std.", "Pago VIP prioritario en 24 h", "Pagamento VIP prioritário em 24h", "Paiement VIP prioritaire en 24 h"],
    ["1.2x Coins on every vote", "1.2x novčića na svaki glas", "1,2x Münzen pro Stimme", "1,2x monedas en cada voto", "1,2x moedas em cada voto", "1,2x pièces à chaque vote"],
    ["First access to paid brand tests", "Prvi pristup plaćenim testovima brendova", "Erster Zugang zu bezahlten Markentests", "Primer acceso a pruebas de marca pagadas", "Primeiro acesso a testes de marca pagos", "Premier accès aux tests de marque payés"],
    ["Needs 25,000 XP and a 7-day best streak", "Potrebno 25.000 XP i najbolji niz od 7 dana", "Benötigt 25.000 XP und eine beste Serie von 7 Tagen", "Requiere 25.000 XP y una mejor racha de 7 días", "Exige 25.000 XP e melhor sequência de 7 dias", "Requiert 25 000 XP et une meilleure série de 7 jours"],
    ["Our Fair Play Philosophy", "Naša filozofija fer igre", "Unsere Fair-Play-Philosophie", "Nuestra filosofía de juego limpio", "Nossa filosofia de jogo limpo", "Notre philosophie du fair-play"],
    ["We do not promise fast money. We reward attention and trust, and the more reliable you are, the better your terms get.", "Ne obećavamo brzu zaradu. Nagrađujemo pažnju i poverenje, a što si pouzdaniji, to su ti uslovi bolji.", "Wir versprechen kein schnelles Geld. Wir belohnen Aufmerksamkeit und Vertrauen, und je verlässlicher du bist, desto besser werden deine Konditionen.", "No prometemos dinero rápido. Recompensamos la atención y la confianza, y cuanto más fiable seas, mejores serán tus condiciones.", "Não prometemos dinheiro rápido. Recompensamos atenção e confiança, e quanto mais confiável você for, melhores serão suas condições.", "Nous ne promettons pas d'argent facile. Nous récompensons l'attention et la confiance, et plus tu es fiable, meilleures sont tes conditions."],
    ["Trust goes both ways", "Poverenje ide u oba smera", "Vertrauen gilt in beide Richtungen", "La confianza va en ambos sentidos", "A confiança vale nos dois sentidos", "La confiance va dans les deux sens"],
    ["Honest, attentive votes make results useful for brands. In return, reliable reviewers move up from Junior to Senior and Elite.", "Iskreni i pažljivi glasovi čine rezultate korisnim za brendove. Zauzvrat, pouzdani ocenjivači napreduju od Juniora do Seniora i Elitea.", "Ehrliche, aufmerksame Stimmen machen Ergebnisse für Marken nützlich. Dafür steigen verlässliche Tester von Junior zu Senior und Elite auf.", "Los votos honestos y atentos hacen útiles los resultados para las marcas. A cambio, los revisores fiables suben de Junior a Senior y Elite.", "Votos honestos e atentos tornam os resultados úteis para as marcas. Em troca, avaliadores confiáveis sobem de Junior para Senior e Elite.", "Des votes honnêtes et attentifs rendent les résultats utiles aux marques. En retour, les testeurs fiables passent de Junior à Senior puis Elite."],
    ["Better terms as you grow", "Bolji uslovi kako napreduješ", "Bessere Konditionen mit dem Aufstieg", "Mejores condiciones al crecer", "Melhores condições conforme você cresce", "De meilleures conditions en progressant"],
    ["Higher levels unlock more payout methods, a lower cash-out amount and priority access to paid brand tests.", "Viši nivoi otključavaju isplate, manji iznos za isplatu i prioritetan pristup plaćenim testovima brendova.", "Höhere Stufen schalten Auszahlungen, einen niedrigeren Auszahlungsbetrag und bevorzugten Zugang zu bezahlten Markentests frei.", "Los niveles altos desbloquean pagos, un cobro mínimo menor y acceso prioritario a pruebas de marca pagadas.", "Níveis mais altos liberam pagamentos, um valor de saque menor e acesso prioritário a testes de marca pagos.", "Les niveaux supérieurs débloquent les paiements, un retrait minimum plus bas et un accès prioritaire aux tests de marque payés."],
    ["No shortcuts", "Bez prečica", "Keine Abkürzungen", "Sin atajos", "Sem atalhos", "Pas de raccourcis"],
    ["Attention checks and one account per person keep rewards fair. Random tapping earns nothing.", "Provere pažnje i jedan nalog po osobi održavaju nagrade fer. Nasumično klikanje ne donosi ništa.", "Aufmerksamkeitsprüfungen und ein Konto pro Person halten Prämien fair. Wahlloses Tippen bringt nichts.", "Los controles de atención y una cuenta por persona mantienen las recompensas justas. Pulsar al azar no da nada.", "Verificações de atenção e uma conta por pessoa mantêm as recompensas justas. Toques aleatórios não rendem nada.", "Les contrôles d'attention et un compte par personne gardent les récompenses équitables. Cliquer au hasard ne rapporte rien."],
    ["Keep your votes honest and accurate to build trust: Surveys, more paid invites and more payout options.", "Glasaj iskreno i pažljivo da napreduješ: više opcija isplate i bolje plaćeni testovi brendova.", "Stimme ehrlich und aufmerksam ab, um aufzusteigen: mehr Auszahlungsoptionen und besser bezahlte Markentests.", "Vota con honestidad y atención para subir de nivel: más opciones de pago y pruebas de marca mejor pagadas.", "Vote com honestidade e atenção para subir de nível: mais opções de pagamento e testes de marca mais bem pagos.", "Vote honnêtement et avec attention pour monter de niveau : plus d'options de paiement et des tests de marque mieux payés."],
    ["See all tier perks →", "Vidi sve pogodnosti nivoa →", "Alle Stufenvorteile ansehen →", "Ver todas las ventajas →", "Ver todas as vantagens →", "Voir tous les avantages →"],
    ["Done today ✓", "Završeno danas ✓", "Heute erledigt ✓", "Hecho hoy ✓", "Concluído hoje ✓", "Terminé aujourd'hui ✓"],
    ["Vote again (no Coins)", "Glasaj ponovo (bez novčića)", "Nochmal abstimmen (keine Münzen)", "Votar de nuevo (sin monedas)", "Votar de novo (sem moedas)", "Revoter (sans pièces)"],
    ["✅ Vote saved. Brands see the combined result of all voters, never yours alone.", "✅ Glas je sačuvan. Brendovi vide zbirni rezultat svih glasača, nikad samo tvoj.", "✅ Stimme gespeichert. Marken sehen das Gesamtergebnis aller Abstimmenden, nie nur deins.", "✅ Voto guardado. Las marcas ven el resultado combinado de todos, nunca solo el tuyo.", "✅ Voto salvo. As marcas veem o resultado combinado de todos, nunca só o seu.", "✅ Vote enregistré. Les marques voient le résultat combiné de tous les votants, jamais le tien seul."],
    ["Pick the logo, product photo, game icon, business name, display ad or YouTube thumbnail you like best, for real e-commerce, gaming and business brands. Join live brand tournaments, get notified when each round wraps up, and cash out via PayPal, Virtual Visa, or gift cards. No screen-outs, ever.", "Glasaj za logotipe, ikonice igara, reklamne kreative i digitalne dizajne iz sveta igara, zabave, e-trgovine i tehnoloških brendova. Učestvuj u brend turnirima uživo tokom dana, dobij obaveštenje mejlom ili notifikacijom čim se svaka runda završi, i isplati se preko PayPal-a, virtuelne Visa kartice ili poklon kartica. Bez izbacivanja iz anketa, nikad.", "Stimme über Logos, Spiele-Icons, Werbemotive und digitale Designs von Gaming-, Entertainment-, E-Commerce- und Tech-Marken ab. Nimm tagsüber an Live-Markenturnieren teil, werde per E-Mail oder Benachrichtigung informiert, sobald jede Runde endet, und lass dir das Geld per PayPal, virtueller Visa oder Geschenkkarten auszahlen. Keine Ausschlüsse, niemals.", "Vota por logotipos, iconos de juegos, creatividades publicitarias y diseños digitales de marcas de videojuegos, entretenimiento, comercio electrónico y tecnología. Participa en torneos de marcas en vivo durante el día, recibe un aviso por correo o alerta en cuanto termine cada ronda y cobra con PayPal, Visa virtual o tarjetas regalo. Sin descartes, nunca.", "Vote em logotipos, ícones de jogos, criativos de anúncios e designs digitais de marcas de games, entretenimento, e-commerce e tecnologia. Participe de torneios de marcas ao vivo ao longo do dia, receba aviso por e-mail ou alerta assim que cada rodada terminar e saque via PayPal, Visa virtual ou cartões-presente. Sem desqualificações, nunca.", "Vote pour des logos, des icônes de jeux, des créations publicitaires et des designs numériques de marques de jeux, de divertissement, d'e-commerce et de tech. Participe à des tournois de marques en direct tout au long de la journée, sois prévenu par e-mail ou par alerte dès la fin de chaque manche, et encaisse via PayPal, Visa virtuelle ou cartes cadeaux. Aucune exclusion, jamais."],
    ["Vote & Earn Free", "Glasaj i zarađuj besplatno", "Abstimmen & gratis verdienen", "Vota y gana gratis", "Vote e ganhe grátis", "Vote et gagne gratuitement"],
    ["5-SECOND VOTES · DAILY TOURNAMENTS · EARN REAL REWARDS", "5-SEKUNDNI GLASOVI · DNEVNI TURNIRI · ZARADI PRAVE NAGRADE", "5-SEKUNDEN-VOTES · TÄGLICHE TURNIERE · VERDIENE ECHTE PRÄMIEN", "VOTOS DE 5 SEGUNDOS · TORNEOS DIARIOS · GANA RECOMPENSAS REALES", "VOTOS DE 5 SEGUNDOS · TORNEIOS DIÁRIOS · GANHE RECOMPENSAS REAIS", "VOTES EN 5 SECONDES · TOURNOIS QUOTIDIENS · GAGNE DE VRAIES RÉCOMPENSES"],
    ["Vote on logos, names and slogans, pick the daily tournament finalist and come back tomorrow to see if you won. Earn Coins every day and cash out via PayPal, Virtual Visa or gift cards. No screen-outs, ever.", "Glasaj o logoima, nazivima i sloganima, izaberi finalistu dnevnog turnira i vrati se sutra da vidiš da li si pobedio/la. Zarađuj novčiće svaki dan i isplati se preko PayPal-a, virtuelne Vise ili poklon kartica. Bez isključivanja, nikad.", "Stimme über Logos, Namen und Slogans ab, wähle den Finalisten des Tagesturniers und schau morgen, ob du gewonnen hast. Verdiene jeden Tag Münzen und lass dir per PayPal, Virtual Visa oder Geschenkkarte auszahlen. Keine Ausschlüsse, nie.", "Vota logotipos, nombres y eslóganes, elige al finalista del torneo diario y vuelve mañana para ver si ganaste. Gana monedas cada día y cobra por PayPal, Visa virtual o tarjetas regalo. Sin descartes, nunca.", "Vote em logotipos, nomes e slogans, escolha o finalista do torneio diário e volte amanhã para ver se ganhou. Ganhe moedas todo dia e receba por PayPal, Visa virtual ou vales-presente. Sem desqualificações, nunca.", "Vote pour des logos, noms et slogans, choisis le finaliste du tournoi quotidien et reviens demain voir si tu as gagné. Gagne des pièces chaque jour et encaisse via PayPal, Visa virtuelle ou cartes cadeaux. Aucune exclusion, jamais."],
    ["Start Earning Free", "Počni da zarađuješ besplatno", "Gratis verdienen starten", "Empieza a ganar gratis", "Comece a ganhar grátis", "Commence à gagner gratuitement"],
    ["Finish", "Završi", "Fertig", "Terminar", "Concluir", "Terminer"],
    ["All votes in!", "Svi glasovi predati!", "Alle Stimmen abgegeben!", "¡Todos los votos enviados!", "Todos os votos enviados!", "Tous les votes sont faits !"],
    ["for this task.", "za ovaj zadatak.", "für diese Aufgabe.", "por esta tarea.", "por esta tarefa.", "pour cette tâche."],
    ["{#} pairs: logo, ad banner, packaging and app icon", "{#} para: logo, reklamni baner, ambalaža i ikonica aplikacije", "{#} Paare: Logo, Werbebanner, Verpackung und App-Icon", "{#} pares: logotipo, banner publicitario, envase e icono de app", "{#} pares: logotipo, banner de anúncio, embalagem e ícone de app", "{#} paires : logo, bannière pub, emballage et icône d'appli"],
    ["Which logo feels more trustworthy for a fintech brand?", "Koji logo deluje pouzdanije za fintech brend?", "Welches Logo wirkt für eine Fintech-Marke vertrauenswürdiger?", "¿Qué logotipo transmite más confianza para una marca fintech?", "Qual logotipo parece mais confiável para uma marca fintech?", "Quel logo inspire le plus confiance pour une marque fintech ?"],
    ["Which social media ad would make you click?", "Koja reklama sa društvenih mreža bi te navela da klikneš?", "Bei welcher Social-Media-Anzeige würdest du klicken?", "¿Qué anuncio de redes sociales te haría hacer clic?", "Qual anúncio de rede social faria você clicar?", "Quelle pub de réseau social te ferait cliquer ?"],
    ["Which pouch design looks more premium?", "Koji dizajn kesice deluje premijumnije?", "Welches Beutel-Design wirkt hochwertiger?", "¿Qué diseño de bolsa parece más premium?", "Qual design de embalagem parece mais premium?", "Quel design de sachet semble le plus premium ?"],
    ["vote on logos, names and slogans, join a daily brand tournament and earn Coins for honest feedback.", "glasaju o logoima, nazivima i sloganima, učestvuju u dnevnom turniru brendova i zarađuju novčiće za iskrene povratne informacije.", "stimmen über Logos, Namen und Slogans ab, nehmen am täglichen Marken-Turnier teil und verdienen Münzen für ehrliches Feedback.", "votan logotipos, nombres y eslóganes, participan en el torneo diario de marcas y ganan monedas por opiniones honestas.", "votam em logotipos, nomes e slogans, participam do torneio diário de marcas e ganham moedas por feedback honesto.", "votent sur des logos, noms et slogans, participent au tournoi de marques quotidien et gagnent des pièces pour des avis honnêtes."],
    ["launch a quick test, pick a market and receive a clear winner within minutes.", "pokreću brz test, biraju tržište i za nekoliko minuta dobijaju jasnog pobednika.", "starten einen schnellen Test, wählen einen Markt und erhalten innerhalb von Minuten einen klaren Gewinner.", "lanzan una prueba rápida, eligen un mercado y reciben un ganador claro en minutos.", "lançam um teste rápido, escolhem um mercado e recebem um vencedor claro em minutos.", "lancent un test rapide, choisissent un marché et reçoivent un gagnant clair en quelques minutes."],
    ["fund the rewards. That is the whole business model.", "finansiraju nagrade. To je ceo poslovni model.", "finanzieren die Prämien. Das ist das ganze Geschäftsmodell.", "financian las recompensas. Ese es todo el modelo de negocio.", "financiam as recompensas. Esse é todo o modelo de negócio.", "financent les récompenses. C'est tout le modèle économique."],
    ["$10 cash-out", "Isplata od $10", "$10-Auszahlung", "Cobro de $10", "Saque de $10", "Retrait de 10 $"],
    ["VIP priority", "VIP prioritet", "VIP-Priorität", "Prioridad VIP", "Prioridade VIP", "Priorité VIP"],
    ["Real people choose in 5 seconds", "Pravi ljudi biraju za 5 sekundi", "Echte Menschen entscheiden in 5 Sekunden", "Personas reales eligen en 5 segundos", "Pessoas reais escolhem em 5 segundos", "De vraies personnes choisissent en 5 secondes"],
    ["Earn rewards online. It is easy with BrandPulse.", "Zarađuj nagrade online. Lako je uz BrandPulse.", "Verdiene online Prämien. Mit BrandPulse ist es einfach.", "Gana recompensas online. Es fácil con BrandPulse.", "Ganhe recompensas online. É fácil com o BrandPulse.", "Gagne des récompenses en ligne. C'est facile avec BrandPulse."],
    ["Giving your opinion should not take 20 minutes. With BrandPulse you compare two logos, names or slogans and tap the one you prefer. It takes about five seconds.", "Davanje mišljenja ne treba da traje 20 minuta. Uz BrandPulse upoređuješ dva logoa, naziva ili slogana i dodirneš onaj koji ti se više sviđa. Traje oko pet sekundi.", "Seine Meinung zu sagen sollte keine 20 Minuten dauern. Mit BrandPulse vergleichst du zwei Logos, Namen oder Slogans und tippst auf deinen Favoriten. Das dauert etwa fünf Sekunden.", "Dar tu opinión no debería llevar 20 minutos. Con BrandPulse comparas dos logotipos, nombres o eslóganes y tocas el que prefieres. Lleva unos cinco segundos.", "Dar sua opinião não deveria levar 20 minutos. Com o BrandPulse você compara dois logotipos, nomes ou slogans e toca no que preferir. Leva cerca de cinco segundos.", "Donner son avis ne devrait pas prendre 20 minutes. Avec BrandPulse, tu compares deux logos, noms ou slogans et touches celui que tu préfères. Cela prend environ cinq secondes."],
    ["Every honest vote earns Coins. Finish your 4 daily tasks, pick the daily tournament finalist and watch your streak grow.", "Svaki iskren glas donosi novčiće. Završi 4 dnevna zadatka, izaberi finalistu dnevnog turnira i gledaj kako ti raste niz.", "Jede ehrliche Stimme bringt Münzen. Erledige deine 4 Tagesaufgaben, wähle den Finalisten des Tagesturniers und sieh deine Serie wachsen.", "Cada voto honesto da monedas. Completa tus 4 tareas diarias, elige al finalista del torneo diario y mira crecer tu racha.", "Cada voto honesto rende moedas. Conclua suas 4 tarefas diárias, escolha o finalista do torneio diário e veja sua sequência crescer.", "Chaque vote honnête rapporte des pièces. Termine tes 4 tâches du jour, choisis le finaliste du tournoi quotidien et regarde ta série grandir."],
    ["Companies use your answers to choose better brands and products. That means your answers make a difference.", "Kompanije koriste tvoje odgovore da biraju bolje brendove i proizvode. To znači da tvoji odgovori prave razliku.", "Unternehmen nutzen deine Antworten, um bessere Marken und Produkte zu wählen. Deine Antworten machen also einen Unterschied.", "Las empresas usan tus respuestas para elegir mejores marcas y productos. Tus respuestas marcan la diferencia.", "As empresas usam suas respostas para escolher marcas e produtos melhores. Suas respostas fazem a diferença.", "Les entreprises utilisent tes réponses pour choisir de meilleures marques et produits. Tes réponses font la différence."],
    ["Sign up with your main email address. We use it to confirm your account and to send your reward.", "Registruj se sa svojom glavnom e-mail adresom. Koristimo je da potvrdimo nalog i pošaljemo tvoju nagradu.", "Melde dich mit deiner Haupt-E-Mail-Adresse an. Wir nutzen sie zur Kontobestätigung und zum Versand deiner Prämie.", "Regístrate con tu correo principal. Lo usamos para confirmar tu cuenta y enviarte tu recompensa.", "Cadastre-se com seu e-mail principal. Usamos para confirmar sua conta e enviar sua recompensa.", "Inscris-toi avec ton adresse e-mail principale. Nous l'utilisons pour confirmer ton compte et envoyer ta récompense."],
    ["Getting paid is easy", "Isplata je laka", "Auszahlung ist einfach", "Cobrar es fácil", "Receber é fácil", "Être payé, c'est facile"],
    ["Understand the payout options", "Upoznaj opcije isplate", "Verstehe die Auszahlungsoptionen", "Conoce las opciones de pago", "Conheça as opções de pagamento", "Découvre les options de paiement"],
    ["Virtual Visa", "Virtuelna Visa", "Virtuelle Visa", "Visa virtual", "Visa virtual", "Visa virtuelle"],
    ["eGift cards", "Poklon kodovi", "eGift-Karten", "Tarjetas regalo", "Vales-presente", "Cartes cadeaux"],
    ["PayPal is perfect if you prefer cash. Reach Senior level, collect 20,000 Coins and we send your reward straight to your PayPal email.", "PayPal je savršen ako voliš gotovinu. Dostigni nivo Senior, skupi 20.000 novčića i nagradu šaljemo direktno na tvoj PayPal e-mail.", "PayPal ist ideal, wenn du Bargeld bevorzugst. Erreiche die Senior-Stufe, sammle 20.000 Münzen und wir senden deine Prämie direkt an deine PayPal-E-Mail.", "PayPal es perfecto si prefieres efectivo. Alcanza el nivel Senior, reúne 20.000 monedas y enviamos tu recompensa directo a tu correo de PayPal.", "O PayPal é perfeito se você prefere dinheiro. Chegue ao nível Senior, junte 20.000 moedas e enviamos sua recompensa direto para o seu e-mail do PayPal.", "PayPal est parfait si tu préfères l'argent. Atteins le niveau Senior, cumule 50 000 pièces et nous envoyons ta récompense directement à ton e-mail PayPal."],
    ["A prepaid virtual Visa works on Temu, Amazon and most online stores around the world. It arrives by email.", "Prepaid virtuelna Visa radi na Temu, Amazonu i u većini online prodavnica širom sveta. Stiže na e-mail.", "Eine virtuelle Prepaid-Visa funktioniert bei Temu, Amazon und den meisten Online-Shops weltweit. Sie kommt per E-Mail.", "Una Visa virtual prepago funciona en Temu, Amazon y la mayoría de tiendas online del mundo. Llega por correo.", "Um Visa virtual pré-pago funciona na Temu, Amazon e na maioria das lojas online do mundo. Chega por e-mail.", "Une Visa virtuelle prépayée fonctionne sur Temu, Amazon et la plupart des boutiques en ligne dans le monde. Elle arrive par e-mail."],
    ["Amazon and Google Play codes are delivered by email as a digital code. Great if you want to spend your reward right away.", "Amazon i Google Play kodovi stižu na e-mail kao digitalni kod. Odlično ako želiš odmah da potrošiš nagradu.", "Amazon- und Google-Play-Codes werden als digitaler Code per E-Mail geliefert. Ideal, wenn du deine Prämie sofort ausgeben willst.", "Los códigos de Amazon y Google Play llegan por correo como código digital. Ideal si quieres gastar tu recompensa de inmediato.", "Os códigos da Amazon e do Google Play chegam por e-mail como código digital. Ótimo se você quer gastar a recompensa na hora.", "Les codes Amazon et Google Play sont envoyés par e-mail sous forme de code numérique. Idéal pour dépenser ta récompense tout de suite."],
    ["Zero withdrawal fees. One account per person.", "Bez naknade za isplatu. Jedan nalog po osobi.", "Keine Auszahlungsgebühren. Ein Konto pro Person.", "Sin comisiones de retiro. Una cuenta por persona.", "Sem taxas de saque. Uma conta por pessoa.", "Aucuns frais de retrait. Un compte par personne."],
    ["How much can you earn?", "Koliko možeš da zaradiš?", "Wie viel kannst du verdienen?", "¿Cuánto puedes ganar?", "Quanto você pode ganhar?", "Combien peux-tu gagner ?"],
    ["Rewards grow with your effort. A typical day with 4 short tasks earns around 600 Coins, and 20,000 Coins equal a $10 reward.", "Nagrade rastu sa tvojim trudom. Običan dan sa 4 kratka zadatka donosi oko 600 novčića, a 20.000 novčića vrede nagradu od $10.", "Prämien wachsen mit deinem Einsatz. Ein typischer Tag mit 4 kurzen Aufgaben bringt etwa 600 Münzen, und 20.000 Münzen entsprechen einer $10-Belohnung.", "Las recompensas crecen con tu esfuerzo. Un día típico con 4 tareas cortas da unas 600 monedas, y 20.000 monedas equivalen a una recompensa de $10.", "As recompensas crescem com o seu esforço. Um dia típico com 4 tarefas curtas rende cerca de 600 moedas, e 20.000 moedas equivalem a uma recompensa de $10.", "Les récompenses grandissent avec ton effort. Une journée type de 4 tâches courtes rapporte environ 600 pièces, et 50 000 pièces valent une récompense de 10 $."],
    ["Junior reviewers can redeem gift cards and a virtual Visa and enter the Weekly Prize Draw. Senior reviewers unlock PayPal and more, and Elite reviewers get a lower payout floor.", "Junior ocenjivači počinju sa nedeljnom nagradom od $500. Senior ocenjivači otključavaju isplatu, a Elite dobijaju VIP prioritetne isplate.", "Junior-Tester starten mit der wöchentlichen $500-Verlosung. Senior-Tester schalten die Auszahlung frei, Elite-Tester erhalten VIP-Prioritätsauszahlungen.", "Los revisores Junior empiezan con el sorteo semanal de $500. Los Senior desbloquean el cobro y los Elite reciben pagos VIP prioritarios.", "Avaliadores Junior começam com o sorteio semanal de $500. Os Senior liberam o saque e os Elite recebem pagamentos VIP prioritários.", "Les testeurs Junior commencent avec le tirage hebdo de 500 $. Les Senior débloquent le retrait et les Elite obtiennent des paiements VIP prioritaires."],
    ["Showing up every day multiplies your Coins with streak bonuses of up to 2x.", "Dolazak svaki dan množi tvoje novčiće bonusima za niz do 2x.", "Jeden Tag dabei zu sein vervielfacht deine Münzen mit Serienboni von bis zu 2x.", "Venir cada día multiplica tus monedas con bonos de racha de hasta 2x.", "Aparecer todo dia multiplica suas moedas com bônus de sequência de até 2x.", "Venir chaque jour multiplie tes pièces grâce aux bonus de série jusqu'à 2x."],
    ["Why brands need real people", "Zašto brendovima trebaju pravi ljudi", "Warum Marken echte Menschen brauchen", "Por qué las marcas necesitan personas reales", "Por que as marcas precisam de pessoas reais", "Pourquoi les marques ont besoin de vraies personnes"],
    ["AI can create ten logos in a minute, but only real people can tell which one feels trustworthy.", "AI može da napravi deset logoa za minut, ali samo pravi ljudi mogu da kažu koji deluje pouzdano.", "KI kann in einer Minute zehn Logos erstellen, aber nur echte Menschen sagen, welches vertrauenswürdig wirkt.", "La IA puede crear diez logotipos en un minuto, pero solo las personas reales saben cuál transmite confianza.", "A IA cria dez logotipos em um minuto, mas só pessoas reais sabem qual transmite confiança.", "L'IA peut créer dix logos en une minute, mais seules de vraies personnes savent lequel inspire confiance."],
    ["Brands launch a quick test, choose a market and receive a clear winner. Their fees fund your rewards.", "Brendovi pokreću brz test, biraju tržište i dobijaju jasnog pobednika. Njihove naknade finansiraju tvoje nagrade.", "Marken starten einen schnellen Test, wählen einen Markt und erhalten einen klaren Gewinner. Ihre Gebühren finanzieren deine Prämien.", "Las marcas lanzan una prueba rápida, eligen un mercado y reciben un ganador claro. Sus tarifas financian tus recompensas.", "As marcas lançam um teste rápido, escolhem um mercado e recebem um vencedor claro. As taxas delas financiam suas recompensas.", "Les marques lancent un test rapide, choisissent un marché et reçoivent un gagnant clair. Leurs frais financent tes récompenses."],
    ["Sign up and start earning", "Registruj se i počni da zarađuješ", "Anmelden und losverdienen", "Regístrate y empieza a ganar", "Cadastre-se e comece a ganhar", "Inscris-toi et commence à gagner"],
    ["It only takes 30 seconds", "Treba ti samo 30 sekundi", "Es dauert nur 30 Sekunden", "Solo toma 30 segundos", "Leva apenas 30 segundos", "Cela ne prend que 30 secondes"],
    ["Sign up here", "Registruj se ovde", "Hier anmelden", "Regístrate aquí", "Cadastre-se aqui", "Inscris-toi ici"],
    ["About us", "O nama", "Über uns", "Sobre nosotros", "Sobre nós", "À propos"],
    ["About Us", "O nama", "Über uns", "Sobre nosotros", "Sobre nós", "À propos"],
    ["Real Effort. Real Influence. Real Rewards.", "Pravi trud. Pravi uticaj. Prave nagrade.", "Echter Einsatz. Echter Einfluss. Echte Prämien.", "Esfuerzo real. Influencia real. Recompensas reales.", "Esforço real. Influência real. Recompensas reais.", "Un vrai effort. Une vraie influence. De vraies récompenses."],
    ["We don't ask for hours of your time, just 2 minutes of genuine human focus. Here is what makes a great BrandPulse Reviewer:", "Ne tražimo sate tvog vremena, samo 2 minuta iskrene ljudske pažnje. Evo šta čini odličnog BrandPulse ocenjivača:", "Wir verlangen keine Stunden deiner Zeit, nur 2 Minuten echte menschliche Konzentration. Das macht einen großartigen BrandPulse-Tester aus:", "No pedimos horas de tu tiempo, solo 2 minutos de atención humana genuina. Esto es lo que hace a un gran revisor de BrandPulse:", "Não pedimos horas do seu tempo, só 2 minutos de atenção humana genuína. Veja o que faz um ótimo avaliador do BrandPulse:", "Nous ne demandons pas des heures, juste 2 minutes d'attention humaine sincère. Voici ce qui fait un excellent testeur BrandPulse :"],
    ["Honest Instincts (No Random Tapping)", "Iskreni instinkt (bez nasumičnog klikanja)", "Ehrliches Bauchgefühl (kein wahlloses Tippen)", "Instinto honesto (sin pulsar al azar)", "Instinto honesto (sem toques aleatórios)", "Instinct honnête (pas de clics au hasard)"],
    ["Brands make real decisions based on your votes. Take 5 seconds to look closely at each logo or ad and share your honest opinion.", "Brendovi donose prave odluke na osnovu tvojih glasova. Odvoji 5 sekundi da pažljivo pogledaš svaki logo ili reklamu i podeli iskreno mišljenje.", "Marken treffen echte Entscheidungen auf Basis deiner Stimmen. Nimm dir 5 Sekunden, jedes Logo oder jede Anzeige genau anzusehen und ehrlich zu urteilen.", "Las marcas toman decisiones reales según tus votos. Dedica 5 segundos a mirar con atención cada logotipo o anuncio y da tu opinión sincera.", "As marcas tomam decisões reais com base nos seus votos. Dedique 5 segundos para olhar bem cada logotipo ou anúncio e dar sua opinião sincera.", "Les marques prennent de vraies décisions selon tes votes. Prends 5 secondes pour bien regarder chaque logo ou pub et donne ton avis honnête."],
    ["95%+ Focus & Quality", "95%+ pažnje i kvaliteta", "95%+ Fokus & Qualität", "95%+ de atención y calidad", "95%+ de foco e qualidade", "95 %+ d'attention et de qualité"],
    ["Passing our quick attention checks proves you are a reliable human reviewer, the exact key to unlocking Senior Reviewer status and paid brand tests.", "Prolazak naših kratkih provera pažnje dokazuje da si pouzdan ljudski ocenjivač, a to je ključ za status Senior ocenjivača i plaćene testove brendova.", "Das Bestehen unserer kurzen Aufmerksamkeitsprüfungen beweist, dass du ein verlässlicher menschlicher Tester bist, der Schlüssel zum Senior-Status und zu bezahlten Markentests.", "Superar nuestros controles de atención demuestra que eres un revisor humano fiable, la clave para desbloquear el estatus Senior y las pruebas de marca pagadas.", "Passar nas nossas verificações de atenção prova que você é um avaliador humano confiável, a chave para liberar o status Senior e testes de marca pagos.", "Réussir nos contrôles d'attention prouve que tu es un testeur humain fiable, la clé pour débloquer le statut Senior et les tests de marque payés."],
    ["Steady Daily Consistency", "Stalna dnevna doslednost", "Stetige tägliche Regelmäßigkeit", "Constancia diaria", "Consistência diária", "Régularité quotidienne"],
    ["We don't make fake overnight-riches promises. Showing up for 2 minutes a day builds your streak, levels up your tier, and steadily unlocks real PayPal & gift card payouts.", "Ne obećavamo bogatstvo preko noći. Dva minuta dnevno gradi tvoj niz, podiže tvoj nivo i postepeno otključava prave isplate preko PayPal-a i poklon kartica.", "Wir versprechen keinen Reichtum über Nacht. 2 Minuten täglich bauen deine Serie auf, steigern deine Stufe und schalten stetig echte PayPal- & Geschenkkarten-Auszahlungen frei.", "No prometemos riqueza de la noche a la mañana. Dedicar 2 minutos al día construye tu racha, sube tu nivel y desbloquea poco a poco pagos reales por PayPal y tarjetas regalo.", "Não prometemos riqueza da noite para o dia. Dedicar 2 minutos por dia constrói sua sequência, sobe seu nível e libera aos poucos pagamentos reais por PayPal e vales-presente.", "Nous ne promettons pas la fortune du jour au lendemain. 2 minutes par jour construisent ta série, font monter ton niveau et débloquent peu à peu de vrais paiements PayPal et cartes cadeaux."],
    ["Good questions", "Dobra pitanja", "Gute Fragen", "Buenas preguntas", "Boas perguntas", "Bonnes questions"],
    ["Is BrandPulse really free?", "Da li je BrandPulse zaista besplatan?", "Ist BrandPulse wirklich kostenlos?", "¿BrandPulse es realmente gratis?", "O BrandPulse é realmente grátis?", "BrandPulse est-il vraiment gratuit ?"],
    ["Yes. Signing up and voting cost nothing. You never need to pay or enter a payment card.", "Da. Registracija i glasanje ne koštaju ništa. Nikada ne moraš da plaćaš niti da unosiš platnu karticu.", "Ja. Anmelden und Abstimmen kosten nichts. Du musst nie bezahlen oder eine Zahlungskarte eingeben.", "Sí. Registrarte y votar no cuesta nada. Nunca necesitas pagar ni introducir una tarjeta de pago.", "Sim. Cadastrar-se e votar não custa nada. Você nunca precisa pagar nem informar um cartão.", "Oui. S'inscrire et voter ne coûte rien. Tu n'as jamais à payer ni à saisir une carte bancaire."],
    ["How much can I earn?", "Koliko mogu da zaradim?", "Wie viel kann ich verdienen?", "¿Cuánto puedo ganar?", "Quanto posso ganhar?", "Combien puis-je gagner ?"],
    ["Rewards grow with effort, not luck. A typical day of 4 short tasks earns around 600 Coins, and 20,000 Coins unlock a $10 gift card or virtual Visa. Senior reviewers unlock PayPal and more, and everyone can enter the Weekly Prize Draw.", "Nagrade rastu sa trudom, ne sa srećom. Običan dan sa 4 kratka zadatka donosi oko 600 novčića, a 20.000 novčića otključava nagradu od $10 na nivou Senior. Junior ocenjivači odmah mogu da se prijave na nedeljnu nagradu od $500.", "Belohnungen wachsen mit Einsatz, nicht mit Glück. Ein typischer Tag mit 4 kurzen Aufgaben bringt etwa 600 Münzen, und 20.000 Münzen schalten auf Senior-Stufe eine $10-Belohnung frei. Junior-Tester können sofort am wöchentlichen $500-Gewinnspiel teilnehmen.", "Las recompensas crecen con el esfuerzo, no con la suerte. Un día típico de 4 tareas cortas da unas 600 monedas, y 20.000 monedas desbloquean una recompensa de $10 en nivel Senior. Los revisores Junior pueden entrar al sorteo semanal de $500 de inmediato.", "As recompensas crescem com o esforço, não com a sorte. Um dia típico com 4 tarefas curtas rende cerca de 600 moedas, e 20.000 moedas liberam uma recompensa de $10 no nível Senior. Avaliadores Junior podem entrar no sorteio semanal de $500 na hora.", "Les récompenses augmentent avec l'effort, pas avec la chance. Une journée type de 4 tâches courtes rapporte environ 600 pièces, et 50 000 pièces débloquent une récompense de 10 $ au niveau Senior. Les testeurs Junior peuvent participer tout de suite au tirage hebdo de 500 $."],
    ["Why are there levels?", "Zašto postoje nivoi?", "Warum gibt es Stufen?", "¿Por qué hay niveles?", "Por que existem níveis?", "Pourquoi des niveaux ?"],
    ["Junior, Senior and Elite reflect how reliable and consistent you are. Trusted reviewers get access to more brand tests and better payout options.", "Junior, Senior i Elite pokazuju koliko si pouzdan i dosledan. Pouzdani ocenjivači dobijaju više testova brendova i bolje opcije isplate.", "Junior, Senior und Elite zeigen, wie verlässlich und beständig du bist. Vertrauenswürdige Tester erhalten mehr Markentests und bessere Auszahlungsoptionen.", "Junior, Senior y Elite reflejan lo fiable y constante que eres. Los revisores de confianza acceden a más pruebas de marca y mejores opciones de pago.", "Junior, Senior e Elite refletem o quanto você é confiável e constante. Avaliadores confiáveis têm acesso a mais testes de marca e melhores opções de pagamento.", "Junior, Senior et Elite reflètent ta fiabilité et ta régularité. Les testeurs de confiance accèdent à plus de tests de marque et à de meilleures options de paiement."],
    ["Why will nobody screen me out?", "Zašto me niko neće isključiti?", "Warum werde ich nie aussortiert?", "¿Por qué nadie me descartará?", "Por que ninguém vai me desqualificar?", "Pourquoi ne serai-je jamais exclu ?"],
    ["Votes are quick preference choices, not long surveys, so there is no screening questionnaire to fail. Attention checks only protect the quality of the results.", "Glasovi su brzi izbori po ukusu, a ne duge ankete, pa nema upitnika za isključivanje koji bi mogao da pogrešiš. Provere pažnje samo štite kvalitet rezultata.", "Stimmen sind schnelle Geschmacksentscheidungen, keine langen Umfragen, also gibt es keinen Filterfragebogen, an dem du scheitern könntest. Aufmerksamkeitsprüfungen schützen nur die Ergebnisqualität.", "Los votos son elecciones rápidas de preferencia, no encuestas largas, así que no hay cuestionario de filtro que fallar. Los controles de atención solo protegen la calidad de los resultados.", "Os votos são escolhas rápidas de preferência, não pesquisas longas, então não há questionário de triagem para falhar. As verificações de atenção só protegem a qualidade dos resultados.", "Les votes sont des choix rapides de préférence, pas de longs sondages, donc aucun questionnaire de filtrage à rater. Les contrôles d'attention protègent seulement la qualité des résultats."],
    ["How do brands use my votes?", "Kako brendovi koriste moje glasove?", "Wie nutzen Marken meine Stimmen?", "¿Cómo usan las marcas mis votos?", "Como as marcas usam meus votos?", "Comment les marques utilisent-elles mes votes ?"],
    ["Brands pay for fast A/B tests of logos, names and slogans. Their fees fund your rewards. You never see or share personal data with them.", "Brendovi plaćaju brze A/B testove logoa, naziva i slogana. Njihove naknade finansiraju tvoje nagrade. Nikada ne deliš lične podatke sa njima.", "Marken zahlen für schnelle A/B-Tests von Logos, Namen und Slogans. Ihre Gebühren finanzieren deine Prämien. Du teilst nie persönliche Daten mit ihnen.", "Las marcas pagan por pruebas A/B rápidas de logotipos, nombres y eslóganes. Sus tarifas financian tus recompensas. Nunca compartes datos personales con ellas.", "As marcas pagam por testes A/B rápidos de logotipos, nomes e slogans. As taxas delas financiam suas recompensas. Você nunca compartilha dados pessoais com elas.", "Les marques paient pour des tests A/B rapides de logos, noms et slogans. Leurs frais financent tes récompenses. Tu ne partages jamais de données personnelles avec elles."],
    ["Ready to be a trusted reviewer?", "Spreman da postaneš pouzdan ocenjivač?", "Bereit, ein vertrauenswürdiger Tester zu werden?", "¿Listo para ser un revisor de confianza?", "Pronto para ser um avaliador confiável?", "Prêt à devenir un testeur de confiance ?"],
    ["Two minutes a day. No screen-outs. Rewards that grow with your effort.", "Dva minuta dnevno. Bez isključivanja. Nagrade koje rastu sa tvojim trudom.", "Zwei Minuten am Tag. Keine Ausschlüsse. Prämien, die mit deinem Einsatz wachsen.", "Dos minutos al día. Sin descartes. Recompensas que crecen con tu esfuerzo.", "Dois minutos por dia. Sem desqualificações. Recompensas que crescem com seu esforço.", "Deux minutes par jour. Aucune exclusion. Des récompenses qui grandissent avec ton effort."],
    ["Read more about us", "Pročitaj više o nama", "Mehr über uns lesen", "Leer más sobre nosotros", "Leia mais sobre nós", "En savoir plus sur nous"],
    ["About BrandPulse", "O BrandPulse-u", "Über BrandPulse", "Sobre BrandPulse", "Sobre o BrandPulse", "À propos de BrandPulse"],
    ["AI can create ten logos or ten ads in a minute. It cannot tell you which one real people prefer. BrandPulse connects brands with real human reviewers who choose between two options in about five seconds.", "AI može da napravi deset logoa ili deset reklama za minut. Ne može da kaže koji više vole pravi ljudi. BrandPulse povezuje brendove sa pravim ljudskim ocenjivačima koji biraju između dve opcije za oko pet sekundi.", "KI kann in einer Minute zehn Logos oder Anzeigen erstellen. Sie kann nicht sagen, welche echte Menschen bevorzugen. BrandPulse verbindet Marken mit echten Testern, die in etwa fünf Sekunden zwischen zwei Optionen wählen.", "La IA puede crear diez logotipos o diez anuncios en un minuto. No puede decir cuál prefiere la gente real. BrandPulse conecta marcas con revisores humanos reales que eligen entre dos opciones en unos cinco segundos.", "A IA cria dez logotipos ou dez anúncios em um minuto. Ela não sabe qual pessoas reais preferem. O BrandPulse conecta marcas a avaliadores humanos reais que escolhem entre duas opções em cerca de cinco segundos.", "L'IA peut créer dix logos ou dix pubs en une minute. Elle ne peut pas dire lesquels de vraies personnes préfèrent. BrandPulse relie les marques à de vrais testeurs qui choisissent entre deux options en cinq secondes environ."],
    ["Why we exist", "Zašto postojimo", "Warum es uns gibt", "Por qué existimos", "Por que existimos", "Pourquoi nous existons"],
    ["Classic online surveys waste people's time. They take 15 to 20 minutes and often throw you out halfway, so you earn nothing. We wanted a fairer deal: quick choices, no screen-outs, and a reward for every honest vote.", "Klasične online ankete troše ljudima vreme. Traju 15 do 20 minuta i često te izbace na pola, pa ne zaradiš ništa. Hteli smo pošteniji dogovor: brzi izbori, bez isključivanja i nagrada za svaki iskren glas.", "Klassische Online-Umfragen verschwenden Zeit. Sie dauern 15 bis 20 Minuten und werfen dich oft mittendrin raus, sodass du nichts verdienst. Wir wollten einen fairen Deal: schnelle Entscheidungen, keine Ausschlüsse und eine Prämie für jede ehrliche Stimme.", "Las encuestas online clásicas hacen perder el tiempo. Duran de 15 a 20 minutos y a menudo te sacan a mitad, así que no ganas nada. Queríamos un trato más justo: elecciones rápidas, sin descartes y una recompensa por cada voto honesto.", "As pesquisas online clássicas desperdiçam tempo. Levam de 15 a 20 minutos e muitas vezes te excluem no meio, então você não ganha nada. Queríamos um acordo mais justo: escolhas rápidas, sem desqualificações e uma recompensa por cada voto honesto.", "Les sondages en ligne classiques font perdre du temps. Ils durent 15 à 20 minutes et t'éjectent souvent à mi-chemin, sans rien gagner. Nous voulions un deal plus juste : des choix rapides, aucune exclusion et une récompense pour chaque vote honnête."],
    ["How it works for everyone", "Kako funkcioniše za sve", "So funktioniert es für alle", "Cómo funciona para todos", "Como funciona para todos", "Comment ça marche pour tous"],
    ["Reviewers", "Ocenjivači", "Tester", "Revisores", "Avaliadores", "Testeurs"],
    [" vote on logos, names and slogans, join a daily brand tournament and earn Coins for honest feedback.", " glasaju o logoima, nazivima i sloganima, učestvuju u dnevnom turniru brendova i zarađuju novčiće za iskrene povratne informacije.", " stimmen über Logos, Namen und Slogans ab, nehmen am täglichen Marken-Turnier teil und verdienen Münzen für ehrliches Feedback.", " votan logotipos, nombres y eslóganes, participan en el torneo diario de marcas y ganan monedas por opiniones honestas.", " votam em logotipos, nomes e slogans, participam do torneio diário de marcas e ganham moedas por feedback honesto.", " votent sur des logos, noms et slogans, participent au tournoi de marques quotidien et gagnent des pièces pour des avis honnêtes."],
    ["Brands", "Brendovi", "Marken", "Marcas", "Marcas", "Marques"],
    [" launch a quick test, pick a market and receive a clear winner within minutes.", " pokreću brz test, biraju tržište i za nekoliko minuta dobijaju jasnog pobednika.", " starten einen schnellen Test, wählen einen Markt und erhalten innerhalb von Minuten einen klaren Gewinner.", " lanzan una prueba rápida, eligen un mercado y reciben un ganador claro en minutos.", " lançam um teste rápido, escolhem um mercado e recebem um vencedor claro em minutos.", " lancent un test rapide, choisissent un marché et reçoivent un gagnant clair en quelques minutes."],
    ["Fees from brands", "Naknade od brendova", "Gebühren von Marken", "Las tarifas de las marcas", "As taxas das marcas", "Les frais des marques"],
    [" fund the rewards. That is the whole business model.", " finansiraju nagrade. To je ceo poslovni model.", " finanzieren die Prämien. Das ist das ganze Geschäftsmodell.", " financian las recompensas. Ese es todo el modelo de negocio.", " financiam as recompensas. Esse é todo o modelo de negócio.", " financent les récompenses. C'est tout le modèle économique."],
    ["About this prototype", "O ovom prototipu", "Über diesen Prototyp", "Sobre este prototipo", "Sobre este protótipo", "À propos de ce prototype"],
    ["This version is a prototype built with dummy data. No real brands, customers, payments or payouts are involved, and community results are simulated.", "Ova verzija je prototip napravljen sa lažnim podacima. Nema pravih brendova, kupaca, plaćanja ni isplata, a rezultati zajednice su simulirani.", "Diese Version ist ein Prototyp mit Dummy-Daten. Es gibt keine echten Marken, Kunden, Zahlungen oder Auszahlungen, und Community-Ergebnisse sind simuliert.", "Esta versión es un prototipo con datos ficticios. No hay marcas, clientes, pagos ni cobros reales, y los resultados de la comunidad son simulados.", "Esta versão é um protótipo com dados fictícios. Não há marcas, clientes, pagamentos ou saques reais, e os resultados da comunidade são simulados.", "Cette version est un prototype avec des données fictives. Aucune vraie marque, client, paiement ou retrait n'est impliqué, et les résultats de la communauté sont simulés."],
    ["🎁 Verify your email to unlock your first 4 Daily Brand Tests & earn +250 Welcome Coins!", "🎁 Potvrdi e-mail da otključaš prva 4 dnevna testa brendova i zaradiš +250 Welcome novčića!", "🎁 Bestätige deine E-Mail, um deine ersten 4 täglichen Markentests freizuschalten & +250 Willkommensmünzen zu erhalten!", "🎁 ¡Verifica tu correo para desbloquear tus primeras 4 pruebas diarias de marca y ganar +250 monedas de bienvenida!", "🎁 Verifique seu e-mail para liberar seus primeiros 4 testes diários de marca e ganhar +250 moedas de boas-vindas!", "🎁 Vérifie ton e-mail pour débloquer tes 4 premiers tests de marque quotidiens et gagner +250 pièces de bienvenue !"],
    ["Determines your regional brand tests and available gift card currencies.", "Određuje tvoje regionalne testove brendova i dostupne valute poklon kartica.", "Bestimmt deine regionalen Markentests und verfügbaren Geschenkkarten-Währungen.", "Determina tus pruebas de marca regionales y las monedas de tarjetas regalo disponibles.", "Determina seus testes de marca regionais e as moedas de vale-presente disponíveis.", "Détermine tes tests de marque régionaux et les devises de cartes cadeaux disponibles."],
    ["NO SCREEN-OUTS · 5-SECOND BRAND TESTS · REAL CASH & REWARDS", "BEZ ISKLJUČIVANJA · 5-SEKUNDNI TESTOVI BRENDOVA · PRAVI NOVAC I NAGRADE", "KEINE AUSSCHLÜSSE · 5-SEKUNDEN-MARKENTESTS · ECHTES GELD & PRÄMIEN", "SIN DESCARTES · PRUEBAS DE MARCA DE 5 SEGUNDOS · DINERO REAL Y PREMIOS", "SEM DESQUALIFICAÇÕES · TESTES DE MARCA DE 5 SEGUNDOS · DINHEIRO REAL E PRÊMIOS", "AUCUNE EXCLUSION · TESTS DE MARQUE EN 5 SECONDES · VRAI ARGENT ET RÉCOMPENSES"],
    ["Become a Trusted Brand Reviewer. Earn real cash & rewards.", "Postani pouzdan ocenjivač brendova. Zaradi pravi novac i nagrade.", "Werde vertrauenswürdiger Marken-Tester. Verdiene echtes Geld & Prämien.", "Conviértete en un revisor de marcas de confianza. Gana dinero real y premios.", "Torne-se um avaliador de marcas confiável. Ganhe dinheiro real e prêmios.", "Deviens un testeur de marques de confiance. Gagne de l'argent réel et des récompenses."],
    ["Vote on logos, names and slogans, pick the daily tournament finalist and come back tomorrow to see if you won. Earn Coins every day and cash out via PayPal, Virtual Visa or gift cards. No screen-outs, ever.", "Umoran od anketa od 20 minuta koje te izbace bez ičega? Ovde niko nije isključen. Oceni logoe i reklame brendova za 5 sekundi, napreduj kroz svakodnevni trud i isplati se preko PayPal-a, Amazona ili virtuelne Vise.", "Genug von 20-Minuten-Umfragen, die dich für $0 aussortieren? Hier wird niemand ausgeschlossen. Bewerte Logos und Anzeigen in 5 Sekunden, steige durch tägliche Mühe auf und lass dir per PayPal, Amazon oder Virtual Visa auszahlen.", "¿Cansado de encuestas de 20 minutos que te descartan por $0? Aquí nadie queda fuera. Valora logotipos y anuncios en 5 segundos, sube de nivel con tu esfuerzo diario y cobra por PayPal, Amazon o Visa virtual.", "Cansado de pesquisas de 20 minutos que te desqualificam por $0? Aqui ninguém é excluído. Avalie logotipos e anúncios em 5 segundos, suba de nível com o esforço diário e receba por PayPal, Amazon ou Visa virtual.", "Marre des sondages de 20 minutes qui t'éliminent pour 0 $ ? Ici, personne n'est exclu. Note des logos et des pubs en 5 secondes, progresse grâce à ton effort quotidien et encaisse via PayPal, Amazon ou Visa virtuelle."],
    ["Become a Reviewer Free", "Postani ocenjivač besplatno", "Gratis Tester werden", "Hazte revisor gratis", "Torne-se avaliador grátis", "Deviens testeur gratuitement"],
    ["Available now", "Dostupno odmah", "Jetzt verfügbar", "Disponible ahora", "Disponível agora", "Disponible maintenant"],
    ["Weekly Prize Draw", "Nedeljna nagrada od $500", "Wöchentliche $500-Verlosung", "Sorteo semanal de $500", "Sorteio semanal de $500", "Tirage hebdo de 500 $"],
    ["Enter the Drop", "Prijavi se na nagradu", "Am Gewinnspiel teilnehmen", "Participar en el sorteo", "Participar do sorteio", "Participer au tirage"],
    ["Prepaid Virtual Visa", "Prepaid virtuelna Visa", "Virtuelle Prepaid-Visa", "Visa virtual prepago", "Visa virtual pré-paga", "Visa virtuelle prépayée"],
    ["TOURNAMENT RESULT", "REZULTAT TURNIRA", "TURNIERERGEBNIS", "RESULTADO DEL TORNEO", "RESULTADO DO TORNEIO", "RÉSULTAT DU TOURNOI"],
    ["Your result is ready!", "Tvoj rezultat je spreman!", "Dein Ergebnis ist da!", "¡Tu resultado está listo!", "Seu resultado está pronto!", "Ton résultat est prêt !"],
    ["See how the community voted and claim your bonus.", "Pogledaj kako je zajednica glasala i preuzmi bonus.", "Sieh, wie die Community abgestimmt hat, und hol dir deinen Bonus.", "Mira cómo votó la comunidad y reclama tu bono.", "Veja como a comunidade votou e resgate seu bônus.", "Vois comment la communauté a voté et récupère ton bonus."],
    ["🏆 See result", "🏆 Vidi rezultat", "🏆 Ergebnis ansehen", "🏆 Ver resultado", "🏆 Ver resultado", "🏆 Voir le résultat"],
    ["Payout methods", "Načini isplate", "Auszahlungsarten", "Métodos de pago", "Métodos de pagamento", "Modes de paiement"],
    ["PAYOUT METHODS", "NAČINI ISPLATE", "AUSZAHLUNGSARTEN", "MÉTODOS DE PAGO", "MÉTODOS DE PAGAMENTO", "MODES DE PAIEMENT"],
    ["Cash out your Coins", "Isplati svoje novčiće", "Löse deine Münzen ein", "Canjea tus monedas", "Resgate suas moedas", "Encaisse tes pièces"],
    ["🔒 Unlocks at Senior level", "🔒 Otključava se na nivou Senior", "🔒 Wird auf Senior-Stufe freigeschaltet", "🔒 Se desbloquea en nivel Senior", "🔒 Desbloqueia no nível Senior", "🔒 Se débloque au niveau Senior"],
    ["🔒 Unlocks at Senior level.", "🔒 Otključava se na nivou Senior.", "🔒 Wird auf Senior-Stufe freigeschaltet.", "🔒 Se desbloquea en nivel Senior.", "🔒 Desbloqueia no nível Senior.", "🔒 Se débloque au niveau Senior."],
    ["Keep voting daily, or enter the Weekly Prize Draw below right now!", "Nastavi da glasaš svaki dan ili se odmah prijavi na nedeljnu nagradu od $500 ispod!", "Stimme weiter täglich ab oder nimm jetzt unten am wöchentlichen $500-Gewinnspiel teil!", "¡Sigue votando cada día o participa ahora en el sorteo semanal de $500 de abajo!", "Continue votando todo dia ou entre agora no sorteio semanal de $500 abaixo!", "Continue à voter chaque jour ou participe tout de suite au tirage hebdo de 500 $ ci-dessous !"],
    ["✅ Unlocked · Standard 3-5 day payout", "✅ Otključano · standardna isplata za 3-5 dana", "✅ Freigeschaltet · Standardauszahlung in 3-5 Tagen", "✅ Desbloqueado · pago estándar en 3-5 días", "✅ Desbloqueado · pagamento padrão em 3-5 dias", "✅ Débloqué · paiement standard en 3-5 jours"],
    ["⚡ VIP priority 24h payout", "⚡ VIP prioritetna isplata za 24h", "⚡ VIP-Priorität: Auszahlung in 24 Std.", "⚡ Pago VIP prioritario en 24 h", "⚡ Pagamento VIP prioritário em 24h", "⚡ Paiement VIP prioritaire en 24 h"],
    ["Progress", "Napredak", "Fortschritt", "Progreso", "Progresso", "Progression"],
    ["You have enough Coins. Reach Senior level to unlock cash-out.", "Imaš dovoljno novčića. Dostigni nivo Senior da otključaš isplatu.", "Du hast genug Münzen. Erreiche die Senior-Stufe, um die Auszahlung freizuschalten.", "Tienes suficientes monedas. Alcanza el nivel Senior para desbloquear el canje.", "Você tem moedas suficientes. Chegue ao nível Senior para liberar o resgate.", "Tu as assez de pièces. Atteins le niveau Senior pour débloquer le retrait."],
    ["You can redeem a reward now!", "Sada možeš da preuzmeš nagradu!", "Du kannst jetzt eine Belohnung einlösen!", "¡Ya puedes canjear una recompensa!", "Você já pode resgatar uma recompensa!", "Tu peux échanger une récompense maintenant !"],
    ["Locked", "Zaključano", "Gesperrt", "Bloqueado", "Bloqueado", "Verrouillé"],
    ["Redeem", "Preuzmi", "Einlösen", "Canjear", "Resgatar", "Échanger"],
    ["PayPal Cash", "PayPal gotovina", "PayPal-Guthaben", "Efectivo PayPal", "Dinheiro PayPal", "Argent PayPal"],
    ["Most popular", "Najpopularnije", "Am beliebtesten", "Más popular", "Mais popular", "Le plus populaire"],
    ["Direct transfer to your PayPal email", "Direktan transfer na tvoj PayPal e-mail", "Direktüberweisung an deine PayPal-E-Mail", "Transferencia directa a tu correo de PayPal", "Transferência direta para seu e-mail do PayPal", "Virement direct vers ton e-mail PayPal"],
    ["Works globally", "Radi svuda u svetu", "Weltweit nutzbar", "Funciona en todo el mundo", "Funciona no mundo todo", "Valable dans le monde entier"],
    ["Spend on Temu, Amazon and any online store", "Troši na Temu, Amazonu i u bilo kojoj online prodavnici", "Nutzbar bei Temu, Amazon und jedem Online-Shop", "Úsala en Temu, Amazon y cualquier tienda online", "Use na Temu, Amazon e em qualquer loja online", "Utilise-la sur Temu, Amazon et toute boutique en ligne"],
    ["Amazon / Google Play eGift", "Amazon / Google Play poklon kod", "Amazon-/Google-Play-Geschenkcode", "Código regalo Amazon / Google Play", "Código-presente Amazon / Google Play", "Carte cadeau Amazon / Google Play"],
    ["Instant", "Odmah", "Sofort", "Instantáneo", "Instantâneo", "Instantané"],
    ["Digital code delivered to your email", "Digitalni kod stiže na tvoj e-mail", "Digitaler Code per E-Mail", "Código digital enviado a tu correo", "Código digital enviado ao seu e-mail", "Code numérique envoyé par e-mail"],
    ["🛡️ How payouts work", "🛡️ Kako funkcionišu isplate", "🛡️ So funktionieren Auszahlungen", "🛡️ Cómo funcionan los pagos", "🛡️ Como funcionam os pagamentos", "🛡️ Comment fonctionnent les paiements"],
    ["Zero withdrawal fees.", "Bez naknade za isplatu.", "Keine Auszahlungsgebühren.", "Sin comisiones de retiro.", "Sem taxas de saque.", "Aucuns frais de retrait."],
    ["You get the full value of your reward.", "Dobijaš punu vrednost nagrade.", "Du erhältst den vollen Wert deiner Belohnung.", "Recibes el valor completo de tu recompensa.", "Você recebe o valor total da sua recompensa.", "Tu reçois la valeur totale de ta récompense."],
    ["One account per person.", "Jedan nalog po osobi.", "Ein Konto pro Person.", "Una cuenta por persona.", "Uma conta por pessoa.", "Un compte par personne."],
    ["We verify this to keep rewards fair for everyone.", "Ovo proveravamo da nagrade ostanu fer prema svima.", "Wir prüfen das, damit Belohnungen für alle fair bleiben.", "Lo verificamos para que las recompensas sean justas para todos.", "Verificamos isso para manter as recompensas justas para todos.", "Nous le vérifions pour que les récompenses restent équitables."],
    ["Automated digital delivery.", "Automatska digitalna isporuka.", "Automatische digitale Lieferung.", "Entrega digital automática.", "Entrega digital automática.", "Livraison numérique automatique."],
    ["Your reward is sent to your email address.", "Nagrada se šalje na tvoju e-mail adresu.", "Deine Belohnung wird an deine E-Mail-Adresse gesendet.", "Tu recompensa se envía a tu correo electrónico.", "Sua recompensa é enviada para o seu e-mail.", "Ta récompense est envoyée à ton adresse e-mail."],
    ["🏆 Brand Tournament", "🏆 Turnir brendova", "🏆 Marken-Turnier", "🏆 Torneo de marcas", "🏆 Torneio de marcas", "🏆 Tournoi de marques"],
    ["Pick today's finalist. Come back tomorrow to see if the community agreed.", "Izaberi današnjeg finalistu. Vrati se sutra da vidiš da li se zajednica složila.", "Wähle den heutigen Finalisten. Komm morgen wieder, um zu sehen, ob die Community zugestimmt hat.", "Elige al finalista de hoy. Vuelve mañana para ver si la comunidad estuvo de acuerdo.", "Escolha o finalista de hoje. Volte amanhã para ver se a comunidade concordou.", "Choisis le finaliste du jour. Reviens demain voir si la communauté était d'accord."],
    ["TODAY'S SEMI-FINAL", "DANAŠNJE POLUFINALE", "HEUTIGES HALBFINALE", "SEMIFINAL DE HOY", "SEMIFINAL DE HOJE", "DEMI-FINALE DU JOUR"],
    ["Which logo should reach the final?", "Koji logo treba da stigne u finale?", "Welches Logo soll ins Finale kommen?", "¿Qué logotipo debería llegar a la final?", "Qual logotipo deve chegar à final?", "Quel logo doit atteindre la finale ?"],
    ["Results stay hidden until the round closes, so everyone votes on their own taste.", "Rezultati ostaju skriveni do sutra, pa svako glasa po sopstvenom ukusu.", "Ergebnisse bleiben bis morgen verborgen, damit jeder nach eigenem Geschmack abstimmt.", "Los resultados se ocultan hasta mañana, así cada uno vota según su gusto.", "Os resultados ficam ocultos até amanhã, para cada um votar pelo próprio gosto.", "Les résultats restent cachés jusqu'à demain, pour que chacun vote selon ses goûts."],
    ["Pick the logo you prefer. You earn +{#} Coins now.", "Izaberi logo koji ti se više sviđa. Odmah zarađuješ +{#} novčića.", "Wähle das Logo, das dir besser gefällt. Du erhältst sofort +{#} Münzen.", "Elige el logotipo que prefieras. Ganas +{#} monedas ahora.", "Escolha o logotipo que preferir. Você ganha +{#} moedas agora.", "Choisis le logo que tu préfères. Tu gagnes +{#} pièces tout de suite."],
    ["Come back tomorrow. Results are revealed after voting closes.", "Vrati se sutra. Rezultati se otkrivaju kada glasanje završi.", "Komm morgen wieder. Ergebnisse werden nach Abstimmungsende enthüllt.", "Vuelve mañana. Los resultados se revelan al cerrar la votación.", "Volte amanhã. Os resultados são revelados após o fim da votação.", "Reviens demain. Les résultats sont révélés à la fin du vote."],
    ["Past results", "Prethodni rezultati", "Frühere Ergebnisse", "Resultados anteriores", "Resultados anteriores", "Résultats précédents"],
    ["How brands pick a winner", "Kako brendovi biraju pobednika", "Wie Marken einen Gewinner wählen", "Cómo eligen ganador las marcas", "Como as marcas escolhem um vencedor", "Comment les marques choisissent un gagnant"],
    ["Brands often narrow many designs down to two finalists and let real people choose. A tournament format makes the result easy to understand and easy to act on.", "Brendovi često sužavaju mnogo dizajna na dva finalista i puštaju prave ljude da biraju. Format turnira čini rezultat lakim za razumevanje i primenu.", "Marken grenzen viele Entwürfe oft auf zwei Finalisten ein und lassen echte Menschen wählen. Ein Turnierformat macht das Ergebnis leicht verständlich und umsetzbar.", "Las marcas suelen reducir muchos diseños a dos finalistas y dejar que decida la gente. Un formato de torneo hace que el resultado sea fácil de entender y aplicar.", "As marcas costumam reduzir muitos designs a dois finalistas e deixar pessoas reais escolherem. O formato de torneio deixa o resultado fácil de entender e aplicar.", "Les marques réduisent souvent beaucoup de designs à deux finalistes et laissent de vraies personnes choisir. Un format de tournoi rend le résultat facile à comprendre et à utiliser."],
    ["Logo A/B Battle ({#} pairs)", "Logo A/B bitka ({#} para)", "Logo-A/B-Duell ({#} Paare)", "Duelo A/B de logotipos ({#} pares)", "Duelo A/B de logotipos ({#} pares)", "Duel A/B de logos ({#} paires)"],
    ["Name & Slogan Showdown ({#} pairs)", "Obračun naziva i slogana ({#} para)", "Namen- & Slogan-Showdown ({#} Paare)", "Duelo de nombres y eslóganes ({#} pares)", "Duelo de nomes e slogans ({#} pares)", "Duel de noms et slogans ({#} paires)"],
    ["Brand Tournament: pick today's finalist", "Turnir brendova: izaberi današnjeg finalistu", "Marken-Turnier: Wähle den heutigen Finalisten", "Torneo de marcas: elige al finalista de hoy", "Torneio de marcas: escolha o finalista de hoje", "Tournoi de marques : choisis le finaliste du jour"],
    ["+{#} and +{#} tomorrow Coins", "+{#} i +{#} sutra novčića", "+{#} und +{#} morgen Münzen", "+{#} y +{#} mañana monedas", "+{#} e +{#} amanhã moedas", "+{#} et +{#} demain pièces"],
    ["🧪 Brand Lab", "🧪 Brand Lab", "🧪 Brand Lab", "🧪 Brand Lab", "🧪 Brand Lab", "🧪 Brand Lab"],
    ["Real brand choices. Pick the one you prefer, about five seconds each.", "Pravi izbori brendova. Izaberi onaj koji ti se više sviđa, oko pet sekundi za svaki.", "Echte Markenentscheidungen. Wähle, was dir besser gefällt, etwa fünf Sekunden pro Frage.", "Decisiones reales de marca. Elige la que prefieras, unos cinco segundos cada una.", "Escolhas reais de marcas. Escolha a que preferir, cerca de cinco segundos cada.", "De vrais choix de marques. Choisis celui que tu préfères, environ cinq secondes chacun."],
    ["Logo A/B Battle", "Logo A/B bitka", "Logo-A/B-Duell", "Duelo A/B de logotipos", "Duelo A/B de logotipos", "Duel A/B de logos"],
    ["{#} pairs of logos, packaging and icons", "{#} para logoa, ambalaža i ikonica", "{#} Paare aus Logos, Verpackungen und Icons", "{#} pares de logotipos, envases e iconos", "{#} pares de logotipos, embalagens e ícones", "{#} paires de logos, emballages et icônes"],
    ["Name & Slogan Showdown", "Obračun naziva i slogana", "Namen- & Slogan-Showdown", "Duelo de nombres y eslóganes", "Duelo de nomes e slogans", "Duel de noms et slogans"],
    ["{#} pairs of brand names and ad headlines", "{#} para naziva brendova i reklamnih naslova", "{#} Paare aus Markennamen und Werbeüberschriften", "{#} pares de nombres de marca y titulares", "{#} pares de nomes de marca e manchetes", "{#} paires de noms de marque et de titres publicitaires"],
    ["Brands pay for fast creative tests. You get Coins for each honest vote, and we use quality checks to filter bots.", "Brendovi plaćaju brze kreativne testove. Ti dobijaš novčiće za svaki iskren glas, a provere kvaliteta filtriraju botove.", "Marken zahlen für schnelle Kreativtests. Du erhältst Münzen für jede ehrliche Stimme, und Qualitätsprüfungen filtern Bots.", "Las marcas pagan por pruebas creativas rápidas. Recibes monedas por cada voto honesto y filtramos bots con controles de calidad.", "As marcas pagam por testes criativos rápidos. Você ganha moedas por cada voto honesto e usamos verificações de qualidade para filtrar bots.", "Les marques paient pour des tests créatifs rapides. Tu gagnes des pièces pour chaque vote honnête, et des contrôles de qualité filtrent les bots."],
    ["+{#} Coins per vote, plus a bonus for finishing.", "+{#} novčića po glasu, plus bonus za završetak.", "+{#} Münzen pro Stimme, plus Bonus fürs Abschließen.", "+{#} monedas por voto, más un bono por terminar.", "+{#} moedas por voto, mais um bônus por concluir.", "+{#} pièces par vote, plus un bonus à la fin."],
    ["Brand Tournament", "Turnir brendova", "Marken-Turnier", "Torneo de marcas", "Torneio de marcas", "Tournoi de marques"],
    ["Finish all {#} tasks to open it.", "Završi svih {#} zadatka da ga otvoriš.", "Erledige alle {#} Aufgaben, um sie zu öffnen.", "Completa las {#} tareas para abrirlo.", "Conclua as {#} tarefas para abrir.", "Termine les {#} tâches pour l'ouvrir."],
    ["🏆 Come back tomorrow.", "🏆 Vrati se sutra.", "🏆 Komm morgen wieder.", "🏆 Vuelve mañana.", "🏆 Volte amanhã.", "🏆 Reviens demain."],
    ["🎯 Vote honestly.", "🎯 Glasaj iskreno.", "🎯 Stimme ehrlich ab.", "🎯 Vota con honestidad.", "🎯 Vote com honestidade.", "🎯 Vote honnêtement."],
    ["Brands pay for real opinions, and quality checks protect your rewards.", "Brendovi plaćaju prava mišljenja, a provere kvaliteta štite tvoje nagrade.", "Marken zahlen für echte Meinungen, und Qualitätsprüfungen schützen deine Belohnungen.", "Las marcas pagan por opiniones reales y los controles de calidad protegen tus recompensas.", "As marcas pagam por opiniões reais e as verificações de qualidade protegem suas recompensas.", "Les marques paient pour des avis réels, et les contrôles de qualité protègent tes récompenses."],
    ["⏭️ Demo: Simulate Tomorrow (day {#})", "⏭️ Demo: simuliraj sutra (dan {#})", "⏭️ Demo: Morgen simulieren (Tag {#})", "⏭️ Demo: simular mañana (día {#})", "⏭️ Demo: simular amanhã (dia {#})", "⏭️ Démo : simuler demain (jour {#})"],
    ["Colour {#}", "Boja {#}", "Farbe {#}", "Color {#}", "Cor {#}", "Couleur {#}"],
    ["Tap the one you prefer", "Dodirni onaj koji ti se više sviđa", "Tippe auf das, was dir besser gefällt", "Toca el que prefieras", "Toque no que preferir", "Touche celui que tu préfères"],
    ["More Modern", "Modernije", "Moderner", "Más moderno", "Mais moderno", "Plus moderne"],
    ["More Trustworthy", "Pouzdanije", "Vertrauenswürdiger", "Más confiable", "Mais confiável", "Plus fiable"],
    ["Cleaner Look", "Čistiji izgled", "Klareres Design", "Aspecto más limpio", "Visual mais limpo", "Look plus épuré"],
    ["Community votes so far (simulated)", "Glasovi zajednice do sada (simulirano)", "Bisherige Community-Stimmen (simuliert)", "Votos de la comunidad hasta ahora (simulado)", "Votos da comunidade até agora (simulado)", "Votes de la communauté jusqu'ici (simulé)"],
    ["Why? Tap one reason (optional)", "Zašto? Dodirni jedan razlog (opciono)", "Warum? Tippe einen Grund an (optional)", "¿Por qué? Toca un motivo (opcional)", "Por quê? Toque em um motivo (opcional)", "Pourquoi ? Touche une raison (facultatif)"],
    ["That was not the right option. Quality check: please read the instruction and try again.", "To nije bila prava opcija. Provera kvaliteta: pročitaj uputstvo i pokušaj ponovo.", "Das war nicht die richtige Option. Qualitätsprüfung: Bitte lies die Anweisung und versuche es erneut.", "Esa no era la opción correcta. Control de calidad: lee la instrucción e inténtalo de nuevo.", "Essa não era a opção certa. Verificação de qualidade: leia a instrução e tente de novo.", "Ce n'était pas la bonne option. Contrôle de qualité : lis la consigne et réessaie."],
    ["Community result", "Rezultat zajednice", "Community-Ergebnis", "Resultado de la comunidad", "Resultado da comunidade", "Résultat de la communauté"],
    ["🪙 Claim +{#} Coins", "🪙 Preuzmi +{#} novčića", "🪙 +{#} Münzen abholen", "🪙 Reclamar +{#} monedas", "🪙 Resgatar +{#} moedas", "🪙 Récupérer +{#} pièces"],
    ["Come back tomorrow to see the community result and claim", "Vrati se sutra da vidiš rezultat zajednice i preuzmeš", "Komm morgen wieder, um das Community-Ergebnis zu sehen und abzuholen:", "Vuelve mañana para ver el resultado de la comunidad y reclamar", "Volte amanhã para ver o resultado da comunidade e resgatar", "Reviens demain voir le résultat de la communauté et récupérer"],
    ["Claimed", "Preuzeto", "Abgeholt", "Reclamado", "Resgatado", "Récupéré"],
    ["Claim +{#} Coins when you see the result. Everyone earns the same, whichever option you picked.", "Preuzmi +{#} novčića kad vidiš rezultat. Svi zarađuju isto, bez obzira koju opciju si izabrao.", "Hol dir +{#} Münzen, wenn du das Ergebnis siehst. Alle verdienen gleich viel, egal welche Option du gewählt hast.", "Reclama +{#} monedas al ver el resultado. Todos ganan lo mismo, elijas la opción que elijas.", "Resgate +{#} moedas ao ver o resultado. Todos ganham o mesmo, qualquer que seja a opção escolhida.", "Récupère +{#} pièces en voyant le résultat. Tout le monde gagne autant, quelle que soit l'option choisie."],
    ["Pick a finalist, earn +{#}", "Izaberi finalistu, zaradi +{#}", "Wähle einen Finalisten, verdiene +{#}", "Elige un finalista, gana +{#}", "Escolha um finalista, ganhe +{#}", "Choisis un finaliste, gagne +{#}"],
    ["+50 for your pick, +150 when you see the result. Same for everyone.", "+50 za tvoj izbor, +150 kad vidiš rezultat. Isto za sve.", "+50 für deine Wahl, +150, wenn du das Ergebnis siehst. Für alle gleich.", "+50 por tu elección, +150 al ver el resultado. Igual para todos.", "+50 pela sua escolha, +150 ao ver o resultado. Igual para todos.", "+50 pour ton choix, +150 en voyant le résultat. Pareil pour tout le monde."],
    ["Your tournament result is revealed the next day, and everyone earns the same bonus.", "Rezultat turnira se otkriva sledećeg dana, a svi zarađuju isti bonus.", "Dein Turnierergebnis wird am nächsten Tag enthüllt, und alle erhalten denselben Bonus.", "El resultado del torneo se revela al día siguiente y todos ganan el mismo bono.", "O resultado do torneio é revelado no dia seguinte e todos ganham o mesmo bônus.", "Le résultat du tournoi est révélé le lendemain et tout le monde gagne le même bonus."],
    ["+50, and +150 tomorrow", "+50, i +150 sutra", "+50 und +150 morgen", "+50 y +150 mañana", "+50 e +150 amanhã", "+50, et +150 demain"],
    ["The community has voted.", "Zajednica je glasala.", "Die Community hat abgestimmt.", "La comunidad ha votado.", "A comunidade votou.", "La communauté a voté."],
    ["Yesterday's Brand Tournament has closed. Open the app to see the community result and claim your Coins.", "Jučerašnji turnir brendova je završen. Otvori aplikaciju da vidiš rezultat zajednice i preuzmeš novčiće.", "Das gestrige Marken-Turnier ist beendet. Öffne die App, um das Community-Ergebnis zu sehen und deine Münzen abzuholen.", "El torneo de marcas de ayer ha terminado. Abre la app para ver el resultado de la comunidad y reclamar tus monedas.", "O torneio de marcas de ontem terminou. Abra o app para ver o resultado da comunidade e resgatar suas moedas.", "Le tournoi de marques d'hier est terminé. Ouvre l'appli pour voir le résultat de la communauté et récupérer tes pièces."],
    ["See the community result of your tournament pick and claim your bonus.", "Vidi rezultat zajednice za svoj izbor na turniru i preuzmi bonus.", "Sieh dir das Community-Ergebnis deiner Turnierwahl an und hol dir deinen Bonus.", "Mira el resultado de la comunidad de tu elección y reclama tu bono.", "Veja o resultado da comunidade da sua escolha e resgate seu bônus.", "Vois le résultat de la communauté pour ton choix et récupère ton bonus."],
    ["See how the community voted and claim your bonus.", "Vidi kako je zajednica glasala i preuzmi bonus.", "Sieh, wie die Community abgestimmt hat, und hol dir deinen Bonus.", "Mira cómo votó la comunidad y reclama tu bono.", "Veja como a comunidade votou e resgate seu bônus.", "Vois comment la communauté a voté et récupère ton bonus."],
    ["💰 How you earn & get paid", "💰 Kako zarađuješ i dobijaš isplatu", "💰 So verdienst du und wirst bezahlt", "💰 Cómo ganas y cobras", "💰 Como você ganha e recebe", "💰 Comment tu gagnes et es payé"],
    ["Why we pay you", "Zašto te plaćamo", "Warum wir dich bezahlen", "Por qué te pagamos", "Por que pagamos você", "Pourquoi nous te payons"],
    ["Brands and agencies pay to test their logos, ads and packaging before launching campaigns. We share that revenue, plus ad revenue, with you for honest 5-second feedback.", "Brendovi i agencije plaćaju da testiraju logoe, reklame i ambalažu pre pokretanja kampanja. Taj prihod, i prihod od reklama, delimo sa tobom za iskrene povratne informacije od 5 sekundi.", "Marken und Agenturen zahlen dafür, Logos, Anzeigen und Verpackungen vor Kampagnenstart zu testen. Diese Einnahmen, plus Werbeeinnahmen, teilen wir mit dir für ehrliches 5-Sekunden-Feedback.", "Las marcas y agencias pagan por probar sus logotipos, anuncios y envases antes de lanzar campañas. Compartimos esos ingresos, más los de publicidad, contigo por una opinión honesta de 5 segundos.", "Marcas e agências pagam para testar logotipos, anúncios e embalagens antes de lançar campanhas. Dividimos essa receita, mais a de anúncios, com você por um feedback honesto de 5 segundos.", "Les marques et agences paient pour tester leurs logos, pubs et emballages avant de lancer des campagnes. Nous partageons ces revenus, plus ceux de la pub, avec toi pour un avis honnête de 5 secondes."],
    ["Two ways to win", "Dva načina da pobediš", "Zwei Wege zu gewinnen", "Dos formas de ganar", "Duas formas de ganhar", "Deux façons de gagner"],
    ["Redeem a $10 gift card or virtual Visa at 20,000 Coins. PayPal and more unlock at Senior.", "Direktna isplata od $10 za 20,000 novčića (PayPal, Amazon ili virtuelna Visa) kad dostigneš Senior nivo.", "Direkte $10-Auszahlung bei 20.000 Münzen (PayPal, Amazon oder virtuelle Visa), sobald du Senior erreichst.", "Cobro directo de $10 por 20.000 monedas (PayPal, Amazon o Visa virtual) al llegar al nivel Senior.", "Saque direto de $10 por 20.000 moedas (PayPal, Amazon ou Visa virtual) ao chegar ao nível Sênior.", "Retrait direct de 10 $ à 50 000 pièces (PayPal, Amazon ou Visa virtuelle) une fois le niveau Senior atteint."],
    ["Pro tip", "Savet", "Profi-Tipp", "Consejo", "Dica", "Astuce"],
    ["Keep your daily streak for up to 2.0x Coins, and vote carefully: quality checks protect your rewards.", "Čuvaj dnevni niz za do 2.0x novčića i glasaj pažljivo: provere kvaliteta štite tvoje nagrade.", "Halte deinen täglichen Streak für bis zu 2,0x Münzen und stimme sorgfältig ab: Qualitätsprüfungen schützen deine Belohnungen.", "Mantén tu racha diaria para hasta 2,0x monedas y vota con cuidado: los controles de calidad protegen tus recompensas.", "Mantenha sua sequência diária para até 2,0x moedas e vote com cuidado: as verificações de qualidade protegem suas recompensas.", "Garde ta série quotidienne pour jusqu'à 2,0x pièces et vote avec soin : les contrôles de qualité protègent tes récompenses."],
    ["Avatar colour", "Boja avatara", "Avatar-Farbe", "Color del avatar", "Cor do avatar", "Couleur de l'avatar"],
    ["No photo uploads, to keep your profile private. Pick a colour for your badge.", "Bez otpremanja fotografija, da tvoj profil ostane privatan. Izaberi boju za svoj bedž.", "Keine Foto-Uploads, damit dein Profil privat bleibt. Wähle eine Farbe für dein Abzeichen.", "Sin subir fotos, para mantener tu perfil privado. Elige un color para tu insignia.", "Sem envio de fotos, para manter seu perfil privado. Escolha uma cor para seu selo.", "Pas de photos, pour garder ton profil privé. Choisis une couleur pour ton badge."],
    ["How the two sides connect", "Kako su dve strane povezane", "So hängen beide Seiten zusammen", "Cómo se conectan los dos lados", "Como os dois lados se conectam", "Comment les deux côtés sont reliés"],
    ["Brands", "Brendovi", "Marken", "Marcas", "Marcas", "Marques"],
    ["Set two options and pay per vote", "Postavi dve opcije i plaćaj po glasu", "Lege zwei Optionen fest und zahle pro Stimme", "Define dos opciones y paga por voto", "Defina duas opções e pague por voto", "Définis deux options et paie par vote"],
    ["BrandPulse", "BrandPulse", "BrandPulse", "BrandPulse", "BrandPulse", "BrandPulse"],
    ["Shows the test in the Brand Lab and filters bots", "Prikazuje test u Brand Lab-u i filtrira botove", "Zeigt den Test im Brand Lab und filtert Bots", "Muestra la prueba en el Brand Lab y filtra bots", "Mostra o teste no Brand Lab e filtra bots", "Affiche le test dans le Brand Lab et filtre les bots"],
    ["Players", "Igrači", "Spieler", "Jugadores", "Jogadores", "Joueurs"],
    ["Vote in 5 seconds and earn Coins", "Glasaju za 5 sekundi i zarađuju novčiće", "Stimmen in 5 Sekunden ab und verdienen Münzen", "Votan en 5 segundos y ganan monedas", "Votam em 5 segundos e ganham moedas", "Votent en 5 secondes et gagnent des pièces"],
    ["Brand fees fund the players' rewards. Results flow back to the brand as a clear winner.", "Naknade brendova finansiraju nagrade igrača. Rezultat se vraća brendu kao jasan pobednik.", "Markengebühren finanzieren die Belohnungen der Spieler. Das Ergebnis geht als klarer Gewinner an die Marke zurück.", "Las tarifas de las marcas financian las recompensas de los jugadores. El resultado vuelve a la marca como un ganador claro.", "As taxas das marcas financiam as recompensas dos jogadores. O resultado volta à marca como um vencedor claro.", "Les frais des marques financent les récompenses des joueurs. Le résultat revient à la marque sous forme de gagnant clair."],
    ["PROTOTYPE", "PROTOTIP", "PROTOTYP", "PROTOTIPO", "PROTÓTIPO", "PROTOTYPE"],
    ["A first sketch of a future business portal. The focus of this prototype is the player app.", "Prva skica budućeg portala za firme. Fokus ovog prototipa je aplikacija za igrače.", "Eine erste Skizze eines künftigen Business-Portals. Der Fokus dieses Prototyps liegt auf der Spieler-App.", "Un primer boceto de un futuro portal para empresas. El foco de este prototipo es la app para jugadores.", "Um primeiro esboço de um futuro portal para empresas. O foco deste protótipo é o app para jogadores.", "Une première esquisse d'un futur portail entreprises. Ce prototype se concentre sur l'appli des joueurs."],
    ["Market", "Tržište", "Markt", "Mercado", "Mercado", "Marché"],
    ["All markets", "Sva tržišta", "Alle Märkte", "Todos los mercados", "Todos os mercados", "Tous les marchés"],
    ["Number of votes", "Broj glasova", "Anzahl der Stimmen", "Número de votos", "Número de votos", "Nombre de votes"],
    ["50 votes · $25", "50 glasova · $25", "50 Stimmen · $25", "50 votos · $25", "50 votos · $25", "50 votes · 25 $"],
    ["100 votes · $50", "100 glasova · $50", "100 Stimmen · $50", "100 votos · $50", "100 votos · $50", "100 votes · 50 $"],
    ["250 votes · $125", "250 glasova · $125", "250 Stimmen · $125", "250 votos · $125", "250 votos · $125", "250 votes · 125 $"],
    ["Launch demo test (simulated)", "Pokreni demo test (simulirano)", "Demo-Test starten (simuliert)", "Lanzar prueba demo (simulada)", "Lançar teste demo (simulado)", "Lancer le test démo (simulé)"],
    ["Your test now also appears in the Brand Lab feed for players.", "Tvoj test se sada prikazuje i igračima u Brand Lab-u.", "Dein Test erscheint jetzt auch im Brand-Lab-Feed für Spieler.", "Tu prueba aparece ahora también en el Brand Lab para los jugadores.", "Seu teste agora também aparece no Brand Lab para os jogadores.", "Ton test apparaît maintenant aussi dans le Brand Lab pour les joueurs."],
    ["New players take part in the weekly draw. Reach Senior level to unlock direct vouchers. Keep voting honestly and keep your streak.", "Novi igrači učestvuju u nedeljnom izvlačenju. Dostigni Senior nivo da otključaš direktne vaučere. Nastavi da glasaš iskreno i čuvaj svoj niz.", "Neue Spieler nehmen an der Wochenverlosung teil. Erreiche das Senior-Level, um direkte Gutscheine freizuschalten. Stimme weiter ehrlich ab und halte deinen Streak.", "Los jugadores nuevos participan en el sorteo semanal. Alcanza el nivel Senior para desbloquear vales directos. Sigue votando con honestidad y mantén tu racha.", "Jogadores novos participam do sorteio semanal. Alcance o nível Sênior para desbloquear vales diretos. Continue votando com honestidade e mantenha sua sequência.", "Les nouveaux joueurs participent au tirage hebdomadaire. Atteins le niveau Senior pour débloquer les bons directs. Continue de voter honnêtement et garde ta série."],
    ["Levels", "Nivoi", "Level", "Niveles", "Níveis", "Niveaux"],
    ["⭐ Levels", "⭐ Nivoi", "⭐ Level", "⭐ Niveles", "⭐ Níveis", "⭐ Niveaux"],
    ["Junior: prove your effort and accuracy. Senior: become a Trusted Reviewer. Elite: Top Researcher. Brands pay for honest opinions, so the more you are trusted, the more paid work reaches you, and the whole team earns.", "Glasaj iskreno i vraćaj se često da otključaš bolje nagrade.", "Stimme ehrlich ab und komm oft wieder, um bessere Belohnungen freizuschalten.", "Vota con honestidad y vuelve a menudo para desbloquear mejores recompensas.", "Vote com honestidade e volte sempre para desbloquear melhores recompensas.", "Vote honnêtement et reviens souvent pour débloquer de meilleures récompenses."],
    ["See how levels work", "Vidi kako nivoi rade", "So funktionieren Level", "Mira cómo funcionan los niveles", "Veja como os níveis funcionam", "Voir comment fonctionnent les niveaux"],
    ["Next: ", "Sledeći: ", "Nächstes: ", "Siguiente: ", "Próximo: ", "Suivant : "],
    ["Next:", "Sledeći:", "Nächstes:", "Siguiente:", "Próximo:", "Suivant :"],
    ["How to earn XP", "Kako se zarađuje XP", "So verdienst du XP", "Cómo ganar XP", "Como ganhar XP", "Comment gagner de l'XP"],
    ["XP is the total of all Coins you have ever earned. Spending Coins never lowers your level.", "XP je zbir svih novčića koje si ikada zaradio. Trošenje novčića nikad ne snižava tvoj nivo.", "XP ist die Summe aller jemals verdienten Münzen. Das Ausgeben von Münzen senkt nie dein Level.", "La XP es el total de monedas que has ganado. Gastar monedas nunca baja tu nivel.", "XP é o total de moedas que você já ganhou. Gastar moedas nunca reduz seu nível.", "L'XP est le total de toutes les pièces gagnées. Dépenser des pièces ne baisse jamais ton niveau."],
    ["Check in every day", "Prijavi se svaki dan", "Checke jeden Tag ein", "Haz check-in cada día", "Faça check-in todo dia", "Fais ton check-in chaque jour"],
    ["Keeps your streak alive and pays +50 Coins", "Održava tvoj niz i donosi +50 novčića", "Hält deinen Streak am Leben und bringt +50 Münzen", "Mantiene tu racha y da +50 monedas", "Mantém sua sequência e rende +50 moedas", "Maintient ta série et rapporte +50 pièces"],
    ["Vote in the Brand Lab", "Glasaj u Brand Lab-u", "Stimme im Brand Lab ab", "Vota en el Brand Lab", "Vote no Brand Lab", "Vote dans le Brand Lab"],
    ["Logo and slogan votes pay +15 Coins each, plus a finish bonus", "Glasovi za logoe i slogane donose po +15 novčića, plus bonus za završetak", "Logo- und Slogan-Votes bringen je +15 Münzen, plus Abschlussbonus", "Los votos de logotipos y eslóganes dan +15 monedas cada uno, más un bono final", "Votos em logotipos e slogans rendem +15 moedas cada, mais um bônus final", "Les votes de logos et slogans rapportent +15 pièces chacun, plus un bonus final"],
    ["Pick a tournament finalist", "Izaberi finalistu turnira", "Wähle einen Turnier-Finalisten", "Elige un finalista del torneo", "Escolha um finalista do torneio", "Choisis un finaliste du tournoi"],
    ["+50 Coins now, and a bonus when the result is revealed", "+50 novčića odmah, i bonus kada se rezultat otkrije", "+50 Münzen sofort und ein Bonus, wenn das Ergebnis enthüllt wird", "+50 monedas ahora y un bono cuando se revele el resultado", "+50 moedas agora e um bônus quando o resultado for revelado", "+50 pièces tout de suite, et un bonus quand le résultat est révélé"],
    ["Finish all 4 tasks", "Završi sva 4 zadatka", "Erledige alle 4 Aufgaben", "Completa las 4 tareas", "Conclua as 4 tarefas", "Termine les 4 tâches"],
    ["Opens the Daily Chest for +250 Coins", "Otvara dnevni sanduk za +250 novčića", "Öffnet die Tagestruhe für +250 Münzen", "Abre el cofre diario por +250 monedas", "Abre o baú diário por +250 moedas", "Ouvre le coffre quotidien pour +250 pièces"],
    ["LEVEL 1", "NIVO 1", "LEVEL 1", "NIVEL 1", "NÍVEL 1", "NIVEAU 1"],
    ["LEVEL 2", "NIVO 2", "LEVEL 2", "NIVEL 2", "NÍVEL 2", "NIVEAU 2"],
    ["LEVEL 3", "NIVO 3", "LEVEL 3", "NIVEL 3", "NÍVEL 3", "NIVEAU 3"],
    ["YOU ARE HERE", "OVDE SI", "DU BIST HIER", "ESTÁS AQUÍ", "VOCÊ ESTÁ AQUI", "TU ES ICI"],
    ["DONE", "ZAVRŠENO", "ERLEDIGT", "HECHO", "CONCLUÍDO", "TERMINÉ"],
    ["How to get there", "Kako da stigneš", "So kommst du dorthin", "Cómo llegar", "Como chegar lá", "Comment y arriver"],
    ["What you get", "Šta dobijaš", "Das bekommst du", "Qué recibes", "O que você ganha", "Ce que tu obtiens"],
    ["Everyone starts here.", "Svi počinju ovde.", "Hier fangen alle an.", "Todos empiezan aquí.", "Todos começam aqui.", "Tout le monde commence ici."],
    ["XP needed", "Potrebno XP", "Benötigte XP", "XP necesaria", "XP necessária", "XP requise"],
    ["Best streak needed", "Potreban najbolji niz", "Benötigter bester Streak", "Mejor racha necesaria", "Melhor sequência necessária", "Meilleure série requise"],
    ["About", "Oko", "Etwa", "Unos", "Cerca de", "Environ"],
    ["days at roughly 600 Coins a day (estimate)", "dana uz oko 600 novčića dnevno (procena)", "Tage bei etwa 600 Münzen pro Tag (Schätzung)", "días con unas 600 monedas al día (estimación)", "dias com cerca de 600 moedas por dia (estimativa)", "jours à environ 600 pièces par jour (estimation)"],
    ["Level requirements are prototype settings and would be tuned with real player data. Paid invites depend on brand orders and are not daily or guaranteed. In the live product, Elite also checks steady accuracy across paid rounds.", "Uslovi za nivoe su podešavanja prototipa i podešavali bi se prema podacima pravih igrača.", "Die Level-Anforderungen sind Prototyp-Einstellungen und würden mit echten Spielerdaten angepasst.", "Los requisitos de nivel son ajustes del prototipo y se afinarían con datos de jugadores reales.", "Os requisitos de nível são configurações do protótipo e seriam ajustados com dados de jogadores reais.", "Les conditions de niveau sont des réglages du prototype et seraient ajustées avec de vraies données de joueurs."],
    ["Weekly Prize Draw", "Nedeljno izvlačenje poklon kartica od $500", "Wöchentliche $500-Geschenkkarten-Verlosung", "Sorteo semanal de tarjetas regalo de $500", "Sorteio semanal de vales-presente de $500", "Tirage hebdomadaire de cartes cadeaux de 500 $"],
    ["Daily spin wheel", "Dnevni točak sreće", "Tägliches Glücksrad", "Ruleta diaria", "Roleta diária", "Roue quotidienne"],
    ["All 4 daily tasks and the tournament", "Sva 4 dnevna zadatka i turnir", "Alle 4 Tagesaufgaben und das Turnier", "Las 4 tareas diarias y el torneo", "As 4 tarefas diárias e o torneio", "Les 4 tâches quotidiennes et le tournoi"],
    ["Everything from Junior", "Sve iz nivoa Junior", "Alles aus Junior", "Todo lo de Junior", "Tudo do Júnior", "Tout ce qu'offre Junior"],
    ["$10 voucher at 20,000 Coins (Amazon, PayPal or virtual Visa)", "Vaučer od $10 za 20,000 novčića (Amazon, PayPal ili virtuelna Visa)", "$10-Gutschein für 20.000 Münzen (Amazon, PayPal oder virtuelle Visa)", "Vale de $10 por 20.000 monedas (Amazon, PayPal o Visa virtual)", "Vale de $10 por 20.000 moedas (Amazon, PayPal ou Visa virtual)", "Bon de 10 $ pour 50 000 pièces (Amazon, PayPal ou Visa virtuelle)"],
    ["Priority email invites for new brand tests", "Prioritetni mejl pozivi za nove testove brendova", "Bevorzugte E-Mail-Einladungen zu neuen Markentests", "Invitaciones prioritarias por correo a nuevas pruebas de marca", "Convites prioritários por e-mail para novos testes de marca", "Invitations prioritaires par e-mail aux nouveaux tests de marque"],
    ["Everything from Senior", "Sve iz nivoa Senior", "Alles aus Senior", "Todo lo de Senior", "Tudo do Sênior", "Tout ce qu'offre Senior"],
    ["Lower cash-out: $5 voucher at 10,000 Coins", "Niža isplata: vaučer od $5 za 10,000 novčića", "Niedrigere Auszahlung: $5-Gutschein für 10.000 Münzen", "Cobro menor: vale de $5 por 10.000 monedas", "Saque menor: vale de $5 por 10.000 moedas", "Retrait plus bas : bon de 5 $ pour 25 000 pièces"],
    ["1.2x Coins on every vote", "1.2x novčića za svaki glas", "1,2x Münzen für jede Stimme", "1,2x monedas en cada voto", "1,2x moedas em cada voto", "1,2x pièces à chaque vote"],
    ["First access to paid brand tests", "Prvi pristup plaćenim testovima brendova", "Erster Zugang zu bezahlten Markentests", "Primer acceso a pruebas de marca de pago", "Primeiro acesso a testes de marca pagos", "Premier accès aux tests de marque payants"],
    ["Level:", "Nivo:", "Level:", "Nivel:", "Nível:", "Niveau :"],
    ["🎁 ${#} Gift Card, guaranteed", "🎁 Poklon kartica od ${#}, zagarantovano", "🎁 ${#}-Geschenkkarte, garantiert", "🎁 Tarjeta regalo de ${#}, garantizada", "🎁 Vale-presente de ${#}, garantido", "🎁 Carte cadeau de ${#}, garantie"],
    ["Save {#} Coins and redeem a ${#} voucher. No luck needed.", "Sakupi {#} novčića i iskoristi vaučer od ${#}. Sreća ti ne treba.", "Spare {#} Münzen und löse einen ${#}-Gutschein ein. Kein Glück nötig.", "Ahorra {#} monedas y canjea un vale de ${#}. No necesitas suerte.", "Guarde {#} moedas e resgate um vale de ${#}. Sem depender de sorte.", "Économise {#} pièces et échange un bon de ${#}. Pas besoin de chance."],
    ["YOUR LEVEL", "TVOJ NIVO", "DEIN LEVEL", "TU NIVEL", "SEU NÍVEL", "TON NIVEAU"],
    ["Level up to unlock more rewards", "Napreduj da otključaš više nagrada", "Steige auf, um mehr Belohnungen freizuschalten", "Sube de nivel para desbloquear más recompensas", "Suba de nível para desbloquear mais recompensas", "Monte en niveau pour débloquer plus de récompenses"],
    ["Honest, loyal voters unlock better rewards. XP is the total of all Coins you have ever earned, so spending Coins never lowers your level.", "Iskreni i verni glasači otključavaju bolje nagrade. XP je zbir svih novčića koje si ikada zaradio, pa trošenje novčića nikad ne snižava tvoj nivo.", "Ehrliche, treue Abstimmer schalten bessere Belohnungen frei. XP ist die Summe aller jemals verdienten Münzen, daher senkt das Ausgeben von Münzen nie dein Level.", "Los votantes honestos y leales desbloquean mejores recompensas. La XP es el total de monedas que has ganado, así que gastar monedas nunca baja tu nivel.", "Votantes honestos e leais desbloqueiam melhores recompensas. XP é o total de moedas que você já ganhou, então gastar moedas nunca reduz seu nível.", "Les votants honnêtes et fidèles débloquent de meilleures récompenses. L'XP est le total de toutes les pièces gagnées, donc dépenser des pièces ne baisse jamais ton niveau."],
    ["Junior", "Junior", "Junior", "Junior", "Júnior", "Junior"],
    ["Senior", "Senior", "Senior", "Senior", "Sênior", "Senior"],
    ["Elite", "Elite", "Elite", "Élite", "Elite", "Élite"],
    ["Starting level", "Početni nivo", "Startlevel", "Nivel inicial", "Nível inicial", "Niveau de départ"],
    ["Weekly Prize Draw", "Nedeljno izvlačenje od $500 i dnevni točak", "Wöchentliche $500-Verlosung und das tägliche Glücksrad", "Sorteo semanal de $500 y la ruleta diaria", "Sorteio semanal de $500 e a roleta diária", "Tirage hebdomadaire de 500 $ et la roue quotidienne"],
    ["Unlocks $10 vouchers", "Otključava vaučere od $10", "Schaltet $10-Gutscheine frei", "Desbloquea vales de $10", "Desbloqueia vales de $10", "Débloque les bons de 10 $"],
    ["$5 vouchers, 1.2x Coins and priority brand tests", "Vaučeri od $5, 1.2x novčića i prioritetni testovi brendova", "$5-Gutscheine, 1,2x Münzen und bevorzugte Markentests", "Vales de $5, 1,2x monedas y pruebas de marca prioritarias", "Vales de $5, 1,2x moedas e testes de marca prioritários", "Bons de 5 $, 1,2x pièces et tests de marque prioritaires"],
    ["Starting level", "Početni nivo", "Startlevel", "Nivel inicial", "Nível inicial", "Niveau de départ"],
    ["LOCKED · Senior level", "ZAKLJUČANO · Senior nivo", "GESPERRT · Senior-Level", "BLOQUEADO · nivel Senior", "BLOQUEADO · nível Sênior", "VERROUILLÉ · niveau Senior"],
    ["🔒 Direct vouchers", "🔒 Direktni vaučeri", "🔒 Direkte Gutscheine", "🔒 Vales directos", "🔒 Vales diretos", "🔒 Bons directs"],
    ["Top level reached. Thank you for being an honest voter!", "Dostigao si najviši nivo. Hvala što glasaš iskreno!", "Höchstes Level erreicht. Danke, dass du ehrlich abstimmst!", "Has alcanzado el nivel máximo. ¡Gracias por votar con honestidad!", "Nível máximo alcançado. Obrigado por votar com honestidade!", "Niveau maximum atteint. Merci de voter honnêtement !"],
    ["Reach Senior level to unlock vouchers", "Dostigni Senior nivo da otključaš vaučere", "Erreiche das Senior-Level, um Gutscheine freizuschalten", "Alcanza el nivel Senior para desbloquear vales", "Alcance o nível Sênior para desbloquear vales", "Atteins le niveau Senior pour débloquer les bons"],
    ["⬆️ Demo: Level Up", "⬆️ Demo: podigni nivo", "⬆️ Demo: Level aufsteigen", "⬆️ Demo: subir de nivel", "⬆️ Demo: subir de nível", "⬆️ Démo : monter de niveau"],
    ["See the Rewards tab for what each level unlocks.", "U kartici Nagrade vidi šta svaki nivo otključava.", "Im Tab Belohnungen siehst du, was jedes Level freischaltet.", "En la pestaña Recompensas verás qué desbloquea cada nivel.", "Na aba Recompensas veja o que cada nível desbloqueia.", "Dans l'onglet Récompenses, vois ce que chaque niveau débloque."],
    ["Senior level · {#} Coins", "Senior nivo · {#} novčića", "Senior-Level · {#} Münzen", "Nivel Senior · {#} monedas", "Nível Sênior · {#} moedas", "Niveau Senior · {#} pièces"],
    ["Level: ", "Nivo: ", "Level: ", "Nivel: ", "Nível: ", "Niveau : "],
    ["Next: ", "Sledeći: ", "Nächstes: ", "Siguiente: ", "Próximo: ", "Suivant : "],
    ["{#} XP + {#}-day best streak", "{#} XP + najbolji niz od {#} dana", "{#} XP + bester {#}-Tage-Streak", "{#} XP + mejor racha de {#} días", "{#} XP + melhor sequência de {#} dias", "{#} XP + meilleure série de {#} jours"],
    ["Reach Senior ({#} XP) to unlock PayPal and more payout methods. Gift cards are open now, and you can enter the weekly draw.", "Dostigni Senior ({#} XP) da otključaš vaučere od $10. Do tada učestvuj u nedeljnom izvlačenju.", "Erreiche Senior ({#} XP), um $10-Gutscheine freizuschalten. Bis dahin nimm an der Wochenverlosung teil.", "Alcanza Senior ({#} XP) para desbloquear vales de $10. Mientras tanto, participa en el sorteo semanal.", "Alcance Sênior ({#} XP) para desbloquear vales de $10. Até lá, participe do sorteio semanal.", "Atteins Senior ({#} XP) pour débloquer les bons de 10 $. D'ici là, participe au tirage hebdomadaire."],
    ["🎉 Level up! You are now ", "🎉 Nivo podignut! Sada si ", "🎉 Level-Up! Du bist jetzt ", "🎉 ¡Subiste de nivel! Ahora eres ", "🎉 Subiu de nível! Agora você é ", "🎉 Niveau supérieur ! Tu es maintenant "],
    ["🎉 Level up! You are now {#}", "🎉 Nivo podignut!", "🎉 Level-Up!", "🎉 ¡Subiste de nivel!", "🎉 Subiu de nível!", "🎉 Niveau supérieur !"],
    ["🏢 For Brands", "🏢 Za brendove", "🏢 Für Marken", "🏢 Para marcas", "🏢 Para marcas", "🏢 Pour les marques"],
    ["For brands", "Za brendove", "Für Marken", "Para marcas", "Para marcas", "Pour les marques"],
    ["Logos, names and slogans", "Logoi, nazivi i slogani", "Logos, Namen und Slogans", "Logotipos, nombres y eslóganes", "Logotipos, nomes e slogans", "Logos, noms et slogans"],
    ["{#} Coins to go for a ${#} gift card.", "Još {#} novčića do poklon kartice od ${#}.", "Noch {#} Münzen bis zur ${#}-Geschenkkarte.", "Faltan {#} monedas para una tarjeta regalo de ${#}.", "Faltam {#} moedas para um vale-presente de ${#}.", "Encore {#} pièces pour une carte cadeau de ${#}."],
    ["Brand votes cast", "Glasova za brendove", "Abgegebene Marken-Votes", "Votos de marca emitidos", "Votos de marca enviados", "Votes de marque exprimés"],
    ["Tournament picks", "Izbori na turniru", "Turnier-Tipps", "Elecciones del torneo", "Escolhas do torneio", "Choix du tournoi"],
    ["Vote on logos, names and slogans, pick the daily tournament finalist and come back tomorrow to see if you won. Earn Coins every day and cash out via PayPal, Virtual Visa or gift cards. No screen-outs, ever.", "Glasaj za logoe, nazive i slogane, izaberi finalistu dnevnog turnira i vrati se sutra da vidiš da li si pobedio. Zaradi novčiće i iskoristi ih za poklon kartice.", "Stimme über Logos, Namen und Slogans ab, wähle den Finalisten des Tagesturniers und komm morgen wieder, um zu sehen, ob du gewonnen hast. Sammle Münzen und löse Geschenkkarten ein.", "Vota logotipos, nombres y eslóganes, elige al finalista del torneo diario y vuelve mañana para ver si ganaste. Gana monedas y canjéalas por tarjetas regalo.", "Vote em logotipos, nomes e slogans, escolha o finalista do torneio diário e volte amanhã para ver se você ganhou. Ganhe moedas e resgate vales-presente.", "Vote pour des logos, des noms et des slogans, choisis le finaliste du tournoi du jour et reviens demain voir si tu as gagné. Gagne des pièces et échange-les contre des cartes cadeaux."],
    ["A or B?", "A ili B?", "A oder B?", "¿A o B?", "A ou B?", "A ou B ?"],
    ["VOTE", "GLASAJ", "ABSTIMMEN", "VOTA", "VOTE", "VOTER"],
    ["Create a free account and confirm your email.", "Napravi besplatan nalog i potvrdi e-poštu.", "Erstelle ein kostenloses Konto und bestätige deine E-Mail.", "Crea una cuenta gratis y confirma tu correo.", "Crie uma conta grátis e confirme seu e-mail.", "Crée un compte gratuit et confirme ton e-mail."],
    ["Compare logos, names and slogans. Every honest vote earns Coins.", "Uporedi logoe, nazive i slogane. Svaki iskren glas donosi novčiće.", "Vergleiche Logos, Namen und Slogans. Jede ehrliche Stimme bringt Münzen.", "Compara logotipos, nombres y eslóganes. Cada voto honesto da monedas.", "Compare logotipos, nomes e slogans. Cada voto honesto rende moedas.", "Compare des logos, des noms et des slogans. Chaque vote honnête rapporte des pièces."],
    ["See if your tournament pick won and claim your bonus.", "Vidi da li je tvoj izbor pobedio i preuzmi bonus.", "Sieh nach, ob deine Turnierwahl gewonnen hat, und hol dir deinen Bonus.", "Mira si tu elección ganó el torneo y reclama tu bono.", "Veja se sua escolha ganhou o torneio e resgate seu bônus.", "Vois si ton choix a gagné le tournoi et récupère ton bonus."],
    ["Write your test", "Napiši svoj test", "Schreibe deinen Test", "Escribe tu prueba", "Escreva seu teste", "Rédige ton test"],
    ["Two options and one question.", "Dve opcije i jedno pitanje.", "Zwei Optionen und eine Frage.", "Dos opciones y una pregunta.", "Duas opções e uma pergunta.", "Deux options et une question."],
    ["Players vote", "Igrači glasaju", "Spieler stimmen ab", "Los jugadores votan", "Os jogadores votam", "Les joueurs votent"],
    ["Attention checks filter bots.", "Provere pažnje filtriraju botove.", "Aufmerksamkeitsprüfungen filtern Bots.", "Los controles de atención filtran bots.", "Verificações de atenção filtram bots.", "Des contrôles d'attention filtrent les bots."],
    ["Get the result", "Dobij rezultat", "Ergebnis erhalten", "Recibe el resultado", "Receba o resultado", "Reçois le résultat"],
    ["A clear winner with vote shares.", "Jasan pobednik sa udelima glasova.", "Ein klarer Gewinner mit Stimmanteilen.", "Un ganador claro con porcentajes de votos.", "Um vencedor claro com percentuais de votos.", "Un gagnant clair avec les parts de votes."],
    ["YOUR TEST · SIMULATED RESULT", "TVOJ TEST · SIMULIRANI REZULTAT", "DEIN TEST · SIMULIERTES ERGEBNIS", "TU PRUEBA · RESULTADO SIMULADO", "SEU TESTE · RESULTADO SIMULADO", "TON TEST · RÉSULTAT SIMULÉ"],
    ["{#} votes in {#} minutes (simulated). {#} votes removed by bot filters. Cost: ${#} (${#} per vote). Your test now also appears in the Brand Lab feed for players.", "{#} glasova za {#} minuta (simulirano). {#} glasova uklonili su filteri za botove. Cena: ${#} (${#} po glasu). Tvoj test sada se prikazuje i igračima u Brand Lab-u.", "{#} Stimmen in {#} Minuten (simuliert). {#} Stimmen durch Bot-Filter entfernt. Kosten: ${#} (${#} pro Stimme). Dein Test erscheint jetzt auch im Brand-Lab-Feed für Spieler.", "{#} votos en {#} minutos (simulado). {#} votos eliminados por filtros de bots. Coste: ${#} (${#} por voto). Tu prueba aparece ahora también en el Brand Lab para los jugadores.", "{#} votos em {#} minutos (simulado). {#} votos removidos por filtros de bots. Custo: ${#} (${#} por voto). Seu teste agora também aparece no Brand Lab para os jogadores.", "{#} votes en {#} minutes (simulé). {#} votes supprimés par les filtres anti-bots. Coût : ${#} (${#} par vote). Ton test apparaît maintenant aussi dans le Brand Lab pour les joueurs."],
    ["Launch a demo test", "Pokreni demo test", "Demo-Test starten", "Lanza una prueba demo", "Lance um teste demo", "Lance un test démo"],
    ["Brand name", "Naziv brenda", "Markenname", "Nombre de la marca", "Nome da marca", "Nom de la marque"],
    ["Question", "Pitanje", "Frage", "Pregunta", "Pergunta", "Question"],
    ["Launch test (${#} simulated)", "Pokreni test (${#}, simulirano)", "Test starten (${#}, simuliert)", "Lanzar prueba (${#}, simulado)", "Lançar teste (${#}, simulado)", "Lancer le test (${#}, simulé)"],
    ["Why brands use it", "Zašto ga brendovi koriste", "Warum Marken es nutzen", "Por qué lo usan las marcas", "Por que as marcas usam", "Pourquoi les marques l'utilisent"],
    ["Fast:", "Brzo:", "Schnell:", "Rápido:", "Rápido:", "Rapide :"],
    ["about {#} minutes for {#} votes.", "oko {#} minuta za {#} glasova.", "etwa {#} Minuten für {#} Stimmen.", "unos {#} minutos para {#} votos.", "cerca de {#} minutos para {#} votos.", "environ {#} minutes pour {#} votes."],
    ["Clean data:", "Čisti podaci:", "Saubere Daten:", "Datos limpios:", "Dados limpos:", "Données propres :"],
    ["attention checks, disposable-email blocking, device and IP limits, and a phone check before cash-out.", "provere pažnje, blokiranje jednokratnih e-adresa, ograničenja uređaja i IP adrese i provera telefona pre isplate.", "Aufmerksamkeitsprüfungen, Sperre für Wegwerf-E-Mails, Geräte- und IP-Limits und eine Telefonprüfung vor der Auszahlung.", "controles de atención, bloqueo de correos desechables, límites de dispositivo e IP y verificación telefónica antes del cobro.", "verificações de atenção, bloqueio de e-mails descartáveis, limites de dispositivo e IP e verificação por telefone antes do saque.", "contrôles d'attention, blocage des e-mails jetables, limites d'appareil et d'IP et vérification par téléphone avant le retrait."],
    ["Simple:", "Jednostavno:", "Einfach:", "Sencillo:", "Simples:", "Simple :"],
    ["no long survey, just a clear A or B.", "bez duge ankete, samo jasno A ili B.", "keine lange Umfrage, nur ein klares A oder B.", "sin encuestas largas, solo una A o B clara.", "sem pesquisas longas, apenas um A ou B claro.", "pas de long sondage, juste un A ou B clair."],
    ["e.g. Northwind Coffee", "npr. Northwind Coffee", "z. B. Northwind Coffee", "p. ej., Northwind Coffee", "ex.: Northwind Coffee", "p. ex. Northwind Coffee"],
    ["Which slogan sounds better?", "Koji slogan zvuči bolje?", "Welcher Slogan klingt besser?", "¿Qué eslogan suena mejor?", "Qual slogan soa melhor?", "Quel slogan sonne mieux ?"],
    ["Wake up to better.", "Probudi se za bolje.", "Wach auf für Besseres.", "Despierta a algo mejor.", "Acorde para algo melhor.", "Réveille-toi pour mieux."],
    ["Small batch, big mornings.", "Mala serija, veliki jutra.", "Kleine Charge, große Morgen.", "Lotes pequeños, grandes mañanas.", "Pequenos lotes, grandes manhãs.", "Petites séries, grands matins."],
    ["For Brands", "Za brendove", "Für Marken", "Para marcas", "Para marcas", "Pour les marques"],
    ["{#}-SECOND VOTES · DAILY TOURNAMENTS · REWARDS", "GLASANJA ZA {#} SEKUNDI · DNEVNI TURNIRI · NAGRADE", "{#}-SEKUNDEN-VOTES · TÄGLICHE TURNIERE · BELOHNUNGEN", "VOTOS DE {#} SEGUNDOS · TORNEOS DIARIOS · RECOMPENSAS", "VOTOS DE {#} SEGUNDOS · TORNEIOS DIÁRIOS · RECOMPENSAS", "VOTES EN {#} SECONDES · TOURNOIS QUOTIDIENS · RÉCOMPENSES"],
    ["Shape tomorrow's brands in {#} seconds. Get rewarded.", "Oblikuj brendove sutrašnjice za {#} sekundi. Budi nagrađen.", "Gestalte die Marken von morgen in {#} Sekunden. Werde belohnt.", "Da forma a las marcas del mañana en {#} segundos. Recibe recompensas.", "Molde as marcas de amanhã em {#} segundos. Seja recompensado.", "Façonne les marques de demain en {#} secondes. Sois récompensé."],
    ["Start Voting Free", "Počni da glasaš besplatno", "Kostenlos abstimmen", "Empieza a votar gratis", "Comece a votar grátis", "Commence à voter gratuitement"],
    ["🏢 For Brands: Launch a Test", "🏢 Za brendove: pokreni test", "🏢 Für Marken: Test starten", "🏢 Para marcas: lanza una prueba", "🏢 Para marcas: lance um teste", "🏢 Pour les marques : lancer un test"],
    ["Free to play. {#}+.", "Besplatno. {#}+.", "Kostenlos. {#}+.", "Gratis. {#}+.", "Grátis. {#}+.", "Gratuit. {#}+."],
    [". Coins are a virtual currency, earned for honest feedback, never for clicking ads.", ". Novčići su virtuelna valuta, zarađuju se za iskrene povratne informacije, nikad za klikove na reklame.", ". Münzen sind eine virtuelle Währung, die man für ehrliches Feedback verdient, nie für Klicks auf Werbung.", ". Las monedas son una moneda virtual que se gana con opiniones honestas, nunca por hacer clic en anuncios.", ". As moedas são uma moeda virtual, ganhas com feedback honesto, nunca por clicar em anúncios.", ". Les pièces sont une monnaie virtuelle, gagnée avec des avis honnêtes, jamais en cliquant sur des pubs."],
    ["🏆 ${#} weekly prize pool", "🏆 Nedeljni fond nagrada od ${#}", "🏆 ${#} Wochen-Preispool", "🏆 Bolsa semanal de ${#}", "🏆 Prêmio semanal de ${#}", "🏆 Cagnotte hebdomadaire de ${#}"],
    ["⚡ {#}-second votes", "⚡ Glasanja od {#} sekundi", "⚡ {#}-Sekunden-Votes", "⚡ Votos de {#} segundos", "⚡ Votos de {#} segundos", "⚡ Votes de {#} secondes"],
    ["✅ {#} quick tasks a day", "✅ {#} brza zadatka dnevno", "✅ {#} schnelle Aufgaben pro Tag", "✅ {#} tareas rápidas al día", "✅ {#} tarefas rápidas por dia", "✅ {#} tâches rapides par jour"],
    ["🚫 No survey screen-outs", "🚫 Bez isključivanja iz anketa", "🚫 Keine Umfrage-Ausschlüsse", "🚫 Sin descartes de encuestas", "🚫 Sem desqualificações de pesquisas", "🚫 Aucune exclusion de sondage"],
    ["Sign up & verify", "Registruj se i potvrdi", "Registrieren & bestätigen", "Regístrate y verifica", "Cadastre-se e confirme", "Inscris-toi et vérifie"],
    ["Vote in {#} seconds", "Glasaj za {#} sekundi", "Stimme in {#} Sekunden ab", "Vota en {#} segundos", "Vote em {#} segundos", "Vote en {#} secondes"],
    ["Come back tomorrow", "Vrati se sutra", "Komm morgen wieder", "Vuelve mañana", "Volte amanhã", "Reviens demain"],
    ["For Brands: test in {#} minutes", "Za brendove: test za {#} minuta", "Für Marken: Test in {#} Minuten", "Para marcas: prueba en {#} minutos", "Para marcas: teste em {#} minutos", "Pour les marques : test en {#} minutes"],
    ["Brand tasks", "Zadaci za brendove", "Marken-Aufgaben", "Tareas de marca", "Tarefas de marca", "Tâches de marque"],
    ["Tournament", "Turnir", "Turnier", "Torneo", "Torneio", "Tournoi"],
    ["🧪 Vote now (+{#} Coins)", "🧪 Glasaj odmah (+{#} novčića)", "🧪 Jetzt abstimmen (+{#} Münzen)", "🧪 Vota ahora (+{#} monedas)", "🧪 Vote agora (+{#} moedas)", "🧪 Vote maintenant (+{#} pièces)"],
    ["Pick a finalist, win +{#}", "Izaberi finalistu, osvoji +{#}", "Wähle einen Finalisten, gewinne +{#}", "Elige un finalista, gana +{#}", "Escolha um finalista, ganhe +{#}", "Choisis un finaliste, gagne +{#}"],
    ["+{#} and +{#} if it wins Coins", "+{#} i +{#} ako pobedi novčića", "+{#} und +{#}, wenn sie gewinnt Münzen", "+{#} y +{#} si gana monedas", "+{#} e +{#} se ganhar moedas", "+{#} et +{#} si il gagne pièces"],
    ["Your pick is locked in", "Tvoj izbor je zaključan", "Deine Wahl ist gespeichert", "Tu elección está guardada", "Sua escolha está salva", "Ton choix est enregistré"],
    ["Your pick:", "Tvoj izbor:", "Deine Wahl:", "Tu elección:", "Sua escolha:", "Ton choix :"],
    ["Winner:", "Pobednik:", "Gewinner:", "Ganador:", "Vencedor:", "Gagnant :"],
    ["🎉 Your pick won!", "🎉 Tvoj izbor je pobedio!", "🎉 Deine Wahl hat gewonnen!", "🎉 ¡Tu elección ganó!", "🎉 Sua escolha ganhou!", "🎉 Ton choix a gagné !"],
    ["🏆 Claim +{#} Coins", "🏆 Preuzmi +{#} novčića", "🏆 +{#} Münzen abholen", "🏆 Reclamar +{#} monedas", "🏆 Resgatar +{#} moedas", "🏆 Récupérer +{#} pièces"],
    ["📥 Inbox (simulated)", "📥 Prijemno sanduče (simulirano)", "📥 Posteingang (simuliert)", "📥 Bandeja de entrada (simulada)", "📥 Caixa de entrada (simulada)", "📥 Boîte de réception (simulée)"],
    ["Subject: 🏆 Your Brand Tournament result is in!", "Tema: 🏆 Rezultat tvog turnira brendova je stigao!", "Betreff: 🏆 Dein Marken-Turnier-Ergebnis ist da!", "Asunto: 🏆 ¡Ya está el resultado de tu torneo de marcas!", "Assunto: 🏆 O resultado do seu torneio de marcas chegou!", "Objet : 🏆 Le résultat de ton tournoi de marques est arrivé !"],
    ["Unsubscribe in {#} click", "Odjavi se jednim klikom", "Mit {#} Klick abbestellen", "Cancela con {#} clic", "Cancele com {#} clique", "Désinscris-toi en {#} clic"],
    ["Launch a {#}-vote A/B test for", "Pokreni A/B test od {#} glasova za", "Starte einen A/B-Test mit {#} Stimmen für", "Lanza una prueba A/B de {#} votos por", "Lance um teste A/B de {#} votos por", "Lance un test A/B de {#} votes pour"],
    ["(${#} per vote). Real people vote in about five seconds each, and bot-filtered results arrive in about {#} minutes. This is a demo: nothing is charged and results are simulated.", "(${#} po glasu). Pravi ljudi glasaju oko pet sekundi, a rezultati filtrirani od botova stižu za oko {#} minuta. Ovo je demo: ništa se ne naplaćuje, a rezultati su simulirani.", "(${#} pro Stimme). Echte Menschen stimmen in etwa fünf Sekunden ab, und bot-gefilterte Ergebnisse kommen in etwa {#} Minuten. Dies ist eine Demo: Es wird nichts berechnet, und die Ergebnisse sind simuliert.", "(${#} por voto). Personas reales votan en unos cinco segundos y los resultados sin bots llegan en unos {#} minutos. Es una demo: no se cobra nada y los resultados son simulados.", "(${#} por voto). Pessoas reais votam em cerca de cinco segundos e os resultados sem bots chegam em cerca de {#} minutos. Isto é uma demo: nada é cobrado e os resultados são simulados.", "(${#} par vote). De vraies personnes votent en environ cinq secondes, et les résultats filtrés des bots arrivent en environ {#} minutes. Ceci est une démo : rien n'est facturé et les résultats sont simulés."],
    ["Vote", "Glas", "Stimme", "Voto", "Voto", "Vote"],
    ["Task complete", "Zadatak završen", "Aufgabe abgeschlossen", "Tarea completada", "Tarefa concluída", "Tâche terminée"],
    ["Tournament pick", "Izbor na turniru", "Turnier-Tipp", "Elección del torneo", "Escolha do torneio", "Choix du tournoi"],
    ["Tournament winner", "Pobednik turnira", "Turniergewinner", "Ganador del torneo", "Vencedor do torneio", "Gagnant du tournoi"],
    ["Thanks for voting", "Hvala na glasanju", "Danke fürs Abstimmen", "Gracias por votar", "Obrigado por votar", "Merci d'avoir voté"],
    ["Yes, email me when my Brand Tournament result is ready so I can claim my bonus Coins (CAN-SPAM &amp; GDPR compliant: unsubscribe in {#} click anytime). <span class=\"muted\">(optional)</span>", "Da, pošaljite mi e-poštu kada rezultat mog turnira brendova bude spreman da bih preuzeo bonus novčiće (u skladu sa CAN-SPAM i GDPR: odjava jednim klikom u bilo kom trenutku). <span class=\"muted\">(opciono)</span>", "Ja, schickt mir eine E-Mail, wenn mein Marken-Turnier-Ergebnis bereit ist, damit ich meine Bonus-Münzen abholen kann (CAN-SPAM- und DSGVO-konform: jederzeit mit {#} Klick abbestellen). <span class=\"muted\">(optional)</span>", "Sí, envíame un correo cuando el resultado de mi torneo de marcas esté listo para reclamar mis monedas de bono (cumple CAN-SPAM y RGPD: cancela con {#} clic cuando quieras). <span class=\"muted\">(opcional)</span>", "Sim, envie um e-mail quando o resultado do meu torneio de marcas estiver pronto para eu resgatar minhas moedas bônus (em conformidade com CAN-SPAM e GDPR: cancele com {#} clique quando quiser). <span class=\"muted\">(opcional)</span>", "Oui, envoyez-moi un e-mail quand le résultat de mon tournoi de marques est prêt pour que je récupère mes pièces bonus (conforme CAN-SPAM et RGPD : désinscription en {#} clic à tout moment). <span class=\"muted\">(facultatif)</span>"],
    ["Tournament result emails (unsubscribe anytime)", "E-poruke o rezultatu turnira (odjava u bilo kom trenutku)", "Turnierergebnis-E-Mails (jederzeit abbestellbar)", "Correos con el resultado del torneo (cancela cuando quieras)", "E-mails com o resultado do torneio (cancele quando quiser)", "E-mails de résultat du tournoi (désinscription à tout moment)"],
    ["BRAND LAB", "BRAND LAB", "BRAND LAB", "BRAND LAB", "BRAND LAB", "BRAND LAB"],
    ["Which one would you pick?", "Koji bi ti izabrao?", "Welches würdest du wählen?", "¿Cuál elegirías?", "Qual você escolheria?", "Lequel choisirais-tu ?"],
    ["Choose your favourite brand design in 5 seconds. Your vote helps brands, and you earn Coins.", "Izaberi omiljeni dizajn brenda za 5 sekundi. Tvoj glas pomaže brendovima, a ti zarađuješ novčiće.", "Wähle dein Lieblingsdesign einer Marke in 5 Sekunden. Deine Stimme hilft Marken, und du verdienst Münzen.", "Elige tu diseño de marca favorito en 5 segundos. Tu voto ayuda a las marcas y tú ganas monedas.", "Escolha seu design de marca favorito em 5 segundos. Seu voto ajuda as marcas e você ganha moedas.", "Choisis ton design de marque préféré en 5 secondes. Ton vote aide les marques, et tu gagnes des pièces."],
    ["🗳️ Vote now (+{#} Coins)", "🗳️ Glasaj odmah (+{#} novčića)", "🗳️ Jetzt abstimmen (+{#} Münzen)", "🗳️ Vota ahora (+{#} monedas)", "🗳️ Vote agora (+{#} moedas)", "🗳️ Vote maintenant (+{#} pièces)"],
    ["👋 Hi,", "👋 Zdravo,", "👋 Hallo,", "👋 ¡Hola,", "👋 Olá,", "👋 Salut,"],
    ["Overview", "Pregled", "Übersicht", "Resumen", "Visão geral", "Aperçu"],
    ["Dashboard", "Kontrolna tabla", "Dashboard", "Panel", "Painel", "Tableau de bord"],
    ["Games & tasks", "Igre i zadaci", "Spiele & Aufgaben", "Juegos y tareas", "Jogos e tarefas", "Jeux et tâches"],
    ["Games", "Igre", "Spiele", "Juegos", "Jogos", "Jeux"],
    ["Earn more", "Zaradi više", "Mehr verdienen", "Gana más", "Ganhe mais", "Gagne plus"],
    ["Earn More", "Zaradi više", "Mehr verdienen", "Gana más", "Ganhe mais", "Gagne plus"],
    ["My account", "Moj nalog", "Mein Konto", "Mi cuenta", "Minha conta", "Mon compte"],
    ["📊 Business & Ad Model", "📊 Poslovni i reklamni model", "📊 Geschäfts- & Werbemodell", "📊 Modelo de negocio y publicidad", "📊 Modelo de negócio e anúncios", "📊 Modèle économique et publicitaire"],
    ["🔊 Sound on", "🔊 Zvuk uključen", "🔊 Ton an", "🔊 Sonido activado", "🔊 Som ligado", "🔊 Son activé"],
    ["🔇 Sound off", "🔇 Zvuk isključen", "🔇 Ton aus", "🔇 Sonido desactivado", "🔇 Som desligado", "🔇 Son désactivé"],
    ["🚪 Log out", "🚪 Odjavi se", "🚪 Abmelden", "🚪 Cerrar sesión", "🚪 Sair", "🚪 Se déconnecter"],
    ["Here is your day at a glance.", "Evo tvog dana na prvi pogled.", "Hier ist dein Tag auf einen Blick.", "Aquí tienes tu día de un vistazo.", "Aqui está o seu dia num relance.", "Voici ta journée en un coup d'œil."],
    ["Puzzles and quick games", "Zagonetke i brze igre", "Rätsel und Schnellspiele", "Acertijos y juegos rápidos", "Enigmas e jogos rápidos", "Énigmes et jeux rapides"],
    ["{#} of {#} done", "{#} od {#} završeno", "{#} von {#} erledigt", "{#} de {#} completadas", "{#} de {#} concluídas", "{#} sur {#} terminées"],
    ["Pick your favourite, {#} taps", "Izaberi omiljeno, {#} dodira", "Wähle deinen Favoriten, {#} Taps", "Elige tu favorito, {#} toques", "Escolha o seu favorito, {#} toques", "Choisis ton favori, {#} appuis"],
    ["Ways to earn and tips", "Načini zarade i saveti", "Verdienmöglichkeiten und Tipps", "Formas de ganar y consejos", "Formas de ganhar e dicas", "Façons de gagner et astuces"],
    ["🎁 Your next reward", "🎁 Tvoja sledeća nagrada", "🎁 Deine nächste Belohnung", "🎁 Tu próxima recompensa", "🎁 Sua próxima recompensa", "🎁 Ta prochaine récompense"],
    ["You unlocked the ${#} gift card!", "Otključao si poklon karticu od ${#}!", "Du hast die ${#}-Geschenkkarte freigeschaltet!", "¡Has desbloqueado la tarjeta regalo de ${#}!", "Você desbloqueou o vale-presente de ${#}!", "Tu as débloqué la carte cadeau de ${#} !"],
    ["Open Rewards", "Otvori nagrade", "Belohnungen öffnen", "Abrir recompensas", "Abrir recompensas", "Ouvrir les récompenses"],
    ["Day streak", "Dana u nizu", "Tage in Folge", "Días seguidos", "Dias seguidos", "Jours d'affilée"],
    ["Menu", "Meni", "Menü", "Menú", "Menu", "Menu"],
    ["Close menu", "Zatvori meni", "Menü schließen", "Cerrar menú", "Fechar menu", "Fermer le menu"],
    ["Sections", "Odeljci", "Bereiche", "Secciones", "Seções", "Sections"],
    ["💡 Earn More", "💡 Zaradi više", "💡 Mehr verdienen", "💡 Gana más", "💡 Ganhe mais", "💡 Gagne plus"],
    ["Simple ways to collect more Coins, plus tips to keep your streak.", "Jednostavni načini da skupiš više novčića, plus saveti da sačuvaš niz.", "Einfache Wege, mehr Münzen zu sammeln, plus Tipps für deine Serie.", "Formas sencillas de conseguir más monedas, y consejos para mantener tu racha.", "Formas simples de juntar mais moedas, e dicas para manter sua sequência.", "Des moyens simples de gagner plus de pièces, et des astuces pour garder ta série."],
    ["🎯 Your goals", "🎯 Tvoji ciljevi", "🎯 Deine Ziele", "🎯 Tus objetivos", "🎯 Suas metas", "🎯 Tes objectifs"],
    ["Weekly ${#} Drop", "Nedeljno izvlačenje od ${#}", "Wöchentliche ${#}-Verlosung", "Sorteo semanal de ${#}", "Sorteio semanal de ${#}", "Tirage hebdomadaire de ${#}"],
    ["Earn Coins every day. Each Coin this week is one more entry.", "Zaradi novčiće svaki dan. Svaki novčić ove nedelje je još jedan ulaz.", "Sammle jeden Tag Münzen. Jede Münze dieser Woche ist ein weiterer Eintrag.", "Gana monedas cada día. Cada moneda de esta semana es una participación más.", "Ganhe moedas todo dia. Cada moeda desta semana é mais uma chance.", "Gagne des pièces chaque jour. Chaque pièce de la semaine est une participation de plus."],
    ["This week:", "Ove nedelje:", "Diese Woche:", "Esta semana:", "Esta semana:", "Cette semaine :"],
    ["entries", "ulaza", "Einträge", "participaciones", "participações", "participations"],
    ["${#} voucher", "Vaučer od ${#}", "${#}-Gutschein", "Cupón de ${#}", "Vale de ${#}", "Bon de ${#}"],
    ["Save {#} Coins and redeem it any time.", "Sačuvaj {#} novčića i iskoristi ga bilo kada.", "Spare {#} Münzen und löse ihn jederzeit ein.", "Ahorra {#} monedas y canjéalo cuando quieras.", "Junte {#} moedas e resgate quando quiser.", "Économise {#} pièces et échange-le quand tu veux."],
    ["🔥 Streak bonuses", "🔥 Bonusi za niz", "🔥 Serien-Boni", "🔥 Bonos de racha", "🔥 Bônus de sequência", "🔥 Bonus de série"],
    ["Check in every day. Reach a day to unlock the bonus. You are on day", "Prijavi se svaki dan. Dostigni dan da otključaš bonus. Ti si na danu", "Melde dich jeden Tag an. Erreiche einen Tag, um den Bonus freizuschalten. Du bist an Tag", "Entra cada día. Llega a un día para desbloquear el bono. Estás en el día", "Faça check-in todo dia. Chegue a um dia para desbloquear o bônus. Você está no dia", "Connecte-toi chaque jour. Atteins un jour pour débloquer le bonus. Tu es au jour"],
    [". Your multiplier also grows by {#}x per day, up to {#}x.", ". Tvoj množilac takođe raste za {#}x dnevno, do {#}x.", ". Dein Multiplikator wächst außerdem um {#}x pro Tag, bis zu {#}x.", ". Tu multiplicador también crece {#}x por día, hasta {#}x.", ". Seu multiplicador também cresce {#}x por dia, até {#}x.", ". Ton multiplicateur augmente aussi de {#}x par jour, jusqu'à {#}x."],
    ["Streak", "Niz", "Serie", "Racha", "Sequência", "Série"],
    ["Progress", "Napredak", "Fortschritt", "Progreso", "Progresso", "Progression"],
    ["Bonus", "Bonus", "Bonus", "Bono", "Bônus", "Bonus"],
    ["Day {#}", "Dan {#}", "Tag {#}", "Día {#}", "Dia {#}", "Jour {#}"],
    ["+{#} Coins", "+{#} novčića", "+{#} Münzen", "+{#} monedas", "+{#} moedas", "+{#} pièces"],
    ["Ways to earn", "Načini zarade", "So verdienst du", "Formas de ganar", "Formas de ganhar", "Façons de gagner"],
    ["Daily check-in", "Dnevna prijava", "Täglicher Check-in", "Registro diario", "Check-in diário", "Connexion quotidienne"],
    ["Open the app once a day.", "Otvori aplikaciju jednom dnevno.", "Öffne die App einmal am Tag.", "Abre la app una vez al día.", "Abra o app uma vez por dia.", "Ouvre l'appli une fois par jour."],
    ["Matchstick puzzles", "Zagonetke sa šibicama", "Streichholzrätsel", "Acertijos de cerillas", "Enigmas de palitos", "Énigmes d'allumettes"],
    ["Move one stick to fix the equation.", "Pomeri jednu šibicu da ispraviš jednačinu.", "Bewege ein Holz, um die Gleichung zu korrigieren.", "Mueve una cerilla para corregir la ecuación.", "Mova um palito para corrigir a equação.", "Déplace une allumette pour corriger l'équation."],
    ["+{#} to +{#}", "+{#} do +{#}", "+{#} bis +{#}", "+{#} a +{#}", "+{#} a +{#}", "+{#} à +{#}"],
    ["Use the clues to find the code.", "Iskoristi tragove da pronađeš šifru.", "Finde den Code mit den Hinweisen.", "Usa las pistas para encontrar el código.", "Use as pistas para achar o código.", "Utilise les indices pour trouver le code."],
    ["Quick games", "Brze igre", "Schnellspiele", "Juegos rápidos", "Jogos rápidos", "Jeux rapides"],
    ["Odd One Out and Sequence Memory.", "Pronađi uljeza i Sekvenca pamćenja.", "Außenseiter finden und Sequenz-Gedächtnis.", "El intruso y Memoria de secuencia.", "O diferente e Memória de sequência.", "L'intrus et Mémoire de séquence."],
    ["A/B Votes", "A/B glasanja", "A/B-Abstimmungen", "Votaciones A/B", "Votações A/B", "Votes A/B"],
    ["Choose the design you prefer, {#} taps.", "Izaberi dizajn koji ti se više sviđa, {#} dodira.", "Wähle das Design, das dir besser gefällt, {#} Taps.", "Elige el diseño que prefieras, {#} toques.", "Escolha o design que preferir, {#} toques.", "Choisis le design que tu préfères, {#} appuis."],
    ["Daily spin", "Dnevno okretanje", "Täglicher Dreh", "Giro diario", "Giro diário", "Tour quotidien"],
    ["A free spin with a chance for a boost or shield.", "Besplatno okretanje sa šansom za pojačanje ili štit.", "Ein kostenloser Dreh mit Chance auf Boost oder Schild.", "Un giro gratis con opción a impulso o escudo.", "Um giro grátis com chance de impulso ou escudo.", "Un tour gratuit avec une chance d'obtenir un boost ou un bouclier."],
    ["📋 Go to Daily Tasks", "📋 Idi na dnevne zadatke", "📋 Zu den täglichen Aufgaben", "📋 Ir a las tareas diarias", "📋 Ir para as tarefas diárias", "📋 Aller aux tâches quotidiennes"],
    ["Tips", "Saveti", "Tipps", "Consejos", "Dicas", "Astuces"],
    ["🔥 Keep your streak.", "🔥 Sačuvaj svoj niz.", "🔥 Halte deine Serie.", "🔥 Mantén tu racha.", "🔥 Mantenha sua sequência.", "🔥 Garde ta série."],
    ["A longer streak raises your multiplier, up to {#}x.", "Duži niz povećava množilac, do {#}x.", "Eine längere Serie erhöht deinen Multiplikator, bis zu {#}x.", "Una racha más larga sube tu multiplicador, hasta {#}x.", "Uma sequência maior aumenta seu multiplicador, até {#}x.", "Une série plus longue augmente ton multiplicateur, jusqu'à {#}x."],
    ["🛡️ Use a Streak Shield.", "🛡️ Iskoristi štit za niz.", "🛡️ Nutze einen Serien-Schild.", "🛡️ Usa un escudo de racha.", "🛡️ Use um escudo de sequência.", "🛡️ Utilise un bouclier de série."],
    ["It saves your streak if you miss a day.", "Čuva tvoj niz ako propustiš dan.", "Er rettet deine Serie, wenn du einen Tag verpasst.", "Salva tu racha si te saltas un día.", "Ele salva sua sequência se você perder um dia.", "Il sauve ta série si tu manques un jour."],
    ["⏱️ Five minutes is enough.", "⏱️ Pet minuta je dovoljno.", "⏱️ Fünf Minuten reichen.", "⏱️ Cinco minutos bastan.", "⏱️ Cinco minutos bastam.", "⏱️ Cinq minutes suffisent."],
    ["Finish all {#} daily tasks for the full bonus.", "Završi svih {#} dnevnih zadataka za pun bonus.", "Erledige alle {#} täglichen Aufgaben für den vollen Bonus.", "Completa las {#} tareas diarias para el bono completo.", "Conclua as {#} tarefas diárias para o bônus completo.", "Termine les {#} tâches quotidiennes pour le bonus complet."],
    ["🎁 Two ways to win.", "🎁 Dva načina da pobediš.", "🎁 Zwei Wege zu gewinnen.", "🎁 Dos formas de ganar.", "🎁 Duas formas de ganhar.", "🎁 Deux façons de gagner."],
    ["Enter the Weekly ${#} Drop, or save {#} Coins for a ${#} voucher.", "Uđi u nedeljno izvlačenje od ${#}, ili sačuvaj {#} novčića za vaučer od ${#}.", "Nimm an der wöchentlichen ${#}-Verlosung teil oder spare {#} Münzen für einen ${#}-Gutschein.", "Entra en el sorteo semanal de ${#}, o ahorra {#} monedas para un cupón de ${#}.", "Participe do sorteio semanal de ${#}, ou junte {#} moedas para um vale de ${#}.", "Participe au tirage hebdomadaire de ${#}, ou économise {#} pièces pour un bon de ${#}."],
    ["📤 Invite friends.", "📤 Pozovi prijatelje.", "📤 Lade Freunde ein.", "📤 Invita a amigos.", "📤 Convide amigos.", "📤 Invite des amis."],
    ["Share your link from your Profile.", "Podeli svoj link iz Profila.", "Teile deinen Link aus deinem Profil.", "Comparte tu enlace desde tu Perfil.", "Compartilhe seu link pelo Perfil.", "Partage ton lien depuis ton Profil."],
    ["🎮 Games", "🎮 Igre", "🎮 Spiele", "🎮 Juegos", "🎮 Jogos", "🎮 Jeux"],
    ["Pick a game, play for a minute, collect Coins.", "Izaberi igru, igraj minut, skupi novčiće.", "Wähle ein Spiel, spiele eine Minute, sammle Münzen.", "Elige un juego, juega un minuto y reúne monedas.", "Escolha um jogo, jogue por um minuto e junte moedas.", "Choisis un jeu, joue une minute, gagne des pièces."],
  ];
  /* Matchstick hints (shown with a light-bulb prefix); the numbers are literal because each daily set has its own hints */
  [
    ["Look at the + sign. Does it really need both of its sticks?", "Pogledaj znak +. Treba li mu zaista obe šibice?", "Sieh dir das +-Zeichen an. Braucht es wirklich beide Hölzer?", "Mira el signo +. ¿De verdad necesita sus dos cerillas?", "Olhe para o sinal +. Ele realmente precisa dos dois palitos?", "Regarde le signe +. A-t-il vraiment besoin de ses deux allumettes ?"],
    ["Take the upright stick out of the + and put it on the first number. What does 6 become?", "Izvadi uspravnu šibicu iz znaka + i stavi je na prvi broj. Šta postaje 6?", "Nimm das senkrechte Holz aus dem + und lege es an die erste Zahl. Was wird aus der 6?", "Saca la cerilla vertical del + y ponla en el primer número. ¿En qué se convierte el 6?", "Tire o palito vertical do + e coloque-o no primeiro número. Em que o 6 se transforma?", "Retire l'allumette verticale du + et pose-la sur le premier nombre. Que devient le 6 ?"],
    ["Solution: 6 + 4 = 4 becomes 8 - 4 = 4. The stick from the + moves into the 6, turning it into an 8.", "Rešenje: 6 + 4 = 4 postaje 8 - 4 = 4. Šibica iz znaka + prelazi u šesticu i pretvara je u osmicu.", "Lösung: 6 + 4 = 4 wird zu 8 - 4 = 4. Das Holz aus dem + wandert in die 6 und macht sie zu einer 8.", "Solución: 6 + 4 = 4 se convierte en 8 - 4 = 4. La cerilla del + pasa al 6 y lo convierte en un 8.", "Solução: 6 + 4 = 4 vira 8 - 4 = 4. O palito do + vai para o 6 e o transforma em 8.", "Solution : 6 + 4 = 4 devient 8 - 4 = 4. L'allumette du + passe dans le 6 et le transforme en 8."],
    ["One of the symbols can lose a stick without becoming invalid.", "Jedan od simbola može da izgubi šibicu a da ne postane neispravan.", "Eines der Zeichen kann ein Holz abgeben, ohne ungültig zu werden.", "Uno de los símbolos puede perder una cerilla sin dejar de ser válido.", "Um dos símbolos pode perder um palito sem se tornar inválido.", "L'un des symboles peut perdre une allumette sans devenir invalide."],
    ["A 5 becomes a 9 when you add one stick in the right place.", "Petica postaje devetka kada dodaš jednu šibicu na pravo mesto.", "Aus einer 5 wird eine 9, wenn du an der richtigen Stelle ein Holz hinzufügst.", "Un 5 se convierte en 9 si añades una cerilla en el lugar correcto.", "Um 5 vira 9 quando você adiciona um palito no lugar certo.", "Un 5 devient un 9 si tu ajoutes une allumette au bon endroit."],
    ["Solution: 5 + 7 = 2 becomes 9 - 7 = 2. The stick from the + goes to the top right of the 5.", "Rešenje: 5 + 7 = 2 postaje 9 - 7 = 2. Šibica iz znaka + ide gore desno na petici.", "Lösung: 5 + 7 = 2 wird zu 9 - 7 = 2. Das Holz aus dem + kommt oben rechts an die 5.", "Solución: 5 + 7 = 2 se convierte en 9 - 7 = 2. La cerilla del + va arriba a la derecha del 5.", "Solução: 5 + 7 = 2 vira 9 - 7 = 2. O palito do + vai para o canto superior direito do 5.", "Solution : 5 + 7 = 2 devient 9 - 7 = 2. L'allumette du + va en haut à droite du 5."],
    ["The stick does not have to leave its number.", "Šibica ne mora da napusti svoj broj.", "Das Holz muss seine Zahl nicht verlassen.", "La cerilla no tiene por qué salir de su número.", "O palito não precisa sair do seu número.", "L'allumette n'a pas besoin de quitter son nombre."],
    ["Move a stick inside the first number: a 2 can turn into a 3.", "Pomeri šibicu unutar prvog broja: dvojka može da postane trojka.", "Bewege ein Holz innerhalb der ersten Zahl: Aus einer 2 kann eine 3 werden.", "Mueve una cerilla dentro del primer número: un 2 puede convertirse en 3.", "Mova um palito dentro do primeiro número: um 2 pode virar 3.", "Déplace une allumette dans le premier nombre : un 2 peut devenir un 3."],
    ["Solution: 2 - 1 = 2 becomes 3 - 1 = 2. The bottom left stick of the 2 moves to the bottom right.", "Rešenje: 2 - 1 = 2 postaje 3 - 1 = 2. Donja leva šibica dvojke prelazi dole desno.", "Lösung: 2 - 1 = 2 wird zu 3 - 1 = 2. Das untere linke Holz der 2 wandert nach unten rechts.", "Solución: 2 - 1 = 2 se convierte en 3 - 1 = 2. La cerilla inferior izquierda del 2 pasa abajo a la derecha.", "Solução: 2 - 1 = 2 vira 3 - 1 = 2. O palito inferior esquerdo do 2 vai para o inferior direito.", "Solution : 2 - 1 = 2 devient 3 - 1 = 2. L'allumette en bas à gauche du 2 passe en bas à droite."],
    ["Two of the numbers can swap a stick between them.", "Dva broja mogu da razmene šibicu među sobom.", "Zwei der Zahlen können ein Holz untereinander tauschen.", "Dos de los números pueden intercambiar una cerilla entre ellos.", "Dois dos números podem trocar um palito entre si.", "Deux des nombres peuvent s'échanger une allumette."],
    ["Take a stick from the 9 and give it to the 6.", "Uzmi šibicu od devetke i daj je šestici.", "Nimm ein Holz von der 9 und gib es der 6.", "Toma una cerilla del 9 y dásela al 6.", "Pegue um palito do 9 e dê ao 6.", "Prends une allumette au 9 et donne-la au 6."],
    ["Solution: 3 + 9 = 6 becomes 3 + 5 = 8. The top right stick of the 9 jumps into the 6, making an 8.", "Rešenje: 3 + 9 = 6 postaje 3 + 5 = 8. Gornja desna šibica devetke skače u šesticu i pravi osmicu.", "Lösung: 3 + 9 = 6 wird zu 3 + 5 = 8. Das obere rechte Holz der 9 springt in die 6 und macht daraus eine 8.", "Solución: 3 + 9 = 6 se convierte en 3 + 5 = 8. La cerilla superior derecha del 9 salta al 6 y forma un 8.", "Solução: 3 + 9 = 6 vira 3 + 5 = 8. O palito superior direito do 9 pula para o 6, formando um 8.", "Solution : 3 + 9 = 6 devient 3 + 5 = 8. L'allumette en haut à droite du 9 saute dans le 6 et forme un 8."],
    ["The result is the odd one out. Can it change inside itself?", "Rezultat je taj koji odskače. Može li da se promeni sam u sebi?", "Das Ergebnis ist der Außenseiter. Kann es sich in sich selbst verändern?", "El resultado es el que desentona. ¿Puede cambiar dentro de sí mismo?", "O resultado é o diferente. Será que ele pode mudar por dentro?", "Le résultat est l'intrus. Peut-il changer en lui-même ?"],
    ["A 0 becomes a 6 when its top right stick drops to the middle.", "Nula postaje šestica kada njena gornja desna šibica spusti u sredinu.", "Aus einer 0 wird eine 6, wenn ihr oberes rechtes Holz in die Mitte rutscht.", "Un 0 se convierte en 6 cuando su cerilla superior derecha baja al centro.", "Um 0 vira 6 quando seu palito superior direito desce para o meio.", "Un 0 devient un 6 quand son allumette en haut à droite descend au milieu."],
    ["Solution: 1 + 5 = 0 becomes 1 + 5 = 6. The top right stick of the 0 moves to the middle.", "Rešenje: 1 + 5 = 0 postaje 1 + 5 = 6. Gornja desna šibica nule prelazi u sredinu.", "Lösung: 1 + 5 = 0 wird zu 1 + 5 = 6. Das obere rechte Holz der 0 wandert in die Mitte.", "Solución: 1 + 5 = 0 se convierte en 1 + 5 = 6. La cerilla superior derecha del 0 pasa al centro.", "Solução: 1 + 5 = 0 vira 1 + 5 = 6. O palito superior direito do 0 vai para o meio.", "Solution : 1 + 5 = 0 devient 1 + 5 = 6. L'allumette en haut à droite du 0 passe au milieu."],
    ["Look at the 0 and the 7: one can give, the other can take.", "Pogledaj nulu i sedmicu: jedna može da da, druga može da uzme.", "Sieh dir die 0 und die 7 an: Die eine kann abgeben, die andere aufnehmen.", "Mira el 0 y el 7: uno puede dar y el otro puede recibir.", "Olhe para o 0 e o 7: um pode dar, o outro pode receber.", "Regarde le 0 et le 7 : l'un peut donner, l'autre peut recevoir."],
    ["The top stick of the 7 can help the 0 become an 8.", "Gornja šibica sedmice može da pomogne da nula postane osmica.", "Das obere Holz der 7 kann helfen, die 0 zu einer 8 zu machen.", "La cerilla superior del 7 puede ayudar a que el 0 se convierta en 8.", "O palito superior do 7 pode ajudar o 0 a virar 8.", "L'allumette du haut du 7 peut aider le 0 à devenir un 8."],
    ["Solution: 9 - 0 = 7 becomes 9 - 8 = 1. The top of the 7 moves into the 0, making an 8, and the 7 becomes a 1.", "Rešenje: 9 - 0 = 7 postaje 9 - 8 = 1. Vrh sedmice prelazi u nulu i pravi osmicu, a sedmica postaje jedinica.", "Lösung: 9 - 0 = 7 wird zu 9 - 8 = 1. Das obere Holz der 7 wandert in die 0 und macht eine 8, die 7 wird zur 1.", "Solución: 9 - 0 = 7 se convierte en 9 - 8 = 1. La parte de arriba del 7 pasa al 0 y forma un 8, y el 7 se convierte en 1.", "Solução: 9 - 0 = 7 vira 9 - 8 = 1. O topo do 7 vai para o 0, formando um 8, e o 7 vira 1.", "Solution : 9 - 0 = 7 devient 9 - 8 = 1. Le haut du 7 passe dans le 0, ce qui forme un 8, et le 7 devient un 1."],
    ["Only one number needs to change, and it can do it alone.", "Samo jedan broj treba da se promeni, i može to sam.", "Nur eine Zahl muss sich ändern, und sie schafft das allein.", "Solo un número necesita cambiar, y puede hacerlo solo.", "Só um número precisa mudar, e ele consegue sozinho.", "Un seul nombre doit changer, et il peut le faire tout seul."],
    ["Move a stick inside the 5 so that it becomes a 3.", "Pomeri šibicu unutar petice tako da postane trojka.", "Bewege ein Holz innerhalb der 5, sodass sie zur 3 wird.", "Mueve una cerilla dentro del 5 para que se convierta en 3.", "Mova um palito dentro do 5 para que ele vire 3.", "Déplace une allumette dans le 5 pour qu'il devienne un 3."],
    ["Solution: 6 - 5 = 3 becomes 6 - 3 = 3. The top left stick of the 5 moves to the top right.", "Rešenje: 6 - 5 = 3 postaje 6 - 3 = 3. Gornja leva šibica petice prelazi gore desno.", "Lösung: 6 - 5 = 3 wird zu 6 - 3 = 3. Das obere linke Holz der 5 wandert nach oben rechts.", "Solución: 6 - 5 = 3 se convierte en 6 - 3 = 3. La cerilla superior izquierda del 5 pasa arriba a la derecha.", "Solução: 6 - 5 = 3 vira 6 - 3 = 3. O palito superior esquerdo do 5 vai para o superior direito.", "Solution : 6 - 5 = 3 devient 6 - 3 = 3. L'allumette en haut à gauche du 5 passe en haut à droite."],
    ["The first two numbers can trade a stick.", "Prva dva broja mogu da razmene šibicu.", "Die ersten beiden Zahlen können ein Holz tauschen.", "Los dos primeros números pueden intercambiar una cerilla.", "Os dois primeiros números podem trocar um palito.", "Les deux premiers nombres peuvent s'échanger une allumette."],
    ["Give the 0 a stick from the 8. What do they become?", "Daj nuli šibicu od osmice. Šta oni postaju?", "Gib der 0 ein Holz von der 8. Was werden sie?", "Dale al 0 una cerilla del 8. ¿En qué se convierten?", "Dê ao 0 um palito do 8. Em que eles se transformam?", "Donne au 0 une allumette du 8. Que deviennent-ils ?"],
    ["Solution: 0 - 8 = 2 becomes 8 - 6 = 2. The top right stick of the 8 moves into the middle of the 0.", "Rešenje: 0 - 8 = 2 postaje 8 - 6 = 2. Gornja desna šibica osmice prelazi u sredinu nule.", "Lösung: 0 - 8 = 2 wird zu 8 - 6 = 2. Das obere rechte Holz der 8 wandert in die Mitte der 0.", "Solución: 0 - 8 = 2 se convierte en 8 - 6 = 2. La cerilla superior derecha del 8 pasa al centro del 0.", "Solução: 0 - 8 = 2 vira 8 - 6 = 2. O palito superior direito do 8 vai para o meio do 0.", "Solution : 0 - 8 = 2 devient 8 - 6 = 2. L'allumette en haut à droite du 8 passe au milieu du 0."]
  ].forEach(r => TR.push(['💡 ' + r[0]].concat(r.slice(1).map(x => '💡 ' + x))));
  buildI18N();
  window.__i18nHas = s => { const k = s.replace(/\d[\d.,]*/g, '{#}'); return !!(I18N.sr[s] !== undefined || PAT.sr.some(p => p[0].test(s))) || k !== s && !!PAT.sr.some(p => p[0].test(s)); };
  function render() {
    const app = $('#app'), r = ui.route || 'home';
    app.className = r === 'app' ? 'app' : (r === 'home' || r === 'for-brands' || r === 'about' || LEGAL.indexOf(r) > -1) ? 'wide' : 'narrow';
    let html;
    if (r === 'app' && user) html = viewApp();
    else if (r === 'welcome-spin') html = viewWelcomeSpin();
    else if (r === 'signup') html = viewSignup();
    else if (r === 'login') html = viewLogin();
    else if (r === 'verify') html = viewVerify();
    else if (r === 'verified') html = viewVerified();
    else if (r === 'business-model') html = viewBusiness();
    else if (r === 'for-brands') html = viewBrands();
    else if (r === 'about') html = viewAbout();
    else if (DOCS[r]) html = viewLegal(r);
    else html = viewHome();
    app.innerHTML = html; applyLang();
    if (r === 'app' && user && user.verified && user.data.welcomeSpun && !user.data.welcomed) { user.data.welcomed = true; save(); showWelcome(); }
  }
  (function boot() {
    user = loadUser(); if (!user) session = null;
    const c = getConsent(); if (c) applyConsent(c);
    window.addEventListener('hashchange', route);
    /* demo hand-off from BrandPulse for Business: ?bptest=<base64 json> adds a Sponsored test */
    try {
      const sp = new URLSearchParams(location.search), q = sp.get('bptest') || sp.get('customTest');
      if (q) {
        const brand = importTest(q);
        if (brand) setTimeout(() => toast('New Brand Challenge from ' + brand + ' is on your dashboard.', true), 600);
        history.replaceState(null, '', location.pathname + location.hash);
      }
    } catch (e) { /* ignore malformed links */ }
    route(); cookieBanner();
  })();
})();
