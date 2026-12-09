/* Notifications, FAQ, Terms, Privacy, Change log, Tutorial + gifts and rewards that wait for you */
(function () {
  var KM = window.KM, $ = KM.$, $$ = KM.$$, ic = KM.ic, esc = KM.esc, C = window.EH_CONTENT || { faq: [], privacy: { secs: [] }, terms: { secs: [] } };

  /* ───── gifts + rewards (shown when the app opens, like the site) ───── */
  function giftSheet(g) {
    var s = KM.sheet({ title: 'You got a gift!', html: '<div style="text-align:center;padding:4px 0 14px"><div style="font-size:60px">🎁</div><div class="sub" style="font-size:16px;color:var(--tx);margin-top:8px"><b>@' + esc(g.fromUsername) + '</b> sent you <b style="color:var(--p)">' + g.amount + ' coin' + (g.amount > 1 ? 's' : '') + '</b></div>' + (g.message ? '<div class="note" style="font-style:italic">“' + esc(g.message) + '”</div>' : '') + '</div><div class="btns"><button class="btn alt tap" data-d>' + ic('x') + ' Decline</button><button class="btn tap" data-a>' + ic('check') + ' Accept</button></div>' });
    var act = function (a) { return function () { KM.api('/api/gifts/' + g.id + '/' + a, { method: 'POST', body: {} }).then(function (r) { s.close(); if (r.d.success) { KM.toast(a === 'accept' ? '🎁 Gift accepted!' : 'Gift declined', a === 'accept' ? 'ok' : ''); KM.refreshUser(); } else KM.toast(r.d.error || 'Failed', 'er'); }); }; };
    $('[data-a]', s.el).onclick = act('accept'); $('[data-d]', s.el).onclick = act('decline');
  }
  function rewardSheet(kind) {
    var u = KM.user, r = u && u.rewards && u.rewards[kind]; if (!r || !r.available) return; var prem = kind === 'premium';
    var s = KM.sheet({ title: prem ? 'Premium reward' : 'Compensation reward', html: '<div style="text-align:center;padding:4px 0 14px"><div class="pm-crown">' + ic(prem ? 'crown' : 'gift') + '</div><div class="h1" style="font-size:22px;margin-top:12px">' + (prem ? 'Congratulations! You are Premium 👑' : 'We owe you ' + r.amount + ' coins') + '</div><div class="sub" style="margin:8px 0">' + (prem ? 'You have a bonus waiting: <b style="color:var(--tx)">' + r.amount + ' free coins</b>, just for being with us.' : 'Editing your bot\'s name, picture and channel used to cost coins. It is part of <b style="color:var(--tx)">Premium</b> now, so those charges should never have been taken. Here are your coins back.') + '</div><div style="font-size:30px;font-weight:800"><span class="coin" style="width:30px;height:30px;font-size:11px">KM</span> +' + r.amount + '</div></div><button class="btn gold block tap" data-claim>' + ic('gift') + ' Claim ' + r.amount + ' coins</button><button class="btn ghost block tap" data-later style="margin-top:6px">Maybe later</button>', onClose: function () {} });
    $('[data-claim]', s.el).onclick = function (e) { var b = e.currentTarget; b.classList.add('busy'); KM.api('/api/rewards/claim', { method: 'POST', body: { kind: kind } }).then(function (x) { b.classList.remove('busy'); var d = x.d; if (!d.success) return KM.toast(d.error || 'Could not claim', 'er'); KM.buzz([30, 40, 30]); u.coins = d.coins; u.rewards[kind].available = false; KM.setUser(u); s.close(); KM.toast(d.added + ' coins added · you now have ' + KM.fmt(d.coins), 'ok'); }); };
    $('[data-later]', s.el).onclick = function () { KM.api('/api/rewards/dismiss', { method: 'POST', body: { kind: kind } }); if (u.rewards) u.rewards[kind].dismissed = true; s.close(); };
  }
  var shown = {};
  KM.checkPending = function () {
    var u = KM.user; if (!u || !KM.token) return;
    if (u.pendingGifts && u.pendingGifts.length && !shown.gift) { shown.gift = 1; giftSheet(u.pendingGifts[0]); return; }
    var r = u.rewards; if (!r) return;
    if (r.compensation && r.compensation.available && !r.compensation.dismissed && !shown.comp) { shown.comp = 1; rewardSheet('compensation'); }
    else if (r.premium && r.premium.available && !r.premium.dismissed && !shown.prem) { shown.prem = 1; rewardSheet('premium'); }
  };
  KM.on('ready', function () { setTimeout(KM.checkPending, 700); }); KM.on('user', function () { if (document.body.classList.contains('ready')) setTimeout(KM.checkPending, 400); });

  /* ───── phone notifications (web push, same as the site) ───── */
  var native = function () { return !!(window.EmmyApp && window.EmmyApp.notifStatus); };   /* inside the Android app: the phone's own notifications */
  var pushOk = function () { return native() || 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; };
  var pushReg = function () { return navigator.serviceWorker.getRegistrations().then(function (regs) { return regs.filter(function (r) { var w = r.active || r.waiting || r.installing; return w && /\/push-sw\.js$/.test(w.scriptURL); })[0] || null; }); };
  function permState() {
    var p = 'Notification' in window ? Notification.permission : 'denied';
    if (p !== 'denied') return Promise.resolve(p);
    return (navigator.permissions && navigator.permissions.query ? navigator.permissions.query({ name: 'notifications' }) : Promise.reject()).then(function (q) { return q.state === 'prompt' ? 'default' : q.state === 'granted' ? 'granted' : p; }, function () { return p; });
  }
  function pushState() {
    if (native()) { try { return Promise.resolve(window.EmmyApp.notifStatus()); } catch (e) { return Promise.resolve('off'); } }
    if (!pushOk()) return Promise.resolve('unsupported');
    return permState().then(function (perm) {
      if (perm === 'denied') return 'denied';
      return pushReg().then(function (reg) { return reg ? reg.pushManager.getSubscription() : null; }).then(function (sub) { return sub && perm === 'granted' ? 'on' : 'off'; }, function () { return 'off'; });
    });
  }
  var b64u8 = function (b64) { var p = '='.repeat((4 - b64.length % 4) % 4), raw = atob((b64 + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(Array.prototype.map.call(raw, function (c) { return c.charCodeAt(0); })); };
  function pushSubscribe() {
    return pushReg().then(function (reg) { return reg || navigator.serviceWorker.register('/push-sw.js'); }).then(function (reg) {
      return navigator.serviceWorker.ready.then(function () { return reg.pushManager.getSubscription(); }).then(function (sub) {
        if (sub) return sub;
        return KM.api('/api/push/key', { auth: false }).then(function (k) { return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u8(k.d.publicKey) }); });
      });
    }).then(function (sub) { return KM.api('/api/push/subscribe', { method: 'POST', body: { subscription: sub.toJSON() } }).then(function (r) { if (!r.d.success) throw new Error(r.d.error || 'Failed'); }); });
  }
  KM.enablePush = function (after) {
    if (KM.needLogin('Sign in to get phone notifications.')) return;
    if (native()) { try { window.EmmyApp.setToken(KM.token || ''); window.EmmyApp.enableNotifications(); } catch (e) {} if (after) setTimeout(after, 900); return; }
    KM.ls.set('eh_push_want', String(Date.now()));
    Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') { pushTried = true; KM.toast('Not turned on. Tap Allow whenever you are ready.'); return; }
      KM.ls.del('eh_push_want'); return pushSubscribe().then(function () { KM.toast('Phone notifications are on 🔔', 'ok'); });
    }).catch(function () { KM.toast('Could not turn on notifications on this device', 'er'); }).then(function () { if (after) after(); });
  };
  KM.disablePush = function (after) {
    if (native()) { try { window.EmmyApp.disableNotifications(); KM.toast('Phone notifications are off', 'ok'); } catch (e) {} if (after) setTimeout(after, 300); return; }
    pushReg().then(function (reg) { return reg ? reg.pushManager.getSubscription() : null; }).then(function (sub) {
      if (!sub) return; KM.api('/api/push/unsubscribe', { method: 'POST', body: { endpoint: sub.endpoint } }); return sub.unsubscribe().then(function () { KM.toast('Phone notifications are off', 'ok'); });
    }).catch(function () {}).then(function () { if (after) after(); });
  };
  KM.pushForget = function () {   // on log out: this device stops getting this account's notifications
    if (native()) { try { window.EmmyApp.setToken(''); } catch (e) {} return; }
    var tok = KM.token; if (!tok || !pushOk()) return;
    pushReg().then(function (reg) { return reg ? reg.pushManager.getSubscription() : null; }).then(function (sub) { if (sub) fetch('/api/push/unsubscribe', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-auth-token': tok }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(function () {}); }).catch(function () {});
  };
  var pushSynced = false;   // after a sign-in on this phone, its pop-ups belong to the account now signed in
  KM.on('user', function (u) {
    if (native()) { try { window.EmmyApp.setToken(KM.token || ''); } catch (e) {} return; }
    if (!u || pushSynced || !pushOk() || Notification.permission !== 'granted') return; pushSynced = true;
    pushReg().then(function (reg) { return reg ? reg.pushManager.getSubscription() : null; }).then(function (sub) { if (sub) KM.api('/api/push/subscribe', { method: 'POST', body: { subscription: sub.toJSON() } }); }).catch(function () {});
  });
  var pushTried = false;   // the phone's question was answered "Don't allow" this time: the card stays as it is, with a small hint
  function pushCard(box) {
    pushState().then(function (st) {
      if (st === 'denied') st = 'off';   // never a dead end: Allow stays, and tapping it asks the phone again
      var card = function (icn, a, b, title, text, btn) { return '<div class="card push-card"><div class="bico" style="--a:' + a + ';--b:' + b + '">' + ic(icn) + '</div><div class="rt"><b>' + title + '</b><small>' + text + '</small></div>' + (btn || '') + '</div>'; };
      box.innerHTML = st === 'on' ? card('bell', '#34d399', '#059669', 'Notifications are on', 'Payments, gifts, followers and news pop up on this phone.', '<button class="btn alt sm tap" data-pf>Turn off</button>')
        : st === 'off' ? card('bell', '#ff2e93', '#7c2bff', 'Allow notifications', 'Get payments, gifts, followers and news on your phone, even when the app is closed.' + (pushTried ? ' If the phone does not ask again, allow Notifications for this app in your phone Settings.' : ''), '<button class="btn sm tap" data-pn>Allow</button>')
        : st === 'denied' ? card('bell', '#94a3b8', '#475569', 'Notifications are blocked', 'Open your phone Settings, find this app (or your browser) and allow Notifications. Then come back here.')
        : st === 'unsupported' ? card('bell', '#94a3b8', '#475569', 'Notifications are not available', 'This phone or browser cannot show app notifications.') : '';
      var on = $('[data-pn]', box), off = $('[data-pf]', box);
      if (on) on.onclick = function () { KM.enablePush(function () { pushCard(box); }); }; if (off) off.onclick = function () { KM.disablePush(function () { pushCard(box); }); };
    });
  }

  /* ───── app update (Android app): opens the APK in the browser/download-manager, same as the first install ─────
     The app used to download its own APK and install it itself. That exact pattern (an app that fetches and
     installs its own code) is what got the app flagged as "harmful" by Play Protect, so updates now go through
     the normal browser download + "tap the file to install" flow instead — nothing native involved any more. */
  KM.screen('update', { mount: function (scr) {
    var f = KM.frame(scr, { bar: 'push', title: 'App update', icon: 'rocket', ia: '#ff6aa8', ib: '#7c2bff' }), body = f.body, alive = true, APK = '/downloads/KING MD-V4.apk';
    var ver = null, opening = false, openTimer = null;
    body.innerHTML = '<div class="skb" style="height:150px"></div>';
    function paint() {
      if (!alive) return;
      var head = '<div style="text-align:center;padding:6px 0 4px"><div style="font-size:44px">🚀</div><h2 style="margin:6px 0 4px">' + (ver ? 'Version ' + esc(ver.versionName) + ' is ready' : 'New version') + '</h2>' + (ver && ver.notes ? '<p class="note" style="margin:0 0 10px">' + esc(ver.notes) + '</p>' : '') + '</div>';
      var mid;
      if (opening) {
        mid = '<div class="card" style="text-align:center"><div class="spinner"></div><b>Opening your downloads…</b><div class="note" style="margin-top:8px">This can take a moment on a slow connection.</div></div>';
      } else {
        mid = '<button class="btn block tap" data-dl>' + ic('download') + ' Download update</button><div class="note" style="text-align:center;margin-top:10px">After it downloads, open your phone\'s Downloads and tap the file to install.</div>';
      }
      body.innerHTML = head + mid;
      var d = $('[data-dl]', body);
      // Nothing on a plain page tells us when a download handed off to the browser/downloads app actually
      // started, so this just shows "Opening…" for a few seconds (instead of the button looking dead while
      // Android switches apps) and then goes back to normal so the button can be tapped again if needed.
      if (d) d.onclick = function () {
        KM.buzz && KM.buzz(8);
        opening = true; paint();
        fetch('/api/app/apk?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) { location.href = d && d.success ? d.url : APK + '?t=' + Date.now(); }).catch(function () { location.href = APK + '?t=' + Date.now(); });
        clearTimeout(openTimer);
        openTimer = setTimeout(function () { opening = false; paint(); }, 4000);
      };
    }
    fetch('/downloads/version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (v) { ver = v; paint(); }).catch(function () { paint(); });
    return { destroy: function () { alive = false; clearTimeout(openTimer); } };
  } });

  /* ───── notifications ───── */
  var ICONS = { chat: '💬', celebration: '🎉', receipt: '🧾', credited: '✨', payment: '💳', coinspend: '🪙', welcome: '👋', referral: '🎉', bot_space: '🤖', gift: '🎁', gift_received: '🎁', gift_accepted: '✅', gift_declined: '↩️', redeem: '🎁', verified: '✅', ban: '🚫', chatban: '🔇', promoted: '🛡️', broadcast: '📢', pinned: '📌', reward: '🎁' };
  var delIn = function (at) { var ms = new Date(at).getTime() - Date.now(); if (!(ms > 0)) return 'Deletes soon'; var h = Math.floor(ms / 3600000), d = Math.floor(h / 24), m = Math.max(1, Math.floor(ms / 60000)); return 'Deletes in ' + (d ? d + 'd ' + (h % 24) + 'h' : h ? h + 'h' : m + 'm'); };
  KM.screen('notifs', { mount: function (scr) {
    var f = KM.frame(scr, { bar: 'push', title: 'Notifications', icon: 'bell', ia: '#60a5fa', ib: '#2563eb', acts: '<button class="btn alt sm tap" data-all hidden>' + ic('check') + ' Mark read</button>' }), body = f.body, alive = true;
    if (!KM.token) { body.innerHTML = '<div class="empty" style="padding-top:60px"><div class="ei">' + ic('bell') + '</div><b>Sign in to see notifications</b><p>Receipts, gifts, rewards and news show up here.</p><button class="btn tap" data-login style="margin-top:14px">' + ic('user') + ' Sign in</button></div>'; return {}; }
    body.innerHTML = '<div data-push></div><div data-nlist>' + [1, 2, 3, 4].map(function () { return '<div class="skb" style="height:68px;margin-bottom:10px"></div>'; }).join('') + '</div>';
    var pc = $('[data-push]', body); pushCard(pc); var back = function () { if (!document.hidden) pushCard(pc); }; document.addEventListener('visibilitychange', back); var emmy = function () { pushCard(pc); }; window.addEventListener('emmy-notif', emmy);
    KM.api('/api/notifications/read', { method: 'POST', body: {} }).then(function () { if (KM.user) { KM.user.unreadNotifs = 0; KM.setUser(KM.user); } });
    function load() {
      KM.api('/api/notifications').then(function (r) { var d = r.d; if (!alive) return; if (!d || !d.success) { body.innerHTML = '<div class="empty"><b>Failed to load</b></div>'; return; }
        var list = d.notifications || []; $('[data-all]', scr).hidden = true;
        $('[data-nlist]', body).innerHTML = list.length ? '<div class="grp">' + list.map(function (n) {
          var reward = n.type === 'reward', receipt = n.type === 'receipt' || n.type === 'credited' || n.type === 'payment', coin = n.type === 'coinspend', gift = /^gift_/.test(n.type) && n.meta && n.meta.giftId, celeb = n.type === 'celebration', chatN = n.type === 'chat' && n.meta && n.meta.url, click = reward || receipt || coin || gift || celeb || chatN;
          return '<div class="row' + (click ? ' tap' : '') + (n.read ? '' : ' unr') + (celeb ? ' celnote' : '') + '" data-id="' + esc(n._id) + '"><div class="ri" style="font-size:21px;--a:#2a2a33;--b:#1b1b22">' + (ICONS[n.type] || '🔔') + '</div><div class="rt"><b>' + esc(n.title) + '</b><small style="color:var(--t1)">' + esc(n.body) + '</small><small>' + (reward ? '<b style="color:var(--wa)">Tap to claim</b>' : coin ? KM.ago(n.createdAt) + ' · <b class="okc">Download receipt</b>' : receipt ? KM.ago(n.createdAt) + (n.type === 'payment' ? ' · <b style="color:' + (n.meta && n.meta.status === 'pending' ? 'var(--wa)' : 'var(--er)') + '">View status</b>' : ' · <b class="okc">View receipt</b>') : KM.ago(n.createdAt)) + (n.expiresAt ? ' · ' + delIn(n.expiresAt) : '') + '</small></div>' + (reward || receipt || coin ? '' : '<button class="ibtn tap sm" data-del="' + esc(n._id) + '" aria-label="Delete">' + ic('x') + '</button>') + '</div>';
        }).join('') + '</div>' : '<div class="empty" style="padding-top:60px"><div class="ei">' + ic('bell') + '</div><b>No notifications yet</b><p>Receipts, gifts, rewards and news show up here.</p></div>';
        $$('[data-del]', body).forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); KM.api('/api/notifications/' + b.dataset.del, { method: 'DELETE' }).then(function () { var row = b.closest('.row'); row.style.transition = 'all .25s'; row.style.opacity = 0; row.style.transform = 'translateX(40px)'; setTimeout(function () { row.remove(); }, 250); }); }; });
        list.forEach(function (n) { var row = $('[data-id="' + n._id + '"]', body); if (!row) return;
          if (n.type === 'chat' && n.meta && n.meta.url) row.onclick = function () { var h = String(n.meta.url).split('#')[1]; if (h) location.hash = h; };   // a reply / tag / private message: opens that chat
          else if (n.type === 'celebration') row.onclick = function () { if (window.EHCelebrate) EHCelebrate.open(n.meta && n.meta.celebration); };
          else if (n.type === 'reward') row.onclick = function () { KM.refreshUser().then(function () { var k = n.meta && n.meta.reward; if (KM.user && KM.user.rewards && KM.user.rewards[k] && KM.user.rewards[k].available) rewardSheet(k); else KM.toast('Already claimed'); }); };
          else if (n.type === 'receipt' || n.type === 'credited' || n.type === 'payment') row.onclick = function () { KM.openReceipt(n.meta && n.meta.reference); };
          else if (n.type === 'coinspend') row.onclick = function () { KM.downloadCoinReceipt(n.meta && n.meta.coinId); };
          else if (/^gift_/.test(n.type) && n.meta && n.meta.giftId) row.onclick = function () { KM.api('/api/gifts/' + n.meta.giftId).then(function (r) { var x = r.d; if (!x.success) return KM.toast('Could not load gift', 'er'); var g = x.gift; if (g.status === 'pending' && !x.isSender) giftSheet(g); else KM.alert('🎁 ' + g.amount + ' coin' + (g.amount > 1 ? 's' : ''), x.isSender ? 'You sent this gift to @' + (g.toUsername || '') + '. Status: ' + g.status + '.' : 'From @' + g.fromUsername + '. Status: ' + g.status + '.'); }); }; });
      });
    }
    load(); return { destroy: function () { alive = false; document.removeEventListener('visibilitychange', back); window.removeEventListener('emmy-notif', emmy); } };
  } });

  /* ───── FAQ ───── */
  KM.screen('faq', { mount: function (scr) {
    var f = KM.frame(scr, { bar: 'push', title: 'FAQ', sub: 'Everything about KING MD V4' }), b = f.body;
    b.innerHTML = '<div class="grp rise">' + C.faq.map(function (q, i) { return '<div class="faq' + (i === 0 ? ' open' : '') + '"><button class="faq-q tap" type="button"><span>' + q[0] + '</span>' + ic('chevD') + '</button><div class="faq-a">' + q[1] + '</div></div>'; }).join('') + '</div>' +
      '<div class="card" style="text-align:center;margin-top:16px"><div class="sub" style="margin-bottom:12px">Still have questions?</div><a class="btn block tap" href="https://t.me/real_KING MD" target="_blank" rel="noopener">' + ic('send') + ' Contact us on Telegram</a></div>' + KM.adCard();
    $$('.faq-q', b).forEach(function (q) { q.onclick = function () { q.parentNode.classList.toggle('open'); }; }); KM.mountAds(scr); return {};
  } });

  /* ───── Terms + Privacy ───── */
  function legal(name, title, sub, data, extra) {
    KM.screen(name, { mount: function (scr) {
      var f = KM.frame(scr, { bar: 'push', title: title, sub: sub }), b = f.body;
      b.innerHTML = '<div class="sub rise" style="margin:4px 2px 14px">' + data.lead + '</div>' + (extra ? extra(data) : '') + data.secs.map(function (s, i) { return '<div class="card legal rise" style="margin-bottom:12px;--i:' + Math.min(i, 6) + '"><h4>' + s[0] + '</h4><p>' + s[1] + '</p></div>'; }).join('');
      return {};
    } });
  }
  legal('terms', 'Terms & Conditions', 'Please read them carefully', C.terms, function (d) {
    return (d.disclaimer ? '<div class="card" style="border-color:rgba(245,180,23,.45);background:rgba(245,180,23,.08);margin-bottom:12px"><div style="color:#f5b417;font-weight:800;margin-bottom:6px">' + ic('info') + ' Disclaimer</div><div class="sub" style="font-size:13.5px;color:var(--t1)">' + d.disclaimer + '</div></div>' : '') +
      (d.quick && d.quick.length ? '<div class="card" style="border-color:rgba(34,197,94,.45);background:rgba(34,197,94,.07);margin-bottom:12px"><div style="color:#4ade80;font-weight:800;margin-bottom:8px">QUICK NOTE</div>' + d.quick.map(function (q) { return '<div class="sub" style="font-size:13.5px;color:var(--t1);margin-bottom:8px">' + q + '</div>'; }).join('') + '</div>' : '');
  });
  legal('privacy', 'Privacy Policy', 'How we handle your data', C.privacy);

  /* ───── Change log ───── */
  KM.screen('changelog', { mount: function (scr) {
    var f = KM.frame(scr, { bar: 'push', title: 'Change log', sub: 'Every update to KING MD V4' }), b = f.body, kind = 'all', data = null;
    b.innerHTML = '<div class="seg" data-k><button data-k="all" class="on">All</button><button data-k="bot">Bot</button><button data-k="site">Site</button></div><div data-list style="margin-top:14px"><div class="spinner"></div></div>';
    KM.api('/changelog.json', { auth: false }).then(function (r) { var l = Array.isArray(r.d) ? r.d : []; return KM.api('/api/announcements', { auth: false }).then(function (a) { var adm = ((a.d && a.d.changelog) || []).map(function (c) { return { at: c.date, kind: 'news', title: c.title, version: c.version, body: c.body }; }); return l.concat(adm); }).catch(function () { return l; }); }).then(function (l) { data = l.sort(function (x, y) { return new Date(y.at) - new Date(x.at); }); KM.ls.set('eh_cl_seen', String(data[0] ? new Date(data[0].at).getTime() : Date.now())); paint(); });
    $$('[data-k] button', b).forEach(function (x) { x.onclick = function () { kind = x.dataset.k; $$('[data-k] button', b).forEach(function (y) { y.classList.toggle('on', y === x); }); paint(); }; });
    function paint() {
      var box = $('[data-list]', b), list = (data || []).filter(function (e) { return kind === 'all' || e.kind === kind || (kind === 'site' && e.kind === 'news'); });
      if (!list.length) { box.innerHTML = '<div class="empty"><b>Nothing here yet.</b></div>'; return; }
      var label = { bot: 'Bot', site: 'Site', news: 'News' }, note = function (n) { return typeof n === 'string' ? '<li>' + esc(n) + '</li>' : '<li>' + (n.cmd ? '<code>' + esc(n.cmd) + '</code> ' : '') + esc(n.text || '') + '</li>'; };
      box.innerHTML = list.map(function (it) { return '<div class="card" style="margin-bottom:12px"><div class="chips" style="margin-bottom:8px"><span class="chip on">' + (label[it.kind] || 'Update') + '</span>' + (it.version ? '<span class="chip">v' + esc(it.version) + '</span>' : '') + '<span class="chip" style="margin-left:auto">' + new Date(it.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) + '</span></div><b style="font-size:16px">' + esc(it.title) + '</b>' +
        (it.sections || []).map(function (sec) { return '<div style="margin-top:10px"><div class="sub" style="font-size:12px;text-transform:uppercase;letter-spacing:.06em">' + esc(sec.name) + '</div>' + (sec.cmds ? '<div class="chips" style="margin-top:6px">' + sec.cmds.map(function (c) { return '<code>' + esc(c) + '</code>'; }).join('') + '</div>' : '') + (sec.notes ? '<ul class="cl">' + sec.notes.map(note).join('') + '</ul>' : '') + '</div>'; }).join('') + (it.body ? '<div class="sub" style="margin-top:8px;color:var(--t1)">' + esc(it.body) + '</div>' : '') + '</div>'; }).join('');
    }
    return {};
  } });

  /* ───── Tutorial: how-to videos ───── */
  KM.screen('tutorial', { mount: function (scr) {
    var f = KM.frame(scr, { bar: 'push', title: 'Tutorial', sub: 'Learn it in a minute' }), b = f.body;
    var steps = [['Type your WhatsApp number', 'On Deploy Bot, enter your number with the country code — no + and no spaces, e.g. 254726476468.'], ['Tap “Generate pairing code”', 'You get a short code. Keep the app open — you will type it into WhatsApp next.'], ['Open Linked devices', 'In WhatsApp go to Settings → Linked devices → Link a device, then choose “Link with phone number instead”.'], ['Enter the code', 'Type the code exactly as shown. WhatsApp says the device is linked and your bot comes online.'], ['Say hello to your bot', 'Message yourself or any chat with .menu to see everything it can do.']];
    var vids = [['link-number', 'Link a number to your account', 'See how to link a Premium number'], ['premium-pay', 'Get Premium', 'How paying for Premium works'], ['channel-react', 'Channel React', 'Send reactions to a channel post'], ['poll-vote', 'Poll Voting', 'Send votes to a channel poll']];
    b.innerHTML = '<div class="sec" style="margin-top:6px"><h3>Pair your bot</h3></div><div class="card">' + steps.map(function (s, i) { return '<div class="dp-steps"><div><i>' + (i + 1) + '</i><span><b>' + esc(s[0]) + '</b><br><span style="color:var(--t2)">' + esc(s[1]) + '</span></span></div></div>'; }).join('') + '</div>' +
      '<a class="btn alt block tap" style="margin-top:12px" href="https://youtube.com/shorts/o5dfnjKEiq8?si=AMXR_eaov5B4hf2s" target="_blank" rel="noopener">' + ic('play') + ' Watch the pairing video</a>' +
      '<div class="sec"><h3>How-to videos</h3></div><div class="grp">' + vids.map(function (v) { return '<div class="row tap" data-v="' + v[0] + '"><div class="ri" style="--a:#fb923c;--b:#ea580c">' + ic('play') + '</div><div class="rt"><b>' + esc(v[1]) + '</b><small>' + esc(v[2]) + '</small></div>' + ic('chevR', 'chev') + '</div>'; }).join('') + '</div>';
    $$('[data-v]', b).forEach(function (r) { r.onclick = function () { var s = KM.sheet({ title: '', full: true, html: '<video src="/videos/' + r.dataset.v + '.mp4?v=1" controls autoplay playsinline style="width:100%;border-radius:18px;background:#000;max-height:76vh"></video>', onClose: function () { var v = $('video', s.el); if (v) v.pause(); } }); }; });
    return {};
  } });
})();
