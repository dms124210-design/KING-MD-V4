/* Developers screen: the API docs + a "try it" playground, inside the app (same content as the website's API page). */
(function () {
  var KM = window.KM, $ = KM.$, $$ = KM.$$, ic = KM.ic, esc = KM.esc;
  var ORIGIN = location.origin.replace(/^https?:\/\/app\./, 'https://');   // the app lives on its own address; the API is on the main site

  /* keys made on this phone are kept here so the playground can fill them in (the server shows a key only once) */
  var storeKey = function () { return 'eh_ak_' + ((KM.user && KM.user.username) || 'x'); };
  KM.akLocal = function () { try { return JSON.parse(KM.ls.get(storeKey()) || '{}') || {}; } catch (e) { return {}; } };
  KM.akSave = function (m) { try { KM.ls.set(storeKey(), JSON.stringify(m)); } catch (e) {} };

  var EPS = {
    'channel-react': { title: 'Channel React', method: 'GET', path: '/api/v1/channel-react', cost: 'Costs 1–6 coins by amount (Premium: your daily Premium uses first, then coins. Free accounts: the free daily limit, up to 1,000 per request).',
      desc: 'Send reactions to any WhatsApp channel post.',
      params: [['link', 'Channel post link', true, 'https://whatsapp.com/channel/XXXX/123'], ['emoji', 'Emojis, e.g. ❤️,🔥 (optional)', false, '❤️,🔥'], ['amount', 'How many reactions (optional)', false, '100']] },
    'poll-info': { title: 'Poll info', method: 'GET', path: '/api/v1/poll-info', cost: 'Free.',
      desc: 'Read a channel poll: its question and options.',
      params: [['link', 'Poll post link', true, 'https://whatsapp.com/channel/XXXX/123']] },
    'poll-vote': { title: 'Poll vote', method: 'GET', path: '/api/v1/poll-vote', cost: 'Costs 1–6 coins by amount (Premium: your daily Premium uses first, then coins. Free accounts: the free daily limit, up to 1,000 per request).',
      desc: 'Send votes to a channel poll. On a multi-select poll ("multiSelect": true in Poll info) you can send several options at once with options=0,2 — each option counts as one more vote (2 options = 2 Premium uses or 2× the coins).',
      params: [['link', 'Poll post link', true, 'https://whatsapp.com/channel/XXXX/123'], ['option', 'Option number — the first is 0', true, '0'], ['options', 'Several options, multi-select polls only (optional)', false, '0,2'], ['amount', 'How many votes (optional)', false, '100']] },
    'claim-coin': { title: 'Claim daily coin', method: 'GET', path: '/api/v1/claim-coin', cost: 'Free.', desc: 'Claim your daily coin.', params: [] },
    'account': { title: 'Account check', method: 'GET', path: '/api/v1/account', cost: 'Free.', desc: 'Checks that your key works.', params: [] }
  };
  var ORDER = ['channel-react', 'poll-info', 'poll-vote', 'claim-coin', 'account'];

  function exampleUrl(k) {
    var e = EPS[k], q = ['apikey=YOUR_KEY'].concat(e.params.filter(function (p) { return p[2]; }).map(function (p) { return p[0] + '=' + p[3]; }));
    return ORIGIN + e.path + '?' + q.join('&');
  }

  KM.screen('api', { mount: function (scr) {
    var f = KM.frame(scr, { bar: 'push', title: 'Developers', sub: 'API docs and a live test', icon: 'code', ia: '#a78bfa', ib: '#6d28d9' }), body = f.body, alive = true, cur = 'channel-react';
    var cards = ORDER.map(function (k) {
      var e = EPS[k];
      return '<div class="card rise" style="margin-bottom:12px"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span style="font-size:11px;font-weight:800;padding:3px 8px;border-radius:7px;background:rgba(34,197,94,.16);color:#4ade80">' + e.method + '</span><b>' + esc(e.title) + '</b></div>' +
        '<div class="sub" style="margin:6px 0 8px;font-size:13px">' + esc(e.desc) + ' <b style="color:#f5b417">' + esc(e.cost) + '</b></div>' +
        '<code style="display:block;font-size:12px;word-break:break-all;opacity:.85;-webkit-user-select:text;user-select:text">' + esc(e.path) + '</code>' +
        (e.params.length ? '<ul style="margin:8px 0 0;padding-left:18px;font-size:12.5px;line-height:1.6"><li><code>apikey</code> your key <i>(required)</i></li>' + e.params.map(function (p) { return '<li><code>' + p[0] + '</code> ' + esc(p[1]) + (p[2] ? ' <i>(required)</i>' : '') + '</li>'; }).join('') + '</ul>' : '<ul style="margin:8px 0 0;padding-left:18px;font-size:12.5px"><li><code>apikey</code> your key <i>(required)</i></li></ul>') +
        '<div class="note" style="margin:10px 0 4px">Example</div><div style="padding:9px 10px;border-radius:10px;background:rgba(128,128,128,.12);font-size:11.5px;font-family:ui-monospace,Menlo,monospace;word-break:break-all;-webkit-user-select:text;user-select:text">' + esc(exampleUrl(k)) + '</div>' +
        '<div class="btns" style="margin-top:10px"><button class="btn alt sm tap" data-cp="' + k + '">' + ic('copy') + ' Copy</button><button class="btn sm tap" data-try="' + k + '">' + ic('play') + ' Try it</button></div></div>';
    }).join('');
    body.innerHTML =
      '<div class="card rise" style="margin-bottom:12px"><div class="sub" style="line-height:1.5">Use Channel React and Poll Voting from your own code or site. Every request carries your <b>API key</b> (make one under Profile → API keys). Base address: <b style="word-break:break-all">' + esc(ORIGIN) + '</b>. Answers come back as JSON. Coins are charged only when a send works.</div>' +
        '<div class="btns" style="margin-top:12px"><button class="btn sm tap" data-keys>' + ic('key') + ' My API keys</button></div></div>' +
      '<div class="sec"><h3>Try it live</h3></div>' +
      '<div class="card rise" data-pg style="margin-bottom:16px"><div class="fld"><span>Your API key</span><input class="inp" data-pgkey placeholder="Paste your key" autocomplete="off" autocapitalize="off" spellcheck="false"></div>' +
        '<div class="fld"><span>Endpoint</span><select class="inp" data-pgep>' + ORDER.map(function (k) { return '<option value="' + k + '">' + esc(EPS[k].title) + '</option>'; }).join('') + '</select></div>' +
        '<div data-pgfields></div><div class="note" data-pgcost style="margin:4px 2px 10px"></div>' +
        '<button class="btn block tap" data-run>' + ic('play') + ' Run</button><div data-out style="margin-top:12px"></div></div>' +
      '<div class="sec"><h3>Endpoints</h3></div>' + cards;

    var ep = $('[data-pgep]', body), keyIn = $('[data-pgkey]', body), fields = $('[data-pgfields]', body), out = $('[data-out]', body);
    var loc = KM.akLocal(), ids = Object.keys(loc); if (ids.length) keyIn.value = loc[ids[ids.length - 1]];
    function paintFields() {
      var e = EPS[cur];
      fields.innerHTML = e.params.map(function (p) { return '<div class="fld"><span>' + esc(p[1]) + '</span><input class="inp" data-pf="' + p[0] + '" placeholder="' + esc(p[3]) + '" autocomplete="off" autocapitalize="off" spellcheck="false"></div>'; }).join('');
      $('[data-pgcost]', body).textContent = e.cost;
    }
    ep.onchange = function () { cur = ep.value; out.innerHTML = ''; paintFields(); };
    $('[data-run]', body).onclick = function () {
      var btn = this, e = EPS[cur], key = keyIn.value.trim();
      if (!key) return KM.toast('Paste your API key first', 'er');
      var q = ['apikey=' + encodeURIComponent(key)], miss = null;
      e.params.forEach(function (p) { var v = ($('[data-pf="' + p[0] + '"]', body).value || '').trim(); if (!v && p[2]) miss = p[1]; if (v) q.push(p[0] + '=' + encodeURIComponent(v)); });
      if (miss) return KM.toast('Fill in: ' + miss, 'er');
      var go = function () {
        btn.classList.add('busy'); out.innerHTML = '<div class="skb" style="height:60px"></div>';
        var t0 = Date.now();
        fetch(ORIGIN + e.path + '?' + q.join('&'), { cache: 'no-store' }).then(function (r) { return r.text().then(function (t) { return { status: r.status, text: t }; }); }).then(function (r) {
          btn.classList.remove('busy'); var pretty = r.text; try { pretty = JSON.stringify(JSON.parse(r.text), null, 2); } catch (x) {}
          out.innerHTML = '<div class="note" style="margin:0 2px 6px"><b style="color:' + (r.status < 300 ? '#4ade80' : '#f87171') + '">HTTP ' + r.status + '</b> · ' + (Date.now() - t0) + ' ms</div><pre style="margin:0;padding:12px;border-radius:12px;background:rgba(0,0,0,.35);font-size:11.5px;line-height:1.5;white-space:pre-wrap;word-break:break-all;max-height:320px;overflow:auto;-webkit-user-select:text;user-select:text">' + esc(pretty) + '</pre>' +
            '<div class="btns" style="margin-top:8px"><button class="btn alt sm tap" data-cpo>' + ic('copy') + ' Copy answer</button></div>';
          $('[data-cpo]', out).onclick = function () { KM.copy(pretty, 'Copied'); };
          if (e.cost.indexOf('Costs') === 0) KM.refreshUser();
        }).catch(function () { btn.classList.remove('busy'); out.innerHTML = '<div class="card err">Could not reach the server. Check your connection.</div>'; });
      };
      if (e.cost.indexOf('Costs') === 0) KM.confirm({ title: 'Run this for real?', text: 'This request is real: it sends reactions or votes and uses coins (or your Premium uses).', ok: 'Run it' }).then(function (y) { if (y) go(); });
      else go();
    };
    $$('[data-cp]', body).forEach(function (b) { b.onclick = function () { KM.copy(exampleUrl(b.dataset.cp), 'Example copied'); }; });
    $$('[data-try]', body).forEach(function (b) { b.onclick = function () { cur = b.dataset.try; ep.value = cur; out.innerHTML = ''; paintFields(); var pg = $('[data-pg]', body); if (pg && pg.scrollIntoView) pg.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
    $('[data-keys]', body).onclick = function () { if (KM.openApiKeys) KM.openApiKeys(); };
    paintFields();
    return { destroy: function () { alive = false; } };
  } });
})();
