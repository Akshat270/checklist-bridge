const __ROOT = require('path').resolve(__dirname, '..');
// What sits on top of the chat naming in chats.test.js: a chat found when something sits between Claude Code and the
// connector (as on Windows), a checklist handed to another chat by hand, and chats known again after a window reload.
const { fork, spawn } = require('child_process');
const path = require('path'), fs = require('fs'), os = require('os');
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'cblink-'));
const CLAUDE = path.join(HOME, 'claude');
process.env.CHECKLIST_BRIDGE_HOME = HOME;
process.env.CLAUDE_CONFIG_DIR = CLAUDE;
process.env.HOME = process.env.USERPROFILE = HOME;
process.env.CHECKLIST_BRIDGE_TEST = '1';
process.env.CHECKLIST_BRIDGE_PRUNE_TICK_MS = '500';
process.env.CB_PICK_FIRST = '1'; // the fake window picks the first chat offered
const { ChecklistStore, tidyText } = require(path.join(__ROOT, 'dist', 'model.js'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };

/* ---------------- the store on its own ---------------- */
{
  const add = (st, sid, title) => st.handleTool(sid, { cwd: '/work/proj' }, 'checklist_add_tasks', { title, tasks: ['One'] });
  const byTitle = (st, t) => st.all().find((c) => c.title === t);
  check(tidyText('  my chat\nforged line') === 'my chat' && tidyText('a‮b\u0007c') === 'abc' && tidyText('x'.repeat(500)).length === 120 && tidyText('\n') === undefined && tidyText(5) === undefined, 'names from outside are cut to one clean line');

  let st = new ChecklistStore(); add(st, 'S1', 'Old'); add(st, 'S2', 'Fresh'); byTitle(st, 'Fresh').tasks = [];
  st.connectTo(byTitle(st, 'Old').id, 'S2', { pid: 7, name: 'The chat' });
  check(st.all().length === 1 && st.all()[0].title === 'Old' && st.all()[0].sessionId === 'S2' && st.all()[0].chat?.name === 'The chat', 'connecting a checklist to a chat that only has an empty one closes the empty one');

  st = new ChecklistStore(); add(st, 'S1', 'Old'); add(st, 'S2', 'Busy');
  st.connectTo(byTitle(st, 'Old').id, 'S2');
  check(st.all().length === 2 && byTitle(st, 'Old').sessionId === 'S2' && byTitle(st, 'Busy').sessionId.startsWith('S2#left') && !byTitle(st, 'Busy').chat, 'one with something in it is set aside, not lost');

  st = new ChecklistStore(); add(st, 'S1', 'Old'); st.lockedNote = 'with the mod';
  const before = JSON.stringify(st.all());
  st.connectTo(st.all()[0].id, 'S9');
  check(JSON.stringify(st.all()) === before, 'checklists the mod has are not changed');
}

/* ---------------- the real extension ---------------- */
const slug = (cwd) => path.resolve(cwd).replace(/[^a-zA-Z0-9]/g, '-');
function record(pid, session, cwd) {
  fs.mkdirSync(path.join(CLAUDE, 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(CLAUDE, 'sessions', `${pid}.json`), JSON.stringify({ pid, sessionId: session, cwd: path.resolve(cwd), startedAt: Date.now(), procStart: `start-${pid}`, name: 'app-1a', nameSource: 'derived' }));
}
function title(session, cwd, t) {
  const f = path.join(CLAUDE, 'projects', slug(cwd), `${session}.jsonl`);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify({ type: 'ai-title', aiTitle: t, sessionId: session }) + '\n');
}
const ST = path.join(HOME, 'st');
let W, windowId;
const waiters = [];
function startWindow() {
  W = fork(path.join(__dirname, 'harness', 'fakewin.js'), ['unilytic', '/work/unilytic', __ROOT, ST, '1'], { env: process.env });
  W.on('message', (m) => {
    if (m.windowId) windowId = m.windowId;
    if (process.env.VERBOSE && m.log) console.log('   ' + m.log);
    const i = waiters.findIndex((x) => x.k in m);
    if (i >= 0) waiters.splice(i, 1)[0].r(m);
  });
}
const wwait = (k) => new Promise((r) => waiters.push({ k, r }));
const panels = async () => (W.send({ cmd: 'panels' }), (await wwait('panels')).panels);
const until = async (fn, ms = 12000) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v || Date.now() > end) return v; await sleep(150); } };
const onDisk = () => { const d = path.join(ST, 'checklists'); return (fs.existsSync(d) ? fs.readdirSync(d) : []).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'))); };

// A fake Claude Code chat. `wrapped`: a shell or .cmd shim sits between Claude Code and the connector (the stand-in is
// then called `claude`, so the connector can find it by name).
function chat(wrapped = false) {
  const p = spawn(process.execPath, [path.join(__dirname, 'harness', wrapped ? 'claude.js' : 'fakeclaude.js'), path.join(HOME, 'connector', 'connector.js')], {
    env: { ...process.env, CLAUDE_PROJECT_DIR: '/work/unilytic', CHECKLIST_BRIDGE_WINDOW: windowId, ...(wrapped ? { FAKE_CLAUDE_WRAP: '1' } : {}) },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let buf = '', id = 0; const wait = {};
  p.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); if (m.id !== undefined && wait[m.id]) wait[m.id](m); } });
  const rpc = (method, params) => new Promise((r) => { const n = ++id; wait[n] = r; p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: n, method, params }) + '\n'); });
  const tool = async (name, args) => (await rpc('tools/call', { name, arguments: args })).result.content.map((c) => c.text).join('\n');
  const init = () => rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'claude-code', version: 'x' } });
  return { pid: p.pid, rpc, tool, init, exited: new Promise((r) => p.on('exit', r)), kill: () => p.kill() };
}

