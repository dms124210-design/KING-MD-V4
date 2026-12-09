/* Private messages: write to the admins ("Message Emmy"), and for full admins the list of every conversation.
   - the count on the Messages icon = messages that arrived since the list was last opened (opening the list clears it)
   - the count on each conversation = unread in that conversation (opening the conversation clears it)
   - every message is deleted after 24 hours (the little clock with 24 in the header says so)
   No notifications are sent: only these counts. Pictures, replies and reactions work like the community chat. */
(function () {
  var KM = window.KM, $ = KM.$, $$ = KM.$$, ic = KM.ic, esc = KM.esc;
  var dmN = 0, EMO = ['❤️', '👍', '😂', '😮', '😢'];

  KM.paintDmBadge = function () {
    $$('.qa [data-go="messages"]').forEach(function (a) {
      var host = a.querySelector('.ic') || a, b = host.querySelector(':scope > .ub');
      if (!dmN) { if (b) b.parentNode.removeChild(b); return; }
      if (!b) { b = document.createElement('i'); b.className = 'ub'; host.appendChild(b); }
      b.textContent = '+' + Math.min(99, dmN);
    });
  };
  function poll() {
    if (document.hidden || !KM.token) return;
    KM.api('/api/dm/unread', { timeout: 8000 }).then(function (r) { if (!r.d || !r.d.success) return; dmN = Math.max(0, Number(r.d.count) || 0); KM.paintDmBadge(); });
  }
  /* Support: a small tile with two choices. The count on the tile = new messages; "Contact admins" shows it too, and each chat shows its own. */
  KM.openSupport = function () {
    var s = KM.sheet({ title: 'Support', html: '<div class="sub" style="margin:0 2px 12px">How can we help?</div><div class="grp">' +
      '<div class="row tap" data-sp="ai"><div class="ri" style="--a:#fbbf24;--b:#d97706">' + ic('bolt') + '</div><div class="rt"><b>Ask AI a question</b><small>Instant help about your bot and the app</small></div>' + ic('chevR', 'chev') + '</div>' +
      '<div class="row tap" data-sp="admins"><div class="ri" style="--a:#f472b6;--b:#be185d">' + ic('send') + '</div><div class="rt"><b>Contact admins</b><small>Chat with a real person</small></div>' + (dmN ? '<i class="ub" style="position:static;display:inline-block;margin-right:6px">+' + Math.min(99, dmN) + '</i>' : '') + ic('chevR', 'chev') + '</div></div>' });
    $$('[data-sp]', s.el).forEach(function (r) { r.onclick = function () { var k = r.dataset.sp; s.close(); if (k === 'ai') KM.go('ai'); else KM.go('messages'); }; });
  };
  document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-support]'); if (t) { e.preventDefault(); KM.openSupport(); } });
  setTimeout(poll, 1500); setInterval(poll, 45000);
  setInterval(function () { KM.paintDmBadge(); }, 2000);   /* the count is drawn again whenever the Home screen is drawn again (it never waits for the next check) */
  document.addEventListener('visibilitychange', function () { if (!document.hidden) poll(); });
  KM.on('user', function () { setTimeout(function () { KM.paintDmBadge(); poll(); }, 50); });
  KM.paintDmBadge();

  function bdg(b, px) { return b ? KM.badges({ verified: b.verified, isPremium: b.premium, isAdmin: b.admin }, px || 14) : ''; }
  function when(t) { var d = new Date(t); if (isNaN(d)) return ''; var n = new Date(), p = function (x) { return (x < 10 ? '0' : '') + x; }; return d.toDateString() === n.toDateString() ? p(d.getHours()) + ':' + p(d.getMinutes()) : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); }
  /* the little clock with 24 on it, next to the title: every message is deleted after 24 hours */
  KM.clock24 = function (scr) {
    var sm = $('.ttl small', scr), ttl = $('.ttl', scr); if (!ttl || $('.clk24', ttl)) return;
    var c = document.createElement('span'); c.className = 'clk24'; c.title = 'Messages are deleted after 24 hours'; c.innerHTML = ic('clock') + '<i>24</i>';
    if (sm) ttl.insertBefore(c, sm); else ttl.appendChild(c);
  };
  /* the picture is made smaller on the phone first (a few hundred KB, not the whole photo) */
  function shrink(file, cb) {
    var rd = new FileReader();
    rd.onload = function (e) {
      var im = new Image();
      im.onload = function () {
        var w = im.width, h = im.height, k = Math.min(1, 1000 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', 0.78));
      };
      im.onerror = function () { cb(null); }; im.src = e.target.result;
    };
    rd.onerror = function () { cb(null); }; rd.readAsDataURL(file);
  }

  /* the list: a full admin sees every conversation; anyone else goes to their own conversation with Emmy */
  KM.screen('messages', { mount: function (scr) {
    var f = KM.frame(scr, { bar: 'push', title: 'Messages', icon: 'send', ia: '#f472b6', ib: '#be185d' }), body = f.body, alive = true;
    KM.clock24(scr);
    if (!KM.token) { body.innerHTML = '<div class="empty"><div class="ei">' + ic('send') + '</div><b>Sign in to see your messages</b></div>'; return {}; }
    body.innerHTML = '<div class="skb" style="height:72px;margin:10px 0"></div><div class="skb" style="height:72px;margin:10px 0"></div>';
    KM.api('/api/dm/seen', { method: 'POST', body: {} }); dmN = 0; KM.paintDmBadge();   /* the icon goes back to nothing as soon as the list is opened */
    // two ticks on the preview when the last message is YOURS: grey = sent (not read yet), blue = the other person has read it. No tick when the other person wrote last (it is your turn to reply).
    function tks(read) { return '<svg class="dm-tk' + (read ? ' rd' : '') + '" viewBox="0 0 18 12" width="15" height="10" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px;margin-right:3px;color:' + (read ? '#34b7f1' : 'var(--t2)') + '"><path d="M1 6.5l3.2 3.2L10.5 2.5"/><path d="M7.2 9.4l.5.3L14.6 2.5"/></svg>'; }
    function row(id, name, photo, text, at, n, mine, typing, badges, read) {
      return '<div class="dm-li tap" data-id="' + esc(id) + '"><div class="dm-pic" data-u="' + esc(name || '') + '">' + KM.avatar({ username: name, photo: photo }, '') + '</div><div class="dm-tx"><b>' + esc(name || 'User') + bdg(badges, 14) + '</b>' + (typing ? '<small class="ty-l">' + esc(typing.name) + ' is typing<span class="ty-d"><i>.</i><i>.</i><i>.</i></span></small>' : '<small>' + (mine ? tks(read) : '') + esc(text || '') + '</small>') + '</div><div class="dm-rt">' + (at ? '<span>' + esc(when(at)) + '</span>' : '') + (n ? '<i class="dm-n">+' + Math.min(99, n) + '</i>' : '') + '</div></div>';
    }
    var admins = null, sig = '', tm = null, allM = false, allAd = null;   /* full admins: "My chats" (their own inbox) or "All chats" (every admin's chats: pick an admin first) */
    function tgHtml() { return '<div class="dm-tg"><button class="tap' + (allM ? '' : ' on') + '" data-all="0">My chats</button><button class="tap' + (allM ? ' on' : '') + '" data-all="1">All chats</button></div>'; }
    function bindTg() {
      $$('[data-all]', body).forEach(function (e) { e.onclick = function () {
        var v = e.dataset.all === '1'; if (v === allM) return; if (KM.buzz) KM.buzz(5);
        allM = v; allAd = null; sig = ''; body.innerHTML = tgHtml() + '<div class="skb" style="height:72px;margin:10px 16px"></div><div class="skb" style="height:72px;margin:10px 16px"></div>'; bindTg(); load();
      }; });
    }
    function load() {
      var want = allM;
      KM.api('/api/dm/inbox' + (want ? '?all=1' : ''), { timeout: 10000 }).then(function (r) {
        if (!alive || want !== allM) return; var d = r.d || {};
        if (!d.success) { body.innerHTML = '<div class="empty"><div class="ei">' + ic('warn') + '</div><b>' + esc(d.error || 'Could not load') + '</b></div>'; return; }
        var full = !!(d.admin && KM.user && KM.user.isAdmin);
        var s2 = JSON.stringify(d.threads.map(function (t) { return [t.id, t.text, t.unread, t.typing && t.typing.name, t.read, t.adminId, t.badges && [t.badges.verified, t.badges.premium, t.badges.admin]]; })) + (admins ? admins.length : '-') + '|' + (allM ? 'A' : '') + '|' + ((allAd && allAd.id) || ''); if (s2 === sig) return; sig = s2;
        var h = full ? tgHtml() : '';
        if (full && allM) {
          var th = d.threads || [];
          if (!allAd) {
            var groups = {};
            th.forEach(function (t) { var k = t.adminId || '_'; (groups[k] = groups[k] || { name: t.adminName || 'Unclaimed', id: t.adminId || '', n: 0, unread: 0 }); groups[k].n++; groups[k].unread += (t.unread || 0); });
            var keys = Object.keys(groups).sort(function (a, c) { return groups[c].n - groups[a].n; });
            h += keys.length ? '<div class="sec" style="margin:10px 16px 4px"><h3>Pick an admin</h3><span>Read every private chat for that admin</span></div><div class="dm-ls">' + keys.map(function (k) { var g = groups[k]; return '<div class="dm-li tap" data-ad="' + esc(g.id) + '" data-nm="' + esc(g.name) + '"><div class="dm-pic">' + KM.avatar({ username: g.name, photo: g.id ? '/api/avatar/' + g.id : null }, '') + '</div><div class="dm-tx"><b>' + esc(g.name) + '</b><small>' + g.n + ' chat' + (g.n === 1 ? '' : 's') + '</small></div><div class="dm-rt">' + (g.unread ? '<i class="dm-n">+' + Math.min(99, g.unread) + '</i>' : '') + '</div></div>'; }).join('') + '</div>'
              : '<div class="empty"><div class="ei">' + ic('send') + '</div><b>No chats yet</b><p>Private chats between people and admins show here.</p></div>';
          } else {
            var mineL = th.filter(function (t) { return String(t.adminId || '') === String(allAd.id || ''); });
            h += '<div class="sec" style="display:flex;align-items:center;gap:10px;margin:10px 16px 4px"><button class="btn alt sm tap" data-adback>← Admins</button><h3 style="margin:0;flex:1">' + esc(allAd.name) + '</h3><span>' + mineL.length + ' chat' + (mineL.length === 1 ? '' : 's') + '</span></div>' +
              (mineL.length ? '<div class="dm-ls">' + mineL.map(function (t) { return row(t.id, t.username, t.photo, t.text, t.at, t.unread, t.from === 'admin', t.typing, t.badges, t.read); }).join('') + '</div>' : '<div class="empty"><b>No chats for this admin</b></div>');
          }
        } else if (d.admin && !d.threads.length) h += '<div class="empty"><div class="ei">' + ic('send') + '</div><b>No messages yet</b><p>When someone writes to you, it shows here.</p></div>';
        else if (d.admin) h += '<div class="dm-ls">' + d.threads.map(function (t) { return row(t.id, t.username, t.photo, t.text, t.at, t.unread, t.from === 'admin', t.typing, t.badges, t.read); }).join('') + '</div>';
        else {
          var t0 = d.threads[0];
          h = t0 ? '<div class="dm-ls">' + row('me', t0.username, t0.photo, t0.text, t0.at, t0.unread, t0.from === 'user', t0.typing, t0.badges, t0.read) + '</div>' : '<div class="empty" style="padding:34px 24px 10px"><div class="ei">' + ic('send') + '</div><b>You do not have any chat</b><p>Start a new chat with one of the admins.</p></div>';
          h += '<div class="sec" style="margin:14px 16px 4px"><h3>' + (t0 ? 'Start a new chat' : 'Admins') + '</h3><span>You can only message admins for now</span></div><div class="dm-ls">' + (admins ? admins.map(function (a) { return '<div class="dm-li tap" data-adm="' + esc(a.id) + '"><div class="dm-pic" data-u="' + esc(a.username) + '">' + KM.avatar({ username: a.username, photo: a.photo }, '') + '</div><div class="dm-tx"><b>' + esc(a.username) + bdg(a.badges || { verified: a.verified }, 14) + '</b><small>Admin</small></div></div>'; }).join('') : '<div class="skb" style="height:64px;margin:10px 16px"></div>') + '</div>';
          if (!admins) KM.api('/api/dm/admins', { timeout: 10000 }).then(function (r2) { if (alive && r2.d && r2.d.success) { admins = r2.d.admins; sig = ''; load(); } });
        }
        body.innerHTML = h;
        $$('[data-id]', body).forEach(function (e) { e.onclick = function () { KM.go('dm/' + (d.admin ? e.dataset.id : 'me')); }; });
        $$('.dm-pic[data-u]', body).forEach(function (e) { e.onclick = function (ev) { ev.stopPropagation(); if (e.dataset.u && e.dataset.u !== 'Emmy') KM.go('user/' + e.dataset.u); }; });   /* the picture opens their profile */
        $$('[data-adm]', body).forEach(function (e) { e.onclick = function () { KM.go('dm/me-' + e.dataset.adm); }; });
        bindTg();
        $$('[data-ad]', body).forEach(function (e) { e.onclick = function () { if (KM.buzz) KM.buzz(5); allAd = { id: e.dataset.ad, name: e.dataset.nm }; sig = ''; load(); }; });
        var ab = $('[data-adback]', body); if (ab) ab.onclick = function () { allAd = null; sig = ''; load(); };
      });
    }
    function again() { if (alive) { load(); tm = setTimeout(again, 4000); } }   /* so "<name> is typing…" and new messages show without opening anything */
    load(); tm = setTimeout(again, 4000);
    return { show: function () { sig = ''; load(); }, destroy: function () { alive = false; clearTimeout(tm); } };
  } });

  /* one conversation: 'me' = my own conversation with Emmy (anyone), or a person's id (full admins) */
  KM.screen('dm', { mount: function (scr, who) {
    if (KM.user && KM.user.isAdmin && (!who || who === 'me' || /^me-/.test(String(who)))) { setTimeout(function () { KM.go('messages', true); }, 0); return {}; }   /* an admin has the list of every chat, not a chat of their own */
    var admin = !!(KM.user && KM.user.isAdmin), tid = admin ? who : 'me', pickM = /^me-([a-f0-9]{24})$/.exec(String(who || '')), toAdmin = !admin && pickM ? pickM[1] : null;   /* 'me-<id>': the chat is with that admin */
    var f = KM.frame(scr, { bar: 'push', title: admin ? 'Conversation' : 'Emmy', sub: admin ? '' : 'Your private messages with the admins', icon: 'send', ia: '#f472b6', ib: '#be185d', acts: (admin ? '' : '<button class="ibtn tap" data-report aria-label="Report this chat">' + ic('warn') + '</button>') + '<button class="ibtn tap" data-end aria-label="End chat">' + ic('trash') + '</button>' }), body = f.body, alive = true, timer = null, busy = false, sig = '', msgs = [], byId = {}, replyTo = null, pend = null, peer = null, peerRead = null, peerRd = null, myRd = null, local = [], tmpN = 0, P = { del: {}, rx: {} };   /* P: a delete / reaction shown at once, until the server has it */
    KM.clock24(scr);
    var repBtn = $('[data-report]', scr); if (repBtn) repBtn.onclick = function () {   /* report this chat to the site owner (the reason is optional, the admin is not told) */
      KM.sheet({ title: 'Report this chat', html: '<p style="margin:0 0 10px;color:var(--t2)">Tell us what happened (optional), then send.</p><textarea class="inp" data-rr rows="3" maxlength="300" placeholder="Reason (optional)" style="width:100%;resize:none"></textarea><button class="btn tap" data-rs style="width:100%;margin-top:12px">Send report</button>', onMount: function (el, sh) {
        $('[data-rs]', el).onclick = function () {
          var btn = this; btn.disabled = true;
          KM.api('/api/dm/report', { method: 'POST', body: { reason: $('[data-rr]', el).value } }).then(function (r) {
            var d = r.d || {}; btn.disabled = false;
            if (!d.success) return KM.toast(d.error || 'Could not send the report', 'er');
            sh.close(); KM.toast('Thanks — your report was sent', 'ok');
          });
        };
      } });
    };
    var endBtn = $('[data-end]', scr); if (endBtn) endBtn.onclick = function () {   /* ends the chat: every message is deleted for both people, like it never happened */
      KM.confirm({ title: 'End this chat?', text: 'All its messages are deleted for both of you, like you never chatted.', ok: 'End chat', danger: true }).then(function (y) {
        if (!y) return; KM.api('/api/dm/end', { method: 'POST', body: { to: admin ? tid : undefined } }).then(function (r) { var d = r.d || {}; if (!d.success) return KM.toast(d.error || 'Could not end the chat', 'er'); KM.toast('Chat ended', 'ok'); KM.back(); });
      });
    };
    body.classList.remove('body'); body.className = 'chat-body';
    if (!KM.token) { body.className = 'body'; body.innerHTML = '<div class="empty"><div class="ei">' + ic('send') + '</div><b>Sign in to send a message</b></div>'; return {}; }
    var SKR = [[0, 62, 15], [1, 56, 15], [0, 78, 30], [1, 44, 15], [0, 70, 15], [1, 66, 30], [0, 50, 15], [1, 48, 15]];   /* shimmering bubbles until the chat is here */
    var skel = '<div class="cm-skel" aria-hidden="true">' + SKR.map(function (r) { return '<div class="cm-sk' + (r[0] ? ' own' : '') + '">' + (r[0] ? '' : '<i class="skb"></i>') + '<span class="skb" style="width:' + r[1] + '%;height:' + (r[2] + 22) + 'px"></span></div>'; }).join('') + '</div>';
    body.innerHTML = '<div class="chat-list" data-list>' + skel + '</div><div class="chat-foot">' +
      '<div class="chat-reply hide" data-reply><div><b data-rn></b><span data-rt></span></div><button class="ibtn tap sm" data-rx aria-label="Cancel reply">' + ic('x') + '</button></div>' +
      '<div class="chat-img hide" data-imgp><img data-imgv alt=""><button class="ibtn tap sm" data-imgx aria-label="Remove picture">' + ic('x') + '</button></div>' +
      '<div class="chat-in"><label class="ibtn tap" aria-label="Picture">' + ic('image') + '<input type="file" accept="image/*" data-img hidden></label><textarea class="chat-ta" data-ta rows="1" maxlength="1000" placeholder="Message… (@AI to ask the AI)"></textarea><button class="chat-send tap" data-send aria-label="Send">' + ic('send') + '</button></div></div>';
    var list = $('[data-list]', body), ta = $('[data-ta]', body), tyAt = 0, tyK = '', tyT = null;
    /* who is typing: "<name> is typing…" under the title, and their picture with a small bubble of moving dots at the bottom left */
    var typRow = document.createElement('div'); typRow.className = 'typ-row'; typRow.hidden = true; list.insertAdjacentElement('afterend', typRow);
    function typShow(t) {
      var k = t ? t.id : ''; if (k === tyK) return; tyK = k;
      var sm = $('.ttl small', scr); if (!sm) { sm = document.createElement('small'); $('.ttl', scr).appendChild(sm); }
      if (!sm.dataset.def) sm.dataset.def = sm.innerHTML;
      var atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
      if (!t) { sm.className = ''; sm.innerHTML = sm.dataset.def; typRow.hidden = true; typRow.innerHTML = ''; }
      else { sm.className = 'ty-l'; sm.innerHTML = esc(t.name) + ' is typing<span class="ty-d"><i>.</i><i>.</i><i>.</i></span>'; typRow.hidden = false; typRow.innerHTML = '<div class="typ-avs"><span class="typ-av">' + esc(String(t.name || '?')[0].toUpperCase()) + '<img src="/api/avatar/' + encodeURIComponent(t.id) + '" alt="" onerror="this.parentNode.removeChild(this)"></span></div><div class="typ-b"><i></i><i></i><i></i></div>'; }
      if (atEnd) list.scrollTop = list.scrollHeight;
    }
    function tyPoll() { if (!alive) return; if (document.hidden) { tyT = setTimeout(tyPoll, 4000); return; } KM.api('/api/dm/typing' + (admin ? '?with=' + encodeURIComponent(tid) : ''), { timeout: 5000 }).then(function (r) { if (alive && r.d && r.d.success) typShow(r.d.typing); }).then(function () { if (alive) tyT = setTimeout(tyPoll, 2000); }); }
    tyPoll();
    /* the top of the chat: the other person's picture, username and badges (tap them to open their profile) */
    function paintPeer(p) {
      if (!p || !p.username) return; var ttl = $('.ttl', scr), bico = $('.bar .bico', scr); if (!ttl) return;
      var go = function () { if (p.username !== 'Emmy' || p.uid) KM.go('user/' + p.username); };
      if (bico) { bico.innerHTML = KM.avatar({ username: p.username, photo: p.photo }, ''); bico.style.background = 'none'; bico.style.boxShadow = 'none'; bico.classList.add('tap'); bico.onclick = go; }
      var c = $('.clk24', ttl), sm = $('small', ttl); if (p.status && sm && !sm.classList.contains('ty-l')) { sm.dataset.def = sm.innerHTML = esc(p.status.text); sm.style.color = p.status.active ? '#22c55e' : ''; sm.style.fontWeight = p.status.active ? '700' : ''; } while (ttl.firstChild) ttl.removeChild(ttl.firstChild);
      var nm = document.createElement('span'); nm.className = 'tap'; nm.innerHTML = esc(p.username) + bdg(p.badges, 15); nm.onclick = go; ttl.appendChild(nm); if (c) ttl.appendChild(c); if (sm) ttl.appendChild(sm);
    }
    function mine(m) { return admin ? m.from === 'admin' : m.from === 'user'; }
    function react(m) {
      var l = m.reactions || []; if (!l.length) return ''; var g = {}; l.forEach(function (r) { (g[r.e] = g[r.e] || []).push(r); });
      return '<div class="cm-rx">' + EMO.filter(function (e) { return g[e]; }).map(function (e) { var arr = g[e], me = arr.some(function (r) { return r.n === ((KM.user && KM.user.username) || ''); }); return '<button type="button" class="rx' + (me ? ' me' : '') + '" data-emo="' + e + '" data-mid="' + esc(m.id) + '"><span class="rxe">' + e + '</span>' + (arr.length > 1 ? '<b>' + arr.length + '</b>' : '') + '</button>'; }).join('') + '</div>';
    }
    /* ticks like WhatsApp, on both sides: your message — a clock while it is sending, two grey ticks once sent, blue when the
       other person has opened the chat; their message — blue once you have opened the chat */
    function tick(m, own) {
      if (m.pending) return '<span class="cm-tk pd" title="Sending">&#128339;</span>';
      if (m.failed) return '<span class="cm-tk fl">&#9888; Not sent &middot; tap</span>';
      var r = own ? peerRd : myRd, rd = !!(r && Date.parse(m.at) <= Date.parse(r));
      return '<span class="cm-tk' + (rd ? ' rd' : '') + '" title="' + (rd ? 'Read' : 'Sent') + '">&#10003;&#10003;</span>';
    }
    function bubble(m) {
      var own = mine(m), pic = own ? '' : m.isAI ? '<div class="cm-av"><img src="/logo.png" alt="AI"></div>' : '<div class="cm-av tap" data-u="' + esc(m.by || '') + '">' + KM.avatar({ username: m.by || '?', photo: m.byPhoto }, '') + '</div>';
      return '<div class="cm' + (own ? ' own' : '') + '" data-id="' + esc(m.id) + '">' + pic + '<div class="cm-b"><div class="cm-meta"><b' + (own || m.isAI ? '' : ' data-u="' + esc(m.by || '') + '"') + '>' + esc(m.by || '') + '</b>' + (m.isAI ? '<span class="ai-pill">AI</span>' : '') + bdg(m.badges, 13) + '<span class="t">' + esc(when(m.at)) + '</span>' + tick(m, own) + '</div>' +
        (m.replyTo ? '<div class="cm-rp"><b>@' + esc(m.replyTo.by) + '</b> ' + esc(m.replyTo.text || '') + '</div>' : '') + (m.image ? '<img class="cm-img" src="' + esc(m.image) + '" alt="">' : '') + (m.text ? '<div class="cm-tx">' + esc(m.text).replace(/\n/g, '<br>') + '</div>' : '') + (m.edited ? '<div class="cm-ed">edited</div>' : '') + react(m) + '</div></div>';
    }
    function render(stick) {
      var atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 90;
      list.innerHTML = msgs.length ? msgs.map(bubble).join('') : '<div class="chat-sys" style="margin:40px 16px">' + (admin ? 'No messages yet.' : 'Write to Emmy here. Replies show up in this chat. Messages are deleted after 24 hours.') + '</div>';
      if (stick || atEnd) list.scrollTop = list.scrollHeight; bind();
    }
    function bind() {
      $$('.cm', list).forEach(function (e) {
        var tm, long = false, x0 = 0, y0 = 0, dx = 0, sw = false, hit = false, swiped = 0;
        /* swipe a message to the right to reply (like the community chat); a tap opens the actions */
        e.addEventListener('touchstart', function (ev) { long = false; sw = false; hit = false; dx = 0; x0 = ev.touches[0].clientX; y0 = ev.touches[0].clientY; tm = setTimeout(function () { long = true; actions(e.dataset.id); }, 450); }, { passive: true });
        e.addEventListener('touchmove', function (ev) {
          var t = ev.touches[0], mx = t.clientX - x0, my = t.clientY - y0;
          if (!sw && Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) { clearTimeout(tm); return; }
          if (Math.abs(mx) > 8) clearTimeout(tm);
          if (mx > 8 && Math.abs(mx) > Math.abs(my) * 1.2) {
            sw = true; dx = Math.min(mx * 0.75, 78); e.style.transition = 'none'; e.style.transform = 'translateX(' + dx + 'px)'; e.style.setProperty('--sw', Math.min(1, dx / 52));
            if (dx >= 52 && !hit) { hit = true; KM.buzz && KM.buzz(8); e.classList.add('rp-hit'); } else if (dx < 52 && hit) { hit = false; e.classList.remove('rp-hit'); }
          }
        }, { passive: true });
        var end = function () { clearTimeout(tm); if (!sw) return; sw = false; swiped = Date.now(); e.style.transition = 'transform .24s var(--ease)'; e.style.transform = ''; e.style.setProperty('--sw', 0); e.classList.remove('rp-hit'); if (dx >= 52) setReply(e.dataset.id); };
        e.addEventListener('touchend', end, { passive: true }); e.addEventListener('touchcancel', end, { passive: true });
        e.addEventListener('click', function (ev) { if (Date.now() - swiped < 400) return; if (ev.target.closest('.rx,img.cm-img')) return; actions(e.dataset.id); });
        e.addEventListener('dblclick', function () { setReply(e.dataset.id); });
      });
      $$('[data-u]', list).forEach(function (e) { e.onclick = function (ev) { ev.stopPropagation(); if (e.dataset.u) KM.go('user/' + e.dataset.u); }; });
      $$('.rx', list).forEach(function (b) { b.onclick = function (ev) { ev.stopPropagation(); doReact(b.dataset.mid, b.dataset.emo); }; });
      $$('img.cm-img', list).forEach(function (i) { i.onclick = function (ev) { ev.stopPropagation(); KM.viewImg(i.src); }; });
    }
    function actions(id) {
      var m = byId[id]; if (!m) return;
      if (m.failed) return send(m);   /* "Not sent · tap": try again */
      if (m.pending) return; var mineE = ((m.reactions || []).filter(function (r) { return r.n === ((KM.user && KM.user.username) || ''); })[0] || {}).e;
      var s = KM.sheet({ title: '', html: '<div class="rx-bar">' + EMO.map(function (e) { return '<button type="button" class="' + (mineE === e ? 'on' : '') + '" data-e="' + e + '" aria-label="React ' + e + '">' + e + '</button>'; }).join('') + '</div><div class="grp"><div class="row tap" data-a="reply"><div class="ri" style="--a:#60a5fa;--b:#2563eb">' + ic('reply') + '</div><div class="rt"><b>Reply</b></div></div>' + (m.text ? '<div class="row tap" data-a="copy"><div class="ri" style="--a:#94a3b8;--b:#475569">' + ic('copy') + '</div><div class="rt"><b>Copy</b></div></div>' : '') + (mine(m) && m.text && !m.isAI && (Date.now() - new Date(m.at).getTime() < 1800000) ? '<div class="row tap" data-a="edit"><div class="ri" style="--a:#fbbf24;--b:#d97706">' + ic('pen') + '</div><div class="rt"><b>Edit</b><small>Within 30 minutes of sending</small></div></div>' : '') + (mine(m) ? '<div class="row tap" data-a="del"><div class="ri" style="--a:#f87171;--b:#dc2626">' + ic('trash') + '</div><div class="rt"><b class="err">Delete</b></div></div>' : '') + '</div>' });
      $$('[data-e]', s.el).forEach(function (b) { b.onclick = function () { s.close(); doReact(id, b.dataset.e); }; });
      $$('[data-a]', s.el).forEach(function (r) { r.onclick = function () { s.close(); var a = r.dataset.a; if (a === 'reply') setReply(id); else if (a === 'copy') KM.copy(m.text);
        else if (a === 'edit') { var es = KM.sheet({ title: 'Edit message', html: '<textarea class="inp" data-et rows="3" maxlength="1000" style="width:100%;resize:none">' + esc(m.text || '') + '</textarea><button class="btn block tap" data-eo style="margin-top:12px">Save</button>' }); var ta2 = $('[data-et]', es.el); if (ta2) ta2.focus(); $('[data-eo]', es.el).onclick = function () { var nt = ta2.value.trim(); if (!nt) return KM.toast('Write something', 'er'); es.close(); KM.api('/api/dm/message/' + id + '/edit', { method: 'POST', body: { text: nt } }).then(function (r2) { var d = r2.d || {}; if (!d.success) return KM.toast(d.error || 'Could not edit', 'er'); var mm = byId[id]; if (mm) { mm.text = d.text; mm.edited = true; } sig = ''; render(); KM.toast('Edited', 'ok'); }); }; }
        else if (a === 'del') KM.confirm({ title: 'Delete message?', text: 'Delete your message for both of you?', ok: 'Delete', danger: true }).then(function (y) { if (!y) return; P.del[id] = Date.now(); msgs = msgs.filter(function (x) { return x.id !== id; }); delete byId[id]; sig = ''; render();   /* gone at once */
          KM.api('/api/dm/message/' + id, { method: 'DELETE' }).then(function (r2) { var d = r2.d || {}; if (!d.success) { delete P.del[id]; sig = ''; KM.toast(d.error || 'Could not delete', 'er'); } }); }); }; });
    }
    /* a delete or a reaction shows at once and is saved in the background; every refresh is drawn with it on top until the
       server has it, so an older answer never brings it back. A failed save takes it back. */
    function ov(list) {
      var now = Date.now();
      return list.filter(function (m) { return !(P.del[m.id] && now - P.del[m.id] < 90000); }).map(function (m) {
        var r = P.rx[m.id]; if (!r) return m;
        if (now - r.at > 20000 && !r.busy) { delete P.rx[m.id]; return m; }
        return Object.assign({}, m, { reactions: r.list });
      });
    }
    function rxNext(list, emoji) {
      var me = (KM.user && (KM.user.id || KM.user._id)) || '', un = (KM.user && KM.user.username) || ''; list = Array.isArray(list) ? list : [];
      var mine = list.filter(function (r) { return (me && r.u === me) || r.n === un; })[0], next = list.filter(function (r) { return r !== mine; });
      if (!(mine && mine.e === emoji)) next.push({ e: emoji, u: me, n: un, at: Date.now() });
      return next;
    }
    function doReact(id, emoji) {
      KM.buzz && KM.buzz(8);
      var m = byId[id]; if (!m) return;
      var pd = { list: rxNext(m.reactions, emoji), at: Date.now(), busy: true }; P.rx[id] = pd; m.reactions = pd.list; sig = ''; render();   /* shows at once */
      KM.api('/api/dm/react', { method: 'POST', body: { id: id, emoji: emoji } }).then(function (r) {
        var d = r.d || {};
        if (!d.success) { if (P.rx[id] === pd) delete P.rx[id]; sig = ''; return KM.toast(d.error || 'Could not react', 'er'); }
        if (P.rx[id] === pd) { pd.list = d.reactions; pd.busy = false; pd.at = Date.now(); }
        var m2 = byId[id]; if (m2) { m2.reactions = d.reactions; render(); }
      });
    }
    function setReply(id) { var m = byId[id]; if (!m) return; replyTo = id; $('[data-rn]', body).textContent = '@' + (m.by || ''); $('[data-rt]', body).textContent = (m.text || '[picture]').slice(0, 80); $('[data-reply]', body).classList.remove('hide'); ta.focus(); }
    $('[data-rx]', body).onclick = function () { replyTo = null; $('[data-reply]', body).classList.add('hide'); };
    $('[data-img]', body).onchange = function (e) { var file = e.target.files[0]; e.target.value = ''; if (!file) return; shrink(file, function (url) { if (!url) return KM.toast('Could not read that picture', 'er'); pend = url; $('[data-imgv]', body).src = url; $('[data-imgp]', body).classList.remove('hide'); }); };
    $('[data-imgx]', body).onclick = function () { pend = null; $('[data-imgp]', body).classList.add('hide'); };
    function fetchMsgs(first) {
      if (!alive) return; if (document.hidden && !first) return schedule();
      KM.api('/api/dm/thread?vis=' + (document.hidden ? 0 : 1) + '&' + (admin ? 'with=' + encodeURIComponent(tid) : toAdmin ? 'admin=' + toAdmin : ''), { timeout: 10000 }).then(function (r) {
        var d = r.d || {}; if (!alive) return;
        if (d.success) {
          peer = d.peer || peer; peerRead = d.myReadAt || null; myRd = d.myReadAt || null; peerRd = d.peerReadAt || null;
          if (d.peer) paintPeer(d.peer);
          var s2 = JSON.stringify((d.messages || []).map(function (m) { return [m.id, (m.reactions || []).map(function (x) { return x.e + x.n; }).join(''), m.badges && [m.badges.verified, m.badges.premium, m.badges.admin]]; }).concat([peerRead, peerRd, local.length]));
          if (first || s2 !== sig) { sig = s2; msgs = ov(d.messages || []).concat(local); byId = {}; msgs.forEach(function (m) { byId[m.id] = m; }); render(first); }
        }
        schedule();
      }, schedule);
    }
    function schedule() { clearTimeout(timer); if (alive) timer = setTimeout(fetchMsgs, document.hidden ? 6000 : 2000); }
    /* the message shows at once with a clock; it gets its ticks when the server has it (or "Not sent · tap" to try again) */
    function send(again) {
      var tmp = again;
      if (!tmp) {
        var text = ta.value.trim(); if (!text && !pend) return;
        var rp = replyTo ? byId[replyTo] : null;
        tmp = { id: 'tmp' + (++tmpN), from: admin ? 'admin' : 'user', by: (KM.user && KM.user.username) || '', byPhoto: KM.user && KM.user.photo, text: text, image: pend, at: new Date().toISOString(), reactions: [], replyId: replyTo || undefined,
          replyTo: rp ? { by: rp.by, text: (rp.text || '[picture]').slice(0, 80) } : null };
        ta.value = ''; ta.style.height = ''; pend = null; replyTo = null; $('[data-imgp]', body).classList.add('hide'); $('[data-reply]', body).classList.add('hide');
        local.push(tmp); msgs.push(tmp); byId[tmp.id] = tmp;
      }
      tmp.pending = true; tmp.failed = false; render(true);
      KM.api('/api/dm/send', { method: 'POST', body: { text: tmp.text, image: tmp.image || undefined, replyTo: tmp.replyId, to: admin ? tid : undefined, toAdmin: toAdmin || undefined }, timeout: 30000 }).then(function (r) {
        var d = r.d || {};
        if (!d.success) { tmp.pending = false; tmp.failed = true; render(); return KM.toast(d.error || 'Could not send', 'er'); }
        local = local.filter(function (x) { return x !== tmp; });
        var k = msgs.indexOf(tmp); if (k >= 0) msgs[k] = d.message; else msgs.push(d.message);
        delete byId[tmp.id]; byId[d.message.id] = d.message; sig = ''; render();
      }, function () { tmp.pending = false; tmp.failed = true; render(); });
    }
    $('[data-send]', body).onclick = function () { send(); };
    ta.oninput = function () { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; if (Date.now() - tyAt > 2500) { tyAt = Date.now(); KM.api('/api/dm/typing', { method: 'POST', body: { to: admin ? tid : undefined } }); } };
    ta.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(hover:hover)').matches) { e.preventDefault(); send(); } };
    fetchMsgs(true);
    return { destroy: function () { alive = false; clearTimeout(timer); clearTimeout(tyT); } };
  } });
})();
