/* Announcements: our official channel. Only full admins post (text + an optional picture); everyone can read, like, repost,
   share and comment (comments are on unless the admin turns them off for a post). New posts show as a +N badge on the
   floating megaphone button (tab screens) until the channel is opened. */
(function () {
  var KM = window.KM, $ = KM.$, $$ = KM.$$, ic = KM.ic, esc = KM.esc;
  var N = function (x) { x = +x || 0; return x >= 1e6 ? (x / 1e6).toFixed(1).replace('.0', '') + 'M' : x >= 1e3 ? (x / 1e3).toFixed(1).replace('.0', '') + 'K' : String(x); };
  var SVG = {
    mega: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 15-6v14L3 13z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/><path d="M21 9v6"/></svg>',
    repost: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>',
    share: '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13"/></svg>',
    more: '<svg class="i" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
    heartF: '<svg class="i" viewBox="0 0 24 24" fill="currentColor"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>'
  };

  /* the text: links clickable, *bold*, `commands` (tap to copy), bullets — same look as the AI replies */
  function fmt(raw) {
    raw = String(raw || ''); var re = /((?:https?:\/\/|www\.)[^\s<>"']*[^\s<>"'.,;:!?)\]])/gi, out = '', last = 0, m;
    var md = function (t) { return KM.aiMd ? KM.aiMd(esc(t)) : esc(t); };
    while ((m = re.exec(raw))) { var u = /^www\./i.test(m[1]) ? 'https://' + m[1] : m[1]; out += md(raw.slice(last, m.index)) + '<a class="lk" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(m[1]) + '</a>'; last = m.index + m[1].length; }
    return out + md(raw.slice(last));
  }

  /* ── unread count (badge on the floating button) ── */
  var unread = 0, fab = null;
  function seenKey() { return 'eh_ann_seen'; }
  KM.annUnread = function () {
    var since = +(KM.ls.get(seenKey()) || 0);
    return KM.api('/api/ann/unread' + (KM.token ? '' : '?since=' + since)).then(function (r) { var d = r.d || {}; if (d.success) { unread = +d.count || 0; paintFab(); } return unread; });
  };
  function markSeen() {
    unread = 0; paintFab(); KM.ls.set(seenKey(), String(Date.now()));
    if (KM.token) KM.api('/api/ann/seen', { method: 'POST', body: {} });
  }
  function paintFab() {
    if (!fab) return; var n = $('.an-fab-n', fab);
    n.textContent = unread > 99 ? '99+' : '+' + unread; n.hidden = !unread; fab.classList.toggle('has', !!unread);
  }
  function mountFab() {
    if (fab || !document.body) return;
    fab = document.createElement('button'); fab.className = 'an-fab tap'; fab.setAttribute('aria-label', 'Announcements');
    fab.innerHTML = SVG.mega + '<span class="an-fab-n" hidden></span>';
    fab.onclick = function () { KM.buzz && KM.buzz(6); KM.go('ann'); };
    (document.getElementById('app') || document.body).appendChild(fab);
    paintFab();
  }
  function boot() { mountFab(); KM.annUnread(); setInterval(function () { if (!document.hidden) KM.annUnread(); }, 60000); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && fab) KM.annUnread(); });
  if (KM.on) { KM.on('user', function () { setTimeout(KM.annUnread, 400); }); KM.on('logout', function () { setTimeout(KM.annUnread, 400); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 900); }); else setTimeout(boot, 900);

  /* ── a picture made smaller before it is sent ── */
  function shrink(file, cb) {
    var rd = new FileReader();
    rd.onload = function () { var im = new Image(); im.onload = function () { var k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', 0.82), c.width, c.height); }; im.onerror = function () { cb(null); }; im.src = rd.result; };
    rd.readAsDataURL(file);
  }

  function card(p, canPost) {
    var by = p.by || {}, av = by.photo ? '<img src="' + esc(by.photo) + '" alt="" onerror="this.src=\'/logo.png\'">' : '<img src="/logo.png" alt="">';
    var ratio = p.imgW && p.imgH ? ' style="aspect-ratio:' + p.imgW + '/' + p.imgH + '"' : '';
    return '<article class="an-post rise' + (p.pinned ? ' pin' : '') + '" data-id="' + esc(p.id) + '">' +
      (p.pinned ? '<div class="an-pin">' + ic('pin') + ' Pinned</div>' : '') +
      '<div class="an-h"><span class="an-av">' + av + '</span><div class="an-who"><b>' + esc(by.username || 'KING MD') + ' ' + (KM.vBadge ? KM.vBadge(14) : '') + '<span class="an-tag">Admin</span></b><small>' + KM.ago(p.createdAt) + (p.editedAt ? ' · edited' : '') + '</small></div>' +
      (canPost ? '<button class="ibtn tap an-more" data-more aria-label="Post options">' + SVG.more + '</button>' : '') + '</div>' +
      (p.text ? '<div class="an-tx">' + fmt(p.text) + '</div>' : '') +
      (p.image ? '<div class="an-imgw"' + ratio + '><img class="an-img" data-img src="' + esc(p.image) + '" alt="" loading="lazy"></div>' : '') +
      '<div class="an-acts">' +
        '<button class="an-a tap' + (p.liked ? ' on' : '') + '" data-like aria-label="Like">' + (p.liked ? SVG.heartF : ic('heart')) + '<span>' + N(p.likes) + '</span></button>' +
        '<button class="an-a tap rp' + (p.reposted ? ' on' : '') + '" data-repost aria-label="Repost">' + SVG.repost + '<span>' + N(p.reposts) + '</span></button>' +
        '<button class="an-a tap" data-com aria-label="Comments">' + ic('chat') + '<span>' + (p.commentsOn ? N(p.comments) : 'Off') + '</span></button>' +
        '<button class="an-a tap" data-share aria-label="Share">' + SVG.share + '</button>' +
        '<span class="an-views">' + ic('eye') + ' ' + N(p.views) + '</span>' +
      '</div></article>';
  }

  /* someone's reposts (from the Reposts row on a profile): tap one to open it in the channel, marked */
  KM.screen('ann-reposts', { mount: function (scr, name) {
    var f = KM.frame(scr, { bar: 'push', title: 'Reposts', sub: '@' + name }), b = f.body, alive = true;
    b.innerHTML = '<div class="skb" style="height:110px;margin-bottom:12px"></div><div class="skb" style="height:110px"></div>';
    KM.api('/api/ann/reposts/' + encodeURIComponent(name)).then(function (r) {
      if (!alive) return; var d = r.d || {};
      if (!d.success) { b.innerHTML = '<div class="empty"><b>' + esc(d.error || 'Could not load') + '</b></div>'; return; }
      b.innerHTML = d.posts.length ? d.posts.map(function (p) {
        return '<button class="an-rp tap" data-go="' + esc(p.id) + '"><div class="an-rph">' + SVG.repost + ' Reposted ' + KM.ago(p.repostedAt) + '</div><div class="an-rpb">' + (p.image ? '<img src="' + esc(p.image) + '" alt="" loading="lazy">' : '') + '<div class="an-rpt">' + (p.text ? fmt(p.text) : '<i>Picture</i>') + '</div></div>' +
          '<div class="an-rpf">' + ic('heart') + ' ' + N(p.likes) + ' · ' + SVG.repost + ' ' + N(p.reposts) + ' · ' + ic('chat') + ' ' + N(p.comments) + '<span>' + KM.ago(p.createdAt) + '</span></div></button>';
      }).join('') : '<div class="empty"><div class="ei">' + SVG.repost + '</div><b>No reposts yet</b><p>Posts @' + esc(name) + ' reposts from Announcements show here.</p></div>';
      $$('[data-go]', b).forEach(function (x) { x.onclick = function (e) { if (e.target.closest('a,[data-cp-txt]')) return; KM.go('ann/' + x.dataset.go); }; });
    });
    return { destroy: function () { alive = false; } };
  } });

  KM.screen('ann', { mount: function (scr, arg) {
    var f = KM.frame(scr, { bar: 'push', title: 'Announcements', logo: true, verified: true, sub: 'Official updates', acts: '<button class="ibtn tap" data-rf aria-label="Refresh">' + ic('refresh') + '</button>' }), b = f.body, alive = true;
    var posts = [], more = false, canPost = false, loading = false, jump = arg || '', tries = 0;
    b.innerHTML = '<div data-compose></div><div data-feed><div class="skb" style="height:150px;margin-bottom:12px"></div><div class="skb" style="height:150px"></div></div><div data-moreb></div>';
    $('[data-rf]', scr).onclick = function () { load(true); };

    function composer() {
      var box = $('[data-compose]', b); if (!canPost) { box.innerHTML = ''; return; }
      var pic = null, pw = 0, ph = 0;
      box.innerHTML = '<div class="card an-comp"><textarea class="inp" data-t rows="3" maxlength="4000" placeholder="Post an update to everyone…"></textarea>' +
        '<img data-prev alt="" class="an-cprev" hidden><div class="an-crow"><label class="btn alt sm tap">' + ic('image') + ' Picture<input type="file" accept="image/*" data-file hidden></label>' +
        '<label class="an-chk"><input type="checkbox" data-cm checked> Allow comments</label><button class="btn sm tap" data-post>' + ic('send') + ' Post</button></div></div>';
      $('[data-file]', box).onchange = function () { var fl = this.files && this.files[0]; if (!fl) return; shrink(fl, function (d, w, h) { if (!d) return KM.toast('Could not read that picture', 'er'); pic = d; pw = w; ph = h; var pv = $('[data-prev]', box); pv.src = d; pv.hidden = false; }); };
      $('[data-prev]', box).onclick = function () { pic = null; this.hidden = true; };
      $('[data-post]', box).onclick = function () {
        var btn = this, t = $('[data-t]', box).value.trim(); if (!t && !pic) return KM.toast('Write something or add a picture', 'er');
        btn.classList.add('busy');
        KM.api('/api/admin/ann', { method: 'POST', body: { text: t, image: pic, imgW: pw, imgH: ph, commentsOn: $('[data-cm]', box).checked }, timeout: 45000 }).then(function (r) {
          btn.classList.remove('busy'); var d = r.d || {}; if (!d.success) return KM.toast(d.error || 'Could not post', 'er');
          KM.toast('Posted — everyone sees +1', 'ok'); composer(); posts.unshift(d.post); paint();
        });
      };
    }
    function paint() {
      var feed = $('[data-feed]', b); if (!feed) return;
      feed.innerHTML = posts.length ? posts.map(function (p) { return card(p, canPost); }).join('') : '<div class="empty"><b>No announcements yet</b><p>New updates from the team will show here.</p></div>';
      $('[data-moreb]', b).innerHTML = more ? '<button class="btn alt block tap" data-older>Show older posts</button>' : '';
      var ob = $('[data-older]', b); if (ob) ob.onclick = function () { load(false); };
      bind(feed);
      if (jump) {
        var el = feed.querySelector('[data-id="' + jump + '"]');
        if (el) { setTimeout(function () { KM.reveal(el, 'center'); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }, 60); jump = ''; tries = 0; }
        else if (more && tries < 15) { tries++; setTimeout(function () { load(false); }, 50); }
        else { jump = ''; tries = 0; KM.toast('That post was deleted', ''); }
      }
    }
    function find(id) { return posts.filter(function (p) { return p.id === id; })[0]; }
    function bind(feed) {
      $$('.an-post', feed).forEach(function (el) {
        var id = el.dataset.id, p = find(id); if (!p) return;
        var lk = $('[data-like]', el), rp = $('[data-repost]', el);
        lk.onclick = function () { react(p, 'like', lk); };
        rp.onclick = function () { react(p, 'repost', rp); };
        $('[data-com]', el).onclick = function () { comments(p); };
        $('[data-share]', el).onclick = function () { share(p); };
        var im = $('[data-img]', el); if (im) { im.onclick = function () { KM.sheet({ full: true, html: '<img src="' + esc(p.image) + '" alt="" style="width:100%;border-radius:12px">' }); }; im.ondblclick = function () { if (!p.liked) react(p, 'like', lk); }; }
        var mo = $('[data-more]', el); if (mo) mo.onclick = function () { adminMenu(p); };
      });
    }
    function react(p, kind, btn) {
      if (KM.needLogin('Sign in to ' + (kind === 'like' ? 'like' : 'repost') + ' posts.')) return;
      var key = kind === 'like' ? 'liked' : 'reposted', cnt = kind === 'like' ? 'likes' : 'reposts';
      p[key] = !p[key]; p[cnt] = Math.max(0, p[cnt] + (p[key] ? 1 : -1)); redraw(p, btn, kind); KM.buzz && KM.buzz(p[key] ? 8 : 4);
      if (p[key]) { btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); }
      KM.api('/api/ann/posts/' + p.id + '/' + kind, { method: 'POST', body: {} }).then(function (r) {
        var d = r.d || {}; if (!d.success) { p[key] = !p[key]; p[cnt] = Math.max(0, p[cnt] + (p[key] ? 1 : -1)); redraw(p, btn, kind); return KM.toast(d.error || 'Could not save', 'er'); }
        p[key] = d.on; p[cnt] = d.count; redraw(p, btn, kind); if (kind === 'repost' && d.on) KM.toast('Reposted', 'ok');
      });
    }
    function redraw(p, btn, kind) {
      var on = kind === 'like' ? p.liked : p.reposted;
      btn.classList.toggle('on', on); btn.innerHTML = (kind === 'like' ? (on ? SVG.heartF : ic('heart')) : SVG.repost) + '<span>' + N(kind === 'like' ? p.likes : p.reposts) + '</span>';
    }
    function share(p) {
      var url = location.origin + '/?ann=' + p.id, text = String(p.text || 'KING MD V4 update').slice(0, 140);
      if (navigator.share) navigator.share({ title: 'KING MD V4 — Announcement', text: text, url: url }).catch(function () {}); else KM.copy(url, 'Link copied');
    }
    /* comments: a sheet with the list and a box at the bottom */
    function comments(p) {
      var s = KM.sheet({ title: 'Comments', full: true, html: '<div class="an-cl" data-cl><div class="skb" style="height:60px"></div></div>' +
        (p.commentsOn || canPost ? '<div class="an-rbar" data-rbar hidden></div><div class="an-cin"><textarea class="inp" data-ct rows="1" maxlength="500" placeholder="' + (KM.token ? 'Write a comment…' : 'Sign in to comment') + '"></textarea><button class="btn sm tap" data-cs aria-label="Send">' + ic('send') + '</button></div>' : '<div class="an-off">' + ic('lock') + ' Comments are turned off for this post.</div>') });
      var list = $('[data-cl]', s.el);
      var replyTo = null, byId = {}, all = [], openTh = {};
      /* threads: each first comment, then "View N replies" opens its replies (smaller, underneath). A reply to a reply stays in that thread. */
      function topOf(c) { var r = c.rootId, n = 0; while (r && byId[r] && byId[r].rootId && n++ < 6) r = byId[r].rootId; return r && byId[r] ? r : null; }
      function row(c, small) {
        var at = small && c.replyTo && byId[c.replyTo.id] && topOf(byId[c.replyTo.id]) ? '<b class="an-at">@' + esc(c.replyTo.username) + '</b> ' : '';
        return '<div class="an-c' + (small ? ' sm' : '') + '" data-cid="' + esc(c.id) + '"><span class="an-cav tap" data-u="' + esc(c.username) + '">' + (c.photo ? '<img src="' + esc(c.photo) + '" alt="" onerror="this.style.display=\'none\'">' : esc(String(c.username || '?')[0].toUpperCase())) + '</span>' +
          '<div class="an-cb"><div class="an-cm"><b class="tap" data-u="' + esc(c.username) + '">' + esc(c.username) + '</b>' + (KM.badges ? KM.badges({ verified: c.verified, isPremium: c.isPremium, isAdmin: c.isAdmin }, 12) : '') + '<small>' + KM.ago(c.createdAt) + '</small>' +
          (c.canDelete ? '<button class="an-cdel tap" data-cdel aria-label="Delete">' + ic('trash') + '</button>' : '') + '</div>' +
          '<div class="an-ctx">' + at + esc(c.text) + '</div>' +
          '<div class="an-cacts"><button class="an-cl2 tap' + (c.liked ? ' on' : '') + '" data-clike>' + (c.liked ? SVG.heartF : ic('heart')) + '<span>' + (c.likes ? N(c.likes) : '') + '</span></button>' + (p.commentsOn || canPost ? '<button class="an-crb tap" data-crep>Reply</button>' : '') + '</div></div></div>';
      }
      function render(focusId) {
        byId = {}; all.forEach(function (c) { byId[c.id] = c; });
        var roots = all.filter(function (c) { return !topOf(c); });
        list.innerHTML = roots.length ? roots.map(function (r) {
          var kids = all.filter(function (c) { return topOf(c) === r.id; }), op = !!openTh[r.id];
          return '<div class="an-th">' + row(r, false) + (kids.length ? '<button class="an-vr tap" data-vr="' + esc(r.id) + '"><i></i>' + (op ? 'Hide replies' : 'View ' + kids.length + ' repl' + (kids.length === 1 ? 'y' : 'ies')) + '</button><div class="an-kids"' + (op ? '' : ' hidden') + '>' + kids.map(function (k) { return row(k, true); }).join('') + '</div>' : '') + '</div>';
        }).join('') : '<div class="empty" data-none><b>No comments yet</b><p>' + (p.commentsOn ? 'Be the first to share your thoughts.' : '') + '</p></div>';
        bindC();
        if (focusId) { var el = list.querySelector('[data-cid="' + focusId + '"]'); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('flash'); } }
      }
      function setReply(c) {
        replyTo = c; var bar = $('[data-rbar]', s.el); if (!bar) return;
        if (!c) { bar.hidden = true; bar.innerHTML = ''; return; }
        bar.hidden = false; bar.innerHTML = '<span>Replying to <b>@' + esc(c.username) + '</b></span><button class="tap" data-rx aria-label="Cancel">' + ic('x') + '</button>';
        $('[data-rx]', bar).onclick = function () { setReply(null); };
        var t = $('[data-ct]', s.el); if (t) setTimeout(function () { t.focus(); }, 50);
      }
      function load2() {
        KM.api('/api/ann/posts/' + p.id + '/comments').then(function (r) {
          var d = r.d || {}; if (!d.success) { list.innerHTML = '<div class="empty"><b>Could not load the comments</b></div>'; return; }
          all = d.comments; render();
        });
      }
      function bindC() {
        $$('[data-u]', list).forEach(function (x) { x.onclick = function () { s.close(); KM.go('user/' + x.dataset.u); }; });
        $$('[data-vr]', list).forEach(function (x) { x.onclick = function () { openTh[x.dataset.vr] = !openTh[x.dataset.vr]; render(); }; });
        $$('[data-crep]', list).forEach(function (x) { x.onclick = function () { if (KM.needLogin('Sign in to reply.')) { s.close(); return; } setReply(byId[x.closest('[data-cid]').dataset.cid]); }; });
        $$('[data-clike]', list).forEach(function (x) { x.onclick = function () {
          if (KM.needLogin('Sign in to like comments.')) { s.close(); return; }
          var c = byId[x.closest('[data-cid]').dataset.cid]; if (!c) return;
          var paintL = function () { x.classList.toggle('on', c.liked); x.innerHTML = (c.liked ? SVG.heartF : ic('heart')) + '<span>' + (c.likes ? N(c.likes) : '') + '</span>'; };
          c.liked = !c.liked; c.likes = Math.max(0, c.likes + (c.liked ? 1 : -1)); paintL(); if (c.liked) { x.classList.remove('pop'); void x.offsetWidth; x.classList.add('pop'); }
          KM.api('/api/ann/comments/' + c.id + '/like', { method: 'POST', body: {} }).then(function (r) { var d = r.d || {}; if (!d.success) { c.liked = !c.liked; c.likes = Math.max(0, c.likes + (c.liked ? 1 : -1)); paintL(); return KM.toast(d.error || 'Could not save', 'er'); } c.liked = d.on; c.likes = d.count; paintL(); });
        }; });
        $$('[data-cdel]', list).forEach(function (x) { x.onclick = function () {
          var rw = x.closest('[data-cid]'), c = byId[rw.dataset.cid], first = c && !topOf(c);
          KM.confirm({ title: 'Delete this comment?', text: first ? 'Its replies are deleted too.' : '', ok: 'Delete', danger: true }).then(function (y) { if (!y) return;
            KM.api('/api/ann/comments/' + rw.dataset.cid, { method: 'DELETE' }).then(function (r) { var d = r.d || {}; if (!d.success) return KM.toast(d.error || 'Could not delete', 'er'); p.comments = Math.max(0, p.comments - (d.removed || 1)); paint(); load2(); }); });
        }; });
      }
      var ta = $('[data-ct]', s.el), sb = $('[data-cs]', s.el);
      if (ta) {
        ta.oninput = function () { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; };
        ta.onfocus = function () { if (!KM.token) { ta.blur(); s.close(); KM.needLogin('Sign in to comment.'); } };
        sb.onclick = function () {
          var t = ta.value.trim(); if (!t) return; if (KM.needLogin('Sign in to comment.')) return;
          sb.classList.add('busy');
          KM.api('/api/ann/posts/' + p.id + '/comments', { method: 'POST', body: { text: t, replyTo: replyTo ? replyTo.id : null } }).then(function (r) {
            sb.classList.remove('busy'); var d = r.d || {}; if (!d.success) return KM.toast(d.error || 'Could not post', 'er');
            ta.value = ''; ta.style.height = ''; setReply(null);
            all.push(d.comment); byId[d.comment.id] = d.comment; var top = topOf(d.comment); if (top) openTh[top] = true;
            render(d.comment.id); p.comments++; paint();
          });
        };
      }
      load2();
    }
    /* admin: edit, pin, comments on/off, delete */
    function adminMenu(p) {
      var s = KM.sheet({ title: 'Post options', html: '<div class="an-menu">' +
        '<button class="row tap" data-o="edit">' + ic('edit') + '<span>Edit text</span></button>' +
        '<button class="row tap" data-o="pin">' + ic('pin') + '<span>' + (p.pinned ? 'Unpin' : 'Pin to the top') + '</span></button>' +
        '<button class="row tap" data-o="cm">' + ic('chat') + '<span>' + (p.commentsOn ? 'Turn comments off' : 'Turn comments on') + '</span></button>' +
        '<button class="row tap er" data-o="del">' + ic('trash') + '<span>Delete post</span></button></div>' });
      var save = function (body, msg) { KM.api('/api/admin/ann/' + p.id, { method: 'PUT', body: body }).then(function (r) { var d = r.d || {}; if (!d.success) return KM.toast(d.error || 'Could not save', 'er'); KM.toast(msg, 'ok'); load(true); }); };
      $$('[data-o]', s.el).forEach(function (x) { x.onclick = function () {
        var o = x.dataset.o; s.close();
        if (o === 'pin') save({ pinned: !p.pinned }, p.pinned ? 'Unpinned' : 'Pinned');
        else if (o === 'cm') save({ commentsOn: !p.commentsOn }, p.commentsOn ? 'Comments turned off' : 'Comments turned on');
        else if (o === 'del') KM.confirm({ title: 'Delete this post?', text: 'Its likes and comments are deleted too.', ok: 'Delete', danger: true }).then(function (y) { if (y) KM.api('/api/admin/ann/' + p.id, { method: 'DELETE' }).then(function (r) { if (!(r.d || {}).success) return KM.toast('Could not delete', 'er'); posts = posts.filter(function (q) { return q.id !== p.id; }); paint(); KM.toast('Deleted', 'ok'); }); });
        else {
          var e = KM.sheet({ title: 'Edit post', html: '<textarea class="inp" data-et rows="6" maxlength="4000">' + esc(p.text) + '</textarea><button class="btn block tap" data-es style="margin-top:10px">Save</button>' });
          $('[data-es]', e.el).onclick = function () { e.close(); save({ text: $('[data-et]', e.el).value }, 'Saved'); };
        }
      }; });
    }
    function load(fresh) {
      if (loading) return; loading = true;
      var last = !fresh && posts.length ? posts[posts.length - 1].id : '';
      KM.api('/api/ann/posts' + (last ? '?before=' + last : '')).then(function (r) {
        loading = false; if (!alive) return; var d = r.d || {};
        if (!d.success) { if (fresh) $('[data-feed]', b).innerHTML = '<div class="empty"><b>Could not load</b><p>Check your connection and try again.</p></div>'; return; }
        canPost = !!d.canPost; more = !!d.more;
        posts = fresh ? d.posts : posts.concat(d.posts.filter(function (p) { return !find(p.id); }));
        if (fresh) composer();
        paint();
        if (fresh) markSeen();
      });
    }
    load(true);
    return { show: function (a) { if (a) { jump = a; paint(); } markSeen(); }, destroy: function () { alive = false; } };
  } });
})();