(async () => {
  startWindow(); await wwait('ready');

  // Something sits between Claude Code and the connector: Claude Code's record is under Claude Code's own process.
  const G = chat(true);
  const SG = 'aaaaaaaa-2222-4333-8444-555555555555';
  record(G.pid, SG, '/work/unilytic'); title(SG, '/work/unilytic', 'Wrapped chat');
  await G.init(); await sleep(800);
  await G.tool('checklist_add_tasks', { title: 'Golf', tasks: ['G'] });
  const golf = await until(async () => (await panels()).find((p) => p.title === 'Golf · Wrapped chat'));
  check(!!golf && golf.chat.ended === false, `a chat behind a wrapper process is still found and named: ${(await panels()).map((p) => p.title).join(' | ')}`);

  // A chat ends. A new chat that Claude Code gave no record for (an older version) has no way to get its checklist back.
  const A = chat();
  const SA = 'bbbbbbbb-2222-4333-8444-555555555555';
  record(A.pid, SA, '/work/unilytic'); title(SA, '/work/unilytic', 'Alpha chat');
  await A.init(); await A.tool('checklist_add_tasks', { title: 'Alpha', tasks: ['A1'] });
  check(!!(await until(async () => (await panels()).find((p) => p.title === 'Alpha · Alpha chat'))), 'a second chat has its named checklist');
  fs.rmSync(path.join(CLAUDE, 'sessions', `${A.pid}.json`)); A.kill(); await A.exited;
  check(!!(await until(async () => (await panels()).find((p) => p.title === 'Alpha · Alpha chat' && p.chat?.ended))), 'its checklist says its chat ended');

  const N = chat();
  await N.init();
  const picked = async (listTitle) => {
    const id = onDisk().find((c) => c.title === listTitle).id;
    W.send({ cmd: 'command', name: 'checklistBridge.reconnectChat', args: [id] }); await wwait('done');
  };
  // The window knows N from its hello, before N has made a checklist. It is offered; G (with a checklist) is not.
  let ok = false;
  for (let i = 0; i < 20 && !ok; i++) { await picked('Alpha'); await sleep(300); ok = (await panels()).some((p) => p.title.startsWith('Alpha') && p.chat && !p.chat.ended); }
  check(ok, 'Connect to a chat gives the checklist to a running chat that has none, and it is no longer called ended');
  const read = await N.tool('checklist_read', {});
  check(/Alpha/.test(read) && /A1/.test(read), 'and that chat reads it');
  check(onDisk().find((c) => c.title === 'Golf').sessionId !== onDisk().find((c) => c.title === 'Alpha').sessionId, 'a chat that already has a checklist was not offered');

  // The window reloads while chats keep running. They are known again within seconds, not only at their next call.
  const M = chat(); await M.init(); // M has no checklist and says nothing more
  N.kill(); await N.exited;
  W.send({ cmd: 'quit' }); await new Promise((r) => W.on('exit', r));
  startWindow(); await wwait('ready');
  check(!!(await until(async () => (await panels()).find((p) => p.title.startsWith('Alpha') && p.chat?.ended))), 'after a reload the checklist of an ended chat says so');
  ok = false;
  for (let i = 0; i < 40 && !ok; i++) { await picked('Alpha'); await sleep(500); ok = (await panels()).some((p) => p.title.startsWith('Alpha') && p.chat && !p.chat.ended); }
  check(ok, 'a chat still running after a window reload is known again on its own');

  G.kill(); M.kill();
  W.send({ cmd: 'quit' }); await new Promise((r) => W.on('exit', r));
  try { fs.rmSync(HOME, { recursive: true, force: true }); } catch {} // Windows may still hold a file for a moment
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('FAIL ' + e.stack); W?.kill(); process.exit(1); });
