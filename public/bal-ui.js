/**
 * Created By KING MD — bal-ui.js
 * The admin "Balances" window (Korapay + Flutterwave), shared by the site and the app.
 *   EHBal.mount(el, load)   el = the window's body; load() -> Promise of the /api/admin/balances answer
 * Amounts can be hidden with the eye (remembered on this device); the refresh button asks both providers again.
 */
(function () {
  'use strict';
  var SYM = { NGN: '₦', USD: '$', GBP: '£', EUR: '€', GHS: 'GH₵', KES: 'KSh', ZAR: 'R', UGX: 'USh', RWF: 'RF', ZMW: 'K', TZS: 'TSh', XOF: 'CFA ', XAF: 'CFA ', EGP: 'E£', MWK: 'MK' };
  var FLAG = { NGN: '🇳🇬', USD: '🇺🇸', GBP: '🇬🇧', EUR: '🇪🇺', GHS: '🇬🇭', KES: '🇰🇪', ZAR: '🇿🇦', UGX: '🇺🇬', RWF: '🇷🇼', ZMW: '🇿🇲', TZS: '🇹🇿', XOF: '🇨🇮', XAF: '🇨🇲', EGP: '🇪🇬', MWK: '🇲🇼' };
  var PROV = {
    korapay: { name: 'Korapay', g: 'linear-gradient(135deg,#10b981 0%,#047857 60%,#064e3b 100%)', glow: '16,185,129', mark: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16M17 4l-8 8 8 8"/></svg>' },
    flutterwave: { name: 'Flutterwave', g: 'linear-gradient(135deg,#fbbf24 0%,#f59e0b 45%,#c2410c 100%)', glow: '245,158,11', mark: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M3 15c3-6 6-6 9 0s6 6 9 0"/><path d="M3 9c3-6 6-6 9 0s6 6 9 0" opacity=".55"/></svg>' }
  };
  var css = '' +
    '.ehb{--ehb-t2:rgba(255,255,255,.72)}' +
    '.ehb-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 2px 14px}' +
    '.ehb-bar small{color:var(--t2,#8892a6);font-size:12.5px}' +
    '.ehb-tools{display:flex;gap:8px}' +
    '.ehb-tb{width:38px;height:38px;border-radius:12px;border:1px solid rgba(127,127,140,.25);background:rgba(127,127,140,.1);color:inherit;display:flex;align-items:center;justify-content:center;cursor:pointer}' +
    '.ehb-tb svg{width:18px;height:18px}.ehb-tb.spin svg{animation:ehbSp .8s linear infinite}' +
    '@keyframes ehbSp{to{transform:rotate(360deg)}}' +
    '.ehb-card{position:relative;overflow:hidden;border-radius:24px;padding:18px 18px 16px;margin-bottom:14px;color:#fff;animation:ehbIn .45s cubic-bezier(.2,.9,.3,1.1) both}' +
    '.ehb-card:nth-child(2){animation-delay:.08s}' +
    '@keyframes ehbIn{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}' +
    '.ehb-card:before,.ehb-card:after{content:"";position:absolute;border-radius:50%;background:rgba(255,255,255,.1);pointer-events:none}' +
    '.ehb-card:before{width:190px;height:190px;right:-60px;top:-80px}.ehb-card:after{width:120px;height:120px;right:40px;bottom:-70px;background:rgba(255,255,255,.07)}' +
    '.ehb-head{position:relative;z-index:1;display:flex;align-items:center;gap:11px}' +
    '.ehb-mark{width:40px;height:40px;border-radius:13px;background:rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 1px rgba(255,255,255,.25)}' +
    '.ehb-mark svg{width:22px;height:22px}' +
    '.ehb-name{font-weight:800;font-size:16px;flex:1}' +
    '.ehb-chip{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:5px 9px;border-radius:999px;background:rgba(0,0,0,.22)}' +
    '.ehb-chip i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#bbf7d0;margin-right:6px;box-shadow:0 0 8px #86efac}' +
    '.ehb-main{position:relative;z-index:1;margin-top:16px}' +
    '.ehb-main small{display:block;font-size:11.5px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--ehb-t2)}' +
    '.ehb-big{font-size:34px;font-weight:800;letter-spacing:-.02em;line-height:1.15;margin-top:2px;font-variant-numeric:tabular-nums}' +
    '.ehb-pend{display:inline-flex;align-items:center;gap:6px;margin-top:8px;font-size:12.5px;font-weight:700;padding:5px 10px;border-radius:999px;background:rgba(0,0,0,.2)}' +
    '.ehb-list{position:relative;z-index:1;margin-top:14px;display:grid;gap:7px}' +
    '.ehb-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.13);backdrop-filter:blur(4px)}' +
    '.ehb-row b{flex:1;font-size:15px;font-variant-numeric:tabular-nums}.ehb-row span{font-size:12px;color:var(--ehb-t2)}' +
    '.ehb-f{font-size:18px}' +
    '.ehb-msg{position:relative;z-index:1;margin-top:14px;font-size:13.5px;line-height:1.45;padding:11px 12px;border-radius:14px;background:rgba(0,0,0,.2)}' +
    '.ehb.hid .ehb-amt{filter:blur(9px);user-select:none}' +
    '.ehb-foot{display:flex;align-items:center;justify-content:center;gap:6px;font-size:12px;color:var(--t2,#8892a6);margin-top:4px}' +
    '.ehb-sk{height:178px;border-radius:24px;margin-bottom:14px;background:linear-gradient(90deg,rgba(127,127,140,.12) 25%,rgba(127,127,140,.22) 37%,rgba(127,127,140,.12) 63%);background-size:400% 100%;animation:ehbSk 1.3s ease infinite}' +
    '@keyframes ehbSk{0%{background-position:100% 50%}100%{background-position:0 50%}}';
  var ICON = {
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.9 8.3 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.4-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.6-6.4L21 8M21 3v5h-5"/></svg>',
    lock: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (cur, v) { return (SYM[cur] || cur + ' ') + Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

  function card(key, x) {
    var p = PROV[key], head = '<div class="ehb-head"><div class="ehb-mark">' + p.mark + '</div><div class="ehb-name">' + p.name + '</div>';
    var style = ' style="background:' + p.g + ';box-shadow:0 16px 40px -14px rgba(' + p.glow + ',.75)"';
    if (!x || !x.configured) return '<div class="ehb-card"' + style + '>' + head + '<span class="ehb-chip">Not set up</span></div><div class="ehb-msg">Add its keys in the site\'s config vars to see this balance.</div></div>';
    if (x.error) return '<div class="ehb-card"' + style + '>' + head + '<span class="ehb-chip">Error</span></div><div class="ehb-msg">' + esc(x.error) + '</div></div>';
    var b = x.balance || {}, curs = Object.keys(b);
    if (!curs.length) { b = { NGN: { available: 0, pending: 0 } }; curs = ['NGN']; }
    var main = curs.indexOf('NGN') >= 0 ? 'NGN' : curs[0], m = b[main], others = curs.filter(function (c) { return c !== main; });
    return '<div class="ehb-card"' + style + '>' + head + '<span class="ehb-chip"><i></i>Live</span></div>' +
      '<div class="ehb-main"><small>Available · ' + main + '</small><div class="ehb-big ehb-amt">' + money(main, m.available) + '</div>' +
      (m.pending ? '<div class="ehb-pend">⏳ <span class="ehb-amt">' + money(main, m.pending) + '</span> on the way</div>' : '') + '</div>' +
      (others.length ? '<div class="ehb-list">' + others.map(function (c) { var v = b[c]; return '<div class="ehb-row"><span class="ehb-f">' + (FLAG[c] || '💱') + '</span><b class="ehb-amt">' + money(c, v.available) + '</b><span>' + (v.pending ? '<span class="ehb-amt">' + money(c, v.pending) + '</span> on the way' : c) + '</span></div>'; }).join('') + '</div>' : '') +
      '</div>';
  }

  function mount(el, load) {
    if (!document.getElementById('ehb-css')) { var st = document.createElement('style'); st.id = 'ehb-css'; st.textContent = css; document.head.appendChild(st); }
    var hidden = ls.get('eh_bal_hide') === '1', at = null;
    el.innerHTML = '<div class="ehb' + (hidden ? ' hid' : '') + '"><div class="ehb-bar"><small data-at>Reading both balances…</small><div class="ehb-tools"><button type="button" class="ehb-tb" data-eye title="Hide / show amounts">' + (hidden ? ICON.eyeOff : ICON.eye) + '</button><button type="button" class="ehb-tb spin" data-re title="Refresh">' + ICON.refresh + '</button></div></div>' +
      '<div data-cards><div class="ehb-sk"></div><div class="ehb-sk"></div></div><div class="ehb-foot">' + ICON.lock + ' Read straight from Korapay and Flutterwave · admins only</div></div>';
    var root = el.firstChild, eye = root.querySelector('[data-eye]'), re = root.querySelector('[data-re]'), cards = root.querySelector('[data-cards]'), atEl = root.querySelector('[data-at]');
    eye.onclick = function () { hidden = !hidden; ls.set('eh_bal_hide', hidden ? '1' : '0'); root.classList.toggle('hid', hidden); eye.innerHTML = hidden ? ICON.eyeOff : ICON.eye; };
    var tick = setInterval(function () { if (!document.body.contains(root)) return clearInterval(tick); if (at) { var s = Math.round((Date.now() - at) / 1000); atEl.textContent = 'Updated ' + (s < 10 ? 'just now' : s < 60 ? s + 's ago' : Math.round(s / 60) + ' min ago'); } }, 5000);
    function run() {
      re.classList.add('spin'); re.disabled = true;
      Promise.resolve(load()).then(function (d) {
        if (!d || !d.success) throw new Error((d && d.error) || 'failed');
        cards.innerHTML = card('korapay', d.korapay) + card('flutterwave', d.flutterwave);
        at = Date.now(); atEl.textContent = 'Updated just now';
      }).catch(function () { cards.innerHTML = '<div class="ehb-sk" style="animation:none;height:auto;padding:22px;text-align:center;font-size:14px">Could not read the balances. Tap ↻ to try again.</div>'; atEl.textContent = 'Not updated'; })
        .then(function () { re.classList.remove('spin'); re.disabled = false; });
    }
    re.onclick = run; run();
  }
  window.EHBal = { mount: mount };
})();
