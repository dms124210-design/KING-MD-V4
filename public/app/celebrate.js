/* KING MD celebrations + pop-up announcements — one file used by the website AND the installed app.
   - Celebration: the admin's gift (coins / bot space / Premium / redeem code) pops up after login with a big animated card.
   - Pop-up: a broadcast sent with "show as pop-up" appears once, then lives in the notification list.
   Self-contained: it injects its own CSS and only needs a way to read the sign-in token. */
(function () {
  'use strict';
  var cfg = null, busy = false, lastUser = null, lastAt = 0;
  var weak = false; try { weak = (navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4); } catch (e) {}
  var reduce = false; try { reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  var CSS = '' +
    '.cel-ov{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:18px;background:radial-gradient(circle at 50% 30%,rgb(46,20,74),rgb(5,3,12) 70%);opacity:0;transition:opacity .3s}' +
    '.cel-ov.in{opacity:1}' +
    '.cel-cf{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}' +
    '.cel-wrap{position:relative;z-index:3;width:100%;max-width:380px;border-radius:30px;padding:3px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.65);transform:translateY(30px) scale(.9);transition:transform .55s cubic-bezier(.2,1.3,.4,1)}' +
    '.cel-wrap::before{content:"";position:absolute;left:-50%;top:-50%;width:200%;height:200%;background:conic-gradient(from 0deg,#ff3d81,#ffb02e,#ffe14d,#3dff9a,#33c9ff,#9a5bff,#ff3d81);animation:celSpin 3.5s linear infinite;will-change:transform}' +
    '.cel-ov.in .cel-wrap{transform:none}' +
    '.cel-card{position:relative;z-index:1;border-radius:27px;padding:34px 22px 20px;text-align:center;color:#fff;overflow:hidden;font-family:inherit;background:linear-gradient(165deg,#2a1450 0%,#171033 45%,#0e0a22 100%)}' +
    /* party: swaying coloured spotlights, hanging disco ball, speakers that pump to the beat, a string of flashing bulbs */
    '.cel-fx{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1}' +
    '.cel-beam{position:absolute;top:-10px;width:190px;height:78%;transform-origin:50% 0;opacity:.5;clip-path:polygon(46% 0,54% 0,100% 100%,0 100%);animation:celSway 4.2s ease-in-out infinite;will-change:transform}' +
    '.cel-ball{position:absolute;left:50%;top:-4px;margin-left:-31px;width:62px;display:flex;flex-direction:column;align-items:center;z-index:2}' +
    '.cel-ball:before{content:"";width:2px;height:30px;background:rgba(255,255,255,.5)}' +
    '.cel-ball i{width:62px;height:62px;border-radius:50%;display:block;background:repeating-linear-gradient(0deg,rgba(255,255,255,.35) 0 2px,transparent 2px 9px),repeating-linear-gradient(90deg,rgba(255,255,255,.35) 0 2px,transparent 2px 9px),radial-gradient(circle at 34% 30%,#fff,#c9d4ff 30%,#7d86b8 62%,#3a3f66);box-shadow:0 0 30px rgba(255,255,255,.55);animation:celBall 6s linear infinite;will-change:transform}' +
    '.cel-spk{position:absolute;bottom:-14px;width:112px;height:176px;border-radius:14px;background:linear-gradient(160deg,#2b2b3a,#101018);border:2px solid #44445a;box-shadow:0 0 30px rgba(255,255,255,.08) inset,0 10px 30px rgba(0,0,0,.5);display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;z-index:2}' +
    '.cel-spk.l{left:max(2px,calc(50% - 300px));transform:rotate(-4deg)}.cel-spk.r{right:max(2px,calc(50% - 300px));transform:rotate(4deg)}' +
    '.cel-spk b{display:block;border-radius:50%;background:radial-gradient(circle,#555 0 12%,#1c1c26 13% 40%,#2c2c3a 41% 62%,#0d0d14 63%);box-shadow:0 0 0 3px #3a3a4c,0 0 14px rgba(255,80,160,.55);animation:celBeat .5s ease-in-out infinite}' +
    '.cel-spk b.w{width:70px;height:70px}.cel-spk b.t{width:34px;height:34px;box-shadow:0 0 0 3px #3a3a4c,0 0 12px rgba(80,200,255,.6);animation-delay:.25s}' +
    '.cel-bulbs{position:absolute;left:14px;right:14px;top:9px;height:12px;display:flex;justify-content:space-between;z-index:2}' +
    '.cel-bulbs i{width:9px;height:9px;border-radius:50%;background:var(--c);box-shadow:0 0 8px 2px var(--c);animation:celBulb 1.1s steps(1) infinite}' +
    '.cel-bulbs i:nth-child(even){animation-delay:.55s}' +
    '.cel-rays{position:absolute;left:50%;top:150px;width:520px;height:520px;margin:-260px 0 0 -260px;pointer-events:none;opacity:.4;-webkit-mask-image:radial-gradient(circle,#000 8%,transparent 66%);mask-image:radial-gradient(circle,#000 8%,transparent 66%)}' +
    '.cel-rays i{position:absolute;inset:0;background:repeating-conic-gradient(from 0deg,rgba(255,214,102,.22) 0deg 8deg,transparent 8deg 20deg);animation:celSpin 28s linear infinite;will-change:transform}' +
    '.cel-glow{position:absolute;left:50%;top:130px;width:260px;height:260px;margin:-130px 0 0 -130px;border-radius:50%;background:radial-gradient(circle,rgba(255,200,70,.5),transparent 68%);animation:celPulse 2.4s ease-in-out infinite;pointer-events:none}' +
    '.cel-badge{position:relative;display:inline-flex;align-items:center;gap:7px;padding:5px 14px;border-radius:100px;font-size:11px;font-weight:800;letter-spacing:2px;color:#ffd978;background:rgba(255,200,80,.12);border:1px solid rgba(255,200,80,.4)}' +
    '.cel-title{position:relative;margin:14px 0 6px;font-size:25px;line-height:1.15;font-weight:900;background:linear-gradient(100deg,#ff7ab8,#ffd24a,#6ef0a8,#58d3ff,#b58bff,#ff7ab8);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;overflow-wrap:anywhere}' +
    '.cel-msg{position:relative;margin:0 auto;max-width:300px;font-size:14px;line-height:1.5;color:rgba(255,255,255,.78);overflow-wrap:anywhere}' +
    '.cel-stage{position:relative;height:190px;margin:8px 0 0;display:flex;align-items:center;justify-content:center;perspective:700px}' +
    /* 3D coin */
    '.cel-coin{position:relative;width:112px;height:112px;transform-style:preserve-3d;animation:celFlip 3.4s linear infinite;will-change:transform}' +
    '.cel-coin i{position:absolute;inset:0;border-radius:50%;display:block}' +
    '.cel-coin .e{background:linear-gradient(90deg,#9a6a10,#e2a82a,#9a6a10)}' +
    '.cel-coin .f{backface-visibility:hidden;-webkit-backface-visibility:hidden;background:radial-gradient(circle at 32% 28%,#fff2b3 0%,#ffd04a 32%,#e9a216 62%,#b97a08 100%);box-shadow:inset 0 0 0 5px #f9c23a,inset 0 0 0 8px #b87a0b,inset 0 0 18px rgba(255,255,255,.55);display:flex;align-items:center;justify-content:center}' +
    '.cel-coin .f b{font-size:38px;font-weight:900;letter-spacing:-1px;color:#8a5a06;text-shadow:0 2px 0 rgba(255,255,255,.55),0 -1px 0 rgba(0,0,0,.2)}' +
    '.cel-coin .f::after{content:"";position:absolute;inset:0;border-radius:50%;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.55) 50%,transparent 65%)}' +
    '.cel-ico{position:relative;width:132px;height:132px;display:flex;align-items:center;justify-content:center;border-radius:36px;animation:celBob 2.6s ease-in-out infinite;will-change:transform;box-shadow:0 18px 40px rgba(0,0,0,.45),inset 0 0 0 2px rgba(255,255,255,.18)}' +
    '.cel-ico svg{width:76px;height:76px;filter:drop-shadow(0 4px 8px rgba(0,0,0,.35))}' +
    '.cel-ico.prem{background:linear-gradient(145deg,#8b5cf6,#d946ef 55%,#f5b417)}' +
    '.cel-ico.space{background:linear-gradient(145deg,#06b6d4,#3b82f6 60%,#6366f1)}' +
    '.cel-ico.code{background:linear-gradient(145deg,#f97316,#ef4444 55%,#ec4899)}' +
    '.cel-ico.bell{background:linear-gradient(145deg,#f59e0b,#f43f5e)}' +
    '.cel-ico.bell svg{animation:celRing 1.6s ease-in-out infinite;transform-origin:50% 12%}' +
    '.cel-sp{position:absolute;width:14px;height:14px;pointer-events:none;background:#fff6c9;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);animation:celTwinkle 1.8s ease-in-out infinite}' +
    '.cel-ring{position:absolute;width:200px;height:200px;border-radius:50%;border:2px dashed rgba(255,214,102,.35);animation:celSpin 14s linear infinite;pointer-events:none}' +
    '.cel-amt{position:relative;margin-top:2px;font-size:46px;font-weight:900;line-height:1;color:#ffe08a;text-shadow:0 0 24px rgba(255,190,60,.7),0 3px 0 rgba(0,0,0,.35)}' +
    '.cel-amt.pop{animation:celPop .6s cubic-bezier(.2,1.6,.4,1)}' +
    '.cel-lbl{position:relative;margin-top:4px;font-size:13px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:rgba(255,255,255,.7)}' +
    '.cel-code{position:relative;margin:12px auto 0;display:inline-flex;align-items:center;gap:10px;padding:10px 14px;border-radius:14px;background:rgba(255,255,255,.07);border:1.5px dashed rgba(255,214,102,.6);font-family:ui-monospace,Menlo,monospace;font-size:18px;font-weight:800;letter-spacing:2px;color:#ffe08a}' +
    '.cel-code button{border:0;border-radius:9px;padding:6px 10px;font-size:12px;font-weight:800;background:#ffc542;color:#3b2503;cursor:pointer}' +
    '.cel-btn{position:relative;overflow:hidden;display:block;width:100%;margin-top:18px;padding:15px 18px;border:0;border-radius:16px;font-size:16px;font-weight:900;letter-spacing:.3px;color:#3b2503;cursor:pointer;background:linear-gradient(180deg,#ffe58a,#ffbb2e);box-shadow:0 8px 24px rgba(255,170,30,.45),inset 0 -3px 0 rgba(0,0,0,.18);transition:transform .15s}' +
    '.cel-btn:active{transform:scale(.97)}' +
    '.cel-btn::after{content:"";position:absolute;top:0;bottom:0;width:60px;left:0;background:linear-gradient(100deg,transparent,rgba(255,255,255,.75),transparent);transform:translateX(-90px) skewX(-20deg);animation:celSweep 2.6s ease-in-out infinite}' +
    '.cel-btn[disabled]{opacity:.7}' +
    '.cel-btn.done{background:linear-gradient(180deg,#86efac,#22c55e);box-shadow:0 8px 24px rgba(34,197,94,.4),inset 0 -3px 0 rgba(0,0,0,.18);color:#052e16}' +
    '.cel-x{position:relative;display:block;margin:12px auto 0;background:none;border:0;color:rgba(255,255,255,.55);font-size:13px;font-weight:700;cursor:pointer;padding:6px 12px}' +
    '.cel-end{position:relative;margin-top:8px;font-size:12px;color:rgba(255,255,255,.5)}' +
    '.cel-err{position:relative;margin-top:10px;font-size:13px;color:#fca5a5}' +
    '@keyframes celSpin{to{transform:rotate(360deg)}}' +
    '@keyframes celHue{to{filter:hue-rotate(360deg)}}' +
    '@keyframes celSway{0%,100%{transform:rotate(-26deg)}50%{transform:rotate(26deg)}}' +
    '@keyframes celBall{to{transform:rotate(360deg)}}' +
    '@keyframes celBeat{0%,100%{transform:scale(1)}18%{transform:scale(1.14)}}' +
    '@keyframes celBulb{0%{opacity:1}50%{opacity:.2}}' +
    '@keyframes celPulse{0%,100%{transform:scale(.9);opacity:.7}50%{transform:scale(1.1);opacity:1}}' +
    '@keyframes celShine{to{background-position:-300% 0}}' +
    '@keyframes celFlip{to{transform:rotateY(360deg)}}' +
    '@keyframes celBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}.cel-bobw{animation:celBob 2.6s ease-in-out infinite;will-change:transform}' +
    '@keyframes celGloss{0%{background-position:160% 0}60%,100%{background-position:-60% 0}}' +
    '@keyframes celTwinkle{0%,100%{transform:scale(.2) rotate(0);opacity:0}50%{transform:scale(1) rotate(90deg);opacity:1}}' +
    '@keyframes celPop{0%{transform:scale(1)}50%{transform:scale(1.35)}100%{transform:scale(1)}}' +
    '@keyframes celSweep{0%{transform:translateX(-90px) skewX(-20deg)}55%,100%{transform:translateX(460px) skewX(-20deg)}}' +
    '@keyframes celRing{0%,100%{transform:rotate(0)}15%{transform:rotate(16deg)}30%{transform:rotate(-14deg)}45%{transform:rotate(10deg)}60%{transform:rotate(-6deg)}75%{transform:rotate(0)}}' +
    '@media (prefers-reduced-motion:reduce){.cel-wrap,.cel-wrap::before,.cel-fx,.cel-beam,.cel-ball i,.cel-spk b,.cel-bulbs i,.cel-coin,.cel-rays,.cel-glow,.cel-ico,.cel-ring,.cel-sp,.cel-btn::after,.cel-title{animation:none!important}}';

  var SVG = {
    crown: '<svg viewBox="0 0 24 24" fill="none"><path d="M3 8l4 4 5-7 5 7 4-4-2 11H5L3 8z" fill="#ffe27a" stroke="#fff3c4" stroke-width="1.2" stroke-linejoin="round"/><circle cx="3" cy="8" r="1.3" fill="#fff"/><circle cx="12" cy="5" r="1.3" fill="#fff"/><circle cx="21" cy="8" r="1.3" fill="#fff"/><path d="M5 19h14" stroke="#fff3c4" stroke-width="1.4" stroke-linecap="round"/></svg>',
    robot: '<svg viewBox="0 0 24 24" fill="none"><rect x="4" y="8" width="16" height="11" rx="3.5" fill="#fff"/><path d="M12 8V4.5" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="3.6" r="1.6" fill="#ffe27a"/><circle cx="9" cy="13" r="1.8" fill="#3b82f6"/><circle cx="15" cy="13" r="1.8" fill="#3b82f6"/><path d="M9.5 16.6h5" stroke="#6366f1" stroke-width="1.4" stroke-linecap="round"/><path d="M2 12.5v3M22 12.5v3" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>',
    ticket: '<svg viewBox="0 0 24 24" fill="none"><path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8z" fill="#fff"/><path d="M14 6v12" stroke="#ef4444" stroke-width="1.4" stroke-dasharray="2 2"/><path d="M7 10h4M7 13h3" stroke="#f97316" stroke-width="1.6" stroke-linecap="round"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none"><path d="M6 17V11a6 6 0 1 1 12 0v6l1.6 2H4.4L6 17z" fill="#fff"/><path d="M10 21a2 2 0 0 0 4 0" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="4" r="1.2" fill="#ffe27a"/></svg>'
  };

  function css() { if (document.getElementById('cel-css')) return; var s = document.createElement('style'); s.id = 'cel-css'; s.textContent = CSS + (weak ? '.cel-beam{animation:none!important;transform:rotate(-14deg)}.cel-beam:nth-child(even){transform:rotate(14deg)}.cel-wrap::before{animation-duration:8s}.cel-bulbs i{animation:none!important}' : ''); document.head.appendChild(s); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function api(path, body) {
    var h = { 'Content-Type': 'application/json' }, t = cfg.token(); if (t) h['x-auth-token'] = t; if (cfg.app) h['x-eh-app'] = '1';
    return fetch(path, { method: body ? 'POST' : 'GET', headers: h, body: body ? JSON.stringify(body) : undefined }).then(function (r) { return r.json().catch(function () { return {}; }); });
  }
  function fmt(n) { try { return Number(n).toLocaleString(); } catch (e) { return String(n); } }
  function left(ts) {
    var ms = new Date(ts) - Date.now(); if (ms <= 0) return 'ending now';
    var d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4);
    return 'Ends in ' + (d ? d + 'd ' : '') + (h || d ? h + 'h ' : '') + m + 'm';
  }

  /* confetti (canvas, stops by itself) */
  function confetti(cv, power) {
    if (reduce || !cv) return;
    var ctx = cv.getContext('2d'), W = cv.width = cv.offsetWidth, H = cv.height = cv.offsetHeight; power = Math.round((power || 110) * (weak ? .4 : .7));
    var colors = ['#ffd24a', '#ff5d8f', '#6ee7ff', '#a78bfa', '#7cf29c', '#ffffff', '#ff9f43'], P = [], n = power || 110;
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = (6 + Math.random() * 11) * (W / 420);
      P.push({ x: W / 2, y: H * .42, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .28 * (W / 420), r: 3 + Math.random() * 5, c: colors[i % colors.length], rot: Math.random() * 6, vr: (Math.random() - .5) * .4, life: 0, shape: Math.random() < .35 ? 0 : 1 });
    }
    var t0 = Date.now(); (function step() {
      ctx.clearRect(0, 0, W, H); var alive = 0;
      P.forEach(function (p) {
        p.vy += p.g; p.vx *= .992; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life++;
        if (p.y < H + 20) alive++; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = Math.max(0, 1 - p.life / 190); ctx.fillStyle = p.c;
        if (p.shape) ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); else { ctx.beginPath(); ctx.arc(0, 0, p.r * .7, 0, 6.3); ctx.fill(); } ctx.restore();
      });
      if (alive && Date.now() - t0 < 6500) requestAnimationFrame(step); else ctx.clearRect(0, 0, W, H);
    })();
  }

  function sparkles() {
    var o = ''; [[8, 20, .0], [88, 14, .4], [18, 62, .9], [82, 58, .2], [48, 4, .6], [92, 40, 1.2], [4, 44, 1.4]].forEach(function (s) { o += '<i class="cel-sp" style="left:' + s[0] + '%;top:' + s[1] + '%;animation-delay:' + s[2] + 's"></i>'; });
    return o;
  }
  function coinHtml() {
    var edge = ''; for (var z = -4; z <= 4; z += 2) edge += '<i class="e" style="transform:translateZ(' + z + 'px)"></i>';
    return '<div class="cel-bobw"><div class="cel-coin">' + edge + '<i class="f" style="transform:translateZ(5px)"><b>KM</b></i><i class="f" style="transform:rotateY(180deg) translateZ(5px)"><b>KM</b></i></div></div>';
  }
  function giftVisual(c) {
    if (c.giftType === 'coins') return coinHtml();
    if (c.giftType === 'premium') return '<div class="cel-ico prem">' + SVG.crown + '</div>';
    if (c.giftType === 'bot_space') return '<div class="cel-ico space">' + SVG.robot + '</div>';
    return '<div class="cel-ico code">' + SVG.ticket + '</div>';
  }
  function giftText(c) {
    if (c.giftType === 'coins') return { big: '+' + fmt(c.amount), lbl: 'KM coin' + (c.amount === 1 ? '' : 's'), n: c.amount };
    if (c.giftType === 'premium') return { big: fmt(c.amount) + ' day' + (c.amount === 1 ? '' : 's'), lbl: 'of Premium', n: 0 };
    if (c.giftType === 'bot_space') return { big: '+' + fmt(c.amount), lbl: 'bot space' + (c.amount === 1 ? '' : 's'), n: c.amount };
    return { big: 'Gift code', lbl: 'tap claim to reveal it', n: 0 };
  }
  function partyFx() {
    var cols = ['#ff3d81', '#33c9ff', '#ffe14d', '#3dff9a', '#9a5bff'], beams = '', bulbs = '';
    cols.forEach(function (c, i) { beams += '<i class="cel-beam" style="left:' + (i * 24 - 8) + '%;background:linear-gradient(to bottom,' + c + ',transparent 88%);animation-delay:' + (-i * 0.9) + 's;animation-duration:' + (3.6 + i * .5) + 's"></i>'; });
    for (var k = 0; k < 14; k++) bulbs += '<i style="--c:' + cols[k % cols.length] + '"></i>';
    return '<div class="cel-fx">' + beams + '</div><div class="cel-ball"><i></i></div>' +
      '<div class="cel-spk l"><b class="t"></b><b class="w"></b></div><div class="cel-spk r"><b class="t"></b><b class="w"></b></div>';
  }
  function mount(inner, party) {
    css();
    var ov = document.createElement('div'); ov.className = 'cel-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    var bulbs = ''; if (party) { var cc = ['#ff3d81', '#33c9ff', '#ffe14d', '#3dff9a', '#9a5bff']; for (var k = 0; k < 14; k++) bulbs += '<i style="--c:' + cc[k % cc.length] + '"></i>'; }
    ov.innerHTML = (party ? partyFx() : '') + '<canvas class="cel-cf" style="z-index:4"></canvas><div class="cel-wrap"><div class="cel-card">' + (party ? '<div class="cel-bulbs">' + bulbs + '</div>' : '') + '<div class="cel-rays"><i></i></div><div class="cel-glow"></div>' + inner + '</div></div>';
    document.body.appendChild(ov); requestAnimationFrame(function () { requestAnimationFrame(function () { ov.classList.add('in'); }); });
    return ov;
  }
  function close(ov, cb) { ov.classList.remove('in'); setTimeout(function () { ov.remove(); if (cb) cb(); }, 380); }

  function showCelebration(c, next) {
    var g = giftText(c);
    var ov = mount(
      '<div class="cel-badge">🎉 CELEBRATION</div><h2 class="cel-title">' + esc(c.title) + '</h2>' +
      (c.message ? '<p class="cel-msg">' + esc(c.message) + '</p>' : '') +
      '<div class="cel-stage"><div class="cel-ring"></div>' + sparkles() + giftVisual(c) + '</div>' +
      '<div class="cel-amt" data-amt>' + esc(c.giftType === 'coins' || c.giftType === 'bot_space' ? '+0' : g.big) + '</div><div class="cel-lbl">' + esc(g.lbl) + '</div>' +
      '<button class="cel-btn" data-claim>Claim my gift</button><button class="cel-x" data-later>Maybe later</button><div class="cel-end">' + esc(left(c.endsAt)) + '</div><div data-out></div>', true);
    var cv = ov.querySelector('.cel-cf'), amt = ov.querySelector('[data-amt]'), btn = ov.querySelector('[data-claim]'), out = ov.querySelector('[data-out]'), later = ov.querySelector('[data-later]'), claimed = false;
    setTimeout(function () { confetti(cv, 120); }, 350);
    if (g.n && !reduce) { var t0 = Date.now(), dur = 1300; (function tick() { var k = Math.min(1, (Date.now() - t0) / dur), e = 1 - Math.pow(1 - k, 3); amt.textContent = '+' + fmt(Math.round(g.n * e)); if (k < 1 && document.body.contains(amt)) requestAnimationFrame(tick); })(); }
    else if (g.n) amt.textContent = g.big;
    later.onclick = function () { api('/api/celebration/dismiss', { id: c.id }).catch(function () {}); try { if (cfg.onLater) cfg.onLater(c); } catch (e) {} close(ov, next); };
    btn.onclick = function () {
      if (claimed) { close(ov, next); return; }
      btn.disabled = true; btn.textContent = 'Claiming…'; out.innerHTML = '';
      api('/api/celebration/claim', { id: c.id }).then(function (d) {
        if (!d || !d.success) { btn.disabled = false; btn.textContent = 'Try again'; out.innerHTML = '<div class="cel-err">' + esc((d && d.error) || 'Could not claim — check your connection.') + '</div>'; return; }
        claimed = true; btn.disabled = false; btn.classList.add('done'); btn.textContent = 'Awesome! 🎉'; later.style.display = 'none';
        amt.classList.add('pop'); confetti(cv, 170);
        if (d.giftType === 'code' && d.code) {
          amt.textContent = 'Your code';
          out.innerHTML = '<div class="cel-code"><span>' + esc(d.code) + '</span><button type="button" data-copy>Copy</button></div><div class="cel-end">Redeem it from the Redeem Code option.</div>';
          var cp = out.querySelector('[data-copy]'); cp.onclick = function () { try { navigator.clipboard.writeText(d.code); cp.textContent = 'Copied'; } catch (e) { cp.textContent = d.code; } };
        } else out.innerHTML = '<div class="cel-end" style="color:#86efac">' + esc(d.message || 'Gift added') + '</div>';
        try { if (cfg.onClaimed) cfg.onClaimed(d); } catch (e) {}
      }).catch(function () { btn.disabled = false; btn.textContent = 'Try again'; out.innerHTML = '<div class="cel-err">Network error — try again.</div>'; });
    };
  }

  function showPopups(list, i) {
    if (i >= list.length) return;
    var p = list[i];
    var ov = mount('<div class="cel-badge">📣 ANNOUNCEMENT</div><div class="cel-stage" style="height:150px"><div class="cel-ring" style="width:160px;height:160px"></div>' + sparkles() + '<div class="cel-ico bell" style="width:104px;height:104px">' + SVG.bell + '</div></div><h2 class="cel-title" style="font-size:22px">' + esc(p.title) + '</h2><p class="cel-msg" style="white-space:pre-wrap">' + esc(p.code ? String(p.body).replace(/\n*Code: [^\n]*/, '') : p.body) + '</p>' +
      (p.code ? '<div style="display:flex;align-items:center;justify-content:center;gap:8px;margin:2px 0 14px"><code style="font:800 20px ui-monospace,Menlo,monospace;letter-spacing:.12em;padding:8px 14px;border-radius:10px;border:2px dashed rgba(250,204,21,.7);color:#facc15;background:rgba(250,204,21,.08)">' + esc(p.code) + '</code><button class="cel-btn" data-cpc style="width:auto;padding:10px 14px;margin:0">Copy</button></div>' : '') +
      '<button class="cel-btn" data-ok>Got it</button>');
    var cpc = ov.querySelector('[data-cpc]'); if (cpc) cpc.onclick = function () { try { navigator.clipboard.writeText(p.code); cpc.textContent = 'Copied ✓'; } catch (e) { try { prompt('Copy the code:', p.code); } catch (_) {} } };
    var cv = ov.querySelector('.cel-cf'); setTimeout(function () { confetti(cv, 40); }, 300);
    api('/api/popups/seen', { ids: [p.id] }).catch(function () {});
    ov.querySelector('[data-ok]').onclick = function () { close(ov, function () { showPopups(list, i + 1); }); };
  }

  function check() {
    if (!cfg || busy || !cfg.token()) return;
    var uid = cfg.userId ? cfg.userId() : cfg.token();
    if (uid === lastUser && Date.now() - lastAt < 5 * 60 * 1000) return;
    busy = true; lastUser = uid; lastAt = Date.now();
    api('/api/celebration/active').then(function (d) {
      var popups = function () { return api('/api/popups/pending').then(function (p) { busy = false; if (p && p.success && p.popups && p.popups.length) showPopups(p.popups, 0); }).catch(function () { busy = false; }); };
      if (d && d.success && d.celebration) { busy = false; showCelebration(d.celebration, function () { busy = true; popups(); }); busy = false; }
      else popups();
    }).catch(function () { busy = false; });
  }

  window.EHCelebrate = {
    /* start({ token: fn, userId: fn, app: bool, onClaimed: fn }) */
    start: function (c) { cfg = c; setTimeout(check, 1500); document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(check, 800); }); },
    check: check,
    reset: function () { lastUser = null; lastAt = 0; },
    /* open one from the notification list (also after "Maybe later") */
    open: function (id) {
      if (!cfg) return;
      api('/api/celebration/active?id=' + encodeURIComponent(id)).then(function (d) {
        if (d && d.success && d.celebration) showCelebration(d.celebration, function () {});
        else { var m = 'This celebration is over, or you already claimed your gift.'; try { alert(m); } catch (e) {} }
      }).catch(function () { try { alert('Could not open it — check your connection.'); } catch (e) {} });
    },
    preview: function (c) { cfg = cfg || { token: function () { return ''; } }; showCelebration(c, function () {}); }
  };

  /* the installed app starts it by itself: after sign-in, and again when the app comes back to the front */
  var KM = window.KM;
  if (KM && typeof KM.boot === 'function' && KM.on) {
    var begun = false;
    var go = function () {
      if (!begun) { begun = true; window.EHCelebrate.start({ app: true, token: function () { return KM.token; }, userId: function () { return KM.user && (KM.user._id || KM.user.id || KM.user.username) || KM.token; }, onClaimed: function () { try { KM.refreshUser(); } catch (e) {} }, onLater: function () { try { setTimeout(function () { KM.refreshUser(); }, 600); } catch (e) {} } }); }
      else window.EHCelebrate.check();
    };
    KM.on('user', function (u) { if (u) go(); });
    KM.on('logout', function () { window.EHCelebrate.reset(); });
  }
})();
