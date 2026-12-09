/* Channel React (+ Auto React) and Poll Voting */
(function () {
  var KM = window.KM, $ = KM.$, $$ = KM.$$, ic = KM.ic, esc = KM.esc;
  var TOP = ['❤️', '👍', '😮', '🙏', '😂', '🔥', '😍', '👏', '😢', '🎉', '🙌', '✨', '💯', '🤔', '😎', '🥳', '🤩', '💡', '🚀', '👀', '✅', '❌', '😭', '💔', '💙', '💚', '💛', '🧡', '💜', '🖤'];
  var fmtT = function (ms) { var t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return h ? h + ':' + ('0' + m).slice(-2) + ':' + ('0' + s).slice(-2) : ('0' + m).slice(-2) + ':' + ('0' + s).slice(-2); };
  var resetIn = function (t) { var l = t - Date.now(); return l > 0 ? fmtT(l) : 'soon'; };

  KM.pageOn = function (key) { return KM.api('/api/pages/status', { auth: false }).then(function (r) { return r.d && r.d.success ? r.d.pages[key] !== false : true; }, function () { return true; }); };
  function maint(body, what) { body.innerHTML = '<div class="empty" style="padding-top:60px"><div class="ei">' + ic('warn') + '</div><b>Under maintenance</b><p>' + esc(what) + ' is temporarily unavailable. Please try again later.</p></div>'; }

  /* Cloudflare verify box (only when the admin switched the check on) */
  var cfScript = null;
  function cfBox(box) {
    var site = null, id = null, tok = null, waiters = [], ready = KM.api('/api/pages/status', { auth: false }).then(function (r) {
      site = r.d && r.d.success ? (r.d.turnstileSiteKey || null) : null; if (!site) return;
      box.style.display = 'flex'; box.innerHTML = '<div class="note">Loading security check…</div>';
      var load = window.turnstile ? Promise.resolve(window.turnstile) : (cfScript || (cfScript = new Promise(function (res) { var s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true; s.onload = function () { res(window.turnstile || null); }; s.onerror = function () { cfScript = null; res(null); }; document.head.appendChild(s); })));
      return load.then(function (ts) { if (!ts) return; box.innerHTML = ''; try { id = ts.render(box, { sitekey: site, theme: 'dark', callback: function (t) { tok = t; var w = waiters; waiters = []; w.forEach(function (f) { f(t); }); }, 'expired-callback': function () { tok = null; }, 'error-callback': function () { tok = null; } }); } catch (e) {} });
    });
    return { ensure: function () { return ready.then(function () { if (!site) return null; if (tok) return tok; return new Promise(function (res) { var t = setTimeout(function () { res(null); }, 12000); waiters.push(function (v) { clearTimeout(t); res(v); }); }).then(function (v) { if (!v) KM.toast('Please tick the verify box first', 'er'); return v; }); }); },
      needed: function () { return !!site; }, reset: function () { tok = null; if (id != null && window.turnstile) { try { window.turnstile.reset(id); } catch (e) {} } } };
  }

  /* "enter your premium bot number" (same server steps as the site), used by the inline box on both pages */
  function unlock(number, btn, done) {
    number = String(number || '').replace(/\D/g, ''); if (!number) return KM.toast('Enter your premium bot number', 'er'); btn.classList.add('busy');
    var post = function (body) { return KM.api('/api/channel-react/premium-link', { method: 'POST', body: body }).then(function (r) { return r.d; }); };
    post({ number: number }).then(function (d) {
      if (d.notPremium) { btn.classList.remove('busy'); KM.confirm({ title: '+' + number + ' is not Premium', text: 'Do you want to upgrade this number to Premium now?', ok: 'Upgrade it' }).then(function (y) { if (y) KM.openPremPay({ prefill: number }); }); return null; }
      if (!d.success) { btn.classList.remove('busy'); KM.toast(d.error || 'Failed', 'er'); return null; }
      return KM.confirm({ title: 'Link +' + number + '?', text: (d.until ? 'This number is Premium until ' + KM.date(d.until) + '. ' : '') + 'It will be used by this account only, and you can unbind it later from your profile.', ok: 'Link it' }).then(function (y) { if (!y) { btn.classList.remove('busy'); return null; } return post({ number: number, confirm: true }); });
    }).then(function (d2) {
      if (!d2) return; if (d2.needsReplace) return KM.confirm({ title: 'You entered a different number', text: 'This account already has +' + d2.current + ' linked. Continue with +' + number + '? Then +' + d2.current + ' is unlinked.', ok: 'Yes, use +' + number }).then(function (y) { return y ? post({ number: number, confirm: true, replace: true }) : null; });
      return d2;
    }).then(function (d3) {
      btn.classList.remove('busy'); if (!d3) return; if (!d3.success) return KM.toast(d3.error || 'Failed', 'er');
      KM.toast('Premium activated on this account 👑', 'ok'); KM.refreshUser().then(function () { if (done) done(); });
    });
  }

  /* logo + title + subtitle + "See how it works" (the page header) */
  function hero(o) {
    return '<div class="svc-hero rise" style="--g1:' + o.g1 + ';--g2:' + o.g2 + '"><span class="svc-wm">' + ic(o.icon) + '</span><div class="svc-top"><div class="svc-logo"><img src="/logo.png" alt=""></div><div class="svc-tx"><h2>' + o.title + '</h2><p>' + o.sub + '</p></div></div>' +
      '<button class="svc-how tap" data-how="' + o.video + '">' + ic('play') + ' See how it works</button></div>';
  }
  function wireHow(root) {
    $$('[data-how]', root).forEach(function (b) { b.onclick = function () { var s = KM.sheet({ title: '', full: true, html: '<video src="/videos/' + b.dataset.how + '.mp4?v=1" controls autoplay playsinline style="width:100%;border-radius:18px;background:#000;max-height:76vh"></video>', onClose: function () { var v = $('video', s.el); if (v) v.pause(); } }); }; });
  }
  /* "Are you a premium user?" - inline number box, or the premium summary once unlocked */
  function premCard(o) {
    var u = KM.user || {}, d = o.d;
    if (u.isPremium) {
      var left = d ? Math.max(0, d.limit - d.used) : 0;
      return '<div class="card rcard prem"><div class="pf-t" style="color:#f5b417">' + ic('crown') + ' Premium — ' + o.free + ' Premium ' + o.what + ' a day</div><div class="sub">' + (d ? (left > 0 ? '<b style="color:#f5b417">' + left + ' of ' + d.limit + '</b> Premium ' + o.what + ' left today · 1 minute between each. Resets in ' + resetIn(d.reset) + '.' : 'You used all ' + d.limit + ' Premium ' + o.what + ' today. More cost coins. Your Premium uses are back in ' + resetIn(d.reset) + '.') : 'Premium: ' + o.free + ' free ' + o.what + ' a day.') + (u.boundNumber ? '<span style="display:block;margin-top:6px">Linked: <b>+' + esc(u.boundNumber) + '</b></span>' : '') + '</div></div>';
    }
    return '<div class="card rcard prem" data-unbox><div class="pf-t" style="color:#f5b417">' + ic('crown') + ' Are you a premium user?</div><div class="sub" style="margin-bottom:12px">Enter your premium bot number to unlock ' + o.more + '.</div>' +
      '<div class="btns"><input class="inp" data-un type="tel" inputmode="numeric" placeholder="e.g. 254726476468" autocomplete="off" style="flex:2;height:50px"><button class="btn gold tap" data-unlock style="flex:1;height:50px">' + ic('lock') + ' Unlock</button></div></div>';
  }
  /* the line above the premium card: coin balance with a + (top up), and either the Premium uses left (Premium) or "Get unlimited …?" (everyone else) */
  function balRow(o) {
    var u = KM.user; if (!u) return '';
    var d = o.d, left = d ? Math.max(0, d.limit - d.used) : 0;
    var lt = u.isPremium ? '<span class="bal-left">' + ic('crown') + ' <b>' + (d ? left + ' of ' + d.limit : o.free) + '</b> Premium ' + o.what + ' left today</span>' : '<button type="button" class="bal-up tap" data-premium>' + ic('crown') + ' Get unlimited ' + o.unl + '?</button>';
    return '<div class="bal-row">' + lt + '<div class="pill bal-pill tap" data-buycoins role="button" aria-label="Add coins"><span class="coin">KM</span><span>' + KM.bal(u.coins) + '</span><span class="plus">' + ic('plus') + '</span></div></div>';
  }
  function wireUnlock(root, done) {
    var b = $('[data-unlock]', root); if (b) b.onclick = function () { unlock($('[data-un]', root).value, b, done); };
    var i = $('[data-un]', root); if (i) i.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); b.click(); } };
  }
  /* coins card: earn / buy / redeem */
  function coinsCard() {
    return '<div class="card pf-coins rise" style="margin-top:18px"><div class="pc-top"><span class="coin lg">KM</span><div><small>YOUR COINS</small><b data-cb2>' + KM.bal(KM.user ? KM.user.coins : 0) + '</b></div></div>' +
      '<div class="note" style="margin:10px 2px 12px">Each send costs 1–6 coins by amount after your Premium uses (see the prices below).</div>' +
      '<div class="svc-ac"><button class="tap" data-go="spin">' + ic('gift') + '<span>Earn coins<small>by tasks</small></span></button><button class="tap" data-buycoins>' + ic('wallet') + '<span>Buy<small>coins</small></span></button><button class="tap" data-redeem>' + ic('hash') + '<span>Redeem<small>a code</small></span></button></div></div>';
  }
  function wireCoins(root) { var r = $('[data-redeem]', root); if (r) r.onclick = KM.openRedeem; }
  function bindBal(scr) { return KM.on('user', function () { var c = $('[data-cb2]', scr); if (c) c.textContent = KM.bal(KM.user ? KM.user.coins : 0); }); }

  /* Amount slider: starts on 100; free accounts stop at 1,000 (the rest of the line is dimmed + locked). Price by size, see the prices card. */
  var TIERS = [[500, 1], [1000, 2], [2000, 3], [3000, 4], [4000, 5], [5000, 6]];
  function coinsFor(n) { for (var i = 0; i < TIERS.length; i++) if (n <= TIERS[i][0]) return TIERS[i][1]; return 6; }
  function amtLimit(max) { return KM.user && KM.user.isPremium ? max : Math.min(max, 1000); }
  var AMT_CSS = '.amt2{position:relative;padding-top:4px}.amt2-r{-webkit-appearance:none;appearance:none;width:100%;height:28px;background:transparent;margin:0;position:relative;z-index:1}' +
    '.amt2-r::-webkit-slider-runnable-track{height:12px;border-radius:8px;background:linear-gradient(90deg,var(--p) calc(14px + var(--pct,0)*(100% - 28px)),rgba(128,128,128,.3) calc(14px + var(--pct,0)*(100% - 28px)))}' +
    '.amt2-r::-moz-range-track{height:12px;border-radius:8px;background:linear-gradient(90deg,var(--p) calc(14px + var(--pct,0)*(100% - 28px)),rgba(128,128,128,.3) calc(14px + var(--pct,0)*(100% - 28px)))}' +
    '.amt2-r::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;border-radius:50%;background:#fff;border:4px solid var(--p);margin-top:-8px;box-shadow:0 2px 8px rgba(0,0,0,.35)}' +
    '.amt2-r::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:#fff;border:4px solid var(--p)}' +
    '.amt2-lk{position:absolute;left:calc(28px + var(--lim,1)*(100% - 28px));right:0;top:10px;height:16px;z-index:2;cursor:pointer;border-radius:0 8px 8px 0;overflow:hidden;background:repeating-linear-gradient(135deg,rgba(90,90,90,.85) 0 5px,rgba(60,60,60,.85) 5px 10px);color:#f5b417;font-size:10px;font-weight:800;letter-spacing:.4px;display:flex;align-items:center;justify-content:center;white-space:nowrap}' +
    '.amt2-sc{position:relative;height:36px;margin-top:2px;font-size:11px;line-height:1.25}.amt2-sc span{position:absolute;top:8px;opacity:.75}.amt2-sc .l{left:0}.amt2-sc .r{right:0;text-align:right}' +
    '.amt2-sc .m{left:clamp(34px,calc(14px + var(--lim,.5)*(100% - 28px)),calc(100% - 34px));transform:translateX(-50%);text-align:center;opacity:1}.amt2-sc i{position:absolute;top:0;left:calc(13px + var(--lim,.5)*(100% - 28px));width:2px;height:8px;background:#f5b417;border-radius:2px}' +
    '.amt2-sc b{display:block;font-size:12px}.amt2-sum{margin-top:6px;padding:10px 12px;border-radius:12px;background:rgba(245,158,11,.08);border:1px solid rgba(245,158,11,.28);font-size:13.5px;line-height:1.45}' +
    '.amt2-lknote{margin-top:8px;font-size:12.5px;line-height:1.45;color:#f5b417}' +
    '.pc2-row{display:flex;align-items:center;justify-content:space-between;padding:10px 12px;margin-top:7px;border-radius:12px;border:1px solid rgba(128,128,128,.25);background:rgba(128,128,128,.07);font-size:14px}' +
    '.pc2-row b{padding:3px 11px;border-radius:100px;background:rgba(245,158,11,.14);color:#f5b417;font-size:12.5px}' +
    '.pc2-div{display:flex;align-items:center;gap:10px;margin:16px 0 8px;color:#f5b417;font-size:11.5px;font-weight:800;letter-spacing:1.4px}.pc2-div:before,.pc2-div:after{content:"";flex:1;height:1px;background:linear-gradient(90deg,transparent,rgba(245,180,23,.6),transparent)}' +
    '.pc2-li{display:flex;gap:9px;align-items:flex-start;font-size:13.5px;line-height:1.4;margin-top:8px}.pc2-li i{color:#f5b417;margin-top:2px;font-style:normal}';
  function amtCss() { if (document.getElementById('eh-amt-css')) return; var st = document.createElement('style'); st.id = 'eh-amt-css'; st.textContent = AMT_CSS; document.head.appendChild(st); }
  function amountRow(id, max) {
    if (max < 2) return ''; amtCss();
    var noun = id === 'cr' ? 'reactions' : 'votes';
    return '<div class="fld" data-amt-row><span>Drag to select amount of ' + (id === 'cr' ? 'reactions' : 'votes') + ' <b data-av style="color:var(--tx);float:right;text-transform:none;font-size:17px">0</b></span>' +
      '<div style="display:flex;align-items:center;gap:10px"><div style="flex:1"></div><button type="button" class="btn alt tap" data-amax style="padding:6px 12px;font-size:12px">Max</button></div>' +
      '<div class="amt2" data-box><input type="range" class="amt2-r" min="1" max="' + max + '" value="1" step="1" data-amt><div class="amt2-lk" data-lock>PREMIUM</div>' +
      '<div class="amt2-sc"><i data-tick></i><span class="l"><b>0</b></span><span class="m" data-mid></span><span class="r" data-end></span></div></div>' +
      '<div class="amt2-sum" data-acost></div></div>';
  }
  /* a multi-answer poll with several options ticked counts as that many votes: prices and Premium uses × that number */
  function optMult(root) { var n = $$('input[name=cvOpt]:checked', root).length; return n > 1 ? n : 1; }
  function ckSync(root) { var i = $('[data-amt]', root), m = optMult(root), k = coinsFor(Math.min(i ? Number(i.value) : 1, 5000)) * m; $$('[data-ck]', root).forEach(function (e) { e.textContent = k; }); $$('[data-uses]', root).forEach(function (e) { e.textContent = (Number(i ? i.value : 1) > 5000 ? 2 : 1) * m; }); $$('[data-usew]', root).forEach(function (e) { e.textContent = ((Number(i ? i.value : 1) > 5000 ? 2 : 1) * m) === 1 ? 'Premium use' : 'Premium uses'; }); }
  function amountVal(root) { var i = $('[data-amt]', root); return i ? Number(i.value) : undefined; }
  function bindAmount(root, btnSel, label, noun, freeLeft) {
    var i = $('[data-amt]', root); if (!i) return;
    if (!i.dataset.init) { i.dataset.init = '1'; i.value = String(Math.min(100, amtLimit(Number(i.max)))); }
    var paint = function () {
      var max = Number(i.max), lim = amtLimit(max), n = Number(i.value), prem = KM.user && KM.user.isPremium, locked = lim < max;
      if (n > lim) { n = lim; i.value = String(lim); }   /* free accounts: over-dragging just stops at the limit, quietly */
      $('[data-av]', root).textContent = KM.fmt(n);
      var box = $('[data-box]', root); box.style.setProperty('--pct', (n / max).toFixed(4)); box.style.setProperty('--lim', (lim / max).toFixed(4));
      $('[data-lock]', root).style.display = locked ? '' : 'none'; $('[data-tick]', root).style.display = locked ? '' : 'none';
      $('[data-lock]', root).innerHTML = ic('lock') + ' PREMIUM'; $('[data-lock]', root).onclick = function () { if (KM.openPremium) KM.openPremium(); };
      $('[data-mid]', root).innerHTML = locked ? '<b>' + KM.fmt(lim) + '</b>your limit' : '';
      $('[data-end]', root).innerHTML = '<b>' + KM.fmt(max) + '</b>' + (locked ? 'Premium can send' : 'available');
      var m = optMult(root), k = coinsFor(Math.min(n, 5000)) * m, xo = m > 1 ? ' <span style="opacity:.75">for ' + m + ' options</span>' : '';
      /* a Premium account with Premium uses left is never charged coins: say "Premium use", not a coin price */
      var left = prem && freeLeft && !$('[data-um="coin"].on', root) ? freeLeft() : 0, need = (n > 5000 ? 2 : 1) * m, coin = '<b style="color:#f5b417">' + k + ' coin' + (k === 1 ? '' : 's') + '</b>' + xo;
      $('[data-acost]', root).innerHTML = prem && left > 0
        ? (left >= need ? 'Sending <b>' + KM.fmt(n) + '</b> ' + noun + ' · uses <b style="color:#4ade80">' + need + ' Premium use' + (need === 1 ? '' : 's') + '</b>' + xo : m > 1 ? 'Sending <b>' + KM.fmt(n) + '</b> ' + noun + ' for ' + m + ' options needs <b style="color:#f87171">' + need + ' Premium uses</b> — you have ' + left + ' left. Deselect an option, or pay with coins.' : 'Sending <b>' + KM.fmt(n) + '</b> ' + noun + ' · you have <b style="color:#4ade80">1 Premium use</b> left, it sends up to 5,000 with it')
        : (prem && n > 5000 ? 'Sending <b>5,000</b> ' + noun + ' · uses ' + coin + ' <span style="opacity:.7">(coins cover up to 5,000)</span>' : 'Sending <b>' + KM.fmt(n) + '</b> ' + noun + ' · uses ' + coin);
      ckSync(root);
      var b = btnSel && $(btnSel, root); if (b && !b.classList.contains('busy') && !b.classList.contains('wait')) b.innerHTML = ic(label[0]) + ' ' + label[1] + ' (' + KM.fmt(n) + ')';
    };
    i.oninput = paint; root.__amtPaint = paint;
    $('[data-amax]', root).onclick = function () { i.value = String(amtLimit(Number(i.max))); paint(); };
    paint();
  }
  function pricesCard(what, noun, perDay, dayWord) {
    amtCss();
    return '<div class="card" style="margin-top:14px"><div class="h1" style="font-size:15px">' + ic('coin') + ' ' + what + ' prices</div><div class="note" style="margin:2px 0 4px">Pick an amount and the price follows it. Free accounts send up to 1,000 at a time.</div>' +
      [['1 – 500', '1 coin'], ['501 – 1,000', '2 coins'], ['1,001 – 2,000', '3 coins'], ['2,001 – 3,000', '4 coins'], ['3,001 – 4,000', '5 coins'], ['4,001 – 5,000', '6 coins']].map(function (r) { return '<div class="pc2-row"><span>' + r[0] + ' ' + noun + '</span><b>' + r[1] + '</b></div>'; }).join('') +
      '<div class="pc2-div"><span>' + ic('crown') + ' PREMIUM</span></div>' +
      '<div class="pc2-li"><span style="color:#f5b417">' + ic('check') + '</span><span>Send up to <b>5,000 ' + noun + '</b> at a time with coins</span></div>' +
      '<div class="pc2-li"><span style="color:#f5b417">' + ic('check') + '</span><span>Up to <b>' + perDay + ' ' + dayWord + ' per day</b> free — any size, 2 uses above 5,000</span></div></div>';
  }

  /* ═════════ Channel React ═════════ */
  var RHERO = { g1: '#ff6aa8', g2: '#e11d63', icon: 'heart', title: 'Channel React', sub: 'Send free WhatsApp channel reactions to any post. Pick the emojis, choose an amount and boost your channel with real bots.', video: 'channel-react' };
  var VHERO = { g1: '#60a5fa', g2: '#2563eb', icon: 'poll', title: 'Poll Voting', sub: 'Send votes to any WhatsApp channel poll and push your option to the top.', video: 'poll-vote' };

  /* Protected channels (set by the admin): prove you own the channel by putting your code in its description before using Channel React / Poll Voting. */
  function guardGate(link, host) {
    return KM.api('/api/channel-guard/check', { method: 'POST', body: { link: link } }).then(function (r) {
      var d = r.d || {}; if (!d.success || !d.guarded || d.verified || !host) return true;
      host.innerHTML = '<div class="card" style="border-color:rgba(239,68,68,.45);background:rgba(239,68,68,.07)"><b>' + ic('lock') + ' Oops, you do not have the right to use this channel' + (d.name ? ' (' + esc(d.name) + ')' : '') + '</b>' +
        '<div class="note" style="margin:6px 0 10px">Please confirm you are the owner. Put this code in your channel description, save it, then press Verify.</div>' +
        '<div style="display:flex;gap:8px;align-items:center;margin-bottom:10px"><code style="flex:1;padding:10px 12px;border-radius:10px;border:1px dashed var(--line);font-weight:800;letter-spacing:.06em;overflow-wrap:anywhere">' + esc(d.code) + '</code><button type="button" class="btn sm alt tap" data-gcopy>' + ic('copy') + ' Copy</button></div>' +
        '<button type="button" class="btn block tap" data-gverify>' + ic('check') + ' I have put it — Verify</button><div class="note err" data-gmsg style="margin-top:8px"></div></div>';
      $('[data-gcopy]', host).onclick = function () { try { navigator.clipboard.writeText(d.code); KM.toast('Code copied', 'ok'); } catch (_) {} };
      $('[data-gverify]', host).onclick = function () {
        var b = this; b.classList.add('busy'); $('[data-gmsg]', host).textContent = '';
        KM.api('/api/channel-guard/verify', { method: 'POST', body: { link: link }, timeout: 60000 }).then(function (r2) {
          b.classList.remove('busy'); var x = r2.d || {};
          if (x.success && x.verified) { host.innerHTML = ''; KM.toast('Verified — you can continue', 'ok'); } else $('[data-gmsg]', host).textContent = x.error || 'Could not verify';
        });
      };
      return false;
    }).catch(function () { return true; });
  }
  /* The channel card under a pasted link (Channel React and Poll Vote): the channel from any link shape (a post link,
     one copied from a channel a post was forwarded to, www., extra bits at the end), its picture, name and "4.5K followers". */
  var chPrevSeq = 0;
  function chPreview(input, box) {
    var t = null;
    input.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () {
        var m = (input.value || '').match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]{10,})/i);
        if (!m) { box.hidden = true; return; }
        var seq = ++chPrevSeq; box.hidden = false;
        $('[data-pn]', box).textContent = 'Looking up the channel…'; $('[data-pf]', box).textContent = '';
        fetch('https://flat-king-b0cd.KING MD1.workers.dev?url=' + encodeURIComponent('https://whatsapp.com/channel/' + m[1])).then(function (r) { return r.json(); }).catch(function () { return null; }).then(function (d) {
          if (seq !== chPrevSeq) return;
          $('[data-pn]', box).textContent = (d && d.name) || 'WhatsApp Channel';
          $('[data-pf]', box).textContent = d && d.followers ? d.followers + ' followers' : '';
          $('[data-pav]', box).innerHTML = d && /^https:\/\//.test(d.image || '') ? '<img src="' + esc(d.image) + '" alt="" onerror="this.remove()">' : ic('chat');
        });
      }, 400);
    });
  }
  var CH_CARD = '<div class="card ch-prev" data-prev hidden><div class="ch-av" data-pav></div><div style="min-width:0"><b data-pn></b><small data-pf></small></div></div>';

  KM.screen('react', { mount: function (scr) {
    var f = KM.frame(scr, { bar: 'push', title: 'Channel React', sub: 'Reactions for any channel post', icon: 'heart', ia: '#ff6aa8', ib: '#e11d63' }), body = f.body, alive = true, sel = [], timer = null, nextAt = 0, st = {}, cf = null, ar = null, arT = null, prevT = null;
    var off = KM.on('user', function () { if (alive) { premBox(); hint(); } }), off2 = bindBal(scr);
    var gone = function () { alive = false; clearInterval(timer); clearInterval(arT); off(); off2(); };
    if (!KM.token) { guest(); return { destroy: gone }; }
    body.innerHTML = '<div class="skb" style="height:150px;border-radius:26px"></div><div class="skb" style="height:110px;margin-top:14px"></div><div class="skb" style="height:230px;margin-top:14px"></div>';
    KM.pageOn('channelReact').then(function (ok) { if (!ok) return maint(body, 'Channel React'); KM.refreshUser().then(function () { shell(); loadStatus(); autoLoad(); }); });

    function guest() {
      body.innerHTML = hero(RHERO) + '<div class="card rise" style="text-align:center;padding:22px 18px;margin-top:14px"><div class="sub" style="margin-bottom:14px">Sign in to send reactions to a channel post.</div><button class="btn block tap" data-login>' + ic('user') + ' Sign in to continue</button></div>';
      wireHow(body);
    }
    function shell() {
      body.innerHTML = hero(RHERO) + KM.adCard() + '<div data-bal style="margin-top:14px"></div><div data-rform></div><div data-pw></div>' +
        '<div class="sec"><h3>More</h3></div><div class="grp"><div class="row tap" data-openauto><div class="ri" style="--a:#fbbf24;--b:#d97706">' + ic('crown') + '</div><div class="rt"><b>Channel Auto React</b><small>New posts on your channel get reactions by themselves</small></div><span class="chip" style="color:#f5b417;border-color:rgba(245,180,23,.5);background:rgba(245,180,23,.1)">PREMIUM</span>' + ic('chevR', 'chev') + '</div></div>' + coinsCard();
      wireHow(body); wireCoins(body); premBox(); reactPane(); KM.mountAds(body);
      $('[data-openauto]', body).onclick = openAuto;
    }
    function premBox() {
      var bal = $('[data-bal]', body), box = $('[data-pw]', body); if (!box || (document.activeElement && box.contains(document.activeElement) && /INPUT/.test(document.activeElement.tagName))) return;
      var u = KM.user || {}; var po = { d: u.isPremium && st.premium ? { limit: st.dailyLimit, used: st.dailyUsed, reset: Date.parse(st.dailyResetAt) } : null, free: 10, what: 'Channel Reacts', more: 'more reactions and Channel Auto React', unl: 'Channel React' }; if (bal) bal.innerHTML = balRow(po); box.innerHTML = premCard(po);
      box.style.marginTop = '14px'; wireUnlock(box, function () { loadStatus(); autoLoad(); });
    }

    function loadStatus() {
      KM.api('/api/channel-react/status').then(function (r) { var d = r.d; if (!d.success) return; st = d; if (KM.user) KM.user.isPremium = !!d.premium; if (d.refillPrice) KM.refillPrice = d.refillPrice;
        setNext(d.nextAt ? Date.parse(d.nextAt) : 0); if (alive) { premBox(); reactPane(true); } });
    }
    function setNext(ts) { nextAt = ts && ts > Date.now() ? ts : 0; if (nextAt) KM.ls.set('eh_cr_next', String(nextAt)); else KM.ls.del('eh_cr_next'); run(); }
    function run() {
      clearInterval(timer); var btn = $('[data-send]', body); if (!btn) return;
      var tick = function () { btn = $('[data-send]', body); if (!btn) { clearInterval(timer); return; } var left = nextAt - Date.now();
        if (left <= 0) { clearInterval(timer); nextAt = 0; KM.ls.del('eh_cr_next'); btn.innerHTML = ic('send') + ' Send reactions'; btn.classList.remove('wait'); var ai = $('[data-amt]', body); if (ai) ai.dispatchEvent(new Event('input')); return; }
        btn.classList.add('wait'); btn.innerHTML = ic('clock') + ' Next react in ' + fmtT(left); };
      tick(); if (nextAt) timer = setInterval(tick, 1000);
    }
    function hint() {
      var h = $('[data-hint]', body), u = KM.user, dd = st.premium ? { limit: st.dailyLimit, used: st.dailyUsed } : null; if (!h || !u) return;
      var remaining = u.channelReactProRemaining || 0, total = u.channelReactProTotal || 0, hasFree = remaining > 0 && !u.isPremium, mode = ($('[data-um].on', body) || {}).dataset ? $('[data-um].on', body).dataset.um : 'free', premFree = u.isPremium && dd && dd.used < dd.limit;
      var um = $('[data-um-row]', body); if (um) um.hidden = !(hasFree || premFree);
      if (hasFree && mode === 'free' && !premFree) h.innerHTML = '<span class="okc">' + ic('star') + '</span> This submission uses a <b class="okc">Premium use</b> (' + remaining + '/' + total + ' left)';
      else if (premFree && mode !== 'coin') h.innerHTML = '<span style="color:#f5b417">' + ic('crown') + '</span> Premium: this react uses <b>1 Premium use</b> · ' + (dd.limit - dd.used) + ' of ' + dd.limit + ' Premium reacts left today';
      else if (u.isPremium && dd && mode !== 'coin') h.innerHTML = '<span class="warn">' + ic('warn') + '</span> You used your ' + dd.limit + ' Premium reacts today. This react costs <b><span data-ck>1</span> coin(s)</b> — or <a data-refill style="color:var(--p);font-weight:800">refill your Premium uses</a>.';
      else h.innerHTML = '<span class="coin" style="width:20px;height:20px;font-size:8px;vertical-align:middle">KM</span> You will be debited <b style="color:var(--wa)"><span data-ck>1</span> KM coin(s)</b> for this send.';
      var rf = $('[data-refill]', h); if (rf) rf.onclick = function () { KM.openRefill('cr'); }; ckSync(body);
    }
    function reactPane(keep) {
      var pane = $('[data-rform]', body); if (!pane) return; var u = KM.user || {}, link = keep && $('[data-link]', pane) ? $('[data-link]', pane).value : '', custom = keep && $('[data-custom]', pane) ? !$('[data-custom]', pane).hidden : false;
      pane.innerHTML =
        '<form data-form class="card" autocomplete="off" novalidate>' +
          '<label class="fld"><span>Channel post link</span><div class="inwrap"><span class="pre">' + ic('link') + '</span><input class="inp" data-link type="url" placeholder="https://whatsapp.com/channel/.../123456" value="' + esc(link) + '" autocapitalize="none"></div></label>' +
          CH_CARD +
          '<div class="fld"><span>Reaction emojis</span><div class="seg" data-rm><button type="button" data-m="auto" class="' + (custom ? '' : 'on') + '">Auto (random)</button><button type="button" data-m="custom" class="' + (custom ? 'on' : '') + '">Choose emojis</button></div></div>' +
          '<div data-auto-note class="note" style="margin:-4px 4px 14px"' + (custom ? ' hidden' : '') + '>Random reactions are chosen for every post.</div>' +
          '<div data-custom' + (custom ? '' : ' hidden') + ' style="margin-bottom:14px"><div class="emo" data-grid></div><div class="btns" style="margin-top:10px"><input class="inp" data-ce placeholder="Type or paste an emoji" style="flex:2"><button type="button" class="btn alt tap" data-add>Add</button></div><div class="chips" data-chips style="margin-top:10px"></div></div>' +
          amountRow('cr', st.maxBots || 0) +
          '<div data-cf style="display:none;justify-content:center;margin-bottom:14px"></div>' +
          '<div class="seg" data-um-row hidden style="margin-bottom:12px"><button type="button" data-um="free" class="on">Use a Premium use</button><button type="button" data-um="coin">Pay with coins</button></div>' +
          '<div class="card hintbox" data-hint style="font-size:13px;line-height:1.5;margin-bottom:14px"></div>' +
          KM.altchaBox('[data-send]') + '<button class="btn block tap" type="submit" data-send>' + ic('send') + ' Send reactions</button><div data-note class="note"></div></form><div data-result style="margin-top:14px"></div>' + pricesCard('Channel React', 'reactions', 10, 'Channel Reacts');
      cf = cfBox($('[data-cf]', pane)); bindAmount(pane, '[data-send]', ['send', 'Send reactions'], 'reactions', function () { return st.premium ? Math.max(0, (st.dailyLimit || 0) - (st.dailyUsed || 0)) : 0; });
      var grid = $('[data-grid]', pane), chips = $('[data-chips]', pane);
      function paintEmo() { grid.innerHTML = TOP.map(function (e) { return '<button type="button" class="ep' + (sel.indexOf(e) >= 0 ? ' on' : '') + '" data-e="' + e + '">' + e + '</button>'; }).join(''); chips.innerHTML = sel.length ? sel.map(function (e) { return '<span class="chip on" data-rmv="' + e + '">' + e + ' ×</span>'; }).join('') : '<span class="note" style="margin:0">None — Auto will be used if empty</span>';
        $$('[data-e]', grid).forEach(function (b) { b.onclick = function () { var e = b.dataset.e, i = sel.indexOf(e); if (i >= 0) sel.splice(i, 1); else { if (sel.length >= 5) return KM.toast('Max 5 emojis allowed'); sel.push(e); } paintEmo(); }; });
        $$('[data-rmv]', chips).forEach(function (c) { c.onclick = function () { sel.splice(sel.indexOf(c.dataset.rmv), 1); paintEmo(); }; }); }
      paintEmo();
      $('[data-add]', pane).onclick = function () { var inp = $('[data-ce]', pane), chars = Array.from(inp.value.trim()).filter(function (c) { return c.trim(); }); var added = 0; chars.forEach(function (c) { if (sel.length < 5 && sel.indexOf(c) < 0) { sel.push(c); added++; } }); if (!added && chars.length) KM.toast(sel.length >= 5 ? 'Max 5 emojis allowed' : 'Already added'); inp.value = ''; paintEmo(); };
      $$('[data-m]', pane).forEach(function (b) { b.onclick = function () { var c = b.dataset.m === 'custom'; $$('[data-m]', pane).forEach(function (x) { x.classList.toggle('on', x === b); }); $('[data-custom]', pane).hidden = !c; $('[data-auto-note]', pane).hidden = c; }; });
      $$('[data-um]', pane).forEach(function (b) { b.onclick = function () { $$('[data-um]', pane).forEach(function (x) { x.classList.toggle('on', x === b); }); hint(); var ai = $('[data-amt]', pane); if (ai) ai.dispatchEvent(new Event('input')); }; });
      chPreview($('[data-link]', pane), $('[data-prev]', pane));
      if (link) $('[data-link]', pane).dispatchEvent(new Event('input'));
      $('[data-form]', pane).onsubmit = send; hint(); run();
      var note = $('[data-note]', pane); if (note && !u.isPremium) { var n = st.freeLimit != null ? st.freeLimit : 1; note.innerHTML = n === 0 ? 'Channel React is for <b>Premium accounts</b> right now.' : 'Free accounts can react ' + n + ' time' + (n === 1 ? '' : 's') + ' a day. Premium gets 10 reacts a day, 1 minute apart.'; }
    }
    function send(e) {
      e.preventDefault(); var _p = $('[data-rform]', body), _l = $('[data-link]', _p).value.trim(); if (!_l) return KM.toast('Enter a channel post link', 'er');
      guardGate(_l, $('[data-result]', _p)).then(function (ok) { if (ok) send0(e); });
    }
    function send0(e) {
      e.preventDefault(); var pane = $('[data-rform]', body), link = $('[data-link]', pane).value.trim(), u = KM.user || {}; if (!link) return KM.toast('Enter a channel post link', 'er');
      var custom = $('[data-custom]', pane) && !$('[data-custom]', pane).hidden, emoji = null, random = true; if (custom && sel.length) { emoji = sel.join(','); random = false; }
      if (nextAt > Date.now()) { if (u.isPremium) KM.toast('Premium: next react in ' + fmtT(nextAt - Date.now())); else KM.openPremium(); return; }
      var dd = st.premium ? { limit: st.dailyLimit, used: st.dailyUsed } : null;
      if (u.isPremium && dd && dd.used >= dd.limit && KM.ss.get('eh_rf_coins') !== new Date().toISOString().slice(0, 10)) { KM.openRefill('cr', function () { send(e); }); return; }
      var btn = $('[data-send]', pane), res = $('[data-result]', pane); btn.classList.add('busy'); res.innerHTML = '<div class="skb" style="height:56px"></div>';
      var hasFree = (u.channelReactProRemaining || 0) > 0, premFreeNow = !!(u.isPremium && dd && dd.used < dd.limit), useMode = (hasFree || premFreeNow) ? (($('[data-um].on', pane) || {}).dataset || {}).um || 'free' : 'free';
      var alt;
      KM.altchaPayload(pane).then(function (p) { alt = p; return cf.ensure(); }).then(function (cfTok) {
        if (!alt) { btn.classList.remove('busy'); res.innerHTML = ''; KM.toast('Tick “I’m not a robot” first', 'er'); return; }
        if (cf.needed() && !cfTok) { btn.classList.remove('busy'); res.innerHTML = ''; return; }
        return KM.api('/api/channel-react', { method: 'POST', body: { link: link, emoji: emoji, random: random, useMode: useMode, cfToken: cfTok, altcha: alt, amount: amountVal(pane) }, timeout: 90000 }).then(function (r) {
          btn.classList.remove('busy'); var d = r.d || {}; cf.reset();
          if (d.success) {
            var used = d.emojisUsed ? d.emojisUsed.join(' ') : (emoji || 'random'); KM.buzz(25);
            res.innerHTML = '<div class="card" style="border-color:rgba(34,197,94,.45);background:rgba(34,197,94,.07)"><b class="okc">' + ic('check') + ' Done!</b><div class="sub" style="margin-top:6px">' + (d.reactionsSent > 0 ? KM.fmt(d.reactionsSent) + ' reaction' + (d.reactionsSent === 1 ? '' : 's') + ' sent using: ' + esc(used) : 'Your reactions with ' + esc(used) + ' are on the way.') + '</div></div>';
            if (d.premium && st.premium) st.dailyUsed = d.dailyUsed; loadStatus(); KM.refreshUser(); setNext(d.nextAt ? Date.parse(d.nextAt) : 0);
            KM.sheet({ onClose: function () { if (KM.maybeRate) KM.maybeRate('channel-react'); }, title: 'Reactions sent!', html: '<div style="text-align:center;padding:4px 0 8px"><div class="pm-crown" style="background:linear-gradient(135deg,#34d399,#059669);color:#fff">' + ic('check') + '</div><div class="sub" style="margin-top:14px;font-size:15px;color:var(--tx)">' + (d.reactionsSent > 0 ? KM.fmt(d.reactionsSent) + ' reaction' + (d.reactionsSent === 1 ? '' : 's') + ' sent with ' + esc(used) : 'Your reactions with ' + esc(used) + ' are on the way') + '</div>' + (d.nextAt ? '<div class="note">Next react in <b data-tm>' + fmtT(Date.parse(d.nextAt) - Date.now()) + '</b></div>' : '') + '</div><button class="btn block tap" data-ok>Done</button>' }).el.querySelector('[data-ok]').onclick = function () { KM.closeSheets(); };
          } else if (d.cooldown) { res.innerHTML = ''; setNext(d.nextAt ? Date.parse(d.nextAt) : 0); if (u.isPremium) KM.toast(d.error || 'Please wait'); else KM.openPremium(); }
          else res.innerHTML = '<div class="card" style="border-color:rgba(239,68,68,.45);background:rgba(239,68,68,.07)"><b class="err">' + ic('warn') + ' ' + esc(d.error || 'Failed') + '</b></div>';
        });
      }).catch(function () { btn.classList.remove('busy'); res.innerHTML = '<div class="card err">Network error</div>'; });
    }

    /* Auto React (Premium): a card on this page, locked until the account is Premium */
    function arCall(path, b) { return KM.api(path, b === undefined ? {} : { method: 'POST', body: b }).then(function (r) { var d = r.d; if (!d || d.success === false) throw new Error((d && d.error) || (r.net ? 'No connection — check your network and try again.' : 'Failed')); return d; }); }
    var autoSheet = null;
    function openAuto() {   // Channel Auto React lives in its own window, not on the Channel React page
      if (autoSheet) return;
      autoSheet = KM.sheet({ title: 'Channel Auto React', full: true, html: '<div data-auto></div>', onClose: function () { autoSheet = null; clearInterval(arT); } });
      autoLoad();
    }
    function autoLoad(quiet) {
      var pane = autoSheet ? $('[data-auto]', autoSheet.el) : null; if (!pane) return;
      if (!quiet) pane.innerHTML = '<div class="card"><div class="skb" style="height:16px;width:55%"></div><div class="skb" style="height:12px;width:90%;margin-top:12px"></div><div class="skb" style="height:46px;margin-top:14px"></div></div>';
      arCall('/api/autoreact').then(function (d) {
        ar = d; if (!alive) return;
        if (!d.premium) {
          clearInterval(arT);
          pane.innerHTML = '<div class="card ar-lock"><div class="pm-crown">' + ic('lock') + '</div><div class="h1" style="font-size:21px;margin-top:12px">Premium feature</div><div class="sub" style="margin:8px 0 16px">Add your channel once. Every new post you make gets your reactions automatically — no bot needed.</div><button class="btn gold block tap" data-arun>' + ic('key') + ' Enter my premium number</button><button class="btn alt block tap" data-arget style="margin-top:10px">' + ic('crown') + ' Get Premium</button></div>';
          $('[data-arun]', pane).onclick = function () { if (autoSheet) autoSheet.close(); var i = $('[data-un]', body); if (i) { KM.reveal(i, 'center'); setTimeout(function () { i.focus({ preventScroll: true }); }, 350); } };
          $('[data-arget]', pane).onclick = function () { KM.openPremium(); };
          return;
        }
        var chans = d.channels || [], max = d.max || 3, left = Math.max(0, d.usage.limit - d.usage.used);
        pane.innerHTML = '<div class="sub" style="margin:0 2px 12px">Add your channel once. Every new post you make gets your reactions automatically.</div><div class="sec" style="margin-top:6px"><h3>Your channels <span style="color:var(--t2);font-weight:600;font-size:15px">' + chans.length + '/' + max + '</span></h3><span class="chip" style="color:#f5b417;border-color:rgba(245,180,23,.5);background:rgba(245,180,23,.1)">' + ic('bolt') + ' <b>' + left + '</b> of ' + d.usage.limit + ' left</span></div>' +
          (chans.length ? '<div class="grp">' + chans.map(function (c) { return '<div class="row"><div class="ch-av">' + (c.image ? '<img src="' + esc(c.image) + '" alt="" onerror="this.remove()">' : ic('chat')) + '</div><div class="rt"><b>' + esc(c.name || 'WhatsApp channel') + '</b><small>' + (c.emojis || []).join(' ') + '</small></div><label class="sw"><input type="checkbox" data-tg="' + esc(c.id) + '"' + (c.enabled ? ' checked' : '') + '><i></i></label><button class="ibtn tap" data-ed="' + esc(c.id) + '" aria-label="Edit">' + ic('edit') + '</button></div>'; }).join('') + '</div>' : '<div class="empty"><div class="ei">' + ic('chat') + '</div><b>No channel yet</b><p>Add your channel and every new post gets reactions automatically.</p></div>') +
          (chans.length < max ? '<button class="btn block tap" data-addch style="margin-top:14px">' + ic('plus') + ' Add channel</button>' : '<div class="note" style="text-align:center">You have added the most (' + max + ').</div>') +
          '<div class="sec"><h3>History today</h3><a data-rl>Refresh</a></div><div class="grp">' + ((d.log || []).length ? d.log.map(logRow).join('') : '<div class="row"><div class="rt"><small>No posts yet today. New posts in your channels will show here.</small></div></div>') + '</div><div class="note">Each new post uses one of your Premium reacts. The list is cleared every day.</div>';
        $$('[data-tg]', pane).forEach(function (c) { c.onchange = function () { var id = c.dataset.tg; KM.swSave(c, 'ar:' + id, function (v) { return arCall('/api/autoreact/toggle', { id: id, enabled: v }); }, function (v) { return v ? 'Channel is ON' : 'Channel is OFF — your settings are kept'; }); }; });
        $$('[data-ed]', pane).forEach(function (b) { b.onclick = function () { edit(chans.filter(function (x) { return x.id === b.dataset.ed; })[0]); }; });
        var ad = $('[data-addch]', pane); if (ad) ad.onclick = function () { edit(null); }; $('[data-rl]', pane).onclick = function () { autoLoad(true); };
        clearInterval(arT); arT = setInterval(function () { if (!alive) clearInterval(arT); else if (!document.hidden) autoLoad(true); }, 20000);
      }).catch(function (e) { pane.innerHTML = '<div class="empty"><b>' + esc(e.message || 'Could not load') + '</b></div>'; });
    }
    function logRow(l) { var ico = { reacted: ['check', '#4ade80'], pending: ['clock', 'var(--t2)'], limit: ['warn', '#fbbf24'], failed: ['x', '#f87171'] }[l.status] || ['clock', 'var(--t2)'], t = l.at ? new Date(l.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
      var what = l.status === 'reacted' ? KM.fmt(l.reactions || 0) + ' reaction' + (l.reactions === 1 ? '' : 's') + ' sent' : l.status === 'limit' ? 'Out of reacts for today' : l.status === 'failed' ? 'Could not react' : 'Reacting…';
      return '<div class="row"><div class="rt"><b style="font-size:13.5px"><span style="color:' + ico[1] + '">' + ic(ico[0]) + '</span> ' + what + '</b><small>' + esc(l.channelName || l.name || '') + ' · ' + t + '</small></div></div>'; }
    function edit(c) {
      var emo = c ? (c.emojis || []).slice(0, 5) : [], name = c ? (c.name || '') : '', pt;
      var s = KM.sheet({ title: c ? 'Edit channel' : 'Add channel', full: true, html: '<label class="fld"><span>Your channel link</span><input class="inp" data-l type="url" placeholder="https://whatsapp.com/channel/…" value="' + esc(c ? c.link : '') + '" autocapitalize="none"></label><div class="card ch-prev" data-np ' + (c && c.name ? '' : 'hidden') + '><div class="ch-av" data-nav>' + (c && c.image ? '<img src="' + esc(c.image) + '" alt="">' : ic('chat')) + '</div><div><b data-nn>' + esc(name) + '</b></div></div><div class="fld" style="margin-top:14px"><span>Reactions (pick up to 5)</span><div class="chips" data-ch></div><div class="emo" data-g style="margin-top:10px"></div><div class="btns" style="margin-top:10px"><input class="inp" data-ce placeholder="Type or paste an emoji" style="flex:2"><button type="button" class="btn alt tap" data-add>Add</button></div></div><button class="btn block tap" data-sv>' + ic('check') + ' ' + (c ? 'Save changes' : 'Save channel') + '</button>' + (c ? '<button class="btn danger block tap" data-dl style="margin-top:10px">' + ic('trash') + ' Remove this channel</button>' : '') });
      var b = s.el;
      function paint() { $('[data-ch]', b).innerHTML = emo.length ? emo.map(function (e) { return '<span class="chip on" data-r="' + e + '">' + e + ' ×</span>'; }).join('') : '<span class="note" style="margin:0">None picked yet</span>'; $('[data-g]', b).innerHTML = TOP.map(function (e) { return '<button type="button" class="ep' + (emo.indexOf(e) >= 0 ? ' on' : '') + '" data-e="' + e + '">' + e + '</button>'; }).join('');
        $$('[data-e]', b).forEach(function (x) { x.onclick = function () { var e = x.dataset.e, i = emo.indexOf(e); if (i >= 0) emo.splice(i, 1); else { if (emo.length >= 5) return KM.toast('Up to 5 emojis'); emo.push(e); } paint(); }; }); $$('[data-r]', b).forEach(function (x) { x.onclick = function () { emo.splice(emo.indexOf(x.dataset.r), 1); paint(); }; }); }
      paint();
      $('[data-add]', b).onclick = function () { var v = $('[data-ce]', b).value.trim(); if (!v) return; var seg = (window.Intl && Intl.Segmenter) ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(v)).map(function (x) { return x.segment; }) : Array.from(v); var found = seg.filter(function (g) { return /\p{Extended_Pictographic}/u.test(g); }); if (!found.length) return KM.toast('That is not an emoji — use your phone keyboard\'s emoji', 'er'); found.forEach(function (g) { if (emo.length < 5 && emo.indexOf(g) < 0) emo.push(g); }); $('[data-ce]', b).value = ''; paint(); };
      $('[data-l]', b).oninput = function () { clearTimeout(pt); pt = setTimeout(function () { var link = $('[data-l]', b).value.trim(), m = link.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/), pv = $('[data-np]', b); if (!m) { pv.hidden = true; name = ''; return; } pv.hidden = false; $('[data-nn]', b).textContent = 'Looking up the channel…';
        fetch('https://flat-king-b0cd.KING MD1.workers.dev?url=' + encodeURIComponent('https://whatsapp.com/channel/' + m[1])).then(function (r) { return r.json(); }).then(function (d) { name = d && d.name ? String(d.name) : ''; $('[data-nn]', b).textContent = name || 'WhatsApp channel'; $('[data-nav]', b).innerHTML = d && /^https:\/\//.test(d.image || '') ? '<img src="' + esc(d.image) + '" alt="">' : ic('chat'); }).catch(function () { $('[data-nn]', b).textContent = 'WhatsApp channel'; }); }, 450); };
      $('[data-sv]', b).onclick = function (e) { var link = $('[data-l]', b).value.trim(); if (!link) return KM.toast('Paste your channel link', 'er'); if (!emo.length) return KM.toast('Pick at least one emoji', 'er'); var btn = e.currentTarget; btn.classList.add('busy');
        arCall('/api/autoreact/save', { id: c ? c.id : undefined, link: link, emojis: emo, name: name || undefined, enabled: c ? !!c.enabled : true }).then(function () { KM.toast(c ? 'Channel updated ✓' : 'Channel added ✓', 'ok'); s.close(); autoLoad(true); }).catch(function (er) { btn.classList.remove('busy'); KM.toast(er.message || 'Failed', 'er'); }); };
      var dl = $('[data-dl]', b); if (dl) dl.onclick = function () { KM.confirm({ title: 'Remove this channel?', text: 'It stops getting automatic reactions.', ok: 'Remove', danger: true }).then(function (y) { if (!y) return; arCall('/api/autoreact/delete', { id: c.id }).then(function () { KM.toast('Channel removed', 'ok'); s.close(); autoLoad(true); }).catch(function (er) { KM.toast(er.message, 'er'); }); }); };
    }
    return { destroy: gone };
  } });

  /* ═════════ Poll Voting ═════════ */
  KM.screen('vote', { mount: function (scr) {
    var f = KM.frame(scr, { bar: 'push', title: 'Poll Voting', sub: 'Votes for any channel poll', icon: 'poll', ia: '#60a5fa', ib: '#2563eb' }), body = f.body, alive = true, poll = null, nextAt = 0, st = {}, timer = null, cf = null;
    var off = KM.on('user', function () { if (alive) premBox(); }), off2 = bindBal(scr);
    var gone = function () { alive = false; clearInterval(timer); off(); off2(); };
    if (!KM.token) { body.innerHTML = hero(VHERO) + '<div class="card rise" style="text-align:center;padding:22px 18px;margin-top:14px"><div class="sub" style="margin-bottom:14px">Sign in to send votes to a channel poll.</div><button class="btn block tap" data-login>' + ic('user') + ' Sign in to continue</button></div>'; wireHow(body); return { destroy: gone }; }
    body.innerHTML = '<div class="skb" style="height:150px;border-radius:26px"></div><div class="skb" style="height:110px;margin-top:14px"></div><div class="skb" style="height:150px;margin-top:14px"></div>';
    KM.pageOn('channelVote').then(function (ok) { if (!ok) return maint(body, 'Poll Voting'); KM.refreshUser().then(function () { shell(); loadStatus(); }); });
    function loadStatus() { KM.api('/api/channel-vote/status').then(function (r) { var d = r.d; if (!d.success) return; st = d; if (KM.user) KM.user.isPremium = !!d.premium; if (d.refillPrice) KM.refillPrice = d.refillPrice; setNext(d.nextAt ? Date.parse(d.nextAt) : 0); if (alive) { premBox(); if (poll) paintPoll(); } }); }
    function setNext(ts) { nextAt = ts && ts > Date.now() ? ts : 0; if (nextAt) KM.ls.set('eh_cv_next', String(nextAt)); else KM.ls.del('eh_cv_next'); run(); }
    function run() { clearInterval(timer); var tick = function () { var btn = $('[data-vote]', body); if (!btn) { clearInterval(timer); return; } var left = nextAt - Date.now(); if (left <= 0) { clearInterval(timer); nextAt = 0; KM.ls.del('eh_cv_next'); btn.classList.remove('wait'); btn.innerHTML = ic('check') + ' Send votes'; return; } btn.classList.add('wait'); btn.innerHTML = ic('clock') + (KM.user && KM.user.isPremium ? ' Next vote in ' : ' Daily vote used · back in ') + fmtT(left); }; tick(); if (nextAt) timer = setInterval(tick, 1000); }
    function shell() {
      body.innerHTML = hero(VHERO) + KM.adCard() + '<div data-bal style="margin-top:14px"></div><div class="card rise"><label class="fld"><span>Poll post link</span><div class="inwrap"><span class="pre">' + ic('link') + '</span><input class="inp" data-link type="url" placeholder="https://whatsapp.com/channel/.../123456" autocapitalize="none"></div></label>' + CH_CARD + '<button class="btn block tap" data-check>' + ic('search') + ' Check poll</button></div><div data-poll style="margin-top:14px"></div><div data-pw></div>' + coinsCard();
      chPreview($('[data-link]', body), $('[data-prev]', body));
      $('[data-check]', body).onclick = check; $('[data-link]', body).onkeydown = function (e) { if (e.key === 'Enter') check(); }; wireHow(body); wireCoins(body); premBox(); KM.mountAds(body);
    }
    function premBox() {
      var bal = $('[data-bal]', body), box = $('[data-pw]', body); if (!box || (document.activeElement && box.contains(document.activeElement) && /INPUT/.test(document.activeElement.tagName))) return;
      var u = KM.user || {}; var po = { d: u.isPremium && st.premium ? { limit: st.dailyLimit, used: st.dailyUsed, reset: Date.parse(st.dailyResetAt) } : null, free: 5, what: 'poll votes', more: 'more poll votes', unl: 'Poll Voting' }; if (bal) bal.innerHTML = balRow(po); box.innerHTML = premCard(po);
      box.style.marginTop = '14px'; wireUnlock(box, function () { loadStatus(); });
    }
    function check() {
      var _lk = ($('[data-link]', body).value || '').trim(); if (!_lk) return KM.toast('Paste the channel post link', 'er');
      guardGate(_lk, $('[data-poll]', body)).then(function (ok) { if (ok) check0(); });
    }
    function check0() {
      var link = ($('[data-link]', body).value || '').trim(), box = $('[data-poll]', body); if (!link) return KM.toast('Paste the channel post link', 'er'); var b = $('[data-check]', body); b.classList.add('busy'); box.innerHTML = '<div class="skb" style="height:150px"></div>';
      KM.api('/api/channel-poll/info', { method: 'POST', body: { link: link }, timeout: 45000 }).then(function (r) {
        b.classList.remove('busy'); var d = r.d || {}; if (!d.success) { box.innerHTML = '<div class="card" style="border-color:rgba(239,68,68,.45);background:rgba(239,68,68,.07)"><b class="err">' + esc(d.error || 'Failed') + '</b></div>'; return; }
        if (!d.isPoll) { box.innerHTML = '<div class="card" style="border-color:rgba(239,68,68,.4);background:rgba(239,68,68,.07)"><b>' + ic('x') + ' This post is not a poll</b><div class="sub" style="margin:6px 0 12px">Do you need to react to it instead?</div><button class="btn block tap" data-react>' + ic('heart') + ' Go to Channel React</button></div>'; $('[data-react]', box).onclick = function () { KM.go('react'); }; return; }
        poll = { link: link, options: d.options, question: d.question, channelName: d.channelName, multi: !!d.multiSelect }; paintPoll();
      });
    }
    function paintPoll() {
      var box = $('[data-poll]', body); if (!box || !poll) return; var u = KM.user || {}, d = st.premium ? { limit: st.dailyLimit, used: st.dailyUsed } : null, prem = u.isPremium, freeLeft = prem && d && d.used < d.limit; var vPay = !!(freeLeft && poll._payCoins);
      box.innerHTML = '<div class="card"><div class="h1" style="font-size:18px">' + esc(poll.question || 'Poll') + '</div>' + (poll.channelName ? '<div class="sub" style="font-size:12.5px;margin-top:3px">' + esc(poll.channelName) + '</div>' : '') +
        '<span class="pl-kind' + (poll.multi ? ' multi' : '') + '">' + (poll.multi ? '☑️ Multiple selection — you can pick more than one' : '🔘 Single selection — one answer only') + '</span>' +
        '<div class="fld" style="margin-top:14px"><span>' + (poll.multi ? 'Choose one or more options' : 'Choose an option') + '</span><div class="opts' + (poll.multi ? ' multi' : '') + '" data-opts>' + poll.options.map(function (o, i) { return '<label class="opt tap"><input type="' + (poll.multi ? 'checkbox' : 'radio') + '" name="cvOpt" value="' + i + '"><i></i><span><b style="color:var(--t2);margin-right:5px">' + (i + 1) + '.</b>' + esc(typeof o === 'string' ? o : (o.name || o.text || '')) + '</span></label>'; }).join('') + '</div><div data-multiwarn class="multi-warn" hidden></div></div>' + amountRow('cv', st.maxBots || 0) +
        (freeLeft ? '<div class="seg" data-um-row style="margin-bottom:12px"><button type="button" data-um="free" class="' + (vPay ? '' : 'on') + '">Use a Premium use</button><button type="button" data-um="coin" class="' + (vPay ? 'on' : '') + '">Pay with coins</button></div>' : '') +
        '<div class="card" style="font-size:13px;line-height:1.5;margin-bottom:14px">' + (freeLeft && !vPay ? '<span style="color:#f5b417">' + ic('crown') + '</span> Premium: this vote uses <b><span data-uses>1</span> <span data-usew>Premium use</span></b> · ' + (d.limit - d.used) + ' of ' + d.limit + ' Premium votes left today' : prem && d && !vPay ? '<span class="warn">' + ic('warn') + '</span> You used your ' + d.limit + ' Premium votes today. This vote costs <b><span data-ck>1</span> coin(s)</b> — or <a data-refill style="color:var(--p);font-weight:800">refill your Premium uses</a>.' : '<span class="coin" style="width:20px;height:20px;font-size:8px;vertical-align:middle">KM</span> You will be debited <b><span data-ck>1</span> coin(s)</b> for this vote.') + '</div>' +
        KM.altchaBox('[data-vote]') + '<button class="btn block tap" data-vote>' + ic('check') + ' Send votes</button><div data-note class="note">' + (prem ? '' : 'Free accounts can vote ' + ((st.dailyLimit != null && !st.premium) ? st.dailyLimit : 1) + ' time a day. Premium gets 5 poll votes a day, 1 minute apart.') + '</div><div data-vres style="margin-top:12px"></div></div>' + pricesCard('Poll Voting', 'poll votes', 5, 'Poll Votes');
      bindAmount(box, '[data-vote]', ['check', 'Send votes'], 'votes', function () { return st.premium ? Math.max(0, (st.dailyLimit || 0) - (st.dailyUsed || 0)) : 0; }); var rf = $('[data-refill]', box); if (rf) rf.onclick = function () { KM.openRefill('cv'); };
      $$('[data-um]', box).forEach(function (bt) { bt.onclick = function () {
        var ai = $('[data-amt]', box), amt = ai ? ai.value : null, ops = $$('input[name=cvOpt]:checked', box).map(function (x) { return x.value; });
        poll._payCoins = bt.dataset.um === 'coin'; paintPoll();
        var ai2 = $('[data-amt]', box); if (ai2 && amt != null) { ai2.value = amt; ai2.dispatchEvent(new Event('input')); }
        ops.forEach(function (op) { var r = $('input[name=cvOpt][value="' + op + '"]', box); if (r) r.checked = true; });
      }; });
      $('[data-vote]', box).onclick = vote; run();
      /* more than one option ticked: say at once what it costs (shown while 2+ are ticked) */
      var mw = function () { var w = $('[data-multiwarn]', box); if (!w) return; var n = $$('input[name=cvOpt]:checked', box).length; if (n < 2) { w.hidden = true; return; }
        var amt = Number(($('[data-amt]', box) || {}).value) || 1, ck = coinsFor(Math.min(amt, 5000)) * n, d0 = st.premium ? { limit: st.dailyLimit, used: st.dailyUsed } : null, usesP = !!(KM.user && KM.user.isPremium && d0 && d0.used < d0.limit && !poll._payCoins);
        w.hidden = false; w.innerHTML = '⚠️ You are voting for <b>' + n + ' options</b> — every bot votes all ' + n + ', so this counts as ' + n + ' votes. You will be debited <b>' + (usesP ? ((amt > 5000 ? 2 : 1) * n) + ' Premium uses' : ck + ' coin' + (ck === 1 ? '' : 's')) + '</b>. Deselect ' + (n === 2 ? 'one' : 'some') + ' to pay for one.'; };
      $$('input[name=cvOpt]', box).forEach(function (x) { x.addEventListener('change', function () { if (box.__amtPaint) box.__amtPaint(); else ckSync(box); mw(); }); }); var amI = $('[data-amt]', box); if (amI) amI.addEventListener('input', mw); mw();
    }
    function vote() {
      var u = KM.user || {}; if (nextAt > Date.now()) { if (u.isPremium) KM.toast('Please wait for the 1-minute timer'); else KM.openPremium(); return; }
      var pick = $('input[name=cvOpt]:checked', body); if (!pick) return KM.toast('Choose an option first', 'er');
      var picks = $$('input[name=cvOpt]:checked', body).map(function (x) { return Number(x.value); });
      /* several options on a multi-answer poll: every bot votes all of them = that many votes, so it is asked first */
      if (picks.length > 1 && !vote._ok) {
        return KM.confirm({ title: '⚠️ Vote for ' + picks.length + ' options?', text: 'You picked ' + picks.length + ' options. Every bot will vote all ' + picks.length + ', so this counts as ' + picks.length + ' votes: it takes ' + picks.length + ' Premium uses or ' + picks.length + '× the coins. To pay for one, remove the others.', ok: 'Continue' }).then(function (y) { if (y) { vote._ok = true; try { vote(); } finally { vote._ok = false; } } });
      }
      if (st.maxBots == null) return KM.toast('Still loading the amount — try again in a moment', 'er');   /* never send everything because the slider is missing */
      var d = st.premium ? { limit: st.dailyLimit, used: st.dailyUsed } : null; if (u.isPremium && d && d.used >= d.limit && KM.ss.get('eh_rf_coins') !== new Date().toISOString().slice(0, 10)) { KM.openRefill('cv', vote); return; }
      var out = $('[data-vres]', body), btn = $('[data-vote]', body); btn.classList.add('busy'); out.innerHTML = '';
      KM.altchaPayload(body).then(function (alt) {
      if (!alt) { btn.classList.remove('busy'); KM.toast('Tick “I’m not a robot” first', 'er'); return; }
      KM.api('/api/channel-poll/vote', { method: 'POST', body: { link: poll.link, option: picks[0], options: picks, amount: amountVal(body), altcha: alt, useMode: poll._payCoins ? 'coin' : undefined }, timeout: 120000 }).then(function (r) {
        btn.classList.remove('busy'); var x = r.d || {};
        if (x.cooldown) { setNext(x.nextAt ? Date.parse(x.nextAt) : 0); if (x.dailyLocked) loadStatus(); out.innerHTML = '<div class="card err">' + esc(x.error || 'Please wait') + '</div>'; return; }
        if (!x.success) { out.innerHTML = '<div class="card err">' + esc(x.error || 'Failed') + '</div>'; return; }
        if (KM.maybeRate) KM.maybeRate('poll-vote');
        if (KM.user) { KM.user.coins = x.coinsLeft; KM.setUser(KM.user); } st.dailyUsed = x.dailyUsed; st.dailyLimit = x.dailyLimit; st.dailyResetAt = x.dailyResetAt; st.premium = !!x.premium; setNext(x.nextAt ? Date.parse(x.nextAt) : 0); premBox(); KM.buzz(25);
        var still = x.serversStillWorking ? '<div class="note">' + x.serversStillWorking + ' server' + (x.serversStillWorking === 1 ? ' is' : 's are') + ' still sending — it can take a moment to show on the poll.</div>' : '';
        out.innerHTML = '<div class="card" style="border-color:rgba(34,197,94,.45);background:rgba(34,197,94,.07)"><b class="okc">' + ic('check') + ' ' + KM.fmt(x.votesSent || 0) + ' vote' + (x.votesSent === 1 ? '' : 's') + ' sent for “' + esc(x.option || '') + '”' + (x.votesFailed ? ' (' + x.votesFailed + ' failed)' : '') + '</b>' + still + '</div>';
      });
      });
    }
    return { destroy: gone };
  } });
})();
