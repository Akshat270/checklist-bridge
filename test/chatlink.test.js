const __ROOT = require('path').resolve(__dirname, '..');
// A chat keeps its checklist when it is resumed (new process, same Claude Code chat id), and the window says
// whether each checklist's chat is connected.
const { fork, spawn } = require('child_process');
const path = require('path'), fs = require('fs'), os = require('os');
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'cbchat-')); process.env.CHECKLIST_BRIDGE_HOME = HOME;
process.env.HOME = process.env.USERPROFILE = HOME; process.env.CLAUDE_CONFIG_DIR = path.join(HOME, 'claude');
const ST = path.join(HOME, 'st'); const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0; const check = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const onDisk = () => { const d = path.join(ST, 'checklists'); return (fs.existsSync(d) ? fs.readdirSync(d) : []).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'))); };

function win(env = {}) {
  const W = fork(path.join(__dirname, 'harness', 'fakewin.js'), ['proj', '/work/proj', __ROOT, ST, '1'], { env: { ...process.env, ...env } });
  const waiters = [];
  W.on('message', (m) => { if (m.windowId) W.id = m.windowId; const i = waiters.findIndex((x) => x.k in m); if (i >= 0) waiters.splice(i, 1)[0].r(m); });
  W.wait = (k) => new Promise((r) => waiters.push({ k, r }));
  W.panels = async () => (W.send({ cmd: 'panels' }), (await W.wait('panels')).panels);
  W.exited = new Promise((r) => W.on('exit', r));
  return W;
}
// A chat: a fake `claude` process running the real connector. `env` says which Claude Code chat it is.
function chat(winId, env) {
  const p = spawn(process.execPath, [path.join(__dirname, 'harness', 'fakeclaude.js'), path.join(HOME, 'connector', 'connector.js')], { env: { ...process.env, CHECKLIST_BRIDGE_WINDOW: winId }, stdio: ['pipe', 'pipe', 'pipe'] });
  // Claude Code's record of this running chat, named by the process id (the connector's parent).
  fs.mkdirSync(path.join(process.env.CLAUDE_CONFIG_DIR, 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(process.env.CLAUDE_CONFIG_DIR, 'sessions', `${p.pid}.json`), JSON.stringify({ pid: p.pid, sessionId: env.CLAUDE_CODE_SESSION_ID, name: env.name }));
  let n = 1, buf = ''; const waiting = new Map();
  p.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); try { const m = JSON.parse(l); waiting.get(m.id)?.(m); } catch {} } });
  const rpc = (method, params) => new Promise((r) => { const id = ++n; waiting.set(id, r); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
  p.rpc = rpc; p.add = (title, tasks) => rpc('tools/call', { name: 'checklist_add_tasks', arguments: { title, tasks } });
  return rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'c', version: '1' } }).then(() => p);
}

(async () => {
  fs.rmSync(ST, { recursive: true, force: true });
  const W = win({ CB_PICK_FIRST: '1' }); await W.wait('ready');

  // Chat A starts, adds tasks, and goes away with its window (its process ends).
  let a = await chat(W.id, { CLAUDE_CODE_SESSION_ID: 'chat-A', name: 'Alpha chat' });
  await a.add('Alpha', ['One', 'Two']); await sleep(300);
  check(onDisk().length === 1 && onDisk()[0].chatId === 'chat-A', 'a checklist remembers its Claude Code chat id');
  const first = onDisk()[0];
  let ps = await W.panels();
  check(ps[0]?.chat?.live === true, 'the panel says the chat is connected while it runs');
  check(ps[0]?.chat?.name === 'Alpha chat', "the panel shows the chat's name");
  a.kill(); await sleep(1500); await sleep(6500);
  ps = await W.panels();
  check(ps[0]?.chat?.live === false, 'the panel says no chat is connected once it has gone');

  // The chat is resumed: a new process (new pid), the same chat id. It gets its checklist back, not a second one.
  a = await chat(W.id, { CLAUDE_CODE_SESSION_ID: 'chat-A' });
  await a.add('Alpha', ['Three']); await sleep(300);
  const lists = onDisk();
  check(lists.length === 1 && lists[0].id === first.id, 'a resumed chat gets its own checklist back (no second one)');
  check(lists[0].tasks.length === 3, 'the resumed chat adds to the same checklist');
  ps = await W.panels();
  check(ps.length === 1 && ps[0].chat?.live === true, 'the panel shows the resumed chat as connected');

  // Another chat is a different checklist.
  const b = await chat(W.id, { CLAUDE_CODE_SESSION_ID: 'chat-B' });
  await b.add('Beta', ['X']); await sleep(300);
  check(onDisk().length === 2, 'a different chat has its own checklist');

  // A checklist whose chat is gone can be given to a running chat that has none.
  const c = await chat(W.id, { CLAUDE_CODE_SESSION_ID: 'chat-C' });
  await c.rpc('tools/list', {}); await sleep(1500);
  b.kill(); await sleep(1500); await sleep(6500);
  const beta = onDisk().find((x) => x.title === 'Beta');
  W.send({ cmd: 'command', name: 'checklistBridge.reconnectChat', args: [beta.id] }); await W.wait('done'); await sleep(500);
  check(onDisk().find((x) => x.title === 'Beta')?.chatId === 'chat-C', 'a checklist can be connected to another running chat by hand');

  a.kill(); c.kill();
  W.send({ cmd: 'quit' }); await W.exited;
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('FAIL ' + e.stack); process.exit(1); });
