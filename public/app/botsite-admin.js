/* KING MD V4 app — Admin → Bot Site Requests (the same page as the site's, see public/botsite.js).
   People who asked for their own bot site: see the request, set the prices and your cut, set the site up
   (their server account key + one or two databases), or reject it. Talks to /api/admin/botsite/*. */
(function () {
  'use strict';
  var KM = window.KM, $ = KM.$, $$ = KM.$$, ic = KM.ic, esc = KM.esc;
  var L = { paid: 'Waiting for setup', deploying: 'Setting up', live: 'Live', failed: 'Setup problem', rejected: 'Rejected' };
  var COL = { paid: '#f5b417', deploying: '#f5b417', live: '#22c55e', failed: '#ef4444', rejected: '#ef4444' };
  var css = function () {
    if (document.getElementById('bsa-css')) return;
    var st = document.createElement('style'); st.id = 'bsa-css';
    st.textContent = '.bsa-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 12px}.bsa-tabs button{padding:7px 12px;border-radius:20px;border:1px solid var(--bd);background:var(--s2,rgba(255,255,255,.04));color:var(--t1);font-weight:700;font-size:12.5px}.bsa-tabs button.on{background:#f2c94c;color:#1a1200;border-color:#f2c94c}' +
      '.bsa-c{border:1.5px solid rgba(242,201,76,.45);border-radius:16px;padding:12px;margin-bottom:12px;background:linear-gradient(180deg,rgba(245,197,66,.06),transparent 90px)}.bsa-h{display:flex;gap:10px;align-items:center}.bsa-h img{width:50px;height:50px;border-radius:50%;object-fit:cover;background:var(--bd);flex:0 0 auto}' +
      '.bsa-h b{display:block;font-size:15px}.bsa-h small{color:var(--t2);font-size:12px}.bsa-st{display:inline-block;font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:20px;margin-left:6px;vertical-align:middle}' +
      '.bsa-kv{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;font-size:12.5px;margin:10px 0}.bsa-kv span{color:var(--t2)}.bsa-kv b{font-weight:600;word-break:break-all}.bsa-cfg label{display:block;font-size:12px;color:var(--t2);margin:8px 0 4px;font-weight:700}';
    document.head.appendChild(st);
  };

  KM.screen('a-botsite', { mount: function (scr) {
    css();
    var poll = null; var f = KM.frame(scr, { bar: 'push', title: 'Bot Site Requests', icon: 'robot', ia: '#f5b417', ib: '#b8860b', acts: '<button class="ibtn tap" data-rf aria-label="Refresh">' + ic('refresh') + '</button>' }), b = f.body, alive = true, tab = 'open', data = null;
    if (!(KM.user && KM.user.isAdmin)) { b.innerHTML = '<div class="empty"><b>Admins only</b></div>'; return {}; }
    function load() {
      b.innerHTML = '<div class="skb" style="height:120px;margin:10px 0"></div><div class="skb" style="height:120px;margin:10px 0"></div>';
      if (tab === 'wd') return wds();
      KM.api('/api/admin/botsite/requests?status=' + tab).then(function (d) { if (!alive) return; if (!d.success) { b.innerHTML = '<div class="empty"><b>Could not load</b><p>' + esc(d.error || '') + '</p></div>'; return; } data = d; paint(); });
    }
    function paint() {
      var c = data.config || {}, n = data.counts || {};
      var tabs = [['open', 'To do', (n.paid || 0) + (n.deploying || 0) + (n.failed || 0)], ['live', 'Live', n.live || 0], ['wd', 'Withdrawals', null], ['rejected', 'Rejected', n.rejected || 0], ['all', 'All', null]];
      b.innerHTML = '<div class="bsa-tabs">' + tabs.map(function (t) { return '<button class="tap' + (tab === t[0] ? ' on' : '') + '" data-t="' + t[0] + '">' + t[1] + (t[2] != null ? ' (' + t[2] + ')' : '') + '</button>'; }).join('') + '</div>' +
        '<div class="card" style="margin-bottom:12px"><button class="tap" data-cfgt style="display:flex;justify-content:space-between;width:100%;background:none;border:0;color:var(--t1);font-weight:800;font-size:14px;padding:0">Prices and your cut <span>' + ic('chevD') + '</span></button><div class="bsa-cfg" data-cfg hidden>' +
        '<label>Bot site price (KSh ) — empty = codes only</label><input class="inp" type="number" min="100" data-pr value="' + (c.price == null ? '' : c.price) + '">' +
        '<label>Your cut per Premium month (KSh )</label><input class="inp" type="number" min="0" data-cut value="' + (c.premiumCut == null ? 500 : c.premiumCut) + '">' +
        '<label>Your cut on coins (%)</label><input class="inp" type="number" min="0" max="90" data-pct value="' + (c.coinsPct == null ? 33 : c.coinsPct) + '">' +
        '<label style="display:flex;align-items:center;gap:8px;margin-top:12px;color:var(--t1)"><input type="checkbox" data-open' + (c.open ? ' checked' : '') + '> Open to everyone (off = under development, admins only)</label>' +
        '<button class="btn block tap" data-save style="margin-top:12px">Save</button><div class="note" style="margin-top:8px">Premium is KSh 250, so KSh 500 is 33% — the same % on coins keeps it even. Codes: Admin → Redeem Codes → type "Bot site".</div></div></div>' +
        (tab === 'live' && data.requests.length ? '<button class="btn block tap" data-upall style="margin-bottom:6px">' + ic('refresh') + ' Update all sites</button><p class="note" style="margin:0 0 12px">Puts your newest site code on every live site with a saved key. A site with no saved key: press its own Update site once.</p>' : '') +
        (data.requests.length ? data.requests.map(card).join('') : '<div class="empty"><b>Nothing here</b></div>');
      $$('[data-t]', b).forEach(function (x) { x.onclick = function () { tab = x.dataset.t; load(); }; });
      var ua = $('[data-upall]', b); if (ua) ua.onclick = function () { KM.confirm({ title: 'Update every live site?', text: 'Each one takes a few minutes; they keep running meanwhile.', ok: 'Update all' }).then(function (y) { if (!y) return; KM.api('/api/admin/botsite/update-all', { method: 'POST', body: {} }).then(function (r) { KM.toast(r.success ? 'Updating ' + r.total + ' site(s)' + (r.noKey ? ' · ' + r.noKey + ' need their key once' : '') : (r.error || 'Failed'), r.success ? 'ok' : 'er'); load(); }); }); };
      $('[data-cfgt]', b).onclick = function () { var c2 = $('[data-cfg]', b); c2.hidden = !c2.hidden; };
      $('[data-save]', b).onclick = function () {
        var pr = $('[data-pr]', b).value.trim();
        KM.api('/api/admin/botsite/config', { method: 'POST', body: { price: pr === '' ? null : Number(pr), premiumCut: Number($('[data-cut]', b).value), coinsPct: Number($('[data-pct]', b).value), open: $('[data-open]', b).checked } }).then(function (r) { KM.toast(r.success ? 'Saved' : (r.error || 'Could not save'), r.success ? 'ok' : 'er'); });
      };
      $$('[data-rj]', b).forEach(function (x) { x.onclick = function () {
        var s = KM.sheet({ title: 'Reject this request?', html: '<p class="sub" style="margin-bottom:10px">The person gets a notification with your reason.</p><input class="inp" data-n maxlength="300" placeholder="Reason (optional)"><button class="btn block tap" data-ok style="margin-top:12px;background:#ef4444">Reject</button>' });
        $('[data-ok]', s.el).onclick = function () { KM.api('/api/admin/botsite/' + x.dataset.rj + '/reject', { method: 'POST', body: { note: $('[data-n]', s.el).value } }).then(function (r) { s.close(); KM.toast(r.success ? 'Rejected' : (r.error || 'Failed'), r.success ? 'ok' : 'er'); load(); }); };
      }; });
      $$('[data-dp]', b).forEach(function (x) { x.onclick = function () { deploy(x.dataset.dp, !!x.dataset.up, !!x.dataset.ks); }; });
      clearTimeout(poll); if (data.requests.some(function (r) { return r.status === 'deploying' || r.updating; })) poll = setTimeout(function () { if (alive) load(); }, 6000);
    }
    /* the bot sites' withdrawals: pay them, then mark them paid (or reject: the money goes back to their balance) */
    function wds() {
      KM.api('/api/admin/botsite/withdrawals').then(function (d) {
        if (!alive) return;
        var tabs = [['open', 'To do'], ['live', 'Live'], ['wd', 'Withdrawals'], ['rejected', 'Rejected'], ['all', 'All']], list = (d && d.withdrawals) || [], L = { pending: 'Waiting', paid: 'Paid', rejected: 'Rejected' };
        b.innerHTML = '<div class="bsa-tabs">' + tabs.map(function (t) { return '<button class="tap' + (tab === t[0] ? ' on' : '') + '" data-t="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
          (list.length ? list.map(function (w) {
            return '<div class="bsa-c"><div class="bsa-h"><div style="flex:1"><b>' + esc(w.siteName || 'Bot site') + ' · KSh ' + Number(w.amount).toLocaleString() + '<span class="bsa-st" style="background:' + (w.status === 'pending' ? '#f5b41722;color:#f5b417' : w.status === 'paid' ? '#22c55e22;color:#22c55e' : '#ef444422;color:#ef4444') + '">' + esc(L[w.status] || w.status) + '</span></b><small>' + esc(KM.date(w.at)) + '</small></div></div>' +
              '<div class="bsa-kv"><span>Bank</span><b>' + esc(w.bank.accountName + ' · ' + w.bank.accountNumber + ' · ' + w.bank.bankName) + '</b></div>' +
              (w.status === 'pending' ? '<div class="btns"><button class="btn tap" data-wp="' + esc(w.id) + '">I paid it</button><button class="btn alt tap" data-wr="' + esc(w.id) + '">Reject</button></div>' : '') + '</div>';
          }).join('') : '<div class="empty"><b>No withdrawals</b></div>');
        $$('[data-t]', b).forEach(function (x) { x.onclick = function () { tab = x.dataset.t; load(); }; });
        $$('[data-wp],[data-wr]', b).forEach(function (x) { x.onclick = function () {
          var paid = !!x.dataset.wp;
          KM.confirm({ title: paid ? 'You sent this money?' : 'Reject this withdrawal?', text: paid ? 'It is marked paid on their earnings page.' : 'The amount goes back to their balance.', ok: paid ? 'Yes, paid' : 'Reject', danger: !paid }).then(function (y) {
            if (!y) return; KM.api('/api/admin/botsite/withdrawals/' + (x.dataset.wp || x.dataset.wr) + '/' + (paid ? 'paid' : 'reject'), { method: 'POST', body: {} }).then(function (r) { KM.toast(r.success ? 'Saved' : (r.error || 'Failed'), r.success ? 'ok' : 'er'); load(); });
          });
        }; });
      });
    }
    function card(r) {
      var f = r.form || {}, kv = function (k, v) { return v ? '<span>' + k + '</span><b>' + v + '</b>' : ''; };
      return '<div class="bsa-c"><div class="bsa-h"><img src="' + esc(r.picUrl) + '" alt="" onerror="this.style.visibility=\'hidden\'"><div style="flex:1;min-width:0"><b>' + esc(f.siteName) + '<span class="bsa-st" style="background:' + (COL[r.status] || '#64748b') + '22;color:' + (COL[r.status] || '#94a3b8') + '">' + esc(L[r.status] || r.status) + '</span></b><small>@' + esc(r.username || '?') + ' · ' + esc(KM.date(r.paidAt || r.createdAt)) + ' · ' + esc(r.paidBy === 'code' ? 'code' : r.paidBy === 'payment' ? 'paid KSh ' + Number(r.price || 0).toLocaleString() : '—') + '</small></div></div>' +
        '<div class="bsa-kv">' + kv('Bot name', esc(f.botName)) + kv('Link', '/bot/' + esc(f.slug)) + kv('Domain', esc(f.domain || '')) + kv('Colour', '<i style="display:inline-block;width:12px;height:12px;border-radius:50%;background:' + esc(f.colour) + ';vertical-align:middle"></i> ' + esc(f.colour)) +
        kv('Admins', esc((f.adminEmails || []).join(', '))) + kv('Auto follow', esc((f.follow || []).join(' , ') || 'None')) + kv('Auto react', esc((f.react || []).join(' , ') || 'None')) +
        kv('Payments', (f.payAuto ? 'Automatic' : '') + (f.bank ? (f.payAuto ? ' + ' : '') + 'Bank: ' + esc(f.bank.accountName + ' · ' + f.bank.accountNumber + ' · ' + f.bank.bankName) : '')) +
        kv('Setting up', r.status === 'deploying' && r.deploy ? '<span style="color:#e0a400">' + esc(r.deploy.step || '…') + '</span>' : '') + kv('Problem', r.status === 'failed' && r.deploy && r.deploy.error ? '<span style="color:#ef4444">' + esc(r.deploy.error) + '</span>' : '') +
      kv('Domain DNS', r.dns ? (r.dns.target ? 'CNAME <b>' + esc(r.dns.host) + '</b> → ' + esc(r.dns.target) : '<span style="color:#ef4444">' + esc(r.dns.error || 'not added') + '</span>') : '') + kv('Account', esc(r.accountEmail || '')) + kv('Earnings', r.earn ? 'balance KSh ' + Number(r.earn.balance || 0).toLocaleString() + ' · sales KSh ' + Number(r.earn.gross || 0).toLocaleString() + ' · your cut KSh ' + Number(r.earn.cut || 0).toLocaleString() : '') +
      kv('Site', r.siteUrl ? '<a href="' + esc(r.siteUrl) + '" target="_blank" rel="noopener" style="color:var(--p)">' + esc(r.siteUrl) + '</a>' : '') + kv('Note', esc(r.note || '')) + '</div>' +
        (r.updating ? '<p class="note" style="color:#f5b417">Updating: ' + esc((r.deploy && r.deploy.step) || '…') + ' — the site keeps running meanwhile</p>' : r.deploy && r.deploy.error && r.status === 'live' ? '<p class="note er">' + esc(r.deploy.error) + '</p>' : r.status === 'live' && r.deploy && r.deploy.step === 'Updated' ? '<p class="note" style="color:#22c55e">✓ Up to date</p>' : '') +
        (r.status === 'paid' || r.status === 'failed' ? '<div class="btns"><button class="btn tap" data-dp="' + esc(r.id) + '">' + ic('arrow') + ' Set up site</button><button class="btn alt tap" data-rj="' + esc(r.id) + '">Reject</button></div>' : r.status === 'live' ? '<div class="btns"><button class="btn alt tap" data-dp="' + esc(r.id) + '" data-up="1"' + (r.keySaved ? ' data-ks="1"' : '') + '>' + ic('refresh') + ' Update site</button></div>' : '') + '</div>';
    }
    // their server account key + database(s): the site is set up on THEIR account
    function deploy(id, up, ks) {
      var s = KM.sheet({ title: up ? 'Update this site' : 'Set up this site', html: (up ? '<p class="sub" style="margin-bottom:8px">Puts the newest site code on their site. Same app, same settings and databases — only their key is needed.</p>' : '') + '<label class="ad-lbl">Their server account API key</label><input class="inp" data-k autocomplete="off" spellcheck="false" placeholder="' + (up && ks ? 'Leave empty to use the saved key' : 'API key') + '">' +
        '<div' + (up ? ' hidden' : '') + '><label class="ad-lbl">Database 1 (required)</label><input class="inp" data-d1 autocomplete="off" spellcheck="false" placeholder="mongodb+srv://…">' +
        '<label class="ad-lbl">Database 2 (optional)</label><input class="inp" data-d2 autocomplete="off" spellcheck="false" placeholder="mongodb+srv://…"><div class="note" style="margin-top:6px">Database 1 holds the site; bots go to database 2 when it is set.</div></div><div data-out></div>' +
        '<button class="btn block tap" data-go style="margin-top:12px">' + ic('arrow') + ' Check and set up</button>' });
      $('[data-go]', s.el).onclick = function () {
        var key = $('[data-k]', s.el).value.trim(), d1 = $('[data-d1]', s.el).value.trim(), d2 = $('[data-d2]', s.el).value.trim(), go = this;
        if ((!key && !(up && ks)) || (!d1 && !up)) return KM.toast(up ? 'Their key is needed' : 'The key and database 1 are needed', 'er');
        go.disabled = true; go.textContent = 'Checking…'; $('[data-out]', s.el).innerHTML = '';
        KM.api('/api/admin/botsite/' + id + '/deploy', { method: 'POST', body: { key: key, db1: d1, db2: d2 || null }, timeout: 90000 }).then(function (r) {
          go.disabled = false; go.innerHTML = ic('arrow') + ' Check and set up';
          if (!r.success) { $('[data-out]', s.el).innerHTML = '<p class="note er" style="margin-top:10px">' + esc(r.error || 'Failed') + '</p>'; return; }
          s.close(); KM.toast('Setting up — it takes a few minutes', 'ok'); load();
        });
      };
    }
    $('[data-rf]', f.el || scr).onclick = load;
    load();
    return { destroy: function () { alive = false; clearTimeout(poll); } };
  } });
})();
