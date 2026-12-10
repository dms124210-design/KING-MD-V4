/* KING MD V4 app — core: icons, helpers, account, router, sheets, toasts, ads, login */
(function () {
  'use strict';
  var KM = window.KM = {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  KM.$ = $; KM.$$ = $$;

  /* ───── storage ───── */
  var mk = function (o) { return { get: function (k) { try { return o.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { o.setItem(k, v); } catch (e) {} }, del: function (k) { try { o.removeItem(k); } catch (e) {} },
    json: function (k, d) { try { var v = JSON.parse(o.getItem(k)); return v == null ? d : v; } catch (e) { return d; } } }; };
  KM.ls = mk(window.localStorage); KM.ss = mk(window.sessionStorage);
  /* ALTCHA: the "I'm not a robot" box (QR code, Channel React, Poll Vote). KM.altchaBox() is the HTML; KM.altchaPayload(el)
     gives a fresh answer (it runs by itself when the box was not ticked) and resets the box, since each answer works once. */
  var _altP = null, _altUrl = '/api/altcha/challenge';
  // every box, from the moment it exists: remember its answer when it is solved (capture = also events that do not bubble)
  document.addEventListener('statechange', function (e) { var w = e.target; if (!w || w.tagName !== 'ALTCHA-WIDGET') return; var d = e.detail || {}; w._ehP = d.state === 'verified' ? (d.payload || w._ehP) : null; }, true);
  document.addEventListener('verified', function (e) { var w = e.target; if (w && w.tagName === 'ALTCHA-WIDGET' && e.detail && e.detail.payload) w._ehP = e.detail.payload; }, true);
  var _altFromBox = function (w) {   // the answer the box itself holds (its hidden field)
    try { var f = w.querySelector('input[name="altcha"]') || (w.shadowRoot && w.shadowRoot.querySelector('input[name="altcha"]')) || (w.closest('form') && w.closest('form').querySelector('input[name="altcha"]')); return f && f.value ? f.value : null; } catch (e) { return null; }
  };
  KM.altchaLoad = function () {
    if (_altP) return _altP;
    fetch('/api/settings').then(function (r) { return r.json(); }).then(function (d) { if (d && d.altchaChallenge) { _altUrl = d.altchaChallenge; document.querySelectorAll('altcha-widget').forEach(function (w) { w.setAttribute('challenge', _altUrl); }); } }).catch(function () {});
    return _altP = new Promise(function (res) { var s = document.createElement('script'); s.type = 'module'; s.src = '/vendor/altcha.js'; s.onload = function () { res(true); }; s.onerror = function () { _altP = null; res(false); }; document.head.appendChild(s); });
  };
  // the button under a box (sel, found in the same form / block) stays dim and cannot be pressed until the box says "Verified"
  var _gateAll = function () {
    document.querySelectorAll('.eh-altcha[data-gate]').forEach(function (box) {
      var w = box.querySelector('altcha-widget'), host = box.closest('form') || box.parentElement, b = host && host.querySelector(box.getAttribute('data-gate')); if (!w || !b) return;
      var st; try { st = w.getState && w.getState(); } catch (e) {}
      b.classList.toggle('eh-gated', box.offsetParent !== null && st !== 'verified');
    });
  };
  document.addEventListener('statechange', _gateAll, true); setInterval(_gateAll, 400);
  KM.altchaBox = function (sel) { KM.altchaLoad(); return '<div class="eh-altcha" data-gate="' + (sel || '') + '" style="margin:4px 0 14px"><altcha-widget challenge="' + _altUrl + '" name="altcha" type="checkbox" workers="4"></altcha-widget></div>'; };
  KM.altchaPayload = function (root) {
    return KM.altchaLoad().then(function (ok) {
      var w = ok && root && (root.tagName === 'ALTCHA-WIDGET' ? root : root.querySelector('altcha-widget'));
      if (!w) return null;
      var take = function (p) { w._ehP = null; try { w.reset(); } catch (e) {} return p; };
      if (!w._ehW) { w._ehW = 1; w.addEventListener('statechange', function (e) { var d = e.detail || {}; w._ehP = d.state === 'verified' ? d.payload : null; }); }
      var st = 'unverified'; try { st = w.getState ? w.getState() : st; } catch (e) {}
      if (st === 'verified' && (w._ehP || _altFromBox(w))) return take(w._ehP || _altFromBox(w));
      // the person must tick the box themselves: not ticked = nothing is sent (the box is shown and shaken)
      if (st !== 'verifying') {
        try { if (st === 'error') w.reset(); } catch (e) {}
        try { w.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
        if (w.animate) w.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-10px)' }, { transform: 'translateX(10px)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(0)' }], { duration: 450 });
        return null;
      }
      return new Promise(function (res) {   // ticked and still working: wait for it
        var t = setTimeout(function () { res(null); }, 45000);
        var on = function (e) { var d = e.detail || {}; if (d.state === 'verified' && d.payload) { clearTimeout(t); w.removeEventListener('statechange', on); res(take(d.payload)); } else if (d.state === 'error') { clearTimeout(t); w.removeEventListener('statechange', on); res(null); } };
        w.addEventListener('statechange', on);
      });
    });
  };

  /* ───── theme (dark unless the person picks light; same key as the site) ───── */
  KM.theme = function () { return KM.ls.get('eh_theme') === 'light' ? 'light' : 'dark'; };
  function applyTheme() {
    var t = KM.theme(), d = document.documentElement; d.setAttribute('data-theme', t); d.style.background = t === 'light' ? '#f2f3f8' : '#030303';
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', t === 'light' ? '#f2f3f8' : '#030303');
    var c = document.querySelector('meta[name=color-scheme]'); if (c) c.setAttribute('content', t);
  }
  KM.setTheme = function (t) { KM.ls.set('eh_theme', t === 'light' ? 'light' : 'dark'); applyTheme(); KM.emit('theme', KM.theme()); };
  /* the first time the app is opened: "Light or dark?" with a small picture of the home screen in each */
  KM.askTheme = function () {
    if (KM.ls.get('eh_theme_asked') || KM.ls.get('eh_theme')) return;
    if (KM.curName === 'welcome' || document.querySelector('.sheet.on')) { setTimeout(KM.askTheme, 4000); return; }
    KM.ls.set('eh_theme_asked', '1');   // shown once: closing it (X) means it never shows again; the look is then changed in Settings
    var ph = function (t) {
      return '<div class="tp-ph tp-' + t + '"><div class="tp-bar"><i class="tp-lg"></i><i class="tp-tl"></i><i class="tp-bt"></i></div><i class="tp-s1"></i><i class="tp-s2"></i><div class="tp-hero"><i></i><i></i><b></b></div>' +
        '<div class="tp-grid">' + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return '<span><i style="--h:' + (i * 45) + '"></i><em></em></span>'; }).join('') + '</div><div class="tp-tabs"><i></i><i></i><b></b><i></i><i></i></div></div>';
    };
    var cur = KM.theme();
    var s = KM.sheet({ title: 'Choose your look', html: '<p class="sub" style="margin:0 0 14px;text-align:center">How do you want the app to look? You can change it any time in Settings.</p>' +
      '<div class="tp-row"><button class="tp-opt tap" data-t="light">' + ph('light') + '<b>☀️ Light</b></button><button class="tp-opt tap" data-t="dark">' + ph('dark') + '<b>🌙 Dark</b></button></div>' +
      '<button class="btn block tap" data-ok style="margin-top:16px">Continue</button>' });
    var paint = function () { $$('.tp-opt', s.el).forEach(function (b) { b.classList.toggle('on', b.dataset.t === cur); }); };
    $$('.tp-opt', s.el).forEach(function (b) { b.onclick = function () { cur = b.dataset.t; KM.buzz(6); KM.setTheme(cur); paint(); }; });
    $('[data-ok]', s.el).onclick = function () { KM.setTheme(cur); s.close(); };
    paint();
  };
  /* An ad that must be watched for `wait` seconds: the time starts when the person leaves for the ad. Coming back before
     the time is up = early(secondsLeft) (that ad no longer counts: open it again); coming back after = done(). */
  KM.adGuard = function (wait, cb) {
    var at = Date.now(), away = false, fin = false;
    var leave = function () { if (!fin) away = true; };
    var back = function () { if (fin || !away) return; fin = true; off(); var el = Date.now() - at; if (el < wait * 1000) cb.early(Math.ceil((wait * 1000 - el) / 1000)); else cb.done(); };
    var vis = function () { if (document.hidden) leave(); else back(); };
    var off = function () { document.removeEventListener('visibilitychange', vis); window.removeEventListener('blur', leave); window.removeEventListener('focus', back); };
    document.addEventListener('visibilitychange', vis); window.addEventListener('blur', leave); window.addEventListener('focus', back);
    return { at: at, stop: function () { fin = true; off(); } };
  };

  /* AI replies: `code` / *.command* become tap-to-copy chips, **bold** / *bold* / _italic_, bullets and headings */
  KM.aiMd = function (t) {   // t is already escaped HTML text
    var keep = [], hold = function (h) { keep.push(h); return '\u0000' + (keep.length - 1) + '\u0000'; };
    t = String(t || '').replace(/```(?:[a-z0-9]+\n)?([\s\S]*?)```/gi, function (_, c) { return hold('<pre class="ai-code" data-cp-txt title="Tap to copy">' + c.replace(/^\n+|\n+$/g, '') + '</pre>'); });
    t = t.replace(/`([^`\n]{1,200})`/g, function (_, c) { return hold('<code class="ai-cmd" data-cp-txt title="Tap to copy">' + c + '</code>'); });
    t = t.replace(/^(\s*)[-*•]\s+/gm, '$1• ');
    t = t.replace(/^#{1,4}\s+(.+)$/gm, '<b>$1</b>');
    t = t.replace(/\*\*([^*\n]{1,200}?)\*\*/g, '<b>$1</b>');
    t = t.replace(/(^|[\s(>])\*([.!#\/][^\s*][^*\n]{0,80}?)\*(?=$|[\s).,!?:;<])/gm, function (_, p, c) { return p + hold('<code class="ai-cmd" data-cp-txt title="Tap to copy">' + c + '</code>'); });
    t = t.replace(/(^|[\s(>])\*([^\s*][^*\n]{0,200}?)\*(?=$|[\s).,!?:;<])/gm, '$1<b>$2</b>');
    t = t.replace(/(^|[\s(>])_([^\s_][^_\n]{0,200}?)_(?=$|[\s).,!?:;<])/gm, '$1<i>$2</i>');
    return t.replace(/\u0000(\d+)\u0000/g, function (_, i) { return keep[+i]; });
  };
  document.addEventListener('click', function (e) { var c = e.target && e.target.closest && e.target.closest('[data-cp-txt]'); if (!c) return; e.stopPropagation(); if (KM.copy) KM.copy(c.textContent, 'Copied'); }, true);

  /* ───── tiny helpers ───── */
  KM.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  KM.fmt = function (n) { return Number(n || 0).toLocaleString(); };
  KM.buzz = function (n) { try { if (navigator.vibrate) navigator.vibrate(n || 8); } catch (e) {} };
  KM.ic = function (n, cls) { return '<svg class="i' + (cls ? ' ' + cls : '') + '"><use href="#i-' + n + '"/></svg>'; };
  KM.ago = function (t) {
    var s = Math.max(0, (Date.now() - new Date(t).getTime()) / 1000);
    if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + 'm ago'; if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    if (s < 604800) return Math.floor(s / 86400) + 'd ago'; return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  };
  KM.date = function (t) { return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); };
  KM.left = function (ms) {   // "3 days", "5 hours", "12 minutes"
    var d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000);
    return d >= 1 ? d + (d === 1 ? ' day' : ' days') : h >= 1 ? h + (h === 1 ? ' hour' : ' hours') : Math.max(1, m) + ' min';
  };
  KM.copy = function (text, msg) {
    var done = function () { KM.toast(msg || 'Copied', 'ok'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    else fallback();
    function fallback() { try { var t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); done(); } catch (e) { KM.toast('Could not copy', 'er'); } }
  };
  /* download a payment receipt (PNG, any status) — fetched with the sign-in token, saved to the device */
  KM.downloadReceipt = function (ref, btn) {
    if (!ref) return;
    if (btn) btn.classList.add('busy');
    fetch('/api/payments/receipt-image/' + encodeURIComponent(ref), { headers: { 'x-auth-token': KM.token || '' } })
      .then(function (r) { if (!r.ok) throw 0; return r.blob(); })
      .then(function (b) {
        var u = URL.createObjectURL(b), a = document.createElement('a');
        a.href = u; a.download = 'KING MD-receipt-' + ref + '.png'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
        KM.toast('Receipt downloaded', 'ok');
      })
      .catch(function () { KM.toast('Could not download the receipt', 'er'); })
      .finally(function () { if (btn) btn.classList.remove('busy'); });
  };
  /* download a coin-transaction receipt (PNG) by its id */
  KM.downloadCoinReceipt = function (id, btn) {
    if (!id) return;
    if (btn) btn.classList.add('busy');
    fetch('/api/coins/receipt-image/' + encodeURIComponent(id), { headers: { 'x-auth-token': KM.token || '' } })
      .then(function (r) { if (!r.ok) throw 0; return r.blob(); })
      .then(function (b) {
        var u = URL.createObjectURL(b), a = document.createElement('a');
        a.href = u; a.download = 'KING MD-coin-receipt-' + id + '.png'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
        KM.toast('Receipt downloaded', 'ok');
      })
      .catch(function () { KM.toast('Could not download the receipt', 'er'); })
      .finally(function () { if (btn) btn.classList.remove('busy'); });
  };
  /* tells the site this phone is using the app (about every 4 minutes while it is open): signed in or just looking as a guest */
  var pingAt = 0;
  KM.ping = function (force) {
    try {
      if (document.hidden || (!force && Date.now() - pingAt < 240000)) return; pingAt = Date.now();
      fetch('/api/app/ping', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-auth-token': KM.token || '' }, body: JSON.stringify({ did: KM.devId() }), keepalive: true }).catch(function () {});
    } catch (e) {}
  };
  setInterval(function () { KM.ping(); }, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) KM.ping(); });
  KM.devId = function () {
    var d = KM.ls.get('eh_dev');
    if (!/^[0-9a-f]{16,40}$/.test(d || '') && !/^dev_/.test(d || '')) { var b = new Uint8Array(12); crypto.getRandomValues(b); d = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); KM.ls.set('eh_dev', d); }
    return d;
  };

  /* ───── icons (inline, so nothing has to load) ───── */
  var P = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
    chat: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    poll: '<path d="M18 20V10M12 20V4M6 20v-6"/>',
    gift: '<path d="M20 12v10H4V12"/><rect x="2" y="7" width="20" height="5" rx="1"/><path d="M12 22V7M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
    gem: '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M11 3 8 9l4 12 4-12-3-6M2 9h20"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
    play: '<circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4z"/>',
    bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14v2"/>',
    cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    trend: '<path d="m23 6-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v6h-6"/>',
    crown: '<path d="m2 4 3 12h14l3-12-6 5-4-7-4 7z"/><path d="M5 20h14"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    chevL: '<path d="m15 18-6-6 6-6"/>', chevR: '<path d="m9 18 6-6-6-6"/>', chevD: '<path d="m6 9 6 6 6-6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>', plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    send: '<path d="m22 2-7 20-4-9-9-4zM22 2 11 13"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    edit: '<path d="M17 3a2.85 2.85 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22"/>',
    star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    phone: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
    server: '<rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/><path d="M6 6h.01M6 18h.01"/>',
    robot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 13h.01M15 13h.01M9 17h6"/><circle cx="12" cy="3" r="1"/>',
    key: '<path d="m21 2-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.78 7.78 5.5 5.5 0 0 1 7.78-7.78zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    pin: '<path d="M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
    reply: '<path d="m9 17-5-5 5-5M20 18v-2a4 4 0 0 0-4-4H4"/>',
    smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
    ext: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/>',
    wallet: '<path d="M20 12V8H6a2 2 0 0 1-2-2c0-1.1.9-2 2-2h12v4M4 6v12c0 1.1.9 2 2 2h14v-4M18 12a2 2 0 0 0 0 4h4v-4z"/>',
    sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3z"/>',
    doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    warn: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3zM12 9v4M12 17h.01"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    code: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>',
    hash: '<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
    tv: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="m17 2-5 5-5-5"/>',
    plug: '<path d="M9 2v6M15 2v6M7 8h10v4a5 5 0 0 1-10 0z"/><path d="M12 17v5"/>',
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>'
  };
  var sprite = '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + Object.keys(P).map(function (k) { return '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + P[k] + '</symbol>'; }).join('') + '</svg>';
  KM.sprite = sprite;

  /* ───── events ───── */
  var subs = {};
  KM.on = function (ev, fn) { (subs[ev] = subs[ev] || []).push(fn); return function () { subs[ev] = (subs[ev] || []).filter(function (f) { return f !== fn; }); }; };
  KM.emit = function (ev, a) { (subs[ev] || []).slice().forEach(function (f) { try { f(a); } catch (e) { console.error(e); } }); };

  /* ───── account ───── */
  KM.token = KM.ls.get('eh_tok') || null;
  try { if (window.EmmyApp && window.EmmyApp.setToken && KM.token) window.EmmyApp.setToken(KM.token); } catch (e) {}   /* the Android app keeps the sign-in so it can fetch new notifications */
  KM.user = KM.token ? KM.ls.json('eh_usr', null) : null;
  try { var _u0 = KM.user; document.documentElement.classList.toggle('prem', !!(_u0 && (_u0.isPremium || _u0.proPlan))); } catch (e) {}
  var HEX = { pink: '#ff2e93', blue: '#3b82f6', green: '#10b981', red: '#ef4444', purple: '#a855f7', orange: '#f97316', gold: '#f0b429', aurora: '#db2777' };
  KM.ACCENTS = HEX;
  KM.accent = function () {
    var u = KM.user, a = (u && u.accentColor) || KM.ls.get('eh_accent') || 'pink';
    if ((a === 'gold' || a === 'aurora') && !(u && u.isPremium)) a = 'pink';
    var h = HEX[a] || HEX.pink, n = parseInt(h.slice(1), 16), r = document.documentElement.style;
    r.setProperty('--p', h); r.setProperty('--p-rgb', ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255));
    try { document.documentElement.setAttribute('data-accent', a); } catch (e) {}   /* so the accent-matched logo (CSS content:) kicks in */
    return a;
  };
  KM.setUser = function (u) {
    KM.user = u; if (u) KM.ls.set('eh_usr', JSON.stringify(u)); else KM.ls.del('eh_usr');
    KM.accent(); KM.markPremium(); KM.emit('user', u);
  };
  /* ───── payments: which country (from the phone's time zone), the price in that currency, and "Pay with" Korapay / Flutterwave ───── */
  KM.payGuess = function () {
    var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var m = { 'Africa/Lagos': 'NG', 'Africa/Accra': 'GH', 'Africa/Nairobi': 'KE', 'Africa/Dar_es_Salaam': 'TZ', 'Africa/Abidjan': 'CI', 'Africa/Dakar': 'CI', 'Africa/Douala': 'CM', 'Africa/Cairo': 'EG',
      'Africa/Kampala': 'UG', 'Africa/Kigali': 'RW', 'Africa/Lusaka': 'ZM', 'Africa/Johannesburg': 'ZA', 'Europe/London': 'GB' }[tz];
    return m || (/^Europe\//.test(tz) ? 'EU' : /^(America|Asia|Australia|Pacific)\//.test(tz) ? 'US' : 'XX');
  };
  KM.payPrice = function (naira, o) { if (!o || o.currency === 'KES' || o.currency === 'NGN') return naira; var v = naira * o.month / o.base; return /^(USD|GBP|EUR)$/.test(o.currency) ? Math.max(1, Math.ceil(v * 100) / 100) : Math.ceil(v); };   /* 1 is the smallest £/$/€ Flutterwave takes */
  var PROV_NAME = { korapay: 'Korapay', flutterwave: 'Flutterwave', applepay: 'Apple Pay', googlepay: 'Google Pay' };
  /* Apple Pay only opens on an iPhone / iPad / Mac (Safari) */
  KM.isApple = function () { return /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent || '') || !!window.ApplePaySession; };
  var APPLE_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align:-2px"><path fill="currentColor" d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.9-3.5.9s-1.8-.8-3-.8C7 7.4 5.6 8.3 4.8 9.7c-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.6s-2.6-1-2.6-3.8zM14.1 5.7c.6-.8 1.1-1.9 1-3-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.9 1 .1 2.1-.5 2.7-1.3z"/></svg>';
  var GOOGLE_SVG = '<svg viewBox="0 0 24 24" width="15" height="15" style="vertical-align:-2px"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.3-.2-1.9H12v3.6h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.2z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2z"/><path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.7 9.4 6 12 6z"/></svg>';
  /* "Pay with": Korapay + Flutterwave on one line, Apple Pay + Google Pay on the line under it */
  KM.provHtml = function () {
    return '<div class="fld" data-provrow hidden><span>Pay with</span>' +
      '<div class="seg" data-prov><button type="button" data-p="korapay" class="on">Korapay</button><button type="button" data-p="flutterwave">🌍 Flutterwave</button></div>' +
      '<div class="seg" data-prov2 style="margin-top:8px"><button type="button" data-p="applepay" hidden>' + APPLE_SVG + ' Apple Pay</button><button type="button" data-p="googlepay" hidden>' + GOOGLE_SVG + ' Google Pay</button></div>' +
      '<div class="note" data-provnote></div></div>';
  };
  /* which ways to pay this country has: Korapay, Flutterwave, and (through Flutterwave) Apple Pay / Google Pay */
  KM.provList = function (o) {
    var pv = (o && o.providers) || { korapay: true, flutterwave: false }, w = (o && o.wallets) || [], out = [];
    if (pv.korapay) out.push('korapay'); if (pv.flutterwave) out.push('flutterwave');
    if (pv.flutterwave && w.indexOf('applepay') >= 0 && KM.isApple()) out.push('applepay');
    if (pv.flutterwave && w.indexOf('googlepay') >= 0 && !KM.isApple()) out.push('googlepay');   /* Apple devices get Apple Pay, the rest Google Pay */
    return out;
  };
  /* shows the choice only when there is more than one way; otherwise the one that can is used without asking */
  KM.provWire = function (box, getOpt, onChange) {
    var st = { p: null }, row = $('[data-provrow]', box);
    function paint() {
      var o = getOpt() || {}, list = KM.provList(o);
      if (!st.tapped || !st.p || list.indexOf(st.p) < 0) st.p = list.indexOf('korapay') >= 0 && list.indexOf('flutterwave') >= 0 ? (o.currency === 'NGN' ? 'korapay' : 'flutterwave') : list[0] || null;
      if (!row) return; row.hidden = list.length < 2;
      $$('[data-p]', row).forEach(function (b) { b.hidden = list.indexOf(b.dataset.p) < 0; b.classList.toggle('on', b.dataset.p === st.p); });
      $('[data-prov]', row).hidden = list.indexOf('korapay') < 0 && list.indexOf('flutterwave') < 0;
      $('[data-prov2]', row).hidden = list.indexOf('applepay') < 0 && list.indexOf('googlepay') < 0;
      $('[data-provnote]', row).textContent = st.p === 'flutterwave' ? 'Card and the other ways Flutterwave has for your country — tap "Change payment method" there to switch.' : st.p === 'applepay' ? 'Pay with Apple Pay (handled by Flutterwave).' : st.p === 'googlepay' ? 'Pay with Google Pay (handled by Flutterwave).' : 'Card, bank transfer and mobile money are available where supported.';
      var pb = $('[data-paytxt]', box) || $('[data-pay]', box); if (pb && pb.dataset.provtxt !== st.p && st.p) { pb.dataset.provtxt = st.p; var nm = PROV_NAME[st.p]; if (pb.hasAttribute('data-paytxt')) { /* the Premium sheet sets its own words */ } else pb.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg> Pay with ' + nm; }
    }
    if (row) $$('[data-p]', row).forEach(function (b) { b.onclick = function () { st.p = b.dataset.p; st.tapped = true; paint(); if (onChange) onChange(); }; });
    return { paint: paint, get: function () { return st.p; } };
  };
  KM.provName = function (p) { return PROV_NAME[p] || ''; };
  /* what the payment starts with: Korapay / Flutterwave open their own page (people change the method there);
     Apple Pay / Google Pay open Flutterwave on that wallet. Resolves { provider, method } */
  KM.payAsk = function (o, p, total) {
    return new Promise(function (done) {
      if (p !== 'flutterwave') return done(p === 'applepay' || p === 'googlepay' ? { provider: p, method: p } : { provider: p });
      done({ provider: 'flutterwave' });   /* straight to Flutterwave's own page; people switch there with "Change payment method" */
    });
  };
  /* the balance went down or up: a small "-2" / "+1" pops over each coin pill on screen for a moment */
  (function () {
    var prev = null, who = null;
    KM.on('user', function (u) {
      var id = u ? (u._id || u.id || u.username || '') : null, c = u ? (Number(u.coins) || 0) : null;
      var d = (u && id === who && prev != null) ? c - prev : 0; prev = c; who = id;
      if (!d || u.hideBalance) return;
      setTimeout(function () {
        $$('.bal-pill,[data-cb],[data-cb2]').forEach(function (el) {
          var host = el.closest('.pill') || el; if (!host.offsetParent) return;
          if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
          $$('.coin-dlt', host).forEach(function (x) { x.remove(); });
          var t = document.createElement('span'); t.className = 'coin-dlt ' + (d < 0 ? 'dn' : 'up'); t.textContent = (d > 0 ? '+' : '\u2212') + Math.abs(d).toLocaleString('en-US');
          host.appendChild(t); setTimeout(function () { t.remove(); }, 2300);
        });
      }, 80);
    });
  })();
  /* Premium accounts get gold lines around the cards (html.prem) */
  KM.markPremium = function () { var u = KM.user; document.documentElement.classList.toggle('prem', !!(u && (u.isPremium || u.proPlan))); };
  KM.setToken = function (t) { try { if (window.EmmyApp && window.EmmyApp.setToken) window.EmmyApp.setToken(t || ''); } catch (e) {} KM.token = t; if (t) KM.ls.set('eh_tok', t); else { KM.ls.del('eh_tok'); KM.ls.del('eh_usr'); KM.user = null; } };

  KM.api = function (path, o) {
    o = o || {};
    var headers = Object.assign({}, o.headers || {}), body;
    if (o.body instanceof FormData) body = o.body;
    else if (o.body !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(o.body); }
    if (o.auth !== false && KM.token) headers['x-auth-token'] = KM.token;
    headers['x-eh-app'] = '1';
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, o.timeout || 20000);
    return fetch(path, { method: o.method || (body !== undefined ? 'POST' : 'GET'), headers: headers, body: body, signal: ctl.signal }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        clearTimeout(t);
        if (r.status === 401 && KM.token && o.auth !== false && !o.keepAuth) {
          var kicked = d && d.code === 'new_device';
          KM.setToken(null); KM.setUser(null); KM.emit('logout', { kicked: kicked });
          if (kicked) KM.alert('You were signed out', 'Your account was signed in on another device, so this one was signed out. Sign in again to continue.');
        }
        return { ok: r.ok, status: r.status, d: d || {} };
      });
    }).catch(function (e) { clearTimeout(t); return { ok: false, status: 0, net: true, d: { success: false, error: e && e.name === 'AbortError' ? 'The request timed out. Check your connection and try again.' : 'Network error. Check your connection and try again.' } }; });
  };
  var mePromise = null;
  KM.refreshUser = function () {
    if (!KM.token) { mePromise = Promise.resolve(null); return mePromise; }
    mePromise = KM.api('/api/me').then(function (r) { if (r.ok && r.d.success && r.d.user) { KM.setUser(r.d.user); return r.d.user; } return KM.user; });
    return mePromise;
  };
  KM.meReady = function () { return mePromise || KM.refreshUser(); };
  /* back in the app (for example after signing in on the page that opened on top): pick up the saved sign-in */
  KM.resync = function () {
    var t = KM.ls.get('eh_tok');
    if (t && t !== KM.token) { KM.token = t; KM.user = KM.ls.json('eh_usr', null); KM.accent(); KM.emit('user', KM.user); KM.refreshUser(); }
    else if (!t && KM.token) { KM.token = null; KM.user = null; KM.emit('user', null); KM.emit('logout', {}); }
  };
  KM.logout = function () {
    if (KM.pushForget) KM.pushForget();
    if (KM.token) KM.api('/api/logout', { method: 'POST', body: {}, keepAuth: true });
    var s = KM.ls.json('eh_sess', []).filter(function (x) { return !x.synced; }); KM.ls.set('eh_sess', JSON.stringify(s));
    KM.setToken(null); KM.setUser(null); KM.emit('logout', {}); KM.toast('Logged out');
  };

  /* ───── badges + avatar ───── */
  var seal = null;
  KM.vBadge = function (px) {
    if (!seal) { var pts = []; for (var i = 0; i < 96; i++) { var t = i / 96 * Math.PI * 2, r = 9.7 + 1.3 * Math.cos(8 * t); pts.push((12 + r * Math.cos(t)).toFixed(2) + ' ' + (12 + r * Math.sin(t)).toFixed(2)); } seal = 'M' + pts.join('L') + 'Z'; }
    return '<svg class="vseal" style="--bs:' + (px || 16) + 'px" viewBox="0 0 24 24" role="img" aria-label="Verified"><path d="' + seal + '" fill="#1d9bf0"/><path d="M7.4 12.4l3.1 3.1 6.1-6.5" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  };
  KM.pBadge = function (px) { return '<span class="pbadge" style="--bs:' + (px || 16) + 'px" role="img" aria-label="Premium"><span class="pb-c"><b>P</b></span></span>'; };
  KM.badges = function (u, px) {
    if (!u) return ''; var h = '';
    // Each badge is tappable and opens an animated info sheet (see KM.showBadge).
    if (u.verified) h += '<span class="badge-tap tap" data-badge="verified">' + KM.vBadge(px) + '</span>';
    if (u.isPremium || u.proPlan) h += '<span class="badge-tap tap" data-badge="premium">' + KM.pBadge(px) + '</span>';
    if (u.isAdmin || u.adminBadge) h += '<span class="badge-tap tap" data-badge="admin" style="color:var(--wa);font-size:' + ((px || 16) - 1) + 'px;display:inline-flex">' + KM.ic('shield') + '</span>';
    return h ? '<span class="badges">' + h + '</span>' : '';
  };
  // Animated sheet shown when a verified seal or Premium badge is tapped.
  KM.showBadge = function (type) {
    var prem = !!(KM.user && (KM.user.isPremium || KM.user.proPlan)), html, sh;
    if (type === 'admin') {
      html = '<div style="text-align:center">' +
        '<div class="bi-badge"><span class="bi-stage"><span class="bi-ring" style="color:var(--wa);font-size:64px;display:inline-flex">' + KM.ic('shield') + '</span></span></div>' +
        '<h3 style="margin:.5rem 0 .4rem">Site admin</h3>' +
        '<p style="color:var(--muted,#8892a6);line-height:1.55;margin:0 0 .9rem">This account is one of the <b style="color:var(--wa)">admins</b> of KING MD. If you have any issue or complaint, you can bring it to this admin — they are trusted by the team to help.</p>' +
        '<button class="btn block tap" data-x2>OK</button></div>';
    } else if (type === 'verified') {
      html = '<div style="text-align:center">' +
        '<div class="bi-badge"><span class="bi-stage"><span class="bi-ring" style="color:#1d9bf0">' + KM.vBadge(70) + '</span></span></div>' +
        '<h3 style="margin:.5rem 0 .4rem">Verification</h3>' +
        '<p style="color:var(--muted,#8892a6);line-height:1.55;margin:0 0 .9rem">The blue seal is a <b style="color:#1d9bf0">Premium feature</b>. It only shows this account has Premium verification — it is not a guarantee or endorsement of the person.</p>' +
        (prem ? '<button class="btn block tap" data-x2>OK</button></div>' : '<p style="color:var(--muted,#8892a6);font-size:.88rem;margin:0 0 .7rem">Get Premium to get verification.</p><button class="btn block tap" data-up2>' + KM.ic('crown') + ' Upgrade to Premium</button></div>');
    } else {
      html = '<div style="text-align:center">' +
        '<div class="bi-badge"><span class="bi-stage"><span class="bi-ring" style="color:#ffcf33">' + KM.pBadge(62) + '</span></span></div>' +
        '<h3 style="margin:.5rem 0 .4rem">Premium member</h3>' +
        '<p style="color:var(--muted,#8892a6);line-height:1.55;margin:0 0 .9rem">This user has <b style="color:#ffcf33">Premium</b> — a paid plan with extra bot features. The badge is not an endorsement of the person.</p>' +
        (prem ? '<button class="btn block tap" data-x2>Great!</button>' : '<button class="btn block tap" data-up2>' + KM.ic('crown') + ' Upgrade to Premium</button>');
    }
    sh = KM.sheet({ html: html, onMount: function (b) {
      var el = b.querySelector('.bi-ring');
      if (el) { var ry = -360, rx = 0, drag = false, x0 = 0, y0 = 0, r0 = 0, q0 = 0;
        var set = function () { el.style.transform = 'rotateY(' + ry + 'deg) rotateX(' + rx + 'deg)'; };
        el.style.transition = 'transform 1.1s cubic-bezier(.2,.9,.2,1)'; requestAnimationFrame(function () { ry = 0; set(); });
        el.addEventListener('pointerdown', function (e) { drag = true; x0 = e.clientX; y0 = e.clientY; r0 = ry; q0 = rx; el.style.transition = 'none'; try { el.setPointerCapture(e.pointerId); } catch (_) {} });
        el.addEventListener('pointermove', function (e) { if (!drag) return; ry = r0 + (e.clientX - x0) * 1.2; rx = Math.max(-60, Math.min(60, q0 - (e.clientY - y0) * 0.8)); set(); });
        var end = function () { if (!drag) return; drag = false; el.style.transition = 'transform .7s cubic-bezier(.2,.9,.2,1)'; ry = Math.round(ry / 360) * 360; rx = 0; set(); };
        el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); }
      var x = b.querySelector('[data-x2]'); if (x) x.addEventListener('click', function () { sh.close(); });
      var up = b.querySelector('[data-up2]'); if (up) up.addEventListener('click', function () { sh.close(); if (KM.openPremium) KM.openPremium(); });
    } });
  };
  // Capture phase so a badge tap opens the sheet instead of the row it sits in (open-profile / message actions).
  document.addEventListener('click', function (e) {
    if (!e.target || !e.target.closest) return;
    var bt = e.target.closest('[data-badge]'), v = bt ? null : e.target.closest('.vseal'), p = (bt || v) ? null : e.target.closest('.pbadge');
    if (!bt && !v && !p) return;
    e.stopPropagation(); e.preventDefault(); KM.buzz(6);
    if (KM.showBadge) KM.showBadge(bt ? bt.getAttribute('data-badge') : v ? 'verified' : 'premium');
  }, true);
  /* full-screen picture viewer (profile photo, cover): tap anywhere or Back to close */
  KM.viewImg = function (src) {
    if (!src) return; var v = document.createElement('div'); v.className = 'imgv';
    v.innerHTML = '<img src="' + KM.esc(src) + '" alt=""><button class="imgv-x tap" aria-label="Close">' + KM.ic('x') + '</button>';
    v.onclick = function () { v.remove(); }; document.body.appendChild(v);
  };
  KM.avatar = function (u, cls) {
    u = u || {}; var f = (u.firstName || u.username || '?')[0] || '?';
    var inner = u.photo ? '<img src="' + KM.esc(u.photo) + '" alt="" onerror="this.remove()">' : '';
    var letter = u.photo ? '' : KM.esc(String(f).toUpperCase());
    return '<div class="av ' + (cls || '') + (u.isPremium ? ' prem' : '') + '">' + inner + letter + '</div>';
  };

  /* ───── toast, sheet, dialogs ───── */
  var app, stack, tabsEl, toastEl, tt;
  // Reuse the real success/error MP3s from public/sounds/. Browsers require
  // an initial user gesture before they allow later asynchronous toast sounds.
  var _toastSounds = {
    ok: new Audio('/sounds/success.mp3'),
    er: new Audio('/sounds/error.mp3')
  };
  Object.keys(_toastSounds).forEach(function (k) {
    var a = _toastSounds[k]; a.preload = 'auto'; a.load();
  });
  var _toastAudioUnlocked = false;
  function _unlockToastAudio() {
    if (_toastAudioUnlocked) return;
    _toastAudioUnlocked = true;
    Object.keys(_toastSounds).forEach(function (k) {
      var a = _toastSounds[k];
      try {
        var wasMuted = a.muted; a.muted = true;
        var p = a.play();
        if (p && p.then) p.then(function () { a.pause(); a.currentTime = 0; a.muted = wasMuted; }).catch(function () { a.muted = wasMuted; _toastAudioUnlocked = false; });
        else { a.pause(); a.currentTime = 0; a.muted = wasMuted; }
      } catch (_) { a.muted = false; _toastAudioUnlocked = false; }
    });
  }
  ['pointerdown', 'touchstart', 'click', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, _unlockToastAudio, { once: true, capture: true, passive: true });
  });
  function _playToastSound(kind) {
    var a = _toastSounds[kind]; if (!a) return;
    try { a.pause(); a.currentTime = 0; a.muted = false; a.volume = 0.42; var p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (_) {}
  }
  KM.toast = function (msg, kind) {
    _playToastSound(kind);
    if (!toastEl) return; toastEl.textContent = msg; toastEl.className = 'toast on ' + (kind || '');
    clearTimeout(tt); tt = setTimeout(function () { toastEl.classList.remove('on'); }, 2400);
  };
  var sheets = [];
  KM.sheet = function (o) {
    o = o || {}; var bg = document.createElement('div'), sh = document.createElement('div'), closed = false;
    bg.className = 'sheet-bg'; sh.className = 'sheet' + (o.full ? ' full' : '');
    sh.innerHTML = '<div class="sheet-grab"></div>' + (o.title ? '<div class="sheet-h"><span>' + KM.esc(o.title) + '</span><button class="ibtn tap" data-x aria-label="Close">' + KM.ic('x') + '</button></div>' : '<button class="sheet-x tap" data-x aria-label="Close">' + KM.ic('x') + '</button>') + '<div class="sheet-b"></div>';
    var b = $('.sheet-b', sh);
    if (typeof o.html === 'string') b.innerHTML = o.html; else if (o.el) b.appendChild(o.el);
    app.appendChild(bg); app.appendChild(sh);
    requestAnimationFrame(function () { requestAnimationFrame(function () { bg.classList.add('on'); sh.classList.add('on'); }); });
    var api = { el: b, sheet: sh, close: function () {
      if (closed) return; closed = true; sheets = sheets.filter(function (x) { return x !== api; });
      bg.classList.remove('on'); sh.classList.remove('on'); setTimeout(function () { bg.remove(); sh.remove(); }, 400); if (o.onClose) o.onClose();
    } };
    bg.addEventListener('click', api.close);
    var x = $('[data-x]', sh); if (x) x.addEventListener('click', api.close);
    var y0 = 0, dy = 0, drag = false, grab = $('.sheet-grab', sh), head = $('.sheet-h', sh);
    [grab, head].forEach(function (g) { if (!g) return;
      g.addEventListener('touchstart', function (e) { drag = true; y0 = e.touches[0].clientY; dy = 0; sh.style.transition = 'none'; }, { passive: true });
      g.addEventListener('touchmove', function (e) { if (!drag) return; dy = Math.max(0, e.touches[0].clientY - y0); sh.style.transform = 'translateY(' + dy + 'px)'; }, { passive: true });
      g.addEventListener('touchend', function () { if (!drag) return; drag = false; sh.style.transition = ''; if (dy > 110) api.close(); else sh.style.transform = ''; });
    });
    sheets.push(api); if (o.onMount) o.onMount(b, api);
    return api;
  };
  /* open a link (YouTube and the like) straight in the phone's own app/browser, with no extra page in between */
  KM.openUrl = function (u) { var a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); };
  KM.closeSheets = function () { sheets.slice().forEach(function (s) { s.close(); }); };
  KM.confirm = function (o) {
    return new Promise(function (res) {
      var bg = document.createElement('div'); bg.className = 'dlg-bg';
      bg.innerHTML = '<div class="dlg"><b>' + KM.esc(o.title || 'Are you sure?') + '</b><p>' + KM.esc(o.text || '') + '</p><div class="btns"><button class="btn alt tap" data-n>' + KM.esc(o.cancel || 'Cancel') + '</button><button class="btn ' + (o.danger ? 'danger' : '') + ' tap" data-y>' + KM.esc(o.ok || 'OK') + '</button></div></div>';
      app.appendChild(bg); requestAnimationFrame(function () { bg.classList.add('on'); });
      var end = function (v) { bg.classList.remove('on'); setTimeout(function () { bg.remove(); }, 220); res(v); };
      $('[data-n]', bg).onclick = function () { end(false); }; $('[data-y]', bg).onclick = function () { end(true); };
    });
  };
  KM.alert = function (title, text) { return KM.confirm({ title: title, text: text, ok: 'OK', cancel: 'Close' }); };

  /* ───── screens + router ───── */
  var routes = {}, cache = {}, cur = null, idx = 0, cleanups = [];
  KM.screen = function (name, def) { routes[name] = def; };
  var parse = function (h) { var m = String(h || '').replace(/^#\/?/, '').split('/'); return { name: m[0] || 'home', arg: decodeURIComponent(m.slice(1).join('/') || '') }; };
  KM.go = function (path, replace) {
    var h = '#/' + path;
    if (replace) history.replaceState({ i: idx }, '', h); else { idx++; history.pushState({ i: idx }, '', h); }
    render(parse(h), 'push');
  };
  KM.back = function () { if (idx > 0) history.back(); else KM.go('home', true); };
  /* Scroll ONE screen's list (its .body) so an element sits where you want it. element.scrollIntoView also scrolls every parent, and the shell around the
     screens (#app, #stack, .scr) is overflow:hidden but can still be scrolled that way: the header then slid up out of view. */
  KM.reveal = function (el, pos) {
    if (!el) return; var b = el.closest ? el.closest('.body') : null;
    if (!b) { try { el.scrollIntoView({ behavior: 'smooth', block: pos === 'start' ? 'start' : 'center' }); } catch (e) {} return; }
    var r = el.getBoundingClientRect(), br = b.getBoundingClientRect(), off = r.top - br.top + b.scrollTop, top;
    if (pos === 'nearest') { if (r.top >= br.top + 8 && r.bottom <= br.bottom - 8) return; top = r.top < br.top ? off - 12 : off - (b.clientHeight - r.height) + 12; }
    else if (pos === 'start') top = off - 12;
    else top = off - Math.max(12, (b.clientHeight - r.height) / 2);
    b.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  };
  /* the shell never scrolls: if anything moves it (the keyboard opening, a focused field, a library), it goes straight back, so the header stays put */
  document.addEventListener('scroll', function (e) {
    var t = e.target; if (!t) return;
    if (t === document || t === document.documentElement || t === document.body) { if (window.scrollY || window.scrollX) window.scrollTo(0, 0); return; }
    if (t.id === 'app' || t.id === 'stack' || (t.classList && t.classList.contains('scr'))) { if (t.scrollTop) t.scrollTop = 0; if (t.scrollLeft) t.scrollLeft = 0; }
  }, true);
  if (window.visualViewport) window.visualViewport.addEventListener('scroll', function () { if (window.scrollY) window.scrollTo(0, 0); });
  /* iPhone: the keyboard covers the bottom of the page without resizing it, so the message box was hidden behind it. Track how much of the
     bottom the keyboard takes (--kb) and lift the whole app by that amount, so the box sits right above the keyboard and you can see what you type. */
  (function () {
    var vv = window.visualViewport; if (!vv) return;
    var base = Math.max(window.innerHeight, vv.height);   /* the tallest the screen has been while no field was being typed in = "no keyboard" */
    function typing() { var a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA)$/.test(a.tagName)); }
    function fit() {
      if (!typing()) base = Math.max(window.innerHeight, vv.height);
      var kb = Math.max(0, Math.round(base - vv.height - vv.offsetTop)), open = kb > 80;
      document.documentElement.style.setProperty('--kb', open ? kb + 'px' : '0px'); document.documentElement.classList.toggle('kb', open);
      document.documentElement.style.setProperty('--vvt', Math.round(vv.offsetTop) + 'px'); document.documentElement.style.setProperty('--vvh', Math.round(vv.height) + 'px');
      if (open) { var l = document.querySelector('.chat-list'); if (l) setTimeout(function () { l.scrollTop = l.scrollHeight; }, 60); }
    }
    vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit();
    document.addEventListener('focusin', function () { setTimeout(fit, 120); setTimeout(fit, 450); });
    document.addEventListener('focusout', function () { setTimeout(fit, 120); setTimeout(fit, 450); });
  })();
  KM.tab = function (name) { if (cur && cur.name === name) { var b = $('.body', cur.scr); if (b) b.scrollTo({ top: 0, behavior: 'smooth' }); return; } KM.go(name, true); };
  window.addEventListener('popstate', function (e) { var i = (e.state && e.state.i) || 0, dir = i < idx ? 'back' : 'push'; idx = i; render(parse(location.hash), dir); });
  function flush() { cleanups.forEach(function (f) { f(); }); cleanups = []; }
  function render(r, dir) {
    KM.closeSheets(); flush();
    var def = routes[r.name] ? routes[r.name] : routes.home, name = routes[r.name] ? r.name : 'home', key = name + ':' + r.arg;
    if (cur && cur.key === key) return;
    var prev = cur, scr, inst;
    if (def.tab && cache[name]) { scr = cache[name].scr; inst = cache[name].inst; scr.classList.remove('hide'); }
    else { scr = document.createElement('div'); scr.className = 'scr'; stack.appendChild(scr); inst = def.mount(scr, r.arg) || {}; if (def.tab) cache[name] = { scr: scr, inst: inst }; }
    cur = { key: key, name: name, def: def, scr: scr, inst: inst }; KM.curName = name;
    if (KM._popCheck) setTimeout(KM._popCheck, 0);   // the popunder may start on this screen (Admin → Page Management)
    try { if (name !== 'home' && name !== 'welcome') localStorage.setItem('eh_last_route', '#/' + name + (r.arg ? '/' + encodeURIComponent(r.arg) : '')); else if (name === 'home') localStorage.removeItem('eh_last_route'); } catch (e) {}   /* remembered: opened again later, the app is on the same screen */
    var mode = prev ? ((prev.def.tab && def.tab) ? 'fade' : dir) : 'fade';
    ['in-push', 'in-back', 'in-fade', 'out-push', 'out-back'].forEach(function (c) { scr.classList.remove(c); });
    void scr.offsetWidth; scr.classList.add('in-' + mode);
    if (prev && prev.scr !== scr) {
      var ps = prev.scr, pi = prev.inst, pd = prev.def;
      if (mode !== 'fade') ps.classList.add('out-' + mode);
      var done = function () { ps.classList.remove('out-push', 'out-back'); if (pd.tab) ps.classList.add('hide'); else { if (pi.destroy) pi.destroy(); ps.remove(); } };
      var t = setTimeout(function () { done(); cleanups = cleanups.filter(function (f) { return f !== run; }); }, mode === 'fade' ? 260 : 380), run = function () { clearTimeout(t); done(); };
      cleanups.push(run);
      if (pi.hide) pi.hide();
    }
    if (inst.show) inst.show(r.arg);
    tabsEl.classList.toggle('off', !def.tab);
    $$('.tab', tabsEl).forEach(function (t) { t.classList.toggle('on', t.dataset.tab === name); });
    document.body.classList.toggle('on-tab', !!def.tab); document.body.setAttribute('data-scr', name);
    setTimeout(KM.paintChatBadge, 30);
  }

  /* shared screen frame: top bar + scrolling body */
  KM.frame = function (scr, o) {
    o = o || {}; var bar = '';
    if (o.bar === 'brand') {
      bar = '<div class="bar"><div class="logo"><img src="/logo.png" alt=""></div><div class="brand"><b>KING MD V4 <small data-km-version style="font-size:10px;color:var(--p);font-weight:800">v0.0.2.0</small></b><span>WhatsApp bot</span></div><div class="acts" data-hdr></div></div>';
    } else if (o.bar === 'push') {
      var ico = o.logo ? '<span class="bico lg"><img src="/logo.png" alt=""></span>' : o.icon ? '<span class="bico" style="--a:' + (o.ia || '#ff6aa8') + ';--b:' + (o.ib || '#e11d63') + '">' + KM.ic(o.icon) + '</span>' : '';
      bar = '<div class="bar"><button class="back tap" data-back aria-label="Back">' + KM.ic('chevL') + '</button>' + ico + '<div class="ttl">' + KM.esc(o.title || '') + (o.verified ? ' ' + KM.vBadge(15) : '') + (o.sub ? '<small>' + KM.esc(o.sub) + '</small>' : '') + '</div><div class="acts">' + (o.acts || '') + '</div></div>';
    } else {
      bar = '<div class="bar"><div class="ttl">' + KM.esc(o.title || '') + (o.sub ? '<small>' + KM.esc(o.sub) + '</small>' : '') + '</div><div class="acts">' + (o.acts || '') + '</div></div>';
    }
    scr.innerHTML = bar + '<div class="body' + (o.tab ? ' tabpad' : '') + '"></div>';
    var b = $('.body', scr), barEl = $('.bar', scr), bk = $('[data-back]', scr);
    if (bk) bk.addEventListener('click', function () { KM.buzz(6); KM.back(); });
    if (o.bar === 'brand') {
      KM.header($('[data-hdr]', scr));
      var versionEl = $('[data-km-version]', scr);
      if (versionEl) {
        var cachedVersion = KM.ls.get('eh_app_version');
        if (cachedVersion) versionEl.textContent = cachedVersion;
        fetch('/api/version', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (v) {
          if (v && v.success && v.version) { versionEl.textContent = v.version; KM.ls.set('eh_app_version', v.version); }
        }).catch(function () {});
      }
    }
    return { bar: barEl, body: b };
  };

  /* header right-hand cluster on the home bar: bell, coins (+ top-up, hide-balance eye) or Sign in */
  KM.header = function (box) {
    var paint = function () {
      var u = KM.user, h = ''; var bar = box.closest('.bar'); if (bar) bar.classList.toggle('usr', !!u);
      if (u) {
        h += '<button class="hbell tap" data-go="notifs" aria-label="Notifications">' + KM.ic('bell') + (u.unreadNotifs > 0 ? '<i class="dot"></i>' : '') + '</button>' +
          '<div class="pill tap" data-buycoins role="button" aria-label="Add coins"><span class="coin">KM</span><span>' + (KM.bal ? KM.bal(u.coins) : KM.fmt(u.coins)) + '</span>' +
          '<button class="heye tap" data-eye aria-label="Show or hide balance" style="width:24px">' + KM.ic(u.hideBalance ? 'eyeoff' : 'eye') + '</button><span class="plus">' + KM.ic('plus') + '</span></div>';
      } else if (KM.signingIn) h = '<span class="signin hload"><i class="spinner" style="width:16px;height:16px;border-width:2px;margin:0"></i> Signing in…</span>';   /* signing in: show it is working, not "signed out" */
      else h = '<button class="signin tap" data-login>' + KM.ic('user') + ' Sign in</button>';
      box.innerHTML = h;
    };
    paint(); var off = KM.on('user', paint); KM.on('logout', paint); KM.on('signing', paint); return off;
  };

  /* ───── navigation to the site (only the admin panel lives there) ───── */
  KM.openSite = function (url) {
    KM.ss.set('eh_site', '1'); KM.buzz(); document.body.classList.add('leaving');
    setTimeout(function () { location.href = url; }, 150);
  };
  KM.openAdmin = function () { KM.openSite('/app/s/admin'); };

  /* ───── global taps ───── */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-go],[data-tab],[data-premium],[data-login],[data-site],[data-removeads],[data-eye],[data-buycoins],[data-admin],[data-rate],[data-yt]') : null; if (!t) return;
    if (t.hasAttribute('data-rate')) { KM.buzz(6); if (KM.rateApp) KM.rateApp(); return; }
    if (t.hasAttribute('data-eye')) { e.stopPropagation(); if (KM.toggleBal) KM.toggleBal(); }
    else if (t.hasAttribute('data-buycoins')) { if (KM.openBuyCoins) KM.openBuyCoins(); }
    else if (t.hasAttribute('data-admin')) KM.openAdmin();
    else if (t.hasAttribute('data-yt')) KM.openUrl(t.getAttribute('data-yt'));
    else if (t.dataset.go) { KM.buzz(6); var g = t.dataset.go; if (routes[g] && routes[g].tab) KM.tab(g); else KM.go(g); }
    else if (t.dataset.tab) { KM.buzz(6); if (t.dataset.tab === 'deploy') KM.go('deploy'); else KM.tab(t.dataset.tab); }
    else if (t.hasAttribute('data-premium') || t.hasAttribute('data-removeads')) { if (KM.openPremium) KM.openPremium(); }
    else if (t.hasAttribute('data-login')) KM.login();
    else if (t.dataset.site) KM.openSite(t.dataset.site);
  });

  /* ───── sign-in sheet (Google / GitHub, same sign-in as the site) ───── */
  var GOOGLE = '<svg viewBox="0 0 48 48" width="22" height="22"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  var GITHUB = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.68 1.24 3.34.95.1-.74.4-1.24.72-1.53-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.24 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/></svg>';
  KM.login = function (msg) {
    var s = KM.sheet({ title: 'Sign in', html:
      '<div style="text-align:center;padding:4px 0 6px"><img src="/logo.png" alt="" style="width:76px;height:76px;border-radius:50%;margin:0 auto 12px;box-shadow:0 0 30px rgba(40,110,255,.4)">' +
      '<div class="sub" style="margin-bottom:18px">' + KM.esc(msg || 'Sign in, or create your account in one tap.') + '</div></div>' +
      '<button class="btn block alt tap" data-p="google" style="background:#fff;color:#1a1a1a;margin-bottom:10px">' + GOOGLE + ' Continue with Google</button>' +
      '<button class="btn block alt tap" data-p="github">' + GITHUB + ' Continue with GitHub</button>' +
      '<div class="note" style="text-align:center">We never use passwords. By continuing you accept our <a data-terms style="color:var(--p);font-weight:700">Terms</a> and <a data-privacy style="color:var(--p);font-weight:700">Privacy Policy</a>.</div>' });
    $$('[data-p]', s.el).forEach(function (b) { b.addEventListener('click', function () {
      KM.ls.set('eh_last_provider', b.dataset.p); document.body.classList.add('leaving');
      location.href = '/api/auth/' + b.dataset.p + '/start?returnTo=app';
    }); });
    var tl = $('[data-terms]', s.el), pl = $('[data-privacy]', s.el);
    if (tl) tl.onclick = function () { s.close(); KM.go('terms'); }; if (pl) pl.onclick = function () { s.close(); KM.go('privacy'); };
    return s;
  };
  KM.needLogin = function (msg) { if (KM.token) return false; KM.login(msg); return true; };

  /* ───── tap sound: a short synthesized click (no sound file) on buttons, tabs and tappable rows ───── */
  (function () {
    var SELECTOR = 'button,[role="button"],.btn,.tap,.tab,a[data-go],a[data-tab],a[data-premium]', audioCtx = null;
    function playTapSound() {
      try {
        var Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
        if (!audioCtx) audioCtx = new Ctx(); if (audioCtx.state === 'suspended') audioCtx.resume();
        var t = audioCtx.currentTime, osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
        osc.type = 'sine'; osc.frequency.setValueAtTime(520, t); osc.frequency.linearRampToValueAtTime(680, t + 0.045); osc.frequency.linearRampToValueAtTime(340, t + 0.12);
        gain.gain.setValueAtTime(0.0001, t); gain.gain.exponentialRampToValueAtTime(0.16, t + 0.008); gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        osc.connect(gain); gain.connect(audioCtx.destination); osc.start(t); osc.stop(t + 0.15);
      } catch (e) {}
    }
    document.addEventListener('click', function (e) {
      var el = e.target && e.target.closest ? e.target.closest(SELECTOR) : null;
      if (!el || el.disabled) return; playTapSound();
    }, { capture: true, passive: true });
  })();

  /* ───── Community unread: "+N" on the Community icons (Home quick actions and the bottom bar), +99 at most ───── */
  var cuN = 0;
  KM.paintChatBadge = function () {
    $$('.qa [data-go="chat"], .tabs [data-go="chat"]').forEach(function (a) {
      var host = a.querySelector('.ic') || a, b = host.querySelector(':scope > .ub');
      if (!cuN) { if (b) b.parentNode.removeChild(b); return; }
      if (!b) { b = document.createElement('i'); b.className = 'ub'; host.appendChild(b); }
      b.textContent = '+' + Math.min(99, cuN);
    });
  };
  function chatUnreadPoll() {
    if (document.hidden || !KM.token || (cur && cur.name === 'chat')) return;
    var since = Number(KM.ls.get('eh_chat_seen')) || (Date.now() - 3 * 864e5);
    KM.api('/api/community/unread?since=' + since + '&me=' + encodeURIComponent((KM.user && KM.user.username) || ''), { timeout: 8000 }).then(function (r) {
      if (!r.d || !r.d.success) return; cuN = Math.max(0, Number(r.d.count) || 0); KM.paintChatBadge();
    });
  }
  setTimeout(chatUnreadPoll, 2500); setInterval(chatUnreadPoll, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) chatUnreadPoll(); });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-go="chat"]')) { cuN = 0; KM.paintChatBadge(); } }, true);
  KM.on('user', function () { setTimeout(function () { KM.paintChatBadge(); chatUnreadPoll(); }, 50); });

  /* ───── ads: app-style "Sponsored" cards (same ads as the site, switched on in Admin; never shown to Premium) ───── */
  var AD = { banner: '716df4b36bb8e53b55119220188f3082', bannerSrc: 'https://bauval.org/22/', popunder: 'https://abscloud.org/1/76e511066027517a8b6f133af73cbde2', socialbar: 'https://bauval.org/14/9444d82377843351ba154901f47cae03' };
  var adsCfg = null, adsReady = null, adSeq = 0, adMsg = false;
  KM.adCard = function () { return '<div class="adc" data-adc hidden></div>'; };
  var statusP = null, statusAt = 0;
  KM.status = function (fresh) {   // /api/pages/status, shared by ads + the app switches
    if (!statusP || fresh || Date.now() - statusAt > 45000) { statusAt = Date.now(); statusP = KM.api('/api/pages/status', { auth: false, timeout: 8000 }).then(function (r) { var d = r.d && r.d.success ? r.d : null; if (d) KM.emit('status', d); return d; }); }
    return statusP;
  };
  function loadAds() {
    if (adsReady) return adsReady;
    adsReady = KM.status().then(function (d) { adsCfg = (d && d.ads) || {}; return adsCfg; });
    return adsReady;
  }
  function adScript(kind, src) { if (document.querySelector('script[data-eh-ad="' + kind + '"]')) return; var s = document.createElement('script'); s.dataset.cfasync = 'false'; s.dataset.ehAd = kind; s.src = src; document.body.appendChild(s); }
  function mountBanner(slot) {
    if (slot.dataset.mounted) return;
    var id = 'adc' + (++adSeq); slot.dataset.mounted = id; slot.id = id; slot.hidden = false; slot.classList.add('wait');
    var first = $('[data-adc]', slot.closest('.scr') || document) === slot;   // the top ad of a screen also carries the "Stop seeing ads?" chip
    slot.innerHTML = '<div class="adc-h" style="justify-content:' + (first ? 'space-between' : 'center') + '"><span class="adc-tag">Advertisement</span>' + (first ? '<button type="button" class="adc-x tap" data-removeads>' + KM.ic('crown') + ' Stop seeing ads?</button>' : '') + '</div><div class="adc-w"><iframe title="Advertisement" width="320" height="50" scrolling="no" loading="eager"></iframe></div>';
    var f = $('iframe', slot);
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox');
    f.srcdoc = '<!doctype html><html><head><meta charset="utf-8"><meta name="color-scheme" content="light dark"><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden}</style></head><body>'
      + '<scr' + 'ipt>atOptions={\'key\':\'' + AD.banner + '\',\'format\':\'iframe\',\'height\':50,\'width\':320,\'params\':{}};</scr' + 'ipt>'
      + '<scr' + 'ipt src="' + AD.bannerSrc + AD.banner + '"></scr' + 'ipt>'
      + '<scr' + 'ipt>(function(){var l=-1;function s(){var h=document.body.scrollHeight;if(h!==l){l=h;parent.postMessage({ehAd:' + JSON.stringify(id) + ',h:h},\'*\');}}try{new ResizeObserver(s).observe(document.body)}catch(e){}setInterval(s,1500);s();})();</scr' + 'ipt>'
      + '</body></html>';
    if (!adMsg) { adMsg = true; window.addEventListener('message', function (e) {
      var d = e.data; if (!d || typeof d.ehAd !== 'string') return;
      var sl = document.getElementById(d.ehAd), fr = sl && $('iframe', sl); if (!fr || e.source !== fr.contentWindow) return;
      sl.classList.toggle('wait', (Number(d.h) || 0) < 20);   // a banner that never filled stays hidden
    }); }
  }
  /* Pop-up ads (pop-under / social bar) put their own full-screen boxes on the page. In the installed app the status bar and notch sit on top of the page, so a
     close button at the very top could not be tapped. Any box of the ad scripts that is pinned to the top edge is moved down below the status bar. */
  function fixAdTop() {
    var kids = document.body ? document.body.children : [];
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i]; if (el.id === 'app' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'LINK' || el.classList.contains('eh-adfix') || el.classList.contains('toast') || el.hasAttribute('data-eh-keep')) continue;
      var cs = getComputedStyle(el); if (cs.position !== 'fixed' || cs.display === 'none') continue;
      var r = el.getBoundingClientRect(); if (r.height < 40 || r.top > 24 || r.top < -2) continue;   // only boxes pinned to the top edge
      el.classList.add('eh-adfix');
    }
  }
  var adFixT = null;
  function watchAdTop() { if (adFixT) return; var n = 0; adFixT = setInterval(function () { if (document.hidden) return; fixAdTop(); if (++n > 400) { clearInterval(adFixT); adFixT = null; } }, 1000); }
  /* Ads are only added once the page has finished loading: an ad server that is slow (or blocked on the phone's network) can then never hold the
     page up — the Android app keeps its logo on until the page has finished. */
  var pageDone = new Promise(function (r) { if (document.readyState === 'complete') r(); else window.addEventListener('load', function () { setTimeout(r, 400); }, { once: true }); });
  /* Popunder: only on the screens picked in Admin → Page Management (all by default), never for Premium. Its code cannot be taken off a page once it is
     there, so a guard blocks the new tab it opens whenever it is not allowed (another screen, or the person became Premium); the app's own new tabs pass. */
  var SCR_PAGE = { home: 'home', deploy: 'home', react: 'channelreact', vote: 'channelvote', chat: 'community', bot: 'managebot', profile: 'profile', settings: 'profile', user: 'user', users: 'search', notifs: 'notifs', premium: 'premium', faq: 'faq', changelog: 'changelog', ann: 'announcements', api: 'apikeys', spin: 'refer' };
  function popOK() {
    if (!adsCfg || !adsCfg.popunder || (KM.user && KM.user.isPremium)) return false;
    var pg = adsCfg.popunderPages || ['*'];
    return pg.indexOf('*') >= 0 || pg.indexOf(SCR_PAGE[KM.curName || 'home'] || '') >= 0;
  }
  var popGuard = false;
  KM._popCheck = function () {
    if (!adsCfg || !popOK()) return;
    pageDone.then(function () {
      if (!popOK()) return;
      if (!popGuard) { popGuard = true; var real = window.open.bind(window), me = location.origin; window.open = function () { if (!popOK() && String(new Error().stack || '').indexOf(me) < 0) return null; return real.apply(null, arguments); }; }
      watchAdTop(); adScript('popunder', AD.popunder);
    });
  };
  KM.mountAds = function (root) {
    var slots = $$('[data-adc]', root || document).filter(function (s) { return !s.dataset.mounted; }); if (!slots.length) return;
    Promise.all([loadAds(), KM.meReady(), pageDone]).then(function () {
      if (KM.user && KM.user.isPremium) return;
      if (adsCfg.banner) slots.forEach(mountBanner);
      if (adsCfg.socialbar) { watchAdTop(); adScript('socialbar', AD.socialbar); }
      KM._popCheck();
    });
  };
  /* became Premium (signed in, or a payment): every ad goes at once; the popunder / social bar code still in the page is cleared with one reload */
  KM.on('user', function (u) {
    if (!u || !u.isPremium) return;
    $$('[data-adc]').forEach(function (s) { s.hidden = true; s.innerHTML = ''; delete s.dataset.mounted; });
    var loaded = $$('script[data-eh-ad]'); if (!loaded.length) return;
    loaded.forEach(function (x) { x.remove(); });
    if (KM.ss.get('eh_ads_cleared') === '1') return; KM.ss.set('eh_ads_cleared', '1');
    (function go() { if (KM._psOpen) return setTimeout(go, 1500); KM.toast('👑 Premium is on — removing ads…', 'ok'); setTimeout(function () { location.reload(); }, 1200); })();
  });

  /* ───── app switches from the admin: "Disable app" and "Use site for app" ───── */
  var offEl = null;
  function showOff(on) {
    if (!on) { if (offEl) { offEl.remove(); offEl = null; } return; }
    if (offEl) return; offEl = document.createElement('div'); offEl.className = 'offscr';
    offEl.innerHTML = '<div class="off-in"><img src="/logo.png" alt="" width="84" height="84"><div class="off-ic">' + KM.ic('warn') + '</div><h2>App disabled</h2><p>The app is under maintenance right now. Please use the site until it is back.</p>' +
      '<button class="btn block tap" data-opensite>' + KM.ic('globe') + ' Open the site</button><button class="btn alt block tap" data-retry style="margin-top:10px">' + KM.ic('refresh') + ' Try again</button></div>';
    ($('#app') || document.body).appendChild(offEl);
    $('[data-opensite]', offEl).onclick = function () { KM.openSite('/app/s'); };
    $('[data-retry]', offEl).onclick = function () { document.body.classList.add('leaving'); KM.checkCfg(true).then(function () { document.body.classList.remove('leaving'); if (offEl) KM.toast('Still under maintenance'); }); };
  }
  KM.cfg = KM.ls.json('eh_app_cfg', { disabled: false, useSite: false });
  /* a new version was deployed: the open app loads it by itself (once per version, so it can never loop) */
  var meta = document.querySelector('meta[name=eh-build]'); KM.build = meta && !/^__/.test(meta.content) ? meta.content : '';
  KM.checkCfg = function (fresh) {
    return KM.status(fresh).then(function (d) {
      if (d && d.build && KM.build && d.build !== KM.build && KM.ss.get('eh_rl') !== d.build) { KM.ss.set('eh_rl', d.build); document.body.classList.add('leaving'); setTimeout(function () { location.reload(); }, 150); return KM.cfg; }
      if (d && d.app) { KM.cfg = { disabled: !!d.app.disabled, useSite: !!d.app.useSite }; KM.ls.set('eh_app_cfg', JSON.stringify(KM.cfg)); }
      if (KM.cfg.useSite) { KM.ls.set('eh_app_site', '1'); document.body.classList.add('leaving'); location.replace('/app/s'); return KM.cfg; }
      KM.ls.del('eh_app_site'); showOff(KM.cfg.disabled); return KM.cfg;
    }, function () { return KM.cfg; });
  };

  /* ───── boot ───── */
  KM.boot = function () {
    app = $('#app'); stack = $('#stack'); tabsEl = $('.tabs'); toastEl = $('#toast');
    document.body.insertAdjacentHTML('afterbegin', sprite);
    try { if (KM.ls.get('eh_glass') !== '1') document.documentElement.classList.add('lite'); } catch (e) { document.documentElement.classList.add('lite'); }   /* glass look is off until the person turns it on in Profile */
    if (/Android/i.test(navigator.userAgent)) document.documentElement.classList.add('droid');
    applyTheme(); KM.accent();
    KM.ss.del('eh_site');
    window.addEventListener('pageshow', function () { document.body.classList.remove('leaving'); KM.ss.del('eh_site'); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) return; KM.resync(); if (KM.checkOpenPayment) KM.checkOpenPayment(); if (Date.now() - cfgAt > 60000) { cfgAt = Date.now(); KM.checkCfg(true); } });
    /* a tap on a phone notification while the app is open */
    try { if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function (e) { var d = e.data; if (!d || d.type !== 'eh-open') return; try { var u = new URL(d.url, location.origin), o = u.searchParams.get('open'), r = u.searchParams.get('receipt'); if (r && KM.openReceipt) KM.openReceipt(r); else if (o === 'notifs') KM.go('notifs'); } catch (x) {} }); } catch (e) {}
    /* "You're offline": shown on top of the app only when the phone itself has no connection (airplane mode, data/Wi-Fi switched off). It goes away by itself
       when the connection is back. The small service worker shows the same page when the app is opened with no connection. A slow or failing connection, or an
       app that is down, is NOT treated as offline: the app and the browser behave as they normally do. */
    (function () {
      try { if ('serviceWorker' in navigator) navigator.serviceWorker.register('/push-sw.js').catch(function () {}); } catch (e) {}
      var html = null, ov = null, t = null;
      function loadHtml() {
        fetch('/offline.html', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text() : Promise.reject(); }).then(function (x) { html = x; })
          .catch(function () { try { caches.open('eh-offline-page-v1').then(function (c) { return c.match('/offline.html'); }).then(function (r) { return r && r.text(); }).then(function (x) { if (x) html = x; }); } catch (e) {} });
      }
      function hide() { clearInterval(t); if (ov) { ov.remove(); ov = null; try { KM.resync(); } catch (e) {} } }
      function show() {
        if (!html || ov || navigator.onLine !== false) return;
        ov = document.createElement('iframe'); ov.setAttribute('aria-label', 'You are offline');
        ov.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;border:0;z-index:99999;background:#0b0b12'; ov.srcdoc = html.replace('__MODE__', 'offline'); document.body.appendChild(ov);
        clearInterval(t); t = setInterval(function () { if (navigator.onLine !== false) hide(); }, 2000);   // back online: gone
      }
      window.addEventListener('message', function (e) { if (e.data && e.data.ehOffline === 'back') hide(); });
      window.addEventListener('offline', show);
      window.addEventListener('online', hide);
      loadHtml();
    })();
    var cfgAt = Date.now();

    var q = new URLSearchParams(location.search), code = q.get('authCode'), onb = q.get('onboardToken'), aerr = q.get('authError'), after = Promise.resolve();
    var pay = q.get('pay'), payHint = q.get('status') || 'returned', rec = q.get('receipt'), opn = q.get('open'), inst = q.get('install');
    if (code || onb || aerr || pay || rec || opn || inst) history.replaceState(null, '', location.pathname + location.hash);
    if (inst) KM.ss.set('eh_inst_force', '1');   // came from the site's Install button: show the Install card even if it was closed before
    if (onb) { KM.onbToken = onb; history.replaceState(null, '', location.pathname + '#/welcome'); }   // a new account finishes its details on its own app screen
    if (code) after = KM.api('/api/auth/exchange', { method: 'POST', body: { code: code, deviceId: KM.devId() }, auth: false }).then(function (r) {
      if (r.d && r.d.success && r.d.token) { KM.setToken(r.d.token); KM.ls.set('eh_last_login', JSON.stringify({ provider: KM.ls.get('eh_last_provider') || '' })); return KM.refreshUser().then(function (u) { if (u) setTimeout(function () { KM.toast('Welcome, ' + u.username + '! 👋', 'ok'); }, 900); }); }
      setTimeout(function () { KM.toast((r.d && r.d.error) || 'Your sign-in expired. Please sign in again.', 'er'); }, 900);
    });
    else if (aerr) setTimeout(function () { KM.toast(/cancel/i.test(aerr) ? 'Login cancelled.' : aerr, /cancel/i.test(aerr) ? '' : 'er'); }, 900);

    var lastR = null; try { lastR = localStorage.getItem('eh_last_route'); } catch (e) {}
    /* the last screen comes back only when the app is opened plainly (its icon); a link that names a screen (#/vote …) or carries a job (?pay= …) always opens that */
    if (!location.hash) history.replaceState({ i: 0 }, '', (!code && !onb && !aerr && !pay && !rec && !opn && lastR && /^#\/[A-Za-z0-9_-]+/.test(lastR)) ? lastR : '#/home'); else history.replaceState({ i: 0 }, '', location.hash);
    var cfgDone = Promise.race([KM.checkCfg(), new Promise(function (r) { setTimeout(r, 5000); })]);
    var userDone = after.then(function () { return code ? null : KM.refreshUser(); }).then(function () { return KM.meReady(); }).then(function () { return cfgDone; });
    KM.userDone = userDone;
    /* signing in (a saved sign-in being checked, or coming back from the browser): show a loader instead of looking signed out */
    if (KM.token || code) {
      KM.signingIn = true; KM.emit('signing');
      var ov = null;
      if (code) { ov = document.createElement('div'); ov.style.cssText = 'position:fixed;inset:0;z-index:99998;background:rgba(3,3,3,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-weight:800;gap:6px'; ov.innerHTML = '<div class="spinner"></div><div>Signing you in…</div>'; document.body.appendChild(ov); }
      var fin = function () { KM.signingIn = false; if (ov) { ov.style.transition = 'opacity .3s'; ov.style.opacity = '0'; setTimeout(function () { ov.remove(); }, 320); } KM.emit('signing'); };
      userDone.then(fin, fin); setTimeout(fin, 12000);
    }
    if (rec) userDone.then(function () { setTimeout(function () { if (KM.openReceipt) KM.openReceipt(rec); }, 1200); });
    if (opn === 'notifs') userDone.then(function () { setTimeout(function () { KM.go('notifs'); }, 700); });   // a tap on a phone notification while the app was closed
    var wl = KM.ss.get('eh_welcome'); if (wl) { KM.ss.del('eh_welcome'); setTimeout(function () { KM.toast('🎉 Account created! You got ' + wl + ' coins', 'ok'); }, 2200); }
    /* back from the payment page: the window opens at once (the saved sign-in is enough), not after everything else has loaded */
    if (pay) { if (KM.token) setTimeout(function () { if (KM.handlePayReturn) KM.handlePayReturn(pay, payHint); }, 60); else userDone.then(function () { if (KM.handlePayReturn) KM.handlePayReturn(pay, payHint); }); }
    else userDone.then(function () { setTimeout(function () { if (KM.checkOpenPayment) KM.checkOpenPayment(); }, 600); });
    window.addEventListener('pageshow', function (e) { if (e.persisted && KM.checkOpenPayment) KM.checkOpenPayment(); });
    render(parse(location.hash), 'push');

    var splash = $('#splash'), show = !KM.ss.get('eh_splash') || /[?&]splash=1/.test(location.search), t0 = Date.now(), done = false, ready = false;
    function enter() { if (done) return; done = true; if (splash) { splash.classList.add('out'); setTimeout(function () { splash.remove(); }, 800); } document.body.classList.add('ready'); KM.ss.set('eh_splash', '1'); KM.emit('ready'); }
    if (show) { var tick = function () { if (ready && Date.now() - t0 >= 1500) enter(); else if (!done) setTimeout(tick, 80); }; setTimeout(enter, 3200); tick(); userDone.then(function () { ready = true; }); }
    else { if (splash) splash.remove(); done = true; document.body.classList.add('ready'); KM.emit('ready'); }
    KM.ping(true);   /* counted as an app user from the first open (also as a guest) */
  };
})();

/* Android app: when a newer app file is on the site, offer the update (the app tells the site its version in its user-agent: KING MDApp/1.1.1 (7)) */
(function () {
  var KM = window.KM; if (!KM || !KM.on) return;
  var m = /KING MDApp\/[\d.]+ \((\d+)\)/.exec(navigator.userAgent); if (!m) return;
  var cur = +m[1];
  KM.on('ready', function () {
    setTimeout(function () {
      fetch('/downloads/version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (v) {
        if (!v || !(v.versionCode > cur)) return;
        var k = 'eh_upd_' + v.versionCode; if (KM.ss.get(k)) return; KM.ss.set(k, '1');
        var sh = KM.sheet({ title: 'New version available', html: '<div style="text-align:center"><div style="font-size:40px;margin:2px 0 6px">🚀</div><p style="margin:0 0 6px;line-height:1.5"><b>KING MD V4 ' + KM.esc(v.versionName || '') + '</b> is ready.</p>' + (v.notes ? '<p style="color:var(--muted,#8892a6);line-height:1.5;margin:0 0 14px;font-size:14px">' + KM.esc(v.notes) + '</p>' : '<div style="height:10px"></div>') + '<button class="btn block tap" data-upd>Update now</button><button class="btn alt block tap" style="margin-top:10px" data-later>Later</button></div>',
          onMount: function (b) {
            b.querySelector('[data-upd]').onclick = function () { sh.close(); KM.go('update'); };   /* the update page: download with progress, then install */
            b.querySelector('[data-later]').onclick = function () { sh.close(); };
          } });
      }).catch(function () {});
    }, 2500);
  });
})();


/* A checkbox switch already flips when tapped; this saves it in the background and sends only the final state: quick taps
   on-off-on send one save (or none when it ends where it started), with one short message. save(want) returns a promise
   that rejects when the save failed; then the switch goes back. key = one queue per setting. */
(function () {
  var KM = window.KM; if (!KM) return;
  var Q = {};
  KM.swSave = function (el, key, save, msg) {
    var q = Q[key]; if (!q) q = Q[key] = { confirmed: !el.checked };
    q.el = el; clearTimeout(q.t);
    q.t = setTimeout(function run() {
      var want = !!q.el.checked;
      if (want === q.confirmed) return;
      if (q.busy) { q.t = setTimeout(run, 300); return; }
      q.busy = true;
      Promise.resolve().then(function () { return save(want); }).then(function () {
        q.busy = false; q.confirmed = want;
        if (!!q.el.checked !== want) { q.t = setTimeout(run, 60); return; }
        if (msg) KM.toast(msg(want), 'ok');
      }, function (e) {
        q.busy = false; q.el.checked = q.confirmed;
        KM.toast((e && e.message) || 'Could not save - try again', 'er');
      });
    }, 550);
  };
})();
