// The "Try it" demo: a small copy of the checklist, and a pane showing what Claude can read.
// It saves nothing and sends nothing. Without JavaScript the section stays hidden.
(function () {
  var root = document.getElementById('demo');
  var section = document.getElementById('try');
  if (!root || !section) return;

  var ITEMS = [
    { id: 't1', kind: 'task', urgent: true, text: 'Rotate the Stripe secret key you pasted in Slack',
      detail: 'Dashboard → Developers → API keys → Roll key. Then update STRIPE_SECRET_KEY in .env.local.' },
    { id: 't2', kind: 'task', text: 'Run the migrations', detail: 'Run this in your project folder.', cmd: 'npx supabase db push' },
    { id: 't3', kind: 'task', text: 'Pay with the 4242 test card and check the plan changes' },
    { id: 'q1', kind: 'question', text: 'Which payment gateway should subscriptions use?',
      why: 'Decides the checkout page. Billing work is on hold until then.',
      options: [
        { label: 'Razorpay', pick: true, summary: 'UPI Autopay and cards' },
        { label: 'Stripe', summary: 'Better for sellers outside India' },
        { label: 'Something else', summary: '' } ] }
  ];

  var ICON = {
    check: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.4 3 3 6-6.8"/></svg>',
    minus: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8h8"/></svg>',
    eye: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/></svg>',
    clock: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="M8 4.8V8l2.2 1.4"/></svg>',
    arrow: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>',
    copy: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5v-2a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 3.5V9A1.5 1.5 0 0 0 4 10.5h1.5"/></svg>'
  };

  var state, focusKey;
  function reset() {
    state = { items: {}, open: 't1', replies: [] };
    ITEMS.forEach(function (it) { state.items[it.id] = { ticked: false, note: '', answer: '', shared: false, as: 'done', read: false }; });
    state.open = 't1';
  }
  reset();

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function find(id) { return ITEMS.filter(function (i) { return i.id === id; })[0]; }
  function st(id) { return state.items[id]; }
  function isShared(it) { return st(it.id).shared; }
  function counts() {
    var shared = ITEMS.filter(isShared);
    return {
      total: ITEMS.length, shared: shared.length,
      done: shared.filter(function (i) { return st(i.id).as === 'done'; }).length,
      todo: ITEMS.length - shared.length,
      unread: shared.filter(function (i) { return !st(i.id).read; }).length
    };
  }
  // The item the panel opens for you: the first one you haven't shared, urgent first.
  function current() {
    var open = ITEMS.filter(function (i) { return !isShared(i); });
    return open.filter(function (i) { return i.urgent; })[0] || open[0];
  }

  // ----- the panel -----
  function row(it) {
    var s = st(it.id), isOpen = state.open === it.id, cur = current() === it;
    var cls = 'drow' + (isOpen ? ' open' : '') + (cur ? ' current' : '') + (it.urgent ? ' urgent' : '') + (s.ticked || s.note ? ' started' : '');
    var h = '<div class="' + cls + '">';
    h += '<div class="dhead">';
    if (it.kind === 'task') {
      h += '<input type="checkbox" class="dcheck" data-act="tick" data-id="' + it.id + '" data-key="tick-' + it.id + '"' + (s.ticked ? ' checked' : '') + ' aria-label="Tick: ' + esc(it.text) + '">';
    } else {
      h += '<span class="dq" aria-hidden="true">?</span>';
    }
    h += '<button type="button" class="dtext" data-act="open" data-id="' + it.id + '" data-key="open-' + it.id + '" aria-expanded="' + isOpen + '">' + esc(it.text) + '</button>';
    h += '<span class="did">' + it.id + '</span>';
    h += '</div>';
    if (it.urgent) h += '<div class="dchips"><span class="tag tag-urgent">Urgent</span></div>';
    if (isOpen) {
      h += '<div class="dbody">';
      if (it.detail) h += '<p>' + esc(it.detail) + '</p>';
      if (it.why) h += '<p>' + esc(it.why) + '</p>';
      if (it.cmd) h += '<div class="cmd"><code>' + esc(it.cmd) + '</code><button type="button" data-copy="' + esc(it.cmd) + '">' + ICON.copy + '<span>Copy</span></button></div>';
      if (it.kind === 'question') {
        h += '<div class="dopts" role="radiogroup" aria-label="Answer">';
        it.options.forEach(function (o, n) {
          h += '<label class="dopt"><input type="radio" name="q-' + it.id + '" value="' + esc(o.label) + '" data-act="pick" data-id="' + it.id + '" data-key="pick-' + it.id + '-' + n + '"' + (s.answer === o.label ? ' checked' : '') + '>' +
            '<span><b>' + esc(o.label) + '</b>' + (o.pick ? ' <span class="pick">★ Claude’s pick</span>' : '') + (o.summary ? '<small>' + esc(o.summary) + '</small>' : '') + '</span></label>';
        });
        h += '</div>';
      }
      h += '<label class="dnote"><span class="sr">Note for ' + it.id + '</span><textarea data-act="note" data-id="' + it.id + '" data-key="note-' + it.id + '" rows="2" placeholder="Add a note…">' + esc(s.note) + '</textarea></label>';
      h += '<div class="dactions">';
      if (it.kind === 'task') {
        h += s.ticked
          ? '<button type="button" class="btn btn-primary btn-small" data-act="share" data-as="done" data-id="' + it.id + '" data-key="share-' + it.id + '">' + ICON.arrow + 'Share as done</button>'
          : '<button type="button" class="btn btn-secondary btn-small" data-act="share" data-as="notdone" data-id="' + it.id + '" data-key="share-' + it.id + '">' + ICON.arrow + 'Share as not done</button>';
      } else {
        h += '<button type="button" class="btn btn-primary btn-small" data-act="share" data-as="done" data-id="' + it.id + '" data-key="share-' + it.id + '"' + (s.answer ? '' : ' disabled') + '>' + ICON.arrow + 'Share answer</button>';
      }
      h += '</div></div>';
    } else if (it.kind === 'task' && s.ticked) {
      h += '<div class="dquick"><button type="button" class="btn btn-small dq-share" data-act="share" data-as="done" data-id="' + it.id + '" data-key="quick-' + it.id + '">Share</button></div>';
    }
    return h + '</div>';
  }

  function sharedRow(it) {
    var s = st(it.id);
    var ok = s.as === 'done';
    var h = '<div class="drow shared"><div class="dhead">';
    h += '<span class="dmark ' + (ok ? 'ok' : 'no') + '" role="img" aria-label="' + (ok ? 'Shared as done' : 'Shared as not done') + '">' + (ok ? ICON.check : ICON.minus) + '</span>';
    h += '<span class="dtext plain">' + esc(it.text) + '</span>';
    h += '<span class="dstate" role="img" aria-label="' + (s.read ? 'Claude has read this' : 'Claude has not read this yet') + '">' + (s.read ? ICON.eye : ICON.clock) + '</span>';
    h += '</div>';
    if (!s.read) h += '<div class="dquick"><button type="button" class="btn btn-ghost btn-small" data-act="takeback" data-id="' + it.id + '" data-key="back-' + it.id + '">Take back</button></div>';
    return h + '</div>';
  }

  function panel() {
    var c = counts();
    var todo = ITEMS.filter(function (i) { return !isShared(i); });
    var shared = ITEMS.filter(isShared);
    var h = '<div class="dpanel"><div class="dtitle">Launch to production</div>';
    h += '<div class="dsub">' + c.total + ' items</div>';
    h += '<div class="dbar" role="img" aria-label="' + c.shared + ' of ' + c.total + ' shared"><i class="g" style="width:' + (100 * c.done / c.total) + '%"></i><i class="o" style="width:' + (100 * (c.shared - c.done) / c.total) + '%"></i></div>';
    h += '<div class="dcount"><span><b>' + c.todo + '</b> to do</span><span><b>' + c.shared + '</b> of ' + c.total + ' shared</span></div>';
    if (todo.length) h += todo.map(row).join('');
    else h += '<div class="dall"><span class="dmark ok">' + ICON.check + '</span><div><b>All shared.</b><br>Claude has everything it asked for.</div></div>';
    if (c.unread) {
      h += '<div class="dsend"><span>' + c.unread + ' not read yet</span><button type="button" class="btn btn-primary btn-small" data-act="send" data-key="send">' + ICON.arrow + 'Send now</button></div>';
    }
    if (shared.length) h += '<div class="dsection"><div class="dsh">Shared with Claude <span class="count">' + shared.length + '</span></div>' + shared.map(sharedRow).join('') + '</div>';
    h += '<div class="dreset"><button type="button" class="btn btn-ghost btn-small" data-act="reset" data-key="reset">Start over</button></div>';
    return h + '</div>';
  }

  // ----- what Claude sees -----
  function claudeView() {
    var lines = ITEMS.map(function (it) {
      var s = st(it.id);
      if (!s.shared) return '<div class="cl wait"><span>' + it.id + '</span> waiting</div>';
      var what = it.kind === 'question' ? 'answered: ' + esc(s.answer) : (s.as === 'done' ? 'done' : 'not done');
      var note = s.note.trim() ? '<div class="cn">note: “' + esc(s.note.trim().slice(0, 140)) + '”</div>' : '';
      return '<div class="cl got"><span>' + it.id + '</span> ' + what + (s.read ? '' : ' <em>(not read yet)</em>') + note + '</div>';
    }).join('');
    var h = '<div class="dclaude"><div class="dtitle small">What Claude sees</div>';
    h += '<p class="dcap">This is what <code>checklist_read</code> returns. Unshared items show as waiting, even if you ticked them or typed a note.</p>';
    h += '<div class="cview">' + lines + '</div>';
    state.replies.forEach(function (r) { h += '<div class="creply"><b>Claude:</b> ' + esc(r) + '</div>'; });
    return h + '</div>';
  }

  // The pane is redrawn on every action, so what screen readers hear comes from one element that stays put.
  var statusEl = document.getElementById('demo-status');
  function say(msg) {
    if (!statusEl) return;
    statusEl.textContent = '';
    setTimeout(function () { statusEl.textContent = msg; }, 50);
  }

  function render() {
    root.innerHTML = panel() + claudeView();
    if (focusKey) {
      var el = root.querySelector('[data-key="' + focusKey + '"]');
      if (el && !el.disabled) el.focus();
    }
    focusKey = null;
  }

  function reply() {
    var read = ITEMS.filter(function (i) { return isShared(i) && !st(i.id).read; });
    read.forEach(function (i) { st(i.id).read = true; });
    var bits = read.map(function (i) {
      var s = st(i.id);
      if (i.kind === 'question') return i.id + ' (' + s.answer + ')';
      return i.id + (s.as === 'done' ? ' (done)' : ' (not done)');
    });
    var left = ITEMS.filter(function (i) { return !isShared(i); }).length;
    state.replies.push('Got ' + bits.join(', ') + '. ' + (left ? 'I’ll carry on. ' + left + ' still waiting on you.' : 'That’s everything, thank you.'));
  }

  root.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (!t) return;
    var act = t.getAttribute('data-act'), id = t.getAttribute('data-id');
    if (act === 'open') { state.open = state.open === id ? '' : id; focusKey = t.getAttribute('data-key'); render(); }
    else if (act === 'share') {
      var s = st(id); s.shared = true; s.as = t.getAttribute('data-as'); s.read = false;
      if (find(id).kind === 'question') s.as = 'done';
      state.open = current() ? current().id : '';
      var next = current(); focusKey = next ? 'open-' + next.id : 'send';
      say(id + (find(id).kind === 'question' ? ' answered' : ' shared as ' + (s.as === 'done' ? 'done' : 'not done')) + '. Claude can see it now, and has not read it yet.');
      render();
    }
    else if (act === 'takeback') { var b = st(id); b.shared = false; b.read = false; state.open = id; focusKey = 'open-' + id; say(id + ' taken back. Claude sees it as waiting.'); render(); }
    else if (act === 'send') { reply(); focusKey = 'reset'; say(state.replies[state.replies.length - 1]); render(); }
    else if (act === 'reset') { reset(); focusKey = 'open-t1'; say('Demo reset. Claude sees everything as waiting.'); render(); }
  });
  root.addEventListener('change', function (e) {
    var t = e.target, act = t.getAttribute('data-act'), id = t.getAttribute('data-id');
    if (act === 'tick') { st(id).ticked = t.checked; focusKey = t.getAttribute('data-key'); render(); }
    else if (act === 'pick') { st(id).answer = t.value; focusKey = t.getAttribute('data-key'); render(); }
  });
  root.addEventListener('input', function (e) {
    var t = e.target;
    if (t.getAttribute('data-act') === 'note') st(t.getAttribute('data-id')).note = t.value;
  });

  section.hidden = false;
  render();
})();
