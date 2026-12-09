/* Daily Spin & Tasks */
(function () {
  var KM = window.KM, $ = KM.$, $$ = KM.$$, ic = KM.ic, esc = KM.esc;
  var KIND = { coin1: ['🪙', '1 Coin', '#fbbf24'], coin2: ['💰', '2 Coins', '#f472b6'], coin3: ['💎', '3 Coins', '#34d399'], respin: ['🔄', 'Try again', '#a78bfa'], none: ['😢', 'Nothing', '#64748b'] };
  var PAL = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'];   // every slice its own colour; the pointer wears the colour of the slice it is on
  var pad = function (n) { return ('0' + n).slice(-2); };

  KM.screen('spin', { mount: function (scr) {
    var f = KM.frame(scr, { bar: 'push', title: 'Daily Spin & Tasks', sub: 'Earn free KM coins', acts: '<div class="pill tap" data-buycoins><span class="coin">KM</span><span data-cb>' + KM.bal(KM.user ? KM.user.coins : 0) + '</span></div>' }), body = f.body, alive = true, data = null, rot = 0, spinning = false, cd = null, adT = null, adOpen = null;
    $('[data-buycoins]', scr).onclick = KM.openBuyCoins;
    var off = KM.on('user', function () { var c = $('[data-cb]', scr); if (c) c.textContent = KM.bal(KM.user ? KM.user.coins : 0); });
    if (!KM.token) { body.innerHTML = '<div class="card rise" style="text-align:center;padding:26px 18px"><div class="dp-ic" style="margin:0 auto 14px;width:64px;height:64px;font-size:30px;background:linear-gradient(135deg,#fbbf24,#d97706)">' + ic('gift') + '</div><div class="h1" style="font-size:23px">Daily Spin &amp; Tasks</div><div class="sub" style="margin:8px 0 18px">Sign in to spin the wheel every day and finish easy tasks to win KM coins.</div><button class="btn block tap" data-login>' + ic('user') + ' Sign in</button></div>'; return { destroy: function () { off(); } }; }
    body.innerHTML = '<div class="spinner"></div>';
    var key = 'eh_tasks_' + ((KM.user && KM.user.username) || '');
    KM.pageOn('referEarn').then(function (ok) {
      if (!ok) { body.innerHTML = '<div class="empty" style="padding-top:60px"><div class="ei">' + ic('warn') + '</div><b>Under maintenance</b><p>Tasks are temporarily unavailable. Please try again later.</p></div>'; return; }
      KM.api('/api/tasks/visited', { method: 'POST', body: {} }); var saved = KM.ls.json(key, null); if (saved && saved.success !== false && saved.spin) { data = saved; paint(); setTimeout(function () { fresh = true; if (alive && !spinning && data) paint(); }, 6000); } load();
    });
    var fresh = false;   /* true once today's state came from the server: until then START stays locked (a saved copy could be from yesterday and miss the ad step) */
    function load() { KM.api('/api/tasks').then(function (r) { if (!alive || !r.d || !r.d.success) { if (!data && alive) body.innerHTML = '<div class="empty"><b>Could not load your tasks</b><p>Check your connection.</p></div>'; return; } data = r.d; fresh = true; KM.ls.set(key, JSON.stringify(data)); if (!spinning) paint(); }); }

    function wheelHtml(sp) {
      var segs = (sp && sp.segments) || ['coin1', 'none', 'none', 'respin', 'none', 'coin1', 'none', 'none'].map(function (id) { return { id: id }; }), n = segs.length, step = 360 / n;
      var grad = segs.map(function (x, i) { var c = PAL[i % PAL.length], a0 = i * step, a1 = (i + 1) * step; return c + ' ' + a0 + 'deg ' + (a1 - 1.2) + 'deg,rgba(255,255,255,.75) ' + (a1 - 1.2) + 'deg ' + a1 + 'deg'; }).join(',');
      return '<div class="whl"><div class="whl-ptr"></div><div class="whl-rim"><div class="whl-disk" data-wheel style="background:conic-gradient(' + grad + ');transform:rotate(' + rot + 'deg)">' + segs.map(function (x, i) { var k = KIND[x.id] || KIND.none; return '<div class="whl-seg" style="transform:rotate(' + (i * step + step / 2) + 'deg)"><span><em>' + k[0] + '</em>' + k[1] + '</span></div>'; }).join('') + '</div><button class="whl-hub tap" data-spin aria-label="Start">START</button></div></div>';
    }
    function paint() {
      if (!data) return; clearInterval(cd); clearInterval(adT);
      var sp = data.spin, can = sp.canSpin; if (!can && sp.nextSpinAt && Date.parse(sp.nextSpinAt) <= Date.now()) { sp = Object.assign({}, sp, { canSpin: true, respin: false }); can = true; }
      var prize = sp.todayPrize, coin = /^coin/.test(prize || '');
      body.innerHTML = '<div class="card rise spin-card"><div class="pf-t">' + ic('gift') + ' Daily Spin</div>' + wheelHtml(sp) +
        '<div class="spin-state" data-state>' + (can ? '<b>' + (sp.respin ? 'Try again!' : 'Your spin is ready!') + '</b><span>Tap START, then tap STOP on a coin</span>' : '<b>' + (coin ? 'Today you won ' + esc((KIND[prize] || [])[1] || '') .toLowerCase() + '!' : 'Nothing today') + '</b><span>Next spin in <b data-cd style="color:var(--p)">--:--:--</b></span>') + '</div><div data-sres></div></div>' +
        '<div data-adcoin></div><div class="sec"><h3>One-time tasks</h3></div><div data-tasks></div>' + KM.adCard();
      var sb = $('[data-spin]', body); if (!can) sb.disabled = true, sb.classList.add('dim'); sb.onclick = doSpin; ptr(rot);
      if (can && !fresh) { sb.disabled = true; sb.classList.add('dim'); var stt = $('[data-state]', body); if (stt) stt.innerHTML = '<b>Checking today\u2019s spin\u2026</b><span>One moment</span>'; }
      var whl = $('.whl', body); if (whl) whl.classList.toggle('locked', !!(can && (sp.needAd || !fresh)));
      if (can && (sp.needAd || !fresh)) sb.textContent = sp.needAd ? '\uD83D\uDD12 LOCKED' : '\u2026';
      if (can && sp.needAd) { sb.disabled = true; sb.classList.add('dim'); spinAdPaint(); }
      if (!can && sp.nextSpinAt) { var target = Date.parse(sp.nextSpinAt), tick = function () { var el = $('[data-cd]', body); if (!el) { clearInterval(cd); return; } var ms = target - Date.now(); if (ms <= 0) { clearInterval(cd); load(); return; } el.textContent = pad(Math.floor(ms / 3600000)) + ':' + pad(Math.floor(ms % 3600000 / 60000)) + ':' + pad(Math.floor(ms % 60000 / 1000)); }; tick(); cd = setInterval(tick, 1000); }
      paintAdcoin(); paintTasks(); KM.mountAds(scr);
    }
    /* START turns the wheel at once (nothing waits for the server). The next tap stops it right there; the slice under the pointer is sent and is what you get. */
    var running = false, spinAd = null, spinAdT = null, raf = 0;
    function ptr(deg) { var p = $('.whl-ptr', body), n = (data && data.spin && data.spin.segments || []).length || 8; if (!p) return; var i = Math.floor((((360 - deg) % 360 + 360) % 360) / (360 / n)) % n; p.style.setProperty('--pc', PAL[i % PAL.length]); }
    /* the first spin of the day: open the ad for 10 seconds, then "Claim daily spin" unlocks the wheel */
    function spinAdPaint() {
      var box = $('[data-sres]', body); if (!box) return; var sp = data.spin, wait = sp.adWait || 10; clearInterval(spinAdT);
      var st = $('[data-state]', body); if (st) st.innerHTML = '<b>\uD83D\uDD12 Spin locked</b><span>Step 1: open the ad and keep it open for ' + wait + ' seconds. Then your spin unlocks.</span>';
      if (!spinAd) { box.innerHTML = '<button class="btn block tap" data-sadopen>' + ic('play') + ' Open the ad</button>'; $('[data-sadopen]', box).onclick = spinAdOpen; return; }
      box.innerHTML = '<div class="note" style="margin:0 0 10px;text-align:center">' + ic('clock') + ' Stay on the ad for at least <b>' + wait + ' seconds</b>, then come back here — your spin unlocks by itself.<br><small>Coming back earlier does not count.</small></div><div style="text-align:center"><a class="sub" data-sadagain style="text-decoration:underline">The ad did not open? Open it again</a></div>';
      $('[data-sadagain]', box).onclick = function () { if (spinAd && spinAd.g) spinAd.g.stop(); spinAd = null; spinAdOpen(); };
    }
    function spinAdOpen() {
      var sp = data.spin, wait = sp.adWait || 10, cur = { token: null, early: null, done: false };
      cur.g = KM.adGuard(wait, {
        early: function (left) { if (cur.token) KM.api('/api/spin/ad/cancel', { method: 'POST', body: { token: cur.token } }); else cur.early = left; if (spinAd === cur) spinAd = null; spinAdPaint(); KM.alert('You came back too early', 'You needed to stay on the ad for ' + left + ' more second' + (left === 1 ? '' : 's') + '. Open the ad again and stay there for at least ' + wait + ' seconds.'); },
        done: function () { if (cur.token) spinAdClaim(cur); else cur.done = true; }
      });
      window.open(sp.adLink || '', '_blank');
      KM.api('/api/spin/ad/start', { method: 'POST', body: {} }).then(function (r) { var d = r.d || {}; if (!d.success) { cur.g.stop(); KM.toast(d.error || 'Failed', 'er'); return; } if (d.noAd) { cur.g.stop(); sp.needAd = false; paint(); return; }
        cur.token = d.token;
        if (cur.early) { KM.api('/api/spin/ad/cancel', { method: 'POST', body: { token: d.token } }); return; }
        if (cur.done) { spinAd = cur; spinAdClaim(cur); return; }
        spinAd = cur; spinAdPaint(); });
    }
    function spinAdClaim(cur) {
      cur = cur || spinAd; if (!cur || !cur.token) return;
      KM.api('/api/spin/ad/finish', { method: 'POST', body: { token: cur.token } }).then(function (r) { var d = r.d || {};
        if (d.success) { spinAd = null; data.spin.needAd = false; KM.toast('Daily spin unlocked 🎉', 'ok'); paint(); return; }
        if (d.wait) { setTimeout(function () { spinAdClaim(cur); }, d.wait * 1000 + 300); return; }   // the server's clock started a moment later
        KM.toast(d.error || 'Failed', 'er'); spinAd = null; spinAdPaint(); });
    }
    function doSpin() {
      var b = $('[data-spin]', body), w = $('[data-wheel]', body), res = $('[data-sres]', body); if (!b || b.disabled || !w) return;
      var n = (data.spin.segments || []).length || 8, step = 360 / n;
      if (!running) {
        running = true; spinning = true; res.innerHTML = '<div class="sp-won no" style="background:none;border:0;color:var(--t2)">Tap STOP when a coin is under the pointer</div>';
        w.style.transition = 'none'; w.style.setProperty('--r0', (rot % 360) + 'deg'); w.classList.add('run'); b.textContent = 'STOP'; KM.buzz(8);
        (function loop() { try { var m = new DOMMatrixReadOnly(getComputedStyle(w).transform); ptr((Math.atan2(m.b, m.a) * 180 / Math.PI + 360) % 360); } catch (e) {} raf = requestAnimationFrame(loop); })(); return;
      }
      var cur = rot % 360; try { var m = new DOMMatrixReadOnly(getComputedStyle(w).transform); cur = (Math.atan2(m.b, m.a) * 180 / Math.PI + 360) % 360; } catch (e) {}
      cancelAnimationFrame(raf); w.classList.remove('run'); w.style.transition = 'none'; w.style.transform = 'rotate(' + cur + 'deg)'; rot = cur; running = false; ptr(cur); KM.buzz(14);
      var seg = Math.floor(((360 - cur) % 360) / step) % n; b.disabled = true; b.textContent = '…';
      KM.api('/api/spin', { method: 'POST', body: { segment: seg } }).then(function (r) {
        var d = r.d || {}; if (!d.success && d.needAd) { spinning = false; data.spin.needAd = true; fresh = true; KM.toast('Watch the ad first to unlock your spin', 'er'); paint(); return; } if (!d.success) { spinning = false; KM.toast(d.error || (r.net ? 'No connection: try again' : 'Could not spin'), 'er'); load(); paint(); return; }
        spinning = false; var won = /^coin/.test(d.prize);
        res.innerHTML = '<div class="sp-won ' + (won ? 'win' : d.respin ? 're' : 'no') + '">' + (won ? '🏆 You won <b>' + esc(d.label) + '</b>!' : d.respin ? '🔄 Try again! Tap START to spin again.' : '😢 Nothing this time. Come back tomorrow for your next spin.') + '</div>';
        if (won) KM.buzz([30, 40, 30]); if (d.respin) { b.disabled = false; b.textContent = 'START'; } else b.textContent = won ? '🏆' : '😢';
        if (KM.user) { KM.user.coins = d.coins; KM.setUser(KM.user); } KM.refreshUser(); KM.api('/api/tasks').then(function (r2) { if (r2.d && r2.d.success) { data = r2.d; KM.ls.set(key, JSON.stringify(data)); setTimeout(function () { if (alive && !spinning) paint(); }, won || !d.respin ? 2600 : 600); } });
      });
    }

    function paintAdcoin() {
      var box = $('[data-adcoin]', body), a = data.adcoin; if (!box) return; if (!a || !a.on) { box.innerHTML = ''; return; }
      var dots = Array.from({ length: a.perCoin }, function (_, i) { return '<i class="' + (i < (a.done ? a.perCoin : a.progress) ? 'on' : '') + '"></i>'; }).join('');
      var head = '<div class="sec"><h3>Watch ads for coins</h3></div><div class="card"><div class="sub" style="margin-bottom:12px">Watch <b style="color:var(--tx)">' + a.perCoin + ' ads</b> = <b style="color:var(--tx)">1 KM coin</b> · ' + (a.maxCoins === 1 ? 'only 1 coin a day' : 'up to ' + a.maxCoins + ' coins a day') + '. Each ad must stay open a few seconds.</div>' +
        '<div class="card" style="background:rgba(245,158,11,.08);border-color:rgba(245,158,11,.3);font-size:12.5px;line-height:1.5;margin-bottom:14px">' + ic('ext') + ' The ad opens an <b>outside website</b>. We don\'t control that page, so please <b>don\'t enter any personal information</b> on it and don\'t download anything. If anything looks suspicious, just close it.</div>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px"><div class="adots">' + dots + '</div><div class="sub" style="font-size:12.5px;white-space:nowrap">Today: <b style="color:var(--tx)">' + a.coinsToday + '/' + a.maxCoins + '</b> ' + (a.maxCoins === 1 ? 'coin' : 'coins') + '</div></div>';
      if (a.done) { box.innerHTML = head + '<div class="sub">✅ Done for today — come back after midnight (UTC).</div></div>'; return; }
      if (adOpen) {
        box.innerHTML = head + '<div class="note" style="margin:0 0 10px;text-align:center">' + ic('clock') + ' Stay on the ad for at least <b>' + a.wait + ' seconds</b>, then come back here — it counts by itself.<br><small>Coming back earlier does not count.</small></div><button class="btn alt block tap" data-again>' + ic('refresh') + ' Open the ad again</button></div>';
        $('[data-again]', box).onclick = function () { if (adOpen && adOpen.g) adOpen.g.stop(); adOpen = null; watch(); }; return;
      }
      box.innerHTML = head + '<button class="btn block tap" data-watch>' + ic('play') + ' Watch an ad</button></div>'; $('[data-watch]', box).onclick = watch;
    }
    function watch() {
      var a = data.adcoin; if (!a || !a.on) return; var cur = { token: null, early: null, done: false };
      cur.g = KM.adGuard(a.wait || 10, {
        early: function (left) { if (cur.token) KM.api('/api/adcoin/cancel', { method: 'POST', body: { token: cur.token } }); else cur.early = left; if (adOpen === cur) adOpen = null; paintAdcoin(); KM.alert('You came back too early', 'You needed to stay on the ad for ' + left + ' more second' + (left === 1 ? '' : 's') + '. This ad does not count — open it again and stay there for at least ' + (a.wait || 10) + ' seconds.'); },
        done: function () { if (cur.token) claim(cur); else cur.done = true; }
      });
      var w = window.open(a.link, '_blank');
      KM.api('/api/adcoin/start', { method: 'POST', body: {} }).then(function (r) { var d = r.d; if (!d.success) { cur.g.stop(); KM.toast(d.error || 'Failed', 'er'); if (w && d.done) try { w.close(); } catch (e) {} load(); return; }
        cur.token = d.token;
        if (cur.early) { KM.api('/api/adcoin/cancel', { method: 'POST', body: { token: d.token } }); return; }
        adOpen = cur; if (cur.done) { claim(cur); return; } paintAdcoin(); });
    }
    function claim(cur) {
      cur = cur || adOpen; if (!cur || !cur.token) return;
      KM.api('/api/adcoin/finish', { method: 'POST', body: { token: cur.token } }).then(function (r) { var d = r.d;
        if (d.success) { adOpen = null; data.adcoin = d.adcoin; if (KM.user) { KM.user.coins = d.coins; KM.setUser(KM.user); } KM.toast(d.earned ? '🎉 +1 KM coin!' : 'Ad counted — ' + d.adcoin.progress + '/' + d.adcoin.perCoin + ' for your next coin', 'ok'); paintAdcoin(); }
        else if (d.wait) setTimeout(function () { claim(cur); }, d.wait * 1000 + 300);   // the server's clock started a moment later
        else { KM.toast(d.error || 'Failed', 'er'); adOpen = null; load(); } });
    }

    function paintTasks() {
      var list = $('[data-tasks]', body); if (!list) return; var tasks = (data.oneTime || []).slice().sort(function (a, b) { return a.completed === b.completed ? 0 : a.completed ? 1 : -1; });
      if (!tasks.length || tasks.every(function (t) { return t.completed; })) { list.innerHTML = '<div class="empty"><div class="ei" style="color:#4ade80">' + ic('check') + '</div><b>All tasks completed!</b><p>Spin the wheel every day for more coins.</p></div>'; return; }
      list.innerHTML = '<div class="grp">' + tasks.map(function (t) {
        var ref = t.type === 'referral', soc = t.type === 'socials', sub = ref ? t.progress + '/' + t.target + ' referrals · ' + (t.completed ? 'coin claimed' : '+' + t.reward + ' coin') : soc ? t.progress + '/' + t.target + ' followed · ' + (t.completed ? 'coin claimed' : 'follow all ' + t.target + ' channels to claim +' + t.reward + ' coin') : '+' + t.reward + ' coin';
        var act = t.completed ? '<span class="chip ok">' + ic('check') + ' Claimed</span>' : (ref && !t.eligible) ? '<button class="btn alt sm tap" data-ref>' + ic('copy') + ' Copy link</button>' : t.eligible ? '<button class="btn sm tap" data-done="' + esc(t.id) + '">Claim</button>' : '';
        var links = soc && !t.completed && t.links ? '<div class="chips" style="margin-top:10px">' + t.links.map(function (l) { return '<button type="button" class="chip tap' + (l.opened ? ' ok' : '') + '" data-soc="' + esc(l.id) + '" data-url="' + esc(l.url) + '">' + esc(l.title) + (l.opened ? ' ' + ic('check') : '') + '</button>'; }).join('') + '</div>' : '';
        return '<div class="row" style="flex-wrap:wrap;' + (t.completed ? 'opacity:.55' : '') + '"><div class="ri" style="--a:#fbbf24;--b:#d97706">' + ic(ref ? 'users' : soc ? 'chat' : 'star') + '</div><div class="rt"><b>' + esc(t.title) + '</b><small>' + sub + '</small></div>' + act + (links ? '<div style="flex-basis:100%">' + links + '</div>' : '') + '</div>';
      }).join('') + '</div>';
      $$('[data-done]', list).forEach(function (b) { b.onclick = function () { b.classList.add('busy'); KM.api('/api/tasks/complete', { method: 'POST', body: { taskId: b.dataset.done } }).then(function (r) { if (r.d.success) { KM.toast('+' + r.d.reward + ' coin' + (r.d.reward > 1 ? 's' : '') + ' earned!', 'ok'); KM.refreshUser(); load(); } else { b.classList.remove('busy'); KM.toast(r.d.error || 'Failed', 'er'); } }); }; });
      var rf = $('[data-ref]', list); if (rf) rf.onclick = function () { var u = KM.user; KM.copy(location.origin + '/?ref=' + (u.referralId || u.username), 'Referral link copied! When 2 people join, come back to claim your coin.'); };
      $$('[data-soc]', list).forEach(function (b) { b.onclick = function () { window.open(b.dataset.url, '_blank'); KM.api('/api/tasks/social', { method: 'POST', body: { id: b.dataset.soc } }).then(load); }; });
    }
    return { destroy: function () { alive = false; clearInterval(cd); clearInterval(adT); cancelAnimationFrame(raf); off(); } };
  } });
})();
