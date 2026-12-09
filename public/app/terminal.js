/* Terminal (app only): one bot's live activity in a real-looking console window. A short start-up (start, cloning the bot
   files, connecting), then that bot's own lines from the server it runs on, as they happen.
   Only lines about this number (other phone numbers are hidden), read live, never saved. */
(function () {
  var KM = window.KM, $ = KM.$, esc = KM.esc;
  var MONO = 'ui-monospace,"SF Mono",SFMono-Regular,"JetBrains Mono","Roboto Mono",Menlo,Consolas,"Liberation Mono",monospace';
  var CSS =
    /* the screen around the window */
    'body[data-scr=term] .scr .body{background:#0b0e14;padding:10px 10px calc(var(--sab) + 16px)}' +
    /* the window */
    '.tw{display:flex;flex-direction:column;height:100%;min-height:calc(100vh - 140px);background:#0d1117;border:1px solid #21262d;border-radius:12px;overflow:hidden;box-shadow:0 18px 40px -18px rgba(0,0,0,.8)}' +
    '.tw-h{display:flex;align-items:center;gap:8px;height:34px;padding:0 12px;background:#161b22;border-bottom:1px solid #21262d;flex:none}' +
    '.tw-d{display:flex;gap:6px}.tw-d i{width:11px;height:11px;border-radius:50%;display:block}.tw-d i:nth-child(1){background:#ff5f57}.tw-d i:nth-child(2){background:#febc2e}.tw-d i:nth-child(3){background:#28c840}' +
    '.tw-t{flex:1;text-align:center;font:600 11.5px ' + MONO + ';color:#8b949e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-right:40px}' +
    '.tw-b{flex:1;overflow-y:auto;padding:12px 12px 6px;font:12px/1.6 ' + MONO + ';color:#c9d1d9;-webkit-overflow-scrolling:touch}' +
    '.tw-s{display:flex;align-items:center;gap:12px;height:26px;padding:0 12px;background:#161b22;border-top:1px solid #21262d;font:600 10.5px ' + MONO + ';color:#8b949e;flex:none;white-space:nowrap;overflow:hidden}' +
    '.tw-s .dot{width:7px;height:7px;border-radius:50%;background:#6e7681;display:inline-block;margin-right:5px;vertical-align:0}.tw-s .on .dot{background:#3fb950;box-shadow:0 0 6px #3fb950}.tw-s .off .dot{background:#f85149}' +
    '.tw-s .sp{margin-left:auto}' +
    /* the banner: plain ASCII, one quiet colour */
    '.tw-bn{white-space:pre;font:700 10.5px/1.15 ' + MONO + ';color:#58a6ff;margin:2px 0 4px;overflow:hidden}' +
    '.tw-sub{color:#8b949e;margin-bottom:12px}' +
    /* lines: time | tag | text */
    '.tl{display:grid;grid-template-columns:auto auto 1fr;column-gap:8px;align-items:baseline;padding:1px 0}' +
    '.tl .t{color:#484f58}.tl .g{font-weight:700;font-size:10.5px;letter-spacing:.03em}.tl .m{white-space:pre-wrap;overflow-wrap:anywhere;min-width:0}' +
    '.tl.plain{display:block;white-space:pre-wrap;overflow-wrap:anywhere}' +
    '.g-sys{color:#58a6ff}.g-git{color:#d2a8ff}.g-ok{color:#3fb950}.g-wa{color:#39c5cf}.g-cmd{color:#e3b341}.g-warn{color:#d29922}.g-err{color:#f85149}.g-log{color:#6e7681}' +
    '.m-err{color:#ffa198}.m-warn{color:#e3b341}.m-ok{color:#7ee787}.m-dim{color:#8b949e}' +
    '.tw-pr{color:#3fb950}.tw-pr b{color:#58a6ff;font-weight:600}' +
    '.tw-pb{color:#58a6ff}.tw-cur{display:inline-block;width:7px;height:14px;background:#c9d1d9;vertical-align:-2px;animation:twB 1.05s steps(1) infinite}@keyframes twB{50%{opacity:0}}' +
    '.tw-sep{color:#30363d;margin:8px 0}';
  function style() { if (document.getElementById('trm-css2')) return; var s = document.createElement('style'); s.id = 'trm-css2'; s.textContent = CSS; document.head.appendChild(s); }
  var BANNER = [
    ' _____ _   ___     ___  _',
    '| ____| | | \\ \\   / / || |',
    '|  _| | |_| |\\ \\ / /| || |_',
    '| |___|  _  | \\ V / |__   _|',
    '|_____|_| |_|  \\_/     |_|'].join('\n');
  var pad = function (n) { return ('0' + n).slice(-2); };
  var clock = function (t) { var d = new Date(t || Date.now()); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); };

  KM.screen('term', { mount: function (scr, num) {
    style(); num = String(num || '').replace(/\D/g, '');
    var f = KM.frame(scr, { bar: 'push', title: 'Terminal', sub: '+' + num }), b = f.body, alive = true, seq = 0, timer = null, shown = 0, t0 = Date.now(), lines = 0;
    b.innerHTML = '<div class="tw"><div class="tw-h"><div class="tw-d"><i></i><i></i><i></i></div><div class="tw-t">ehv4@' + esc(num) + ' — bash</div></div>' +
      '<div class="tw-b" data-o><div class="tw-bn">' + esc(BANNER) + '</div><div class="tw-sub">KING MD V4 runtime · live console</div><div data-out></div><span class="tw-cur"></span></div>' +
      '<div class="tw-s"><span data-st><span class="dot"></span>starting</span><span data-srv></span><span data-n>0 lines</span><span class="sp" data-up>00:00</span></div></div>';
    var box = $('[data-o]', b), out = $('[data-out]', b);
    var upT = setInterval(function () { var s = Math.floor((Date.now() - t0) / 1000), el = $('[data-up]', b); if (el) el.textContent = pad(Math.floor(s / 60)) + ':' + pad(s % 60); }, 1000);
    var near = function () { return box.scrollHeight - box.scrollTop - box.clientHeight < 120; };
    function add(el) { var stick = near(); out.appendChild(el); if (++shown > 600) { out.removeChild(out.firstChild); shown--; } if (stick) box.scrollTop = box.scrollHeight; }
    function row(tag, msg, t, gcls, mcls) {   // [time] TAG  message
      var d = document.createElement('div'); d.className = 'tl';
      d.innerHTML = '<span class="t">' + clock(t) + '</span><span class="g g-' + gcls + '">' + esc(tag) + '</span><span class="m' + (mcls ? ' m-' + mcls : '') + '">' + msg + '</span>';
      add(d); lines++; var n = $('[data-n]', b); if (n) n.textContent = lines + ' line' + (lines === 1 ? '' : 's'); return d;
    }
    function plain(html, cls) { var d = document.createElement('div'); d.className = 'tl plain' + (cls ? ' ' + cls : ''); d.innerHTML = html; add(d); return d; }
    function status(state, srv) {
      var st = $('[data-st]', b); if (st) { st.className = state === 'online' ? 'on' : state === 'offline' ? 'off' : ''; st.innerHTML = '<span class="dot"></span>' + (state === 'online' ? 'online' : state === 'offline' ? 'offline' : state); }
      if (srv) { var s = $('[data-srv]', b); if (s) s.textContent = 'server ' + srv; }
    }
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    function typeCmd(cmd) {
      var d = plain('<span class="tw-pr">ehv4@' + esc(num) + '</span>:<b style="color:#58a6ff">~</b>$ ', ''), i = 0, span = document.createElement('span'); d.appendChild(span);
      return new Promise(function (r) { (function tick() { if (!alive) return r(); i++; span.textContent = cmd.slice(0, i); if (i < cmd.length) setTimeout(tick, 22); else r(); })(); });
    }
    function progress(tag) {
      var d = row(tag, '', Date.now(), 'git'), m = d.querySelector('.m'), p = 0;
      return new Promise(function (r) { (function tick() { if (!alive) return r(); p = Math.min(100, p + 5 + Math.round(Math.random() * 8)); var bars = Math.round(p / 5); m.innerHTML = 'Receiving objects: <span class="tw-pb">' + '#'.repeat(bars) + '</span><span style="color:#30363d">' + '.'.repeat(20 - bars) + '</span> ' + p + '%'; if (p < 100) setTimeout(tick, 40); else { m.innerHTML += ', done.'; r(); } })(); });
    }
    function kind(m) {
      if (/❌|\berror\b|failed|crash|exception|denied|timed out/i.test(m)) return ['ERR', 'err', 'err'];
      if (/⚠️|\bwarn|retry|reconnect|closed/i.test(m)) return ['WARN', 'warn', 'warn'];
      if (/command used|\bcmd\b/i.test(m)) return ['CMD', 'cmd', ''];
      if (/✅|connected|online|ready|success/i.test(m)) return ['OK', 'ok', 'ok'];
      return ['LOG', 'log', ''];
    }
    var clean = function (m) { return String(m || '').replace(/^[\u2600-\u27BF\uD83C-\uDBFF\uDC00-\uDFFF\uFE0F\s]+/, '').replace(/\[\d{8,16}\]\s*/, ''); };
    function poll(first) {
      if (!alive) return;
      KM.api('/api/bots/' + num + '/terminal?since=' + seq + '&d=' + encodeURIComponent(KM.devId ? KM.devId() : ''), { timeout: 12000 }).then(function (r) {
        if (!alive) return; var d = r.d || {};
        if (!d.success) { row('ERR', esc(d.error || 'Could not read the terminal'), Date.now(), 'err', 'err'); status('error'); return; }
        if (first) {
          if (d.state === 'gone') { row('WA', '+' + esc(num) + ' is not linked any more. Pair it again to see its console.', Date.now(), 'err', 'err'); status('not linked'); return; }
          if (d.state === 'old') { row('WARN', 'This server is not updated yet, so its live output cannot be streamed here. It starts after the next update.', Date.now(), 'warn', 'warn'); status('waiting for update'); }
          else if (d.state === 'nowhere' || d.state === 'unreachable') { row('WARN', 'The server running this bot did not answer. Retrying…', Date.now(), 'warn', 'warn'); status('reconnecting'); }
          else { row('WA', d.state === 'online' ? 'Connected. +' + esc(num) + ' is online.' : '+' + esc(num) + ' is not connected right now.', Date.now(), d.state === 'online' ? 'ok' : 'err', d.state === 'online' ? 'ok' : 'err'); status(d.state, d.server); }
          plain('<div class="tw-sep">── live output · never saved ──</div>');
          if (!(d.lines || []).length && d.state !== 'old') row('LOG', 'Waiting for activity. Send a command to your bot (e.g. .menu) to see it here.', Date.now(), 'log', 'dim');
        } else if (d.state === 'online' || d.state === 'offline') status(d.state, d.server);
        (d.lines || []).forEach(function (x) { var k = x.l === 'error' ? ['ERR', 'err', 'err'] : x.l === 'warn' ? ['WARN', 'warn', 'warn'] : kind(x.m); row(k[0], esc(clean(x.m)), x.t, k[1], k[2]); });
        if (d.seq) seq = d.seq;
      }).then(function () { if (alive) timer = setTimeout(poll, 3000); });
    }
    (async function boot() {
      await wait(200);
      await typeCmd('ehv4 start --number +' + num);
      await wait(200); row('SYS', 'Starting KING MD V4 runtime', Date.now(), 'sys');
      await wait(300); row('GIT', "Cloning into 'ehv4-bot'…", Date.now(), 'git');
      await progress('GIT');
      await wait(150); row('OK', 'Bot files ready', Date.now(), 'ok', 'ok');
      await wait(200); row('SYS', 'Loading commands and plugins', Date.now(), 'sys');
      await wait(200); row('WA', 'Connecting to WhatsApp…', Date.now(), 'wa');
      await wait(350);
      if (alive) poll(true);
    })();
    return { destroy: function () { alive = false; clearTimeout(timer); clearInterval(upT); } };
  } });
})();
