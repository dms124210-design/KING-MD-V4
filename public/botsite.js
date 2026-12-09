/* "Get Your Own Bot Site" — its own page (menu → just before Download app).
 * 3 steps with a live preview of the site: 1) the site and the bot, 2) channels and payments, 3) checkout (pay; a code is the second choice).
 * While the feature is being finished only admins can use it; everyone else sees "under development".
 * Talks to /api/botsite/* (site/lib/botsite.js). Kept out of index.html on purpose. */
(function () {
  'use strict';
  var _A = function () { return typeof A !== 'undefined' ? A : null; };   /* the site's A is a top-level const (not on window) */
  var S = { step: 1, id: null, info: null, pic: null, picUrl: null, f: { siteName: '', botName: '', slug: '', colour: '', description: '', adminEmails: '', follow: ['', ''], react: ['', '', ''], payAuto: true, bank: { accountName: '', accountNumber: '', bankName: '' }, domain: '' }, slugOk: null, busy: false, dir: 1, codeOpen: false };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var naira = function (n) { return 'KSh ' + Number(n || 0).toLocaleString(); };
  var $ = function (id) { return document.getElementById(id); };
  function api(url, body) {
    return fetch(url, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'x-auth-token': (_A() && _A().token) || '' }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return { success: false, error: 'Server error' }; }); })
      .catch(function () { return { success: false, error: 'Network error — check your connection' }; });
  }
  function css() {
    if ($('bs-css')) return;
    var st = document.createElement('style'); st.id = 'bs-css';
    st.textContent = [
      '#page-botsite .wrap{max-width:1080px}',
      '@keyframes bsUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}',
      '@keyframes bsInR{from{opacity:0;transform:translateX(28px)}to{opacity:1;transform:none}}',
      '@keyframes bsInL{from{opacity:0;transform:translateX(-28px)}to{opacity:1;transform:none}}',
      '@keyframes bsPop{0%{transform:scale(.6);opacity:0}70%{transform:scale(1.08)}100%{transform:scale(1);opacity:1}}',
      '@keyframes bsGlow{0%,100%{opacity:.55}50%{opacity:1}}',
      '@keyframes bsSpin{to{transform:rotate(360deg)}}',
      '.bsx-hero{position:relative;overflow:hidden;border-radius:22px;padding:1.6rem 1.4rem;margin-bottom:1.2rem;border:1px solid var(--bd);background:radial-gradient(120% 140% at 0% 0%,rgba(var(--p-rgb),.22),transparent 55%),radial-gradient(90% 120% at 100% 100%,rgba(var(--p-rgb),.12),transparent 60%),var(--bgc);animation:bsUp .5s ease both}',
      '.bsx-hero::after{content:"";position:absolute;width:220px;height:220px;right:-60px;top:-80px;border-radius:50%;background:rgba(var(--p-rgb),.18);filter:blur(40px);animation:bsGlow 4s ease-in-out infinite}',
      '.bsx-hero h1{font-size:clamp(1.35rem,3.4vw,1.9rem);margin:0 0 .35rem;line-height:1.15;position:relative;z-index:1}.bsx-hero p{margin:0;color:var(--t1);font-size:.92rem;max-width:560px;position:relative;z-index:1}',
      '.bsx-badges{display:flex;flex-wrap:wrap;gap:.45rem;margin-top:1rem;position:relative;z-index:1}.bsx-badges span{display:inline-flex;align-items:center;gap:.4rem;font-size:.74rem;font-weight:600;padding:.35rem .7rem;border-radius:20px;background:var(--bgg);border:1px solid var(--bd);color:var(--t1)}.bsx-badges i{color:var(--p)}',
      '.bsx-grid{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:1.2rem;align-items:start}@media(max-width:900px){.bsx-grid{grid-template-columns:1fr}.bsx-prev{order:-1}}',
      '.bsx-card{border:1px solid var(--bd);border-radius:20px;background:var(--bgc);padding:1.3rem;box-shadow:0 10px 40px rgba(0,0,0,.25);animation:bsUp .45s ease both}',
      '.bsx-steps{display:flex;align-items:center;margin:0 0 1.3rem}.bsx-dot{display:flex;flex-direction:column;align-items:center;gap:.35rem;flex:0 0 auto}.bsx-dot b{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:.85rem;background:var(--bgg);border:2px solid var(--bd);color:var(--t2);transition:all .35s cubic-bezier(.2,.8,.2,1)}',
      '.bsx-dot small{font-size:.68rem;font-weight:600;color:var(--t2);white-space:nowrap;transition:color .3s}.bsx-dot.on b{background:var(--p);border-color:var(--p);color:#fff;box-shadow:0 0 0 5px rgba(var(--p-rgb),.16)}.bsx-dot.on small{color:var(--t0)}.bsx-dot.done b{background:rgba(var(--p-rgb),.16);border-color:var(--p);color:var(--p)}',
      '.bsx-line{flex:1;height:3px;margin:0 .5rem 1.2rem;border-radius:3px;background:var(--bd);overflow:hidden}.bsx-line i{display:block;height:100%;width:0;background:var(--p);transition:width .5s cubic-bezier(.2,.8,.2,1)}.bsx-line.on i{width:100%}',
      '.bsx-pane{animation:bsInR .38s cubic-bezier(.2,.8,.2,1) both}.bsx-pane.back{animation-name:bsInL}',
      '.bsx-pane h2{font-size:1.08rem;margin:0 0 .2rem}.bsx-pane>p.sub{margin:0 0 1.1rem;color:var(--t2);font-size:.84rem}',
      '.bsx-f{margin-bottom:1rem}.bsx-f label{display:block;font-size:.76rem;font-weight:700;color:var(--t1);margin-bottom:.4rem}.bsx-f .hint{font-size:.74rem;color:var(--t2);margin:.35rem 0 0;line-height:1.45}',
      '.bsx-in{width:100%;background:var(--bgg);border:1.5px solid var(--bd);border-radius:12px;padding:.78rem .95rem;color:var(--t0);font-size:.92rem;outline:none;transition:border-color .2s,box-shadow .2s,background .2s;font-family:inherit}',
      '.bsx-in:focus{border-color:var(--p);box-shadow:0 0 0 4px rgba(var(--p-rgb),.12);background:rgba(var(--p-rgb),.04)}.bsx-in::placeholder{color:var(--t2)}textarea.bsx-in{resize:vertical;min-height:70px}',
      '.bsx-two{display:grid;grid-template-columns:1fr 1fr;gap:.8rem}@media(max-width:520px){.bsx-two{grid-template-columns:1fr}}',
      '.bsx-up{display:flex;align-items:center;gap:1rem;padding:.9rem;border:1.5px dashed var(--bd);border-radius:16px;cursor:pointer;transition:border-color .2s,background .2s}.bsx-up:hover{border-color:var(--p);background:rgba(var(--p-rgb),.05)}',
      '.bsx-up .av{width:68px;height:68px;border-radius:50%;flex:0 0 auto;display:grid;place-items:center;background:var(--bgg);overflow:hidden;color:var(--t2);font-size:1.4rem;transition:transform .3s}.bsx-up .av img{width:100%;height:100%;object-fit:cover;animation:bsPop .45s ease both}.bsx-up:hover .av{transform:scale(1.04)}',
      '.bsx-up b{display:block;font-size:.9rem}.bsx-up small{color:var(--t2);font-size:.75rem}',
      '.bsx-link{display:flex;align-items:center;background:var(--bgg);border:1.5px solid var(--bd);border-radius:12px;overflow:hidden;transition:border-color .2s,box-shadow .2s}.bsx-link:focus-within{border-color:var(--p);box-shadow:0 0 0 4px rgba(var(--p-rgb),.12)}',
      '.bsx-link span{padding:0 .15rem 0 .9rem;color:var(--t2);font-size:.86rem;white-space:nowrap}.bsx-link .bsx-in{border:0;background:transparent;box-shadow:none;padding-left:.15rem}',
      '.bsx-msg{font-size:.75rem;margin:.35rem 0 0;color:var(--t2);transition:color .2s}.bsx-msg.ok{color:#22c55e}.bsx-msg.er{color:#ef4444}',
      '.bsx-cols{display:flex;flex-wrap:wrap;gap:.55rem}.bsx-cols button{width:36px;height:36px;border-radius:50%;border:3px solid transparent;cursor:pointer;transition:transform .2s,border-color .2s;box-shadow:0 2px 8px rgba(0,0,0,.25)}.bsx-cols button:hover{transform:scale(1.1)}.bsx-cols button.on{border-color:var(--t0);transform:scale(1.12)}',
      '.bsx-chips{display:flex;flex-direction:column;gap:.5rem}',
      '.bsx-sw{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.9rem 1rem;border:1.5px solid var(--bd);border-radius:14px;background:var(--bgg);margin-bottom:1rem;cursor:pointer;transition:border-color .2s}.bsx-sw:hover{border-color:var(--p)}.bsx-sw b{font-size:.9rem;display:block}.bsx-sw small{color:var(--t2);font-size:.75rem}',
      '.bsx-tg{width:46px;height:26px;border-radius:26px;background:var(--bd);position:relative;flex:0 0 auto;transition:background .25s}.bsx-tg::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left .25s cubic-bezier(.2,.8,.2,1);box-shadow:0 2px 6px rgba(0,0,0,.3)}.bsx-sw.on .bsx-tg{background:#22c55e}.bsx-sw.on .bsx-tg::after{left:23px}',
      '.bsx-sec{font-size:.72rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--p);margin:1.3rem 0 .7rem;display:flex;align-items:center;gap:.5rem}.bsx-sec::after{content:"";flex:1;height:1px;background:var(--bd)}',
      '.bsx-nav{display:flex;gap:.7rem;margin-top:1.3rem}.bsx-btn{flex:1;display:inline-flex;align-items:center;justify-content:center;gap:.5rem;padding:.9rem 1.2rem;border-radius:14px;font-weight:700;font-size:.92rem;cursor:pointer;border:0;font-family:inherit;transition:transform .15s,box-shadow .2s,background .2s,opacity .2s}',
      '.bsx-btn:active{transform:scale(.97)}.bsx-btn.pri{background:linear-gradient(135deg,var(--pl),var(--p) 55%,var(--pd));color:#fff;box-shadow:0 8px 24px rgba(var(--p-rgb),.35)}.bsx-btn.pri:hover{box-shadow:0 12px 30px rgba(var(--p-rgb),.5)}.bsx-btn.sec{background:var(--bgg);border:1.5px solid var(--bd);color:var(--t0)}.bsx-btn.sec:hover{border-color:var(--p)}',
      '.bsx-btn[disabled]{opacity:.55;cursor:not-allowed;box-shadow:none}.bsx-btn .sp{width:16px;height:16px;border:2px solid rgba(255,255,255,.4);border-top-color:#fff;border-radius:50%;animation:bsSpin .7s linear infinite}',
      /* the live preview */
      '.bsx-prev{position:sticky;top:calc(var(--hh) + 16px);animation:bsUp .55s .08s ease both}',
      '.bsx-phone{border-radius:28px;border:1px solid var(--bd);background:var(--bg1,#070707);overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.4)}',
      '.bsx-ph-top{display:flex;align-items:center;gap:.55rem;padding:.75rem .9rem;border-bottom:1px solid rgba(255,255,255,.06);background:rgba(255,255,255,.02)}.bsx-ph-top img,.bsx-ph-top .ph{width:28px;height:28px;border-radius:50%;object-fit:cover;background:var(--bgg)}.bsx-ph-top b{font-size:.85rem;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bsx-ph-top i{color:var(--t2)}',
      '.bsx-ph-body{padding:1.1rem .95rem 1.2rem;text-align:center}.bsx-ph-av{width:76px;height:76px;border-radius:50%;margin:.2rem auto .7rem;overflow:hidden;background:var(--bgg);display:grid;place-items:center;color:var(--t2);font-size:1.6rem;transition:box-shadow .4s}.bsx-ph-av img{width:100%;height:100%;object-fit:cover}',
      '.bsx-ph-body h3{margin:0;font-size:1.05rem;word-break:break-word}.bsx-ph-body p{margin:.3rem 0 1rem;color:var(--t2);font-size:.78rem;min-height:1em}',
      '.bsx-ph-btn{display:block;padding:.75rem;border-radius:12px;color:#fff;font-weight:700;font-size:.82rem;transition:background .4s,box-shadow .4s}',
      '.bsx-ph-tiles{display:grid;grid-template-columns:1fr 1fr;gap:.5rem;margin-top:.7rem}.bsx-ph-tiles span{padding:.65rem .4rem;border-radius:11px;background:rgba(255,255,255,.04);font-size:.7rem;color:var(--t1);display:flex;flex-direction:column;align-items:center;gap:.3rem}.bsx-ph-tiles i{transition:color .4s}',
      '.bsx-ph-url{font-size:.72rem;color:var(--t2);text-align:center;margin:.7rem 0 0;word-break:break-all}',
      /* checkout */
      '.bsx-sum{border:1.5px solid var(--bd);border-radius:16px;overflow:hidden;margin-bottom:1.1rem}.bsx-sum div{display:flex;justify-content:space-between;gap:1rem;padding:.62rem 1rem;font-size:.85rem;border-bottom:1px solid var(--bd)}.bsx-sum div:last-child{border-bottom:0}.bsx-sum span{color:var(--t2)}.bsx-sum b{text-align:right;word-break:break-word;font-weight:600}',
      '.bsx-total{display:flex;align-items:baseline;justify-content:space-between;padding:1rem 1.1rem;border-radius:16px;background:rgba(var(--p-rgb),.08);border:1.5px solid rgba(var(--p-rgb),.3);margin-bottom:1rem}.bsx-total span{color:var(--t1);font-weight:600}.bsx-total b{font-size:1.6rem;font-weight:800;color:var(--t0)}',
      '.bsx-safe{display:flex;align-items:center;justify-content:center;gap:.45rem;font-size:.74rem;color:var(--t2);margin:.7rem 0 0}',
      '.bsx-code-t{display:block;margin:1.1rem auto 0;background:none;border:0;color:var(--t2);font-size:.82rem;cursor:pointer;font-family:inherit;text-decoration:underline;text-underline-offset:3px}.bsx-code-t:hover{color:var(--p)}',
      '.bsx-code{display:grid;grid-template-rows:0fr;transition:grid-template-rows .35s ease}.bsx-code.open{grid-template-rows:1fr}.bsx-code>div{overflow:hidden}.bsx-code .row{display:flex;gap:.5rem;padding-top:.8rem}.bsx-code .bsx-btn{flex:0 0 auto}',
      '.bsx-done{text-align:center;padding:1.6rem .6rem}.bsx-done .ok{width:74px;height:74px;border-radius:50%;margin:0 auto 1rem;display:grid;place-items:center;font-size:2rem;color:#fff;background:linear-gradient(135deg,#34d399,#16a34a);animation:bsPop .55s ease both;box-shadow:0 10px 30px rgba(34,197,94,.35)}',
      '.bsx-req{display:flex;gap:.8rem;align-items:center;border:1.5px solid var(--bd);border-radius:16px;padding:.85rem;margin-bottom:.7rem;animation:bsUp .4s ease both}.bsx-req img{width:48px;height:48px;border-radius:50%;object-fit:cover;background:var(--bgg);flex:0 0 auto}.bsx-req b{display:block}.bsx-req small{color:var(--t2);font-size:.76rem}',
      '.bsx-st{display:inline-block;font-size:.66rem;font-weight:800;padding:.15rem .55rem;border-radius:20px;margin-left:.4rem;vertical-align:middle}.bsx-st.paid,.bsx-st.deploying{background:rgba(245,158,11,.15);color:#f59e0b}.bsx-st.live{background:rgba(34,197,94,.15);color:#22c55e}.bsx-st.rejected,.bsx-st.failed{background:rgba(239,68,68,.15);color:#ef4444}',
      '.bsx-dev{text-align:center;padding:3rem 1.2rem}.bsx-dev .ic{width:84px;height:84px;border-radius:24px;margin:0 auto 1.1rem;display:grid;place-items:center;font-size:2.1rem;color:#fff;background:linear-gradient(135deg,var(--pl),var(--pd));animation:bsPop .6s ease both;box-shadow:0 14px 40px rgba(var(--p-rgb),.35)}.bsx-dev h2{margin:0 0 .4rem}.bsx-dev p{color:var(--t2);margin:0 auto;max-width:420px;font-size:.9rem}',
      /* a real page, not a box: no frame or coloured border around it, fields straight on the page, the buttons stuck to the bottom like an app screen */
      '#page-botsite{min-height:calc(100dvh - var(--hh))}#page-botsite .wrap{max-width:1080px;padding-top:0;padding-bottom:0}',
      '#page-botsite .bsx-hero{border:0;border-radius:0;margin:0 -16px 1.2rem;padding:1.5rem 1.2rem 1.4rem;background:linear-gradient(180deg,rgba(255,255,255,.04),transparent)}',
      '#page-botsite .bsx-hero::after{display:none}',
      '#page-botsite .bsx-card{border:0;background:none;box-shadow:none;padding:0;border-radius:0}',
      '#page-botsite .bsx-in,#page-botsite .bsx-link,#page-botsite .bsx-sw,#page-botsite .bsx-up,#page-botsite .bsx-sum,#page-botsite .bsx-req{border-color:rgba(255,255,255,.09)}',
      'body[data-theme=light] #page-botsite .bsx-in,body[data-theme=light] #page-botsite .bsx-link,body[data-theme=light] #page-botsite .bsx-sw,body[data-theme=light] #page-botsite .bsx-up,body[data-theme=light] #page-botsite .bsx-sum,body[data-theme=light] #page-botsite .bsx-req{border-color:rgba(0,0,0,.1)}',
      '#page-botsite .bsx-badges span{border-color:rgba(255,255,255,.08)}',
      '#page-botsite .bsx-nav{position:sticky;bottom:0;z-index:5;margin:1.4rem -16px 0;padding:.8rem 16px calc(.8rem + env(safe-area-inset-bottom,0px));background:linear-gradient(180deg,transparent,var(--bg0) 30%);}',
      '#page-botsite .bsx-phone{border-color:rgba(255,255,255,.08)}',
      '#page-botsite .bsx-total{border-color:rgba(255,255,255,.1);background:rgba(255,255,255,.04)}',
      '@media(max-width:900px){#page-botsite .bsx-prev{position:static;max-width:300px;margin:0 auto .4rem;width:100%}#page-botsite .bsx-ph-body{padding:.8rem .8rem .9rem}#page-botsite .bsx-ph-tiles{display:none}#page-botsite .bsx-ph-url{margin-top:.5rem}}',
      '@media(min-width:901px){#page-botsite .bsx-grid{gap:2.4rem}#page-botsite .bsx-nav{margin:1.4rem 0 0;padding-left:0;padding-right:0}}',
      '@media (prefers-reduced-motion:reduce){#page-botsite *{animation:none!important;transition:none!important}}'
    ].join('\n');
    document.head.appendChild(st);
  }
  function host() { return $('bsPage'); }

  /* opened from the menu (A.go('botsite') calls this) */
  window.openBotSite = function () {
    var A = _A(); css();
    var h = host(); if (!h) return;
    if (!A || !A.user) { h.innerHTML = devHtml('Sign in first', 'Sign in to get your own bot site.'); return; }
    if (!A.user.isAdmin && !(S.info && S.info.open)) {
      // the feature is still being finished: only admins can open it (the server checks this too)
      h.innerHTML = '<div class="bsx-card" style="margin-top:1rem">' + devHtml('This page is under development', 'Get Your Own Bot Site is almost ready. Check back soon!') + '</div>';
      api('/api/botsite/info').then(function (d) { if (d.success && d.open) { S.info = d; openBotSite(); } });
      return;
    }
    h.innerHTML = '<div class="bsx-card" style="margin-top:1rem;text-align:center;color:var(--t2)">Loading…</div>';
    api('/api/botsite/info').then(function (d) {
      if (!d.success) { h.innerHTML = '<div class="bsx-card">' + devHtml(d.dev ? 'This page is under development' : 'Could not load', d.error || '') + '</div>'; return; }
      S.info = d; if (!S.f.colour) S.f.colour = (d.colours || ['#7c3aed'])[0];
      var open = (d.mine || []).filter(function (r) { return r.status !== 'draft'; });
      var draft = (d.mine || []).filter(function (r) { return r.status === 'draft'; })[0];
      if (draft && !S.id) { S.id = draft.id; fill(draft.form); S.picUrl = draft.hasPicture ? draft.picUrl : null; }
      shell(); if (open.length && S.step === 1 && !S.started) mine(open); else render();
    });
  };
  function devHtml(t, p) { return '<div class="bsx-dev"><div class="ic"><i class="fas fa-screwdriver-wrench"></i></div><h2>' + esc(t) + '</h2><p>' + esc(p) + '</p></div>'; }
  function shell() {
    host().innerHTML =
      '<div class="bsx-hero"><h1>Get Your Own Bot Site</h1><p>Your own website and WhatsApp bot with your name, your picture and your colour. People deploy bots on your site — they run on your own account.</p>' +
      '<div class="bsx-badges"><span><i class="fas fa-palette"></i> Your brand</span><span><i class="fas fa-link"></i> Your own link or domain</span><span><i class="fas fa-wallet"></i> Earn from Premium & coins</span><span><i class="fas fa-user-shield"></i> Your own admin page</span></div></div>' +
      '<div class="bsx-grid"><div class="bsx-card" id="bsMain"></div><div class="bsx-prev" id="bsPrev"></div></div>';
    preview();
  }
  function fill(f) {
    S.f.siteName = f.siteName || ''; S.f.botName = f.botName || ''; S.f.slug = f.slug || ''; S.f.colour = f.colour || S.f.colour; S.f.description = f.description || '';
    S.f.adminEmails = (f.adminEmails || []).join(', '); S.f.follow = [(f.follow || [])[0] || '', (f.follow || [])[1] || '']; S.f.react = [0, 1, 2].map(function (i) { return (f.react || [])[i] || ''; });
    S.f.payAuto = f.payAuto !== false; S.f.bank = f.bank || { accountName: '', accountNumber: '', bankName: '' }; S.f.domain = f.domain || '';
  }
  /* the live preview of their site (follows every change) */
  function preview() {
    var p = $('bsPrev'); if (!p) return;
    var f = S.f, c = f.colour || '#7c3aed', name = f.siteName.trim() || 'Your Site', pic = S.pic || S.picUrl;
    var av = pic ? '<img src="' + esc(pic) + '" alt="">' : '<i class="fas fa-robot"></i>';
    p.innerHTML = '<div class="bsx-phone"><div class="bsx-ph-top">' + (pic ? '<img src="' + esc(pic) + '" alt="">' : '<span class="ph"></span>') + '<b>' + esc(name) + '</b><i class="fas fa-bars"></i></div>' +
      '<div class="bsx-ph-body"><div class="bsx-ph-av" style="box-shadow:0 0 0 3px ' + c + '55,0 8px 30px ' + c + '44">' + av + '</div><h3>' + esc(name) + '</h3><p>' + esc(f.description || 'The best WhatsApp bot') + '</p>' +
      '<span class="bsx-ph-btn" style="background:' + c + ';box-shadow:0 8px 22px ' + c + '55"><i class="fas fa-plus"></i> Deploy ' + esc(f.botName.trim() || name) + '</span>' +
      '<div class="bsx-ph-tiles"><span><i class="fas fa-sliders" style="color:' + c + '"></i>Manage Bot</span><span><i class="fas fa-heart" style="color:' + c + '"></i>Channel React</span><span><i class="fas fa-square-poll-vertical" style="color:' + c + '"></i>Poll Voting</span><span><i class="fas fa-crown" style="color:' + c + '"></i>Premium</span></div></div></div>' +
      '<p class="bsx-ph-url"><i class="fas fa-link"></i> ' + esc(location.host) + '/bot/' + esc(f.slug || 'yourname') + (f.domain ? '<br>' + esc(f.domain) : '') + '</p>';
  }
  function stepsBar() {
    var n = ['Your site', 'Channels & pay', 'Checkout'], h = '<div class="bsx-steps">';
    for (var i = 1; i <= 3; i++) {
      h += '<div class="bsx-dot ' + (i === S.step ? 'on' : i < S.step ? 'done' : '') + '"><b>' + (i < S.step ? '<i class="fas fa-check"></i>' : i) + '</b><small>' + n[i - 1] + '</small></div>';
      if (i < 3) h += '<div class="bsx-line ' + (i < S.step ? 'on' : '') + '"><i></i></div>';
    }
    return h + '</div>';
  }
  // the person's earlier requests (and their state)
  function mine(list) {
    var L = { paid: 'Waiting for setup', deploying: 'Setting up', live: 'Live', failed: 'Setting up', rejected: 'Not accepted' };
    $('bsMain').innerHTML = '<div class="bsx-pane"><h2>Your bot sites</h2><p class="sub">The requests you sent.</p>' + list.map(function (r) {
      return '<div class="bsx-req"><img src="' + esc(r.picUrl) + '" alt="" onerror="this.style.visibility=\'hidden\'"><div style="flex:1;min-width:0"><b>' + esc(r.form.siteName) + '<span class="bsx-st ' + esc(r.status === 'failed' ? 'deploying' : r.status) + '">' + esc(L[r.status] || r.status) + '</span></b><small>' + esc(location.host) + '/bot/' + esc(r.form.slug) + ' · ' + new Date(r.createdAt).toLocaleDateString() + '</small>' +
        (r.siteUrl ? '<div style="margin-top:.35rem"><a href="' + esc(r.link || r.siteUrl) + '" target="_blank" rel="noopener" style="color:var(--p);font-weight:700;font-size:.85rem">Open my site <i class="fas fa-arrow-up-right-from-square"></i></a></div>' : '') +
        (r.dns && r.dns.target ? '<p class="hint" style="font-size:.74rem;color:var(--t2);margin:.35rem 0 0">Your domain: add a <b>CNAME</b> record for <b>' + esc(r.dns.host) + '</b> pointing to <b>' + esc(r.dns.target) + '</b>.</p>' : '') +
        (r.note ? '<p class="hint" style="font-size:.74rem;color:var(--t2);margin:.35rem 0 0">' + esc(r.note) + '</p>' : '') + '</div></div>';
    }).join('') + '<div class="bsx-nav"><button class="bsx-btn pri" id="bsNew"><i class="fas fa-plus"></i> New bot site</button></div></div>';
    $('bsNew').onclick = function () { S.started = true; S.step = 1; render(); };
  }

  function v(id) { var e = $(id); return e ? e.value : ''; }
  function grab() {
    if (S.step === 1 && $('bsName')) { S.f.siteName = v('bsName'); S.f.botName = v('bsBot'); S.f.slug = v('bsSlug'); S.f.description = v('bsDesc'); S.f.adminEmails = v('bsEm'); }
    if (S.step === 2 && $('bsF0')) { S.f.follow = [v('bsF0'), v('bsF1')]; S.f.react = [v('bsR0'), v('bsR1'), v('bsR2')]; S.f.bank = { accountName: v('bsBn'), accountNumber: v('bsBa'), bankName: v('bsBb') }; S.f.domain = v('bsDom'); }
  }
  function go(step) { grab(); S.dir = step > S.step ? 1 : -1; S.step = step; render(); var m = $('bsMain'); if (m && m.getBoundingClientRect().top < 60) window.scrollTo({ top: Math.max(0, window.scrollY + m.getBoundingClientRect().top - 80), behavior: 'smooth' }); }
  function render() {
    var m = $('bsMain'); if (!m) { shell(); m = $('bsMain'); }
    var f = S.f, A = _A(), pane = '<div class="bsx-pane' + (S.dir < 0 ? ' back' : '') + '">';
    if (S.step === 1) {
      m.innerHTML = stepsBar() + pane + '<h2>Your site and your bot</h2><p class="sub">How your site and your bot look to people.</p>' +
        '<div class="bsx-f"><label class="bsx-up" for="bsPic"><span class="av" id="bsAv">' + (S.pic || S.picUrl ? '<img src="' + esc(S.pic || S.picUrl) + '" alt="">' : '<i class="fas fa-camera"></i>') + '</span><span><b>' + (S.pic || S.picUrl ? 'Change picture' : 'Upload the bot picture') + '</b><small>Square looks best · PNG or JPG. It is the picture of your site and your bot.</small></span></label><input type="file" accept="image/png,image/jpeg,image/webp" id="bsPic" hidden></div>' +
        '<div class="bsx-two"><div class="bsx-f"><label for="bsName">Site name</label><input class="bsx-in" id="bsName" maxlength="40" placeholder="e.g. Star Bot" value="' + esc(f.siteName) + '"></div>' +
        '<div class="bsx-f"><label for="bsBot">Bot name</label><input class="bsx-in" id="bsBot" maxlength="40" placeholder="Same as the site name" value="' + esc(f.botName) + '"></div></div>' +
        '<div class="bsx-f"><label for="bsSlug">Your link</label><div class="bsx-link"><span>' + esc(location.host) + '/bot/</span><input class="bsx-in" id="bsSlug" maxlength="24" placeholder="starbot" value="' + esc(f.slug) + '" autocapitalize="off" spellcheck="false"></div><p class="bsx-msg" id="bsSlugMsg">Letters, numbers and - only. You can add your own domain in the next step.</p></div>' +
        '<div class="bsx-f"><label>Main colour</label><div class="bsx-cols" id="bsCols">' + (S.info.colours || []).map(function (c) { return '<button type="button" data-c="' + c + '" class="' + (c === f.colour ? 'on' : '') + '" style="background:' + c + '" aria-label="Colour ' + c + '"></button>'; }).join('') + '</div></div>' +
        '<div class="bsx-f"><label for="bsDesc">Short description <span style="color:var(--t2);font-weight:500">(optional)</span></label><input class="bsx-in" id="bsDesc" maxlength="160" placeholder="The best WhatsApp bot" value="' + esc(f.description) + '"></div>' +
        '<div class="bsx-f"><label for="bsEm">Admin e-mails</label><textarea class="bsx-in" id="bsEm" rows="2" placeholder="you@gmail.com, partner@gmail.com">' + esc(f.adminEmails) + '</textarea><p class="hint">Anyone who signs in with one of these e-mails (Google sign-in works) is an admin of your site. Add as many as you want.</p></div>' +
        '<div class="bsx-nav"><button class="bsx-btn pri" id="bsNext">Continue <i class="fas fa-arrow-right"></i></button></div></div>';
      $('bsPic').onchange = function (e) { var file = e.target.files && e.target.files[0]; if (file) shrink(file, function (u) { if (!u) return A.toast('That picture could not be read', 'er'); S.pic = u; $('bsAv').innerHTML = '<img src="' + u + '" alt="">'; preview(); }); };
      [].forEach.call(document.querySelectorAll('#bsCols button'), function (b) { b.onclick = function () { S.f.colour = b.dataset.c; [].forEach.call(document.querySelectorAll('#bsCols button'), function (x) { x.classList.toggle('on', x === b); }); preview(); }; });
      var nm = $('bsName'), sl = $('bsSlug'), slTouched = !!f.slug, t = null;
      var check = function () { clearTimeout(t); t = setTimeout(function () { var s = sl.value; if (!s) return; api('/api/botsite/slug?s=' + encodeURIComponent(s) + (S.id ? '&id=' + S.id : '')).then(function (d) { var msg = $('bsSlugMsg'); if (!msg || !d.success) return; if (d.slug !== sl.value) sl.value = d.slug; S.f.slug = d.slug; S.slugOk = d.free; msg.className = 'bsx-msg ' + (d.free ? 'ok' : 'er'); msg.innerHTML = d.free ? '<i class="fas fa-check"></i> ' + esc(location.host) + '/bot/' + esc(d.slug) + ' is free' : 'That link is taken — try another'; preview(); }); }, 450); };
      var live = function () { grab(); preview(); };
      nm.oninput = function () { if (!slTouched) { sl.value = nm.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24); check(); } live(); };
      sl.oninput = function () { slTouched = true; check(); live(); };
      $('bsBot').oninput = live; $('bsDesc').oninput = live;
      if (f.slug) check();
      $('bsNext').onclick = function () {
        grab();
        if (!S.pic && !S.picUrl) return A.toast('Upload the bot\'s picture', 'er');
        if (S.f.siteName.trim().length < 2) { $('bsName').focus(); return A.toast('Type the name of your site', 'er'); }
        if (S.slugOk === false) { $('bsSlug').focus(); return A.toast('That link is taken — choose another', 'er'); }
        if (!S.f.adminEmails.trim()) { $('bsEm').focus(); return A.toast('Add at least one admin e-mail', 'er'); }
        go(2);
      };
    } else if (S.step === 2) {
      m.innerHTML = stepsBar() + pane + '<h2>Channels and payments</h2><p class="sub">Everything here can be changed later in your admin page.</p>' +
        '<div class="bsx-sec"><i class="fas fa-bell"></i> Auto follow <span style="color:var(--t2);font-weight:600;text-transform:none;letter-spacing:0">up to 2</span></div>' +
        '<div class="bsx-chips"><input class="bsx-in" id="bsF0" placeholder="https://whatsapp.com/channel/…" value="' + esc(f.follow[0]) + '"><input class="bsx-in" id="bsF1" placeholder="https://whatsapp.com/channel/… (optional)" value="' + esc(f.follow[1]) + '"></div><p class="hint" style="font-size:.74rem;color:var(--t2);margin:.4rem 0 0">Every bot deployed on your site follows these channels.</p>' +
        '<div class="bsx-sec"><i class="fas fa-heart"></i> Auto react <span style="color:var(--t2);font-weight:600;text-transform:none;letter-spacing:0">up to 3</span></div>' +
        '<div class="bsx-chips">' + [0, 1, 2].map(function (i) { return '<input class="bsx-in" id="bsR' + i + '" placeholder="https://whatsapp.com/channel/… (optional)" value="' + esc(f.react[i]) + '">'; }).join('') + '</div><p class="hint" style="font-size:.74rem;color:var(--t2);margin:.4rem 0 0">New posts on these channels get reactions from the bots on your site.</p>' +
        '<div class="bsx-sec"><i class="fas fa-wallet"></i> How your users pay</div>' +
        '<div class="bsx-sw' + (f.payAuto ? ' on' : '') + '" id="bsAuto" role="switch" aria-checked="' + (f.payAuto ? 'true' : 'false') + '" tabindex="0"><div><b>Automatic payments</b><small>Card and bank transfer, confirmed by itself. Your share goes to your balance.</small></div><span class="bsx-tg"></span></div>' +
        '<div class="bsx-f"><label>Bank details for manual payments <span style="color:var(--t2);font-weight:500">(optional)</span></label><input class="bsx-in" id="bsBn" maxlength="60" placeholder="Account name" value="' + esc(f.bank && f.bank.accountName) + '" style="margin-bottom:.55rem"><div class="bsx-two"><input class="bsx-in" id="bsBa" maxlength="20" inputmode="numeric" placeholder="Account number" value="' + esc(f.bank && f.bank.accountNumber) + '"><input class="bsx-in" id="bsBb" maxlength="60" placeholder="Bank" value="' + esc(f.bank && f.bank.bankName) + '"></div><p class="hint">Users can pay straight into this account and you confirm it. Leave it empty to use only automatic payments.</p></div>' +
        '<div class="bsx-sec"><i class="fas fa-globe"></i> Your own domain <span style="color:var(--t2);font-weight:600;text-transform:none;letter-spacing:0">optional</span></div>' +
        '<div class="bsx-f"><input class="bsx-in" id="bsDom" maxlength="120" placeholder="mybot.com" value="' + esc(f.domain) + '" autocapitalize="off" spellcheck="false"><p class="hint">Only if you already bought one. ' + esc(location.host) + '/bot/' + esc(f.slug) + ' always works too.</p></div>' +
        '<div class="bsx-nav"><button class="bsx-btn sec" id="bsBack"><i class="fas fa-arrow-left"></i> Back</button><button class="bsx-btn pri" id="bsNext">Go to checkout <i class="fas fa-arrow-right"></i></button></div></div>';
      var sw = $('bsAuto'), flip = function () { S.f.payAuto = !S.f.payAuto; sw.classList.toggle('on', S.f.payAuto); sw.setAttribute('aria-checked', S.f.payAuto ? 'true' : 'false'); };
      sw.onclick = flip; sw.onkeydown = function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } };
      $('bsDom').oninput = function () { grab(); preview(); };
      $('bsBack').onclick = function () { go(1); };
      $('bsNext').onclick = function () { grab(); save(); };
    } else if (S.step === 3) {
      var price = S.info.price, live = !!(S.info.payLive && price > 0);
      var emails = String(f.adminEmails).split(/[\s,;]+/).filter(Boolean).length;
      m.innerHTML = stepsBar() + pane + '<h2>Checkout</h2><p class="sub">Check your details, then pay to send your request.</p>' +
        '<div class="bsx-sum">' + row('Site', esc(f.siteName)) + row('Bot', esc(f.botName || f.siteName)) + row('Link', esc(location.host) + '/bot/' + esc(f.slug)) + (f.domain ? row('Domain', esc(f.domain)) : '') +
        row('Admins', emails + ' e-mail' + (emails === 1 ? '' : 's')) + row('Auto follow', f.follow.filter(Boolean).length || 'None') + row('Auto react', f.react.filter(Boolean).length || 'None') +
        row('Payments', [f.payAuto ? 'Automatic' : '', f.bank && f.bank.accountNumber ? 'Bank' : ''].filter(Boolean).join(' + ')) + '</div>' +
        '<div class="bsx-total"><span>Total</span><b>' + (price > 0 ? naira(price) : '—') + '</b></div>' +
        '<button class="bsx-btn pri" id="bsPay" style="width:100%"' + (live ? '' : ' disabled') + '><i class="fas fa-lock"></i> ' + (price > 0 ? 'Pay ' + naira(price) : 'Pay') + '</button>' +
        '<p class="bsx-safe"><i class="fas fa-shield-halved"></i> ' + (live ? 'Secure payment by card or bank transfer' : price > 0 ? 'Payment is not available right now' : 'The price is not set yet') + '</p>' +
        '<button class="bsx-code-t" id="bsCodeT">Have a code?</button><div class="bsx-code' + (S.codeOpen ? ' open' : '') + '" id="bsCodeBox"><div><div class="row"><input class="bsx-in" id="bsCode" maxlength="40" placeholder="Enter your code" autocapitalize="characters" spellcheck="false"><button class="bsx-btn sec" id="bsUse">Use</button></div><p class="hint" style="font-size:.74rem;color:var(--t2);margin:.4rem 0 0">Paid the admins another way? They give you a code that completes your request.</p></div></div>' +
        '<div class="bsx-nav"><button class="bsx-btn sec" id="bsBack"><i class="fas fa-arrow-left"></i> Back</button></div></div>';
      $('bsBack').onclick = function () { go(2); };
      $('bsPay').onclick = function () { checkout({}, this); };
      $('bsCodeT').onclick = function () { S.codeOpen = !S.codeOpen; $('bsCodeBox').classList.toggle('open', S.codeOpen); if (S.codeOpen) setTimeout(function () { $('bsCode').focus(); }, 250); };
      $('bsUse').onclick = function () { var c = v('bsCode').trim(); if (!c) return A.toast('Type the code first', 'er'); checkout({ code: c }, this); };
    }
  }
  function row(k, val) { return '<div><span>' + k + '</span><b>' + val + '</b></div>'; }
  function busyBtn(b, on, html) { if (!b) return; if (on) { b.dataset.h = b.innerHTML; b.disabled = true; b.innerHTML = '<span class="sp"></span> ' + (html || 'Please wait…'); } else { b.disabled = false; b.innerHTML = b.dataset.h || html || ''; } }
  function save() {
    if (S.busy) return; S.busy = true;
    var btn = $('bsNext'); busyBtn(btn, true, 'Saving…');
    var f = S.f, body = { id: S.id, siteName: f.siteName, botName: f.botName, slug: f.slug, colour: f.colour, description: f.description, adminEmails: f.adminEmails, follow: f.follow, react: f.react, payAuto: f.payAuto, bank: f.bank, domain: f.domain };
    if (S.pic) body.picture = S.pic;
    api('/api/botsite/request', body).then(function (d) {
      S.busy = false;
      if (!d.success) { busyBtn(btn, false); return _A().toast(d.error || 'Could not save', 'er'); }
      S.id = d.request.id; if (S.pic) { S.picUrl = d.request.picUrl; S.pic = null; }
      S.info.price = d.request.price; go(3);
    });
  }
  function checkout(extra, btn) {
    if (S.busy) return; S.busy = true; busyBtn(btn, true, extra.code ? 'Checking…' : 'Opening payment…');
    api('/api/botsite/checkout', Object.assign({ id: S.id, app: !!window._ehApp }, extra)).then(function (d) {
      S.busy = false;
      if (!d.success) { busyBtn(btn, false); return _A().toast(d.error || 'Could not continue', 'er'); }
      if (d.checkoutUrl) { location.href = d.checkoutUrl; return; }
      var name = d.request && d.request.form ? d.request.form.siteName : S.f.siteName;
      S.id = null; S.step = 1; S.pic = null; S.picUrl = null; S.started = false;
      $('bsMain').innerHTML = '<div class="bsx-done"><div class="ok"><i class="fas fa-check"></i></div><h2 style="margin:0 0 .4rem">Request sent!</h2><p style="color:var(--t2);margin:0 auto 1.2rem;max-width:380px;font-size:.9rem">We are setting up <b style="color:var(--t0)">' + esc(name) + '</b>. You get a notification as soon as it is ready.</p><button class="bsx-btn sec" style="max-width:240px;margin:0 auto" onclick="A.go(\'home\')">Back home</button></div>';
    });
  }
  function shrink(file, cb) {
    var rd = new FileReader();
    rd.onload = function (e) { var im = new Image(); im.onload = function () { var k = Math.min(1, 800 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', 0.85)); }; im.onerror = function () { cb(null); }; im.src = e.target.result; };
    rd.onerror = function () { cb(null); }; rd.readAsDataURL(file);
  }
  window._bsCss = css;
})();

/* ── Admin → Bot Site Requests (site). The same page is in the app (app/botsite-admin.js). ── */
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var T = { tab: 'open', data: null };
  function api(url, body) {
    return fetch(url, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'x-auth-token': (typeof A !== 'undefined' && A.token) || '' }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return { success: false, error: 'Server error' }; }); }).catch(function () { return { success: false, error: 'Network error' }; });
  }
  var L = { paid: 'Waiting for setup', deploying: 'Setting up', live: 'Live', failed: 'Setup problem', rejected: 'Rejected' };
  window.openBotSiteAdmin = function () {
    var x = document.getElementById('m-bsadm');
    if (!x) {
      x = document.createElement('div'); x.className = 'modal'; x.id = 'm-bsadm';
      x.innerHTML = '<div class="mc"><div class="bs-hd"><span class="ic"><i class="fas fa-robot"></i></span><div style="flex:1;min-width:0"><b>Bot Site Requests</b><small>People who want their own bot site</small></div><button class="btn bs" style="padding:.5rem .7rem" onclick="A.closeM(\'bsadm\')" aria-label="Close"><i class="fas fa-times"></i></button></div><div class="bs-body" id="bsaBody"></div></div>';
      document.body.appendChild(x);
      var st = document.createElement('style'); st.textContent = '#m-bsadm{padding:10px;align-items:stretch;justify-content:center}#m-bsadm .mc{max-width:760px;width:100%;height:100%;max-height:none;border-radius:20px;border:1px solid var(--bd);box-shadow:0 20px 60px rgba(0,0,0,.45);background:var(--bgc);padding:0;display:flex;flex-direction:column;overflow:hidden}' +
        '.bs-hd{display:flex;align-items:center;gap:.7rem;padding:1rem 1.1rem;border-bottom:1px solid var(--bd)}.bs-hd .ic{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:linear-gradient(135deg,var(--pl),var(--pd));color:#fff;font-size:1.05rem;flex:0 0 auto}.bs-hd b{display:block;font-size:1rem}.bs-hd small{color:var(--t2);font-size:.75rem}' +
        '.bs-body{flex:1;overflow:auto;padding:1rem 1.1rem 1.2rem}.bs-note{font-size:.78rem;color:var(--t2);margin:.3rem 0 0;line-height:1.45}.bs-er{color:#ef4444}.bs-sum{border:1px solid var(--bd);border-radius:12px;padding:.9rem 1rem;background:var(--bgg);margin-bottom:1rem}' +
        '.bs-st{display:inline-block;font-size:.66rem;font-weight:800;padding:.15rem .55rem;border-radius:20px;margin-left:.4rem;vertical-align:middle}.bs-st.paid,.bs-st.deploying{background:rgba(245,158,11,.15);color:#f59e0b}.bs-st.live{background:rgba(34,197,94,.15);color:#22c55e}.bs-st.rejected,.bs-st.failed{background:rgba(239,68,68,.15);color:#ef4444}' +
        '.bsa-tabs{display:flex;gap:.4rem;flex-wrap:wrap;margin-bottom:.9rem}.bsa-tabs button{padding:.45rem .8rem;border-radius:20px;border:1px solid var(--bd);background:var(--bgg);color:var(--t1);font-weight:600;font-size:.8rem;cursor:pointer;transition:all .2s}.bsa-tabs button.on{background:var(--p);color:#fff;border-color:var(--p)}' +
        '.bsa-cfg{display:grid;grid-template-columns:repeat(3,1fr);gap:.6rem;margin-bottom:.6rem}@media(max-width:560px){.bsa-cfg{grid-template-columns:1fr}}' +
        '.bsa-card{border:1px solid var(--bd);border-radius:14px;padding:.9rem;margin-bottom:.8rem;background:var(--bgg)}.bsa-top{display:flex;gap:.8rem;align-items:center}.bsa-top img{width:54px;height:54px;border-radius:50%;object-fit:cover;background:var(--bd);flex:0 0 auto}' +
        '.bsa-kv{display:grid;grid-template-columns:auto 1fr;gap:.25rem .8rem;font-size:.8rem;margin:.7rem 0}.bsa-kv span{color:var(--t2)}.bsa-kv b{word-break:break-all;font-weight:600}.bsa-act{display:flex;gap:.5rem;flex-wrap:wrap}.bsa-act .btn{padding:.55rem .9rem;font-size:.8rem}';
      document.head.appendChild(st);
    }
    A.openM('bsadm'); load();
  };
  function load() {
    var b = document.getElementById('bsaBody'); b.innerHTML = '<p class="bs-note">Loading…</p>';
    if (T.tab === 'wd') return withdrawals();
    api('/api/admin/botsite/requests?status=' + T.tab).then(function (d) { if (!d.success) { b.innerHTML = '<p class="bs-er">' + esc(d.error || 'Could not load') + '</p>'; return; } T.data = d; paint(); });
  }
  function paint() {
    var d = T.data, c = d.config || {}, b = document.getElementById('bsaBody'), n = d.counts || {};
    var tabs = [['open', 'To do', (n.paid || 0) + (n.deploying || 0) + (n.failed || 0)], ['live', 'Live', n.live || 0], ['wd', 'Withdrawals', null], ['rejected', 'Rejected', n.rejected || 0], ['all', 'All', null]];
    b.innerHTML = '<div class="bsa-tabs">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (T.tab === t[0] ? 'on' : '') + '">' + t[1] + (t[2] != null ? ' (' + t[2] + ')' : '') + '</button>'; }).join('') + '</div>' +
      (T.tab === 'live' && d.requests.length ? '<div class="bsa-act" style="margin-bottom:.9rem"><button class="btn bp" id="bsaUpAll" style="flex:1"><i class="fas fa-rotate"></i> Update all sites</button></div><p class="bs-note" style="margin:-.5rem 0 .9rem">Puts your newest site code on every live site with a saved key. A site with no saved key: press its own Update site once.</p>' : '') +
      '<details class="bs-sum" style="padding:.7rem .9rem"><summary style="cursor:pointer;font-weight:700">Prices and your cut</summary><div style="display:block;margin-top:.7rem"><div class="bsa-cfg">' +
      '<div><label class="fl">Bot site price (KSh )</label><input class="fi" id="bsaPrice" type="number" min="100" placeholder="Empty = codes only" value="' + (c.price == null ? '' : c.price) + '"></div>' +
      '<div><label class="fl">Your cut per Premium month (KSh )</label><input class="fi" id="bsaCut" type="number" min="0" value="' + (c.premiumCut == null ? 500 : c.premiumCut) + '"></div>' +
      '<div><label class="fl">Your cut on coins (%)</label><input class="fi" id="bsaPct" type="number" min="0" max="90" value="' + (c.coinsPct == null ? 33 : c.coinsPct) + '"></div></div>' +
      '<label style="display:flex;align-items:center;gap:.6rem;margin:.2rem 0 .8rem;font-size:.85rem;cursor:pointer"><input type="checkbox" id="bsaOpen"' + (c.open ? ' checked' : '') + '> Open to everyone <span class="bs-note" style="margin:0">(off = "under development", only admins can use it)</span></label>' +
      '<button class="btn bp" id="bsaSave" style="width:100%">Save</button><p class="bs-note">A bot site code: Admin → Redeem Codes → type "Bot site". Premium is KSh 250, so KSh 500 is 33% — the same % on coins keeps it even.</p></div></details>' +
      (d.requests.length ? d.requests.map(card).join('') : '<p class="bs-note" style="text-align:center;padding:2rem 0">Nothing here.</p>');
    [].forEach.call(b.querySelectorAll('[data-t]'), function (x) { x.onclick = function () { T.tab = x.dataset.t; load(); }; });
    var ua = document.getElementById('bsaUpAll'); if (ua) ua.onclick = function () { if (!confirm('Update every live site to your newest code? Each one takes a few minutes; they keep running meanwhile.')) return; ua.disabled = true; api('/api/admin/botsite/update-all', {}).then(function (r) { ua.disabled = false; A.toast(r.success ? 'Updating ' + r.total + ' site(s)' + (r.noKey ? ' · ' + r.noKey + ' need their key once' : '') : (r.error || 'Failed'), r.success ? 'ok' : 'er'); load(); }); };
    document.getElementById('bsaSave').onclick = function () {
      var pr = document.getElementById('bsaPrice').value.trim();
      api('/api/admin/botsite/config', { price: pr === '' ? null : Number(pr), premiumCut: Number(document.getElementById('bsaCut').value), coinsPct: Number(document.getElementById('bsaPct').value), open: document.getElementById('bsaOpen').checked }).then(function (r) { A.toast(r.success ? 'Saved' : (r.error || 'Could not save'), r.success ? 'ok' : 'er'); });
    };
    [].forEach.call(b.querySelectorAll('[data-rj]'), function (x) { x.onclick = function () { var note = prompt('Why? (the person sees this, optional)') ; if (note === null) return; api('/api/admin/botsite/' + x.dataset.rj + '/reject', { note: note }).then(function (r) { A.toast(r.success ? 'Rejected' : (r.error || 'Failed'), r.success ? 'ok' : 'er'); load(); }); }; });
    [].forEach.call(b.querySelectorAll('[data-dp]'), function (x) { x.onclick = function () { deploySheet(x.dataset.dp, !!x.dataset.up, !!x.dataset.ks); }; });
    clearTimeout(T.poll); if (d.requests.some(function (r) { return r.status === 'deploying' || r.updating; })) T.poll = setTimeout(function () { var m = document.getElementById('m-bsadm'); if (m && m.classList.contains('on') && document.getElementById('bsaGo') == null) load(); }, 6000);
  }
  // the bot sites' withdrawals: pay them, then mark them paid (or reject = the money goes back to their balance)
  function withdrawals() {
    var b = document.getElementById('bsaBody');
    api('/api/admin/botsite/withdrawals').then(function (d) {
      var tabs = [['open', 'To do'], ['live', 'Live'], ['wd', 'Withdrawals'], ['rejected', 'Rejected'], ['all', 'All']];
      var head = '<div class="bsa-tabs">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (T.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
      var L = { pending: 'Waiting', paid: 'Paid', rejected: 'Rejected' }, list = (d && d.withdrawals) || [];
      b.innerHTML = head + (list.length ? list.map(function (w) {
        return '<div class="bsa-card"><b>' + esc(w.siteName || 'Bot site') + ' · KSh ' + Number(w.amount).toLocaleString() + '<span class="bs-st ' + (w.status === 'pending' ? 'paid' : w.status === 'paid' ? 'live' : 'rejected') + '">' + esc(L[w.status] || w.status) + '</span></b>' +
          '<div class="bsa-kv"><span>Bank</span><b>' + esc(w.bank.accountName + ' · ' + w.bank.accountNumber + ' · ' + w.bank.bankName) + '</b><span>Asked</span><b>' + new Date(w.at).toLocaleString() + '</b>' + (w.paidAt ? '<span>Done</span><b>' + new Date(w.paidAt).toLocaleString() + (w.by ? ' by @' + esc(w.by) : '') + '</b>' : '') + '</div>' +
          (w.status === 'pending' ? '<div class="bsa-act"><button class="btn bp" data-wp="' + esc(w.id) + '">I paid it</button><button class="btn bs" data-wr="' + esc(w.id) + '">Reject</button></div>' : '') + '</div>';
      }).join('') : '<p class="bs-note" style="text-align:center;padding:2rem 0">No withdrawals.</p>');
      [].forEach.call(b.querySelectorAll('[data-t]'), function (x) { x.onclick = function () { T.tab = x.dataset.t; load(); }; });
      [].forEach.call(b.querySelectorAll('[data-wp],[data-wr]'), function (x) { x.onclick = function () {
        var paid = !!x.dataset.wp; if (!confirm(paid ? 'You sent this money to their bank?' : 'Reject? The amount goes back to their balance.')) return;
        api('/api/admin/botsite/withdrawals/' + (x.dataset.wp || x.dataset.wr) + '/' + (paid ? 'paid' : 'reject'), {}).then(function (r) { A.toast(r.success ? 'Saved' : (r.error || 'Failed'), r.success ? 'ok' : 'er'); load(); });
      }; });
    });
  }
  function card(r) {
    var f = r.form || {};
    var kv = function (k, v) { return v ? '<span>' + k + '</span><b>' + v + '</b>' : ''; };
    return '<div class="bsa-card"><div class="bsa-top"><img src="' + esc(r.picUrl) + '" alt="" onerror="this.style.visibility=\'hidden\'"><div style="flex:1;min-width:0"><b>' + esc(f.siteName) + '<span class="bs-st ' + esc(r.status) + '">' + esc(L[r.status] || r.status) + '</span></b><small style="display:block;color:var(--t2)">by @' + esc(r.username || '?') + ' · ' + new Date(r.paidAt || r.createdAt).toLocaleString() + ' · ' + esc(r.paidBy === 'code' ? 'code' : r.paidBy === 'payment' ? 'paid KSh ' + Number(r.price || 0).toLocaleString() : '—') + '</small></div></div>' +
      '<div class="bsa-kv">' + kv('Bot name', esc(f.botName)) + kv('Link', '/bot/' + esc(f.slug)) + kv('Domain', esc(f.domain || '')) + kv('Colour', '<i style="display:inline-block;width:12px;height:12px;border-radius:50%;background:' + esc(f.colour) + ';vertical-align:middle"></i> ' + esc(f.colour)) +
      kv('Admins', esc((f.adminEmails || []).join(', '))) + kv('Auto follow', esc((f.follow || []).join(' , ') || 'None')) + kv('Auto react', esc((f.react || []).join(' , ') || 'None')) +
      kv('Payments', (f.payAuto ? 'Automatic' : '') + (f.bank ? (f.payAuto ? ' + ' : '') + 'Bank: ' + esc(f.bank.accountName + ' · ' + f.bank.accountNumber + ' · ' + f.bank.bankName) : '')) +
      kv('Setting up', r.status === 'deploying' && r.deploy ? '<span style="color:#e0a400">' + esc(r.deploy.step || '…') + '</span>' : '') + kv('Problem', r.status === 'failed' && r.deploy && r.deploy.error ? '<span style="color:#ef4444">' + esc(r.deploy.error) + '</span>' : '') +
      kv('Domain DNS', r.dns ? (r.dns.target ? 'CNAME <b>' + esc(r.dns.host) + '</b> → ' + esc(r.dns.target) : '<span style="color:#ef4444">' + esc(r.dns.error || 'not added') + '</span>') : '') + kv('Account', esc(r.accountEmail || '')) + kv('Earnings', r.earn ? 'balance KSh ' + Number(r.earn.balance || 0).toLocaleString() + ' · sales KSh ' + Number(r.earn.gross || 0).toLocaleString() + ' · your cut KSh ' + Number(r.earn.cut || 0).toLocaleString() : '') +
      kv('Site', r.siteUrl ? '<a href="' + esc(r.siteUrl) + '" target="_blank" rel="noopener" style="color:var(--p)">' + esc(r.siteUrl) + '</a>' : '') + kv('Note', esc(r.note || '')) + '</div>' +
      (r.updating ? '<p class="bs-note" style="color:#e0a400"><i class="fas fa-rotate fa-spin"></i> Updating: ' + esc((r.deploy && r.deploy.step) || '…') + ' — the site keeps running meanwhile</p>' : r.deploy && r.deploy.error && r.status === 'live' ? '<p class="bs-note bs-er">' + esc(r.deploy.error) + '</p>' : r.status === 'live' && r.deploy && r.deploy.step === 'Updated' ? '<p class="bs-note" style="color:#22c55e">✓ Up to date</p>' : '') +
      (r.status === 'paid' || r.status === 'failed' ? '<div class="bsa-act"><button class="btn bp" data-dp="' + esc(r.id) + '"><i class="fas fa-rocket"></i> Set up site</button><button class="btn bs" data-rj="' + esc(r.id) + '">Reject</button></div>' : r.status === 'live' ? '<div class="bsa-act"><button class="btn bs" data-dp="' + esc(r.id) + '" data-up="1"' + (r.keySaved ? ' data-ks="1"' : '') + '><i class="fas fa-rotate"></i> Update site</button></div>' : '') + '</div>';
  }
  // the server account key and the database(s): the site is then set up on THEIR account
  function deploySheet(id, up, ks) {
    var b = document.getElementById('bsaBody');
    b.innerHTML = '<button class="btn bs" id="bsaBack" style="margin-bottom:.9rem"><i class="fas fa-arrow-left"></i> Back</button>' +
      '<div class="fg"><label class="fl">Their server account API key</label><input class="fi" id="bsaKey" autocomplete="off" spellcheck="false" placeholder="' + (up && ks ? 'Leave empty to use the saved key' : 'API key') + '"></div>' +
      (up ? '<p class="bs-note" style="margin:-.4rem 0 1rem">Puts the newest site code on their site. Same app, same settings and databases — only their key is needed.</p>' : '') + '<div class="fg"' + (up ? ' style="display:none"' : '') + '><label class="fl">Database 1 (required)</label><input class="fi" id="bsaDb1" autocomplete="off" spellcheck="false" placeholder="mongodb+srv://…"></div>' +
      '<div class="fg"' + (up ? ' style="display:none"' : '') + '><label class="fl">Database 2 (optional)</label><input class="fi" id="bsaDb2" autocomplete="off" spellcheck="false" placeholder="mongodb+srv://…"><p class="bs-note">Database 1 holds the site; bots go to database 2 when it is set (else to database 1).</p></div>' +
      '<div id="bsaOut"></div><button class="btn bp" id="bsaGo" style="width:100%"><i class="fas fa-rocket"></i> Check and set up</button>';
    document.getElementById('bsaBack').onclick = paint;
    document.getElementById('bsaGo').onclick = function () {
      var key = document.getElementById('bsaKey').value.trim(), d1 = document.getElementById('bsaDb1').value.trim(), d2 = document.getElementById('bsaDb2').value.trim();
      if ((!key && !(up && ks)) || (!d1 && !up)) return A.toast(up ? 'Their key is needed' : 'The key and database 1 are needed', 'er');
      var go = this; go.disabled = true; go.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Checking…';
      document.getElementById('bsaOut').innerHTML = '';
      api('/api/admin/botsite/' + id + '/deploy', { key: key, db1: d1, db2: d2 || null }).then(function (r) {
        go.disabled = false; go.innerHTML = '<i class="fas fa-rocket"></i> Check and set up';
        if (!r.success) { document.getElementById('bsaOut').innerHTML = '<p class="bs-er" style="margin-bottom:.8rem">' + esc(r.error || 'Failed') + '</p>'; return; }
        A.toast('Setting up — it takes a few minutes', 'ok'); T.tab = 'open'; load();
      });
    };
  }
})();
