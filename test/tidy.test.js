const __ROOT = require('path').resolve(__dirname, '..');
// Checklists with nothing left to do are put away: hidden after a few quiet days, closed a week later.
// First the store on its own (moving the clock), then the real extension in a fake window.
const { fork, spawn } = require('child_process');
const path = require('path'), fs = require('fs'), os = require('os');
const EXT = __ROOT;
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'cbtidy-'));
process.env.CHECKLIST_BRIDGE_HOME = HOME;
process.env.CLAUDE_CONFIG_DIR = path.join(HOME, 'claude');
process.env.HOME = process.env.USERPROFILE = HOME;
const { ChecklistStore, TIDY_HIDE_MS, TIDY_CLOSE_MS } = require(EXT + '/dist/model.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const DAY = 24 * 3600_000;

/* ---------------- the store ---------------- */
{
  const s = new ChecklistStore();
  const list = (sid, title) => (s.handleTool(sid, {}, 'checklist_add_tasks', { title, tasks: ['Do it'] }), s.forSession(sid));
  // Finished: shared, and Claude has read it.
  const done = list('a', 'Done');
  s.setDraft(done.id, 't1', { done: true }); s.share(done.id, 't1'); s.handleTool('a', {}, 'checklist_read', {});
  // Still waiting on the user, in three ways.
  const todo = list('b', 'To do');
  const unread = list('c', 'Not read'); s.setDraft(unread.id, 't1', { done: true }); s.share(unread.id, 't1');
  const asked = list('d', 'Asked'); s.setDraft(asked.id, 't1', { done: true }); s.share(asked.id, 't1');
  s.handleTool('d', {}, 'checklist_ask', { questions: [{ question: 'Which?', options: ['A', 'B'] }] }); s.handleTool('d', {}, 'checklist_read', {});
  // Finished, and hidden by the user already.
  const userHid = list('e', 'Hidden by me');
  s.setDraft(userHid.id, 't1', { done: true }); s.share(userHid.id, 't1'); s.handleTool('e', {}, 'checklist_read', {}); s.setHidden(userHid.id, true);
  const now = Date.now();

  const H = TIDY_HIDE_MS;
  let r = s.tidy(H, now + H - DAY);
  check(!r.hidden.length && !r.closed.length && !done.hidden, 'nothing is put away before the week is up');
  r = s.tidy(H, now + H + 1000);
  check(r.hidden.map((c) => c.title).join() === 'Done' && done.hidden && done.tidy?.hiddenAt === now + H + 1000, `a finished checklist is hidden after a quiet week: ${r.hidden.map((c) => c.title)}`);
  check(!todo.hidden && !unread.hidden && !asked.hidden, 'not one with a task to share, a share Claude has not read, or a question to answer');
  check(!r.hidden.includes(userHid) && userHid.tidy, 'one you hid yourself is not hidden again, but its week starts');
  r = s.tidy(H, now + H + 1000 + TIDY_CLOSE_MS - DAY);
  check(!r.closed.length && !done.closed, 'it is not closed before the week is up');
  r = s.tidy(H, now + H + 1000 + TIDY_CLOSE_MS);
  check(r.closed.map((c) => c.title).sort().join() === 'Done,Hidden by me' && done.closed, `a week later, still untouched, it is closed: ${r.closed.map((c) => c.title)}`);
  check(!todo.closed && !unread.closed && !asked.closed, 'the ones still waiting on the user stay');

  // Opened again by the user: left alone until something new happens.
  const kept = list('f', 'Kept');
  s.setDraft(kept.id, 't1', { done: true }); s.share(kept.id, 't1'); s.handleTool('f', {}, 'checklist_read', {});
  s.tidy(H, now + H + DAY);
  check(kept.hidden, 'another finished checklist is hidden');
  s.setHidden(kept.id, false);
  s.tidy(H, now + H + 2 * DAY);
  check(!kept.hidden && kept.tidy?.kept, 'opened again, it is not hidden again');
  r = s.tidy(H, now + 60 * DAY);
  check(!kept.hidden && !kept.closed && !r.closed.includes(kept), 'nor closed, however long it stays quiet');

  // Something new happens after it was hidden: the wait starts again.
  const back = list('g', 'Back');
  s.setDraft(back.id, 't1', { done: true }); s.share(back.id, 't1'); s.handleTool('g', {}, 'checklist_read', {});
  s.tidy(H, now + H + DAY);
  check(back.hidden, 'a third finished checklist is hidden');
  back.tasks[0].seenAt = back.tidy.hiddenAt + 6 * DAY; // Claude read it again, six days after it was hidden
  s.tidy(H, now + H + DAY + TIDY_CLOSE_MS);
  check(!back.closed && !back.tidy, 'something new since it was hidden: not closed, and the wait starts again');

  // Off, away, and the example are left alone.
  const s2 = new ChecklistStore();
  s2.handleTool('x', {}, 'checklist_add_tasks', { title: 'X', tasks: ['Do it'] });
  const x = s2.forSession('x'); s2.setDraft(x.id, 't1', { done: true }); s2.share(x.id, 't1'); s2.handleTool('x', {}, 'checklist_read', {});
  s2.tidy(0, now + 100 * DAY);
  check(!x.hidden, 'with no wait given, nothing is put away');
  s2.setAway(x.id, 3600_000, '6:00 PM');
  s2.tidy(1000, Date.now() + 2000); // quiet long enough, but within the away
  check(!x.hidden, 'nor while the user is away');
}

/* ---------------- the real extension ---------------- */
const waiters = [];
let windowId;
const W = fork(path.join(__dirname, 'harness', 'fakewin.js'), ['unilytic', '/work/unilytic', EXT, path.join(HOME, 'st'), '1'], {
  // Two seconds stand in for the week, and the window looks every 300 ms.
  env: { ...process.env, CHECKLIST_BRIDGE_TIDY_IDLE_MS: '2000', CHECKLIST_BRIDGE_TIDY_TICK_MS: '300' },
});
W.on('message', (m) => {
  if (m.windowId) windowId = m.windowId;
  if (process.env.VERBOSE && m.log) console.log('   ' + m.log);
  const i = waiters.findIndex((x) => x.k in m);
  if (i >= 0) waiters.splice(i, 1)[0].r(m);
});
const wwait = (k) => new Promise((r) => waiters.push({ k, r }));
const panels = async () => (W.send({ cmd: 'panels' }), (await wwait('panels')).panels);
const user = async (title, msg) => (W.send({ cmd: 'user', title, msg }), wwait('done'));

function chat(label) {
  const p = spawn(process.execPath, [path.join(__dirname, 'harness', 'fakeclaude.js'), path.join(HOME, 'connector', 'connector.js')], {
    env: { ...process.env, CHECKLIST_BRIDGE_SESSION: label, CLAUDE_PROJECT_DIR: '/work/unilytic', CHECKLIST_BRIDGE_WINDOW: windowId },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let buf = '', id = 0; const wait = {};
  p.stdout.on('data', (d) => {
    buf += d; let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1);
      if (m.id !== undefined && wait[m.id]) wait[m.id](m);
    }
  });
  const rpc = (method, params) => new Promise((r) => { const n = ++id; wait[n] = r; p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: n, method, params }) + '\n'); });
  const tool = async (name, args) => (await rpc('tools/call', { name, arguments: args })).result;
  return { rpc, tool, kill: () => p.kill() };
}

(async () => {
  await wwait('ready');
  const A = chat('A'), B = chat('B');
  for (const c of [A, B]) await c.rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'claude-code', version: 'x' } });
  await A.tool('checklist_add_tasks', { title: 'Keys', tasks: ['Create the key'] });
  await B.tool('checklist_add_tasks', { title: 'Deploy', tasks: ['Push to main'] });
  await sleep(300);
  await user('Keys', { type: 'share', taskId: 't1', done: true, note: '' });
  await A.tool('checklist_read', {});
  check((await panels()).length === 2, 'both checklists are open');
  await sleep(3500);
  const open = (await panels()).map((p) => p.title);
  check(open.join() === 'Deploy', `the finished one's tab closes once it has been quiet long enough; the other stays: ${open}`);

  [A, B].forEach((c) => c.kill());
  W.send({ cmd: 'quit' });
  await new Promise((r) => W.on('exit', r));
  fs.rmSync(HOME, { recursive: true, force: true });
  console.log(failed ? `${failed} FAILED` : 'all passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.log('FAIL ' + e.stack);
  W.kill();
  process.exit(1);
});
