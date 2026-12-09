/* KING MD V4 app — the Admin panel as real app screens.
   Dashboard (search for any tool, live numbers, alerts with a "+N new" badge), Statistics, Alerts, Users, Server Fleet, Premium,
   Databases and Reports are drawn here with the app's own parts. The rarer tools open the same tool of the website inside the app. */
(function () {
  'use strict';
  var KM = window.KM, $ = KM.$, $$ = KM.$$, ic = KM.ic, esc = KM.esc, F = KM.fmt;
  /* full admin = everything; monitoring admin = the screens in MON_OK, view only (the server enforces it too) */
  var full = function () { return !!(KM.user && KM.user.isAdmin); };
  var mon = function () { return !!(KM.user && !KM.user.isAdmin && KM.user.adminRole === 'monitor'); };
  var RO = mon;
  var isAdmin = function () { return full() || mon(); };
  var MON_OK = ['admin', 'a-stats', 'a-alerts', 'a-fleet', 'a-dbs', 'a-monitor', 'a-reports', 'a-users'];
  var curScreen = function () { return (String(location.hash || '').replace(/^#\/?/, '').split('/')[0]) || ''; };
  var api = function (p, o) { return KM.api(p, o).then(function (r) { return r.d || {}; }); };
  var ngn = function (n) { return 'KSh ' + F(Math.round(n || 0)); };
  var moneyStr = function (m) { var S = { NGN: 'KSh ', USD: '$', GBP: '£', EUR: '€', GHS: 'GH₵', KES: 'KSh', ZAR: 'R', UGX: 'USh', RWF: 'RF', ZMW: 'K', TZS: 'TSh', XOF: 'CFA ', XAF: 'CFA ', EGP: 'E£' }; var p = Object.keys(m || {}).filter(function (c) { return m[c]; }).map(function (c) { return (S[c] || c + ' ') + Number(m[c]).toLocaleString(undefined, { maximumFractionDigits: 2 }); }); return p.length ? p.join(' + ') : 'KSh 0'; };   /* money in several currencies: KSh 250 + $2 */
  var short = function (n) { n = Number(n || 0); return n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K' : F(n); };
  var mb = function (b) { return b == null ? '—' : (b / 1048576).toFixed(b > 1048576 * 100 ? 0 : 1) + ' MB'; };
  var skel = function (n, h) { var s = ''; for (var i = 0; i < (n || 3); i++) s += '<div class="skb" style="height:' + (h || 74) + 'px;margin-bottom:10px"></div>'; return s; };
  var guard = function (body) {
    document.body.classList.toggle('ad-ro', mon());
    if (full()) { try { chatOwnerInfo(); } catch (_) {} return false; }
    if (mon()) {
      if (MON_OK.indexOf(curScreen()) >= 0) return false;
      body.innerHTML = '<div class="empty" style="padding-top:70px"><div class="ei">' + ic('lock') + '</div><b>Full admins only</b><p>As a monitoring admin you can view the dashboard, statistics, alerts, servers, databases, monitoring, reports and users.</p><button class="btn tap" data-home style="margin-top:14px">' + ic('home') + ' Admin dashboard</button></div>';
      var h = body.querySelector('[data-home]'); if (h) h.onclick = function () { KM.go('admin', true); };
      return true;
    }
    body.innerHTML = '<div class="empty" style="padding-top:70px"><div class="ei">' + ic('shield') + '</div><b>Admins only</b><p>' + (KM.token ? 'This account is not an admin.' : 'Sign in with your admin account.') + '</p>' + (KM.token ? '' : '<button class="btn tap" data-login style="margin-top:14px">' + ic('user') + ' Sign in</button>') + '</div>';
    return true;
  };
  var site = function (key) { KM.openSite('/app/s/admin' + (key ? '#aa=' + key : '')); };
  /* All Chats entry: the owner (or, before anyone unlocked it, every full admin — it is locked by date of birth + PIN) */
  var _acP = null;
  function chatOwnerInfo(force) {
    if (!KM.user || !KM.user.isAdmin) return Promise.resolve({});
    if (!_acP || force) _acP = api('/api/admin/allchats/me').then(function (d) { d = d || {}; KM._chatOwner = !!d.owner; KM._chatEntry = !!(d.owner || d.claimable); return d; }).catch(function () { _acP = null; return {}; });
    return _acP;
  }
  /* the admin menu (hamburger) on every admin screen: every admin page, one tap away */
  var MENU = [
    ['Overview', [['admin', 'Dashboard', 'home'], ['a-stats', 'Statistics', 'trend'], ['a-alerts', 'Alerts', 'warn'], ['a-monitor', 'Monitoring', 'bolt'], ['a-logs', 'Server Logs', 'code']]],
    ['Bots & servers', [['a-fleet', 'Server Fleet', 'server'], ['a-heroku', 'Server Accounts', 'server'], ['a-move', 'Move bots', 'arrow'], ['a-move/account', 'Server Account Move', 'server'], ['a-accounts', 'Manage Accounts', 'server'], ['a-botsite', 'Bot Site Requests', 'robot'], ['a-premium', 'Premium', 'crown'], ['a-sessions', 'Sessions', 'robot'], ['a-holds', 'Hold Numbers', 'lock'], ['a-dbs', 'Databases', 'doc'], ['a-dbinfo', 'Database details', 'doc'], ['a-dbtools', 'Database tools', 'doc']]],
    ['People', [['a-users', 'Users', 'users'], ['a-followers', 'Channel followers', 'users'], ['a-dmchats', 'All chats', 'send'], ['a-reports', 'Reports', 'warn'], ['a-community', 'Community', 'chat'], ['a-notify', 'Notifications', 'bell'], ['a-ratings', 'Ratings', 'star']]],
    ['Settings & content', [['a-pages', 'Page Management', 'sliders'], ['a-follow', 'Auto Follow', 'users'], ['a-celebrate', 'Celebrate', 'gift'], ['a-codes', 'Redeem Codes', 'gift'], ['a-news', "What's New", 'sparkles'], ['a-stickers', 'Chat stickers', 'smile'], ['a-guard', 'Protected channels', 'shield'], ['a-ai', 'AI models check', 'sparkles'], ['a-encrypt', 'Encryption', 'key']]]
  ];
  function openMenu() {
    KM.buzz(6);
    var cur = document.body.getAttribute('data-scr') || '';
    var bg = document.createElement('div'), dr = document.createElement('div');
    bg.className = 'ad-mbg'; dr.className = 'ad-menu';
    dr.innerHTML = '<div class="ad-m-h"><span class="bico lg"><img src="/logo.png" alt=""></span><div><b>' + (mon() ? 'Monitoring admin' : 'Admin') + '</b><small>' + esc((KM.user && KM.user.username) || '') + '</small></div><button class="ibtn tap" data-x aria-label="Close">' + ic('x') + '</button></div>' +
      '<div class="ad-m-b">' + MENU.map(function (g) { return [g[0], g[1].filter(function (it) { return !mon() || MON_OK.indexOf(it[0]) >= 0; })]; }).filter(function (g) { return g[1].length; }).map(function (g) { return '<div class="ad-m-g">' + g[0] + '</div>' + g[1].map(function (it) { return '<button class="ad-m-i tap' + (cur === it[0] ? ' on' : '') + '" data-to="' + it[0] + '">' + ic(it[2]) + '<span>' + esc(it[1]) + '</span></button>'; }).join(''); }).join('') +
      '<div class="ad-m-g">More</div>' + (KM._chatEntry ? '<button class="ad-m-i tap" data-allchats>' + ic('chat') + '<span>All Chats</span></button>' : '') + (mon() ? '' : '<button class="ad-m-i tap" data-full>' + ic('globe') + '<span>Full admin panel (advanced tools)</span></button>') + '<button class="ad-m-i tap" data-home>' + ic('arrow') + '<span>Back to the app</span></button></div>';
    var app = document.getElementById('app') || document.body; app.appendChild(bg); app.appendChild(dr);
    requestAnimationFrame(function () { requestAnimationFrame(function () { bg.classList.add('on'); dr.classList.add('on'); }); });
    var close = function (then) { bg.classList.remove('on'); dr.classList.remove('on'); setTimeout(function () { bg.remove(); dr.remove(); if (then) then(); }, 260); };
    bg.onclick = function () { close(); }; $('[data-x]', dr).onclick = function () { close(); };
    $$('[data-to]', dr).forEach(function (x) { x.onclick = function () { var to = x.dataset.to; close(function () { if (to !== cur) KM.go(to, cur !== 'admin' && to !== 'admin'); }); }; });
    var fb = $('[data-full]', dr); if (fb) fb.onclick = function () { close(function () { site(''); }); };
    var acb = $('[data-allchats]', dr); if (acb) acb.onclick = function () { close(function () { location.href = '/allchats'; }); };
    $('[data-home]', dr).onclick = function () { close(function () { KM.go('home'); }); };
    /* only a clear sideways swipe to the left moves and closes it: scrolling up and down never does */
    var x0 = 0, y0 = 0, dx = 0, mode = '';
    dr.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; mode = ''; }, { passive: true });
    dr.addEventListener('touchmove', function (e) {
      var mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
      if (!mode) { if (Math.abs(mx) < 14 && Math.abs(my) < 14) return; mode = Math.abs(mx) > Math.abs(my) * 1.6 && mx < 0 ? 'x' : 'y'; if (mode === 'x') dr.style.transition = 'none'; }
      if (mode !== 'x') return;
      dx = Math.min(0, mx); dr.style.transform = 'translateX(' + dx + 'px)';
    }, { passive: true });
    var end = function () { if (mode !== 'x') return; dr.style.transition = ''; dr.style.transform = ''; if (dx < -90) close(); mode = ''; dx = 0; };
    dr.addEventListener('touchend', end); dr.addEventListener('touchcancel', end);
  }
  /* a dropdown: tap the button, a list opens from the bottom (with a search box for long lists), tap one to pick it */
  function pick(title, items, cur, cb, search) {
    var s = KM.sheet({ title: title, html: (search || items.length > 12 ? '<div class="ad-search" style="margin:0 0 10px"><span>' + ic('search') + '</span><input class="inp" data-pq placeholder="Search…" autocomplete="off"></div>' : '') + '<div class="ad-pick" data-pl></div>' });
    var box = $('[data-pl]', s.el);
    var draw = function (q) {
      q = (q || '').toLowerCase();
      var L = items.filter(function (it) { return !q || (it.l + ' ' + (it.s || '')).toLowerCase().indexOf(q) >= 0; });
      box.innerHTML = L.length ? L.map(function (it) { return '<button class="ad-pi tap' + (String(it.v) === String(cur) ? ' on' : '') + '" data-v="' + esc(it.v) + '"><span class="ad-pt"><b>' + esc(it.l) + '</b>' + (it.s ? '<small>' + esc(it.s) + '</small>' : '') + '</span><span class="ad-pr">' + ic('check') + '</span></button>'; }).join('') : '<div class="empty"><b>Nothing found</b></div>';
      $$('[data-v]', box).forEach(function (x) { x.onclick = function () { KM.buzz(6); s.close(); if (x.dataset.v !== String(cur)) cb(x.dataset.v); }; });
    };
    draw(''); var q = $('[data-pq]', s.el); if (q) q.oninput = function () { draw(q.value.trim()); };
    var on = $('.ad-pi.on', box); if (on) setTimeout(function () { on.scrollIntoView({ block: 'center' }); }, 60);
  }
  /* A switch flips the moment it is tapped and is saved in the background. Quick taps send only the final state (tapping
     on-off-on sends nothing extra, tapping back to where it was sends nothing at all), and one short message says how it
     ended up. send(want) saves it and resolves to the state the server now has (or undefined = as asked); a failed save
     puts the switch back. key keeps one queue per setting even after the list is drawn again. */
  var _swQ = {};
  function optSw(x, key, send, msg) {
    var q = _swQ[key];
    if (!q) q = _swQ[key] = { confirmed: x.classList.contains('on') };
    q.el = x; x.classList.toggle('on'); KM.buzz && KM.buzz(4);
    clearTimeout(q.t);
    q.t = setTimeout(function run() {
      var want = q.el.classList.contains('on');
      if (want === q.confirmed) return;
      if (q.busy) { q.t = setTimeout(run, 300); return; }
      q.busy = true;
      Promise.resolve(send(want)).then(function (now) {
        q.busy = false; q.confirmed = typeof now === 'boolean' ? now : want;
        if (q.confirmed !== q.el.classList.contains('on')) { q.t = setTimeout(run, 60); return; }   /* tapped again meanwhile */
        if (msg) KM.toast(msg(q.confirmed), 'ok');
      }, function (e) {
        q.busy = false; q.el.classList.toggle('on', q.confirmed);
        KM.toast((e && e.message) || 'Could not save - try again', 'er');
      });
    }, 550);
  }
  var dd = function (label, value, key) { return '<button class="ad-dd tap" data-dd="' + key + '"><span><small>' + esc(label) + '</small><b>' + esc(value) + '</b></span>' + ic('chevD') + '</button>'; };
  var frame = function (scr, o) {
    var fr = KM.frame(scr, o);
    var m = document.createElement('button'); m.className = 'ibtn tap ad-ham'; m.setAttribute('aria-label', 'Admin menu'); m.innerHTML = '<span></span><span></span><span></span>'; m.onclick = openMenu;
    var acts = $('.acts', fr.bar); if (acts) acts.appendChild(m); else fr.bar.appendChild(m);
    return fr;
  };


  /* ───── alerts: one list made from the same checks as the website, and a "+N new" count since you last looked ───── */
  var alertCache = { at: 0, list: [] };
  function loadAlerts(force) {
    if (!force && Date.now() - alertCache.at < 30000) return Promise.resolve(alertCache.list);
    return Promise.all([api('/api/admin/servers/alerts'), api('/api/admin/dashboard')]).then(function (rs) {
      var a = rs[0] || {}, d = rs[1] || {}, L = [];
      (a.overLimit || []).forEach(function (p) { L.push({ id: 'over-' + p.appName + '-' + p.live, tone: 'er', icon: 'server', t: 'Server ' + p.serverNumber + ' is over its limit', s: p.live + ' / ' + p.limit + ' bots' + (p.stopped ? ' · moving stopped after a failure' : !p.room ? ' · no room to move them' : ' · moving extra bots'), go: 'a-fleet' }); });
      (a.problems || []).forEach(function (p) { L.push({ id: 'down-' + p.appName, tone: 'er', icon: 'warn', t: 'Server ' + (p.serverNumber || '?') + ' is not responding', s: 'It has missed several checks in a row', go: 'a-fleet' }); });
      (a.restarting || []).forEach(function (p) { L.push({ id: 'rs-' + p.appName, tone: 'wa', icon: 'refresh', t: 'Server ' + p.serverNumber + ' is restarting', s: p.count + ' / ' + (p.limit == null ? '?' : p.limit) + ' bots' + (p.shownNow != null ? ' · it says ' + p.shownNow + ' right now' : '') + ' · takes no new bot for now', go: 'a-fleet' }); });
      (a.herokuSoon || []).forEach(function (x) { L.push({ id: 'hk-' + x.acct + '-' + x.daysLeft, tone: x.expired ? 'er' : 'wa', icon: 'clock', t: x.expired ? 'Server account ' + x.acct + ' has expired' : 'Server account ' + x.acct + ': ' + x.daysLeft + ' day' + (x.daysLeft === 1 ? '' : 's') + ' left', s: 'Create a new account and move the servers', go: 'a-heroku' }); });
      var b = a.dbBots; if (b && b.allFull) L.push({ id: 'dbfull', tone: 'er', icon: 'doc', t: 'All databases are full of bots', s: 'New users cannot deploy. Add a database.', go: 'a-dbs' });
      else if (b && b.usingMain) L.push({ id: 'dbmain', tone: 'wa', icon: 'doc', t: 'Sessions databases are full', s: 'New bots now use the main database. Add a sessions database.', go: 'a-dbs' });
      if (typeof a.dbPercent === 'number' && a.dbPercent >= 85) L.push({ id: 'dbp-' + Math.round(a.dbPercent), tone: 'wa', icon: 'doc', t: 'Main database is ' + Math.round(a.dbPercent) + '% full', s: 'Free space in Databases', go: 'a-dbs' });
      if (d.today && d.today.failedPayments) L.push({ id: 'fp-' + d.day + '-' + d.today.failedPayments, tone: 'wa', icon: 'wallet', t: d.today.failedPayments + ' failed payment' + (d.today.failedPayments === 1 ? '' : 's') + ' today', s: 'See Statistics', go: 'a-stats' });
      if (d.today && d.today.reports) L.push({ id: 'rp-' + d.day + '-' + d.today.reports, tone: 'wa', icon: 'warn', t: d.today.reports + ' report' + (d.today.reports === 1 ? '' : 's') + ' today', s: 'Tap to read them', go: 'a-reports' });
      if (d.total && d.total.premiumSoon) L.push({ id: 'ps-' + d.day + '-' + d.total.premiumSoon, tone: 'wa', icon: 'crown', t: d.total.premiumSoon + ' Premium ending within 7 days', s: 'See Premium', go: 'a-premium' });
      alertCache = { at: Date.now(), list: L, dash: d };
      return L;
    });
  }
  var seenKey = 'eh_adm_seen';
  function newCount(list) { var seen = KM.ls.json(seenKey, []); return list.filter(function (x) { return seen.indexOf(x.id) < 0; }).length; }
  function markSeen(list) { KM.ls.set(seenKey, JSON.stringify(list.map(function (x) { return x.id; }).slice(0, 200))); }

  /* every tool, with words to find it by (the search on the dashboard) */
  var TOOLS = [
    ['a-stats', 'Statistics', 'trend', '#ff2e93', '#c0166e', 'numbers charts revenue signups reactions votes payments online app'],
    ['a-alerts', 'Alerts', 'warn', '#f97316', '#c2410c', 'problems servers down over limit restarting heroku expiry database full'],
    ['a-users', 'Users', 'users', '#3b82f6', '#1d4ed8', 'accounts coins followers verify hold ban admin spaces premium delete referral'],
    ['a-fleet', 'Server Fleet', 'server', '#8b5cf6', '#6d28d9', 'servers heroku update redeploy limit capacity delete premium admin only'],
    ['a-premium', 'Premium', 'crown', '#f5b417', '#b7790f', 'grant renew replace revoke history subscription number'],
    ['a-dbs', 'Databases', 'doc', '#10b981', '#047857', 'database space mongodb sessions storage full'],
    ['a-reports', 'Reports', 'warn', '#ef4444', '#b91c1c', 'issues complaints support requests telegram'],
    ['a-monitor', 'Monitoring', 'bolt', '#ef4444', '#991b1b', 'bots online dead bots purge scan backup audit'],
    ['a-logs', 'Server Logs', 'code', '#64748b', '#334155', 'logs errors console terminal'],
    ['a-sessions', 'Sessions', 'robot', '#0ea5e9', '#0369a1', 'bots paired sessions numbers delete session server'],
    ['a-holds', 'Hold Numbers', 'lock', '#ef4444', '#991b1b', 'hold freeze block number pairing'],
    ['a-dbinfo', 'Database details', 'doc', '#10b981', '#047857', 'database details main chat sessions collections cluster memory migrate info tools'],
    ['a-dbtools', 'Database tools', 'doc', '#14b8a6', '#0f766e', 'move bots to another database home migrate reset clean unused dead servers collections clear memory backup audit chat breakdown'],
    ['a-community', 'Community', 'chat', '#22c55e', '#15803d', 'chat lock clear stickers mute'],
    ['a-dmchats', 'All chats', 'send', '#f472b6', '#be185d', 'all chats private messages dm inbox admins conversations read whole every'],
    ['a-followers', 'Channel followers', 'users', '#22c55e', '#15803d', 'channel followers orders buy paid price per follower done screenshot requests'],
    ['a-notify', 'Notifications', 'bell', '#f97316', '#c2410c', 'send notification push popup broadcast clear'],
    ['a-ratings', 'Ratings', 'star', '#eab308', '#a16207', 'reviews ratings app'],
    ['a-pages', 'Page Management', 'sliders', '#ec4899', '#be185d', 'maintenance pages payments ads themes seasonal daily limits free spaces auto follow mobile app android'],
    ['a-stickers', 'Chat stickers', 'smile', '#22c55e', '#15803d', 'stickers chat premium hide'],
    ['a-guard', 'Protected channels', 'shield', '#0ea5e9', '#0369a1', 'protected guarded channels prove own'],
    ['a-ai', 'AI models check', 'sparkles', '#a855f7', '#7e22ce', 'ai models groq test check'],
    ['a-codes', 'Redeem Codes', 'gift', '#8b5cf6', '#6d28d9', 'codes coins premium redeem create'],
    ['a-news', "What's New", 'sparkles', '#06b6d4', '#0e7490', 'changelog news ticker celebration celebrate broadcast'],
    ['a-move', 'Move bots', 'arrow', '#7c3aed', '#5b21b6', 'move bots between servers heroku account move premium bots to premium servers relocate spread transfer'],
    ['a-botsite', 'Bot Site Requests', 'robot', '#f5b417', '#b8860b', 'bot site requests own site partner developer white label get your own bot site deploy'],
    ['a-accounts', 'Manage Accounts', 'server', '#0ea5e9', '#0369a1', 'manage server accounts heroku every app api key move apps site api projects another account'],
    ['a-move/account', 'Server Account Move', 'server', '#64748b', '#334155', 'heroku account move transfer servers to another heroku account api key from to'],
    ['a-follow', 'Auto Follow', 'users', '#0ea5e9', '#0369a1', 'auto follow channel bots follow newsletter'],
    ['a-celebrate', 'Celebrate', 'gift', '#ec4899', '#be185d', 'celebration celebrate gift popup claim milestone'],
    ['a-encrypt', 'Encryption', 'key', '#a855f7', '#7e22ce', 'encrypt files zip obfuscate'],
    ['site:fleet', 'Fleet tools (website)', 'server', '#7c3aed', '#5b21b6', 'pair to server advanced fleet']
  ];
  var openTool = function (k) { KM.buzz(6); if (k.indexOf('site:') === 0) site(k.slice(5)); else KM.go(k); };
  var toolRow = function (t) { return '<div class="row tap" data-tool="' + t[0] + '"><div class="ri" style="--a:' + t[3] + ';--b:' + t[4] + '">' + ic(t[2]) + '</div><div class="rt"><b>' + esc(t[1]) + '</b>' + (t[0].indexOf('site:') === 0 ? '<small>Opens the full tool</small>' : '') + '</div><span class="chev">' + ic('chevR') + '</span></div>'; };
  var bindTools = function (root) { $$('[data-tool]', root).forEach(function (r) { r.onclick = function () { openTool(r.dataset.tool); }; }); };

  /* tiny 14-day line chart */
  function spark(series, key, color) {
    var v = series.map(function (s) { return Number(s[key] || 0); }), mx = Math.max.apply(null, v.concat([1])), W = 300, H = 64, n = v.length;
    var pts = v.map(function (x, i) { return (i * W / Math.max(1, n - 1)).toFixed(1) + ',' + (H - 4 - x / mx * (H - 10)).toFixed(1); });
    return '<svg class="ad-spark" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><defs><linearGradient id="g' + key + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + color + '" stop-opacity=".35"/><stop offset="1" stop-color="' + color + '" stop-opacity="0"/></linearGradient></defs>' +
      '<polygon points="0,' + H + ' ' + pts.join(' ') + ' ' + W + ',' + H + '" fill="url(#g' + key + ')"/><polyline points="' + pts.join(' ') + '" fill="none" stroke="' + color + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  }

  /* ════════════ Dashboard ════════════ */
  KM.screen('admin', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Admin', sub: 'Control center', icon: 'shield', ia: '#ff2e93', ib: '#7c2bff', acts: '<button class="ibtn tap" data-rf aria-label="Refresh">' + ic('refresh') + '</button>' }), b = f.body, alive = true;
    if (guard(b)) return {};
    var u = KM.user || {};
    b.innerHTML =
      '<div class="ad-hero rise"><div class="ad-hero-top"><span class="ad-live"><i></i> LIVE</span><span class="ad-hi">Hi, ' + esc(u.username || 'admin') + '</span></div>' +
        '<div class="ad-hero-n" data-h1>' + '<span class="skb" style="display:inline-block;width:120px;height:34px"></span>' + '</div><div class="ad-hero-s" data-h2>Loading today…</div>' +
        '<div class="ad-hero-g" data-hg></div></div>' +
      '<button class="ad-alert tap" data-al hidden><span class="ad-al-ic">' + ic('warn') + '</span><span class="ad-al-t" data-alt></span><span class="ad-new" data-aln hidden></span><span class="chev">' + ic('chevR') + '</span></button>' +
      '<button class="ad-alert er tap" data-acr hidden><span class="ad-al-ic">' + ic('warn') + '</span><span class="ad-al-t" data-acrt></span><span class="chev">' + ic('chevR') + '</span></button>' +
      '<div data-acw hidden><div class="grp" style="margin-top:4px"><div class="row tap" data-acgo><div class="ri" style="--a:#f472b6;--b:#be185d">' + ic('chat') + '</div><div class="rt"><b>All Chats</b><small>The admins\' private chats · only you see this</small></div><span class="chev">' + ic('chevR') + '</span></div></div></div>' +
      '<div class="ad-search"><span>' + ic('search') + '</span><input class="inp" data-q placeholder="Find a tool… (e.g. move bots, ads, codes)" autocomplete="off"></div>' +
      '<div data-res hidden></div>' +
      '<div data-main><div class="ad-quick">' + ['a-stats', 'a-users', 'a-fleet', 'a-premium', 'a-dbs', 'a-reports'].map(function (k) { var t = TOOLS.filter(function (x) { return x[0] === k; })[0]; return '<button class="ad-q tap" data-tool="' + k + '"><span class="ad-q-ic" style="--a:' + t[3] + ';--b:' + t[4] + '">' + ic(t[2]) + (k === 'a-stats' ? '<b class="ad-dot" data-qb hidden></b>' : '') + '</span><span>' + esc(t[1].replace('Server ', '')) + '</span></button>'; }).join('') + '</div>' +
      '<div class="sec"><h3>Everyday</h3></div><div class="grp">' + TOOLS.filter(function (t) { return /^(a-alerts|a-monitor|a-notify|a-community|a-logs|a-holds)$/.test(t[0]); }).map(toolRow).join('') + '</div>' +
      '<div class="sec"><h3>Settings & content</h3></div><div class="grp">' + TOOLS.filter(function (t) { return /^(a-pages|a-follow|a-celebrate|a-codes|a-news|a-ratings|a-stickers|a-guard|a-ai)$/.test(t[0]); }).map(toolRow).join('') + '</div>' +
      '<div class="sec"><h3>Advanced</h3></div><div class="grp">' + TOOLS.filter(function (t) { return /^(a-move|a-sessions|a-dbtools|a-encrypt)$/.test(t[0]); }).map(toolRow).join('') + '</div>' +
      '</div>';
    bindTools(b);
    if (mon()) {   /* only the screens a monitoring admin may open */
      $('[data-main]', b).innerHTML = '<div class="ad-alert ok" style="margin-top:0"><span class="ad-al-ic">' + ic('eye') + '</span><span class="ad-al-t" style="white-space:normal;overflow:visible;text-overflow:clip;line-height:1.45">You are a monitoring admin. You can only view the stats, servers and databases. Keep the admin updated on new reports and issues.</span></div><div class="sec"><h3>What you can watch</h3></div><div class="grp">' + TOOLS.filter(function (t) { return MON_OK.indexOf(t[0]) >= 0; }).map(toolRow).join('') + '</div>';
      bindTools(b);
    }
    var q = $('[data-q]', b), res = $('[data-res]', b), main = $('[data-main]', b);
    q.oninput = function () {
      var s = q.value.trim().toLowerCase();
      if (!s) { res.hidden = true; main.hidden = false; return; }
      var hits = TOOLS.filter(function (t) { return !mon() || MON_OK.indexOf(t[0]) >= 0; }).filter(function (t) { return (t[1] + ' ' + t[5]).toLowerCase().indexOf(s) >= 0 || s.split(/\s+/).every(function (w) { return (t[1] + ' ' + t[5]).toLowerCase().indexOf(w) >= 0; }); });
      res.innerHTML = hits.length ? '<div class="grp" style="margin-top:4px">' + hits.map(toolRow).join('') + '</div>' : '<div class="empty"><b>Nothing found</b><p>Try another word, or open the full admin panel.</p></div>';
      bindTools(res); res.hidden = false; main.hidden = true;
    };
    function paint(force) {
      loadAlerts(force).then(function (L) {
        if (!alive) return;
        var d = alertCache.dash || {}, t = d.today || {}, tot = d.total || {}, on = d.online || {};
        if (mon()) { $('[data-h1]', b).innerHTML = F(t.signups) + '<small> new users today</small>'; $('[data-h2]', b).textContent = short(t.reactions) + ' reactions · ' + F(t.deployed) + ' bots deployed · ' + F(on.now) + ' online now'; }
        else {
        $('[data-h1]', b).innerHTML = ngn(t.revenue) + '<small> today</small>';
        $('[data-h2]', b).textContent = F(t.payments) + ' payment' + (t.payments === 1 ? '' : 's') + ' · ' + F(t.signups) + ' new user' + (t.signups === 1 ? '' : 's') + ' · ' + F(on.now) + ' online now';
        }
        $('[data-hg]', b).innerHTML = [['Users', short(tot.users)], ['Premium', short(tot.premium)], ['Reactions', short(t.reactions)], ['Deployed', short(t.deployed)]].map(function (x) { return '<div><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('');
        var al = $('[data-al]', b), n = newCount(L), bad = L.some(function (x) { return x.tone === 'er'; });
        al.hidden = false; al.className = 'ad-alert tap ' + (L.length ? (bad ? 'er' : 'wa') : 'ok');
        $('[data-alt]', b).textContent = L.length ? L.length + ' alert' + (L.length === 1 ? '' : 's') + ' · ' + L[0].t : 'All good right now';
        var nb = $('[data-aln]', b); nb.hidden = !n; nb.textContent = '+' + n;
        var qb = $('[data-qb]', b); if (qb) { qb.hidden = !n; qb.textContent = '+' + n; }
        al.onclick = function () { KM.go('a-alerts'); };
      });
    }
    /* All Chats: only for the owner account (the server says owner:true only to them) */
    function chatOwner() {
      if (mon()) return;
      chatOwnerInfo(true).then(function (d) {
        if (!alive || !d || !(d.owner || d.claimable)) return;
        var w = $('[data-acw]', b); if (w) { w.hidden = false; $('[data-acgo]', b).onclick = function () { location.href = '/allchats'; }; }
        if (!d.owner) return;
        api('/api/admin/allchats/alerts').then(function (a) {
          if (!alive) return; var el = $('[data-acr]', b); if (!el) return;
          if (a && a.reported) { el.hidden = false; $('[data-acrt]', b).textContent = '🚩 ' + a.reported + ' chat' + (a.reported === 1 ? '' : 's') + ' reported · tap to view'; el.onclick = function () { location.href = '/allchats?reported=1'; }; }
          else el.hidden = true;
        });
      });
    }
    chatOwner();
    paint(); var tm = setInterval(function () { if (!document.hidden) { paint(true); chatOwner(); } }, 60000);
    $('[data-rf]', scr).onclick = function () { KM.buzz(6); paint(true); };
    return { destroy: function () { alive = false; clearInterval(tm); } };
  } });

  /* ════════════ Alerts ════════════ */
  KM.screen('a-alerts', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Alerts', icon: 'warn', ia: '#f97316', ib: '#c2410c' }), b = f.body;
    if (guard(b)) return {};
    b.innerHTML = skel(4, 70);
    loadAlerts(true).then(function (L) {
      var seen = KM.ls.json(seenKey, []);
      b.innerHTML = L.length ? '<div class="grp rise">' + L.map(function (x, i) { return '<div class="row tap ad-arow ' + x.tone + '" data-i="' + i + '"><div class="ri" style="--a:' + (x.tone === 'er' ? '#ef4444;--b:#991b1b' : '#f59e0b;--b:#b45309') + '">' + ic(x.icon) + '</div><div class="rt"><b>' + esc(x.t) + (seen.indexOf(x.id) < 0 ? ' <span class="ad-newtag">NEW</span>' : '') + '</b><small>' + esc(x.s) + '</small></div><span class="chev">' + ic('chevR') + '</span></div>'; }).join('') + '</div>'
        : '<div class="empty" style="padding-top:70px"><div class="ei" style="color:#22c55e">' + ic('check') + '</div><b>All good right now</b><p>No server, database or payment needs you.</p></div>';
      $$('[data-i]', b).forEach(function (r) { r.onclick = function () { KM.go(L[+r.dataset.i].go); }; });
      markSeen(L);
    });
    return {};
  } });

  /* ════════════ Statistics ════════════ */
  KM.screen('a-stats', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Statistics', icon: 'trend', ia: '#ff2e93', ib: '#c0166e', acts: '<button class="ibtn tap" data-rf aria-label="Refresh">' + ic('refresh') + '</button>' }), b = f.body, alive = true;
    if (guard(b)) return {};
    function load(force) {
      b.innerHTML = skel(2, 120) + skel(3, 80);
      Promise.all([api('/api/admin/dashboard' + (force ? '?refresh=1' : '')), loadAlerts(force)]).then(function (rs) {
        if (!alive) return; var d = rs[0] || {}, L = rs[1] || [];
        if (!d.success) { b.innerHTML = '<div class="empty"><b>Could not load</b><p>' + esc(d.error || 'Try again') + '</p></div>'; return; }
        var t = d.today, tot = d.total, on = d.online || {}, ap = d.app || {}, s = d.series || [], n = newCount(L);
        var tile = function (icn, a, bb, num, lbl, go) { return '<div class="ad-tile' + (go ? ' tap' : '') + '"' + (go ? ' data-go="' + go + '"' : '') + '><span class="ri" style="--a:' + a + ';--b:' + bb + '">' + ic(icn) + '</span><b>' + num + '</b><small>' + lbl + '</small></div>'; };
        b.innerHTML =
          (L.length ? '<button class="ad-alert tap ' + (L.some(function (x) { return x.tone === 'er'; }) ? 'er' : 'wa') + '" data-go="a-alerts"><span class="ad-al-ic">' + ic('warn') + '</span><span class="ad-al-t">' + L.length + ' alert' + (L.length === 1 ? '' : 's') + ' — tap to see</span>' + (n ? '<span class="ad-new">+' + n + '</span>' : '') + '<span class="chev">' + ic('chevR') + '</span></button>' : '') +
          '<div class="sec" style="margin-top:6px"><h3>Today</h3><span>' + esc(d.day || '') + '</span></div>' +
          (RO() || !t.revenueBy ? '' : '<div class="grp" style="margin-bottom:12px"><div class="row"><div class="ri" style="--a:#10b981;--b:#047857">' + ic('wallet') + '</div><div class="rt"><b>Made today · Korapay</b><small>' + F(t.revenueBy.korapay.payments) + ' payment' + (t.revenueBy.korapay.payments === 1 ? '' : 's') + '</small></div><span class="rv">' + moneyStr(t.revenueBy.korapay.money) + '</span></div>' +
            '<div class="row"><div class="ri" style="--a:#f59e0b;--b:#b45309">' + ic('globe') + '</div><div class="rt"><b>Made today · Flutterwave</b><small>' + F(t.revenueBy.flutterwave.payments) + ' payment' + (t.revenueBy.flutterwave.payments === 1 ? '' : 's') + '</small></div><span class="rv">' + moneyStr(t.revenueBy.flutterwave.money) + '</span></div></div>') +
          '<div class="ad-tiles">' + (RO() ? '' : tile('wallet', '#22c55e', '#15803d', ngn(t.revenue), F(t.payments) + ' payments' + (t.failedPayments ? ' · ' + t.failedPayments + ' failed' : ''))) + tile('users', '#3b82f6', '#1d4ed8', F(t.signups), 'New users') +
            tile('heart', '#ff2e93', '#c0166e', short(t.reactions), F(t.reactReq) + ' react requests') + tile('poll', '#60a5fa', '#2563eb', short(t.votes), F(t.voteReq) + ' vote requests') +
            tile('rocket', '#8b5cf6', '#6d28d9', F(t.deployed), 'Bots deployed') + tile('warn', '#f59e0b', '#b45309', F(t.reports), 'Reports', 'a-reports') + '</div>' +
          '<div class="sec"><h3>Last 14 days</h3></div>' +
          (RO() ? '' : '<div class="card ad-chart"><div class="ad-ch-h"><b>Revenue</b><span>' + ngn(s.reduce(function (a, x) { return a + (x.revenue || 0); }, 0)) + '</span></div>' + spark(s, 'revenue', '#22c55e') + '</div>') +
          '<div class="card ad-chart"><div class="ad-ch-h"><b>New users</b><span>' + F(s.reduce(function (a, x) { return a + (x.signups || 0); }, 0)) + '</span></div>' + spark(s, 'signups', '#3b82f6') + '</div>' +
          '<div class="card ad-chart"><div class="ad-ch-h"><b>Reactions sent</b><span>' + short(s.reduce(function (a, x) { return a + (x.reactions || 0); }, 0)) + '</span></div>' + spark(s, 'reactions', '#ff2e93') + '</div>' +
          '<div class="sec"><h3>Right now</h3></div><div class="grp">' +
            '<div class="row"><div class="ri" style="--a:#22c55e;--b:#15803d">' + ic('globe') + '</div><div class="rt"><b>Online</b><small>' + F(on.site) + ' on the site · ' + F(on.app) + ' in the app</small></div><span class="rv">' + F(on.now) + '</span></div>' +
            '<div class="row"><div class="ri" style="--a:#06b6d4;--b:#0e7490">' + ic('phone') + '</div><div class="rt"><b>App today</b><small>' + F(ap.usersToday) + ' signed in · ' + F(ap.guestsToday) + ' guests · ' + F(ap.newToday) + ' new</small></div><span class="rv">' + F(ap.today) + '</span></div>' +
            (RO() ? '' : '<div class="row tap" data-kora><div class="ri" style="--a:#10b981;--b:#047857">' + ic('wallet') + '</div><div class="rt"><b>Balances</b><small data-ks>Korapay · Flutterwave · tap to show</small></div><span class="rv" data-kv>KSh  ••••••</span></div>') + '</div>' +
          '<div class="sec"><h3>All time</h3></div><div class="ad-tiles">' + tile('users', '#3b82f6', '#1d4ed8', short(tot.users), 'Users', 'a-users') + tile('crown', '#f5b417', '#b7790f', F(tot.premium), 'Premium now' + (tot.premiumSoon ? ' · ' + tot.premiumSoon + ' ending' : ''), RO() ? '' : 'a-premium') +
            (RO() ? '' : tile('wallet', '#22c55e', '#15803d', ngn(tot.revenue), F(tot.payments) + ' payments')) + tile('heart', '#ff2e93', '#c0166e', short(tot.reactions), 'Reactions') +
            tile('rocket', '#8b5cf6', '#6d28d9', short(tot.deployed), 'Bots deployed') + (RO() ? '' : tile('gem', '#eab308', '#a16207', short(tot.walletCoins), 'Coins in wallets')) + '</div>' +
          '<p class="note" style="text-align:center;margin-top:14px">Updated ' + KM.ago(d.at || Date.now()) + '</p>';
        $$('[data-go]', b).forEach(function (x) { x.onclick = function () { KM.go(x.dataset.go); }; });
        var kr = $('[data-kora]', b);
        /* tapping the balance opens a window with both balances, each asked from its provider only then */
        if (kr) kr.onclick = function () {
          var sh = KM.sheet({ title: 'Balances', html: '<div class="spinner"></div>' });
          if (window.EHBal) EHBal.mount(sh.el, function () { return api('/api/admin/balances'); });   /* the shared window (/bal-ui.js) */
        };
      });
    }
    load(); $('[data-rf]', scr).onclick = function () { KM.buzz(6); load(true); };
    return { destroy: function () { alive = false; } };
  } });

  /* ════════════ Users ════════════ (compact rows: tap one to open its numbers and buttons) */
  var SORTS = [['newest', 'Newest first'], ['oldest', 'Oldest first'], ['coins', 'Highest coins'], ['followers', 'Most followers'], ['refs', 'Most referrals'], ['likes', 'Most likes'], ['spaces', 'Most bot spaces']];
  KM.screen('a-users', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Users', icon: 'users', ia: '#3b82f6', ib: '#1d4ed8' }), b = f.body, alive = true;
    if (guard(b)) return {};
    var st = { q: '', sort: 'newest', show: 'all', page: 1, pages: 1, list: [] }, tq = null, open = {};
    var SHOWS = [['all', 'All users'], ['admins', 'Admins'], ['premium', 'Premium'], ['hold', 'On hold'], ['chathold', 'Chat on hold']];
    b.innerHTML = '<div class="ad-search"><span>' + ic('search') + '</span><input class="inp" data-q placeholder="Search a username" autocomplete="off"></div>' +
      '<div class="ad-ddrow two" data-sorts>' + dd('Show', 'All users', 'show') + dd('Sort by', 'Newest first', 'sort') + '</div>' +
      '<div class="ad-count" data-cnt></div><div class="ad-xlist" data-list>' + skel(8, 62) + '</div><div data-more></div>';
    var list = $('[data-list]', b), more = $('[data-more]', b);
    function card(u) {
      var prem = u.proPlan && u.proPlanExpiresAt && Date.parse(u.proPlanExpiresAt) > Date.now();
      var val = st.sort === 'followers' ? F(u.followers || 0) + ' followers' : st.sort === 'refs' ? F(u.referralCount || 0) + ' refs' : st.sort === 'likes' ? F(u.likes || 0) + ' likes' : st.sort === 'spaces' ? F(u.botSpaces || 0) + ' spaces' : (u.coins == null ? '–' : F(u.coins)) + ' coins';
      var acts = [
        ['verify', u.verified ? 'Unverify' : 'Verify', 'check', u.verified ? '' : 'ok'],
        u.isAdmin ? null : ['freeze', u.banned ? 'Release' : 'Hold', 'lock', u.banned ? 'ok' : 'er'],
        ['level', 'Admin level', 'shield', 'wa'],
        lvlOf(u) ? ['dmlist', u.dmListed ? 'Chat list: On' : 'Chat list: Off', 'send', u.dmListed ? 'ok' : ''] : null,
        ['spaces', 'Add spaces', 'robot', ''],
        u.isAdmin ? null : ['chatfreeze', u.chatBanned ? 'Allow chat' : 'Hold chat', 'chat', u.chatBanned ? 'ok' : 'wa'],
        [prem ? 'unpro' : 'pro', prem ? 'Remove Premium' : 'Give Premium', 'crown', 'gold'],
        ['phist', 'Premium history', 'clock', ''],
        u.isAdmin ? null : ['delete', 'Delete', 'trash', 'er']
      ].filter(Boolean);
      return '<div class="ad-x' + (open[u._id] ? ' open' : '') + '" data-u="' + esc(u._id) + '">' +
        '<button class="ad-xh tap" data-tg><span class="ad-av sm">' + esc((u.username || '?').slice(0, 1).toUpperCase()) + '</span><span class="ad-xt"><b>' + esc(u.username) + (u.verified ? ' ' + KM.vBadge(13) : '') + (prem ? ' ' + KM.pBadge(13) : '') + '</b><small>' + (u.banned ? '<i class="er">On hold</i> · ' : u.chatBanned ? '<i class="wa">Chat on hold</i> · ' : '') + lvlTag(u) + 'Joined ' + KM.date(u.createdAt) + '</small></span><span class="ad-xv">' + val + '</span><span class="ad-xc">' + ic('chevD') + '</span></button>' +
        '<div class="ad-xb"><div class="ad-u-stats"><div><b class="gold">' + (u.coins == null ? '–' : F(u.coins)) + '</b><span>Coins</span></div><div><b>' + F(u.followers || 0) + '</b><span>Followers</span></div><div><b>' + F(u.likes || 0) + '</b><span>Likes</span></div><div><b>' + F(u.referralCount || 0) + '</b><span>Referrals</span></div><div><b>' + F(u.botSpaces || 0) + '</b><span>Spaces</span></div></div>' +
        (u.boundNumber ? '<p class="note" style="margin:8px 2px 0">Linked number: +' + esc(u.boundNumber) + (u.email ? ' · ' + esc(u.email) : '') + '</p>' : u.email ? '<p class="note" style="margin:8px 2px 0">' + esc(u.email) + '</p>' : '') +
        '<div class="ad-acts">' + acts.map(function (a) { return '<button class="ad-act tap ' + a[3] + '" data-a="' + a[0] + '">' + ic(a[2]) + '<span>' + a[1] + '</span></button>'; }).join('') + '</div></div></div>';
    }
    function load(reset) {
      if (reset) { st.page = 1; st.list = []; list.innerHTML = skel(8, 62); }
      api('/api/admin/users?sort=' + st.sort + '&show=' + st.show + '&page=' + st.page + (st.q ? '&search=' + encodeURIComponent(st.q) : '')).then(function (d) {
        if (!alive) return;
        if (!d.success) { list.innerHTML = '<div class="empty"><b>Could not load users</b><p>' + esc(d.error || '') + '</p></div>'; return; }
        st.pages = d.pages || 1; st.list = st.list.concat(d.users || []);
        $('[data-cnt]', b).textContent = F(d.total) + ' user' + (d.total === 1 ? '' : 's') + (st.q ? ' matching "' + st.q + '"' : '') + ' · tap one to open it';
        list.innerHTML = st.list.length ? st.list.map(card).join('') : '<div class="empty"><b>No users found</b></div>';
        more.innerHTML = st.page < st.pages ? '<button class="btn alt block tap" data-mo>Load more</button>' : '';
        var mo = $('[data-mo]', more); if (mo) mo.onclick = function () { mo.disabled = true; mo.innerHTML = '<i class="spinner"></i>'; st.page++; load(false); };
        bindActs();
      });
    }
    function bindActs() {
      $$('[data-tg]', list).forEach(function (h) { h.onclick = function () { var el = h.parentNode; el.classList.toggle('open'); open[el.dataset.u] = el.classList.contains('open'); KM.buzz(4); }; });
      $$('[data-a]', list).forEach(function (btn) {
        btn.onclick = function () {
          var el = btn.closest('[data-u]'), id = el.dataset.u, u = st.list.filter(function (x) { return x._id === id; })[0] || {}, a = btn.dataset.a; KM.buzz(6);
          var done = function (d, msg) { if (d.success) { KM.toast(msg || 'Done', 'ok'); refreshOne(id); } else KM.toast(d.error || 'Failed', 'er'); };
          if (a === 'spaces') return numberSheet('Add bot spaces', 'How many spaces to add to @' + u.username + '?', 1, function (n) { api('/api/admin/users/' + id + '/addspaces', { method: 'POST', body: { spaces: n } }).then(function (d) { done(d, '+' + n + ' spaces · total ' + d.botSpaces); }); });
          if (a === 'pro') return premiumSheet(u, function (amount, unit) { api('/api/admin/users/' + id + '/pro', { method: 'POST', body: { amount: amount, unit: unit } }).then(function (d) { done(d, '@' + u.username + ' is Premium'); }); });
          if (a === 'unpro') return KM.confirm({ title: 'Remove Premium?', text: 'Premium ends now for @' + u.username + ' and their bots.', ok: 'Remove', danger: true }).then(function (y) { if (y) api('/api/admin/users/' + id + '/pro/revoke', { method: 'POST', body: {} }).then(function (d) { done(d, 'Premium removed'); }); });
          if (a === 'phist') return premHistorySheet(u);
          if (a === 'delete') return KM.confirm({ title: 'Delete @' + u.username + '?', text: 'This removes the account for good, with its bots list, follows and notifications.', ok: 'Delete', danger: true }).then(function (y) { if (y) api('/api/admin/users/' + id, { method: 'DELETE' }).then(function (d) { if (d.success) { KM.toast('Deleted', 'ok'); st.list = st.list.filter(function (x) { return x._id !== id; }); el.style.transition = 'all .3s'; el.style.opacity = 0; setTimeout(function () { el.remove(); }, 300); } else KM.toast(d.error || 'Failed', 'er'); }); });
          var go = function (body) { api('/api/admin/users/' + id + '/' + a, { method: 'POST', body: body || {} }).then(function (d) { done(d); }); };
          if (a === 'chatfreeze' && !u.chatBanned) return reasonSheet(u, function (reason) { go({ reason: reason }); });
          if (a === 'level') return levelSheet(u, function () { refreshOne(id); });
          if (a === 'dmlist') return api('/api/admin/users/' + id + '/dm-listed', { method: 'POST', body: { listed: !u.dmListed } }).then(function (d) { if (d.success) { KM.toast(d.listed ? 'Now in the chat list' : 'Removed from the chat list', 'ok'); refreshOne(id); } else KM.toast(d.error || 'Failed', 'er'); });
          if (a === 'promote') return KM.confirm({ title: u.isAdmin ? 'Remove admin?' : 'Make @' + u.username + ' an admin?', text: u.isAdmin ? 'They lose access to the admin panel.' : 'They get full access to the admin panel.', ok: u.isAdmin ? 'Remove' : 'Make admin', danger: !u.isAdmin }).then(function (y) { if (y) go(); });
          go();
        };
      });
    }
    function refreshOne(id) {
      var u = st.list.filter(function (x) { return x._id === id; })[0]; if (!u) return;
      api('/api/admin/users?search=' + encodeURIComponent(u.username)).then(function (d) {
        var nu = (d.users || []).filter(function (x) { return x._id === id; })[0]; if (!nu) return;
        st.list = st.list.map(function (x) { return x._id === id ? nu : x; });
        var el = $('[data-u="' + id + '"]', list); if (el) { el.outerHTML = card(nu); bindActs(); }
      });
    }
    $('[data-q]', b).oninput = function (e) { clearTimeout(tq); tq = setTimeout(function () { st.q = e.target.value.trim(); load(true); }, 380); };
    $('[data-dd="show"]', b).onclick = function () { pick('Show', SHOWS.map(function (x) { return { v: x[0], l: x[1] }; }), st.show, function (v) { st.show = v; $('[data-dd="show"] b', b).textContent = SHOWS.filter(function (x) { return x[0] === v; })[0][1]; load(true); }); };
    $('[data-dd="sort"]', b).onclick = function () { pick('Sort users by', SORTS.map(function (x) { return { v: x[0], l: x[1] }; }), st.sort, function (v) { st.sort = v; $('[data-dd="sort"] b', b).textContent = SORTS.filter(function (x) { return x[0] === v; })[0][1]; load(true); }); };
    load(true);
    return { destroy: function () { alive = false; } };
  } });
  /* the admin level of an account, with how long it lasts */
  function lvlOf(u) { var until = u.adminUntil ? Date.parse(u.adminUntil) : 0; if (until && until < Date.now()) return null; return u.isAdmin ? 'full' : (u.adminRole === 'monitor' || u.adminRole === 'badge') ? u.adminRole : null; }
  var LVL = { full: 'Full admin', monitor: 'Monitoring admin', badge: 'Admin badge' };
  function lvlTag(u) { var l = lvlOf(u); if (!l) return ''; return '<i class="wa">' + LVL[l] + (u.adminUntil ? ' until ' + KM.date(u.adminUntil) : '') + '</i> · '; }
  function levelSheet(u, after) {
    var cur = lvlOf(u) || 'none', role = cur, dur = 'forever';
    var OPTS = [['full', 'Full admin', 'Everything, like you'], ['monitor', 'Monitoring admin', 'Opens the admin panel to watch only: dashboard, statistics (no money), alerts, servers, databases, monitoring, reports (read only), users (no e-mails or numbers). Can delete community messages; you see what was deleted.'], ['badge', 'Admin badge only', 'The badge on their name. No access to the admin panel.'], ['none', 'Not an admin', 'Removes any admin level']];
    var DUR = [['forever', 'Forever'], ['30', '1 month'], ['60', '2 months'], ['90', '3 months'], ['custom', 'Type the number of days']];
    var s = KM.sheet({ title: 'Admin level of @' + u.username, html: '<p class="sub" style="margin-bottom:10px">Now: <b>' + (cur === 'none' ? 'not an admin' : LVL[cur]) + '</b>' + (u.adminUntil && cur !== 'none' ? ' until ' + KM.date(u.adminUntil) : '') + '</p>' +
      '<div class="ad-xlist">' + OPTS.map(function (o) { return '<button class="ad-tick tap' + (role === o[0] ? ' on' : '') + '" data-r="' + o[0] + '"><span class="ad-cb">' + ic('check') + '</span><span class="ad-xt"><b>' + o[1] + '</b><small>' + o[2] + '</small></span></button>'; }).join('') + '</div>' +
      '<div data-durbox><label class="ad-lbl">How long</label>' + dd('Duration', 'Forever', 'dur') + '<input class="inp" type="number" min="1" max="3650" data-days placeholder="Number of days" style="margin-top:10px;display:none"></div>' +
      '<button class="btn block tap" data-ok style="margin-top:14px">Save</button>' });
    var sync = function () { $$('[data-r]', s.el).forEach(function (x) { x.classList.toggle('on', x.dataset.r === role); }); $('[data-durbox]', s.el).style.display = role === 'none' ? 'none' : ''; };
    $$('[data-r]', s.el).forEach(function (x) { x.onclick = function () { role = x.dataset.r; sync(); }; });
    $('[data-dd="dur"]', s.el).onclick = function () { pick('How long', DUR.map(function (x) { return { v: x[0], l: x[1] }; }), dur, function (v) { dur = v; $('[data-dd="dur"] b', s.el).textContent = DUR.filter(function (x) { return x[0] === v; })[0][1]; $('[data-days]', s.el).style.display = v === 'custom' ? '' : 'none'; if (v === 'custom') $('[data-days]', s.el).focus(); }); };
    sync();
    $('[data-ok]', s.el).onclick = function () {
      var days = role === 'none' || dur === 'forever' ? 0 : dur === 'custom' ? parseInt($('[data-days]', s.el).value, 10) : +dur;
      if (dur === 'custom' && role !== 'none' && !(days >= 1 && days <= 3650)) return KM.toast('Type a number of days (1 to 3650)', 'er');
      var txt = role === 'none' ? 'Remove every admin level from @' + u.username + '?' : 'Make @' + u.username + ' ' + LVL[role].toLowerCase() + (days ? ' for ' + days + ' day' + (days === 1 ? '' : 's') : ' with no end date') + '?';
      KM.confirm({ title: 'Save admin level?', text: txt + (role === 'full' ? ' A full admin can do everything you can.' : ''), ok: 'Save', danger: role === 'full' }).then(function (y) {
        if (!y) return; s.close();
        securitySheet(function (dob, pin) {   /* making / changing an admin needs the date of birth + PIN */
          api('/api/admin/users/' + u._id + '/role', { method: 'POST', body: { role: role, days: days || null, dob: dob, pin: pin } }).then(function (d) { if (d.success) { KM.toast('Saved', 'ok'); if (after) after(); } else KM.toast(d.error || 'Failed', 'er'); });
        });
      });
    };
  }
  function numberSheet(title, text, def, cb, extra) {
    var s = KM.sheet({ title: title, html: '<p class="sub" style="margin-bottom:12px">' + esc(text) + '</p><input class="inp" type="number" min="1" max="999" value="' + def + '" data-n>' + (extra || '') + '<button class="btn block tap" data-ok style="margin-top:12px">Save</button>' });
    $('[data-ok]', s.el).onclick = function () { var n = parseInt($('[data-n]', s.el).value, 10); if (!n || n < 1) return KM.toast('Enter a number', 'er'); var ex = $('[data-ex]', s.el); s.close(); cb(n, ex ? ex.dataset.v || ex.value : null); };
    var seg = $('[data-ex]', s.el); if (seg && seg.classList.contains('seg')) $$('button', seg).forEach(function (x) { x.onclick = function () { seg.dataset.v = x.dataset.v; $$('button', seg).forEach(function (y) { y.classList.toggle('on', y === x); }); }; });
  }
  function reasonSheet(u, cb) {
    var s = KM.sheet({ title: 'Hold chat for @' + u.username, html: '<p class="sub" style="margin-bottom:12px">They will not be able to send messages in the community chat. A reason is optional (they see it).</p><input class="inp" data-r placeholder="Reason (optional)" maxlength="200"><button class="btn block tap" data-ok style="margin-top:12px">Hold chat</button>' });
    $('[data-ok]', s.el).onclick = function () { var r = $('[data-r]', s.el).value.trim(); s.close(); cb(r); };
  }
  function premiumSheet(u, cb) { premiumSheetFor(u.username ? '@' + u.username : 'Premium', 'Premium for this account and its bots.', cb, true); }
  // Premium history for a user — how/when/by whom premium was granted or revoked, current plan + perk balances
  function phMonths(days) { if (days == null) return ''; var m = days / 30; return (Number.isInteger(m) ? m : m.toFixed(1)) + (m === 1 ? ' month' : ' months'); }
  function phWho(x) {
    var by = x.by || '';
    if (x.source === 'payment') return 'Site payment' + (by.indexOf('payment:') === 0 ? ' · ref ' + by.slice(8) : '');
    if (x.source === 'redeem') return 'Redeem code ' + by.replace(/^redeem:/, '');
    if (x.source === 'celebration') return 'Celebration gift';
    if (x.source === 'admin') return 'By admin @' + by;
    return by || 'System';
  }
  function renderPH(d, u) {
    var cur = d.current || {}, b = d.balances || {}, dt = function (x) { return x ? KM.date(x) : '—'; };
    var box = 'background:var(--s2);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:10px;font-size:13.5px;color:var(--t1);line-height:1.6';
    var h = '<div style="font-weight:800;margin:0 0 10px">@' + esc(u.username) + '</div>';
    h += '<div style="' + box + '"><b style="color:var(--tx)">Current</b><br>' +
      (cur.active ? '<span style="color:var(--ok);font-weight:700">● Premium</span> until <b>' + dt(cur.until) + '</b>' + (cur.startedAt ? '<br><small style="color:var(--t2)">Started ' + dt(cur.startedAt) + '</small>' : '')
        : '<span style="color:var(--t2)">Not premium</span>' + (cur.verified ? ' · <span style="color:var(--ok)">Verified</span>' : '')) + '</div>';
    h += '<div style="' + box + '"><b style="color:var(--tx)">Balances</b><br>🪙 ' + (b.coins != null ? b.coins : 0) + ' coins · 🤖 ' + (b.botSpaces != null ? b.botSpaces : '–') + ' spaces' +
      (b.channelReactLeft != null ? '<br>Channel React left: ' + b.channelReactLeft + (b.channelReactTotal != null ? ' / ' + b.channelReactTotal : '') : '') +
      (b.apiCredits != null ? '<br>API credits: ' + b.apiCredits : '') + '</div>';
    if (d.numbers && d.numbers.length) {
      h += '<div style="' + box + '"><b style="color:var(--tx)">Bot numbers</b>' + d.numbers.map(function (n) {
        var ok = !n.revoked && n.until && new Date(n.until) > new Date();
        return '<br>+' + esc(n.number) + ' — ' + (ok ? 'until <b>' + dt(n.until) + '</b>' : '<span style="color:var(--t2)">expired/none</span>');
      }).join('') + '</div>';
    }
    h += '<b style="color:var(--tx)">History</b>';
    if (!d.log || !d.log.length) return h + '<p class="sub" style="margin-top:6px">No records yet. New grants/revokes will show here.</p>';
    h += '<div style="margin-top:8px">' + d.log.map(function (x) {
      var grant = x.action === 'grant', col = grant ? 'var(--ok)' : 'var(--er)';
      return '<div style="border-left:3px solid ' + col + ';background:var(--s2);border-radius:8px;padding:8px 10px;margin-bottom:8px;font-size:13px">' +
        '<div style="font-weight:700;color:' + col + '">' + (grant ? '➕ Granted' : '➖ Revoked') + (grant && x.days != null ? ' · ' + phMonths(x.days) : '') + '</div>' +
        '<div style="color:var(--t1)">' + esc(phWho(x)) + (x.number ? ' · bot +' + esc(x.number) : '') + '</div>' +
        '<div style="color:var(--t2);font-size:11.5px">' + dt(x.at) + (grant && x.until ? ' → until ' + dt(x.until) : '') + '</div></div>';
    }).join('') + '</div>';
    return h;
  }
  function premHistorySheet(u) {
    var s = KM.sheet({ title: 'Premium history', html: '<div data-ph style="min-height:90px;display:flex;align-items:center;justify-content:center;color:var(--t2)"><i class="spinner"></i></div>' });
    api('/api/admin/users/' + u._id + '/premium-log').then(function (d) {
      var box = $('[data-ph]', s.el); if (!box) return;
      if (!d.success) { box.innerHTML = '<p class="sub">' + esc(d.error || 'Failed') + '</p>'; return; }
      box.style.display = 'block'; box.style.minHeight = '0'; box.innerHTML = renderPH(d, u);
    });
  }

  /* ════════════ Server Fleet ════════════ (compact rows, open one for its buttons; "Select" ticks several for one action) */
  KM.screen('a-fleet', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Server Fleet', icon: 'server', ia: '#8b5cf6', ib: '#6d28d9', acts: '<button class="ibtn tap" data-rf aria-label="Refresh">' + ic('refresh') + '</button>' }), b = f.body, alive = true;
    if (guard(b)) return {};
    var filt = 'all', sortBy = 'over', data = null, sel = {}, selMode = false, open = {}, auto = null;
    var FSORT = [['over', 'Problems first'], ['newest', 'Newest servers first'], ['oldest', 'Oldest servers first'], ['most', 'Most bots first'], ['fewest', 'Fewest bots first'], ['room', 'Most free places first'], ['acct', 'Server account']];
    var nm = function (s) { return s.serverNumber ? 'Server ' + s.serverNumber : 'New server'; };
    var key = function (s) { return s.appName || ('id:' + s._id); };
    var isDown = function (s) { return s.status === 'failed' || (s.status === 'active' && (s.live === false || s.healthy === false)); };
    var rankOf = function (s) { var ov = s.status === 'active' && s.liveSessions != null && s.liveSessions > s.capacity; return isDown(s) ? 0 : s.loading ? 1 : s.redeployError ? 2 : ov ? 3 : 4; };
    function stateOf(s) { return s.status !== 'active' ? (s.status === 'failed' ? ['Failed', 'er'] : [s.status.charAt(0).toUpperCase() + s.status.slice(1), 'wa']) : s.loading ? ['Restarting', 'wa'] : s.live === false ? ['Down', 'er'] : s.live ? ['Live', 'ok'] : ['Checking', '']; }
    function row(s) {
      var live = s.liveSessions, cap = s.capacity || 0, over = s.status === 'active' && live != null && live > cap, pct = live != null && cap ? Math.min(100, Math.round(live / cap * 100)) : 0, st = stateOf(s), k = key(s);
      return '<div class="ad-x' + (open[k] ? ' open' : '') + (sel[k] ? ' picked' : '') + '" data-k="' + esc(k) + '">' +
        '<button class="ad-xh tap" data-tg>' + (selMode ? '<span class="ad-cb">' + ic('check') + '</span>' : '<span class="ad-led ' + st[1] + '"></span>') +
        '<span class="ad-xt"><b>' + nm(s) + (s.premiumOnly ? ' <span class="ad-mini gold">' + ic('crown') + '</span>' : '') + (s.adminOnly ? ' <span class="ad-mini">' + ic('shield') + '</span>' : '') + (s.pinned ? ' <span class="ad-mini">' + ic('pin') + '</span>' : '') + '</b><small>Account ' + esc(s.herokuAcct || 1) + ' · <i class="' + st[1] + '">' + st[0] + '</i>' + (s.redeployError ? ' · <i class="er">redeploy failed</i>' : '') + '</small></span>' +
        '<span class="ad-xn"><b class="' + (over ? 'er' : '') + '">' + (live == null ? '—' : live) + '<small>/' + cap + '</small></b><span class="ad-mbar' + (over ? ' over' : pct >= 90 ? ' full' : '') + '"><i style="width:' + (over ? 100 : pct) + '%"></i></span></span>' + (selMode ? '' : '<span class="ad-xc">' + ic('chevD') + '</span>') + '</button>' +
        '<div class="ad-xb">' + (s.error && s.status === 'failed' ? '<p class="ad-err">' + esc(s.error) + '</p>' : '') + (s.redeployError ? '<p class="ad-err"><b>Last update failed:</b> ' + esc(s.redeployError) + '</p>' : '') +
          '<div class="chips"><span class="chip">' + esc(s.dynoSize || 'basic') + '</span>' + (over ? '<span class="chip" style="color:#f87171">' + (live - cap) + ' over its limit</span>' : '') + (s.flaps ? '<span class="chip">' + s.flaps + ' restarts / 2h</span>' : '') + (s.appName ? '<span class="chip">' + esc(s.appName) + '</span>' : '') + '</div>' +
          '<div class="ad-acts">' + (s.status === 'active' ? '<button class="ad-act tap" data-a="update">' + ic('refresh') + '<span>Update</span></button><button class="ad-act tap" data-a="limit">' + ic('sliders') + '<span>Limit</span></button><button class="ad-act tap gold" data-a="premium">' + ic('crown') + '<span>' + (s.premiumOnly ? 'Not premium' : 'Premium') + '</span></button><button class="ad-act tap" data-a="admin">' + ic('shield') + '<span>' + (s.adminOnly ? 'Open to all' : 'Admin only') + '</span></button><button class="ad-act tap" data-a="logs">' + ic('code') + '<span>Logs</span></button>' + (s.url ? '<button class="ad-act tap" data-a="view">' + ic('arrow') + '<span>View</span></button>' : '') + '' : '') + (s.appName ? '<button class="ad-act tap" data-a="pin">' + ic('pin') + '<span>' + (s.pinned ? 'Unpin' : 'Pin to top') + '</span></button>' : '') + (!s.serverNumber && s.status !== 'deleting' && !RO() ? '<button class="ad-act tap gold" data-a="fix">' + ic('refresh') + '<span>Fix</span></button>' : '') + '<button class="ad-act tap er" data-a="delete">' + ic('trash') + '<span>Delete</span></button></div></div></div>';
    }
    function shownList() {
      var all = data.servers || [];
      var over = function (s) { return s.status === 'active' && s.liveSessions != null && s.liveSessions > s.capacity; };
      var L = /^acct:/.test(filt) ? all.filter(function (s) { return (s.herokuAcct || 1) === +filt.slice(5); }) : filt === 'over' ? all.filter(over) : filt === 'down' ? all.filter(isDown) : filt === 'upfail' ? all.filter(function (s) { return !!s.redeployError; }) : filt === 'prem' ? all.filter(function (s) { return s.premiumOnly; }) : filt === 'admin' ? all.filter(function (s) { return s.adminOnly; }) : filt === 'restart' ? all.filter(function (s) { return s.loading; }) : all.slice();
      var n = function (s) { return s.serverNumber || 1e6; }, lv = function (s) { return s.liveSessions || 0; };
      return L.sort(function (a, c) {
        if (sortBy === 'over') { var ra = rankOf(a), rc = rankOf(c); if (ra !== rc && (ra < 4 || rc < 4)) return ra - rc; }   // down, restarting, failed update, over the limit: always on top
        if (!!c.pinned !== !!a.pinned) return c.pinned ? 1 : -1;   // then pinned servers
        return sortBy === 'newest' ? n(c) - n(a) : sortBy === 'oldest' ? n(a) - n(c) : sortBy === 'most' ? lv(c) - lv(a) : sortBy === 'fewest' ? lv(a) - lv(c) : sortBy === 'room' ? ((c.capacity || 0) - lv(c)) - ((a.capacity || 0) - lv(a)) : sortBy === 'acct' ? (a.herokuAcct || 1) - (c.herokuAcct || 1) || n(a) - n(c)
          : rankOf(a) - rankOf(c) || (over(c) && over(a) ? (c.liveSessions - c.capacity) - (a.liveSessions - a.capacity) : 0) || n(c) - n(a);
      });
    }
    function paint() {
      if (!data) return; var all = data.servers || [];
      var act = all.filter(function (s) { return s.status === 'active'; }), bots = act.reduce(function (a, s) { return a + (s.liveSessions || 0); }, 0), room = act.filter(function (s) { return !s.premiumOnly && !s.adminOnly; }).reduce(function (a, s) { return a + Math.max(0, (s.capacity || 0) - (s.liveSessions || 0)); }, 0);
      var nOver = all.filter(function (s) { return s.status === 'active' && s.liveSessions != null && s.liveSessions > s.capacity; }).length, nDown = all.filter(isDown).length, nRs = all.filter(function (s) { return s.loading; }).length;
      var ACCTS = (data.herokuAccounts || []).map(function (a) { return ['acct:' + a.n, 'Server account ' + a.n + (a.email ? ' · ' + a.email : ''), all.filter(function (s) { return (s.herokuAcct || 1) === a.n; }).length]; });
      var FSHOW = function () { return ACCTS.concat([['all', 'All servers', all.length], ['over', 'Over their limit', nOver], ['down', 'Down or failed', nDown], ['restart', 'Restarting', nRs], ['upfail', 'Update failed', all.filter(function (s) { return !!s.redeployError; }).length], ['prem', 'Premium servers', all.filter(function (s) { return s.premiumOnly; }).length], ['admin', 'Admin-only servers', all.filter(function (s) { return s.adminOnly; }).length]]); };
      var shown = shownList(), nSel = Object.keys(sel).filter(function (k) { return sel[k]; }).length;
      b.innerHTML = (RO() ? '' : '<div class="card" style="margin:0 0 14px;padding:14px"><div class="sec" style="margin-top:0"><h3>Add an existing server</h3><span>Paste its Railway link here</span></div><label class="ad-lbl">Server link</label><input class="inp" type="url" data-fleet-server-url placeholder="kingmd.up.railway.app" autocomplete="url"><div class="ad-ddrow two" style="margin-top:8px"><div><label class="ad-lbl">Server name (optional)</label><input class="inp" data-fleet-server-name placeholder="KING MD Server" maxlength="60"></div><div><label class="ad-lbl">Bot slots</label><input class="inp" type="number" min="1" max="10000" value="25" data-fleet-server-cap></div></div><button class="btn block tap" data-fleet-register style="margin-top:10px">' + ic('link') + ' Add Server Link</button></div>') +
        '<div class="ad-tiles three"><div class="ad-tile"><b>' + act.length + '</b><small>Servers live</small></div><div class="ad-tile"><b>' + F(bots) + '</b><small>Bots</small></div><div class="ad-tile"><b class="' + (room ? '' : 'er') + '">' + F(room) + '</b><small>Free places</small></div></div>' +
        '<div class="ad-ddrow two" style="margin-top:14px">' + dd('Show', FSHOW().filter(function (x) { return x[0] === filt; })[0][1], 'show') + dd('Sort by', FSORT.filter(function (x) { return x[0] === sortBy; })[0][1], 'sort') + '</div>' +
        (RO() ? '' : '<div class="ad-tools"><button class="btn alt sm tap" data-sel>' + ic('check') + ' ' + (selMode ? 'Done' : 'Select') + '</button>' + (selMode ? '<button class="btn alt sm tap" data-all>Select all shown</button>' : '<button class="btn alt sm tap" data-pair>' + ic('link') + ' Pair to server</button><button class="btn alt sm tap" data-flog>' + ic('code') + ' Live logs</button><button class="btn sm tap" data-add>' + ic('plus') + ' Add servers</button>') + '<span data-cancelslot>' + (updRunning ? cancelBtn() : '') + '</span></div>') +
        '<div data-updq></div><div data-delq></div>' +
        '<div class="ad-xlist" data-ls>' + (shown.length ? shown.map(row).join('') : '<div class="empty"><b>Nothing here</b></div>') + '</div>' +
        '<div class="sec"><h3>Server accounts</h3><span>Lock = no new bots go there</span></div><div class="grp">' + (data.herokuAccounts || []).map(function (a) { return '<div class="row"><div class="ri tap" data-acc="' + a.n + '" style="--a:#64748b;--b:#334155">' + ic('server') + '</div><div class="rt tap" data-acc="' + a.n + '"><b>Account ' + a.n + (a.locked ? ' · <span style="color:#fbbf24">Locked</span>' : '') + '</b><small>' + esc(a.email || 'key not answering') + ' · ' + a.servers + ' fleet' + (a.apps != null ? ' · ' + a.apps + ' apps in total' : '') + accDays(a.n) + '</small></div>' + (RO() ? '' : '<button class="ad-sw' + (a.locked ? ' on' : '') + '" data-lock="' + a.n + '" aria-label="Lock account"></button>') + '</div>'; }).join('') + '</div>' +
        (RO() ? '' : '<div class="sec"><h3>Automatic care</h3></div><div class="grp" data-auto><div class="row"><div class="rt"><small>Loading…</small></div></div></div>') +
        (RO() ? '' : '<div class="grp" style="margin-top:14px">' + toolRow(['a-move', 'Move bots between servers or accounts', 'arrow', '#7c3aed', '#5b21b6', '']) + '</div>') +
        (selMode ? '<div class="ad-selbar"><b>' + nSel + ' selected</b><button class="ad-act tap" data-ba="update">' + ic('refresh') + '<span>Update</span></button><button class="ad-act tap" data-ba="limit">' + ic('sliders') + '<span>Limit</span></button><button class="ad-act tap gold" data-ba="premium">' + ic('crown') + '<span>Premium</span></button><button class="ad-act tap" data-ba="admin">' + ic('shield') + '<span>Admin only</span></button><button class="ad-act tap er" data-ba="delete">' + ic('trash') + '<span>Delete</span></button><span data-cancelslot>' + (updRunning ? cancelBtn(true) : '') + '</span></div>' : '');
      var regLink = $('[data-fleet-register]', b); if (regLink) regLink.onclick = function () {
        var url = String($('[data-fleet-server-url]', b).value || '').trim();
        var name = String($('[data-fleet-server-name]', b).value || '').trim();
        var capacity = parseInt($('[data-fleet-server-cap]', b).value, 10) || 25;
        if (!url) return KM.toast('Paste the server link first', 'er');
        if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
        var parsed; try { parsed = new URL(url); } catch (_) {}
        if (!parsed || parsed.protocol !== 'https:' || !parsed.hostname || parsed.username || parsed.password) return KM.toast('Enter a valid HTTPS server link', 'er');
        regLink.disabled = true; regLink.textContent = 'Adding server…';
        api('/api/admin/servers/add', { method: 'POST', body: { url: url, name: name, capacity: capacity } }).then(function (d) {
          if (d.success) { KM.toast('Server link added. Checking its status…', 'ok'); load(); }
          else { regLink.disabled = false; regLink.innerHTML = ic('link') + ' Add Server Link'; KM.toast(d.error || 'Could not add server', 'er'); }
        }).catch(function () { regLink.disabled = false; regLink.innerHTML = ic('link') + ' Add Server Link'; });
      };
      $('[data-dd="show"]', b).onclick = function () { pick('Show', FSHOW().map(function (x) { return { v: x[0], l: x[1], s: x[2] + ' server' + (x[2] === 1 ? '' : 's') }; }), filt, function (v) { filt = v; paint(); }); };
      $('[data-dd="sort"]', b).onclick = function () { pick('Sort servers by', FSORT.map(function (x) { return { v: x[0], l: x[1] }; }), sortBy, function (v) { sortBy = v; paint(); }); };
      var sb = $('[data-sel]', b); if (sb) sb.onclick = function () {
        if (selMode) { selMode = false; sel = {}; return paint(); }
        var groups = FSHOW().filter(function (x) { return x[2] > 0 || x[0] === 'all'; });
        pick('Select servers', [{ v: 'hand', l: 'Tick them one by one', s: 'Start with nothing selected' }].concat(groups.map(function (x) { return { v: x[0], l: x[1], s: x[2] + ' server' + (x[2] === 1 ? '' : 's') + ' — select them all' }; })), '', function (v) {
          selMode = true; sel = {};
          if (v !== 'hand') { filt = v; shownList().forEach(function (s) { sel[key(s)] = true; }); }
          paint();
        });
      };
      var all2 = $('[data-all]', b); if (all2) all2.onclick = function () { var sh = shownList(), every = sh.every(function (s) { return sel[key(s)]; }); sh.forEach(function (s) { sel[key(s)] = !every; }); paint(); };
      var add = $('[data-add]', b); if (add) add.onclick = addSheet;
      var fl = $('[data-flog]', b); if (fl) fl.onclick = function () {   // every server's live lines in one console (nothing saved); a one-time ticket proves the sign-in
        var w = window.open('', '_blank');
        api('/api/admin/fleet/view-ticket', { method: 'POST', body: {} }).then(function (d) {
          if (!d.success || !d.url) { if (w) w.close(); return KM.toast(d.error || 'Could not open the console', 'er'); }
          if (w) { w.opener = null; w.location.replace(location.origin + d.url); } else location.href = location.origin + d.url;
        });
      };
      $$('[data-lock]', b).forEach(function (x) { x.onclick = function () { var n = +x.dataset.lock, on = !x.classList.contains('on'); api('/api/admin/servers/lock-account', { method: 'POST', body: { acct: n, locked: on } }).then(function (d) { if (d.success) { KM.toast('Account ' + n + (on ? ' locked' : ' open again'), 'ok'); load(); } else KM.toast(d.error || 'Failed', 'er'); }); }; });
      if (!RO()) $$('[data-acc]', b).forEach(function (x) { x.onclick = function () { accSheet(+x.dataset.acc); }; });
      var pr = $('[data-pair]', b); if (pr) pr.onclick = pairSheet;
      bindTools(b); bind(); if (!RO()) { paintAuto(); delQueue(); updQueue(); }
    }
    var accDays = function (n) { var a = auto && (auto.accounts || []).filter(function (x) { return x.acct === n; })[0]; if (!a || !a.expiresAt) return ''; var dl = Math.ceil(a.daysLeft); return ' · <span style="color:' + (dl <= (auto.rotateDays || 5) ? '#f87171' : dl <= (auto.rotateDays || 5) + 5 ? '#fbbf24' : '#4ade80') + '">' + (dl <= 0 ? 'out' : dl + ' day' + (dl === 1 ? '' : 's') + ' left') + '</span>'; };
    function accSheet(n) {
      var go = function () {
        var a = (auto.accounts || []).filter(function (x) { return x.acct === n; })[0] || { acct: n }, others = (auto.accounts || []).filter(function (x) { return x.acct !== n && x.keyWorks; });
        var counting = !!a.expiresAt, dl = a.daysLeft, to = others[0] ? others[0].acct : 0;
        var s = KM.sheet({ title: 'Server account ' + n, html: '<div class="ad-plan">' + line('Key', a.keyWorks ? 'works' : 'not working', a.keyWorks ? 'ok' : 'er') + line('Email', esc(a.email || 'not available')) + line('Servers', (a.premiumApps || 0) + ' premium of ' + (a.totalApps || 0)) + (a.createdAt ? line('Created on the server host', KM.date(a.createdAt) + (a.dateFrom === 'manual' ? ' (end date set by you)' : '')) : '') + line('Runs out', counting ? (dl <= 0 ? 'already out' : dl < 1 ? 'today' : 'in ' + Math.ceil(dl) + ' day' + (Math.ceil(dl) === 1 ? '' : 's')) + ' · ' + KM.date(a.expiresAt) : 'not counting yet', counting && dl <= (auto.rotateDays || 5) ? 'er' : '') + '</div>' +
          '<label class="ad-lbl">Days this account has left</label><input class="inp" type="number" min="1" max="120" data-d value="' + (counting ? Math.max(0, Math.ceil(dl)) : 30) + '"><div class="ad-tools"><button class="btn sm tap" data-sv>' + (counting ? 'Save' : 'Start counting') + '</button>' + (counting ? '<button class="btn alt sm tap" data-stop>Stop counting</button>' : '') + '</div>' +
          (a.premiumApps && others.length ? '<label class="ad-lbl">Move its ' + a.premiumApps + ' premium server' + (a.premiumApps === 1 ? '' : 's') + ' to</label>' + dd('Account', 'Account ' + to, 'to') + '<button class="btn danger sm block tap" data-rot style="margin-top:10px">' + ic('arrow') + ' Move them there now</button>' : '') });
        var ex = function (body) { api('/api/admin/heroku-accounts/' + n + '/expiry', { method: 'POST', body: body }).then(function (r) { if (!r.success) return KM.toast(r.error || 'Failed', 'er'); KM.toast('Saved', 'ok'); s.close(); auto = null; accShown = 0; paint(); }); };
        $('[data-sv]', s.el).onclick = function () { var d = +$('[data-d]', s.el).value; if (!(d >= 1)) return KM.toast('Type how many days are left (1 or more)', 'er'); ex({ days: d }); };
        var st = $('[data-stop]', s.el); if (st) st.onclick = function () { ex({ clear: true }); };
        var tb = $('[data-dd="to"]', s.el); if (tb) tb.onclick = function () { pick('Move to', others.map(function (o) { return { v: String(o.acct), l: 'Account ' + o.acct, s: o.email || '' }; }), String(to), function (v) { to = +v; $('[data-dd="to"] b', s.el).textContent = 'Account ' + to; }); };
        var rot = $('[data-rot]', s.el); if (rot) rot.onclick = function () { KM.confirm({ title: 'Move them to account ' + to + ' now?', text: 'Their bots keep running; the servers just change owner.', ok: 'Move' }).then(function (y) { if (y) api('/api/admin/heroku-accounts/rotate', { method: 'POST', body: { from: n, to: to }, timeout: 120000 }).then(function (d) { if (!d.success) return KM.toast(d.error || 'Failed', 'er'); var bad = d.failed && d.failed.length; KM.toast('Moved ' + d.moved + ' of ' + d.total + ' to account ' + d.to + (bad ? ' — ' + bad + ' failed: ' + d.failed.slice(0, 2).map(function (x) { return x.appName + ': ' + String(x.error || '').slice(0, 80); }).join(' | ') : ''), bad ? 'er' : 'ok'); s.close(); auto = null; accShown = 0; load(); }); }); };
      };
      if (auto && auto.accounts) go(); else api('/api/admin/fleet-auto').then(function (d) { if (d.success) { auto = d; go(); } });
    }
    function pairSheet() {
      var list = (data.servers || []).filter(function (s) { return s.status === 'active' && s.appName; }).sort(function (a, c) { return (a.serverNumber || 0) - (c.serverNumber || 0); });
      var app = (list.filter(function (s) { return s.adminOnly; })[0] || list[0] || {}).appName || '';
      var nm = function (a) { var s = list.filter(function (x) { return x.appName === a; })[0]; return s ? 'Server ' + (s.serverNumber || '?') + ' · ' + (s.liveSessions == null ? '—' : s.liveSessions) + '/' + s.capacity + (s.adminOnly ? ' · admin-only' : '') : 'Choose a server'; };
      var s = KM.sheet({ title: 'Pair a number', html: '<input class="inp" inputmode="numeric" data-ph placeholder="Phone number with country code"><div style="margin-top:10px">' + dd('Server', nm(app), 'srv') + '</div><button class="btn block tap" data-ok style="margin-top:12px">' + ic('link') + ' Get pairing code</button><div data-res></div>' });
      $('[data-dd="srv"]', s.el).onclick = function () { pick('Server', list.map(function (x) { return { v: x.appName, l: 'Server ' + (x.serverNumber || '?'), s: (x.liveSessions == null ? '—' : x.liveSessions) + ' / ' + x.capacity + ' bots' + (x.adminOnly ? ' · admin-only' : '') + (x.premiumOnly ? ' · premium' : '') }; }), app, function (v) { app = v; $('[data-dd="srv"] b', s.el).textContent = nm(v); }, true); };
      $('[data-ok]', s.el).onclick = function () {
        var ph = $('[data-ph]', s.el).value.trim(); if (!ph) return KM.toast('Enter a phone number', 'er'); if (!app) return KM.toast('Pick a target server', 'er');
        var btn = $('[data-ok]', s.el); btn.disabled = true;
        api('/api/admin/pair', { method: 'POST', body: { phoneNumber: ph, appName: app }, timeout: 60000 }).then(function (d) {
          btn.disabled = false; if (!d.success) return KM.toast(d.error || 'Pairing failed', 'er');
          var code = String(d.pairingCode || '').replace(/[^A-Za-z0-9]/g, '');
          $('[data-res]', s.el).innerHTML = '<div class="card" style="margin-top:12px;text-align:center"><small class="note">Pairing code (' + esc(nm(app).split(' · ')[0]) + ')</small><div style="font:800 26px/1.3 ui-monospace,monospace;letter-spacing:.12em;margin:6px 0">' + esc(code.replace(/(.{4})(?=.)/, '$1-')) + '</div><button class="btn alt sm tap" data-cp>' + ic('copy') + ' Copy</button></div>';
          $('[data-cp]', s.el).onclick = function () { KM.copy(code, 'Code copied'); };
        });
      };
    }
    var dqT = null, accShown = 0, uqT = null, updRunning = false;
    // Cancel: no NEW server starts updating; the ones already updating finish normally
    function cancelBtn(act) { return act ? '<button class="ad-act tap er" data-cancelupd>' + ic('x') + '<span>Cancel update</span></button>' : '<button class="btn danger sm tap" data-cancelupd>' + ic('x') + ' Cancel update</button>'; }
    function bindCancel() {
      $$('[data-cancelupd]', b).forEach(function (cb) {
        cb.onclick = function () {
          KM.confirm({ title: 'Cancel the update?', text: 'Servers still waiting will not be updated. The ones already updating finish normally.', ok: 'Cancel update', danger: true }).then(function (y) {
            if (!y) return;
            $$('[data-cancelupd]', b).forEach(function (x) { x.disabled = true; });
            api('/api/admin/servers/redeploy-cancel', { method: 'POST', body: {} }).then(function (d) { KM.toast((d && d.message) || (d && d.success ? 'Cancelled' : 'Could not cancel'), d && d.success ? 'ok' : 'er'); updQueue(); });
          });
        };
      });
    }
    function paintCancel() { $$('[data-cancelslot]', b).forEach(function (slot) { var act = !!slot.closest('.ad-selbar'); slot.innerHTML = updRunning ? cancelBtn(act) : ''; }); bindCancel(); }
    // the fleet update while it runs: how many are done, updating, waiting, and how many already run the newest code
    function updQueue() {
      clearTimeout(uqT);
      api('/api/admin/servers/update-status').then(function (d) {
        var box = $('[data-updq]', b); if (!box || !alive) return;
        if (!d.success) { box.innerHTML = ''; return; }
        var r = d.round || {};
        if (updRunning !== !!d.running) { updRunning = !!d.running; paintCancel(); }
        if (!d.running) {
          box.innerHTML = r.total ? '<div class="ad-alert ok"><span class="ad-al-ic">' + ic('check') + '</span><span class="ad-al-t">Last update finished: ' + r.done + ' updated' + (r.failed ? ', ' + r.failed + ' failed' : '') + '. ' + d.newest + ' of ' + d.servers + ' servers run the newest code (build ' + esc(d.code) + ').</span></div>' : '';
          uqT = setTimeout(updQueue, 60000); return;
        }
        var left = (r.total || 0) - (r.done || 0) - (r.failed || 0);
        box.innerHTML = '<div class="ad-alert wa"><span class="ad-al-ic">' + ic('refresh') + '</span><span class="ad-al-t"><b>Updating servers: ' + r.done + ' of ' + r.total + ' done</b><br>' +
          r.building + ' updating now · ' + r.waiting + ' waiting their turn' + (r.waitingStart ? ' · ' + r.waitingStart + ' restarting (updated once they are up)' : '') + (r.failed ? ' · ' + r.failed + ' failed' : '') +
          '<br>' + d.newest + ' of ' + d.servers + ' run the newest code (build ' + esc(d.code) + '). About ' + Math.max(1, Math.ceil(left * 4 / Math.max(3, r.building || 3))) + ' min left. You can close the app — it keeps going.' +
          (r.lastFail ? '<br><small>Last failed: ' + esc(r.lastFail.appName) + ' — ' + esc(r.lastFail.error) + '</small>' : '') + '<br><button class="btn danger sm tap" data-cancelupd style="margin-top:8px">' + ic('x') + ' Cancel update</button></span></div>';
        bindCancel();
        uqT = setTimeout(updQueue, 5000);
      });
    }
    function delQueue() {
      clearTimeout(dqT);
      api('/api/admin/servers/delete-queue/status').then(function (d) {
        var box = $('[data-delq]', b); if (!box || !alive) return;
        if (!d.success || (!d.working && !d.waiting)) { box.innerHTML = ''; return; }
        var last = (d.recent || [])[0];
        box.innerHTML = '<div class="ad-alert wa"><span class="ad-al-ic">' + ic('trash') + '</span><span class="ad-al-t">Deleting servers: ' + d.working + ' now, ' + d.waiting + ' waiting (3 at a time).' + (last ? ' Last: ' + esc(last.label || last.item || '') + (last.backups != null ? ' — ' + last.backups + ' bot backup(s) removed' : '') : '') + '</span></div>';
        dqT = setTimeout(delQueue, 5000);
      });
    }
    function paintAuto() {
      var box = $('[data-auto]', b); if (!box) return;
      var go = function () {
        var sw = function (k, t, s2, on) { return '<div class="row"><div class="rt"><b>' + t + '</b><small>' + s2 + '</small></div><button class="ad-sw' + (on ? ' on' : '') + '" data-au="' + k + '"></button></div>'; };
        box.innerHTML = sw('balance', 'Premium bots on premium servers', 'Moves Premium bots up, and bots whose Premium ended back down', auto.balance) + sw('spread', 'Keep servers under their limit', 'Moves extra bots off a server that holds 35 or more', auto.spread) + sw('rotate', 'Hand premium servers to the next server account', 'Before an account expires', auto.rotate) +
          '<div class="row tap" data-rd><div class="rt"><b>How many days before</b><small>When an account has this many days left, its premium servers move</small></div><span class="rv">' + (auto.rotateDays || 5) + '</span></div>' +
          (auto.alert ? '<div class="row"><div class="rt"><b style="color:#fbbf24">' + ic('warn') + ' Needs you</b><small>' + esc(auto.alert) + '</small></div></div>' : '') +
          (auto.log && auto.log.length ? '<div class="row"><div class="rt"><b>Last actions</b><small>' + auto.log.slice(0, 4).map(function (l) { return esc(KM.ago(l.at) + ' — ' + l.msg); }).join('<br>') + '</small></div></div>' : '');
        $('[data-rd]', box).onclick = function () { numberSheet('Days before it runs out', 'Move the premium servers when their server account has this many days left (1–20).', auto.rotateDays || 5, function (n) { api('/api/admin/fleet-auto', { method: 'POST', body: { rotateDays: n } }).then(function (d) { if (d.success) { auto.rotateDays = Math.max(1, Math.min(20, n)); go(); KM.toast('Saved', 'ok'); } else KM.toast(d.error || 'Failed', 'er'); }); }); };
        if (!accShown && auto.accounts) { accShown = 1; paint(); return; }
        $$('[data-au]', box).forEach(function (x) { x.onclick = function () { var k = x.dataset.au; optSw(x, 'au:' + k, function (want) { var body = {}; body[k] = want; return api('/api/admin/fleet-auto', { method: 'POST', body: body }).then(function (d) { if (!d || !d.success) throw new Error((d && d.error) || 'Could not save'); auto[k] = want; return want; }); }, function (on) { return on ? 'Switched on' : 'Switched off'; }); }; });
      };
      if (auto) return go();
      api('/api/admin/fleet-auto').then(function (d) { if (!alive || !d.success) return; auto = d; go(); });
    }
    function bind() {
      $$('[data-tg]', b).forEach(function (h) { h.onclick = function () { var el = h.parentNode, k = el.dataset.k; KM.buzz(4); if (selMode) { sel[k] = !sel[k]; el.classList.toggle('picked', !!sel[k]); var c = $('.ad-selbar b', b); if (c) c.textContent = Object.keys(sel).filter(function (x) { return sel[x]; }).length + ' selected'; return; } el.classList.toggle('open'); open[k] = el.classList.contains('open'); }; });
      $$('[data-a]', b).forEach(function (btn) {
        btn.onclick = function () {
          var el = btn.closest('[data-k]'), k = el.dataset.k, s = (data.servers || []).filter(function (x) { return key(x) === k; })[0] || {}, app = s.appName, a = btn.dataset.a, name = nm(s); KM.buzz(6);
          var done = function (d, msg) { if (d.success) { KM.toast(msg || 'Done', 'ok'); setTimeout(load, 800); } else KM.toast(d.error || 'Failed', 'er'); };
          if (a === 'fix') { KM.toast('Checking the server…'); return api('/api/admin/servers/fix', { method: 'POST', body: { item: k } }).then(function (d) { done(d, d.message || 'Fixing'); }); }
          if (a === 'update') return KM.confirm({ title: 'Update ' + name + '?', text: 'It gets the newest bot code and restarts. Its bots come back by themselves in a few minutes.', ok: 'Update' }).then(function (y) { if (y) api('/api/admin/servers/' + app + '/redeploy', { method: 'POST', body: {} }).then(function (d) { done(d, 'Updating ' + name); }); });
          if (a === 'limit') return numberSheet('Bot limit of ' + name, 'How many bots this server may hold. Bots already there keep running.', s.capacity || 15, function (n) { api('/api/admin/servers/' + app + '/capacity', { method: 'PATCH', body: { capacity: n } }).then(function (d) { done(d, 'Limit set to ' + n); }); });
          if (a === 'premium') return api('/api/admin/servers/' + app + '/premium-only', { method: 'PATCH', body: { premiumOnly: !s.premiumOnly } }).then(function (d) { done(d, s.premiumOnly ? 'Now an ordinary server' : 'Now a premium server'); });
          if (a === 'admin') return api('/api/admin/servers/' + app + '/admin-only', { method: 'PATCH', body: { adminOnly: !s.adminOnly } }).then(function (d) { done(d); });
          if (a === 'logs') return KM.go('a-logs/' + app);
          if (a === 'view') {   // the server's live console on this site: a one-time ticket proves the admin sign-in
            var w = window.open('', '_blank');
            return api('/api/admin/servers/view-ticket', { method: 'POST', body: app ? { appName: app } : { id: s._id } }).then(function (d) {
              if (!d.success || !d.url) { if (w) w.close(); return KM.toast(d.error || 'Could not open the server', 'er'); }
              if (w) { w.opener = null; w.location.replace(location.origin + d.url); } else location.href = location.origin + d.url;
            });
          }
          if (a === 'pin') return api('/api/admin/servers/' + encodeURIComponent(app) + '/pin', { method: 'PATCH', body: { pinned: !s.pinned } }).then(function (d) { done(d, s.pinned ? 'Unpinned' : 'Pinned to the top'); });
          if (a === 'delete') return KM.confirm({ title: 'Delete ' + name + '?', text: 'The server app is deleted with everything saved about it. Its bots go offline.', ok: 'Delete', danger: true }).then(function (y) { if (!y) return; var p = app ? '/api/admin/servers/' + app : '/api/admin/servers/by-id/' + s._id; api(p, { method: 'DELETE' }).then(function (d) { done(d, 'Deleting ' + name); }); });
        };
      });
      $$('[data-ba]', b).forEach(function (btn) {
        btn.onclick = function () {
          var picked = (data.servers || []).filter(function (s) { return sel[key(s)]; }), apps = picked.map(function (s) { return s.appName; }).filter(Boolean), a = btn.dataset.ba, n = picked.length; KM.buzz(6);
          if (!n) return KM.toast('Tick some servers first', 'er');
          var fin = function (msg) { KM.toast(msg, 'ok'); sel = {}; selMode = false; setTimeout(load, 900); };
          if (a === 'update') return KM.confirm({ title: 'Update ' + n + ' server' + (n === 1 ? '' : 's') + '?', text: 'Every one you ticked is rebuilt with the newest bot code and restarts (a few at a time, the rest wait their turn). It keeps going on its own even if you close the app. Their bots come back by themselves.', ok: 'Update all' }).then(function (y) { if (y) api('/api/admin/servers/redeploy-batch', { method: 'POST', body: { appNames: apps, force: true } }).then(function (d) { if (d.success) { fin(d.message || (d.queued + ' updating')); setTimeout(updQueue, 1500); } else KM.toast(d.error || d.message || 'Failed', 'er'); }); });
          if (a === 'limit') return numberSheet('Bot limit for ' + n + ' server' + (n === 1 ? '' : 's'), 'Set exactly: every ticked server gets this number. Raise: only servers below it go up.', 15, function (v, mode) { api('/api/admin/servers/bulk-capacity', { method: 'POST', body: { appNames: apps, capacity: v, mode: mode || 'set' } }).then(function (d) { if (d.success) fin('Limits saved'); else KM.toast(d.error || 'Failed', 'er'); }); }, '<div class="seg" data-ex data-v="set" style="margin-top:12px"><button class="on" data-v="set">Set exactly</button><button data-v="raise">Raise to at least</button></div>');
          if (a === 'premium' || a === 'admin') {
            var on = !picked.every(function (s) { return a === 'premium' ? s.premiumOnly : s.adminOnly; });
            return KM.confirm({ title: (on ? 'Make ' : 'Remove ') + (a === 'premium' ? 'premium' : 'admin only') + (on ? '' : ' from') + ' ' + n + ' server' + (n === 1 ? '' : 's') + '?', ok: 'Yes' }).then(function (y) {
              if (!y) return; Promise.all(apps.map(function (app) { return api('/api/admin/servers/' + app + '/' + (a === 'premium' ? 'premium-only' : 'admin-only'), { method: 'PATCH', body: a === 'premium' ? { premiumOnly: on } : { adminOnly: on } }); })).then(function (rs) { fin(rs.filter(function (r) { return r.success; }).length + ' of ' + n + ' changed'); });
            });
          }
          if (a === 'delete') return KM.confirm({ title: 'Delete ' + n + ' server' + (n === 1 ? '' : 's') + '?', text: 'Their server apps are deleted with everything saved about them, a few at a time. Their bots go offline.', ok: 'Delete', danger: true }).then(function (y) { if (y) api('/api/admin/servers/delete-queue', { method: 'POST', body: { items: picked.map(function (s) { return s.appName || s._id; }) } }).then(function (d) { if (d.success) fin(d.queued + ' queued for deletion'); else KM.toast(d.error || 'Failed', 'er'); }); });
        };
      });
    }
    function addSheet() {
      var accts = data.herokuAccounts || [{ n: 1 }], acN = (accts.filter(function (x) { return !x.locked; })[0] || accts[0] || { n: 1 }).n;
      var s = KM.sheet({ title: 'Add servers', html: '<p class="sub" style="margin-bottom:12px">Register an existing Railway or other HTTPS bot engine by its link. It will be saved in the server registry, so you do not need to edit app files. You can also create hosted servers below.</p>' +
        '<label class="ad-lbl">Existing server link</label><input class="inp" type="url" placeholder="kingmd.up.railway.app" data-server-url autocomplete="url">' +
        '<label class="ad-lbl">Server name (optional)</label><input class="inp" placeholder="KING MD Server" data-server-name maxlength="60">' +
        '<label class="ad-lbl">Bot slots</label><input class="inp" type="number" min="1" max="10000" value="25" data-server-cap>' +
        '<button class="btn block tap" data-register style="margin:8px 0 18px">' + ic('link') + ' Register server link</button><div class="sec"><h3>Create hosted servers</h3></div>' +
        '<label class="ad-lbl">How many</label><input class="inp" type="number" min="1" max="50" value="5" data-c>' +
        '<label class="ad-lbl">Bots per server</label><input class="inp" type="number" min="5" max="500" value="15" data-cap>' +
        '<label class="ad-lbl">Server account</label>' + dd('Account', 'Account ' + acN, 'ac') +
        '<div class="grp" style="margin-top:12px"><div class="row"><div class="rt"><b>Premium servers</b><small>Only Premium bots go there</small></div><button class="ad-sw" data-pr></button></div><div class="row"><div class="rt"><b>Admin only</b><small>Never used for public pairing</small></div><button class="ad-sw" data-ao></button></div></div>' +
        '<button class="btn block tap" data-ok style="margin-top:14px">' + ic('plus') + ' Create servers</button>' });
      $('[data-register]', s.el).onclick = function () {
        var url = String($('[data-server-url]', s.el).value || '').trim();
        var name = String($('[data-server-name]', s.el).value || '').trim();
        var capacity = parseInt($('[data-server-cap]', s.el).value, 10) || 25;
        if (!url) return KM.toast('Enter the server link first', 'er');
        if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
        var parsed; try { parsed = new URL(url); } catch (_) {}
        if (!parsed || !parsed.hostname || parsed.protocol !== 'https:' || parsed.username || parsed.password) return KM.toast('Enter a valid HTTPS server link', 'er');
        var btn = $('[data-register]', s.el); btn.disabled = true; btn.textContent = 'Saving server link…';
        api('/api/admin/servers/add', { method: 'POST', body: { url: url, name: name, capacity: capacity } }).then(function (d) {
          if (d.success) { KM.toast('Server link saved. Checking its engine status…', 'ok'); s.close(); load(); }
          else { btn.disabled = false; btn.innerHTML = ic('link') + ' Register server link'; KM.toast(d.error || 'Could not register server', 'er'); }
        }).catch(function () { btn.disabled = false; btn.innerHTML = ic('link') + ' Register server link'; });
      };
      $('[data-dd="ac"]', s.el).onclick = function () { pick('Server account', accts.filter(function (a) { return !a.locked; }).map(function (a) { return { v: String(a.n), l: 'Account ' + a.n, s: (a.email || 'key not answering') + ' · ' + a.servers + ' fleet' + (a.apps != null ? ' · ' + a.apps + ' apps in total' : '') + (a.daysLeft != null ? ' · ' + (a.daysLeft <= 0 ? '⏰ expired' : Math.ceil(a.daysLeft) + 'd left') : '') }; }), String(acN), function (v) { acN = +v; $('[data-dd="ac"] b', s.el).textContent = 'Account ' + acN; }); };
      $$('.ad-sw', s.el).forEach(function (x) { x.onclick = function () { x.classList.toggle('on'); }; });
      $('[data-ok]', s.el).onclick = function () {
        var count = parseInt($('[data-c]', s.el).value, 10), cap = parseInt($('[data-cap]', s.el).value, 10);
        if (!count || count < 1) return KM.toast('How many servers?', 'er');
        var body = { count: count, capacity: cap || 15, dynoSize: 'basic', acct: acN, premiumOnly: $('[data-pr]', s.el).classList.contains('on'), adminOnly: $('[data-ao]', s.el).classList.contains('on') };
        KM.confirm({ title: 'Create ' + count + ' server' + (count === 1 ? '' : 's') + '?', text: 'On server account ' + body.acct + ', ' + body.capacity + ' bots each. Each server is a paid Server dyno.', ok: 'Create' }).then(function (y) {
          if (!y) return; s.close(); api('/api/admin/servers/add', { method: 'POST', body: body }).then(function (d) { if (d.success) { KM.toast((d.queued || count) + ' server' + ((d.queued || count) === 1 ? '' : 's') + ' being created', 'ok'); setTimeout(load, 1500); } else KM.toast(d.error || 'Failed', 'er'); });
        });
      };
    }
    function load() { if (!data) b.innerHTML = skel(2, 70) + skel(8, 62); api('/api/admin/servers/list').then(function (d) { if (!alive) return; if (!d.success) { if (data) { KM.toast('Could not refresh the server list — showing the last one', 'er'); return; } b.innerHTML = '<div class="empty"><b>Could not load servers</b></div>'; return; } data = d; paint(); }); }
    load(); var tm = setInterval(function () { if (!document.hidden && !selMode && !document.querySelector('.sheet.on')) load(); }, 30000);
    $('[data-rf]', scr).onclick = function () { KM.buzz(6); load(); };
    return { destroy: function () { alive = false; clearInterval(tm); } };
  } });

  /* ════════════ Premium ════════════ (compact rows) */
  KM.screen('a-premium', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Premium', icon: 'crown', ia: '#f5b417', ib: '#b7790f' }), b = f.body, alive = true;
    if (guard(b)) return {};
    var tab = 'active', data = null, q = '', open = {};
    var date = function (x) { return KM.date(x); };
    function row(p) {
      var days = Math.max(0, Math.ceil((new Date(p.until) - Date.now()) / 86400000)), keep = Math.max(0, Math.ceil((new Date(p.keepUntil) - Date.now()) / 86400000));
      var right = p.kind === 'active' ? '<b class="' + (days <= 3 ? 'er' : days <= 7 ? 'wa' : '') + '">' + days + 'd</b>' : p.kind === 'recent' ? '<b class="er">' + keep + 'd</b>' : '';
      var info = p.kind === 'active' ? 'Until ' + date(p.until) : p.kind === 'recent' ? 'Expired ' + date(p.until) + ' · settings kept ' + keep + ' more day' + (keep === 1 ? '' : 's') : 'Expired ' + date(p.until);
      var acts = p.kind === 'active' ? '<button class="ad-act tap gold" data-a="renew">' + ic('refresh') + '<span>Renew</span></button><button class="ad-act tap" data-a="replace">' + ic('arrow') + '<span>Replace number</span></button><button class="ad-act tap er" data-a="revoke">' + ic('x') + '<span>Revoke</span></button>'
        : '<button class="ad-act tap gold" data-a="restart">' + ic('refresh') + '<span>Restart</span></button>' + (p.kind === 'history' ? '<button class="ad-act tap er" data-a="hdel">' + ic('x') + '<span>Remove</span></button>' : '');
      return '<div class="ad-x' + (open[p.number] ? ' open' : '') + '" data-n="' + esc(p.number) + '"><button class="ad-xh tap" data-tg><span class="ad-av sm gold">' + ic('crown') + '</span><span class="ad-xt"><b>+' + esc(p.number) + '</b><small>' + (p.owner ? '@' + esc(p.owner) + ' · ' : '') + info + '</small></span><span class="ad-xn">' + right + '</span><span class="ad-xc">' + ic('chevD') + '</span></button>' +
        '<div class="ad-xb">' + (p.kind === 'active' ? '<div class="pbar" style="margin:2px 0 4px"><i style="width:' + Math.min(100, days / 31 * 100) + '%"></i></div><p class="note" style="margin:6px 2px 0">' + days + ' day' + (days === 1 ? '' : 's') + ' left' + (p.grantedBy ? ' · granted by ' + esc(p.grantedBy) : '') + '</p>' : '') + '<div class="ad-acts">' + acts + '</div></div></div>';
    }
    function paint() {
      if (!data) return; var nums = data.numbers || [], his = data.history || [], c = data.counts || {};
      var m = function (p) { return !q || String(p.number).indexOf(q) >= 0 || String(p.owner || '').toLowerCase().indexOf(q) >= 0; };
      var lst = (tab === 'active' ? nums.filter(function (p) { return p.kind === 'active'; }) : tab === 'recent' ? nums.filter(function (p) { return p.kind === 'recent'; }) : his).filter(m);
      if (tab === 'active') lst.sort(function (a, z) { return new Date(a.until) - new Date(z.until); });
      $('[data-ls]', b).innerHTML = lst.length ? lst.map(row).join('') : '<div class="empty"><b>Nothing here</b></div>';
      var PT = [['active', 'Active', c.active || 0], ['recent', 'Expired (settings kept 7 days)', c.recent || 0], ['history', 'History', c.history || 0]];
      $('[data-dd="pt"] b', b).textContent = PT.filter(function (x) { return x[0] === tab; })[0][1] + ' · ' + PT.filter(function (x) { return x[0] === tab; })[0][2];
      $('[data-dd="pt"]', b).onclick = function () { pick('Show', PT.map(function (x) { return { v: x[0], l: x[1], s: F(x[2]) + ' number' + (x[2] === 1 ? '' : 's') }; }), tab, function (v) { tab = v; paint(); }); };
      bind(lst);
    }
    function bind(lst) {
      var box = $('[data-ls]', b);
      $$('[data-tg]', box).forEach(function (h) { h.onclick = function () { var el = h.parentNode; el.classList.toggle('open'); open[el.dataset.n] = el.classList.contains('open'); KM.buzz(4); }; });
      $$('[data-a]', box).forEach(function (btn) {
        btn.onclick = function () {
          var num = btn.closest('[data-n]').dataset.n, p = lst.filter(function (x) { return String(x.number) === num; })[0] || {}, a = btn.dataset.a; KM.buzz(6);
          var done = function (d, msg) { if (d.success) { KM.toast(msg || 'Done', 'ok'); load(); } else KM.toast(d.error || 'Failed', 'er'); };
          if (a === 'renew' || a === 'restart') {
            var days = Math.ceil((new Date(p.until) - Date.now()) / 86400000);
            return premiumSheetFor('+' + num, a === 'renew' && days > 0 ? 'The old subscription is still active: ' + days + ' day' + (days === 1 ? '' : 's') + ' left (ends ' + date(p.until) + '). The new time starts right when it ends, so nothing is cut and the bot is not moved.' : 'It starts again from today. If it expired less than 7 days ago, its saved settings come back too.', function (amount, unit) {
              api('/api/admin/premium/grant', { method: 'POST', body: { number: num, amount: amount, unit: unit } }).then(function (d) { done(d, '+' + num + ' is Premium until ' + (d.until ? date(d.until) : '')); });
            });
          }
          if (a === 'revoke') return KM.confirm({ title: 'Revoke Premium of +' + num + '?', text: 'Premium ends now. Its settings stay saved for 7 days in case it is renewed.', ok: 'Revoke', danger: true }).then(function (y) { if (y) api('/api/admin/premium/revoke', { method: 'POST', body: { number: num } }).then(function (d) { done(d, 'Revoked'); }); });
          if (a === 'hdel') return KM.confirm({ title: 'Remove +' + num + ' from history?', ok: 'Remove', danger: true }).then(function (y) { if (y) api('/api/admin/premium/history/' + encodeURIComponent(num), { method: 'DELETE' }).then(function (d) { done(d, 'Removed'); }); });
          if (a === 'replace') {
            var s = KM.sheet({ title: 'Replace number', html: '<p class="sub" style="margin-bottom:12px">The Premium of +' + esc(num) + ' moves to the new number with the same end date (' + date(p.until) + ').</p><input class="inp" inputmode="numeric" data-to placeholder="New number, e.g. 254726476468"><button class="btn block tap" data-ok style="margin-top:12px">Move Premium</button>' });
            $('[data-ok]', s.el).onclick = function () { var to = $('[data-to]', s.el).value.replace(/\D/g, ''); if (to.length < 8) return KM.toast('Type the full number', 'er'); s.close(); api('/api/admin/premium/replace', { method: 'POST', body: { from: num, to: to } }).then(function (d) { done(d, 'Moved to +' + to); }); };
          }
        };
      });
    }
    b.innerHTML = '<div class="ad-tools" style="margin-top:2px"><button class="btn sm tap" data-g>' + ic('crown') + ' Grant Premium</button><button class="btn alt sm tap" data-det>' + ic('link') + ' Detach a number</button></div>' +
      '<div class="ad-search" style="margin-top:12px"><span>' + ic('search') + '</span><input class="inp" data-q placeholder="Search number or username"></div>' +
      '<div class="ad-ddrow" style="margin-top:12px">' + dd('Show', 'Active', 'pt') + '</div><div class="ad-xlist" data-ls style="margin-top:10px">' + skel(8, 62) + '</div>';
    $('[data-g]', b).onclick = function () {
      var s = KM.sheet({ title: 'Grant Premium', html: '<p class="sub" style="margin-bottom:12px">Type the bot number with country code. If it is already Premium, the new time is added after its current end date.</p><input class="inp" inputmode="numeric" data-gn placeholder="e.g. 254726476468"><button class="btn block tap" data-ok style="margin-top:12px">Next</button>' });
      $('[data-ok]', s.el).onclick = function () {
        var num = $('[data-gn]', s.el).value.replace(/\D/g, ''); if (num.length < 8) return KM.toast('Type the bot number with country code', 'er'); s.close();
        premiumSheetFor('+' + num, 'How long should this bot be Premium?', function (amount, unit) { api('/api/admin/premium/grant', { method: 'POST', body: { number: num, amount: amount, unit: unit } }).then(function (d) { if (d.success) { KM.toast('+' + num + ' is Premium until ' + KM.date(d.until), 'ok'); load(); } else KM.toast(d.error || 'Failed', 'er'); }); });
      };
    };
    $('[data-det]', b).onclick = function () {
      var s = KM.sheet({ title: 'Detach a number', html: '<p class="sub" style="margin-bottom:12px">Unlinks a number from whichever account holds it, so its real owner can link it to their own account. Premium that came with that number leaves the old account.</p><input class="inp" inputmode="numeric" data-dn placeholder="e.g. 254726476468"><button class="btn danger block tap" data-ok style="margin-top:12px">Detach</button>' });
      $('[data-ok]', s.el).onclick = function () { var num = $('[data-dn]', s.el).value.replace(/\D/g, ''); if (num.length < 7) return KM.toast('Type the full number', 'er'); api('/api/admin/number/detach', { method: 'POST', body: { number: num } }).then(function (d) { if (d.success) { s.close(); KM.alert('Done', d.message || 'Detached'); } else KM.toast(d.error || 'Failed', 'er'); }); };
    };
    $('[data-q]', b).oninput = function (e) { q = e.target.value.trim().toLowerCase().replace(/^\+/, ''); paint(); };
    function load() { api('/api/admin/premium').then(function (d) { if (!alive) return; if (!d.success) { $('[data-ls]', b).innerHTML = '<div class="empty"><b>Could not load</b></div>'; return; } data = d; paint(); }); }
    load();
    return { destroy: function () { alive = false; } };
  } });
  function premiumSheetFor(title, note, cb) {
    var unit = 'month', s = KM.sheet({ title: title, html: '<p class="sub" style="margin-bottom:12px">' + esc(note) + '</p><div class="seg" data-unit><button class="on" data-v="month">Months</button><button data-v="week">Weeks</button></div>' +
      '<div class="ad-steps"><button class="ibtn tap" data-m>−</button><b data-v>1</b><button class="ibtn tap" data-p>+</button></div><button class="btn block tap" data-ok>' + ic('crown') + ' Confirm</button>' });
    var n = 1, paintN = function () { $('[data-v]', s.el).textContent = n + ' ' + (unit === 'month' ? (n === 1 ? 'month' : 'months') : (n === 1 ? 'week' : 'weeks')); };
    paintN();
    $('[data-m]', s.el).onclick = function () { n = Math.max(1, n - 1); paintN(); };
    $('[data-p]', s.el).onclick = function () { n = Math.min(unit === 'month' ? 24 : 52, n + 1); paintN(); };
    $$('[data-unit] button', s.el).forEach(function (x) { x.onclick = function () { unit = x.dataset.v; $$('[data-unit] button', s.el).forEach(function (y) { y.classList.toggle('on', y === x); }); n = Math.min(n, unit === 'month' ? 24 : 52); paintN(); }; });
    $('[data-ok]', s.el).onclick = function () { s.close(); cb(n, unit); };
  }

  /* ════════════ Databases ════════════ */
  /* Server: every account, its dates (from the server host), days left, servers, bots and lock */
  KM.screen('a-heroku', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Server Accounts', icon: 'server', ia: '#a855f7', ib: '#6d28d9', acts: '<button class="ibtn tap" data-rf aria-label="Refresh">' + ic('refresh') + '</button>' }), b = f.body, alive = true;
    if (guard(b)) return {};
    var dt = function (iso) { return iso ? KM.date(iso) : '—'; };
    function load() {
      b.innerHTML = skel(3, 160);
      api('/api/admin/heroku').then(function (d) {
        if (!alive) return; if (!d.success) { b.innerHTML = '<div class="empty"><b>Could not load</b><p>' + esc(d.error || '') + '</p></div>'; return; }
        var list = d.accounts || [];
        if (!list.length) { b.innerHTML = '<div class="empty"><b>No Server keys yet</b><p>Add the server API keys to the site\'s settings.</p></div>'; return; }
        b.innerHTML = '<div class="note" style="margin:0 4px 12px">30 days are counted from the day Server says each account was created.</div>' + list.map(function (a) {
          var counting = !!a.expiresAt, left = counting ? Math.ceil(a.daysLeft) : null;
          var col = !counting ? '#94a3b8' : left <= (d.remindDays || 5) ? '#f87171' : left <= 10 ? '#fbbf24' : '#4ade80';
          return '<div class="card rise" style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b>Server account ' + a.acct + '</b><small style="color:' + (a.keyWorks ? '#4ade80' : '#f87171') + '">' + (a.keyWorks ? '● key works' : '● key not working') + '</small></div>' +
            '<small style="display:block;color:var(--muted,#8892a6);margin:2px 0 10px">' + esc(a.email || 'email not available') + '</small>' +
            '<div class="ad-tiles"><div class="ad-tile"><b style="color:' + col + '">' + (!counting ? '—' : left <= 0 ? 'Out' : left) + '</b><small>Days left</small></div><div class="ad-tile"><b style="font-size:.95rem">' + (counting ? dt(a.expiresAt) : '—') + '</b><small>Runs out</small></div>' +
            '<div class="ad-tile"><b style="font-size:.95rem">' + dt(a.createdAt) + '</b><small>Created on the server host</small></div><div class="ad-tile"><b>' + (a.totalApps || 0) + ' · ' + F(a.bots || 0) + '</b><small>Servers · bots</small></div></div>' +
            '<small style="display:block;color:var(--muted,#8892a6);margin-top:8px">' + (a.serversUp || 0) + ' up · ' + (a.premiumApps || 0) + ' premium' + (a.dateFrom === 'manual' ? ' · end date set by you' : '') + (a.locked ? ' · <b style="color:#fbbf24">Locked</b>' : '') + '</small>' +
            (RO() ? '' : '<div class="ad-tools" style="margin-top:10px"><button class="btn sm' + (a.locked ? '' : ' alt') + ' tap" data-lk="' + a.acct + '" data-to="' + (a.locked ? '0' : '1') + '">' + (a.locked ? 'Unlock' : 'Lock') + '</button><button class="btn sm alt tap" data-dy="' + a.acct + '" data-cur="' + (counting ? Math.max(0, left) : 30) + '">Set days</button><button class="btn sm alt tap" data-rd="' + a.acct + '">Read date from the server host</button></div>') +
            '</div>';
        }).join('') + (RO() ? '' : '<div class="grp" style="margin-top:4px">' + toolRow(['a-accounts', 'Manage Accounts', 'server', '#0ea5e9', '#0369a1', 'See every app of an account (or API key) and move any of them']) + toolRow(['a-move/account', 'Server Account Move', 'server', '#64748b', '#334155', 'Move servers from one account (or API key) to another']) + '</div>');
        bindTools(b);
        $$('[data-lk]', b).forEach(function (x) { x.onclick = function () { api('/api/admin/servers/lock-account', { method: 'POST', body: { acct: +x.dataset.lk, locked: x.dataset.to === '1' } }).then(function (r) { KM.toast(r.success ? 'Saved' : (r.error || 'Failed'), r.success ? 'ok' : 'er'); load(); }); }; });
        $$('[data-rd]', b).forEach(function (x) { x.onclick = function () { KM.toast('Asking the server host…'); api('/api/admin/heroku/' + x.dataset.rd + '/redate', { method: 'POST' }).then(function (r) { KM.toast(r.success ? 'Created ' + KM.date(r.createdAt) + ' — 30 days from it' : (r.error || 'Failed'), r.success ? 'ok' : 'er'); load(); }); }; });
        $$('[data-dy]', b).forEach(function (x) { x.onclick = function () {
          var s = KM.sheet({ title: 'Days account ' + x.dataset.dy + ' has left', html: '<input class="inp" type="number" min="1" max="120" data-v value="' + x.dataset.cur + '"><button class="btn block tap" data-ok style="margin-top:12px">Save</button>' });
          $('[data-ok]', s.el).onclick = function () { var v = Math.floor(+$('[data-v]', s.el).value); if (!(v >= 1)) return KM.toast('Type 1 or more', 'er'); api('/api/admin/heroku-accounts/' + x.dataset.dy + '/expiry', { method: 'POST', body: { days: v } }).then(function (r) { KM.toast(r.success ? 'Saved' : (r.error || 'Failed'), r.success ? 'ok' : 'er'); s.close(); load(); }); };
        }; });
      });
    }
    $('[data-rf]', f.el || scr).onclick = load;
    load();
    return { destroy: function () { alive = false; } };
  } });

  KM.screen('a-dbinfo', { mount: function (scr, arg) {
    var f = frame(scr, { bar: 'push', title: 'Database details', icon: 'doc', ia: '#10b981', ib: '#047857', acts: '<button class="ibtn tap" data-rf aria-label="Refresh">' + ic('refresh') + '</button>' }), b = f.body, alive = true, timers = {};
    if (guard(b)) return {};
    var later = function (k, fn, ms) { clearTimeout(timers[k]); if (alive) timers[k] = setTimeout(fn, ms); };
    var err = function (box, d) { box.innerHTML = '<div class="ad-alert er" style="margin-top:0"><span class="ad-al-t" style="white-space:normal">' + esc((d && d.error) || 'Failed') + '</span></div>'; };
    var MBb = 1048576, fmt = function (x) { return (x / MBb).toFixed(1); };
    var col = function (p) { return p >= 90 ? '#ef4444' : p >= 70 ? '#f59e0b' : '#22c55e'; };
    var bar = function (p) { return '<div style="height:6px;border-radius:9px;background:var(--line);overflow:hidden;margin:7px 0 4px"><i style="display:block;height:100%;width:' + Math.min(100, p) + '%;background:' + col(p) + '"></i></div>'; };
    var ago = function (t) { if (!t) return null; var sec = Math.max(0, Math.round((Date.now() - new Date(t).getTime()) / 1000)); return sec < 60 ? sec + 's ago' : sec < 3600 ? Math.round(sec / 60) + ' min ago' : sec < 172800 ? Math.round(sec / 3600) + ' h ago' : Math.round(sec / 86400) + ' days ago'; };
    var rl = function (l, r, c) { return '<div class="row"><div class="rt"><small>' + l + '</small></div><b' + (c ? ' style="color:' + c + '"' : '') + '>' + r + '</b></div>'; };
    var wait = '<div class="spinner" style="margin:14px auto"></div>';
    /* the same pieces, in the same order, as the site's Database page */
    var head = function (icon, a1, a2, title, btn) { return '<div style="display:flex;align-items:center;gap:10px;margin-bottom:6px"><span class="ad-av sm" style="background:linear-gradient(135deg,' + a1 + ',' + a2 + ')">' + ic(icon) + '</span><b style="font-size:1.05rem;flex:1;min-width:0">' + title + '</b>' + (btn || '') + '</div>'; };
    var rfb = function (k) { return '<button class="btn sm tap" data-rfk="' + k + '">' + ic('refresh') + ' Refresh</button>'; };
    var intro = function (t) { return '<p class="note" style="margin:0 0 12px;line-height:1.55">' + t + '</p>'; };
    var sub = function (k, title, small, inner) { return '<div class="ad-x" data-sub="' + k + '"><button class="ad-xh tap" data-stg><span class="ad-xt"><b>' + title + ' <small style="display:inline;font-weight:600;color:var(--t2)">' + small + '</small></b></span><span class="ad-xc">' + ic('chevD') + '</span></button><div class="ad-xb" data-in>' + inner + '</div></div>'; };
    var more = function (key, main) {
      return '<button class="btn alt sm tap" data-more style="margin-top:12px">' + ic('chevD') + ' <span>Show details &amp; tools</span></button><div class="ad-xlist" data-tools hidden style="margin-top:10px">' +
        sub('cols', 'Collections', '(clear)', '<p class="note" style="margin-top:0">Clearing wipes every document in it right now, with no undo. You must type its exact name to confirm.</p><div data-cols>' + wait + '</div>') +
        sub('dbs', 'Databases on this cluster', '(delete unused)', '<div data-dbs>' + wait + '</div>') +
        sub('br', 'Bot session backups', '(analyze)', '<p class="note" style="margin-top:0">What the saved sessions in ' + (main ? 'the main database' : 'this database') + ' take, which belong to servers that no longer exist, and what a backup is made of. Read-only until you press delete.</p><button class="btn sm block tap" data-an>' + ic('search') + ' Analyze</button><div data-br style="margin-top:10px"><p class="note" style="text-align:center">Press Analyze — never auto-loads.</p></div>') +
        (main ? sub('mem', 'Servers\' memory', '(RAM of the site and each bot server)', '<p class="note" style="margin-top:0">The working memory each server is using right now — separate from the database\'s own RAM above.</p><div data-mem>' + wait + '</div>') +
          sub('mig', 'Migrate to a new cluster', '(advanced)', '<div data-mig></div>') : '') + '</div>';
    };
    var card = function (key, icon, a1, a2, title, text, tools) { return '<div class="card ad-dbi rise" data-db="' + key + '">' + head(icon, a1, a2, title, rfb(key)) + intro(text) + '<div data-body>' + wait + '</div>' + (tools ? more(key, key === 'old') : '') + '</div>'; };
    var cardOf = function (key) { return $('[data-db="' + key + '"]', b); };
    var dbsCache = {};

    function fillDb(key) {
      var c = cardOf(key), box = c && $('[data-body]', c); if (!box) return Promise.resolve();
      box.innerHTML = wait;
      return api('/api/admin/db/overview?store=' + key + '&t=' + Date.now()).then(function (d) {
        if (!alive || !(c = cardOf(key))) return; box = $('[data-body]', c); d = d || {};
        if (d.configured === false) { box.innerHTML = '<p class="note" style="margin:0"><b>Not set up yet.</b> Add your new database link as SESSIONS_MONGODB_URI on the site and the bot servers, then redeploy. Until then every bot is saved in the main database.</p>'; return; }
        var live = d.connected ? '<p class="note" style="margin:0 0 10px;color:#22c55e"><span class="ad-led ok"></span> <b>Connected</b>' + (d.pingMs != null ? ' · ' + d.pingMs + ' ms' : '') + '</p>' : '<div class="ad-alert er" style="margin:0 0 10px"><span class="ad-al-t" style="white-space:normal">' + esc(d.error || 'Not reachable right now') + '</span></div>';
        var dk = d.disk, cap = dk ? Math.round(dk.capBytes / MBb) : 512, realPct = dk ? Math.round(dk.dataBytes / dk.capBytes * 1000) / 10 : 0;
        var tiles = '<div class="ad-tiles">' +
          '<div class="ad-tile"><small>Disk</small>' + (dk ? '<b class="' + (dk.percent >= 85 ? 'er' : '') + '">' + fmt(dk.usedBytes) + '<small style="display:inline;font-size:12px"> / ' + cap + ' MB</small></b>' + bar(dk.percent) + '<small>' + dk.percent + '% used · Atlas\'s own chart shows ' + fmt(dk.dataBytes) + ' MB</small>' : '<b>—</b><small>Could not read it just now</small>') + '</div>' +
          '<div class="ad-tile"><small style="display:flex;align-items:center;justify-content:space-between">Real data <button class="ibtn tap" data-re style="width:26px;height:26px" aria-label="Refresh">' + ic('refresh') + '</button></small>' + (dk ? '<b>' + fmt(dk.dataBytes) + '<small style="display:inline;font-size:12px"> / ' + cap + ' MB</small></b>' + bar(realPct) + '<small>' + realPct + '% · what the bots really take · ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '</small>' : '<b>—</b><small>Could not read it just now</small>') + '</div></div>';
        var nb = d.bots && d.bots.count, last = d.bots && ago(d.bots.lastSaveAt);
        box.innerHTML = live + tiles + '<div class="grp" style="margin-top:10px">' +
          rl('Bot sessions saved here', nb == null ? 'could not read' : F(nb) + ' bot' + (nb === 1 ? '' : 's')) +
          rl('Last backup saved', last || (nb === 0 ? '—' : nb == null ? 'could not read' : 'none yet')) +
          (d.connections ? rl('Connections in use', d.connections.current + ' / ' + (d.connections.current + d.connections.available)) : '') +
          (key === 'new' ? '<div data-srv>' + rl('Bot servers using it', 'checking…') + '</div>' : '') + '</div>' +
          (key !== 'old' && nb === 0 && d.connected ? '<p class="note" style="margin:8px 0 0">Working — no bot has been saved here yet. The next bot that gets paired shows up here within a minute.</p>' : '') +
          (dk && dk.percent >= 85 ? '<div class="ad-alert er"><span class="ad-al-t" style="white-space:normal">Almost full — free some space before saves start failing.</span></div>' : '');
        $('[data-re]', box).onclick = function () { KM.buzz(6); fillDb(key); };
        if (key === 'new') servers(box);
        dbsCache[key] = d; var db0 = $('[data-sub="dbs"] [data-dbs]', c); if (db0) dbList(c, key);
      });
    }
    function dbList(c, cur) {
      var d = dbsCache[cur] || {}, box = $('[data-sub="dbs"] [data-in]', c);
            var dbs = $('[data-dbs]', box); if (!dbs) return; dbs.innerHTML = (d.databases || []).map(function (x) { var other = !x.isSite && !x.isBots; return '<div class="ad-srow"><span class="ad-xt"><b>' + esc(x.name) + '</b><small>' + (x.isBots ? 'bot sessions' : x.isSite ? 'this site' : 'not used by this project') + ' · ' + (x.error ? 'unreadable' : MB1(x.totalBytes)) + '</small></span>' + (other ? '<button class="btn danger sm tap" data-drop="' + esc(x.name) + '" data-mb="' + MB1(x.totalBytes) + '">Delete</button>' : '') + '</div>'; }).join('') || '<p class="note">None</p>';
            $$('[data-drop]', dbs).forEach(function (x) { x.onclick = function () { var nm = x.dataset.drop; typeSheet('Delete database "' + nm + '"?', 'It is not used by the site or the bots (for example Atlas\'s demo data). ' + x.dataset.mb + ' is freed. This cannot be undone.', nm, 'Delete it', function (t) { api('/api/admin/db/drop-other/' + encodeURIComponent(nm), { method: 'POST', body: { confirmName: t, store: cur } }).then(function (r) { KM.toast(r.success ? 'Deleted' : (r.error || 'Failed'), r.success ? 'ok' : 'er'); if (r.success) fillDb(cur); }); }); }; });
    }
    function cols(c, cur) { var box = $('[data-sub="cols"] [data-in]', c); var self = function () { cols(c, cur); };
          var CORE = ['users', 'backendServers', 'redeemCodes', 'follows', 'likes', 'sessions'];
          (function () { var c = $('[data-cols]', box); c.innerHTML = skel(3, 50); api('/api/admin/db-collections?store=' + encodeURIComponent(cur)).then(function (d) {
            if (!d.success) return err(c, d);
            c.innerHTML = (d.collections || []).map(function (x) { return '<div class="ad-srow"><span class="ad-xt"><b>' + esc(x.name) + (CORE.indexOf(x.name) >= 0 ? ' <span class="ad-st er">core data</span>' : '') + (x.name === 'bot_sessions' ? ' <span class="ad-st wa">bot sessions</span>' : '') + '</b><small>' + esc(x.db || '') + ' · ' + F(x.count) + ' docs · ' + MB1(x.sizeBytes) + '</small></span><button class="btn danger sm tap" data-clr="' + esc(x.name) + '" data-db="' + esc(x.db || '') + '"' + (x.count ? '' : ' disabled') + '>Clear</button></div>'; }).join('') || '<p class="note">No collections</p>';
            $$('[data-clr]', c).forEach(function (x) { x.onclick = function () { var nm = x.dataset.clr; typeSheet('Clear "' + nm + '"?', 'Every document in it is deleted now, with no undo.' + (nm === 'bot_sessions' ? ' These are saved bots: they could not come back after a restart.' : ''), nm, 'Clear it', function (t) { api('/api/admin/db-collections/' + encodeURIComponent(nm) + '/clear', { method: 'POST', body: { confirmName: t, store: cur, db: x.dataset.db } }).then(function (r) { KM.toast(r.success ? 'Cleared ' + F(r.deletedCount) + ' documents' : (r.error || 'Failed'), r.success ? 'ok' : 'er'); self(); }); }); }; });
          }); })();
    }
    function analyze(c, cur) { var box = $('[data-sub="br"] [data-in]', c);
          var an = function () { var c = $('[data-br]', box); c.innerHTML = skel(2, 60); api('/api/admin/db/sessions-breakdown?store=' + encodeURIComponent(cur), { timeout: 60000 }).then(function (d) {
            if (!d.success) return err(c, d);
            if ((d.stores || []).some(function (x) { return !x.reachable; })) { c.innerHTML = '<p class="note wa">Not reachable right now.</p>'; return; }
            var tot = (d.kinds || []).reduce(function (n, x) { return n + x.bytes; }, 0) || 1;
            c.innerHTML = '<div class="ad-plan">' + line('All backups here', d.totalBytes != null ? MB1(d.totalBytes) + ' · ' + F(d.totalDocs) + ' bots' : d.perServer ? MB1(d.bytes) + ' · ' + F(d.docs) + ' bots' : 'not available') +
              (d.ages ? line('Not refreshed 30 min / 1 day / 7 days', d.ages.m30 + ' / ' + d.ages.d1 + ' / ' + d.ages.d7, d.ages.d7 ? 'er' : '') : '') +
              (d.docStats ? line("One bot's backup", 'typical ' + Math.round(d.docStats.medianCompressed / 1024) + ' KB · biggest ' + Math.round(d.docStats.maxCompressed / 1024) + ' KB') : '') + '</div>' +
              (d.perServer ? (d.orphanDocs ? '<div class="ad-alert wa"><span class="ad-al-t">' + F(d.orphanDocs) + ' backups (' + MB1(d.orphanBytes) + ') belong to servers that are gone</span></div><button class="btn danger sm block tap" data-orph style="margin-top:8px">' + ic('trash') + ' Delete these ' + F(d.orphanDocs) + ' backups</button>' : '<p class="note ok">✓ No backups from servers that are gone.</p>') : '') +
              '<div class="sec"><h3>By server</h3></div><div class="ad-plan">' + ((d.perServer || []).slice(0, 60).map(function (p) { return line(esc(p.serverId) + (p.orphan ? ' <span class="ad-st wa">gone</span>' : '') + ' <small>· ' + p.docs + ' bots</small>', MB1(p.bytes)); }).join('') || '<p class="note">None</p>') + '</div>' +
              (d.kinds ? '<div class="sec"><h3>What a backup is made of</h3></div><div class="ad-plan">' + d.kinds.map(function (x) { return line(esc(x.kind), Math.round(x.bytes / tot * 100) + '%'); }).join('') + '</div>' : '');
            var o = $('[data-orph]', c); if (o) o.onclick = function () { typeSheet('Delete ' + d.orphanDocs + ' old backups?', 'They belong to servers that no longer exist. Bots on servers you still have are not touched.', 'DELETE ORPHANS', 'Delete', function (t) { api('/api/admin/db/sessions-orphans/delete', { method: 'POST', body: { confirm: t, store: cur } }).then(function (r) { KM.toast(r.success ? 'Deleted ' + F(r.deletedCount) : (r.error || 'Failed'), r.success ? 'ok' : 'er'); an(); }); }); };
          }); };
          an();
    }
    function mem(box) {
        box.innerHTML = skel(3, 40);
        api('/api/admin/memory', { timeout: 60000 }).then(function (d) {
          if (!d.success) return err(box, d); var q = d.quotaMb || 512;
          var bar = function (v) { var p = Math.min(100, Math.round((v || 0) / q * 100)); return '<span class="ad-mbar' + (p >= 90 ? ' over' : p >= 70 ? ' full' : '') + '" style="width:70px"><i style="width:' + p + '%"></i></span>'; };
          var up = function (m) { return m == null ? '' : m >= 120 ? ' · up ' + Math.floor(m / 60) + 'h' : ' · up ' + m + 'm'; };
          box.innerHTML = '<div class="ad-plan">' + line('<b>This site</b> <small>heap ' + d.site.heapMb + ' MB</small>', d.site.rssMb + ' MB') + '</div><div class="sec"><h3>Bot servers</h3><span>limit ' + q + ' MB each</span></div><div class="ad-plan">' +
            d.servers.slice().sort(function (a, c) { return (c.rssMb || 0) - (a.rssMb || 0); }).map(function (s) { return '<div class="ad-ln"><span>' + (s.serverNumber ? 'Server ' + s.serverNumber : 'New server') + ' <small>· ' + (s.bots == null ? '?' : s.bots) + ' bots' + up(s.upMinutes) + '</small></span><b class="' + ((s.rssMb || 0) >= q * 0.9 ? 'er' : (s.rssMb || 0) >= q * 0.7 ? 'wa' : '') + '">' + (s.rssMb == null ? '—' : s.rssMb + ' MB') + ' ' + bar(s.rssMb) + '</b></div>'; }).join('') + '</div>' +
            '<button class="btn alt sm block tap" data-rm style="margin-top:10px">' + ic('search') + ' Why are bots disappearing?</button><div data-rmb></div>';
          $('[data-rm]', box).onclick = function () { var c = $('[data-rmb]', box); c.innerHTML = skel(2, 40); api('/api/admin/removals', { timeout: 60000 }).then(function (r) {
            if (!r.success) return err(c, r);
            var WHY = { 401: 'logged out / unlinked', 440: 'opened on another server', 428: 'connection closed', 408: 'timed out', 503: 'WhatsApp unavailable', 500: 'WhatsApp error', 515: 'restart needed', 411: 'out of sync', 403: 'banned by WhatsApp' };
            var rs = Object.keys(r.byReason || {}).map(function (k) { return [k, r.byReason[k]]; }).sort(function (a, c2) { return c2[1] - a[1]; });
            c.innerHTML = '<div class="ad-plan" style="margin-top:10px"><p class="note" style="margin:0 0 6px">' + r.answered + ' of ' + r.servers + ' servers answered · since each last started</p>' + line('Bots removed', F(r.removed)) + line('Not connected now', F(r.dead)) +
              rs.map(function (x) { return line(esc(x[0]) + (WHY[x[0]] ? ' <small>' + WHY[x[0]] + '</small>' : ''), F(x[1])); }).join('') + ((r.top || []).length ? '<p class="note">Most on: ' + r.top.map(function (t) { return 'Server ' + (t.server || '?') + ' (' + t.removed + ')'; }).join(', ') + '</p>' : '') + '</div>';
          }); };
        });
    }
    function mig(box) {
        box.innerHTML = '<p class="note" style="margin-top:0">Copies every document of the main database into a new cluster. Nothing here is changed or deleted, and the live site is not switched by itself.</p><input class="inp" data-uri placeholder="mongodb+srv://user:…@cluster…/" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn danger sm block tap" data-go style="margin-top:10px">Start copying</button><div data-st></div>';
        var poll = function () { api('/api/admin/db-migrate/status').then(function (d) {
          var st = $('[data-st]', box); if (!st || !d.success) return;
          var rs = (d.results || []).map(function (r) { return line(esc(r.name), F(r.copied) + ' copied' + (r.failed ? ' · <span class="er">' + r.failed + ' failed</span>' : '')); }).join('');
          st.innerHTML = d.error ? '<p class="note er">' + esc(d.error) + '</p><div class="ad-plan">' + rs + '</div>' : d.running ? '<p class="note" style="margin-top:10px"><span class="ad-led wa"></span> Copying… ' + (d.results || []).length + (d.totalCollections ? '/' + d.totalCollections : '') + ' collections done</p><div class="ad-plan">' + rs + '</div>' : d.startedAt ? '<p class="note ok" style="margin-top:10px">✓ Finished</p><div class="ad-plan">' + rs + '</div>' : '';
          if (d.running) later('mig', poll, 3000);
        }); };
        $('[data-go]', box).onclick = function () { var uri = $('[data-uri]', box).value.trim(); if (!uri) return KM.toast('Paste the new connection string first', 'er'); typeSheet('Copy to a new cluster?', 'Every document is copied into that cluster. Nothing here is touched.', 'MIGRATE DATABASE', 'Start', function (t) { api('/api/admin/db-migrate', { method: 'POST', body: { destinationUri: uri, confirmPhrase: t } }).then(function (r) { if (!r.success) return KM.toast(r.error || 'Failed', 'er'); KM.toast('Copying in the background', 'ok'); $('[data-uri]', box).value = ''; poll(); }); }); };
        poll();
    }
    function servers(box) {
      api('/api/admin/db/sessions-servers').then(function (d) {
        var el = $('[data-srv]', box); if (!alive || !el) return; d = d || {};
        if (!d.configured) { el.innerHTML = ''; return; }
        var need = (d.needUpdate || []).map(function (x) { return x.appName; }).filter(Boolean), ok = d.using === d.total && !d.unreachable;
        el.innerHTML = rl('Bot servers using it', d.using + ' of ' + d.total, ok ? '#22c55e' : '#f59e0b');
        var extra = '';
        if (need.length) extra += '<div class="ad-alert wa"><span class="ad-al-t" style="white-space:normal"><b>' + need.length + ' server' + (need.length === 1 ? ' needs' : 's need') + ' an update.</b> They still run older bot code, so they keep saving bots in the main database.</span>' + (RO() ? '' : '<button class="btn sm tap" data-upd>Update them</button>') + '</div>';
        if (d.unreachable) extra += '<p class="note" style="margin:8px 0 0">' + d.unreachable + ' server' + (d.unreachable === 1 ? ' is' : 's are') + ' not answering right now.</p>';
        if ((d.problems || []).length) extra += '<div class="ad-alert er"><span class="ad-al-t" style="white-space:normal">' + d.problems.map(function (p) { return 'Server ' + (p.serverNumber || '?'); }).join(', ') + ' have the link but cannot save to the sessions database' + (d.problems[0].error ? ' (' + esc(d.problems[0].error) + ')' : '') + '. In Atlas → Network Access, allow access from anywhere.</span></div>';
        if (extra) el.closest('.grp').insertAdjacentHTML('afterend', extra);
        var u = $('[data-upd]', box); if (u) u.onclick = function () { KM.confirm({ title: 'Update ' + need.length + ' server' + (need.length === 1 ? '' : 's') + ' now?', text: 'Each one is rebuilt with the newest bot code and gets the sessions database link. Bots reconnect by themselves (about a minute per server).', ok: 'Update' }).then(function (y) { if (y) api('/api/admin/servers/redeploy-batch', { method: 'POST', body: { appNames: need } }).then(function (r) { KM.toast(r.success === false ? (r.error || 'Failed') : 'Updating ' + (r.queued || need.length) + ' server(s)…', r.success === false ? 'er' : 'ok'); }); }); };
      });
    }
    function fillChat() {
      var c = cardOf('chat'), box0 = c && $('[data-body]', c); if (box0) box0.innerHTML = wait;
      return api('/api/admin/db/chat').then(function (d) {
        var box = body('chat'); if (!alive || !box) return; d = d || {};
        if (!d.configured) { box.innerHTML = '<p class="note" style="margin:0"><b>Not set</b> — the chat is saved in the main database (kept 24 hours). Add <b>CHAT_MONGODB_URI</b> to use its own database.</p>'; return; }
        if (!d.connected) { box.innerHTML = '<div class="ad-alert er" style="margin:0"><span class="ad-al-t" style="white-space:normal"><b>Not connected</b> (' + esc(d.name || '') + ')' + (d.error ? '<br>' + esc(d.error) : '') + '</span></div>'; return; }
        var dt = function (x) { return x ? new Date(x).toLocaleString() : '—'; };
        box.innerHTML = '<p class="note" style="margin:0 0 10px;color:#22c55e"><span class="ad-led ok"></span> <b>Connected</b> · ' + esc(d.name || '') + '</p><div class="grp">' +
          rl('Messages saved here', d.messages == null ? '?' : F(d.messages)) + rl('Data', d.dataMb == null ? '?' : d.dataMb + ' MB') + rl('On disk (with indexes)', d.diskMb == null ? '?' : d.diskMb + ' MB') +
          rl('Oldest message', dt(d.oldest)) + rl('Newest message', dt(d.newest)) + rl('Kept for', d.keepDays + ' days') + '</div>';
      });
    }
    var body = function (key) { var c = cardOf(key); return c && $('[data-body]', c); };
    function audit(go) {
      var box = $('[data-audit]', b); if (!box) return;
        var show = function (start) {
          (start ? api('/api/admin/db/backup-audit', { method: 'POST', body: {} }) : api('/api/admin/db/backup-audit')).then(function (d) {
            var st = $('[data-st]', box); if (!st) return; if (!d.success) return err(st, d); var j = d.job || {};
            if (j.state === 'idle') { st.innerHTML = '<p class="note">Not checked yet.</p>'; return; }
            $('[data-go]', box).disabled = j.state === 'running';
            st.innerHTML = '<div class="ad-plan" style="margin-top:10px">' + (j.state === 'running' ? '<p class="note" style="margin:0 0 6px"><span class="ad-led wa"></span> Checking…</p>' : j.state === 'failed' ? '<p class="note er">' + esc(j.error || 'Failed') + '</p>' : '') +
              line('Servers answered', F(j.answered || 0) + ' / ' + F(j.servers || 0)) + line('Bots running', F(j.running || 0)) + line('Saved under their own server', F(j.stored || 0), 'ok') +
              (j.otherId ? line("Saved under another server's name", F(j.otherId) + (j.retagged ? ' · ' + j.retagged + ' fixed' : ''), 'wa') : '') +
              line('Saved nowhere', F(j.missing || 0) + (j.requested ? ' · ' + j.requested + ' asked to save now' : ''), j.missing ? 'er' : 'ok') +
              ((j.needUpdate || []).length ? '<p class="note">These servers need an Update to save on request: ' + esc(j.needUpdate.slice(0, 30).join(', ')) + '</p>' : '') +
              ((j.missingSample || []).length ? '<p class="note">Most not saved on: ' + j.missingSample.map(function (x) { return 'Server ' + x.server + ' (' + x.n + ')'; }).join(', ') + '</p>' : '') + '</div>';
            if (j.state === 'running') later('audit', function () { show(false); }, 2500);
          });
        };
      show(go);
    }
    function load() {
      b.innerHTML = skel(4, 150);
      api('/api/admin/db/all').then(function (d) {
        if (!alive) return; d = d || {};
        var sess = (d.rows || []).filter(function (r) { return r.kind === 'sessions'; }); if (!sess.length) sess = [{ key: 'new', n: 1 }];
        b.innerHTML =
          '<div class="card ad-dbi rise" data-db="audit">' + head('shield', '#22c55e', '#15803d', 'Bot backups', RO() ? '' : '<button class="btn sm tap" data-go>' + ic('search') + ' Check &amp; save every bot</button>') +
            intro('Finds bots that are running on the servers but are NOT saved in any database (they would be lost on a restart or an Update), and asks their servers to save them now. Never deletes anything. It also runs by itself a few minutes after the site starts and every 6 hours.') + '<div data-audit><div data-st></div></div></div>' +
          card('old', 'doc', '#8b5cf6', '#6d28d9', 'Main database', 'Your site\'s data (users, sessions list, chat…) and the bots that were paired before the sessions database was added — those stay here and keep working.', true) +
          card('chat', 'chat', '#0ea5e9', '#0369a1', 'Chat database', 'Only the community chat (messages and pictures). Set it with CHAT_MONGODB_URI. Without it the chat lives in the main database and keeps 24 hours; with it, 2 days.', false) +
          sess.map(function (r) { return card(r.key, 'robot', '#10b981', '#047857', r.n === 1 ? 'Sessions database' : 'Sessions database ' + r.n, 'Used only for the saved sessions of bots paired from now on. Older bots stay where they are. A new bot goes to the first sessions database holding fewer than ' + F(d.maxBots || 500) + ' bots, so when one is at ' + F(d.maxBots || 500) + ' the next one takes over by itself (bots already there are never removed).', true); }).join('');
        var ab = $('[data-audit]', b), ag = $('[data-db="audit"] [data-go]', b);
        ab.innerHTML = '<button data-go hidden></button><div data-st></div>';   // the check's own button lives in the card's header
        if (ag) ag.onclick = function () { KM.buzz(6); audit(true); };
        audit(false);
        $$('[data-rfk]', b).forEach(function (x) { x.onclick = function () { KM.buzz(6); var k = x.dataset.rfk; if (k === 'chat') fillChat(); else fillDb(k); }; });
        $$('[data-more]', b).forEach(function (x) { x.onclick = function () { KM.buzz(6); var t = x.nextElementSibling, open = t.hidden; t.hidden = !open; $('span', x).innerHTML = open ? 'Hide details &amp; tools' : 'Show details &amp; tools'; x.firstElementChild.style.transform = open ? 'rotate(180deg)' : ''; }; });
        $$('[data-stg]', b).forEach(function (h) { h.onclick = function () {
          var x = h.parentNode, c = x.closest('[data-db]'), k = c.dataset.db, s2 = x.dataset.sub; x.classList.toggle('open'); KM.buzz(4);
          if (!x.classList.contains('open') || x._done) return; x._done = 1;
          if (s2 === 'cols') cols(c, k); else if (s2 === 'dbs') dbList(c, k); else if (s2 === 'mem') mem($('[data-mem]', x)); else if (s2 === 'mig') mig($('[data-mig]', x));
        }; });
        $$('[data-an]', b).forEach(function (x) { x.onclick = function () { KM.buzz(6); var c = x.closest('[data-db]'); analyze(c, c.dataset.db); }; });
        var jump = function (smooth) { var c = arg && cardOf(arg); if (c) { c.scrollIntoView({ block: 'start', behavior: smooth ? 'smooth' : 'auto' }); return c; } };
        var c0 = jump(true); if (c0) { c0.classList.add('hl'); setTimeout(function () { c0.classList.remove('hl'); }, 2200); }
        Promise.all([fillDb('old'), fillChat()].concat(sess.map(function (r) { return fillDb(r.key); }))).then(function () { if (alive) jump(false); arg = null; });
      });
    }
    load(); $('[data-rf]', scr).onclick = function () { KM.buzz(6); load(); };
    return { destroy: function () { alive = false; Object.keys(timers).forEach(function (k) { clearTimeout(timers[k]); }); } };
  } });

  KM.screen('a-dbs', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Databases', icon: 'doc', ia: '#10b981', ib: '#047857', acts: '<button class="ibtn tap" data-rf aria-label="Refresh">' + ic('refresh') + '</button>' }), b = f.body, alive = true;
    if (guard(b)) return {};
    function load() {
      b.innerHTML = skel(5, 110);
      api('/api/admin/db/all').then(function (d) {
        if (!alive) return; if (!d.success) { b.innerHTML = '<div class="empty"><b>Could not load</b><p>' + esc(d.error || '') + '</p></div>'; return; }
        var rows = d.rows || [], used = rows.reduce(function (a, r) { return a + (r.usedBytes || 0); }, 0), bots = rows.reduce(function (a, r) { return a + (r.bots || 0); }, 0);
        b.innerHTML = '<div class="card" style="margin-bottom:14px"><b>What is on this page</b><p class="note" style="margin:6px 0 0;line-height:1.55">Your bots and your site are saved in MongoDB databases. Each free database holds <b>512 MB</b>; when one gets full it stops saving. Below, every database is listed with how full it is. <b>New bots</b> are saved in the first <b>sessions database</b> that still has room. Tap <b>Database details</b> for what is inside each one and the tools to clean or move things.</p></div><div class="ad-tiles three"><div class="ad-tile"><b>' + rows.length + '</b><small>Databases</small></div><div class="ad-tile"><b>' + F(bots) + '</b><small>Bots saved</small></div><div class="ad-tile"><b>' + mb(used).replace(' MB', '') + '<small style="display:inline;font-size:12px"> MB</small></b><small>Used in all</small></div></div>' +
          rows.map(function (r) {
            var p = r.percent == null ? null : Math.round(r.percent), tone = !r.connected ? 'er' : p >= 85 ? 'er' : p >= 65 ? 'wa' : 'ok';
            var R = 26, C = 2 * Math.PI * R;
            return '<div class="ad-db rise' + (r.kind === 'sessions' && d.nextKey !== r.key && r.connected ? ' tap" data-dbn="' + r.n + '" data-lb="' + esc(r.label) : '') + '"><svg viewBox="0 0 64 64" class="ad-ring ' + tone + '"><circle cx="32" cy="32" r="' + R + '" class="bg"/><circle cx="32" cy="32" r="' + R + '" class="fg" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - (p || 0) / 100)).toFixed(1) + '"/><text x="32" y="36">' + (p == null ? '—' : p + '%') + '</text></svg>' +
              '<div class="ad-db-t"><b>' + esc(r.label) + (d.nextKey === r.key ? ' <span class="ad-st ok">New bots go here</span>' : '') + '</b><small>' + (r.connected ? 'Real data ' + mb(r.usedBytes) + ' of ' + mb(r.capBytes) + (r.diskBytes != null ? ' · disk held ' + mb(r.diskBytes) + ' (reused for new bots)' : '') + (r.stale ? ' · slow just now, last reading ' + KM.ago(r.asOf) : '') : 'Not reachable' + (r.error ? ' · ' + esc(String(r.error).slice(0, 60)) : '')) + '</small>' +
              '<small style="opacity:.85">' + (r.kind === 'main' ? 'Your site\'s data (users, chat, settings) and the bots paired before the sessions databases existed. They stay here and keep working.' : 'Saved logins of bots, so they come back after a restart or an update. Used only for bots paired from now on.') + '</small>' +
              (r.bots != null ? '<small>' + F(r.bots) + (r.kind === 'sessions' && d.maxBots ? ' / ' + F(d.maxBots) : '') + ' bot sessions saved here</small>' : '') + '<button class="btn alt sm tap" data-vd="' + esc(r.key) + '" style="margin-top:8px;align-self:flex-start">' + ic('doc') + ' View details</button></div></div>';
          }).join('') +
          '<p class="note" style="line-height:1.55"><b>The ring</b> shows how much of the 512 MB is used (the number Atlas checks for "full"). <b>Live data</b> is only the real content, without Atlas\'s extra space. <b>Bot sessions saved here</b> is how many bots are stored in that database. Tap a sessions database to make new bots go there.</p>' +
          (RO() ? '' : '<div class="sec"><h3>Settings</h3></div><div class="grp" data-set><div class="row"><div class="rt"><small>Loading…</small></div></div></div>' +
          '<div class="sec"><h3>More</h3></div><div class="grp" style="margin-top:0">' + toolRow(['a-dbinfo', 'Database details', 'doc', '#10b981', '#047857', 'Each database: how full, what is inside, and its tools']) + toolRow(['a-dbtools', 'Database tools', 'doc', '#14b8a6', '#0f766e', 'Move bots, check backups, clean unused, reset']) + '</div>');
        bindTools(b);
        $$('[data-vd]', b).forEach(function (x) { x.onclick = function (e) { e.stopPropagation(); KM.buzz(6); KM.go('a-dbinfo/' + x.dataset.vd); }; });
        if (!RO()) $$('[data-dbn]', b).forEach(function (x) { x.onclick = function () { var n = +x.dataset.dbn; KM.confirm({ title: 'Send new bots to ' + x.dataset.lb + '?', text: 'Bots that are already saved stay where they are.', ok: 'Yes' }).then(function (y) { if (y) api('/api/admin/db/active', { method: 'POST', body: { n: n } }).then(function (r) { if (r.success) { KM.toast('New bots go there now', 'ok'); load(); } else KM.toast(r.error || 'Failed', 'er'); }); }); }; });
        if (!RO()) Promise.all([api('/api/admin/db/slim-backups'), api('/api/admin/db/bots-off-main'), api('/api/admin/db/notify')]).then(function (rs) {
          var sl = rs[0] || {}, om = rs[1] || {}, nt = rs[2] || {}, box = $('[data-set]', b); if (!box) return;
          box.innerHTML = '<div class="row"><div class="rt"><b>“Database getting full” notifications</b><small>Notify admins when a database passes 80% (once a day). Off by default.</small></div><button class="ad-sw' + (nt.on ? ' on' : '') + '" data-nt></button></div>' + '<div class="row"><div class="rt"><b>Smaller backups</b><small>Leave out the per-contact files WhatsApp rebuilds by itself' + (sl.job && sl.job.state === 'running' ? ' · applying now…' : '') + '</small></div><button class="ad-sw' + (sl.on ? ' on' : '') + '" data-slim></button></div>' +
            (om.hasSessionsDb ? '<div class="row"><div class="rt"><b>Keep bots off the main database</b><small>' + F(om.mainBots || 0) + ' bot backups are in the main database now</small></div><button class="ad-sw' + (om.on ? ' on' : '') + '" data-om></button></div>' : '');
          $('[data-slim]', box).onclick = function () { var on = !sl.on; KM.confirm({ title: on ? 'Turn on smaller backups?' : 'Turn off smaller backups?', text: 'Every server is restarted to apply it, 3 at a time. Contacts may resend their first message once after a restart.', ok: 'Yes' }).then(function (y) { if (y) api('/api/admin/db/slim-backups', { method: 'POST', body: { on: on } }).then(function (r) { if (r.success) { KM.toast('Applying to the servers', 'ok'); load(); } else KM.toast(r.error || 'Failed', 'er'); }); }); };
          $('[data-nt]', box).onclick = function () { var on = !nt.on; api('/api/admin/db/notify', { method: 'POST', body: { on: on } }).then(function (r) { if (r.success) { KM.toast(on ? 'You will get these notifications' : 'Notifications are off', 'ok'); load(); } else KM.toast(r.error || 'Failed', 'er'); }); };
          var omb = $('[data-om]', box); if (omb) omb.onclick = function () { var on = !om.on; api('/api/admin/db/bots-off-main', { method: 'POST', body: { on: on } }).then(function (r) { if (r.success) { KM.toast(r.note || 'Saved', 'ok'); load(); } else KM.toast(r.error || 'Failed', 'er'); }); };
        });
      });
    }
    load(); $('[data-rf]', scr).onclick = function () { KM.buzz(6); load(); };
    return { destroy: function () { alive = false; } };
  } });

  /* ════════════ Reports ════════════ */
  KM.screen('a-reports', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Reports', icon: 'warn', ia: '#ef4444', ib: '#b91c1c', acts: '<button class="btn alt sm tap" data-rd hidden>' + ic('check') + ' Read all</button>' }), b = f.body, alive = true;
    if (guard(b)) return {};
    var TAG = { issue: ['Issue', '#f59e0b'], support: ['Support AI', '#60a5fa'], request: ['Request', '#a78bfa'] };
    function load() {
      b.innerHTML = skel(4, 100);
      api('/api/admin/reports').then(function (d) {
        if (!alive) return; if (!d.success) { b.innerHTML = '<div class="empty"><b>Could not load</b></div>'; return; }
        $('[data-rd]', scr).hidden = !d.unread || RO();
        b.innerHTML = d.reports.length ? d.reports.map(function (r) { var t = TAG[r.type] || TAG.issue; return '<div class="ad-user rise' + (r.read ? ' read' : '') + '" data-id="' + r.id + '"><div class="ad-u-top"><span class="ad-av" style="background:' + t[1] + '">' + ic(r.type === 'request' ? 'sparkles' : 'warn') + '</span><div class="ad-u-n"><b>' + esc(r.name) + ' <span class="ad-st" style="color:' + t[1] + '">' + t[0] + '</span></b><small>' + KM.ago(r.at) + '</small></div></div><p class="ad-rep">' + esc(r.text) + '</p><div class="ad-acts">' + (r.hasPhoto ? '<button class="ad-act tap" data-a="photo">' + ic('image') + '<span>Photo</span></button>' : '') + '<button class="ad-act tap" data-a="copy">' + ic('copy') + '<span>Copy</span></button>' + (RO() ? '' : '<button class="ad-act tap er" data-a="del">' + ic('trash') + '<span>Delete</span></button>') + '</div></div>'; }).join('')
          : '<div class="empty" style="padding-top:70px"><div class="ei">' + ic('check') + '</div><b>No reports</b><p>Reports from "Report an issue" and the support assistant show up here.</p></div>';
        $$('[data-a]', b).forEach(function (btn) {
          btn.onclick = function () {
            var el = btn.closest('[data-id]'), id = el.dataset.id, r = d.reports.filter(function (x) { return x.id === id; })[0];
            if (btn.dataset.a === 'copy') return KM.copy(r.name + ': ' + r.text);
            if (btn.dataset.a === 'photo') return api('/api/admin/reports/' + id + '/photo').then(function (p) { if (p.success) KM.viewImg(p.photo); else KM.toast('No photo saved', 'er'); });
            KM.confirm({ title: 'Delete this report?', ok: 'Delete', danger: true }).then(function (y) { if (y) api('/api/admin/reports/' + id, { method: 'DELETE' }).then(function (x) { if (x.success) { el.style.transition = 'all .3s'; el.style.opacity = 0; setTimeout(function () { el.remove(); }, 300); } }); });
          };
        });
      });
    }
    $('[data-rd]', scr).onclick = function () { api('/api/admin/reports/read', { method: 'POST', body: {} }).then(load); };
    load();
    return { destroy: function () { alive = false; } };
  } });

  /* ════════════ Page Management ════════════ (everything that switches the site and the app on and off) */
  var SEASONS = [['christmas', '🎄', 'Christmas'], ['newyear', '🎆', 'New Year'], ['halloween', '🎃', 'Halloween'], ['easter', '🐣', 'Easter'], ['valentine', '💝', 'Valentine'], ['eid', '🌙', 'Eid'], ['independence', '🇰🇪', 'Jamhuri Day']];
  var PAGES = [['channelReact', 'Reactions'], ['channelVote', 'Channel Poll Voting'], ['manageBot', 'Manage Bot'], ['referEarn', 'Refer & Earn'], ['channelFollowers', 'Channel Followers']];
  var ADS = [['banner', 'Slim banner', 'Under the header and above the footer'], ['popunder', 'Popunder', 'Opens an ad in a new tab behind the site'], ['socialbar', 'Social bar', 'Pop-up style notification ads'], ['adcoin', 'Watch ads for coins', 'Tasks page: 5 ads = 1 coin, up to 2 a day']];
  KM.screen('a-pages', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Page Management', icon: 'sliders', ia: '#ec4899', ib: '#be185d', acts: '<button class="ibtn tap" data-rf aria-label="Refresh">' + ic('refresh') + '</button>' }), b = f.body, alive = true;
    if (guard(b)) return {};
    var sw = function (attr, val, t, s2, on, warn) { return '<div class="row"><div class="rt"><b>' + t + '</b><small>' + s2 + '</small></div><button class="ad-sw' + (on ? ' on' : '') + (warn ? ' warn' : '') + '" ' + attr + '="' + val + '"></button></div>'; };
    function load() {
      b.innerHTML = skel(6, 64);
      Promise.all([api('/api/pages/status'), api('/api/admin/free-limits')]).then(function (rs) {
        if (!alive) return; var d = rs[0] || {}, fl = rs[1] || {};
        if (!d.success) { b.innerHTML = '<div class="empty"><b>Could not load</b></div>'; return; }
        var app = d.app || {}, ads = d.ads || {}, pg = d.pages || {}, season = (d.season && (d.season.key || d.season)) || '';
        b.innerHTML =
          '<div class="sec" style="margin-top:4px"><h3>Whole site</h3></div><div class="grp">' +
            sw('data-mt', '1', d.maintenanceMode ? '<span style="color:#f87171">Site is DOWN for maintenance</span>' : 'Site is live', d.maintenanceMode ? 'Every visitor sees the maintenance page' : 'Turn on to show everyone the maintenance page', d.maintenanceMode, true) +
            sw('data-pay', '1', d.paymentsOff ? '<span style="color:#f87171">Payments are OFF</span>' : 'Payments are on', 'Stop or allow new payments (Premium, coins)', !d.paymentsOff) +
            sw('data-flw', '1', d.flwAllMethods ? 'Flutterwave: every way to pay' : 'Flutterwave: card only', d.flwAllMethods ? 'Bank transfer, mobile money, USSD… offered' : 'Card + Apple/Google Pay. Turn on once Flutterwave verifies the rest', !!d.flwAllMethods) + '</div>' +
          '<div class="sec"><h3>Pages</h3><span>Off = under maintenance</span></div><div class="grp">' + PAGES.map(function (p) { var on = pg[p[0]] !== false; return sw('data-pg', p[0], p[1], on ? 'Live' : 'Under maintenance', on); }).join('') + '</div>' +
          '<div class="sec"><h3>Free accounts</h3></div><div class="grp">' +
            '<div class="row tap" data-fs><div class="ri" style="--a:#8b5cf6;--b:#6d28d9">' + ic('robot') + '</div><div class="rt"><b>Free bot spaces</b><small>What a new free account starts with</small></div><span class="rv">' + (d.defaultBotSpaces ?? 3) + '</span></div>' +
            '<div class="row tap" data-fl><div class="ri" style="--a:#ff2e93;--b:#c0166e">' + ic('heart') + '</div><div class="rt"><b>Free daily limits</b><small>Channel Reacts and Poll Votes a day</small></div><span class="rv">' + (fl.react ?? '–') + ' / ' + (fl.vote ?? '–') + '</span></div></div>' +
          '<div class="sec"><h3>Advertisements</h3><span>Never shown to Premium</span></div><div class="grp">' + ADS.map(function (a) { return sw('data-ad', a[0], a[1], a[2], !!ads[a[0]]); }).join('') + '</div>' +
          '<div class="sec"><h3>Mobile app</h3></div><div class="grp">' +
            sw('data-app', 'disabled', 'Disable app', 'The installed app shows a "come back later" screen', app.disabled, true) + sw('data-app', 'useSite', 'Use site for app', 'The installed app opens the website instead of its own screens', app.useSite, true) + sw('data-app', 'apk', 'Install as the Android app', 'Install buttons lead to the Android app download', app.apk !== false) + '</div>' +
          '<div class="sec"><h3>Seasonal theme</h3><span>One at a time</span></div><div class="ad-seasons">' + SEASONS.map(function (x) { return '<button class="ad-season tap' + (season === x[0] ? ' on' : '') + '" data-se="' + x[0] + '"><span>' + x[1] + '</span>' + x[2] + '</button>'; }).join('') + '</div>' +
          '<div class="sec"><h3>More</h3></div><div class="grp">' + toolRow(['a-stickers', 'Chat stickers', 'smile', '#22c55e', '#15803d', '']) + toolRow(['a-guard', 'Protected channels', 'shield', '#0ea5e9', '#0369a1', '']) + toolRow(['a-ai', 'AI models check', 'sparkles', '#a855f7', '#7e22ce', '']) + toolRow(['a-follow', 'Auto Follow', 'users', '#0ea5e9', '#0369a1', '']) + toolRow(['a-celebrate', 'Celebrate something', 'gift', '#ec4899', '#be185d', '']) + '</div>';
        bindTools(b);
        var post = function (p, body, msg) { return api(p, { method: 'POST', body: body || {} }).then(function (x) { if (x.success) { KM.toast(msg(x), 'ok'); load(); } else KM.toast(x.error || 'Failed', 'er'); }); };
        var mt = $('[data-mt]', b); mt.onclick = function () { KM.confirm({ title: d.maintenanceMode ? 'Bring the site back?' : 'Take the whole site down?', text: d.maintenanceMode ? 'Everyone can use the site again.' : 'Every visitor sees the maintenance page until you turn it off.', ok: d.maintenanceMode ? 'Bring it back' : 'Take it down', danger: !d.maintenanceMode }).then(function (y) { if (y) post('/api/admin/maintenance/toggle', {}, function (x) { return x.maintenanceMode ? 'Site is DOWN for maintenance' : 'Site is live'; }); }); };
        /* every switch here flips at once and saves in the background (optSw); the servers' "toggle" answers give the new state */
        var tog = function (path, body, read) { return api(path, { method: 'POST', body: body || {} }).then(function (r) { if (!r || !r.success) throw new Error((r && r.error) || 'Could not save'); return read(r); }); };
        $('[data-flw]', b).onclick = function () { optSw(this, 'flw', function () { return tog('/api/admin/payments/flw-methods/toggle', {}, function (r) { return !!r.flwAllMethods; }); }, function (on) { return on ? 'Flutterwave: every way to pay' : 'Flutterwave: card only'; }); };
        $('[data-pay]', b).onclick = function () { optSw(this, 'pay', function () { return tog('/api/admin/payments/toggle', {}, function (r) { return !r.paymentsOff; }); }, function (on) { return on ? 'Payments are on' : 'Payments are OFF'; }); };
        $$('[data-pg]', b).forEach(function (x) { x.onclick = function () { var pgK = x.dataset.pg; optSw(x, 'pg:' + pgK, function () { return tog('/api/admin/pages/toggle', { page: pgK }, function (r) { return !!r.enabled; }); }, function (on) { return on ? 'Page is live' : 'Page is under maintenance'; }); }; });
        $$('[data-ad]', b).forEach(function (x) { x.onclick = function () { var adK = x.dataset.ad; optSw(x, 'ad:' + adK, function () { return tog('/api/admin/ads/' + adK + '/toggle', {}, function (r) { return !!(r.ads && r.ads[adK]); }); }, function (on) { return on ? 'Ad switched on' : 'Ad switched off'; }); }; });
        $$('[data-app]', b).forEach(function (x) { x.onclick = function () { var k = x.dataset.app; optSw(x, 'app:' + k, function (want) { var body = {}; body[k] = want; return tog('/api/admin/app-config', body, function () { return want; }); }, function () { return 'Saved'; }); }; });
        $$('[data-se]', b).forEach(function (x) { x.onclick = function () { var want = season === x.dataset.se ? '' : x.dataset.se; post('/api/admin/season', { season: want }, function () { return want ? 'Theme is on for everyone' : 'Theme switched off'; }); }; });
        $('[data-fs]', b).onclick = function () { numberSheet('Free bot spaces', 'How many bot spaces a brand-new free account starts with (1–50).', d.defaultBotSpaces ?? 3, function (n, ex) { post('/api/admin/settings/default-bot-spaces', { value: n, applyToExisting: ex === 'yes' }, function (r) { return 'Default is now ' + n + (r.appliedToExisting ? ' · ' + r.appliedToExisting + ' users raised' : ''); }); }, '<div class="seg" data-ex data-v="no" style="margin-top:12px"><button class="on" data-v="no">Only new accounts</button><button data-v="yes">Raise existing too</button></div>'); };
        $('[data-fl]', b).onclick = function () {
          var s = KM.sheet({ title: 'Free daily limits', html: '<p class="sub" style="margin-bottom:12px">How many a free account gets each day (0–50). Premium is not affected.</p><label class="ad-lbl">Channel Reacts a day</label><input class="inp" type="number" min="0" max="50" value="' + (fl.react ?? 1) + '" data-r><label class="ad-lbl">Poll Votes a day</label><input class="inp" type="number" min="0" max="50" value="' + (fl.vote ?? 1) + '" data-v><label class="ad-lbl">View-once (.vv) a day, per free bot</label><input class="inp" type="number" min="0" max="50" value="' + (fl.vv ?? 5) + '" data-vv><button class="btn block tap" data-ok style="margin-top:14px">Save</button>' });
          $('[data-ok]', s.el).onclick = function () { var r = parseInt($('[data-r]', s.el).value, 10), v = parseInt($('[data-v]', s.el).value, 10), w = parseInt($('[data-vv]', s.el).value, 10); if (!(r >= 0 && r <= 50 && v >= 0 && v <= 50 && w >= 0 && w <= 50)) return KM.toast('Whole numbers from 0 to 50', 'er'); s.close(); post('/api/admin/free-limits', { react: r, vote: v, vv: w }, function () { return 'Saved'; }); };
        };
      });
    }
    load(); $('[data-rf]', scr).onclick = function () { KM.buzz(6); load(); };
    return { destroy: function () { alive = false; } };
  } });

  /* stickers */
  KM.screen('a-stickers', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Chat stickers', icon: 'smile', ia: '#22c55e', ib: '#15803d' }), b = f.body;
    if (guard(b)) return {};
    function load() {
      b.innerHTML = skel(4, 70);
      api('/api/admin/stickers').then(function (d) {
        if (!d.success) { b.innerHTML = '<div class="empty"><b>Could not load</b></div>'; return; }
        b.innerHTML = '<button class="btn block tap" data-add>' + ic('plus') + ' Add a sticker</button><div class="ad-stk">' + (d.stickers || []).map(function (s) { return '<div class="ad-stk-i' + (s.hidden ? ' off' : '') + '" data-id="' + esc(s.id) + '"><img src="' + esc(s.src) + '" alt=""><b>' + esc(s.name || s.id) + '</b><small>' + (s.premium ? '👑 Premium' : 'Everyone') + (s.hidden ? ' · hidden' : '') + '</small><div class="ad-stk-a"><button class="ibtn tap" data-p title="Premium only">' + ic('crown') + '</button><button class="ibtn tap" data-h title="Hide / show">' + ic(s.hidden ? 'eye' : 'eyeoff') + '</button>' + (s.builtin ? '' : '<button class="ibtn tap" data-d title="Delete">' + ic('trash') + '</button>') + '</div></div>'; }).join('') + '</div>';
        $('[data-add]', b).onclick = function () {
          var s = KM.sheet({ title: 'Add a sticker', html: '<input class="inp" data-n placeholder="Name"><label class="ad-lbl">Picture</label><input type="file" accept="image/*" data-f class="inp" style="padding-top:14px"><div class="grp" style="margin-top:12px"><div class="row"><div class="rt"><b>Premium only</b></div><button class="ad-sw" data-pr></button></div></div><button class="btn block tap" data-ok style="margin-top:12px">Add</button>' });
          $('[data-pr]', s.el).onclick = function () { this.classList.toggle('on'); };
          $('[data-ok]', s.el).onclick = function () {
            var file = $('[data-f]', s.el).files[0], name = $('[data-n]', s.el).value.trim(); if (!name || !file) return KM.toast('Name and picture please', 'er'); if (file.size > 600 * 1024) return KM.toast('Picture too big (600 KB max)', 'er');
            var rd = new FileReader(); rd.onload = function () { api('/api/admin/stickers', { method: 'POST', body: { name: name, image: rd.result, premium: $('[data-pr]', s.el).classList.contains('on') } }).then(function (x) { if (x.success) { s.close(); KM.toast('Sticker added', 'ok'); load(); } else KM.toast(x.error || 'Failed', 'er'); }); }; rd.readAsDataURL(file);
          };
        };
        $$('.ad-stk-i', b).forEach(function (el) {
          var id = el.dataset.id, s = (d.stickers || []).filter(function (x) { return String(x.id) === id; })[0] || {};
          var call = function (method, body) { api('/api/admin/stickers/' + id, { method: method, body: body }).then(function (x) { if (x.success) load(); else KM.toast(x.error || 'Failed', 'er'); }); };
          $('[data-p]', el).onclick = function () { call('PATCH', { premium: !s.premium }); };
          $('[data-h]', el).onclick = function () { call('PATCH', { hidden: !s.hidden }); };
          var del = $('[data-d]', el); if (del) del.onclick = function () { KM.confirm({ title: 'Delete this sticker?', ok: 'Delete', danger: true }).then(function (y) { if (y) call('DELETE'); }); };
        });
      });
    }
    load(); return {};
  } });

  /* protected channels */
  KM.screen('a-guard', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Protected channels', icon: 'shield', ia: '#0ea5e9', ib: '#0369a1' }), b = f.body;
    if (guard(b)) return {};
    function load() {
      b.innerHTML = skel(3, 64);
      api('/api/admin/guarded-channels').then(function (d) {
        if (!d.success) { b.innerHTML = '<div class="empty"><b>Could not load</b></div>'; return; }
        b.innerHTML = '<p class="sub" style="margin:2px 4px 12px">People must prove they own these channels before Channel React or Poll Voting works on them.</p><button class="btn block tap" data-add>' + ic('plus') + ' Add a channel</button>' +
          '<div class="grp" style="margin-top:14px">' + ((d.channels || []).map(function (c) { return '<div class="row"><div class="ri" style="--a:#0ea5e9;--b:#0369a1">' + ic('shield') + '</div><div class="rt"><b>' + esc(c.name || 'Channel') + '</b><small>' + esc(c.invite) + '</small></div><button class="ibtn tap" data-del="' + c.id + '">' + ic('trash') + '</button></div>'; }).join('') || '<div class="row"><div class="rt"><small>No protected channels yet</small></div></div>') + '</div>';
        $('[data-add]', b).onclick = function () {
          var s = KM.sheet({ title: 'Protect a channel', html: '<input class="inp" data-n placeholder="Name (optional)"><input class="inp" data-l placeholder="Channel link (whatsapp.com/channel/…)" style="margin-top:10px"><button class="btn block tap" data-ok style="margin-top:12px">Protect</button>' });
          $('[data-ok]', s.el).onclick = function () { var l = $('[data-l]', s.el).value.trim(); if (!l) return KM.toast('Paste the channel link', 'er'); api('/api/admin/guarded-channels', { method: 'POST', body: { name: $('[data-n]', s.el).value.trim(), link: l } }).then(function (x) { if (x.success) { s.close(); load(); } else KM.toast(x.error || 'Failed', 'er'); }); };
        };
        $$('[data-del]', b).forEach(function (x) { x.onclick = function () { KM.confirm({ title: 'Stop protecting this channel?', ok: 'Remove', danger: true }).then(function (y) { if (y) api('/api/admin/guarded-channels/' + x.dataset.del, { method: 'DELETE' }).then(load); }); }; });
      });
    }
    load(); return {};
  } });

  /* AI models check */
  KM.screen('a-ai', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'AI models check', icon: 'sparkles', ia: '#a855f7', ib: '#7e22ce' }), b = f.body;
    if (guard(b)) return {};
    b.innerHTML = '<p class="sub" style="margin:2px 4px 12px">Asks every AI model one tiny question, the same way real questions are asked, and shows which answer.</p><button class="btn block tap" data-go>' + ic('sparkles') + ' Run the check</button><button class="btn alt block tap" data-sup style="margin-top:10px">' + ic('chat') + ' Test the support chat</button><div data-sout style="margin-top:14px"></div><div data-out style="margin-top:14px"></div>';
    var recentHtml = function (L) { return (L && L.length) ? '<div class="sec"><h3>What real questions saw lately</h3></div><div class="ad-plan">' + L.map(function (x) { return '<div class="ad-ln" style="display:block"><b>' + esc(x.model) + '</b><br><small class="note">' + (x.http ? 'error ' + x.http + ' · ' : '') + esc(x.msg || '') + ' · ' + x.agoSec + 's ago' + (x.pausedMin ? ' · paused ' + x.pausedMin + ' min' : '') + '</small></div>'; }).join('') + '</div>' : '<p class="note">No failures from real questions lately.</p>'; };
    $('[data-sup]', b).onclick = function () {
      var o = $('[data-sout]', b); o.innerHTML = skel(1, 70);
      KM.api('/api/admin/ai-test/support', { method: 'POST', body: {}, timeout: 40000 }).then(function (r) { var d = r.d || {};
        if (!d.success) { o.innerHTML = '<div class="ad-alert er"><span class="ad-al-t" style="white-space:normal">' + esc(d.error || ('The site did not answer properly (error ' + (r.status || 'no reply') + ')')) + '</span></div>'; return; }
        o.innerHTML = (d.ok ? '<div class="ad-alert ok" style="margin-top:0"><span class="ad-al-t" style="white-space:normal">Support chat works (' + (d.ms / 1000).toFixed(1) + 's): “' + esc(d.reply) + '”</span></div>' : '<div class="ad-alert er" style="margin-top:0"><span class="ad-al-t" style="white-space:normal">Support chat failed' + (d.ms ? ' after ' + (d.ms / 1000).toFixed(1) + 's' : '') + ': ' + esc(d.error || '') + '</span></div>') + recentHtml(d.recent);
      });
    };
    $('[data-go]', b).onclick = function () {
      var out = $('[data-out]', b); out.innerHTML = skel(4, 60);
      KM.api('/api/admin/ai-test', { timeout: 90000 }).then(function (r) { var d = r.d || {};
        if (!d.success) { out.innerHTML = '<div class="empty"><b>Could not run</b><p>' + esc(d.error || '') + '</p></div>'; return; }
        out.innerHTML = '<div class="grp">' + (d.results || []).map(function (x) { return '<div class="row"><div class="ri" style="--a:' + (x.ok ? '#22c55e;--b:#15803d' : '#ef4444;--b:#991b1b') + '">' + ic(x.ok ? 'check' : 'x') + '</div><div class="rt"><b>' + esc(x.model) + '</b><small>' + esc(x.ok ? (x.text || 'answered') : (x.error || 'failed')) + '</small></div><span class="rv">' + (x.ms != null ? (x.ms / 1000).toFixed(1) + 's' : '') + '</span></div>'; }).join('') + '</div>';
      });
    };
    return {};
  } });

  /* ════════════ Monitoring ════════════ */
  KM.screen('a-monitor', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Monitoring', icon: 'bolt', ia: '#ef4444', ib: '#991b1b', acts: '<button class="ibtn tap" data-rf aria-label="Refresh">' + ic('refresh') + '</button>' }), b = f.body, alive = true;
    if (guard(b)) return {};
    function load() {
      b.innerHTML = skel(2, 80) + skel(6, 56);
      KM.api('/api/admin/monitoring', { timeout: 30000 }).then(function (r) { var d = r.d || {}; if (!alive) return;
        if (!d.success) { b.innerHTML = '<div class="empty"><b>Could not load</b></div>'; return; }
        var ps = (d.perServer || []).slice().sort(function (a, c) { return a.server - c.server; });
        b.innerHTML = '<div class="ad-tiles three"><div class="ad-tile"><b>' + d.healthyServers + '<small style="display:inline;font-size:13px">/' + d.totalServers + '</small></b><small>Servers up</small></div><div class="ad-tile"><b style="color:#4ade80">' + F(d.alive) + '</b><small>Bots online</small></div><div class="ad-tile"><b class="' + (d.dead ? 'er' : '') + '">' + F(d.dead) + '</b><small>Dead bots</small></div></div>' +
          (d.dead && !RO() ? '<button class="btn danger block tap" data-purge style="margin-top:14px">' + ic('trash') + ' Remove ' + F(d.dead) + ' dead bot' + (d.dead === 1 ? '' : 's') + '</button><p class="note">Dead bots are logged out of WhatsApp and will never come back.</p>' : '') +
          '<div class="sec"><h3>Every server</h3></div><div class="ad-xlist">' + ps.map(function (s) { return '<div class="ad-x"><div class="ad-xh"><span class="ad-led ' + (s.healthy ? 'ok' : 'er') + '"></span><span class="ad-xt"><b>Server ' + s.server + '</b><small>' + (s.healthy ? s.ms + ' ms' : 'not answering') + '</small></span><span class="ad-xn"><b style="color:#4ade80">' + s.alive + '</b><small style="margin-left:6px;color:' + (s.dead ? '#f87171' : 'var(--t2)') + '">' + s.dead + ' dead</small></span></div></div>'; }).join('') + '</div>';
        var p = $('[data-purge]', b); if (p) p.onclick = function () { KM.confirm({ title: 'Remove dead bots?', text: 'Every bot that is logged out of WhatsApp is removed from its server.', ok: 'Remove', danger: true }).then(function (y) { if (y) api('/api/admin/monitoring/purge-dead', { method: 'POST', body: {} }).then(function (x) { if (x.success) { KM.toast('Removed ' + (x.removed || x.purged || 0), 'ok'); load(); } else KM.toast(x.error || 'Failed', 'er'); }); }); };
      });
    }
    load(); $('[data-rf]', scr).onclick = function () { KM.buzz(6); load(); };
    return { destroy: function () { alive = false; } };
  } });

  /* ════════════ Server logs ════════════ */
  KM.screen('a-logs', { mount: function (scr, arg) {
    var f = frame(scr, { bar: 'push', title: 'Server Logs', icon: 'code', ia: '#64748b', ib: '#334155' }), b = f.body, alive = true;
    if (guard(b)) return {};
    var app = arg || '', order = KM.ls.get('eh_adm_logord') || 'old', lines = '800', router = false, text = '', list = [];
    b.innerHTML = '<p class="note" style="margin:0 4px 10px">Live from the server host, nothing is saved. Logs clear themselves on every restart/update and every 6 hours. Tip: type [mem], R14 or error to filter.</p>' +
      '<div data-srv>' + skel(1, 52) + '</div><div class="ad-ddrow two">' + dd('Server order', order === 'new' ? 'Newest first' : 'Oldest first', 'ord') + dd('Lines', lines + ' lines', 'lines') + '</div>' +
      '<div class="ad-tools"><button class="btn sm tap" data-get>' + ic('refresh') + ' Load</button><button class="btn alt sm tap" data-cp>' + ic('copy') + ' Copy</button></div>' +
      '<div data-met style="margin-top:12px"></div>' +
      '<div class="ad-search" style="margin-top:12px"><span>' + ic('search') + '</span><input class="inp" data-flt placeholder="Filter (optional), e.g. [mem]" autocomplete="off" autocapitalize="off"></div>' +
      '<div class="grp" style="margin-top:10px"><div class="row"><div class="rt"><b>Show web requests</b><small>Server\'s own lines for every page and request</small></div><button class="ad-sw" data-rt></button></div></div>' +
      '<pre class="ad-log" data-log style="margin-top:12px">Pick a server and press Load.</pre>';
    var log = $('[data-log]', b);
    var nameOf = function (a) { var s = list.filter(function (x) { return x.appName === a; })[0]; return s ? 'Server ' + (s.serverNumber || '?') : 'Choose a server'; };
    function srvBox() {
      list.sort(function (a, c) { return order === 'new' ? (c.serverNumber || 0) - (a.serverNumber || 0) : (a.serverNumber || 0) - (c.serverNumber || 0); });
      $('[data-srv]', b).innerHTML = dd('Server (' + list.length + ')', nameOf(app), 'srv');
      $('[data-dd="srv"]', b).onclick = function () { pick('Choose a server', list.map(function (s) { return { v: s.appName, l: 'Server ' + (s.serverNumber || '?'), s: (s.liveSessions == null ? '—' : s.liveSessions) + ' / ' + s.capacity + ' bots · Account ' + (s.herokuAcct || 1) + (s.premiumOnly ? ' · Premium' : '') + (s.loading ? ' · restarting' : '') }; }), app, function (v) { app = v; $('[data-dd="srv"] b', b).textContent = nameOf(v); metrics(); }, true); };
    }
    function render() { if (!text) return; var q = $('[data-flt]', b).value.trim().toLowerCase(), L = text.split('\n'), sh = q ? L.filter(function (l) { return l.toLowerCase().indexOf(q) >= 0; }) : L; log.textContent = sh.length ? sh.join('\n') : 'No lines match that filter.'; }
    function get() {
      if (!app) return KM.toast('Pick a server', 'er');
      metrics(); log.textContent = 'Loading…'; $('[data-get]', b).disabled = true;
      KM.api('/api/admin/servers/' + encodeURIComponent(app) + '/logs?lines=' + lines + (router ? '&router=1' : ''), { timeout: 30000 }).then(function (r) {
        var d = r.d || {}; if (!alive) return; $('[data-get]', b).disabled = false;
        if (!d.success) { text = ''; log.textContent = d.error || 'Could not read the logs'; return; }
        text = d.logs || '';
        if (!text.trim()) { log.textContent = '$ waiting for new logs…\n\n(logs were cleared at ' + (d.clearedAt ? new Date(d.clearedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'the last restart') + ' — new lines appear here as the server writes them)'; return; }
        render(); log.scrollTop = log.scrollHeight;
      });
    }
    function metrics() {
      var box = $('[data-met]', b); if (!app || !box) return; box.innerHTML = '<p class="note">Loading charts…</p>';
      api('/api/admin/servers/' + encodeURIComponent(app) + '/metrics').then(function (d) {
        if (!alive) return; if (!d.success) { box.innerHTML = '<p class="note">' + esc(d.error || 'Charts unavailable') + '</p>'; return; }
        var S = (d.samples || []).slice(); if (d.now) S.push(d.now);
        var q = d.quotaMb || 512, noMem = !!d.memoryUnavailable, now = d.now ? (d.now.rss || 0) : 0, mx = Math.max.apply(null, [0].concat(S.map(function (x) { return x.rss || 0; })));
        var up = d.startedAt ? Date.now() - d.startedAt : 0, upT = !d.startedAt ? '—' : up > 3600e3 ? Math.floor(up / 3600e3) + 'h ' + Math.floor(up % 3600e3 / 60e3) + 'm' : Math.max(1, Math.floor(up / 60e3)) + 'm';
        var tile = function (l, v, sub, bad) { return '<div class="ad-tile"><small>' + l + '</small><b class="' + (bad ? 'er' : '') + '">' + v + '</b><small>' + sub + '</small></div>'; };
        box.innerHTML = '<div class="ad-tiles">' + (noMem ? tile('Memory', '—', 'press Update on this server') : tile('Memory now', now + ' MB', Math.round(now / q * 100) + '% of ' + q + ' MB', now > q) + tile('Max memory', mx + ' MB', Math.round(mx / q * 100) + '% of ' + q + ' MB', mx > q)) + tile('Bots', (d.now && d.now.bots) || 0, d.capacity ? 'capacity ' + d.capacity : 'connected') + tile('Up for', upT, 'since last restart') + '</div>' +
          (noMem ? '<p class="note">Memory and CPU charts appear after you press Update on this server in Server Fleet.</p>' : S.length < 2 ? '<p class="note">Charts fill in every 5 minutes — check back in a few minutes.</p>' :
            '<div class="card" style="margin-top:10px"><div class="ad-ch-h"><b>Memory (MB)</b><span>limit ' + q + '</span></div>' + spark(S, 'rss', '#ff2e93') + '</div>' + ((d.samples || []).length >= 2 ? '<div class="card" style="margin-top:10px"><div class="ad-ch-h"><b>CPU (%)</b></div>' + spark(d.samples, 'cpu', '#8b5cf6') + '</div>' : ''));
      });
    }
    api('/api/admin/servers/list').then(function (d) {
      if (!alive) return; list = (d.servers || []).filter(function (s) { return s.appName && s.status === 'active'; });
      if (!app && list[0]) { list.sort(function (a, c) { return (a.serverNumber || 0) - (c.serverNumber || 0); }); app = list[0].appName; }
      srvBox(); if (app) metrics();
    });
    $('[data-dd="ord"]', b).onclick = function () { pick('Server order', [{ v: 'old', l: 'Oldest first' }, { v: 'new', l: 'Newest first' }], order, function (v) { order = v; KM.ls.set('eh_adm_logord', v); $('[data-dd="ord"] b', b).textContent = v === 'new' ? 'Newest first' : 'Oldest first'; srvBox(); }); };
    $('[data-dd="lines"]', b).onclick = function () { pick('Lines', ['300', '800', '1500'].map(function (x) { return { v: x, l: x + ' lines' }; }), lines, function (v) { lines = v; $('[data-dd="lines"] b', b).textContent = v + ' lines'; }); };
    $('[data-flt]', b).oninput = render;
    $('[data-rt]', b).onclick = function () { router = !router; this.classList.toggle('on', router); if (text || app) get(); };
    $('[data-get]', b).onclick = get;
    $('[data-cp]', b).onclick = function () { if (text) KM.copy(log.textContent, 'Logs copied'); };
    return { destroy: function () { alive = false; text = ''; } };
  } });

  /* ════════════ Hold numbers ════════════ */
  KM.screen('a-holds', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Hold Numbers', icon: 'lock', ia: '#ef4444', ib: '#991b1b' }), b = f.body;
    if (guard(b)) return {};
    function load() {
      b.innerHTML = skel(4, 62);
      api('/api/admin/freezes').then(function (d) {
        if (!d.success) { b.innerHTML = '<div class="empty"><b>Could not load</b></div>'; return; }
        b.innerHTML = '<p class="sub" style="margin:2px 4px 12px">A held number cannot pair a bot until you release it.</p><button class="btn block tap" data-add>' + ic('lock') + ' Hold a number</button>' +
          '<div class="ad-xlist" style="margin-top:14px">' + ((d.freezes || []).map(function (x) { return '<div class="ad-x"><div class="ad-xh"><span class="ad-av sm" style="background:#ef4444">' + ic('lock') + '</span><span class="ad-xt"><b>+' + esc(x.number) + '</b><small>' + esc(x.reason || 'No reason') + ' · ' + KM.ago(x.frozenAt) + (x.frozenBy ? ' by ' + esc(x.frozenBy) : '') + '</small></span><button class="btn alt sm tap" data-rel="' + esc(x.number) + '">Release</button></div></div>'; }).join('') || '<div class="empty"><b>No held numbers</b></div>') + '</div>';
        $('[data-add]', b).onclick = function () {
          var s = KM.sheet({ title: 'Hold a number', html: '<input class="inp" inputmode="numeric" data-n placeholder="Number with country code"><input class="inp" data-r placeholder="Reason (optional)" style="margin-top:10px"><div class="grp" style="margin-top:12px"><div class="row"><div class="rt"><b>Also log its bot out now</b><small>Removes the bot if it is paired</small></div><button class="ad-sw on" data-k></button></div></div><button class="btn danger block tap" data-ok style="margin-top:12px">Hold</button>' });
          $('[data-k]', s.el).onclick = function () { this.classList.toggle('on'); };
          $('[data-ok]', s.el).onclick = function () {
            var n = $('[data-n]', s.el).value.replace(/\D/g, ''); if (n.length < 8) return KM.toast('Type the full number', 'er');
            var kill = $('[data-k]', s.el).classList.contains('on');
            api('/api/admin/freezes', { method: 'POST', body: { number: n, reason: $('[data-r]', s.el).value.trim() } }).then(function (x) { if (!x.success) return KM.toast(x.error || 'Failed', 'er'); s.close(); KM.toast('+' + n + ' is held', 'ok'); if (kill) KM.api('/session/' + n, { method: 'DELETE' }); load(); });
          };
        };
        $$('[data-rel]', b).forEach(function (x) { x.onclick = function () { api('/api/admin/freezes/' + encodeURIComponent(x.dataset.rel), { method: 'DELETE' }).then(function (r) { if (r.success) { KM.toast('Released', 'ok'); load(); } else KM.toast(r.error || 'Failed', 'er'); }); }; });
      });
    }
    load(); return {};
  } });

  /* ════════════ Redeem codes ════════════ */
  KM.screen('a-codes', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Redeem Codes', icon: 'gift', ia: '#8b5cf6', ib: '#6d28d9' }), b = f.body;
    if (guard(b)) return {};
    function load() {
      b.innerHTML = skel(4, 62);
      api('/api/admin/redeemcodes').then(function (d) {
        if (!d.success) { b.innerHTML = '<div class="empty"><b>Could not load</b></div>'; return; }
        b.innerHTML = '<button class="btn block tap" data-add>' + ic('plus') + ' Create a code</button><div class="ad-xlist" style="margin-top:14px">' + ((d.codes || []).map(function (c) {
          var used = c.usedCount || (c.usedBy || []).length || 0, max = c.maxUses || 1, exp = c.expiresAt && new Date(c.expiresAt) < new Date();
          return '<div class="ad-x"><div class="ad-xh"><span class="ad-av sm" style="background:' + (c.type === 'pro' ? '#f5b417' : c.type === 'verification' ? '#3b82f6' : '#8b5cf6') + '">' + ic(c.type === 'coins' ? 'gem' : c.type === 'bot_space' ? 'robot' : c.type === 'verification' ? 'check' : 'crown') + '</span><span class="ad-xt"><b class="ad-code">' + esc(c.code) + '</b><small>' + esc({ coins: 'Coins', pro: 'Premium months', bot_space: 'Bot spaces', verification: 'Verified days', referral: 'Referrals', premium_days: 'Extra Premium days', react_uses: 'Channel React uses', vote_uses: 'Poll Vote uses', botsite: 'Bot site' }[c.type] || c.type) + (c.audience === 'premium' ? ' · Premium only' + (c.premiumFrom ? ' from ' + KM.date(c.premiumFrom) : '') : c.audience === 'free' ? ' · free only' : '') + ' · ' + esc(c.value) + ' · ' + used + '/' + max + ' used' + (exp ? ' · <i class="er">expired</i>' : c.expiresAt ? ' · until ' + KM.date(c.expiresAt) : '') + '</small></span><button class="ibtn tap" data-cp="' + esc(c.code) + '">' + ic('copy') + '</button><button class="ibtn tap" data-del="' + esc(c.code) + '">' + ic('trash') + '</button></div></div>';
        }).join('') || '<div class="empty"><b>No codes yet</b></div>') + '</div>';
        $$('[data-cp]', b).forEach(function (x) { x.onclick = function () { KM.copy(x.dataset.cp, 'Code copied'); }; });
        $$('[data-del]', b).forEach(function (x) { x.onclick = function () { KM.confirm({ title: 'Delete code ' + x.dataset.del + '?', ok: 'Delete', danger: true }).then(function (y) { if (y) api('/api/admin/redeemcodes/' + encodeURIComponent(x.dataset.del), { method: 'DELETE' }).then(load); }); }; });
        $('[data-add]', b).onclick = function () {
          /* the same choices as the site's Create Redeem Code window */
          var TY = [['bot_space', 'Bot Space(s)', 'Value (bot spaces to give)'], ['referral', 'Referral Credit(s)', 'Value (referral credits to give)'], ['coins', 'Coins', 'Value (coins to give)'], ['pro', 'Premium (value = months)', 'Value (months of Premium)'], ['verification', 'Verification Badge', 'Value (days of verified badge)'], ['premium_days', 'Extra Premium days', 'Value (extra Premium days)'], ['react_uses', 'Channel React extra uses', 'Value (extra Channel React uses)'], ['vote_uses', 'Poll Vote extra uses', 'Value (extra Poll Vote uses)'], ['botsite', 'Bot site', 'Value (put 1)']];
          var AU = [['all', 'Everyone'], ['premium', 'Premium accounts only'], ['free', 'Free accounts only']];
          var s = KM.sheet({ title: 'Create a code', html: '<p class="sub" style="margin-bottom:6px">Generate a code users can redeem for rewards.</p>' + dd('Type', 'Bot Space(s)', 'ty') +
            '<label class="ad-lbl" data-vl>Value (bot spaces to give)</label><input class="inp" type="number" min="1" placeholder="e.g. 2" data-v2><label class="ad-lbl">Max uses (how many users can use it)</label><input class="inp" type="number" min="1" placeholder="e.g. 50" data-m><label class="ad-lbl">Expires after (days, empty = never)</label><input class="inp" type="number" min="1" data-e>' + dd('Who can use it', 'Everyone', 'au') + '<div data-fromw class="hide"><label class="ad-lbl">Only a Premium that started on or after (optional)</label><input class="inp" type="date" data-from><p class="sub" style="margin:4px 2px 0;font-size:12px">Older Premium accounts are told their Premium is too old to use this code.</p></div><label class="ad-lbl">Custom code (optional)</label><input class="inp" data-cc placeholder="e.g. EMMY2024" style="text-transform:uppercase" autocapitalize="characters"><div class="grp" style="margin-top:12px"><div class="row" data-fsw hidden><div class="rt"><b>Stays on free servers</b><small>The Premium from this code does not move the bot to the premium servers</small></div><button class="ad-sw" data-fs></button></div><div class="row"><div class="rt"><b>Announce to everyone</b><small>Sends a notification to every account with the code</small></div><button class="ad-sw" data-an></button></div><div class="row" data-popw hidden><div class="rt"><b>Also as a pop-up</b><small>Shows once with a Copy button when they open the site or app</small></div><button class="ad-sw" data-pp></button></div></div><div data-annw hidden><label class="ad-lbl">Title</label><input class="inp" data-at maxlength="100" placeholder="e.g. 🎄 Christmas gift: 1 day Premium"><label class="ad-lbl">Description</label><textarea class="inp" data-ad rows="3" maxlength="500" placeholder="e.g. Merry Christmas! Everyone gets 1 day of Premium. Copy the code and redeem it in your profile."></textarea></div><button class="btn block tap" data-ok style="margin-top:14px">Create</button>' });
          var seg = { dataset: { v: 'bot_space' } }, aud = 'all';
          $('[data-dd="au"]', s.el).onclick = function () { pick('Who can use it', AU.map(function (x) { return { v: x[0], l: x[1] }; }), aud, function (v) { aud = v; $('[data-dd="au"] b', s.el).textContent = AU.filter(function (x) { return x[0] === v; })[0][1]; $('[data-fromw]', s.el).classList.toggle('hide', v !== 'premium'); }); };
          $('[data-dd="ty"]', s.el).onclick = function () { pick('Type', TY.map(function (x) { return { v: x[0], l: x[1] }; }), seg.dataset.v, function (v) { seg.dataset.v = v; var t = TY.filter(function (x) { return x[0] === v; })[0]; $('[data-dd="ty"] b', s.el).textContent = t[1]; $('[data-vl]', s.el).textContent = t[2]; $('[data-fsw]', s.el).hidden = !(v === 'premium_days' || v === 'pro'); }); };
          $$('.ad-sw', s.el).forEach(function (x) { x.onclick = function () { x.classList.toggle('on'); if (x.hasAttribute('data-an')) { var on = x.classList.contains('on'); $('[data-annw]', s.el).hidden = !on; $('[data-popw]', s.el).hidden = !on; } }; });
          $('[data-ok]', s.el).onclick = function () { var v = parseInt($('[data-v2]', s.el).value, 10), m = parseInt($('[data-m]', s.el).value, 10), e = $('[data-e]', s.el).value; if (!v || !m) return KM.toast('Fill in value and uses', 'er'); if ($('[data-an]', s.el).classList.contains('on') && !$('[data-ad]', s.el).value.trim()) return KM.toast('Write a description for the announcement', 'er');
            api('/api/admin/redeemcodes/create', { method: 'POST', body: { type: seg.dataset.v, value: v, maxUses: m, expiresInDays: e ? parseInt(e, 10) : null, customCode: (($('[data-cc]', s.el) || {}).value || '').trim().toUpperCase() || null, planKey: seg.dataset.v === 'pro' ? 'premium' : undefined, audience: aud, premiumFrom: aud === 'premium' ? (($('[data-from]', s.el) || {}).value || null) : null,
              freeServers: $('[data-fs]', s.el).classList.contains('on'), announce: $('[data-an]', s.el).classList.contains('on'), popup: $('[data-pp]', s.el).classList.contains('on'), title: $('[data-at]', s.el).value, description: $('[data-ad]', s.el).value } }).then(function (x) { if (x.success) { s.close(); var code = x.code && (x.code.code || x.code); KM.alert('Code created', String(code || '') + (x.sent ? ' — announced to ' + x.sent.toLocaleString() + ' accounts' : '')); load(); } else KM.toast(x.error || 'Failed', 'er'); }); };
        };
      });
    }
    load(); return {};
  } });

  /* ════════════ Notifications & broadcast ════════════ */
  KM.screen('a-notify', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Notifications', icon: 'bell', ia: '#f97316', ib: '#c2410c' }), b = f.body;
    if (guard(b)) return {};
    b.innerHTML = '<div class="card"><div class="ad-ch-h"><b>' + ic('send') + ' Send to everyone</b></div><input class="inp" data-t placeholder="Title" maxlength="80" style="margin-top:12px"><textarea class="inp" data-b placeholder="Message" maxlength="600" style="height:110px;padding-top:14px;margin-top:10px;resize:none"></textarea>' +
      '<div class="grp" style="margin-top:12px"><div class="row"><div class="rt"><b>Push notification</b><small>To phones that allowed notifications</small></div><button class="ad-sw on" data-push></button></div><div class="row"><div class="rt"><b>Pop-up</b><small>Shows once in a window when they open the site or app</small></div><button class="ad-sw" data-pop></button></div></div>' +
      '<button class="btn block tap" data-go style="margin-top:12px">' + ic('send') + ' Send</button></div>' +
      '<div class="sec"><h3>Sent notifications</h3><span data-nc></span></div><div class="ad-search"><span>' + ic('search') + '</span><input class="inp" data-nq placeholder="Search title, text or user id" autocomplete="off"></div><div data-nl style="margin-top:10px">' + skel(4, 60) + '</div>' +
      '<div class="grp" style="margin-top:16px"><div class="row tap" data-clear><div class="ri" style="--a:#ef4444;--b:#991b1b">' + ic('trash') + '</div><div class="rt"><b>Clear all notifications</b><small>Deletes every notification of every user</small></div></div></div>';
    var notes = [], nq = '';
    var drawN = function () {
      var L = nq ? notes.filter(function (n) { return String(n.userId || '').indexOf(nq) >= 0 || String(n.title || '').toLowerCase().indexOf(nq) >= 0 || String(n.body || '').toLowerCase().indexOf(nq) >= 0; }) : notes;
      $('[data-nc]', b).textContent = F(notes.length);
      var box = $('[data-nl]', b);
      box.innerHTML = L.length ? L.slice(0, 50).map(function (n) { return '<div class="ad-srow" data-id="' + esc(n._id) + '"><span class="ad-xt"><b>' + esc(n.title || '') + '</b><small>' + esc(String(n.body || '').slice(0, 140)) + '</small><small>' + (n.userId ? 'User ' + esc(n.userId) + ' · ' : '') + (n.createdAt ? KM.ago(n.createdAt) : '') + (n.read ? ' · read' : '') + '</small></span><button class="ibtn tap er" data-del aria-label="Delete">' + ic('trash') + '</button></div>'; }).join('') + (L.length > 50 ? '<p class="note" style="text-align:center">Showing 50 of ' + F(L.length) + '. Search to find one.</p>' : '') : '<div class="empty"><b>No notifications found</b></div>';
      $$('[data-del]', box).forEach(function (x) { x.onclick = function () { var id = x.closest('[data-id]').dataset.id; api('/api/admin/notifications/' + encodeURIComponent(id), { method: 'DELETE' }).then(function (r) { if (r.success === false) return KM.toast(r.error || 'Delete failed', 'er'); notes = notes.filter(function (n) { return n._id !== id; }); drawN(); }); }; });
    };
    var loadN = function () { api('/api/admin/notifications').then(function (d) { notes = d.notifications || []; drawN(); }); };
    var tqN = null; $('[data-nq]', b).oninput = function (e) { clearTimeout(tqN); tqN = setTimeout(function () { nq = e.target.value.trim().toLowerCase(); drawN(); }, 200); };
    loadN();
    $$('.ad-sw', b).forEach(function (x) { x.onclick = function () { x.classList.toggle('on'); }; });
    $('[data-go]', b).onclick = function () {
      var t = $('[data-t]', b).value.trim(), m = $('[data-b]', b).value.trim(); if (!t || !m) return KM.toast('Title and message please', 'er');
      KM.confirm({ title: 'Send to everyone?', text: t, ok: 'Send' }).then(function (y) { if (!y) return;
        api('/api/admin/broadcast', { method: 'POST', body: { title: t, body: m, push: $('[data-push]', b).classList.contains('on'), popup: $('[data-pop]', b).classList.contains('on') } }).then(function (x) { if (x.success) { KM.toast('Sent' + (x.sent ? ' to ' + F(x.sent) : ''), 'ok'); $('[data-t]', b).value = ''; $('[data-b]', b).value = ''; } else KM.toast(x.error || 'Failed', 'er'); });
      });
    };
    $('[data-clear]', b).onclick = function () { KM.confirm({ title: 'Clear every notification?', text: 'This deletes the notifications of every user. It cannot be undone.', ok: 'Clear all', danger: true }).then(function (y) { if (y) api('/api/admin/notifications/clearall', { method: 'DELETE' }).then(function (x) { KM.toast(x.success ? 'Cleared' : (x.error || 'Failed'), x.success ? 'ok' : 'er'); if (x.success) { notes = []; drawN(); } }); }); };
    return {};
  } });

  /* ════════════ Community ════════════ */
  KM.screen('a-community', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Community', icon: 'chat', ia: '#22c55e', ib: '#15803d' }), b = f.body;
    if (guard(b)) return {};
    var K = [['communityEnabled', 'enabled', 'Chat is on', 'Everyone can open the community chat'], ['communityLocked', 'locked', 'Lock the chat', 'Nobody can send messages'], ['lockedAdminOnly', 'lockedAdminOnly', 'Only admins can talk', 'While locked, admins can still send'], ['giftEnabled', 'giftEnabled', 'Gifts in chat', 'Gift buttons in the chat'], ['lockWithGift', 'lockWithGift', 'Lock gifts too', 'Gifts stop while the chat is locked']];
    function load() {
      b.innerHTML = skel(5, 60);
      api('/api/community/status').then(function (s) {
        b.innerHTML = '<div class="grp">' + K.map(function (k) { return '<div class="row"><div class="rt"><b>' + k[2] + '</b><small>' + k[3] + '</small></div><button class="ad-sw' + (s[k[1]] ? ' on' : '') + (k[0] === 'communityLocked' ? ' warn' : '') + '" data-k="' + k[0] + '" data-c="' + (s[k[1]] ? 1 : 0) + '"></button></div>'; }).join('') + '</div>' +
          '<div class="grp" style="margin-top:14px">' + toolRow(['a-stickers', 'Chat stickers', 'smile', '#22c55e', '#15803d', '']) + '<div class="row tap" data-clear><div class="ri" style="--a:#ef4444;--b:#991b1b">' + ic('trash') + '</div><div class="rt"><b>Clear the whole chat</b><small>Deletes every message</small></div></div></div>';
        bindTools(b);
        b.insertAdjacentHTML('beforeend', '<div class="sec"><h3>Deleted by moderators</h3><span>kept 14 days</span></div><div data-deleted>' + skel(2, 56) + '</div>');
        var drawDel = function () { api('/api/admin/community/deleted').then(function (d) {
          var box = $('[data-deleted]', b); if (!box) return;
          var L = d.deleted || [];
          box.innerHTML = L.length ? L.map(function (x) { return '<div class="ad-srow" data-id="' + x.id + '"><span class="ad-xt"><b>@' + esc(x.username || '?') + '</b><small>' + (x.text ? esc(String(x.text).slice(0, 200)) : x.sticker ? 'Sticker' : x.hasImage ? 'Picture' : x.imageDropped ? 'Picture (too big to keep)' : '') + '</small><small>Deleted by <b>@' + esc(x.by || '?') + '</b> · ' + KM.ago(x.at) + '</small></span><button class="btn alt sm tap" data-rs>Restore</button><button class="ibtn tap er" data-dl aria-label="Remove">' + ic('x') + '</button></div>'; }).join('') : '<p class="note">Nothing deleted by monitoring admins.</p>';
          $$('[data-rs]', box).forEach(function (x) { x.onclick = function () { var id = x.closest('[data-id]').dataset.id; api('/api/admin/community/deleted/' + id + '/restore', { method: 'POST', body: {} }).then(function (r) { KM.toast(r.success ? 'Message is back in the chat' : (r.error || 'Failed'), r.success ? 'ok' : 'er'); drawDel(); }); }; });
          $$('[data-dl]', box).forEach(function (x) { x.onclick = function () { var id = x.closest('[data-id]').dataset.id; api('/api/admin/community/deleted/' + id, { method: 'DELETE' }).then(function () { drawDel(); }); }; });
        }); };
        drawDel();
        $$('[data-k]', b).forEach(function (x) { x.onclick = function () { var body = {}; body[x.dataset.k] = x.dataset.c !== '1'; api('/api/admin/community/settings', { method: 'POST', body: body }).then(function (r) { if (r.success) { KM.toast('Saved', 'ok'); load(); } else KM.toast(r.error || 'Failed', 'er'); }); }; });
        $('[data-clear]', b).onclick = function () { KM.confirm({ title: 'Clear the whole chat?', text: 'Every message is deleted for everyone.', ok: 'Clear', danger: true }).then(function (y) { if (y) api('/api/admin/community/clearall', { method: 'DELETE' }).then(function (r) { KM.toast(r.success ? 'Chat cleared' : (r.error || 'Failed'), r.success ? 'ok' : 'er'); }); }); };
      });
    }
    load(); return {};
  } });

  /* ════════════ All chats (super-admin DM overview) ════════════ (pick an admin → read all their private chats) */
  KM.screen('a-dmchats', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'All chats', icon: 'send', ia: '#f472b6', ib: '#be185d' }), b = f.body, alive = true, tmr = null;
    if (guard(b)) return {};
    var st = { admin: null };   // selected admin, null = the admin picker
    function tks(read) { return '<svg viewBox="0 0 18 12" width="15" height="10" fill="none" stroke="' + (read ? '#34b7f1' : 'var(--t2)') + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px;margin-right:3px"><path d="M1 6.5l3.2 3.2L10.5 2.5"/><path d="M7.2 9.4l.5.3L14.6 2.5"/></svg>'; }
    function load() {
      api('/api/dm/inbox?all=1').then(function (d) {
        if (!alive) return;
        if (!d || !d.success) { b.innerHTML = '<div class="empty"><div class="ei">' + ic('warn') + '</div><b>' + esc((d && d.error) || 'Could not load') + '</b></div>'; return; }
        var th = d.threads || [];
        if (!st.admin) {
          var groups = {};
          th.forEach(function (t) { var k = t.adminId || '_'; (groups[k] = groups[k] || { name: t.adminName || 'Unclaimed', id: t.adminId || '', n: 0, unread: 0 }); groups[k].n++; groups[k].unread += (t.unread || 0); });
          var keys = Object.keys(groups).sort(function (a, c) { return groups[c].n - groups[a].n; });
          if (!keys.length) { b.innerHTML = '<div class="empty"><div class="ei">' + ic('send') + '</div><b>No chats yet</b><p>Private chats between people and admins show here.</p></div>'; return; }
          b.innerHTML = '<div class="sec"><h3>Pick an admin</h3><span>Read every private chat for that admin</span></div><div class="dm-ls">' + keys.map(function (k) { var g = groups[k]; return '<div class="dm-li tap" data-ad="' + esc(g.id) + '" data-nm="' + esc(g.name) + '"><div class="dm-pic">' + KM.avatar({ username: g.name, photo: g.id ? '/api/avatar/' + g.id : null }, '') + '</div><div class="dm-tx"><b>' + esc(g.name) + '</b><small>' + g.n + ' chat' + (g.n === 1 ? '' : 's') + '</small></div><div class="dm-rt">' + (g.unread ? '<i class="dm-n">+' + Math.min(99, g.unread) + '</i>' : '') + '</div></div>'; }).join('') + '</div>';
          $$('[data-ad]', b).forEach(function (e) { e.onclick = function () { st.admin = { id: e.dataset.ad, name: e.dataset.nm }; KM.buzz(5); load(); }; });
        } else {
          var mine = th.filter(function (t) { return String(t.adminId || '') === String(st.admin.id || ''); });
          b.innerHTML = '<div class="sec" style="display:flex;align-items:center;gap:10px"><button class="btn alt sm tap" data-back>← Admins</button><h3 style="margin:0;flex:1">' + esc(st.admin.name) + '</h3><span>' + mine.length + ' chat' + (mine.length === 1 ? '' : 's') + '</span></div><div class="dm-ls">' + (mine.length ? mine.map(function (t) { return '<div class="dm-li tap" data-id="' + esc(t.id) + '"><div class="dm-pic" data-u="' + esc(t.username || '') + '">' + KM.avatar({ username: t.username, photo: t.photo }, '') + '</div><div class="dm-tx"><b>' + esc(t.username || 'User') + '</b><small>' + (t.from === 'admin' ? tks(t.read) : '') + esc(t.text || '') + '</small></div><div class="dm-rt">' + (t.at ? '<span>' + esc(KM.ago(t.at)) + '</span>' : '') + (t.unread ? '<i class="dm-n">+' + Math.min(99, t.unread) + '</i>' : '') + '</div></div>'; }).join('') : '<div class="empty"><b>No chats for this admin</b></div>') + '</div>';
          $('[data-back]', b).onclick = function () { st.admin = null; load(); };
          $$('[data-id]', b).forEach(function (e) { e.onclick = function () { KM.go('dm/' + e.dataset.id); }; });
          $$('.dm-pic[data-u]', b).forEach(function (e) { e.onclick = function (ev) { ev.stopPropagation(); if (e.dataset.u) KM.go('user/' + e.dataset.u); }; });
        }
      });
    }
    b.innerHTML = skel(6, 62); load(); tmr = setInterval(function () { if (!document.hidden) load(); }, 6000);
    return { show: function () { load(); }, destroy: function () { alive = false; clearInterval(tmr); } };
  } });

  /* ════════════ Ratings ════════════ */
  KM.screen('a-ratings', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Ratings', icon: 'star', ia: '#eab308', ib: '#a16207' }), b = f.body;
    if (guard(b)) return {};
    b.innerHTML = skel(2, 100) + skel(4, 70);
    api('/api/admin/ratings').then(function (d) {
      if (!d.success) { b.innerHTML = '<div class="empty"><b>Could not load</b></div>'; return; }
      var dist = d.distribution || {}, mx = Math.max.apply(null, [1].concat([1, 2, 3, 4, 5].map(function (i) { return dist[i] || 0; })));
      b.innerHTML = '<div class="card ad-rate"><div><b>' + (d.average || 0).toFixed(1) + '</b><span>' + '★★★★★'.slice(0, Math.round(d.average || 0)) + '<i>' + '★★★★★'.slice(Math.round(d.average || 0)) + '</i></span><small>' + F(d.total) + ' rating' + (d.total === 1 ? '' : 's') + '</small></div><div class="ad-rbars">' + [5, 4, 3, 2, 1].map(function (i) { return '<div><span>' + i + '</span><i><em style="width:' + ((dist[i] || 0) / mx * 100) + '%"></em></i><small>' + (dist[i] || 0) + '</small></div>'; }).join('') + '</div></div>' +
        '<div class="sec"><h3>Reviews</h3></div>' + ((d.comments || []).map(function (c) { return '<div class="ad-user"><div class="ad-u-top"><span class="ad-av sm">' + esc((c.username || '?').slice(0, 1).toUpperCase()) + '</span><div class="ad-u-n"><b>' + esc(c.username || 'Someone') + ' <span style="color:#f5b417">' + '★★★★★'.slice(0, c.stars || c.rating || 0) + '</span></b><small>' + (c.at || c.createdAt ? KM.ago(c.at || c.createdAt) : '') + '</small></div></div><p class="ad-rep">' + esc(c.comment || c.text || '') + '</p></div>'; }).join('') || '<div class="empty"><b>No reviews yet</b></div>');
    });
    return {};
  } });

  /* ════════════ What's New, ticker & celebrations ════════════ */
  KM.screen('a-news', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: "What's New", icon: 'sparkles', ia: '#06b6d4', ib: '#0e7490' }), b = f.body;
    if (guard(b)) return {};
    var TY = { changelog: 'Change log', ticker: 'Ticker' };
    function load() {
      b.innerHTML = skel(4, 70);
      Promise.all([api('/api/admin/announcements'), api('/api/admin/celebrations')]).then(function (rs) {
        var n = rs[0] || {}, c = rs[1] || {};
        b.innerHTML = '<div class="ad-tools"><button class="btn sm tap" data-add="changelog">' + ic('plus') + ' Change log</button><button class="btn alt sm tap" data-add="ticker">' + ic('bell') + ' Ticker</button></div>' +
          '<div class="sec"><h3>Posts</h3></div><div class="ad-xlist">' + ((n.items || []).map(function (x) { return '<div class="ad-x' + (x.active ? '' : ' dim') + '"><div class="ad-xh"><span class="ad-av sm" style="background:' + (x.type === 'ticker' ? '#f97316' : '#06b6d4') + '">' + ic(x.type === 'ticker' ? 'bell' : 'sparkles') + '</span><span class="ad-xt"><b>' + esc(x.title) + '</b><small>' + (TY[x.type] || x.type) + (x.version ? ' · v' + esc(x.version) : '') + ' · ' + (x.active ? 'shown' : 'hidden') + '</small></span><button class="ad-sw' + (x.active ? ' on' : '') + '" data-tg="' + x.id + '"></button><button class="ibtn tap" data-del="' + x.id + '">' + ic('trash') + '</button></div></div>'; }).join('') || '<div class="empty"><b>No posts yet</b></div>') + '</div>' +
          '<div class="sec"><h3>Celebrations</h3><a data-site>New celebration</a></div><div class="ad-xlist">' + ((c.celebrations || []).map(function (x) { return '<div class="ad-x"><div class="ad-xh"><span class="ad-av sm" style="background:#ec4899">🎉</span><span class="ad-xt"><b>' + esc(x.title) + '</b><small>' + (x.live ? '<i class="ok">Live</i> · ' : 'Ended · ') + F(x.claimed) + ' claimed · until ' + KM.date(x.endsAt) + '</small></span>' + '<button class="ibtn tap" data-ced="' + x.id + '" aria-label="Edit">' + ic('edit') + '</button>' + (x.live ? '<button class="btn alt sm tap" data-end="' + x.id + '">End</button>' : '') + '<button class="ibtn tap" data-cdel="' + x.id + '">' + ic('trash') + '</button></div></div>'; }).join('') || '<div class="empty"><b>No celebrations</b></div>') + '</div>';
        $$('[data-add]', b).forEach(function (x) { x.onclick = function () { var t = x.dataset.add;
          var s = KM.sheet({ title: t === 'ticker' ? 'New ticker message' : 'New change-log post', html: '<input class="inp" data-t placeholder="Title" maxlength="100"><textarea class="inp" data-b placeholder="What changed" maxlength="1500" style="height:120px;padding-top:14px;margin-top:10px;resize:none"></textarea>' + (t === 'changelog' ? '<input class="inp" data-v placeholder="Version (optional)" style="margin-top:10px">' : '') + '<button class="btn block tap" data-ok style="margin-top:12px">Post</button>' });
          $('[data-ok]', s.el).onclick = function () { var title = $('[data-t]', s.el).value.trim(), body = $('[data-b]', s.el).value.trim(); if (!title) return KM.toast('Title please', 'er'); var v = $('[data-v]', s.el); api('/api/admin/announcements', { method: 'POST', body: { type: t, title: title, body: body, version: v ? v.value.trim() : '' } }).then(function (r) { if (r.success) { s.close(); load(); } else KM.toast(r.error || 'Failed', 'er'); }); };
        }; });
        $$('[data-tg]', b).forEach(function (x) { x.onclick = function () { var card = x.closest('.ad-x'); if (card) card.classList.toggle('dim'); KM.buzz && KM.buzz(4); api('/api/admin/announcements/' + x.dataset.tg + '/toggle', { method: 'POST', body: {} }).then(function (r) { if (!r || !r.success) { if (card) card.classList.toggle('dim'); KM.toast((r && r.error) || 'Could not save', 'er'); } else if (card) card.classList.toggle('dim', !r.active); }); }; });
        $$('[data-del]', b).forEach(function (x) { x.onclick = function () { KM.confirm({ title: 'Delete this post?', ok: 'Delete', danger: true }).then(function (y) { if (y) api('/api/admin/announcements/' + x.dataset.del, { method: 'DELETE' }).then(load); }); }; });
        $$('[data-ced]', b).forEach(function (x) { x.onclick = function () { KM.go('a-celebrate/' + x.dataset.ced); }; });
        $$('[data-end]', b).forEach(function (x) { x.onclick = function () { KM.confirm({ title: 'End this celebration now?', ok: 'End' }).then(function (y) { if (y) api('/api/admin/celebrations/' + x.dataset.end + '/end', { method: 'POST', body: {} }).then(load); }); }; });
        $$('[data-cdel]', b).forEach(function (x) { x.onclick = function () { KM.confirm({ title: 'Delete this celebration?', ok: 'Delete', danger: true }).then(function (y) { if (y) api('/api/admin/celebrations/' + x.dataset.cdel, { method: 'DELETE' }).then(load); }); }; });
        var ns = $('[data-site]', b); if (ns) ns.onclick = function () { KM.go('a-celebrate'); };
      });
    }
    load(); return {};
  } });

  /* the Admin entry everywhere in the app now opens these screens */
  KM.openAdmin = function () { KM.buzz(6); KM.go('admin'); };
  /* ════════════ Auto Follow ════════════ (bots follow a channel once, or keep following it; date of birth + PIN asked for every change) */
  function securitySheet(cb) {
    var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], y0 = new Date().getFullYear() - 10;
    var yrs = '', days = ''; for (var y = y0; y >= 1940; y--) yrs += '<option value="' + y + '">' + y + '</option>'; for (var d = 1; d <= 31; d++) days += '<option value="' + d + '">' + d + '</option>';
    var s = KM.sheet({ title: 'Confirm it is you', html: '<p class="sub" style="margin-bottom:12px">Your date of birth, then your PIN.</p><div class="ad-dob"><select class="inp" data-d><option value="">Day</option>' + days + '</select><select class="inp" data-m><option value="">Month</option>' + MON.map(function (m, i) { return '<option value="' + (i + 1) + '">' + m + '</option>'; }).join('') + '</select><select class="inp" data-y><option value="">Year</option>' + yrs + '</select></div>' +
      '<button class="btn block tap" data-n1 style="margin-top:12px">Next</button><div data-st2 hidden><input class="inp" type="password" inputmode="numeric" maxlength="12" data-pin placeholder="PIN" style="text-align:center;letter-spacing:.3em;margin-top:12px"><button class="btn block tap" data-n2 style="margin-top:12px">Confirm</button></div>' });
    var dob = null;
    $('[data-n1]', s.el).onclick = function () {
      var v = { y: $('[data-y]', s.el).value, m: $('[data-m]', s.el).value, d: $('[data-d]', s.el).value }; if (!v.y || !v.m || !v.d) return KM.toast('Pick the day, month and year', 'er');
      api('/api/admin/follow/check-dob', { method: 'POST', body: { dob: v } }).then(function (r) { if (!r.success) { s.close(); return KM.toast(r.error || 'Cancelled', 'er'); } dob = v; $('[data-n1]', s.el).hidden = true; $('.ad-dob', s.el).style.opacity = '.5'; $('[data-st2]', s.el).hidden = false; setTimeout(function () { $('[data-pin]', s.el).focus(); }, 80); });
    };
    $('[data-n2]', s.el).onclick = function () { var pin = $('[data-pin]', s.el).value.trim(); if (!pin) return; s.close(); cb(dob, pin); };
  }
  KM.securitySheet = securitySheet;   // Channel followers: Approve asks the same
  KM.screen('a-follow', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Auto Follow', icon: 'users', ia: '#0ea5e9', ib: '#0369a1', acts: '<button class="ibtn tap" data-rf aria-label="Refresh">' + ic('refresh') + '</button>' }), b = f.body, alive = true;
    if (guard(b)) return {};
    var data = null;
    function load() {
      b.innerHTML = skel(4, 64);
      api('/api/admin/follow').then(function (d) {
        if (!alive) return; if (!d.success) { b.innerHTML = '<div class="empty"><b>Could not load</b><p>' + esc(d.error || '') + '</p></div>'; return; }
        data = d;
        b.innerHTML = (d.enabled === false ? '<div class="ad-alert wa"><span class="ad-al-ic">' + ic('warn') + '</span><span class="ad-al-t">Auto Follow is switched off on the site (AUTO_FOLLOW)</span></div>' : '') +
          '<p class="sub" style="margin:6px 4px 12px">Bots follow a WhatsApp channel. Up to ' + F(d.maxBots || 0) + ' bots can follow right now.</p><button class="btn block tap" data-add>' + ic('plus') + ' New auto follow</button>' +
          '<div class="sec"><h3>Running</h3><span>' + (d.jobs || []).length + '</span></div><div class="ad-xlist">' + ((d.jobs || []).map(function (j) {
            var forever = new Date(j.until).getFullYear() > 2090;
            return '<div class="ad-x" data-id="' + j.id + '"><button class="ad-xh tap" data-tg><span class="ad-av sm" style="background:#0ea5e9">' + ic('users') + '</span><span class="ad-xt"><b>' + esc(j.name || 'Channel') + '</b><small>' + (forever ? 'Keeps going forever' : 'Until ' + KM.date(j.until)) + ' · ' + F(j.done || 0) + ' bots followed</small></span><span class="ad-xn"><b>' + (j.count ? F(j.count) : 'Max') + '</b></span><span class="ad-xc">' + ic('chevD') + '</span></button>' +
              '<div class="ad-xb"><p class="note" style="margin:0 2px 6px;word-break:break-all">' + esc(j.jid) + '</p><div class="ad-acts"><button class="ad-act tap" data-a="edit">' + ic('edit') + '<span>Edit</span></button><button class="ad-act tap er" data-a="stop">' + ic('x') + '<span>Stop</span></button></div></div></div>';
          }).join('') || '<div class="empty"><b>Nothing running</b></div>') + '</div>';
        $('[data-add]', b).onclick = function () { form(null); };
        $$('[data-tg]', b).forEach(function (h) { h.onclick = function () { h.parentNode.classList.toggle('open'); }; });
        $$('[data-a]', b).forEach(function (x) { x.onclick = function () {
          var id = x.closest('[data-id]').dataset.id, j = d.jobs.filter(function (q) { return q.id === id; })[0];
          if (x.dataset.a === 'edit') return form(j);
          KM.confirm({ title: 'Stop this auto follow?', text: 'Bots that already follow the channel keep following it.', ok: 'Stop', danger: true }).then(function (y) { if (y) securitySheet(function (dob, pin) { api('/api/admin/follow/' + id, { method: 'DELETE', body: { dob: dob, pin: pin } }).then(function (r) { KM.toast(r.success ? 'Stopped' : (r.error || 'Failed'), r.success ? 'ok' : 'er'); load(); }); }); });
        }; });
      });
    }
    function form(j) {
      var mode = j ? 'keep' : 'once', max = j ? !j.count : false;
      var s = KM.sheet({ title: j ? 'Edit auto follow' : 'New auto follow', html: '<label class="ad-lbl">Name (for you)</label><input class="inp" data-nm maxlength="40" value="' + esc(j ? j.name : '') + '" placeholder="e.g. Main channel">' +
        '<label class="ad-lbl">Channel id</label><input class="inp" data-jid value="' + esc(j ? j.jid : '') + '" placeholder="1203634…@newsletter">' +
        '<label class="ad-lbl">How many bots</label><div class="seg" data-mx><button data-v="n" class="' + (max ? '' : 'on') + '">A number</button><button data-v="max" class="' + (max ? 'on' : '') + '">As many as possible</button></div><input class="inp" type="number" min="1" data-amt value="' + (j && j.count ? j.count : 100) + '" style="margin-top:10px' + (max ? ';display:none' : '') + '">' +
        (j ? '' : '<label class="ad-lbl">How long</label><div class="seg" data-md><button data-v="once" class="on">Once now</button><button data-v="keep">Keep following</button></div>') +
        '<div data-kp' + (j ? '' : ' hidden') + '><label class="ad-lbl">Keep going for</label><div class="seg" data-fv><button data-v="w" class="on">Weeks</button><button data-v="forever">Forever</button></div><input class="inp" type="number" min="1" max="52" data-wk value="4" style="margin-top:10px"></div>' +
        '<button class="btn block tap" data-ok style="margin-top:14px">' + (j ? 'Save' : 'Start') + '</button>' });
      var forever = false;
      $$('[data-mx] button', s.el).forEach(function (x) { x.onclick = function () { max = x.dataset.v === 'max'; $$('[data-mx] button', s.el).forEach(function (y) { y.classList.toggle('on', y === x); }); $('[data-amt]', s.el).style.display = max ? 'none' : ''; }; });
      $$('[data-md] button', s.el).forEach(function (x) { x.onclick = function () { mode = x.dataset.v; $$('[data-md] button', s.el).forEach(function (y) { y.classList.toggle('on', y === x); }); $('[data-kp]', s.el).hidden = mode !== 'keep'; }; });
      $$('[data-fv] button', s.el).forEach(function (x) { x.onclick = function () { forever = x.dataset.v === 'forever'; $$('[data-fv] button', s.el).forEach(function (y) { y.classList.toggle('on', y === x); }); $('[data-wk]', s.el).style.display = forever ? 'none' : ''; }; });
      $('[data-ok]', s.el).onclick = function () {
        var body = { name: $('[data-nm]', s.el).value.trim(), jid: $('[data-jid]', s.el).value.trim(), max: max, amount: parseInt($('[data-amt]', s.el).value, 10) };
        if (!body.jid) return KM.toast('Paste the channel id', 'er');
        if (mode === 'keep') { body.mode = 'keep'; if (forever) body.forever = true; else body.weeks = parseInt($('[data-wk]', s.el).value, 10) || 1; }
        s.close();
        securitySheet(function (dob, pin) {
          body.dob = dob; body.pin = pin;
          api(j ? '/api/admin/follow/' + j.id : '/api/admin/follow', { method: j ? 'PUT' : 'POST', body: body }).then(function (r) {
            if (!r.success) return KM.toast(r.error || 'Failed', 'er');
            KM.toast(j ? 'Saved' : 'Sent to ' + F(r.bots || 0) + ' bots on ' + (r.servers || 0) + ' server(s)' + (r.kept ? (r.forever ? ' · keeps going forever' : ' · keeps going ' + r.weeks + ' week(s)') : ''), 'ok'); load();
          });
        });
      };
    }
    load(); $('[data-rf]', scr).onclick = function () { KM.buzz(6); load(); };
    return { destroy: function () { alive = false; } };
  } });

  /* ════════════ Celebrate something ════════════ */
  KM.screen('a-celebrate', { mount: function (scr, editId) {
    var f = frame(scr, { bar: 'push', title: editId ? 'Edit celebration' : 'Celebrate', icon: 'gift', ia: '#ec4899', ib: '#be185d' }), b = f.body;
    if (guard(b)) return {};
    var gift = 'coins', aud = 'all', end = new Date(Date.now() + 7 * 864e5);
    var pad = function (n) { return ('0' + n).slice(-2); }, local = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
    b.innerHTML = '<div class="card"><label class="ad-lbl" style="margin-top:0">What are you celebrating?</label><input class="inp" data-t maxlength="80" placeholder="e.g. 20K followers on WhatsApp 🎉">' +
      '<label class="ad-lbl">Message</label><textarea class="inp" data-m maxlength="300" placeholder="A short thank-you" style="height:100px;padding-top:14px;resize:none"></textarea>' +
      '<label class="ad-lbl">Gift</label>' + dd('Gift', 'Coins', 'gift') +
      '<input class="inp" type="number" min="1" value="5" data-a style="margin-top:10px"><input class="inp" data-c placeholder="Redeem code to give out" style="margin-top:10px;display:none">' +
      '<label class="ad-lbl">Who can claim it</label><div class="seg" data-au><button class="on" data-v="all">Everyone</button><button data-v="new">New users</button><button data-v="existing">Existing users</button></div>' +
      '<label class="ad-lbl">Ends</label><input class="inp" type="datetime-local" data-e value="' + local(end) + '">' +
      '<button class="btn block tap" data-go style="margin-top:16px">🎉 Start the celebration</button></div>';
    var GIFTS = [['coins', 'Coins', 'Up to 100,000'], ['bot_space', 'Bot spaces', 'Up to 10'], ['premium', 'Premium days', 'Up to 3,650 days'], ['code', 'A redeem code', 'Everyone gets the same code']];
    $('[data-dd="gift"]', b).onclick = function () { pick('Gift', GIFTS.map(function (x) { return { v: x[0], l: x[1], s: x[2] }; }), gift, function (v) { gift = v; $('[data-dd="gift"] b', b).textContent = GIFTS.filter(function (x) { return x[0] === v; })[0][1]; $('[data-a]', b).style.display = gift === 'code' ? 'none' : ''; $('[data-c]', b).style.display = gift === 'code' ? '' : 'none'; }); };
    $$('[data-au] button', b).forEach(function (x) { x.onclick = function () { aud = x.dataset.v; $$('[data-au] button', b).forEach(function (y) { y.classList.toggle('on', y === x); }); }; });
    $('[data-go]', b).onclick = function () {
      var body = { title: $('[data-t]', b).value.trim(), message: $('[data-m]', b).value.trim(), giftType: gift, amount: parseInt($('[data-a]', b).value, 10), code: $('[data-c]', b).value.trim(), audience: aud, endsAt: new Date($('[data-e]', b).value).toISOString() };
      if (!body.title) return KM.toast('Write what you are celebrating', 'er');
      KM.confirm(editId ? { title: 'Save the changes?', text: 'People who already claimed keep what they got.', ok: 'Save' } : { title: 'Start this celebration?', text: 'Everyone it is for gets the pop-up and can claim the gift until it ends.', ok: 'Start' }).then(function (y) { if (y) api('/api/admin/celebrations' + (editId ? '/' + encodeURIComponent(editId) : ''), { method: editId ? 'PUT' : 'POST', body: body }).then(function (r) { if (r.success) { KM.toast(editId ? 'Saved' : 'Celebration started 🎉', 'ok'); KM.back(); } else KM.toast(r.error || 'Failed', 'er'); }); });
    };
    if (editId) {
      $('[data-go]', b).textContent = 'Save changes';
      api('/api/admin/celebrations').then(function (d) {
        var c = (d.celebrations || []).filter(function (x) { return x.id === editId; })[0]; if (!c) return KM.toast('That celebration was not found', 'er');
        $('[data-t]', b).value = c.title || ''; $('[data-m]', b).value = c.message || '';
        gift = c.giftType || 'coins'; var G = GIFTS.filter(function (x) { return x[0] === gift; })[0]; if (G) $('[data-dd="gift"] b', b).textContent = G[1];
        $('[data-a]', b).value = c.amount || 1; $('[data-c]', b).value = c.code || ''; $('[data-a]', b).style.display = gift === 'code' ? 'none' : ''; $('[data-c]', b).style.display = gift === 'code' ? '' : 'none';
        aud = c.audience || 'all'; $$('[data-au] button', b).forEach(function (y) { y.classList.toggle('on', y.dataset.v === aud); });
        if (c.endsAt) $('[data-e]', b).value = local(new Date(c.endsAt));
      });
    }
    return {};
  } });

  /* ════════════ Move bots ════════════ (between servers · premium bots to premium servers · servers to another server account) */
  function jobBox(el, url, fmt, cancelUrl) {
    var t = null, alive = true, force = 0;   // force: keep polling for a bit even while idle (after a just-started job) so progress shows live
    var tick = function () {
      api(url).then(function (d) {
        if (!alive) return; var j = d.job || {}, running = j.state === 'running' || j.running;
        el.innerHTML = fmt(j) + (running && cancelUrl ? '<button class="btn alt block tap" data-cx style="margin-top:10px">Stop after the current bot</button>' : '');
        var cx = $('[data-cx]', el); if (cx) cx.onclick = function () { api(cancelUrl, { method: 'POST', body: {} }).then(function () { KM.toast('Stopping…'); }); };
        if (running) { force = 0; t = setTimeout(tick, 2000); }
        else if (force > 0) { force--; t = setTimeout(tick, 1500); }   // waiting for a move we just started to begin / finish
      });
    };
    tick();
    var api2 = { stop: function () { alive = false; clearTimeout(t); }, wake: function () { force = 30; clearTimeout(t); tick(); } };   // wake(): poll now and keep checking ~45s so a fresh move shows immediately
    return api2;
  }
  var jobText = function (j) {
    if (!j || j.state === 'idle' || (!j.state && !j.running && !j.finishedAt)) return '<p class="note">No move has run yet.</p>';
    var running = j.state === 'running' || j.running, pct = j.total ? Math.round(((j.moved || 0) + (j.failed && j.failed.length != null ? j.failed.length : (j.failed || 0))) / j.total * 100) : 0;
    return '<div class="card"><div class="ad-ch-h"><b>' + (running ? '<span class="ad-led wa"></span> Moving…' : j.state === 'error' ? 'Stopped with an error' : j.state === 'cancelled' ? 'Stopped' : 'Finished') + '</b><span>' + F(j.moved || 0) + ' / ' + F(j.total || 0) + '</span></div><div class="pbar ad-pbar" style="margin-top:10px"><i style="width:' + pct + '%"></i></div>' +
      '<p class="note">' + (j.current ? 'Now: ' + esc(Array.isArray(j.current) ? j.current.join(', ') : j.current) + ' · ' : '') + F(j.moved || 0) + ' moved' + ((j.failed && (j.failed.length || j.failed)) ? ' · ' + (j.failed.length != null ? j.failed.length : j.failed) + ' failed' : '') + (j.kept ? ' · ' + j.kept + ' stayed' : '') + (j.error ? ' · ' + esc(j.error) : '') + '</p>' +
      ((j.notes || []).length ? '<p class="note">' + j.notes.slice(-4).map(esc).join('<br>') + '</p>' : '') + '</div>';
  };
  KM.screen('a-move', { mount: function (scr, arg) {
    var solo = arg === 'account';   // the server account Move page (menu, Server page): only the account move, no tabs
    var f = frame(scr, { bar: 'push', title: solo ? 'Server Account Move' : 'Move bots', icon: solo ? 'server' : 'arrow', ia: solo ? '#64748b' : '#7c3aed', ib: solo ? '#334155' : '#5b21b6' }), b = f.body, alive = true, stops = [];
    if (guard(b)) return {};
    var tab = solo ? 'account' : 'servers', list = [], from = '', to = 'auto', mode = 'excess', accts = [], acTo = null, picked = {};
    var mvFrom = 'all', mvFromKey = '', mvFromEmail = '', mvFromApps = null, mvToKey = '', mvToEmail = '', mvJb = null;   // Server account move: FROM / TO (an account number or a pasted key); mvJb: live progress poller
    var nm = function (s) { return 'Server ' + (s.serverNumber || '?'); };
    function paint() {
      stops.forEach(function (x) { x(); }); stops = [];
      b.innerHTML = (solo ? '' : '<div class="seg" data-tb><button data-v="servers">Between servers</button><button data-v="premium">Premium bots</button><button data-v="account">Server account</button></div>') + '<div data-body style="margin-top:' + (solo ? 4 : 14) + 'px"></div>';
      $$('[data-tb] button', b).forEach(function (x) { x.classList.toggle('on', x.dataset.v === tab); x.onclick = function () { tab = x.dataset.v; paint(); }; });
      var box = $('[data-body]', b);
      if (tab === 'servers') {
        var src = list.filter(function (s) { return s.appName === from; })[0], dst = list.filter(function (s) { return s.appName === to; })[0];
        box.innerHTML = '<p class="sub" style="margin:0 4px 12px">Moves bots off one server to servers with room. Bots keep their login and come back online by themselves.</p>' +
          dd('From', src ? nm(src) + ' · ' + (src.liveSessions == null ? '—' : src.liveSessions) + '/' + src.capacity : 'Choose a server', 'from') + dd('To', to === 'auto' ? 'Any server with room' : dst ? nm(dst) : 'Any server with room', 'to') +
          '<div class="seg" data-mo style="margin-top:12px"><button data-v="excess" class="' + (mode === 'excess' ? 'on' : '') + '">Only the extra bots</button><button data-v="all" class="' + (mode === 'all' ? 'on' : '') + '">All its bots</button></div>' +
          '<div class="ad-tools"><button class="btn alt tap" data-plan>Check first</button><button class="btn tap" data-go>' + ic('arrow') + ' Move</button></div><div data-pl></div><div class="sec"><h3>Progress</h3></div><div data-job></div>';
        $('[data-dd="from"]', box).onclick = function () { pick('Move bots from', list.map(function (s) { return { v: s.appName, l: nm(s), s: (s.liveSessions == null ? '—' : s.liveSessions) + ' / ' + s.capacity + ' bots' + (s.liveSessions > s.capacity ? ' · over its limit' : '') }; }), from, function (v) { from = v; paint(); }, true); };
        $('[data-dd="to"]', box).onclick = function () { pick('Move them to', [{ v: 'auto', l: 'Any server with room', s: 'The emptiest servers first' }].concat(list.filter(function (s) { return s.appName !== from; }).map(function (s) { return { v: s.appName, l: nm(s), s: (s.liveSessions == null ? '—' : s.liveSessions) + ' / ' + s.capacity + ' bots' }; })), to, function (v) { to = v; paint(); }, true); };
        $$('[data-mo] button', box).forEach(function (x) { x.onclick = function () { mode = x.dataset.v; paint(); }; });
        var q = function () { return 'from=' + encodeURIComponent(from) + '&to=' + encodeURIComponent(to) + '&mode=' + mode; };
        $('[data-plan]', box).onclick = function () { if (!from) return KM.toast('Choose the server to move from', 'er'); $('[data-pl]', box).innerHTML = skel(1, 70); api('/api/admin/servers/relocate/plan?' + q()).then(function (d) { $('[data-pl]', box).innerHTML = d.success ? '<div class="card"><p class="sub">' + F(d.live) + ' bots there (limit ' + d.limit + '). <b>' + F(d.willMove) + '</b> can move now' + (d.willKeep ? ', ' + d.willKeep + ' must stay (no room)' : '') + '. Room on ' + d.targets.length + ' server(s).' + (d.needUpdate && d.needUpdate.length ? ' Servers ' + d.needUpdate.join(', ') + ' need an Update before they can take bots.' : '') + '</p></div>' : '<div class="ad-alert er"><span class="ad-al-t">' + esc(d.error || 'Could not plan') + '</span></div>'; }); };
        $('[data-go]', box).onclick = function () { if (!from) return KM.toast('Choose the server to move from', 'er'); KM.confirm({ title: 'Move bots now?', text: 'A few at a time. Each bot is offline for a moment while it moves.', ok: 'Move' }).then(function (y) { if (y) api('/api/admin/servers/relocate', { method: 'POST', body: { from: from, to: [to], mode: mode } }).then(function (d) { if (d.success) { KM.toast('Moving ' + d.willMove + ' bot(s)', 'ok'); paint(); } else KM.toast(d.error || 'Failed', 'er'); }); }); };
        stops.push(jobBox($('[data-job]', box), '/api/admin/servers/relocate/status', jobText, '/api/admin/servers/relocate/cancel').stop);
      } else if (tab === 'premium') {
        box.innerHTML = '<p class="sub" style="margin:0 4px 12px">Moves every Premium bot that is on an ordinary server to a premium server.</p><div class="ad-tools"><button class="btn alt tap" data-plan>Check first</button><button class="btn tap" data-go>' + ic('crown') + ' Move Premium bots</button></div><div data-pl></div><div class="sec"><h3>Progress</h3></div><div data-job></div>';
        $('[data-plan]', box).onclick = function () { $('[data-pl]', box).innerHTML = skel(1, 70); api('/api/admin/servers/relocate-premium/plan').then(function (d) { $('[data-pl]', box).innerHTML = d.success ? '<div class="card"><p class="sub">' + F(d.premiumNumbers) + ' Premium bots · ' + F(d.alreadyThere) + ' already on premium servers · <b>' + F(d.willMove) + '</b> can move now' + (d.willStay ? ', ' + d.willStay + ' wait for room' : '') + '.</p></div>' : '<div class="ad-alert er"><span class="ad-al-t">' + esc(d.error || 'Could not plan') + '</span></div>'; }); };
        $('[data-go]', box).onclick = function () { api('/api/admin/servers/relocate-premium', { method: 'POST', body: {} }).then(function (d) { if (d.success) { KM.toast('Moving Premium bots', 'ok'); paint(); } else KM.toast(d.error || 'Failed', 'er'); }); };
        stops.push(jobBox($('[data-job]', box), '/api/admin/servers/relocate-premium/status', jobText, '/api/admin/servers/relocate-premium/cancel').stop);
      } else {
        // FROM: all accounts, one account, or any account by its API key — the list shows only that account's servers. TO: an account or a pasted key.
        var shown = list.filter(function (s) { return mvFrom === 'all' ? true : mvFrom === 'key' ? !!(mvFromApps && mvFromApps[s.appName]) : (s.herokuAcct || 1) === mvFrom; });
        var shownSet = {}; shown.forEach(function (s) { shownSet[s.appName] = 1; });
        Object.keys(picked).forEach(function (k) { if (!shownSet[k]) picked[k] = false; });   // a ticked server that is no longer shown is unticked
        var n = Object.keys(picked).filter(function (k) { return picked[k]; }).length;
        var acLabel = function (num) { var a = accts.filter(function (x) { return x.n === num; })[0]; return 'Account ' + num + (a && a.email ? ' · ' + a.email : ''); };
        var fromTxt = mvFrom === 'all' ? 'All accounts' : mvFrom === 'key' ? 'API key · ' + (mvFromEmail || '…') : acLabel(mvFrom);
        var toTxt = mvToKey ? 'API key · ' + (mvToEmail || '…') : acTo ? acLabel(acTo) : 'Choose an account';
        var allTicked = shown.length && shown.every(function (s) { return picked[s.appName]; });
        box.innerHTML = '<p class="sub" style="margin:0 4px 12px">Moves whole servers (with their bots) to another server account. Pick where they are now, where they go, then tick the servers.</p>' +
          dd('Move from', fromTxt, 'from') + dd('Move to', toTxt, 'to') +
          '<div class="ad-tools"><button class="btn alt sm tap" data-all>' + (allTicked ? 'Untick all' : 'Tick all (' + shown.length + ')') + '</button><button class="btn sm tap" data-go>' + ic('arrow') + ' Move ' + n + ' server' + (n === 1 ? '' : 's') + '</button></div>' +
          (shown.length ? '<div class="ad-xlist">' + shown.map(function (s) { return '<div class="ad-x' + (picked[s.appName] ? ' picked' : '') + '" data-k="' + esc(s.appName) + '"><button class="ad-xh tap" data-tg><span class="ad-cb">' + ic('check') + '</span><span class="ad-xt"><b>' + nm(s) + (s.premiumOnly ? ' <span class="ad-mini gold">premium</span>' : '') + '</b><small>Account ' + (s.herokuAcct || 1) + ' · ' + F(s.liveSessions || 0) + ' bots</small></span></button></div>'; }).join('') + '</div>'
            : '<div class="empty"><b>No servers here</b><p>' + (mvFrom === 'key' ? 'None of the site\'s servers are on that server account.' : 'This account has no servers.') + '</p></div>') +
          '<div data-job style="margin-top:12px"></div>';
        var keySheet = function (title, cb) {
          var sh = KM.sheet({ title: title, html: '<p class="sub" style="margin-bottom:12px">Paste the Server API key. It is only used for this move and is never saved.</p><input class="inp" data-k placeholder="Server API key" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn block tap" data-v style="margin-top:10px">Check the key</button><div data-out></div>' });
          $('[data-v]', sh.el).onclick = function () { var k = $('[data-k]', sh.el).value.trim(); if (!k) return KM.toast('Paste the API key first', 'er'); $('[data-out]', sh.el).innerHTML = skel(1, 40); cb(k, sh); };
        };
        var acctItems = function (withLock) { return accts.map(function (a) { return { v: String(a.n), l: 'Account ' + a.n, s: (a.email || 'key not answering') + ' · ' + a.servers + ' servers' + (withLock && a.locked ? ' · locked' : '') }; }); };
        $('[data-dd="from"]', box).onclick = function () {
          pick('Move from', [{ v: 'all', l: 'All accounts', s: F(list.length) + ' servers' }].concat(acctItems(false)).concat([{ v: 'key', l: 'Use an API key', s: 'Any server account, by its key' }]),
            mvFrom === 'all' || mvFrom === 'key' ? mvFrom : String(mvFrom), function (v) {
              if (v === 'key') return keySheet('Move from — API key', function (k, sh) {
                api('/api/admin/servers/move-account/from-key', { method: 'POST', body: { key: k } }).then(function (d) {
                  if (!d.success) { $('[data-out]', sh.el).innerHTML = '<p class="note er">' + esc(d.error || 'Invalid key') + '</p>'; return; }
                  mvFrom = 'key'; mvFromKey = k; mvFromEmail = d.email; mvFromApps = {}; (d.appNames || []).forEach(function (a) { mvFromApps[a] = 1; });
                  sh.close(); KM.toast(d.email + ': ' + (d.appNames || []).length + ' of the site\'s servers are on it', 'ok'); paint();
                });
              });
              mvFrom = v === 'all' ? 'all' : +v; mvFromKey = ''; mvFromEmail = ''; mvFromApps = null; paint();
            });
        };
        $('[data-dd="to"]', box).onclick = function () {
          pick('Move to', acctItems(true).concat([{ v: 'key', l: 'Use an API key', s: 'Any server account, by its key' }]),
            mvToKey ? 'key' : String(acTo || ''), function (v) {
              if (v === 'key') return keySheet('Move to — API key', function (k, sh) {
                api('/api/admin/migrate/verify-key', { method: 'POST', body: { newApiKey: k } }).then(function (d) {
                  if (!d.success) { $('[data-out]', sh.el).innerHTML = '<p class="note er">' + esc(d.error || 'Invalid key') + '</p>'; return; }
                  mvToKey = k; mvToEmail = d.email; acTo = null; sh.close(); KM.toast('Moving to ' + d.email, 'ok'); paint();
                });
              });
              acTo = +v; mvToKey = ''; mvToEmail = ''; paint();
            });
        };
        $$('[data-tg]', box).forEach(function (h) { h.onclick = function () { var k = h.parentNode.dataset.k; picked[k] = !picked[k]; paint(); }; });
        $('[data-all]', box).onclick = function () { shown.forEach(function (s) { picked[s.appName] = !allTicked; }); paint(); };
        $('[data-go]', box).onclick = function () {
          var names = Object.keys(picked).filter(function (k) { return picked[k]; });
          if (!acTo && !mvToKey) return KM.toast('Choose where to move them', 'er');
          if (!names.length) return KM.toast('Tick some servers', 'er');
          var where = mvToKey ? mvToEmail : 'account ' + acTo;
          var known = !!acTo || accts.some(function (a) { return a.email && mvToEmail && a.email.toLowerCase() === mvToEmail.toLowerCase(); });
          KM.confirm({ title: 'Move ' + names.length + ' server' + (names.length === 1 ? '' : 's') + ' to ' + where + '?', text: 'Each server is handed over on the server host. Its bots keep running, no restart.' + (known ? '' : ' That key is not one of the site\'s accounts: after the move the site can no longer update these servers until you add that key to the site.'), ok: 'Move', danger: !known }).then(function (y) {
            if (!y) return;
            var body = { appNames: names };
            if (mvFrom === 'key') body.fromKey = mvFromKey; else if (mvFrom !== 'all') body.fromAcct = mvFrom;
            if (mvToKey) body.toKey = mvToKey; else body.toAcct = acTo;
            api('/api/admin/servers/move-account', { method: 'POST', body: body, timeout: 60000 }).then(function (d) { if (d.success) { KM.toast('Moving ' + d.total + ' server' + (d.total === 1 ? '' : 's') + '…', 'ok'); picked = {}; paint(); if (mvJb) mvJb.wake(); } else KM.toast(d.error || 'Failed', 'er'); });
          });
        };
        mvJb = jobBox($('[data-job]', box), '/api/admin/servers/move-account/status', function (j) { return jobText({ running: j.running, total: j.total, moved: j.moved, failed: j.failed, current: j.current, finishedAt: j.finishedAt, state: j.running ? 'running' : (j.finishedAt ? 'done' : '') }); });
        stops.push(mvJb.stop);
      }
    }
    b.innerHTML = skel(3, 60);
    api('/api/admin/servers/list').then(function (d) { if (!alive) return; list = (d.servers || []).filter(function (s) { return s.status === 'active' && s.appName; }).sort(function (a, c) { return (c.liveSessions - c.capacity) - (a.liveSessions - a.capacity); }); accts = d.herokuAccounts || []; var over = list.filter(function (s) { return s.liveSessions > s.capacity; })[0]; if (over) from = over.appName; paint(); });
    return { destroy: function () { alive = false; stops.forEach(function (x) { x(); }); } };
  } });


  /* ════════════ Manage Accounts: EVERY app of a server account (the fleet, the site, the API, other projects), moved to another account ════════════ */
  KM.screen('a-accounts', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Manage Accounts', icon: 'server', ia: '#0ea5e9', ib: '#0369a1' }), b = f.body, alive = true, stops = [];
    if (guard(b)) return {};
    var accts = [], from = null, to = null, apps = null, picked = {}, loading = false, q = '', kind = 'all', moveJb = null;   /* from / to: { n } (a saved account) or { key, email } (a pasted API key, never saved); kind: which apps to show/move; moveJb: the live progress poller */
    var lbl = function (x) { if (!x) return 'Choose an account'; if (x.key) return 'API key · ' + (x.email || '…'); var a = accts.filter(function (y) { return y.acct === x.n; })[0]; return 'Account ' + x.n + (a && a.email ? ' · ' + a.email : ''); };
    var side = function (x, w) { var o = {}; if (x.key) o[w + 'Key'] = x.key; else o[w + 'Acct'] = x.n; return o; };
    function items(withKey) { return accts.map(function (a) { return { v: String(a.acct), l: 'Account ' + a.acct, s: (a.email || 'key not answering') + (a.keyWorks === false ? ' · key not working' : '') + (a.realApps != null ? ' · ' + a.realApps + ' app' + (a.realApps === 1 ? '' : 's') : '') + (a.daysLeft != null ? ' · ' + (a.daysLeft <= 0 ? '⏰ expired' : Math.ceil(a.daysLeft) + 'd left') : '') }; }).concat(withKey ? [{ v: 'key', l: 'Use an API key', s: 'Any account, by its key (not saved)' }] : []); }
    function keySheet(title, cb) {
      var sh = KM.sheet({ title: title, html: '<p class="sub" style="margin-bottom:12px">Paste the account\'s API key. It is only used for this and is never saved.</p><input class="inp" data-k placeholder="API key" autocomplete="off" autocapitalize="off" spellcheck="false"><div data-out></div><button class="btn block tap" data-v style="margin-top:12px">Check key</button>' });
      $('[data-v]', sh.el).onclick = function () { var k = $('[data-k]', sh.el).value.trim(); if (!k) return KM.toast('Paste the API key first', 'er'); $('[data-out]', sh.el).innerHTML = skel(1, 40); cb(k, sh); };
    }
    function loadApps() {
      if (!from) return; loading = true; apps = null; picked = {}; paint();
      api('/api/admin/accounts/apps', { method: 'POST', body: side(from, 'from'), timeout: 40000 }).then(function (d) {
        if (!alive) return; loading = false;
        if (!d.success) { KM.toast(d.error || 'Could not read that account', 'er'); apps = []; } else { apps = d.apps || []; if (from.key) from.email = d.email; else { var a = accts.filter(function (y) { return y.acct === from.n; })[0]; if (a && !a.email) a.email = d.email; } }
        paint();
      });
    }
    function paint() {
      stops.forEach(function (x) { x(); }); stops = [];
      var kindOk = function (a) { return kind === 'all' ? true : kind === 'admin' ? a.adminOnly : kind === 'premium' ? a.premiumOnly : kind === 'fleet' ? a.fleet : kind === 'other' ? !a.fleet : true; };
      var shown = (apps || []).filter(function (a) { return kindOk(a) && (!q || a.name.toLowerCase().indexOf(q) >= 0); });
      var n = Object.keys(picked).filter(function (k) { return picked[k]; }).length, allT = shown.length && shown.every(function (a) { return picked[a.name]; });
      var KINDS = [['all', 'All'], ['fleet', 'Bot fleet'], ['admin', 'Admin'], ['premium', 'Premium'], ['other', 'Other apps']];
      var cnt = function (k) { return (apps || []).filter(function (a) { return k === 'all' ? true : k === 'admin' ? a.adminOnly : k === 'premium' ? a.premiumOnly : k === 'fleet' ? a.fleet : !a.fleet; }).length; };
      b.innerHTML = '<p class="sub" style="margin:0 4px 12px">Pick an account (or paste its API key) to see <b>every</b> app in it, then tick the ones to move and choose where they go. Handy to bring all your projects under one account.</p>' +
        dd('Apps of', lbl(from), 'from') + dd('Move to', lbl(to), 'to') +
        (loading ? skel(4, 58) : apps ? ('<div class="ad-chips" style="display:flex;gap:6px;overflow-x:auto;margin:0 0 10px;padding-bottom:2px">' + KINDS.map(function (kp) { return '<button class="btn alt sm tap' + (kind === kp[0] ? ' on' : '') + '" data-kind="' + kp[0] + '" style="white-space:nowrap' + (kind === kp[0] ? ';background:var(--p);color:#fff' : '') + '">' + kp[1] + ' (' + cnt(kp[0]) + ')</button>'; }).join('') + '</div>' +
          '<div class="ad-tools"><input class="inp" data-q placeholder="Search apps…" value="' + esc(q) + '" style="flex:1"><button class="btn alt sm tap" data-all>' + (allT ? 'Untick all' : 'Tick all' + (kind !== 'all' ? ' shown' : '')) + '</button></div>' +
          '<div class="ad-tools"><button class="btn tap" data-go' + (n ? '' : ' disabled') + '>' + ic('arrow') + ' Move ' + n + ' app' + (n === 1 ? '' : 's') + (kind !== 'all' && n ? ' (' + kind + ')' : '') + '</button></div>' +
          (shown.length ? '<div class="ad-xlist">' + shown.map(function (a) {
            var badge = a.adminOnly ? '<em style="font-style:normal;color:#38bdf8;font-size:.72rem;font-weight:700">· 🛡️ admin</em>'
              : a.premiumOnly ? '<em style="font-style:normal;color:#fbbf24;font-size:.72rem;font-weight:700">· 👑 premium</em>'
              : a.fleet ? '<em style="font-style:normal;color:#a78bfa;font-size:.72rem;font-weight:700">· bot fleet</em>'
              : '<em style="font-style:normal;color:#94a3b8;font-size:.72rem;font-weight:700">· other app</em>';
            return '<button class="ad-tick tap' + (picked[a.name] ? ' on' : '') + '" data-a="' + esc(a.name) + '"><span class="ad-cb">' + ic('check') + '</span><span class="ad-xt"><b>' + esc(a.name) + ' ' + badge + '</b><small>' + esc([a.serverNumber ? 'Server ' + a.serverNumber : '', a.region, a.createdAt ? 'created ' + KM.date(a.createdAt) : ''].filter(Boolean).join(' · ')) + '</small></span></button>'; }).join('') + '</div>'
            : '<div class="empty"><b>No apps</b><p>' + (q ? 'Nothing matches your search.' : 'This account has no apps.') + '</p></div>')) : '<div class="note" style="margin-top:14px">Choose an account above to see its apps.</div>') +
        '<div data-job style="margin-top:12px"></div>';
      $('[data-dd="from"]', b).onclick = function () {
        pick('Apps of', items(true), from ? (from.key ? 'key' : String(from.n)) : '', function (v) {
          if (v === 'key') return keySheet('Apps of — API key', function (k, sh) { from = { key: k }; sh.close(); loadApps(); });
          from = { n: +v }; loadApps();
        });
      };
      $('[data-dd="to"]', b).onclick = function () {
        pick('Move to', items(true), to ? (to.key ? 'key' : String(to.n)) : '', function (v) {
          if (v === 'key') return keySheet('Move to — API key', function (k, sh) {
            api('/api/admin/migrate/verify-key', { method: 'POST', body: { newApiKey: k } }).then(function (d) {
              if (!d.success) { $('[data-out]', sh.el).innerHTML = '<p class="note er">' + esc(d.error || 'Invalid key') + '</p>'; return; }
              to = { key: k, email: d.email }; sh.close(); paint();
            });
          });
          to = { n: +v }; paint();
        });
      };
      var qi = $('[data-q]', b); if (qi) qi.oninput = function () { q = qi.value.trim().toLowerCase(); var pos = qi.selectionStart; paint(); var z = $('[data-q]', b); z.focus(); try { z.setSelectionRange(pos, pos); } catch (e) {} };
      $$('[data-kind]', b).forEach(function (x) { x.onclick = function () { kind = x.dataset.kind; paint(); }; });
      $$('[data-a]', b).forEach(function (x) { x.onclick = function () { picked[x.dataset.a] = !picked[x.dataset.a]; paint(); }; });
      var al = $('[data-all]', b); if (al) al.onclick = function () { shown.forEach(function (a) { picked[a.name] = !allT; }); paint(); };
      var go = $('[data-go]', b); if (go) go.onclick = function () {
        var names = Object.keys(picked).filter(function (k) { return picked[k]; });
        if (!to) return KM.toast('Choose where to move them', 'er'); if (!names.length) return KM.toast('Tick some apps', 'er');
        KM.confirm({ title: 'Move ' + names.length + ' app' + (names.length === 1 ? '' : 's') + ' to ' + lbl(to) + '?', text: 'Each app is handed over to the other account. It keeps running with no restart.' + (to.key ? ' It goes to an account the site does not manage, so the site can no longer update bot servers that go there.' : '') }).then(function (y) {
          if (!y) return;
          var body = Object.assign({ appNames: names }, side(from, 'from'), side(to, 'to'));
          go.disabled = true; go.classList.add('busy');
          api('/api/admin/accounts/move', { method: 'POST', body: body, timeout: 60000 }).then(function (d) {
            if (d.success) { KM.toast('Moving ' + d.total + ' app' + (d.total === 1 ? '' : 's') + '…', 'ok'); picked = {}; paint(); if (moveJb) moveJb.wake(); }   // show live progress at once
            else { go.disabled = false; go.classList.remove('busy'); KM.toast(d.error || 'Could not start', 'er'); }
          }).catch(function () { go.disabled = false; go.classList.remove('busy'); KM.toast('Network error', 'er'); });
        });
      };
      moveJb = jobBox($('[data-job]', b), '/api/admin/servers/move-account/status', function (j) { return jobText({ running: j.running, total: j.total, moved: j.moved, failed: j.failed, current: j.current, finishedAt: j.finishedAt, state: j.running ? 'running' : (j.finishedAt ? 'done' : '') }); });
      stops.push(moveJb.stop);
    }
    paint();
    api('/api/admin/heroku').then(function (d) { if (!alive) return; accts = d.accounts || []; });
    return { destroy: function () { alive = false; stops.forEach(function (x) { x(); }); } };
  } });

  /* ════════════ shared: date-of-birth check, and "type the name to confirm" ════════════ */
  function dobSheet(title, html, okText, cb) {
    var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], y0 = new Date().getFullYear() - 10, yrs = '', days = '';
    for (var y = y0; y >= 1940; y--) yrs += '<option value="' + y + '">' + y + '</option>'; for (var d = 1; d <= 31; d++) days += '<option value="' + d + '">' + d + '</option>';
    var s = KM.sheet({ title: title, html: '<div class="ad-plan">' + html + '</div><p class="sub" style="margin:12px 0 8px">Your date of birth to confirm. A wrong answer cancels everything.</p><div class="ad-dob"><select class="inp" data-d><option value="">Day</option>' + days + '</select><select class="inp" data-m><option value="">Month</option>' + MON.map(function (m, i) { return '<option value="' + (i + 1) + '">' + m + '</option>'; }).join('') + '</select><select class="inp" data-y><option value="">Year</option>' + yrs + '</select></div><button class="btn danger block tap" data-ok style="margin-top:14px">' + esc(okText) + '</button>' });
    $('[data-ok]', s.el).onclick = function () { var v = { y: $('[data-y]', s.el).value, m: $('[data-m]', s.el).value, d: $('[data-d]', s.el).value }; if (!v.y || !v.m || !v.d) return KM.toast('Pick the day, month and year', 'er'); s.close(); cb(v); };
  }
  function typeSheet(title, text, phrase, okText, cb) {
    var s = KM.sheet({ title: title, html: '<p class="sub" style="margin-bottom:12px">' + text + '</p><p class="note" style="margin:0 2px 8px">Type <b>' + esc(phrase) + '</b> exactly:</p><input class="inp" data-t autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn danger block tap" data-ok style="margin-top:12px">' + esc(okText) + '</button>' });
    $('[data-ok]', s.el).onclick = function () { var t = $('[data-t]', s.el).value; if (t !== phrase) return KM.toast('It does not match. Nothing was done.', 'er'); s.close(); cb(t); };
  }
  var MB1 = function (b) { return b == null ? '?' : (b / 1048576).toFixed(1) + ' MB'; };
  var line = function (l, r, tone) { return '<div class="ad-ln"><span>' + l + '</span><b' + (tone ? ' class="' + tone + '"' : '') + '>' + r + '</b></div>'; };

  /* ════════════ Sessions: every bot and its server ════════════ */
  KM.screen('a-sessions', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Sessions', icon: 'robot', ia: '#0ea5e9', ib: '#0369a1', acts: '<button class="ibtn tap" data-rf aria-label="Refresh">' + ic('refresh') + '</button>' }), b = f.body, alive = true;
    if (guard(b)) return {};
    var all = [], q = '', srv = 'all', sortBy = 'server';
    var SS = [['server', 'Server number'], ['number', 'Phone number'], ['user', 'Account name']];
    function paint() {
      var servers = {}; all.forEach(function (s) { var k = String(s.serverIndex || '?'); servers[k] = (servers[k] || 0) + 1; });
      var L = all.filter(function (s) { return (srv === 'all' || String(s.serverIndex || '?') === srv) && (!q || String(s.phoneNumber || '').indexOf(q) >= 0 || String(s.username || '').toLowerCase().indexOf(q) >= 0); });
      L.sort(function (a, c) { return sortBy === 'number' ? String(a.phoneNumber).localeCompare(String(c.phoneNumber)) : sortBy === 'user' ? String(a.username || '~').localeCompare(String(c.username || '~')) : (a.serverIndex || 1e6) - (c.serverIndex || 1e6); });
      $('[data-dd="srv"] b', b).textContent = srv === 'all' ? 'All servers' : 'Server ' + srv;
      $('[data-cnt]', b).textContent = F(L.length) + ' of ' + F(all.length) + ' bots';
      var box = $('[data-ls]', b), shown = L.slice(0, 300);
      box.innerHTML = shown.length ? shown.map(function (s) { return '<div class="ad-srow" data-p="' + esc(s.phoneNumber) + '"><span class="ad-av sm" style="background:#0ea5e9">' + ic('robot') + '</span><span class="ad-xt"><b>+' + esc(s.phoneNumber || 'hidden') + '</b><small>Server ' + esc(s.serverIndex || '?') + (s.username ? ' · @' + esc(s.username) : '') + '</small></span><button class="ibtn tap er" data-del aria-label="Delete">' + ic('trash') + '</button></div>'; }).join('') + (L.length > 300 ? '<p class="note" style="text-align:center">Showing 300 of ' + F(L.length) + '. Search to find one.</p>' : '') : '<div class="empty"><b>No bots found</b></div>';
      $$('[data-del]', box).forEach(function (x) { x.onclick = function () {
        var row = x.closest('[data-p]'), p = row.dataset.p;
        KM.confirm({ title: 'Delete +' + p + '?', text: 'The bot is logged out and removed from every server. Its owner has to pair it again.', ok: 'Delete', danger: true }).then(function (y) { if (!y) return;
          KM.api('/session/' + encodeURIComponent(p), { method: 'DELETE', headers: { 'X-Force-Delete': 'true' }, timeout: 25000 }).then(function (r) { var d = r.d || {}; if (d.success === false) return KM.toast(d.error || 'Failed', 'er'); KM.toast('Deleted +' + p, 'ok'); all = all.filter(function (s) { return s.phoneNumber !== p; }); row.style.transition = 'opacity .3s'; row.style.opacity = 0; setTimeout(paint, 300); });
        });
      }; });
      $('[data-dd="srv"]', b).onclick = function () { pick('Server', [{ v: 'all', l: 'All servers', s: F(all.length) + ' bots' }].concat(Object.keys(servers).sort(function (a, c) { return (+a || 1e6) - (+c || 1e6); }).map(function (k) { return { v: k, l: 'Server ' + k, s: servers[k] + ' bot' + (servers[k] === 1 ? '' : 's') }; })), srv, function (v) { srv = v; paint(); }, true); };
      $('[data-dd="sort"]', b).onclick = function () { pick('Sort by', SS.map(function (x) { return { v: x[0], l: x[1] }; }), sortBy, function (v) { sortBy = v; $('[data-dd="sort"] b', b).textContent = SS.filter(function (x) { return x[0] === v; })[0][1]; paint(); }); };
    }
    function load() {
      b.innerHTML = '<div class="ad-search"><span>' + ic('search') + '</span><input class="inp" data-q placeholder="Search a number or username" inputmode="search" autocomplete="off" value="' + esc(q) + '"></div><div class="ad-ddrow two">' + dd('Server', 'All servers', 'srv') + dd('Sort by', SS.filter(function (x) { return x[0] === sortBy; })[0][1], 'sort') + '</div><div class="ad-count" data-cnt>Loading…</div><div data-ls>' + skel(8, 58) + '</div>';
      var tq = null; $('[data-q]', b).oninput = function (e) { clearTimeout(tq); tq = setTimeout(function () { q = e.target.value.trim().toLowerCase(); paint(); }, 200); };
      KM.api('/sessions', { timeout: 45000 }).then(function (r) { if (!alive) return; var d = r.d || {}; if (!r.ok || d.success === false) { $('[data-ls]', b).innerHTML = '<div class="empty"><b>Could not load</b><p>' + esc(d.error || 'Try again') + '</p></div>'; return; } all = d.sessions || []; paint(); });
    }
    load(); $('[data-rf]', scr).onclick = function () { KM.buzz(6); load(); };
    return { destroy: function () { alive = false; } };
  } });

  /* ════════════ Database tools ════════════ */
  KM.screen('a-dbtools', { mount: function (scr, arg) {
    var f = frame(scr, { bar: 'push', title: 'Database tools', icon: 'doc', ia: '#14b8a6', ib: '#0f766e' }), b = f.body, alive = true, timers = {};
    if (guard(b)) return {};
    var rows = [], sess = [];
    var later = function (k, fn, ms) { clearTimeout(timers[k]); if (alive) timers[k] = setTimeout(fn, ms); };
    var SECS = [
      ['move', 'Move bots to another database', 'arrow', '#14b8a6', 'Copy bot backups from one sessions database to another'],
      ['home', "Bots into their server's home database", 'server', '#0ea5e9', 'Each server keeps its bots in one database'],
      ['offmain', 'Bot servers off the main database', 'server', '#8b5cf6', 'Switch: bot servers stop using the main database'],
      ['audit', 'Check every bot is saved', 'shield', '#22c55e', 'Finds running bots saved nowhere and saves them'],
      ['unused', 'Unused backups', 'trash', '#f59e0b', 'Backups of servers that are gone'],
      ['dups', 'Duplicate backups', 'copy', '#f97316', 'The same number saved more than once: keep the newest'],
      ['dead', 'Dead servers', 'warn', '#ef4444', 'Server app gone or not answering: clear them out'],
      ['reset', 'Reset databases', 'refresh', '#ef4444', 'Wipe the bots saved in chosen databases'],
      ['inside', 'Look inside a database', 'search', '#8b5cf6', 'Collections, what backups are made of, unused databases'],
      ['chat', 'Chat database', 'chat', '#22c55e', 'Where the community chat is saved'],
      ['mem', "Servers' memory", 'bolt', '#f97316', 'RAM of the site and each bot server, and why bots disappear'],
      ['migrate', 'Copy the main database to a new cluster', 'download', '#64748b', 'Advanced: copies everything, changes nothing here']
    ];
    b.innerHTML = '<p class="sub" style="margin:4px 4px 12px">Tap a tool to open it. Nothing runs until you press its button.</p><div class="ad-xlist">' + SECS.map(function (s) { return '<div class="ad-x" data-sec="' + s[0] + '"><button class="ad-xh tap" data-tg><span class="ad-av sm" style="background:' + s[3] + '">' + ic(s[2]) + '</span><span class="ad-xt"><b>' + esc(s[1]) + '</b><small>' + esc(s[4]) + '</small></span><span class="ad-xc">' + ic('chevD') + '</span></button><div class="ad-xb" data-in></div></div>'; }).join('') + '</div>';
    var opened = {};
    $$('[data-tg]', b).forEach(function (h) { h.onclick = function () { var x = h.parentNode, k = x.dataset.sec; x.classList.toggle('open'); KM.buzz(4); if (x.classList.contains('open') && !opened[k]) { opened[k] = 1; ready.then(function () { OPEN[k]($('[data-in]', x)); }); } }; });
    var ready = api('/api/admin/db/all').then(function (d) { rows = d.rows || []; sess = rows.filter(function (r) { return r.kind === 'sessions'; }); });
    if (arg) setTimeout(function () { var x = $('[data-sec="' + arg + '"]', b); var h = x && $('[data-tg]', x); if (h) h.click(); }, 60);   // opened from Database details: straight on that tool
    var err = function (box, d) { box.innerHTML = '<div class="ad-alert er" style="margin-top:0"><span class="ad-al-t">' + esc((d && d.error) || 'Failed') + '</span></div>'; };

    var mvState = function (j, pending) {
      var h = j.state === 'running' ? '<span class="ad-led wa"></span> ' + (j.cancel ? 'Stopping… ' : 'Moving… ') + '<b>' + F(j.copied || 0) + '</b> of ' + F(j.wanted || 0) + ' copied'
        : j.state === 'done' ? '✓ Copied <b>' + F(j.copied || 0) + '</b>' + (j.skipped ? ' · ' + j.skipped + ' already moving' : '') + (j.failed ? ' · ' + j.failed + ' failed' : '')
        : j.state === 'cancelled' ? 'Stopped. ' + F(j.copied || 0) + ' already copied stay moved.' : j.state === 'error' ? esc(j.error || 'Stopped') : '';
      return (h ? '<p class="note" style="margin:10px 2px 0">' + h + '</p>' : '') + (pending ? '<p class="note" style="margin:6px 2px 0">' + F(pending) + ' waiting for their bot to switch over. Old copies are cleaned by themselves every 10 minutes.</p>' : '');
    };
    function moveStatus(box) {
      api('/api/admin/db/move/status').then(function (d) {
        var st = $('[data-st]', box); if (!st) return; var j = d.job || {};
        st.innerHTML = mvState(j, d.pending) + (j.state === 'running' && !j.cancel ? '<button class="btn alt sm tap" data-cx style="margin-top:8px">Stop</button>' : '');
        var cx = $('[data-cx]', st); if (cx) cx.onclick = function () { KM.confirm({ title: 'Stop the move?', text: 'Bots already copied stay moved.', ok: 'Stop' }).then(function (y) { if (y) api('/api/admin/db/move/cancel', { method: 'POST', body: {} }).then(function () { moveStatus(box); }); }); };
        if (j.state === 'running') later('mv' + box.parentNode.dataset.sec, function () { moveStatus(box); }, 3000);
      });
    }
    var OPEN = {
      move: function (box) {
        if (sess.length < 2) { box.innerHTML = '<p class="note">You need at least two sessions databases to move bots between them.</p>'; return; }
        var from = sess[0].key, to = sess[1].key, lab = function (k) { var r = sess.filter(function (x) { return x.key === k; })[0]; return r ? r.label + ' · ' + MB1(r.usedBytes) : k; };
        var draw = function () {
          box.innerHTML = dd('From', lab(from), 'from') + dd('To', lab(to), 'to') + '<label class="ad-lbl">How many bots (1–2000)</label><input class="inp" type="number" min="1" max="2000" value="100" data-n>' +
            '<div class="ad-tools"><button class="btn alt sm tap" data-plan>Check first</button><button class="btn sm tap" data-go>' + ic('arrow') + ' Move</button></div><button class="btn alt sm block tap" data-fin style="margin-top:8px">' + ic('trash') + ' Clean up old copies now</button><div data-pl></div><div data-st></div>';
          var opts = function (cur, cb) { pick('Choose a database', sess.map(function (r) { return { v: r.key, l: r.label, s: MB1(r.usedBytes) + ' used · ' + (r.bots == null ? '?' : F(r.bots)) + ' bots' }; }), cur, cb); };
          $('[data-dd="from"]', box).onclick = function () { opts(from, function (v) { from = v; draw(); }); };
          $('[data-dd="to"]', box).onclick = function () { opts(to, function (v) { to = v; draw(); }); };
          $('[data-plan]', box).onclick = function () { if (from === to) return KM.toast('Choose two different databases', 'er'); var pl = $('[data-pl]', box); pl.innerHTML = skel(1, 60); api('/api/admin/db/move/plan?from=' + encodeURIComponent(from) + '&to=' + encodeURIComponent(to)).then(function (d) { if (!d.success) return err(pl, d); pl.innerHTML = '<div class="ad-plan" style="margin-top:10px">' + line('Can move now', F(d.movable) + ' <small>(on ' + d.updatedServers + ' updated servers)</small>', 'ok') + line("Can't move yet", F(d.stuck) + ' <small>(' + d.oldServers + ' servers need an Update)</small>', d.stuck ? 'wa' : '') + (d.pending ? line('Waiting to switch over', F(d.pending)) : '') + '</div>'; }); };
          $('[data-go]', box).onclick = function () { var n = +$('[data-n]', box).value; if (from === to) return KM.toast('Choose two different databases', 'er'); if (!(n >= 1 && n <= 2000)) return KM.toast('Choose 1 to 2000 bots', 'er');
            KM.confirm({ title: 'Move up to ' + n + ' bots?', text: 'Their backups are copied to ' + lab(to) + '. The old copy is removed only after the bot switches over.', ok: 'Move' }).then(function (y) { if (y) api('/api/admin/db/move', { method: 'POST', body: { from: from, to: to, count: n } }).then(function (d) { if (!d.success) return KM.toast(d.error || 'Failed', 'er'); KM.toast('Move started', 'ok'); moveStatus(box); }); }); };
          $('[data-fin]', box).onclick = function () { api('/api/admin/db/move/finish', { method: 'POST', body: {} }).then(function (d) { if (!d.success) return KM.toast(d.error || 'Failed', 'er'); KM.toast('Cleaned ' + F(d.cleaned) + ' · ' + F(d.waiting) + ' still waiting' + (d.gaveUp ? ' · ' + d.gaveUp + ' gave up' : ''), 'ok'); moveStatus(box); }); };
          moveStatus(box);
        };
        draw();
      },
      home: function (box) {
        box.innerHTML = '<p class="note" style="margin-top:0">Every server has one home database. This moves bots that are saved somewhere else into it.</p><button class="btn alt sm block tap" data-plan>Check</button><div data-pl></div><label class="ad-lbl">How many bots (1–2000)</label><input class="inp" type="number" min="1" max="2000" value="200" data-n><button class="btn sm block tap" data-go style="margin-top:10px">' + ic('arrow') + ' Move</button><div data-st></div>';
        $('[data-plan]', box).onclick = function () { var pl = $('[data-pl]', box); pl.innerHTML = skel(1, 80); api('/api/admin/db/home/plan').then(function (d) { if (!d.success) return err(pl, d); pl.innerHTML = '<div class="ad-plan" style="margin-top:10px">' + (d.rows || []).map(function (r) { return line(esc(r.label), r.servers + ' servers · ' + F(r.botsHere) + ' bots' + (r.outside ? ' · <span class="wa">' + r.outside + ' elsewhere</span>' : '')); }).join('') + line('To move', F(d.outside) + ' <small>(' + F(d.movable) + ' can move now' + (d.oldServers ? ', ' + d.oldServers + ' servers need an Update' : '') + ')</small>') + (d.pending ? line('Waiting to switch over', F(d.pending)) : '') + '</div>'; }); };
        $('[data-go]', box).onclick = function () { var n = +$('[data-n]', box).value; if (!(n >= 1 && n <= 2000)) return KM.toast('Choose 1 to 2000 bots', 'er'); KM.confirm({ title: 'Move up to ' + n + ' bots home?', ok: 'Move' }).then(function (y) { if (y) api('/api/admin/db/home/move', { method: 'POST', body: { count: n } }).then(function (d) { if (!d.success) return KM.toast(d.error || 'Failed', 'er'); KM.toast('Move started', 'ok'); moveStatus(box); }); }); };
        moveStatus(box);
      },
      offmain: function (box) {
        var draw = function () { box.innerHTML = skel(1, 60); api('/api/admin/db/bots-off-main').then(function (d) {
          if (!alive) return; if (!d.success) return err(box, d);
          box.innerHTML = '<p class="note" style="margin-top:0;line-height:1.55">When ON, only the site uses the main database; bot servers connect to the sessions databases only, so hundreds of servers no longer pile onto one cluster. Their saved settings files are copied across first (nothing is deleted). After switching, press <b>Update</b> on the servers once.</p><div class="ad-plan">' +
            line('Status', d.on ? 'ON — servers do not use the main database' : 'OFF — servers still connect to the main database', d.on ? 'ok' : 'wa') + line('Bot backups still in the main database', d.mainBots == null ? '?' : F(d.mainBots)) + '</div>' +
            (RO() ? '' : '<button class="btn sm block tap" data-go style="margin-top:10px">' + (d.on ? 'Turn OFF' : 'Turn ON') + '</button>');
          var g = $('[data-go]', box); if (g) g.onclick = function () {
            var want = !d.on, go = function (force) { return api('/api/admin/db/bots-off-main', { method: 'POST', body: { on: want, force: force } }); };
            g.classList.add('busy');
            go(false).then(function (r) { if (r.needForce) return KM.confirm({ title: 'Continue anyway?', text: r.error || '', ok: 'Continue' }).then(function (y) { return y ? go(true) : null; }); return r; })
              .then(function (r) { if (r) KM.toast(r.success ? (want ? 'Switched on. Now press Update on the servers.' : 'Switched off. Press Update on the servers.') : (r.error || 'Failed'), r.success ? 'ok' : 'er'); draw(); });
          };
        }); };
        draw();
      },
      audit: function (box) {
        box.innerHTML = '<p class="note" style="margin-top:0">It also runs by itself every 6 hours. Never deletes anything.</p><button class="btn sm block tap" data-go>' + ic('search') + ' Check and save every bot</button><div data-st></div>';
        var show = function (start) {
          (start ? api('/api/admin/db/backup-audit', { method: 'POST', body: {} }) : api('/api/admin/db/backup-audit')).then(function (d) {
            var st = $('[data-st]', box); if (!st) return; if (!d.success) return err(st, d); var j = d.job || {};
            if (j.state === 'idle') { st.innerHTML = '<p class="note">Not checked yet.</p>'; return; }
            $('[data-go]', box).disabled = j.state === 'running';
            st.innerHTML = '<div class="ad-plan" style="margin-top:10px">' + (j.state === 'running' ? '<p class="note" style="margin:0 0 6px"><span class="ad-led wa"></span> Checking…</p>' : j.state === 'failed' ? '<p class="note er">' + esc(j.error || 'Failed') + '</p>' : '') +
              line('Servers answered', F(j.answered || 0) + ' / ' + F(j.servers || 0)) + line('Bots running', F(j.running || 0)) + line('Saved under their own server', F(j.stored || 0), 'ok') +
              (j.otherId ? line("Saved under another server's name", F(j.otherId) + (j.retagged ? ' · ' + j.retagged + ' fixed' : ''), 'wa') : '') +
              line('Saved nowhere', F(j.missing || 0) + (j.requested ? ' · ' + j.requested + ' asked to save now' : ''), j.missing ? 'er' : 'ok') +
              ((j.needUpdate || []).length ? '<p class="note">These servers need an Update to save on request: ' + esc(j.needUpdate.slice(0, 30).join(', ')) + '</p>' : '') +
              ((j.missingSample || []).length ? '<p class="note">Most not saved on: ' + j.missingSample.map(function (x) { return 'Server ' + x.server + ' (' + x.n + ')'; }).join(', ') + '</p>' : '') + '</div>';
            if (j.state === 'running') later('audit', function () { show(false); }, 2500);
          });
        };
        $('[data-go]', box).onclick = function () { show(true); }; show(false);
      },
      unused: function (box) {
        box.innerHTML = skel(1, 60);
        var load = function () { api('/api/admin/db/unused').then(function (d) {
          if (!d.success) return err(box, d);
          var list = (d.stores || []).map(function (st) { return st.unreachable ? '<p class="note er">' + esc(st.label) + ': not reachable</p>' : st.slow ? '<p class="note wa">' + esc(st.label) + ': too slow just now</p>' : !st.docs ? '' : '<div class="ad-plan" style="margin-top:8px"><b>' + esc(st.label) + ' · ' + F(st.docs) + ' unused</b>' + st.orphans.slice(0, 12).map(function (o) { return line(esc(o.serverId), F(o.docs) + ' bots'); }).join('') + '</div>'; }).join('');
          box.innerHTML = d.docs ? '<p class="sub" style="margin:0 2px 4px"><b>' + F(d.docs) + ' unused backups</b>. Their server is no longer in your fleet, so nothing will ever restore them.</p>' + list + '<button class="btn danger sm block tap" data-del style="margin-top:10px">' + ic('trash') + ' Delete these ' + F(d.docs) + ' backups</button>' : '<p class="note ok" style="margin-top:0">✓ Nothing unused.</p>' + list;
          var del = $('[data-del]', box); if (del) del.onclick = function () { KM.confirm({ title: 'Delete ' + d.docs + ' unused backups?', text: 'Bots on servers you still have are not touched.', ok: 'Delete', danger: true }).then(function (y) { if (y) api('/api/admin/db/unused/delete', { method: 'POST', body: {} }).then(function (r) { KM.toast(r.success ? 'Deleted ' + F(r.deletedCount) : (r.error || 'Failed'), r.success ? 'ok' : 'er'); load(); }); }); };
        }); };
        load();
      },
      dups: function (box) {
        box.innerHTML = '<p class="note" style="margin-top:0">The same number saved more than once. The most recently saved copy is kept; older copies are removed.</p><button class="btn alt sm block tap" data-chk>' + ic('search') + ' Check for duplicates</button><div data-st></div>';
        var chk = function () {
          var st = $('[data-st]', box); st.innerHTML = skel(1, 60);
          api('/api/admin/db/duplicates', { timeout: 40000 }).then(function (d) {
            if (!d.success) return err(st, d);
            var notes = (d.skipped ? '<p class="note wa">' + d.skipped + ' number' + (d.skipped === 1 ? ' is' : 's are') + ' left alone for now (moving between databases, or two copies saved in the last 10 minutes).</p>' : '') + (d.slow ? '<p class="note wa">A database was too slow to read — the list may be incomplete. Check again in a minute.</p>' : '');
            if (!d.victims) { st.innerHTML = '<p class="note ok">✓ No duplicates to delete. Every number is saved once.</p>' + notes; return; }
            st.innerHTML = '<p class="sub" style="margin:10px 2px 6px"><b>' + F(d.victims) + ' older cop' + (d.victims === 1 ? 'y' : 'ies') + '</b> of ' + F(d.numbers) + ' number' + (d.numbers === 1 ? '' : 's') + ' · frees about ' + MB1(d.bytes) + '</p><button class="btn danger sm block tap" data-del>' + ic('trash') + ' Delete all ' + F(d.victims) + ' older copies</button>' + notes +
              '<div class="sec"><h3>Numbers</h3></div><div class="ad-plan" style="max-height:320px;overflow:auto">' + (d.sample || []).map(function (x) {
                return '<div class="ad-ln" style="display:block"><b>+' + esc(x.number) + '</b>' + (x.skip ? ' <span class="wa">· left alone: ' + esc(x.skip) + '</span>' : '') + '<br><small class="ok">keep ' + esc(x.keep.serverId) + ' (' + esc(x.keep.store) + (x.keep.updatedAt ? ', ' + KM.ago(x.keep.updatedAt) : '') + ')</small>' + x.drop.map(function (o) { return '<br><small class="note">' + (x.skip ? 'older copy ' : 'remove ') + esc(o.serverId) + ' (' + esc(o.store) + (o.updatedAt ? ', ' + KM.ago(o.updatedAt) : '') + ')</small>'; }).join('') + '</div>';
              }).join('') + '</div>';
            $('[data-del]', st).onclick = function () { KM.confirm({ title: 'Delete all ' + d.victims + ' older copies?', text: 'For each number the most recently saved copy is kept.', ok: 'Delete', danger: true }).then(function (y) { if (y) api('/api/admin/db/duplicates/delete', { method: 'POST', body: {}, timeout: 60000 }).then(function (r) { if (!r.success) return KM.toast(r.error || 'Failed', 'er'); KM.toast('Deleted ' + F(r.deletedCount) + ' of ' + F(r.found) + ' · freed about ' + MB1(r.bytes) + (r.skipped ? ' · ' + r.skipped + ' left alone' : ''), 'ok'); chk(); }); }); };
          });
        };
        $('[data-chk]', box).onclick = chk;
      },
      dead: function (box) {
        box.innerHTML = '<button class="btn alt sm block tap" data-scan>' + ic('search') + ' Check every server</button><div data-st></div>';
        var scan = function () { var st = $('[data-st]', box); st.innerHTML = skel(1, 50); api('/api/admin/db/dead-servers', { timeout: 60000 }).then(function (d) {
          if (!d.success) return err(st, d); var L = d.servers || [];
          if (!L.length) { st.innerHTML = '<p class="note ok">✓ No dead servers.</p>'; return; }
          st.innerHTML = '<div class="ad-plan" style="margin-top:10px">' + L.slice(0, 40).map(function (x) { return line(esc(x.name), '<small>' + esc(x.why) + '</small>', 'er'); }).join('') + (L.length > 40 ? '<p class="note">+' + (L.length - 40) + ' more</p>' : '') + '</div><button class="btn danger sm block tap" data-cl style="margin-top:10px">' + ic('trash') + ' Clear ' + L.length + ' out of every database</button>';
          $('[data-cl]', st).onclick = function () { dobSheet('Clear dead servers', L.length + ' server(s) are removed, 3 at a time, with everything saved about them in every database: <span class="note">' + esc(L.map(function (x) { return x.name; }).join(', ')) + '</span>', 'Clear them', function (dob) { api('/api/admin/db/dead-servers/clean', { method: 'POST', body: { dob: dob } }).then(function (r) { if (!r.success) return KM.toast(r.error || 'Cancelled', 'er'); KM.toast(r.queued ? r.queued + ' being cleared in the background' : 'Nothing dead to clear', 'ok'); scan(); }); }); };
        }); };
        $('[data-scan]', box).onclick = scan;
      },
      reset: function (box) {
        var picked = {};
        var draw = function () {
          var n = Object.keys(picked).filter(function (k) { return picked[k]; }).length;
          box.innerHTML = '<p class="note er" style="margin-top:0">Every bot saved in the ticked databases is lost for good. Servers that use only those databases are deleted too.</p>' +
            rows.map(function (r) { return '<button class="ad-tick tap' + (picked[r.key] ? ' on' : '') + '" data-k="' + esc(r.key) + '"><span class="ad-cb">' + ic('check') + '</span><span class="ad-xt"><b>' + esc(r.label) + (r.kind === 'main' ? ' <small>(bots only)</small>' : '') + '</b><small>' + (r.connected ? (r.bots == null ? '—' : F(r.bots)) + ' bot backups · ' + MB1(r.usedBytes) : esc(r.error || 'not reachable')) + '</small></span></button>'; }).join('') +
            '<button class="btn danger sm block tap" data-go style="margin-top:10px"' + (n ? '' : ' disabled') + '>' + ic('refresh') + ' Reset ' + n + ' database' + (n === 1 ? '' : 's') + '</button><div data-st></div>';
          $$('[data-k]', box).forEach(function (x) { x.onclick = function () { picked[x.dataset.k] = !picked[x.dataset.k]; draw(); }; });
          $('[data-go]', box).onclick = function () {
            var keys = Object.keys(picked).filter(function (k) { return picked[k]; }); if (!keys.length) return;
            api('/api/admin/db/reset/plan?stores=' + encodeURIComponent(keys.join(','))).then(function (p) {
              if (!p.success) return KM.toast(p.error || 'Could not check', 'er');
              var nm = function (a) { return (p.names && p.names[a]) || a; };
              dobSheet('Reset ' + keys.length + ' database' + (keys.length === 1 ? '' : 's'), (p.stores || []).map(function (r) { return '<div style="margin-bottom:6px"><b>' + esc(r.label) + '</b>: ' + (r.unreachable ? '<span class="er">not reachable, nothing will be reset</span>' : (r.backups == null ? '?' : r.backups) + ' bot backups, ' + (r.files == null ? '?' : r.files) + ' saved files') + (r.servers && r.servers.length ? '<br><small class="note">Servers deleted with it: ' + esc(r.servers.map(nm).join(', ')) + '</small>' : '') + '</div>'; }).join('') + '<p class="er" style="margin:8px 0 0">This cannot be undone.</p>', 'Reset now', function (dob) {
                api('/api/admin/db/reset', { method: 'POST', body: { stores: keys, dob: dob } }).then(function (r) { if (!r.success) return KM.toast(r.error || 'Cancelled', 'er'); KM.toast('Reset started', 'ok'); picked = {}; poll(); });
              });
            });
          };
          poll();
        };
        var poll = function () { api('/api/admin/db/reset/status').then(function (j) {
          var st = $('[data-st]', box); if (!st) return; if (!j || j.state === 'idle' || !j.state) { st.innerHTML = ''; return; }
          st.innerHTML = '<p class="note ' + (j.state === 'failed' ? 'er' : j.state === 'done' ? 'ok' : '') + '" style="margin-top:10px">' + (j.state === 'running' ? '<span class="ad-led wa"></span> ' : '') + esc(j.state === 'failed' ? (j.error || 'Failed') : (j.cancelling ? 'Cancelling… ' : '') + (j.step || j.state)) + '</p>' + ((j.serversFailed || []).length ? '<p class="note wa">' + j.serversFailed.length + ' server(s) could not be deleted. See Fleet.</p>' : '') + (j.state === 'running' && !j.cancelling ? '<button class="btn alt sm tap" data-cx>Cancel</button>' : '');
          var cx = $('[data-cx]', st); if (cx) cx.onclick = function () { api('/api/admin/db/reset/cancel', { method: 'POST', body: {} }).then(poll); };
          if (j.state === 'running') later('reset', poll, 2500);
        }); };
        draw();
      },
      inside: function (box) {
        var cur = 'old', lab = function (k) { var r = rows.filter(function (x) { return x.key === k; })[0]; return r ? r.label : k; };
        var draw = function () {
          box.innerHTML = dd('Database', lab(cur), 'db') + '<div data-ov style="margin-top:10px">' + skel(1, 90) + '</div>' +
            '<div class="sec"><h3>Collections</h3><a data-lc>Load</a></div><div data-cols><p class="note">Clearing one deletes everything in it, with no undo.</p></div>' +
            '<div class="sec"><h3>Bot backups</h3><a data-an>Analyze</a></div><div data-br><p class="note">What the saved bots take and which belong to servers that are gone.</p></div>' +
            '<div class="sec"><h3>Other databases on this cluster</h3></div><div data-dbs></div>';
          $('[data-dd="db"]', box).onclick = function () { pick('Database', rows.map(function (r) { return { v: r.key, l: r.label, s: MB1(r.usedBytes) + ' used' }; }), cur, function (v) { cur = v; draw(); }); };
          api('/api/admin/db/overview?store=' + encodeURIComponent(cur) + '&t=' + Date.now()).then(function (d) {
            var ov = $('[data-ov]', box); if (!ov) return; if (!d.success) return err(ov, d);
            if (d.configured === false) { ov.innerHTML = '<p class="note">Not set up.</p>'; return; }
            var dk = d.disk, nb = d.bots && d.bots.count;
            ov.innerHTML = '<div class="ad-plan">' + line('Status', d.connected ? 'Connected' + (d.pingMs != null ? ' · ' + d.pingMs + ' ms' : '') : esc(d.error || 'Not reachable'), d.connected ? 'ok' : 'er') + (dk ? line('Disk', MB1(dk.usedBytes) + ' of ' + Math.round(dk.capBytes / 1048576) + ' MB · ' + dk.percent + '%', dk.percent >= 85 ? 'er' : dk.percent >= 65 ? 'wa' : '') + line('Real data', MB1(dk.dataBytes)) : '') + line('Bot sessions saved', nb == null ? 'could not read' : F(nb)) + (d.bots && d.bots.lastSaveAt ? line('Last backup', KM.ago(d.bots.lastSaveAt)) : '') + (d.connections ? line('Connections', d.connections.current + ' / ' + (d.connections.current + d.connections.available)) : '') + '</div>';
            var dbs = $('[data-dbs]', box); dbs.innerHTML = (d.databases || []).map(function (x) { var other = !x.isSite && !x.isBots; return '<div class="ad-srow"><span class="ad-xt"><b>' + esc(x.name) + '</b><small>' + (x.isBots ? 'bot sessions' : x.isSite ? 'this site' : 'not used by this project') + ' · ' + (x.error ? 'unreadable' : MB1(x.totalBytes)) + '</small></span>' + (other ? '<button class="btn danger sm tap" data-drop="' + esc(x.name) + '" data-mb="' + MB1(x.totalBytes) + '">Delete</button>' : '') + '</div>'; }).join('') || '<p class="note">None</p>';
            $$('[data-drop]', dbs).forEach(function (x) { x.onclick = function () { var nm = x.dataset.drop; typeSheet('Delete database "' + nm + '"?', 'It is not used by the site or the bots (for example Atlas\'s demo data). ' + x.dataset.mb + ' is freed. This cannot be undone.', nm, 'Delete it', function (t) { api('/api/admin/db/drop-other/' + encodeURIComponent(nm), { method: 'POST', body: { confirmName: t, store: cur } }).then(function (r) { KM.toast(r.success ? 'Deleted' : (r.error || 'Failed'), r.success ? 'ok' : 'er'); if (r.success) draw(); }); }); }; });
          });
          var CORE = ['users', 'backendServers', 'redeemCodes', 'follows', 'likes', 'sessions'];
          var cols = function () { var c = $('[data-cols]', box); c.innerHTML = skel(3, 50); api('/api/admin/db-collections?store=' + encodeURIComponent(cur)).then(function (d) {
            if (!d.success) return err(c, d);
            c.innerHTML = (d.collections || []).map(function (x) { return '<div class="ad-srow"><span class="ad-xt"><b>' + esc(x.name) + (CORE.indexOf(x.name) >= 0 ? ' <span class="ad-st er">core data</span>' : '') + (x.name === 'bot_sessions' ? ' <span class="ad-st wa">bot sessions</span>' : '') + '</b><small>' + esc(x.db || '') + ' · ' + F(x.count) + ' docs · ' + MB1(x.sizeBytes) + '</small></span><button class="btn danger sm tap" data-clr="' + esc(x.name) + '" data-db="' + esc(x.db || '') + '"' + (x.count ? '' : ' disabled') + '>Clear</button></div>'; }).join('') || '<p class="note">No collections</p>';
            $$('[data-clr]', c).forEach(function (x) { x.onclick = function () { var nm = x.dataset.clr; typeSheet('Clear "' + nm + '"?', 'Every document in it is deleted now, with no undo.' + (nm === 'bot_sessions' ? ' These are saved bots: they could not come back after a restart.' : ''), nm, 'Clear it', function (t) { api('/api/admin/db-collections/' + encodeURIComponent(nm) + '/clear', { method: 'POST', body: { confirmName: t, store: cur, db: x.dataset.db } }).then(function (r) { KM.toast(r.success ? 'Cleared ' + F(r.deletedCount) + ' documents' : (r.error || 'Failed'), r.success ? 'ok' : 'er'); cols(); }); }); }; });
          }); };
          $('[data-lc]', box).onclick = cols;
          var an = function () { var c = $('[data-br]', box); c.innerHTML = skel(2, 60); api('/api/admin/db/sessions-breakdown?store=' + encodeURIComponent(cur), { timeout: 60000 }).then(function (d) {
            if (!d.success) return err(c, d);
            if ((d.stores || []).some(function (x) { return !x.reachable; })) { c.innerHTML = '<p class="note wa">Not reachable right now.</p>'; return; }
            var tot = (d.kinds || []).reduce(function (n, x) { return n + x.bytes; }, 0) || 1;
            c.innerHTML = '<div class="ad-plan">' + line('All backups here', d.totalBytes != null ? MB1(d.totalBytes) + ' · ' + F(d.totalDocs) + ' bots' : d.perServer ? MB1(d.bytes) + ' · ' + F(d.docs) + ' bots' : 'not available') +
              (d.ages ? line('Not refreshed 30 min / 1 day / 7 days', d.ages.m30 + ' / ' + d.ages.d1 + ' / ' + d.ages.d7, d.ages.d7 ? 'er' : '') : '') +
              (d.docStats ? line("One bot's backup", 'typical ' + Math.round(d.docStats.medianCompressed / 1024) + ' KB · biggest ' + Math.round(d.docStats.maxCompressed / 1024) + ' KB') : '') + '</div>' +
              (d.perServer ? (d.orphanDocs ? '<div class="ad-alert wa"><span class="ad-al-t">' + F(d.orphanDocs) + ' backups (' + MB1(d.orphanBytes) + ') belong to servers that are gone</span></div><button class="btn danger sm block tap" data-orph style="margin-top:8px">' + ic('trash') + ' Delete these ' + F(d.orphanDocs) + ' backups</button>' : '<p class="note ok">✓ No backups from servers that are gone.</p>') : '') +
              '<div class="sec"><h3>By server</h3></div><div class="ad-plan">' + ((d.perServer || []).slice(0, 60).map(function (p) { return line(esc(p.serverId) + (p.orphan ? ' <span class="ad-st wa">gone</span>' : '') + ' <small>· ' + p.docs + ' bots</small>', MB1(p.bytes)); }).join('') || '<p class="note">None</p>') + '</div>' +
              (d.kinds ? '<div class="sec"><h3>What a backup is made of</h3></div><div class="ad-plan">' + d.kinds.map(function (x) { return line(esc(x.kind), Math.round(x.bytes / tot * 100) + '%'); }).join('') + '</div>' : '');
            var o = $('[data-orph]', c); if (o) o.onclick = function () { typeSheet('Delete ' + d.orphanDocs + ' old backups?', 'They belong to servers that no longer exist. Bots on servers you still have are not touched.', 'DELETE ORPHANS', 'Delete', function (t) { api('/api/admin/db/sessions-orphans/delete', { method: 'POST', body: { confirm: t, store: cur } }).then(function (r) { KM.toast(r.success ? 'Deleted ' + F(r.deletedCount) : (r.error || 'Failed'), r.success ? 'ok' : 'er'); an(); }); }); };
          }); };
          $('[data-an]', box).onclick = an;
        };
        draw();
      },
      chat: function (box) {
        box.innerHTML = skel(1, 60);
        api('/api/admin/db/chat').then(function (d) {
          if (!d.success) return err(box, d);
          if (!d.configured) { box.innerHTML = '<p class="note" style="margin-top:0">Not set. The chat is saved in the main database (kept 24 hours). Add CHAT_MONGODB_URI to give it its own database.</p>'; return; }
          if (!d.connected) { box.innerHTML = '<p class="note er" style="margin-top:0">Not connected (' + esc(d.name) + '). ' + esc(d.error || '') + '</p>'; return; }
          box.innerHTML = '<div class="ad-plan">' + line('Status', 'Connected · ' + esc(d.name), 'ok') + line('Messages', d.messages == null ? '?' : F(d.messages)) + line('Data', d.dataMb == null ? '?' : d.dataMb + ' MB') + line('On disk', d.diskMb == null ? '?' : d.diskMb + ' MB') + line('Oldest', d.oldest ? KM.date(d.oldest) : '—') + line('Kept for', d.keepDays + ' days') + '</div>';
        });
      },
      mem: function (box) {
        box.innerHTML = skel(3, 40);
        api('/api/admin/memory', { timeout: 60000 }).then(function (d) {
          if (!d.success) return err(box, d); var q = d.quotaMb || 512;
          var bar = function (v) { var p = Math.min(100, Math.round((v || 0) / q * 100)); return '<span class="ad-mbar' + (p >= 90 ? ' over' : p >= 70 ? ' full' : '') + '" style="width:70px"><i style="width:' + p + '%"></i></span>'; };
          var up = function (m) { return m == null ? '' : m >= 120 ? ' · up ' + Math.floor(m / 60) + 'h' : ' · up ' + m + 'm'; };
          box.innerHTML = '<div class="ad-plan">' + line('<b>This site</b> <small>heap ' + d.site.heapMb + ' MB</small>', d.site.rssMb + ' MB') + '</div><div class="sec"><h3>Bot servers</h3><span>limit ' + q + ' MB each</span></div><div class="ad-plan">' +
            d.servers.slice().sort(function (a, c) { return (c.rssMb || 0) - (a.rssMb || 0); }).map(function (s) { return '<div class="ad-ln"><span>' + (s.serverNumber ? 'Server ' + s.serverNumber : 'New server') + ' <small>· ' + (s.bots == null ? '?' : s.bots) + ' bots' + up(s.upMinutes) + '</small></span><b class="' + ((s.rssMb || 0) >= q * 0.9 ? 'er' : (s.rssMb || 0) >= q * 0.7 ? 'wa' : '') + '">' + (s.rssMb == null ? '—' : s.rssMb + ' MB') + ' ' + bar(s.rssMb) + '</b></div>'; }).join('') + '</div>' +
            '<button class="btn alt sm block tap" data-rm style="margin-top:10px">' + ic('search') + ' Why are bots disappearing?</button><div data-rmb></div>';
          $('[data-rm]', box).onclick = function () { var c = $('[data-rmb]', box); c.innerHTML = skel(2, 40); api('/api/admin/removals', { timeout: 60000 }).then(function (r) {
            if (!r.success) return err(c, r);
            var WHY = { 401: 'logged out / unlinked', 440: 'opened on another server', 428: 'connection closed', 408: 'timed out', 503: 'WhatsApp unavailable', 500: 'WhatsApp error', 515: 'restart needed', 411: 'out of sync', 403: 'banned by WhatsApp' };
            var rs = Object.keys(r.byReason || {}).map(function (k) { return [k, r.byReason[k]]; }).sort(function (a, c2) { return c2[1] - a[1]; });
            c.innerHTML = '<div class="ad-plan" style="margin-top:10px"><p class="note" style="margin:0 0 6px">' + r.answered + ' of ' + r.servers + ' servers answered · since each last started</p>' + line('Bots removed', F(r.removed)) + line('Not connected now', F(r.dead)) +
              rs.map(function (x) { return line(esc(x[0]) + (WHY[x[0]] ? ' <small>' + WHY[x[0]] + '</small>' : ''), F(x[1])); }).join('') + ((r.top || []).length ? '<p class="note">Most on: ' + r.top.map(function (t) { return 'Server ' + (t.server || '?') + ' (' + t.removed + ')'; }).join(', ') + '</p>' : '') + '</div>';
          }); };
        });
      },
      migrate: function (box) {
        box.innerHTML = '<p class="note" style="margin-top:0">Copies every document of the main database into a new cluster. Nothing here is changed or deleted, and the live site is not switched by itself.</p><input class="inp" data-uri placeholder="mongodb+srv://user:…@cluster…/" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn danger sm block tap" data-go style="margin-top:10px">Start copying</button><div data-st></div>';
        var poll = function () { api('/api/admin/db-migrate/status').then(function (d) {
          var st = $('[data-st]', box); if (!st || !d.success) return;
          var rs = (d.results || []).map(function (r) { return line(esc(r.name), F(r.copied) + ' copied' + (r.failed ? ' · <span class="er">' + r.failed + ' failed</span>' : '')); }).join('');
          st.innerHTML = d.error ? '<p class="note er">' + esc(d.error) + '</p><div class="ad-plan">' + rs + '</div>' : d.running ? '<p class="note" style="margin-top:10px"><span class="ad-led wa"></span> Copying… ' + (d.results || []).length + (d.totalCollections ? '/' + d.totalCollections : '') + ' collections done</p><div class="ad-plan">' + rs + '</div>' : d.startedAt ? '<p class="note ok" style="margin-top:10px">✓ Finished</p><div class="ad-plan">' + rs + '</div>' : '';
          if (d.running) later('mig', poll, 3000);
        }); };
        $('[data-go]', box).onclick = function () { var uri = $('[data-uri]', box).value.trim(); if (!uri) return KM.toast('Paste the new connection string first', 'er'); typeSheet('Copy to a new cluster?', 'Every document is copied into that cluster. Nothing here is touched.', 'MIGRATE DATABASE', 'Start', function (t) { api('/api/admin/db-migrate', { method: 'POST', body: { destinationUri: uri, confirmPhrase: t } }).then(function (r) { if (!r.success) return KM.toast(r.error || 'Failed', 'er'); KM.toast('Copying in the background', 'ok'); $('[data-uri]', box).value = ''; poll(); }); }); };
        poll();
      }
    };
    return { destroy: function () { alive = false; Object.keys(timers).forEach(function (k) { clearTimeout(timers[k]); }); } };
  } });

  /* ════════════ Encryption: obfuscate JavaScript files, get a zip back ════════════ */
  KM.screen('a-encrypt', { mount: function (scr) {
    var f = frame(scr, { bar: 'push', title: 'Encryption', icon: 'key', ia: '#a855f7', ib: '#7e22ce' }), b = f.body, alive = true;
    if (guard(b)) return {};
    /* the same tool as the site's Encrypt page: any file, tick which ones, the file types used inside a zip, Hard or Light, a live log, one zip back */
    var files = [], level = 'high', exts = '.js', inApp = !!(window.EmmyApp && window.EmmyApp.setToken), result = null, busy = false;
    var mode = 'enc', dFiles = [], dCode = '', dRen = true, dOut = null, dUrl = null;   /* Decrypt: a file made with this tool (Light or Hard) back to readable code */
    var modeBar = function () { return '<div class="seg" data-md style="margin:2px 0 12px"><button data-v="enc" class="' + (mode === 'enc' ? 'on' : '') + '">' + ic('lock') + ' Encrypt</button><button data-v="dec" class="' + (mode === 'dec' ? 'on' : '') + '">' + ic('key') + ' Decrypt</button></div>'; };
    var bindMode = function () { $$('[data-md] button', b).forEach(function (x) { x.onclick = function () { if (busy) return; mode = x.dataset.v; draw(); }; }); };
    function drawDec() {
      b.innerHTML = modeBar() +
        '<div class="sec" style="margin-top:2px"><h3>1 · Paste the encrypted code</h3></div><textarea class="inp" data-dc rows="7" spellcheck="false" autocapitalize="off" placeholder="Paste a file encrypted here (Light or Hard)…" style="font-family:monospace;font-size:12px;min-height:150px">' + esc(dCode) + '</textarea>' +
        '<div class="sec"><h3>2 · …or choose files / a .zip</h3></div><label class="ad-drop tap"><input type="file" multiple data-df hidden>' + ic('plus') + '<b>' + (dFiles.length ? dFiles.length + ' file(s) chosen' : 'Tap to choose files') + '</b><small>' + (dFiles.length ? esc(dFiles.map(function (x) { return x.name; }).join(', ')).slice(0, 160) : 'Encrypted .js files or the ENCRYPTED_….zip') + '</small></label>' +
        '<button class="ad-tick tap' + (dRen ? ' on' : '') + '" data-rn style="margin-top:12px"><span class="ad-cb">' + ic('check') + '</span><span class="ad-xt"><b>Rename scrambled names</b><small>_0x…, other alphabets and long junk names become fn1, v1, arg1…</small></span></button>' +
        '<p class="note">Text, numbers and logic come back readable. The original names cannot come back (they were replaced). Admins only.</p>' +
        '<button class="btn block tap" data-dgo style="margin-top:12px"' + (busy ? ' disabled' : '') + '>' + ic('key') + ' Decrypt</button><div data-dst></div>';
      bindMode();
      $('[data-dc]', b).oninput = function (e) { dCode = e.target.value; };
      $('[data-df]', b).onchange = function (e) { dFiles = [].slice.call(e.target.files || []); e.target.value = ''; drawDec(); };
      $('[data-rn]', b).onclick = function () { dRen = !dRen; this.classList.toggle('on', dRen); };
      $('[data-dgo]', b).onclick = runDec;
      if (dOut) showDec();
    }
    function showDec() {
      var st = $('[data-dst]', b); if (!st) return;
      st.innerHTML = '<div class="card" style="margin-top:14px"><b class="ok">✓ Decrypted</b><p class="note">' + dOut.split('\n').length + ' lines</p><pre style="max-height:360px;overflow:auto;background:rgba(0,0,0,.4);border-radius:12px;padding:10px;font-size:11.5px;line-height:1.5;white-space:pre;margin:8px 0 0">' + esc(dOut) + '</pre><div class="btns" style="margin-top:10px"><button class="btn alt tap" data-cp>' + ic('copy') + ' Copy</button><button class="btn tap" data-dd>' + ic('download') + ' Download .js</button></div></div>';
      $('[data-cp]', st).onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(dOut) : Promise.reject()).then(function () { KM.toast('Copied', 'ok'); }, function () { KM.toast('Could not copy', 'er'); }); };
      $('[data-dd]', st).onclick = function () { if (dUrl) { location.href = dUrl; return; } var u = URL.createObjectURL(new Blob([dOut], { type: 'text/javascript' })), a = document.createElement('a'); a.href = u; a.download = 'DECRYPTED.js'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 4000); };
    }
    function runDec() {
      var text = String(dCode || '').trim();
      if (!text && !dFiles.length) return KM.toast('Paste code or choose files first', 'er');
      var fd = new FormData(); if (text) fd.append('code', text); else dFiles.forEach(function (x) { fd.append('files', x, x.name); });
      fd.append('rename', dRen ? '1' : '0'); if (inApp) fd.append('keep', '1');
      busy = true; dOut = null; dUrl = null; $('[data-dgo]', b).disabled = true;
      var st = $('[data-dst]', b); st.innerHTML = '<div class="card" style="margin-top:14px"><b><span class="ad-led wa"></span> Decrypting…</b><p class="note">Big files can take up to a minute.</p></div>';
      var headers = { 'x-eh-app': '1' }; if (KM.token) headers['x-auth-token'] = KM.token;
      var fin = function () { busy = false; var g = $('[data-dgo]', b); if (g) g.disabled = false; };
      fetch('/api/encrypt/decrypt', { method: 'POST', body: fd, headers: headers }).then(function (r) {
        if (r.status === 401 || r.status === 403) throw new Error('Admins only');
        var ct = r.headers.get('content-type') || '';
        if (ct.indexOf('ndjson') < 0) return r.json().then(function (d) { if (!d.success) throw new Error(d.error || 'Could not decrypt'); dOut = d.code; dUrl = d.url || null; if (alive) showDec(); KM.buzz(10); });
        return r.text().then(function (t) {
          var last = null; t.split('\n').forEach(function (l) { try { var e = JSON.parse(l); if (e.t === 'done' || e.t === 'error') last = e; } catch (_) {} });
          if (!last || last.t === 'error') throw new Error((last && last.error) || 'Something went wrong');
          if (!alive) return;
          st.innerHTML = '<div class="card" style="margin-top:14px"><b class="ok">✓ Done</b><p class="note">' + last.obf + ' file(s) decrypted' + (last.skip ? ' · ' + last.skip + ' could not be' : '') + '</p><button class="btn block tap" data-zd style="margin-top:10px">' + ic('download') + ' Download ' + esc(last.name) + '</button>' + (inApp ? '<p class="note">It opens in your browser to save. The link works for 10 minutes.</p>' : '') + '</div>';
          var dl = function () { if (last.url) { location.href = last.url; return; } var bin = atob(last.data), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); var u = URL.createObjectURL(new Blob([u8], { type: 'application/zip' })), a = document.createElement('a'); a.href = u; a.download = last.name; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 4000); };
          $('[data-zd]', st).onclick = dl; dl(); KM.buzz(10);
        });
      }).catch(function (e) { if (alive) st.innerHTML = '<div class="ad-alert er"><span class="ad-al-t">' + esc(e.message || 'Network error') + '</span></div>'; }).then(fin);
    }
    var kindOf = function (n) { n = n.toLowerCase(); return /\.zip$/.test(n) ? 'zip' : /\.(c|m)?js$/.test(n) ? 'js' : 'other'; };
    var size = function (n) { return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n > 1024 ? Math.round(n / 1024) + ' KB' : n + ' B'; };
    function draw() {
      if (mode === 'dec') return drawDec();
      b.innerHTML = modeBar() +
        '<div class="sec" style="margin-top:2px"><h3>1 · Your files</h3></div>' +
        '<label class="ad-drop tap"><input type="file" multiple data-f hidden>' + ic('plus') + '<b>Tap to choose files</b><small>Any file, or a .zip. Tap again to add more.</small></label>' +
        (files.length ? '<div class="ad-tools"><button class="btn alt sm tap" data-act="all-js">Select all .js</button><button class="btn alt sm tap" data-act="all">Select all</button></div><div class="ad-tools" style="margin-top:8px"><button class="btn alt sm tap" data-act="none">Select none</button><button class="btn alt sm tap" data-act="clear">Clear</button></div>' +
          '<div class="ad-xlist" style="margin-top:10px">' + files.map(function (x, i) { return '<button class="ad-tick tap' + (x.checked ? ' on' : '') + '" data-i="' + i + '"' + (x.kind === 'zip' ? ' disabled' : '') + '><span class="ad-cb">' + ic('check') + '</span><span class="ad-xt"><b>' + esc(x.name) + '</b><small>' + size(x.size) + ' · ' + (x.kind === 'zip' ? 'archive — unpacked' : x.kind === 'js' ? 'js' : 'kept as-is') + '</small></span></button>'; }).join('') + '</div>' : '') +
        '<div class="sec"><h3>2 · What counts as code</h3></div><label class="ad-lbl" style="margin-top:0">File types (comma-separated) — used for files inside a zip you can\'t tick one by one</label><input class="inp" data-ex value="' + esc(exts) + '" autocapitalize="off" autocomplete="off" spellcheck="false">' +
        '<p class="note">Only .js / .cjs / .mjs files can be encrypted — everything else is kept exactly as uploaded. Tick/untick files above to decide per file.</p>' +
        '<div class="sec"><h3>3 · Strength</h3></div><div class="seg" data-lv><button data-v="high" class="' + (level === 'high' ? 'on' : '') + '">Hard (recommended)</button><button data-v="light" class="' + (level === 'light' ? 'on' : '') + '">Light</button></div>' +
        '<p class="note">Hard — flattened logic, encrypted/split text, hex names, dead code mixed in. Light — renamed + encoded text only, smaller file, easier to debug if something breaks.</p>' +
        '<button class="btn block tap" data-go style="margin-top:14px"' + (busy ? ' disabled' : '') + '>' + ic('lock') + ' Encrypt &amp; download</button><div data-st></div>' +
        '<p class="note" style="text-align:center;margin-top:14px">Every encrypted file is stamped: <b>Encrypted with KING MDTOOL</b> · date · link.</p>';
      $('[data-f]', b).onchange = function (e) { [].slice.call(e.target.files || []).forEach(function (x) { files.push({ name: x.name, size: x.size, file: x, kind: kindOf(x.name), checked: kindOf(x.name) === 'js' }); }); e.target.value = ''; result = null; draw(); };
      $$('[data-act]', b).forEach(function (x) { x.onclick = function () { var a = x.dataset.act; files.forEach(function (q) { if (a === 'all-js') q.checked = q.kind === 'js'; if (a === 'all' && q.kind !== 'zip') q.checked = true; if (a === 'none') q.checked = false; }); if (a === 'clear') files = []; result = null; draw(); }; });
      $$('[data-i]', b).forEach(function (x) { x.onclick = function () { var q = files[+x.dataset.i]; q.checked = !q.checked; x.classList.toggle('on', q.checked); }; });
      $('[data-ex]', b).oninput = function (e) { exts = e.target.value; };
      $$('[data-lv] button', b).forEach(function (x) { x.onclick = function () { level = x.dataset.v; $$('[data-lv] button', b).forEach(function (y) { y.classList.toggle('on', y === x); }); }; });
      $('[data-go]', b).onclick = run;
      bindMode();
      if (result) showResult();
    }
    function run() {
      if (!files.length) return KM.toast('Add at least one file first.', 'er');
      var fd = new FormData(), picked = [];
      files.forEach(function (x) { fd.append('files', x.file, x.name); if (x.checked) picked.push(x.name); });
      fd.append('exts', exts || '.js'); fd.append('level', level); fd.append('picked', JSON.stringify(picked)); if (inApp) fd.append('keep', '1');
      busy = true; result = null; $('[data-go]', b).disabled = true;
      var st = $('[data-st]', b); st.innerHTML = '<div class="card" style="margin-top:14px"><div class="ad-ch-h"><b data-tt><span class="ad-led wa"></span> Encrypting your code…</b><span data-c></span></div><div class="pbar ad-pbar" style="margin-top:10px"><i data-p style="width:0"></i></div><p class="note" data-now>Reading files…</p><div class="ad-log ad-enclog" data-lg></div></div>';
      var done = function () { busy = false; var g = $('[data-go]', b); if (g) g.disabled = false; };
      var headers = { 'x-eh-app': '1' }; if (KM.token) headers['x-auth-token'] = KM.token;
      fetch('/api/encrypt/run', { method: 'POST', body: fd, headers: headers }).then(function (r) {
        if (!r.ok || !r.body || !r.body.getReader) return r.text().then(function (t) { if (!r.ok) { var e; try { e = JSON.parse(t); } catch (_) {} throw new Error((e && e.error) || 'Server error ' + r.status); } t.split('\n').forEach(handle); });
        var rd = r.body.getReader(), dec = new TextDecoder(), buf = '';
        var pump = function () { return rd.read().then(function (x) { if (x.done) { if (buf.trim()) handle(buf); return; } buf += dec.decode(x.value, { stream: true }); var parts = buf.split('\n'); buf = parts.pop(); parts.forEach(handle); return pump(); }); };
        return pump();
      }).catch(function (e) { if (alive) st.innerHTML = '<div class="ad-alert er"><span class="ad-al-t">Failed: ' + esc(e.message || 'network error') + '</span></div>'; }).then(done);
      function handle(t) {
        if (!alive || !t.trim()) return; var m; try { m = JSON.parse(t); } catch (e) { return; }
        var c = $('[data-c]', st), p = $('[data-p]', st), now = $('[data-now]', st), lg = $('[data-lg]', st);
        if (m.t === 'start' && c) c.textContent = '0 / ' + m.total;
        else if (m.t === 'file' && p) { p.style.width = Math.round(m.i / m.total * 100) + '%'; c.textContent = m.i + ' / ' + m.total; now.textContent = m.done ? 'Encrypting' : 'Checking'; lg.insertAdjacentHTML('beforeend', '<div class="' + (m.done ? 'ok' : '') + '">' + (m.done ? '🔒 ' : '– ') + esc(m.path) + ' <small>' + m.ms + 'ms</small></div>'); lg.scrollTop = lg.scrollHeight; }
        else if (m.t === 'zipping' && now) now.textContent = 'Packing the zip…';
        else if (m.t === 'error') st.innerHTML = '<div class="ad-alert er"><span class="ad-al-t">' + esc(m.error || 'Failed') + '</span></div>';
        else if (m.t === 'done') { result = m; showResult(); KM.buzz(10); }
      }
    }
    function download() {
      var m = result; if (!m) return;
      if (m.url) { location.href = m.url; return; }
      var parts = []; for (var i = 0; i < m.data.length; i += 524288) { var sl = atob(m.data.slice(i, i + 524288)), u8 = new Uint8Array(sl.length); for (var j = 0; j < sl.length; j++) u8[j] = sl.charCodeAt(j); parts.push(u8); }
      var url = URL.createObjectURL(new Blob(parts, { type: 'application/zip' })), a = document.createElement('a'); a.href = url; a.download = m.name; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 4000);
    }
    function showResult() {
      var m = result, st = $('[data-st]', b); if (!st) return;
      var tt = $('[data-tt]', st);
      if (tt) { tt.innerHTML = '✓ Done'; $('[data-now]', st).textContent = m.obf + ' encrypted · ' + m.skip + ' kept as-is · ' + size(m.size); $('[data-p]', st).style.width = '100%'; }
      else st.innerHTML = '<div class="card" style="margin-top:14px"><b class="ok">✓ Done</b><p class="note">' + m.obf + ' encrypted · ' + m.skip + ' kept as-is · ' + size(m.size) + '</p></div>';
      var card = $('.card', st);
      card.insertAdjacentHTML('beforeend', '<button class="btn block tap" data-dl style="margin-top:10px">' + ic('download') + ' Download the zip</button>' + (inApp ? '<p class="note">It opens in your browser to save. The link works for 10 minutes.</p>' : ''));
      $('[data-dl]', card).onclick = download;
      download();
    }
    draw();
    return { destroy: function () { alive = false; files = []; result = null; } };
  } });

})();
