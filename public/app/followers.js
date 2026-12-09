/* Channel Followers: check your channel, confirm it is yours, pick how many followers (1,000 up, as many as bots are online),
   pay — an admin approves it, the bots follow and you are told when it is done. Your orders (receipts) are kept for good.
   Admins: "Channel followers" screen — price, the orders to do, Approve (date of birth + PIN: the bots follow by themselves,
   with live progress), or Done by hand (+ optional screenshot). */
(function () {
  var KM = window.KM, $ = KM.$, $$ = KM.$$, ic = KM.ic, esc = KM.esc;
  var N = function (x) { return x == null ? '—' : Number(x).toLocaleString(); };

  var PHASE = { following: 'Bots are following', checking: 'Waiting 1 minute, then checking the channel', 'topping up': 'Adding more followers', finished: 'Finished', 'finished (short)': 'Finished (ran out of bots)', error: 'Stopped' };
  function progHtml(o, admin) {
    var p = o.progress; if (o.status !== 'running' || !p) return '';
    var pct = p.target ? Math.min(100, Math.round(p.followed * 100 / p.target)) : 0;
    return '<div style="margin-top:8px"><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700"><span>' + esc(PHASE[p.phase] || 'Starting') + '…</span><span>' + N(p.followed) + ' / ' + N(p.target) + '</span></div>' +
      '<div style="height:8px;border-radius:8px;background:rgba(127,127,127,.2);overflow:hidden;margin-top:5px"><div style="height:100%;width:' + pct + '%;background:linear-gradient(90deg,#22c55e,#15803d);transition:width .4s"></div></div>' +
      (admin ? '<div class="note" style="margin-top:4px">Skipped (already following): ' + N(p.skipped) + ' · round ' + (p.round || 1) + ' · you can leave this page, it keeps going</div>' : '') + '</div>';
  }
  function orderCard(o, admin) {
    var done = o.status === 'done', run = o.status === 'running';
    return '<div class="card" style="margin-bottom:10px;padding:12px 14px">' +
      '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b>' + esc(o.channelName || 'Channel') + '</b><span class="chip ' + (done ? 'ok' : 'warn') + '">' + (done ? 'Delivered' : run ? 'Delivering' : admin ? 'Waiting for approval' : 'Processing') + '</span></div>' +
      '<div class="note" style="line-height:1.65;margin-top:6px">' + (admin ? 'By ' + esc(o.username || o.userId) + '<br>' : '') +
      'Followers bought: <b>' + N(o.count) + '</b><br>Before: ' + N(o.before) + ' → should reach: <b>' + N(o.target) + '</b>' + (o.after != null ? '<br>After delivery: <b style="color:#22c55e">' + N(o.after) + '</b>' : '') +
      '<br>Paid: ' + esc(o.currency) + ' ' + N(o.amount) + (admin ? ' (KSh ' + N(o.amountNaira) + ')' : '') + ' · ' + esc(o.reference) +
      '<br>Ordered ' + KM.date(o.createdAt) + (o.doneAt ? ' · Delivered ' + KM.date(o.doneAt) : '') + (o.note ? '<br>Note: ' + esc(o.note) : '') + '</div>' +
      progHtml(o, admin) +
      (!done && !admin && !run ? '<div class="note" style="color:#fbbf24;margin-top:6px">Your followers are being processed. Please check back in less than 30 minutes.</div>' : '') +
      '<div class="ad-tools" style="margin-top:8px">' + (admin ? '<button class="btn alt sm tap" data-cp="' + esc(o.link) + '">' + ic('copy') + ' Copy link</button>' : '') + '<a class="btn alt sm tap" href="' + esc(o.link) + '" target="_blank" rel="noopener">' + ic('link') + ' Open channel</a>' +
      (o.hasProof ? '<button class="btn alt sm tap" data-proof="' + esc(o.id) + '">' + ic('image') + ' Screenshot</button>' : '') +
      (admin && o.status === 'processing' ? '<button class="btn sm tap" data-approve="' + esc(o.id) + '">' + ic('check') + ' Approve</button>' : '') +
      (admin && !done ? '<button class="btn alt sm tap" data-done="' + esc(o.id) + '">Done by hand</button>' : '') + '</div></div>';
  }
  function bindCards(box) {
    $$('[data-cp]', box).forEach(function (b) { b.onclick = function () { KM.copy(b.dataset.cp, 'Link copied'); }; });
    $$('[data-proof]', box).forEach(function (b) { b.onclick = function () {
      fetch('/api/followers/orders/' + b.dataset.proof + '/proof', { headers: { 'x-auth-token': KM.token } }).then(function (r) { if (!r.ok) throw 0; return r.blob(); })
        .then(function (bl) { KM.sheet({ title: 'Screenshot', html: '<img src="' + URL.createObjectURL(bl) + '" alt="" style="width:100%;border-radius:12px">' }); }).catch(function () { KM.toast('Could not open the screenshot', 'er'); });
    }; });
  }

  KM.screen('followers', { mount: function (scr) {
    var f = KM.frame(scr, { bar: 'push', title: 'Channel Followers', icon: 'users', ia: '#22c55e', ib: '#15803d' }), b = f.body, alive = true;
    if (KM.needLogin && KM.needLogin('Sign in to buy channel followers.')) { b.innerHTML = '<div class="empty"><b>Sign in first</b></div>'; return {}; }
    b.innerHTML = '<div class="card" style="text-align:center;padding:26px 16px"><div class="spinner"></div><p class="note" style="margin-top:10px">Checking how many followers are available…</p></div>';
    var info = null, ch = null, link = '', count = 0, prov = null;
    function opt() { var v = ($('[data-cty]', b) || {}).value; return (info.options || []).filter(function (o) { return o.id === v; })[0] || (info.options || [])[0]; }
    function draw() {
      var canSell = info.on && info.price;
      b.innerHTML = '<div class="card rise">' + (!info.on ? '<div class="note" style="line-height:1.6;margin-bottom:12px"><b style="color:#fbbf24">Channel followers are paused right now.</b></div>' : !info.price ? '<div class="note" style="line-height:1.6;margin-bottom:12px"><b style="color:#fbbf24">The price is coming soon — check back shortly.</b></div>' : '') +
        '<label class="fld"><span>Your channel link</span><input class="inp" data-link placeholder="https://whatsapp.com/channel/…" autocomplete="off"></label>' +
        '<button class="btn block tap" data-check>' + ic('search') + ' Check channel</button><div data-ch style="margin-top:12px"></div><div data-buy hidden></div></div>' +
        '<div class="sec"><h3>My orders</h3></div><div data-orders><div class="skb" style="height:90px"></div></div>';
      $('[data-check]', b).onclick = check;
      loadOrders();
      if (!canSell) $('[data-check]', b).disabled = false;
    }
    function check() {
      link = $('[data-link]', b).value.trim(); if (!link) return KM.toast('Paste your channel link first', 'er');
      var btn = $('[data-check]', b); btn.classList.add('busy'); $('[data-buy]', b).hidden = true; $('[data-ch]', b).innerHTML = '';
      KM.api('/api/followers/channel', { method: 'POST', body: { link: link }, timeout: 30000 }).then(function (r) {
        btn.classList.remove('busy'); var d = r.d || {};
        if (!d.success) return KM.toast(d.error || 'Could not check the channel', 'er');
        ch = d.channel;
        $('[data-ch]', b).innerHTML = '<div class="card" style="padding:12px;margin:0">' +
          '<div style="display:flex;gap:12px;align-items:center">' + (ch.picture ? '<img src="' + esc(ch.picture) + '" alt="" style="width:54px;height:54px;border-radius:50%;object-fit:cover" onerror="this.remove()">' : '<span class="ri" style="--a:#22c55e;--b:#15803d">' + ic('users') + '</span>') +
          '<div style="min-width:0"><b>' + esc(ch.name || 'Channel') + (ch.verified ? ' <span style="color:#22c55e">✔</span>' : '') + '</b><div class="note">' + (ch.followers == null ? 'Followers: not shown yet' : (ch.exact ? '' : 'about ') + '<b>' + N(ch.followers) + '</b> followers now') + '</div></div></div>' +
          (ch.description ? '<div class="note" style="margin-top:8px;white-space:pre-wrap;max-height:110px;overflow:auto">' + esc(ch.description) + '</div>' : '') +
          '<label style="display:flex;gap:10px;align-items:center;margin-top:12px;font-weight:700"><input type="checkbox" data-mine style="width:20px;height:20px"> Yes, this is my channel</label></div>';
        $('[data-mine]', b).onchange = function () { this.checked ? buy() : ($('[data-buy]', b).hidden = true); };
      });
    }
    function buy() {
      var box = $('[data-buy]', b), opts = info.options || [], g = KM.payGuess ? KM.payGuess() : 'NG';
      var def = (opts.some(function (o) { return o.id === g && o.live; }) ? g : (opts.filter(function (o) { return o.live; })[0] || { id: 'NG' }).id);
      count = count || info.min;
      box.hidden = false;
      box.innerHTML = '<label class="fld" style="margin-top:14px"><span>How many followers?</span><input type="range" data-rng min="' + info.min + '" max="' + Math.max(info.min, info.available) + '" step="10" value="' + count + '" style="width:100%"></label>' +
        '<div style="display:flex;gap:8px;align-items:center;margin:-4px 0 6px"><input class="inp" data-num type="number" inputmode="numeric" value="' + count + '" style="max-width:150px"><span class="note">min ' + N(info.min) + ' · max ' + N(info.available) + '</span></div>' +
        '<div class="note" data-warn style="color:#f87171;font-weight:700" hidden></div>' +
        '<label class="fld" style="margin-top:10px"><span>Country</span><select class="inp" data-cty>' + opts.map(function (o) { return '<option value="' + esc(o.id) + '"' + (o.live ? '' : ' disabled') + '>' + o.flag + ' ' + esc(o.country) + (o.live ? ' — ' + esc(o.currency) : ' — Coming soon') + '</option>'; }).join('') + '</select></label>' +
        KM.provHtml() + '<div data-price style="text-align:center;margin:10px 0 12px"></div>' +
        '<button class="btn gold block tap" data-pay>' + ic('lock') + ' Pay securely</button><p class="note" style="text-align:center;margin-top:8px">After payment your order is approved and delivered, usually in less than 30 minutes. Pay the exact amount: a smaller payment fails.</p>';
      $('[data-cty]', box).value = def;
      prov = KM.provWire(box, opt, paint);
      $('[data-rng]', box).oninput = function () { count = +this.value; $('[data-num]', box).value = count; paint(); };
      $('[data-num]', box).oninput = function () { count = Math.floor(+this.value || 0); $('[data-rng]', box).value = Math.min(Math.max(count, info.min), Math.max(info.min, info.available)); paint(); };
      $('[data-cty]', box).onchange = function () { prov.paint(); paint(); };
      $('[data-pay]', box).onclick = pay;
      prov.paint(); paint();
    }
    function paint() {
      var box = $('[data-buy]', b); if (!box || box.hidden) return;
      var warn = count < info.min ? 'The least you can buy is ' + N(info.min) + ' followers.' : count > info.available ? 'Please reduce it — we only have ' + N(info.available) + ' followers available right now.' : '';
      var w = $('[data-warn]', box); w.hidden = !warn; w.textContent = warn;
      var o = opt(), naira = Math.ceil(count * (info.price || 0));
      $('[data-price]', box).innerHTML = (ch && ch.followers != null && !warn ? '<div class="note" style="margin-bottom:8px;line-height:1.55">Your channel: <b>' + N(ch.followers) + '</b> now → about <b style="color:#22c55e">' + N(ch.followers + count) + '</b> after delivery<br><small>(we add up to 5 extra, so it may reach ' + N(ch.followers + count + 5) + ')</small></div>' : '') +
        (info.price ? '<div class="note">' + N(count) + ' followers × KSh ' + info.price + '</div><div style="font-size:26px;font-weight:900">' + esc(o ? o.symbol : 'KSh ') + N(KM.payPrice(naira, o)) + '</div>' : '');
      $('[data-pay]', box).disabled = !!warn || !info.price || !info.on || !info.paymentLive;
    }
    function pay() {
      var o = opt(), naira = Math.ceil(count * info.price), btn = $('[data-pay]', b);
      KM.payAsk(o, prov.get(), o.symbol + N(KM.payPrice(naira, o))).then(function (ask) {
        if (!ask) return; btn.classList.add('busy');
        KM.api('/api/followers/initiate', { method: 'POST', body: { link: link, count: count, country: o.id, provider: ask.provider, method: ask.method, app: true }, timeout: 40000 }).then(function (r) {
          var d = r.d || {}; if (d.checkoutUrl) { location.href = d.checkoutUrl; return; }
          btn.classList.remove('busy'); if (d.tooMany && d.available != null) { info.available = d.available; buy(); }
          KM.toast(d.error || 'Could not start the payment', d.comingSoon ? '' : 'er');
        });
      });
    }
    var otimer = null;
    function loadOrders() {
      clearTimeout(otimer);
      KM.api('/api/followers/orders').then(function (r) {
        var box = $('[data-orders]', b); if (!box || !alive) return; var d = r.d || {};
        if (!d.success) { box.innerHTML = '<div class="empty"><b>Could not load your orders</b></div>'; return; }
        box.innerHTML = d.orders.length ? d.orders.map(function (o) { return orderCard(o, false); }).join('') : '<div class="empty"><b>No orders yet</b><p>Your channel follower orders and receipts show here.</p></div>';
        bindCards(box);
        if (d.orders.some(function (o) { return o.status === 'running'; })) otimer = setTimeout(function () { if (alive && document.body.contains(b)) loadOrders(); }, 8000);
      });
    }
    KM.api('/api/followers/info').then(function (r) {
      if (!alive) return; var d = r.d || {};
      if (!d.success) { b.innerHTML = '<div class="empty"><b>Could not load</b><p>Check your connection and try again.</p></div>'; return; }
      if (d.maintenance) { b.innerHTML = '<div class="empty" style="padding-top:60px"><div class="ei">' + ic('warn') + '</div><b>Under maintenance</b><p>Channel Followers is temporarily unavailable. Please check back soon.</p></div>'; return; }
      info = d; draw();
    });
    return { show: function () { if (info) loadOrders(); }, destroy: function () { alive = false; clearTimeout(otimer); } };
  } });

  /* ── Admin → Channel followers ── */
  KM.screen('a-followers', { mount: function (scr) {
    var f = KM.frame(scr, { bar: 'push', title: 'Channel followers', icon: 'users', ia: '#22c55e', ib: '#15803d' }), b = f.body, alive = true, st = 'processing';
    if (!KM.user || !KM.user.isAdmin) { b.innerHTML = '<div class="empty"><b>Admins only</b></div>'; return {}; }
    function load() {
      b.innerHTML = '<div class="skb" style="height:140px"></div>';
      KM.api('/api/admin/followers?status=' + st).then(function (r) {
        if (!alive) return; var d = r.d || {};
        if (!d.success) { b.innerHTML = '<div class="empty"><b>Could not load</b></div>'; return; }
        var s = d.settings || {};
        b.innerHTML = '<div class="card"><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">' +
          '<label class="fld" style="margin:0;flex:1;min-width:120px"><span>Price per follower (KSh )</span><input class="inp" data-price type="number" min="0" step="0.5" placeholder="not set" value="' + (s.price || '') + '"></label>' +
          '<label class="fld" style="margin:0;flex:1;min-width:120px"><span>Least they can buy</span><input class="inp" data-min type="number" min="1" value="' + (s.min || 1000) + '"></label></div>' +
          '<div class="row" style="padding:10px 0 0"><div class="rt"><b>Selling</b><small>Off = the page says it is paused</small></div><button class="ad-sw' + (s.on !== false ? ' on' : '') + '" data-on></button></div>' +
          '<button class="btn block tap" data-save style="margin-top:10px">Save</button><p class="note" style="margin-top:8px">' + d.waiting + ' waiting · ' + N(d.available) + ' bots online now</p></div>' +
          '<div class="seg" style="margin:12px 0"><button type="button" data-st="processing"' + (st === 'processing' ? ' class="on"' : '') + '>To do</button><button type="button" data-st="done"' + (st === 'done' ? ' class="on"' : '') + '>Done</button><button type="button" data-st="all"' + (st === 'all' ? ' class="on"' : '') + '>All</button></div>' +
          '<div data-list>' + (d.orders.length ? d.orders.map(function (o) { return orderCard(o, true); }).join('') : '<div class="empty"><b>Nothing here</b></div>') + '</div>';
        $('[data-on]', b).onclick = function () { this.classList.toggle('on'); };
        $('[data-save]', b).onclick = function () {
          KM.api('/api/admin/followers/settings', { method: 'POST', body: { price: Number($('[data-price]', b).value), min: Number($('[data-min]', b).value), on: $('[data-on]', b).classList.contains('on') } })
            .then(function (r2) { var x = r2.d || {}; KM.toast(x.success ? 'Saved' : (x.error || 'Could not save'), x.success ? 'ok' : 'er'); });
        };
        $$('[data-st]', b).forEach(function (x) { x.onclick = function () { st = x.dataset.st; load(); }; });
        bindList();
        tick(d.orders);
      });
    }
    function bindList() {
      var box = $('[data-list]', b); if (!box) return;
      bindCards(box);
      $$('[data-done]', box).forEach(function (x) { x.onclick = function () { doneSheet(x.dataset.done); }; });
      $$('[data-approve]', box).forEach(function (x) { x.onclick = function () { approve(x.dataset.approve); }; });
    }
    // while an order is being delivered, only the list is refreshed (the price boxes are left alone)
    var timer = null;
    function tick(orders) { clearTimeout(timer); if (orders.some(function (o) { return o.status === 'running'; })) timer = setTimeout(refreshList, 5000); }
    function refreshList() {
      if (!alive || !document.body.contains(b)) return;
      KM.api('/api/admin/followers?status=' + st).then(function (r) {
        var d = r.d || {}, box = $('[data-list]', b); if (!alive || !d.success || !box) return;
        box.innerHTML = d.orders.length ? d.orders.map(function (o) { return orderCard(o, true); }).join('') : '<div class="empty"><b>Nothing here</b></div>';
        bindList(); tick(d.orders);
      });
    }
    // Approve: date of birth + PIN, then the bots follow by themselves (the admin can leave the page)
    function approve(id) {
      if (!KM.securitySheet) return KM.toast('Open Admin once, then try again', 'er');
      KM.securitySheet(function (dob, pin) {
        KM.api('/api/admin/followers/' + id + '/approve', { method: 'POST', body: { dob: dob, pin: pin }, timeout: 30000 }).then(function (r) {
          var d = r.d || {};
          if (!d.success) return KM.toast(d.error || 'Cancelled', 'er');
          KM.toast(d.already ? 'This order is already done' : 'Approved — the bots are following now', 'ok'); load();
        });
      });
    }
    // Done: a screenshot of the channel is optional; the buyer is told at once
    function doneSheet(id) {
      var pic = null;
      var s = KM.sheet({ title: 'Mark as done', html: '<p class="note" style="margin:0 0 10px">The buyer is told their followers are in. A screenshot of the channel is optional.</p>' +
        '<label class="btn alt block tap" style="margin-bottom:10px">' + ic('image') + ' <span data-pl>Add a screenshot (optional)</span><input type="file" accept="image/*" data-file hidden></label><img data-prev alt="" style="width:100%;border-radius:12px;display:none;margin-bottom:10px">' +
        '<label class="fld"><span>Note for the buyer (optional)</span><input class="inp" data-note maxlength="300"></label><button class="btn block tap" data-ok>' + ic('check') + ' Done — tell the buyer</button>' });
      $('[data-file]', s.el).onchange = function () {
        var file = this.files && this.files[0]; if (!file) return;
        var rd = new FileReader();
        rd.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, 1400 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); pic = c.toDataURL('image/jpeg', 0.8); var p = $('[data-prev]', s.el); p.src = pic; p.style.display = ''; $('[data-pl]', s.el).textContent = 'Change the screenshot'; }; im.src = rd.result; };
        rd.readAsDataURL(file);
      };
      $('[data-ok]', s.el).onclick = function () {
        var btn = this; btn.classList.add('busy');
        KM.api('/api/admin/followers/' + id + '/done', { method: 'POST', body: { proof: pic, note: $('[data-note]', s.el).value }, timeout: 40000 }).then(function (r) {
          btn.classList.remove('busy'); var d = r.d || {};
          if (!d.success) return KM.toast(d.error || 'Failed', 'er');
          KM.toast('Done — the buyer was told' + (d.after != null ? ' (channel now ' + N(d.after) + ')' : ''), 'ok'); s.close(); load();
        });
      };
    }
    load();
    return { show: load, destroy: function () { alive = false; clearTimeout(timer); } };
  } });
})();
