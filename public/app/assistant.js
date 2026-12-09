/* KING MD V4 AI: the assistant chat (the same one as the site's Help chat) */
(function () {
  var KM = window.KM, $ = KM.$, $$ = KM.$$, ic = KM.ic, esc = KM.esc;
  var KEY = 'eh_ai_chat', HOUR = 60 * 60 * 1000;
  var CHIPS = ['🔗 How do I get a pairing code?', '👑 What does Premium give me?', '🤖 My bot is offline, what now?', '📋 What commands does the bot have?'];

  /* *bold*, `code`, links and line breaks; text only, never HTML */
  function fmt(t) {
    var h = esc(String(t || ''));
    h = h.replace(/```([\s\S]+?)```/g, function (m, c) { return '<pre>' + c.replace(/^[a-z]*\n/, '') + '</pre>'; });
    h = h.replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\*([^*\n]+)\*/g, '<b>$1</b>').replace(/(^|[\s(])_([^_\n]+)_(?=$|[\s.,!?:;)])/g, '$1<i>$2</i>');
    h = h.replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
    return h.replace(/\n/g, '<br>');
  }

  KM.screen('ai', { mount: function (scr) {
    var f = KM.frame(scr, { bar: 'push', title: 'KING MD V4 AI', sub: 'Ask anything about the site or your bot', logo: true, verified: true, acts: '<button class="ibtn tap" data-clear aria-label="Clear chat">' + ic('trash') + '</button>' }), body = f.body, alive = true, busy = false;
    KM.clock24 && KM.clock24(scr);   /* the little clock with 24: every message is deleted after 24 hours */
    body.classList.remove('body'); body.className = 'chat-body';
    body.innerHTML = '<div class="chat-list ai-list" data-list></div>' +
      '<div class="chat-foot"><div class="ai-chips" data-chips></div><div class="ai-rep"><span>Not satisfied? <a data-report>Message Emmy</a></span><select class="ai-model" data-model aria-label="AI model"><option value="">Auto</option><option value="gpt">GPT</option><option value="qwen">Qwen</option><option value="allam">ALLaM</option></select></div><div class="chat-in"><textarea class="chat-ta" data-ta rows="1" maxlength="600" placeholder="Ask the AI…"></textarea><button class="chat-send tap" data-send aria-label="Send">' + ic('send') + '</button></div></div>';
    var list = $('[data-list]', body), ta = $('[data-ta]', body), chips = $('[data-chips]', body), st = { sid: null, msgs: [], t: 0 };
    /* disappearing messages: every message is kept for 24 hours and then gone (the chat itself carries on) */
    var DAY = 24 * HOUR, saved = KM.ls.json(KEY, null);
    if (saved && Array.isArray(saved.msgs)) { st = { sid: Date.now() - saved.t < HOUR ? saved.sid : null, t: saved.t, msgs: saved.msgs.map(function (m) { m.at = m.at || saved.t; return m; }).filter(function (m) { return Date.now() - m.at < DAY; }) }; }
    function save() { st.t = Date.now(); KM.ls.set(KEY, JSON.stringify({ sid: st.sid, msgs: st.msgs.slice(-40), t: st.t })); }
    function add(role, text, note) { var d = document.createElement('div'); d.className = 'ai-m ' + (role === 'u' ? 'me' : 'bot') + (note ? ' note' : ''); d.innerHTML = '<div class="ai-b">' + fmt(text) + '</div>'; list.appendChild(d); list.scrollTop = list.scrollHeight; return d; }
    function typing() { var d = document.createElement('div'); d.className = 'ai-m bot'; d.innerHTML = '<div class="ai-b"><span class="ai-dots"><i></i><i></i><i></i></span><span class="ai-wait"></span></div>'; list.appendChild(d); list.scrollTop = list.scrollHeight; return d; }
    function greet() { if (!st.msgs.length) add('a', "Hi! 👋 I'm *KING MD V4 AI*, Emmy's personal assistant. I can help with anything about the site or your bot. What do you need?"); st.msgs.forEach(function (m) { add(m.r, m.t); }); chips.hidden = st.msgs.length > 0; }
    function send(text) {
      text = String(text || ta.value).trim(); if (!text || busy) return; busy = true; ta.value = ''; ta.style.height = ''; chips.hidden = true;
      add('u', text); st.msgs.push({ r: 'u', t: text, at: Date.now() }); var tp = typing(), wait = $('.ai-wait', tp);
      var t1 = setTimeout(function () { wait.textContent = 'Getting ready, one moment…'; }, 6000), t2 = setTimeout(function () { wait.textContent = 'Still working on it…'; }, 20000);
      var done = function (msg, role, note) { clearTimeout(t1); clearTimeout(t2); tp.parentNode && tp.parentNode.removeChild(tp); if (msg) { add(role || 'a', msg, note); if (!note) st.msgs.push({ r: 'a', t: msg, at: Date.now() }); } save(); busy = false; };
      var t0 = Date.now(), post = function (url, b, again) { return KM.api(url, { method: 'POST', body: b, auth: false, timeout: 30000 }).then(function (r) {
        var d = r.d || {};
        if (!d.success && !d.error && !again) return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return post(url, b, true); });   /* not a real answer (a hosting error page): once more */
        if (!d.success) throw new Error((d.error || ('The assistant could not be reached (error ' + (r.status || 'no reply') + '). Please try again, or use "Message Emmy".')) + (d.why && KM.user && (KM.user.isAdmin || KM.user.adminRole === 'monitor') ? '\n\nAdmin: ' + d.why : ''));
        return d; }); };
      post('/api/support/chat', { sid: st.sid, message: text, name: (KM.user && KM.user.username) || 'Guest', model: (KM.user && KM.user.isPremium && $('[data-model]', body).value) || undefined }).then(function poll(j) {
        st.sid = j.sid; if (!alive) return;
        if (j.pending) { if (Date.now() - t0 > 120000) throw new Error('The assistant is taking too long. Please try again.'); return new Promise(function (r) { setTimeout(r, 2000); }).then(function () { return post('/api/support/result', { sid: st.sid }); }).then(poll); }
        done(j.reply); if (j.escalated) add('a', '✅ Emmy has been notified about this.', true);
      }).catch(function (e) { if (alive) done(e.message || 'The assistant is busy. Please try again.', 'a', true); });
    }
    /* picking a model is a Premium feature (as on the site): anyone else stays on Auto and is taken to Premium */
    $('[data-model]', body).onchange = function () { var sel = this; if (KM.user && KM.user.isPremium) return; sel.value = ''; KM.toast('Switching the AI model is a Premium feature', 'in'); KM.go('premium'); };
    CHIPS.forEach(function (c) { var b = document.createElement('button'); b.type = 'button'; b.className = 'ai-chip tap'; b.textContent = c; b.onclick = function () { send(c.replace(/^[^\w]+\s*/, '')); }; chips.appendChild(b); });
    $('[data-send]', body).onclick = function () { send(); };
    ta.oninput = function () { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; };
    ta.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(hover:hover)').matches) { e.preventDefault(); send(); } };
    /* "Not satisfied? Message Emmy": opens the private conversation with the admins */
    $('[data-report]', body).onclick = function () { if (KM.needLogin('Sign in to message Emmy.')) return; KM.go(KM.user && KM.user.isAdmin ? 'messages' : 'dm/me'); };
    /* clear the whole chat and start again (the site's AI window has the same button) */
    $('[data-clear]', scr).onclick = function () {
      KM.confirm({ title: 'Clear this chat?', text: 'All the messages in this chat are deleted so you can start again.', ok: 'Clear', danger: true }).then(function (y) {
        if (!y) return; st = { sid: null, msgs: [], t: Date.now() }; save(); list.innerHTML = ''; chips.hidden = false; greet();
      });
    };
    greet();
    return { destroy: function () { alive = false; } };
  } });
})();
