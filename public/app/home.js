/* Home screen */
(function () {
  var KM = window.KM, $ = KM.$, ic = KM.ic;

  /* pull down to refresh (any scrolling body) */
  KM.ptr = function (scr, body, fn) {
    var el = document.createElement('div'); el.className = 'ptr'; el.innerHTML = ic('refresh'); scr.appendChild(el);
    var y0 = 0, pull = 0, on = false, busy = false;
    body.addEventListener('touchstart', function (e) { if (body.scrollTop <= 0 && !busy) { y0 = e.touches[0].clientY; on = true; pull = 0; } }, { passive: true });
    body.addEventListener('touchmove', function (e) {
      if (!on) return; var dy = e.touches[0].clientY - y0;
      if (dy > 0 && body.scrollTop <= 0) { pull = Math.min(dy * 0.5, 84); el.style.transition = 'none'; el.style.opacity = Math.min(pull / 56, 1); el.style.transform = 'translateY(' + (pull - 40) + 'px) rotate(' + (pull * 5) + 'deg)'; } else pull = 0;
    }, { passive: true });
    body.addEventListener('touchend', function () {
      if (!on) return; on = false; el.style.transition = 'transform .3s var(--spring),opacity .25s';
      if (pull >= 60 && !busy) { busy = true; KM.buzz(10); el.classList.add('go'); el.style.opacity = 1; el.style.transform = 'translateY(22px)';
        Promise.all([Promise.resolve(fn()), new Promise(function (r) { setTimeout(r, 700); })]).then(function () { busy = false; el.classList.remove('go'); el.style.opacity = 0; el.style.transform = 'translateY(-40px)'; }); }
      else { el.style.opacity = 0; el.style.transform = 'translateY(-40px)'; }
    });
  };

  /* numbers that count up */
  function setNum(el, n) {
    if (!el || n == null || isNaN(n)) return; var from = Number(el.dataset.v), to = Math.round(n); el.dataset.v = to;
    if (isNaN(from) || document.documentElement.classList.contains('lite') || from === to) { el.textContent = KM.fmt(to); return; }
    var t0 = performance.now(), dur = 900;
    (function step(t) { var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = KM.fmt(Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(step); })(t0);
  }
  function greet() { var h = new Date().getHours(); return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }

  /* "Rate the app" — a star picker + optional comment, saved to the same ratings used by "What users say". */
  var rateDone = function () { if (KM.user) KM.user.ratingDismissed = true; else KM.ls.set('eh_rating_done', '1'); };
  /* the same rule as the site: once per visit, after something worked, until this account (or, signed out, this phone) rated or said never */
  var rateShown = false;
  KM.maybeRate = function (feature) {
    if (rateShown) return;
    if (KM.user ? KM.user.ratingDismissed : KM.ls.get('eh_rating_done') === '1') return;
    rateShown = true;
    setTimeout(function () { KM.rateApp({ feature: feature, prompt: true }); }, 900);
  };
  KM.rateApp = function (opt) {
    opt = opt || {};
    var picked = 0;
    var sh = KM.sheet({ title: opt.prompt ? 'Enjoying the app?' : 'Rate the app', html:
      '<div style="text-align:center">' +
        '<img src="/logo.png" alt="" style="display:block;width:52px;height:52px;border-radius:50%;margin:.1rem auto .6rem">' +
        '<p style="color:var(--muted,#8892a6);font-size:.9rem;margin:0 0 .7rem;line-height:1.5">Tap a star to rate — it helps us decide what to build next.</p>' +
        '<style>[data-stars] svg{fill:none;stroke:#ffd21e;stroke-width:1.8;color:#ffd21e;transition:fill .15s}[data-stars] .on svg{fill:#ffd21e}</style><div data-stars style="display:flex;justify-content:center;gap:.5rem;font-size:1.9rem;color:#f5b417;margin:.1rem 0 .9rem">' +
          [1, 2, 3, 4, 5].map(function (v) { return '<span class="tap" data-v="' + v + '" style="cursor:pointer;line-height:1;transition:transform .15s">' + ic('star') + '</span>'; }).join('') +
        '</div>' +
        '<textarea data-cm rows="3" maxlength="500" placeholder="Anything you’d like us to know? (optional)" style="width:100%;box-sizing:border-box;padding:.7rem .8rem;border-radius:12px;border:1px solid var(--line,rgba(255,255,255,.14));background:rgba(255,255,255,.04);color:inherit;font:inherit;resize:none"></textarea>' +
        '<button class="btn block tap" data-send style="margin-top:.8rem" disabled>' + ic('star') + ' Submit rating</button>' +
        (opt.prompt ? '<button class="btn ghost block tap" data-never style="margin-top:.5rem;font-size:13px">Never show this again</button>' : '') +
      '</div>',
      onMount: function (b) {
        var send = b.querySelector('[data-send]'), stars = b.querySelectorAll('[data-stars] span');
        stars.forEach(function (s) {
          s.addEventListener('click', function () {
            picked = +s.dataset.v; KM.buzz(6);
            stars.forEach(function (x) { x.classList.toggle('on', +x.dataset.v <= picked); x.style.transform = (+x.dataset.v === picked) ? 'scale(1.25)' : 'scale(1)'; });
            send.disabled = false;
          });
        });
        send.addEventListener('click', function () {
          if (!picked) return; send.disabled = true;
          KM.api('/api/rating', { method: 'POST', body: { stars: picked, comment: (b.querySelector('[data-cm]').value || '').trim(), feature: opt.feature || 'app' } }).then(function (r) {
            if (r.d && r.d.success) { rateDone(); KM.toast('Thanks for rating! ⭐', 'ok'); sh.close(); }
            else { KM.toast((r.d && r.d.error) || 'Could not save your rating', 'er'); send.disabled = false; }
          });
        });
        var nv = b.querySelector('[data-never]'); if (nv) nv.addEventListener('click', function () { rateDone(); sh.close(); KM.api('/api/rating/dismiss', { method: 'POST', body: {} }); });
      }
    });
  };

  KM.screen('home', { tab: true, mount: function (scr) {
    var f = KM.frame(scr, { bar: 'brand', tab: true }), body = f.body, cache = KM.ls.json('eh_app_stats', {}), retry, alive = true;
    body.innerHTML =
      '<section class="hi rise" style="--i:0"><small data-hs></small><h1 data-hn></h1></section>' +
      '<div data-hk></div>' +
      '<div data-sx></div>' +
      '<section class="hero rise" style="--i:1"><button class="pchip free tap" data-premium data-pchip>' + ic('crown') + '<span>UPGRADE</span></button><button class="pmore tap hide" data-pmore>Upgrade another number?</button>' +
        '<div class="h-top"><div class="h-ico">' + ic('rocket') + '</div><div><h2>Deploy your bot</h2><p>Enter your WhatsApp number, get a pairing code, and your bot is live in about a minute.</p></div></div>' +
        '<button class="cta tap" data-go="deploy">' + ic('rocket') + 'Deploy Bot</button>' +
        '<div class="hst"><div><b data-n="bots"><i class="sk"></i></b><span>Bots paired</span></div><div><b data-n="srv"><i class="sk"></i></b><span>Servers</span></div><div><b data-n="slots"><i class="sk"></i></b><span>Free slots</span></div></div>' +
        '<div class="net"><i class="live" data-dot></i><span data-net>Checking servers…</span></div></section>' +
      '<div data-inst></div>' +
      '<div data-appcoin></div>' +
      '<section class="card" data-gift-leaderboard hidden style="margin:14px 0;padding:14px;cursor:pointer"><div style="display:flex;align-items:center;gap:12px"><div style="width:54px;height:54px;border-radius:16px;background:rgba(245,180,23,.16);display:grid;place-items:center;font-size:30px">🏆</div><div style="flex:1;min-width:0"><b>Gift leaderboard</b><div data-gift-leaderboard-sub class="sub">Top gifters today · tap to see rankings</div></div><span style="font-size:22px">›</span></div></section>' +
      KM.adCard() +
      '<div class="sec rise" style="--i:2"><h3>Quick actions</h3></div>' +
      '<nav class="qa rise" style="--i:3">' +
        '<a class="tap" data-go="settings"><span class="ic" style="--a:#34d399;--b:#059669">' + ic('sliders') + '</span>Bot Settings</a>' +
        '<a class="tap" data-go="react"><span class="ic" style="--a:#ff6aa8;--b:#e11d63">' + ic('heart') + '</span>Channel React</a>' +
        '<a class="tap" data-go="vote"><span class="ic" style="--a:#60a5fa;--b:#2563eb">' + ic('poll') + '</span>Poll Voting</a>' +
        '<a class="tap" data-go="followers"><span class="ic" style="--a:#4ade80;--b:#16a34a">' + ic('users') + '</span>Followers</a>' +
        '<a class="tap" data-go="spin"><span class="ic" style="--a:#fbbf24;--b:#d97706">' + ic('gift') + '<i class="dot hide" data-spin-dot></i></span>Daily Spin</a>' +
        '<a class="tap" data-premium><span class="ic" style="--a:#c084fc;--b:#7c3aed">' + ic('gem') + '</span>Premium</a>' +
        '<a class="tap" data-go="chat"><span class="ic" style="--a:#22d3ee;--b:#0891b2">' + ic('chat') + '</span>Community</a>' +
        '<a class="tap" data-go="ai"><span class="ic" style="--a:#fbbf24;--b:#d97706">' + ic('robot') + '</span>Ask AI</a>' +
        '<a class="tap" data-go="messages"><span class="ic" style="--a:#f472b6;--b:#be185d">' + ic('send') + '</span>Messages</a>' +
        '<a class="tap" data-go="tutorial"><span class="ic" style="--a:#fb923c;--b:#ea580c">' + ic('play') + '</span>Tutorial</a>' +
        '<a class="tap" data-go="faq"><span class="ic" style="--a:#94a3b8;--b:#475569">' + ic('help') + '</span>FAQ</a>' +
      '</nav>' +
      '<button class="admrow rise hide tap" data-adm data-admin style="--i:4"><span class="admic">' + ic('shield') + '</span><span class="admtx"><b>Admin panel</b><small>Users, servers, payments and settings</small></span><span class="admgo">' + ic('chevR') + '</span></button>' +
      '<div class="sec rise" style="--i:4"><h3>What you can do on KING MD V4</h3></div>' +
      '<div class="rail rise" style="--i:5">' +
        '<a class="rc tap" data-tab="deploy"><img src="/features/deploy.svg" alt="" loading="lazy"><div><b>Your own bot, free</b><p>Pair your number with a code and your bot is live in a minute.</p><em>Deploy ' + ic('arrow') + '</em></div></a>' +
        '<a class="rc tap" data-go="spin"><img src="/features/spin.svg" alt="" loading="lazy"><div><b>Daily Spin &amp; Tasks</b><p>Spin the wheel every day and win KM coins.</p><em>Spin now ' + ic('arrow') + '</em></div></a>' +
        '<a class="rc tap" data-go="react"><img src="/features/chreact.svg" alt="" loading="lazy"><div><b>Channel Reacts</b><p>Send reactions to any WhatsApp channel post.</p><em>Open ' + ic('arrow') + '</em></div></a>' +
        '<a class="rc tap" data-go="vote"><img src="/features/chvote.svg" alt="" loading="lazy"><div><b>Poll Voting</b><p>Push the poll option you want to the top.</p><em>Open ' + ic('arrow') + '</em></div></a>' +
        '<a class="rc tap" data-go="followers"><img src="/features/community.svg" alt="" loading="lazy"><div><b>Channel Followers</b><p>Get followers for your WhatsApp channel, from 1,000 up.</p><em>Open ' + ic('arrow') + '</em></div></a>' +
        '<a class="rc tap" data-go="settings"><img src="/features/managebot.svg" alt="" loading="lazy"><div><b>Manage Bot</b><p>Switch features on and off, protect your groups and set your bot up.</p><em>Open ' + ic('arrow') + '</em></div></a>' +
        '<a class="rc tap" data-premium><img src="/features/premium.svg" alt="" loading="lazy"><div><b>Premium</b><p>Your own bot name and picture, no watermarks, and Premium reacts and votes every day.</p><em>See Premium ' + ic('arrow') + '</em></div></a>' +
        '<a class="rc tap" data-go="chat"><img src="/features/community.svg" alt="" loading="lazy"><div><b>Community</b><p>Ask questions, get help and share tips with other bot owners.</p><em>Open ' + ic('arrow') + '</em></div></a>' +
      '</div>' +
      '<div class="sec rise" style="--i:6"><h3>Live stats</h3><span><i class="live" data-dot2></i>Updates every minute</span></div>' +
      '<div class="grp rise" style="--i:7">' +
        '<div class="row"><div class="ri" style="--a:#fbbf24;--b:#d97706">' + ic('bolt') + '</div><div class="rt"><b>Paired today</b><small>Bots linked since midnight</small></div><div class="rv" data-n="today">–</div></div>' +
        '<div class="row"><div class="ri" style="--a:#c084fc;--b:#7c3aed">' + ic('cal') + '</div><div class="rt"><b>This month</b><small>Bots linked this month</small></div><div class="rv" data-n="month">–</div></div>' +
        '<div class="row"><div class="ri" style="--a:#60a5fa;--b:#2563eb">' + ic('trend') + '</div><div class="rt"><b>All time</b><small>Every bot deployed so far</small></div><div class="rv" data-n="all">–</div></div>' +
      '</div>' +
      '<button class="admrow rise tap" data-rate style="--i:7"><span class="admic" style="background:linear-gradient(135deg,#ffe27a,#f0b429)">' + ic('star') + '</span><span class="admtx"><b>Rate the app</b><small>Tell us what you think — it helps us improve</small></span><span class="admgo">' + ic('chevR') + '</span></button>' +
      '<div data-testi hidden><div class="sec rise" style="--i:8"><h3>What users say</h3></div><div class="rail tq-rail rise" style="--i:8" data-tq></div></div>' +
      KM.adCard() +
      '<div class="foot rise" style="--i:8"><b>KING MD V4</b><br>Free WhatsApp bot · 24/7 · by KING MDTech</div>';

    var giftBoard = $('[data-gift-leaderboard]', body);
    function loadGiftBoard() {
      if (!giftBoard || !KM.token) { if (giftBoard) giftBoard.hidden = true; return; }
      KM.api('/api/gifts/leaderboard/status?period=daily').then(function (r) {
        if (!alive || !r.d || !r.d.success || !r.d.eligible) { giftBoard.hidden = true; return; }
        giftBoard.hidden = false;
        var sub = $('[data-gift-leaderboard-sub]', giftBoard);
        if (sub) sub.textContent = (r.d.leaderboard || []).length + ' gifters today · tap to see rankings';
      }).catch(function () { giftBoard.hidden = true; });
    }
    function openGiftBoard(period) {
      period = period === 'weekly' ? 'weekly' : 'daily';
      KM.api('/api/gifts/leaderboard/status?period=' + period).then(function (r) {
        if (!r.d || !r.d.success || !r.d.eligible) return;
        var rows = r.d.leaderboard || [];
        var html = '<div style="display:flex;gap:6px;margin-bottom:12px"><button class="btn ' + (period === 'daily' ? '' : 'alt') + ' tap" data-daily style="flex:1">Daily ranking</button><button class="btn ' + (period === 'weekly' ? '' : 'alt') + ' tap" data-weekly style="flex:1">Weekly</button></div><div style="text-align:center;color:#f6c744;font-weight:700;margin:8px 0 14px">⏱ Resets daily at midnight</div>';
        html += rows.length ? rows.map(function (u, i) { return '<div style="display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid var(--line)"><b style="width:24px;text-align:center">' + (i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1) + '</b><div style="width:42px;height:42px;border-radius:50%;overflow:hidden;background:#a33bb5;display:grid;place-items:center;color:white;font-weight:800">' + (u.avatar ? '<img src="' + String(u.avatar).replace(/&/g,'&amp;').replace(/"/g,'&quot;') + '" style="width:100%;height:100%;object-fit:cover">' : String(u.name || u.username || 'U').slice(0,1).toUpperCase()) + '</div><div style="flex:1;min-width:0"><b>' + String(u.name || u.username || 'User').replace(/[<>]/g,'') + '</b><div class="sub">@' + String(u.username || 'user').replace(/[<>]/g,'') + '</div></div><b style="color:#f6c744">🪙 ' + Number(u.coins || 0) + '</b></div>'; }).join('') : '<div class="empty">No gifts sent in this period yet.</div>';
        var sh = KM.sheet({ title: '🏆 Gift leaderboard', html: html });
        $('[data-daily]', sh.el).onclick = function () { sh.close(); openGiftBoard('daily'); };
        $('[data-weekly]', sh.el).onclick = function () { sh.close(); openGiftBoard('weekly'); };
      });
    }
    if (giftBoard) giftBoard.onclick = function () { openGiftBoard('daily'); };
    loadGiftBoard();
    var offGiftBoard = KM.on('ready', loadGiftBoard);
    var sx = $('[data-sx]', body), offSx = KM.on('season', function () { if (alive) sx.innerHTML = KM.seasonCard ? KM.seasonCard() : ''; });   // the celebration card (nothing while none is on)
    sx.innerHTML = KM.seasonCard ? KM.seasonCard() : '';
    var ins = $('[data-inst]', body), offIn = KM.on('install', function () { if (!alive) return; ins.innerHTML = KM.installCard ? KM.installCard() : ''; });   // "Install the app" (only on the app's own address, in a browser)
    ins.innerHTML = KM.installCard ? KM.installCard() : '';
    if (KM.ss.get('eh_inst_force')) setTimeout(function () { var c = $('.inst', ins); if (c && alive) KM.reveal(c, 'center'); }, 1800);
    /* one free coin, once per account, for using the app */
    var acBox = $('[data-appcoin]', body);
    function appCoin() {
      if (!acBox) return;
      (KM.token ? KM.api('/api/app/claim-coin', { timeout: 10000 }) : Promise.resolve({ d: { success: true, claimed: false, guest: true } })).then(function (r) {
        if (!alive || !r.d || (!r.d.success && r.status !== 401) || r.d.claimed) { if (acBox) acBox.innerHTML = ''; return; }
        acBox.innerHTML = '<section class="rise" style="--i:2;position:relative;overflow:hidden;margin:14px 0;padding:16px;border-radius:20px;border:1px solid rgba(255,200,80,.45);background:linear-gradient(135deg,rgba(255,196,60,.16),rgba(255,120,60,.08) 60%,rgba(124,58,237,.1))">' +
          '<div style="display:flex;align-items:center;gap:14px"><div style="flex:none;width:54px;height:54px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:19px;color:#7a4e05;background:radial-gradient(circle at 32% 28%,#fff2b3,#ffd04a 40%,#e9a216 75%,#b97a08);box-shadow:inset 0 0 0 3px #f9c23a,0 6px 18px rgba(255,170,30,.45)">KM</div>' +
          '<div style="min-width:0"><b style="font-size:15.5px">Claim 1 free coin</b><div class="sub" style="font-size:12.5px;margin-top:3px;line-height:1.4">Thanks for using the app! Tap to add 1 coin to your balance — once per account.</div></div></div>' +
          '<button class="cta tap" data-acclaim style="margin-top:14px">' + ic('gift') + 'Claim my coin</button></section>';
        $('[data-acclaim]', acBox).onclick = function () {
          var b = this; if (b.classList.contains('busy')) return;
          if (KM.needLogin('Sign in or create an account first to claim your free coin.')) return;
          b.classList.add('busy');
          KM.api('/api/app/claim-coin', { method: 'POST', body: {} }).then(function (x) {
            b.classList.remove('busy');
            if (x.status === 401) { KM.login('Your sign-in ended. Sign in again to claim your free coin.'); return; }
            if (x.d && x.d.success) { KM.buzz && KM.buzz(30); KM.toast('+1 coin added 🎉', 'ok'); acBox.innerHTML = ''; KM.refreshUser(); }
            else { KM.toast((x.d && x.d.error) || 'Could not claim — try again', 'er'); if (x.d && /already/i.test(x.d.error || '')) acBox.innerHTML = ''; }
          });
        };
      });
    }
    appCoin(); var offAc = KM.on('user', function () { if (alive && acBox) appCoin(); });
    setTimeout(function () { if (alive && KM.askTheme) KM.askTheme(); }, 2600);
    var N = function (k) { return $('[data-n="' + k + '"]', body); };
    function paint(s) { ['bots', 'srv', 'slots', 'today', 'month', 'all'].forEach(function (k) { if (s[k] != null) { var el = N(k); if (el && el.dataset.v === undefined) el.dataset.v = 0; setNum(el, s[k]); } }); }
    function net(ok, txt) { $('[data-dot]', body).classList.toggle('off', !ok); $('[data-dot2]', body).classList.toggle('off', !ok); $('[data-net]', body).textContent = txt; }
    $('[data-pmore]', body).addEventListener('click', function (e) {
      e.stopPropagation(); KM.buzz(6);
      var sh = KM.sheet({ title: 'Premium', html: '<div class="note" style="margin:0 0 12px">What would you like to do?</div>' +
        '<button class="btn gold block tap" data-rn>' + ic('refresh') + ' Renew my Premium</button><div class="note" style="text-align:center;margin:6px 0 14px">Adds time after your current Premium ends.</div>' +
        '<button class="btn alt block tap" data-an>' + ic('crown') + ' Upgrade another number</button><div class="note" style="text-align:center;margin-top:6px">Pay for someone else\'s (or another of your) WhatsApp numbers.</div>',
        onMount: function (b) {
          b.querySelector('[data-rn]').onclick = function () { sh.close(); KM.openPremium(); };
          b.querySelector('[data-an]').onclick = function () { sh.close(); KM.openPremPay({ another: true }); };
        } });
    });
    function user() {
      var u = KM.user; $('[data-hs]', body).textContent = greet();
      $('[data-hn]', body).textContent = u ? 'Hi, ' + (u.username || 'there') + ' 👋' : (KM.signingIn ? 'Signing you in…' : 'Your WhatsApp bot, ready in a minute');
      $('[data-adm]', body).classList.toggle('hide', !(u && (u.isAdmin || u.adminRole === 'monitor')));
      var pc = $('[data-pchip]', body), pm = !!(u && u.isPremium); pc.classList.toggle('free', !pm); var pmore = $('[data-pmore]', body); if (pm && pmore) setTimeout(function () { if (pc.offsetWidth) pmore.style.right = (13 + pc.offsetWidth + 8) + 'px'; }, 60);   /* the link sits on the same row, just left of the chip */ $('span', pc).textContent = pm ? 'PREMIUM' : 'UPGRADE'; $('[data-pmore]', body).classList.toggle('hide', !pm);
      $('[data-spin-dot]', body).classList.toggle('hide', !(u && u.canSpin));
    }
    function load() {
      return Promise.all([KM.api('/sessions', { auth: false, timeout: 12000 }), KM.api('/api/stats/deploys', { auth: false, timeout: 12000 })]).then(function (rs) {
        if (!alive) return false;
        var a = rs[0].d && rs[0].d.success ? rs[0].d : null, b = rs[1].d && rs[1].d.success ? rs[1].d : null, s = {}, starting = 0, names = [];
        if (a) { var st = a.serverStats || {}; s.bots = a.total || 0; s.srv = st.detectedServers || 0; s.slots = st.serversLeft == null ? 0 : st.serversLeft; starting = st.loadingServers || 0; names = (st.loadingList || []).concat(st.restartingList || []); }
        if (b) { s.today = (b.totals && b.totals.today) || 0; s.month = (b.totals && b.totals.month) || 0; s.all = (b.totals && b.totals.allTime) || 0; }
        var got = a || b; if (got) { for (var k in s) cache[k] = s[k]; KM.ls.set('eh_app_stats', JSON.stringify(cache)); }
        paint(got ? s : cache); clearTimeout(retry);
        if (a) { var isAdm = !!(KM.user && (KM.user.isAdmin || KM.user.adminRole));   /* only admins see WHICH servers are restarting */
          net(true, starting > 0 ? 'Some servers are restarting' + (isAdm && names.length ? ' (' + names.join(', ') + ')' : '') + '…' : 'All systems online'); if (starting > 0) retry = setTimeout(load, 15000); }
        else if (b) net(true, 'Online'); else net(false, 'Can’t reach the server — showing the last numbers');
        return !!got;
      });
    }
    KM.api('/api/testimonials', { auth: false, timeout: 10000 }).then(function (r) {   // real ratings with a comment (same as the site)
      var l = r.d && r.d.success ? (r.d.testimonials || []).slice(0, 10) : []; if (!alive || !l.length) return;
      $('[data-tq]', body).innerHTML = l.map(function (t) { var n = Math.max(1, Math.min(5, Math.round(t.stars || 5))); return '<div class="tq"><div class="tq-s">' + '★★★★★'.slice(0, n) + '</div><p>“' + KM.esc(t.comment) + '”</p><b>@' + KM.esc(t.username) + ' <span>· ' + KM.esc(t.feature || 'KING MD') + '</span></b></div>'; }).join('');
      $('[data-testi]', body).hidden = false;
    }, function () {});
    user(); if (Object.keys(cache).length) paint(cache);
    var off = KM.on('user', user), off2 = KM.on('logout', user), off3 = KM.on('signing', user), last = Date.now();
    KM.ptr(scr, body, function () { return Promise.all([load(), KM.refreshUser()]).then(function (r) { KM.toast(r[0] ? 'Up to date' : 'No connection'); }); });
    var iv = setInterval(function () { if (!document.hidden && $('.scr:not(.hide) [data-n="bots"]')) { last = Date.now(); load(); } }, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - last > 30000) { last = Date.now(); load(); KM.refreshUser(); } });
    window.addEventListener('online', load); window.addEventListener('offline', function () { net(false, 'You are offline — showing the last numbers'); });
    // full admins: a server account running out within 5 days (closed = not shown again for that account and date)
    (function () {
      var u = KM.user; if (!u || !u.isAdmin) return;
      KM.api('/api/admin/heroku-soon').then(function (r) {
        var shut = KM.ls.json('eh_hk_shut', []), list = ((r.d && r.d.soon) || []).filter(function (x) { return shut.indexOf(x.acct + '|' + x.expiresAt) < 0; });
        var box = $('[data-hk]', body); if (!box || !list.length || !alive) return;
        box.innerHTML = '<div class="card rise" style="display:flex;gap:10px;align-items:center;border:1px solid #f59e0b;margin-bottom:12px;padding:10px 12px">' + ic('clock') + '<div class="tap" data-hkgo style="flex:1;font-size:.86rem;line-height:1.45">' +
          list.map(function (x) { return x.expired ? '<b>Server account ' + x.acct + '</b> has expired.' : '<b>Server account ' + x.acct + '</b> expires in ' + x.daysLeft + ' day' + (x.daysLeft === 1 ? '' : 's') + '.'; }).join('<br>') +
          '</div><button class="ibtn tap" data-hkx aria-label="Close">' + ic('x') + '</button></div>';
        $('[data-hkgo]', box).onclick = function () { KM.go('a-heroku'); };
        $('[data-hkx]', box).onclick = function () { box.innerHTML = ''; KM.ls.set('eh_hk_shut', JSON.stringify(shut.concat(list.map(function (x) { return x.acct + '|' + x.expiresAt; })).slice(-50))); };
      });
    })();
    KM.mountAds(scr); load();
    return { show: function () { KM.mountAds(scr); }, destroy: function () { alive = false; try { offAc(); } catch (e) {} clearInterval(iv); off(); off2(); offSx(); offIn(); if (offGiftBoard) offGiftBoard(); off3(); } };
  } });
})();
