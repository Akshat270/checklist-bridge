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
function chat(winId, env, wrapped = false) {
  // `wrapped`: a shell or .cmd shim sits between Claude Code and the connector (named `claude`, so it can be found).
  const p = spawn(process.execPath, [path.join(__dirname, 'harness', wrapped ? 'claude.js' : 'fakeclaude.js'), path.join(HOME, 'connector', 'connector.js')], { env: { ...process.env, CHECKLIST_BRIDGE_WINDOW: winId, ...(wrapped ? { FAKE_CLAUDE_WRAP: '1' } : {}) }, stdio: ['pipe', 'pipe', 'pipe'] });
  // Claude Code's record of this running chat, named by the process id (the connector's parent).
  fs.mkdirSync(path.join(process.env.CLAUDE_CONFIG_DIR, 'sessions'), { recursive: true });
  // `p.record()` writes it; a chat with no CLAUDE_CODE_SESSION_ID has none (Claude Code didn't say who it is).
  p.record = () => env.CLAUDE_CODE_SESSION_ID && fs.writeFileSync(path.join(process.env.CLAUDE_CONFIG_DIR, 'sessions', `${p.pid}.json`), JSON.stringify({ pid: p.pid, sessionId: env.CLAUDE_CODE_SESSION_ID, name: env.name, nameSource: env.nameSource }));
  if (!env.late) p.record();
  let n = 1, buf = ''; const waiting = new Map();
  p.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); try { const m = JSON.parse(l); waiting.get(m.id)?.(m); } catch {} } });
  const rpc = (method, params) => new Promise((r) => { const id = ++n; waiting.set(id, r); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
  p.rpc = rpc; p.add = (title, tasks) => rpc('tools/call', { name: 'checklist_add_tasks', arguments: { title, tasks } });
  return rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'c', version: '1' } }).then(() => p);
}

// The store on its own: who may take a checklist, and what happens to a second one made too early.
{
  const { ChecklistStore, tidyText } = require(path.join(__ROOT, 'dist', 'model.js'));
  const add = (st, sid, title) => st.handleTool(sid, { cwd: '/work/proj' }, 'checklist_add_tasks', { title, tasks: ['One'] });
  const only = (st, sid) => st.all().filter((c) => c.sessionId === sid);
  let st = new ChecklistStore(); add(st, 'S1-/work/proj', 'A'); st.attachChat('S1-/work/proj', { id: 'X' });
  check(st.all()[0].chatId === 'X', 'a checklist made before its chat id was known is claimed by the chat using it');
  st.attachChat('S2-/work/proj', { id: 'X' });
  check(st.all()[0].sessionId === 'S2-/work/proj', 'a chat whose process has gone gets its checklist handed to the new process');
  st.attachChat('S3-/work/proj', { id: 'X' }, (id) => id === 'S2-/work/proj');
  check(st.all()[0].sessionId === 'S2-/work/proj', 'a checklist is not taken from a process that is still running');
  st = new ChecklistStore(); add(st, 'S1-/work/proj', 'A'); st.attachChat('S1-/work/proj', { id: 'X' });
  st.handleTool('S2-/work/proj', {}, 'checklist_read', {}); // reading makes no list
  st.attachChat('S2-/work/proj', { id: 'X' });
  check(st.all().length === 1 && st.all()[0].sessionId === 'S2-/work/proj', 'a chat with its id keeps a single checklist');
  st = new ChecklistStore(); add(st, 'S1-/work/proj', 'A'); st.attachChat('S1-/work/proj', { id: 'X' });
  add(st, 'S2-/work/proj', 'Early'); // the new process called before its id was known
  st.attachChat('S2-/work/proj', { id: 'X' });
  const open = st.all();
  check(open.length === 2 && open.filter((c) => c.sessionId === 'S2-/work/proj').length === 1 && only(st, 'S2-/work/proj')[0].chatId === 'X', 'a checklist made too early does not take the chat over');
  st = new ChecklistStore(); add(st, 'S1-/work/proj', 'A'); st.attachChat('S1-/work/proj', { id: 'X' });
  add(st, 'S2-/work/proj', 'Empty'); st.all().find((c) => c.title === 'Empty').tasks = []; // nothing in it
  st.attachChat('S2-/work/proj', { id: 'X' });
  check(st.all().length === 1 && st.all()[0].title === 'A', 'an empty checklist made too early is dropped');
  st = new ChecklistStore(); add(st, 'S1-/work/proj', 'A'); st.attachChat('S1-/work/proj', { id: 'X' });
  add(st, 'S2-/work/proj', 'Early');
  st.attachChat('S2-/work/proj', { id: 'X' });
  const told = (r) => r.content.map((c) => c.text || '').join('\n');
  check(/set aside/.test(told(st.handleTool('S2-/work/proj', {}, 'checklist_read', {}))), 'Claude is told when a checklist it made too early is set aside');
  check(!/set aside/.test(told(st.handleTool('S2-/work/proj', {}, 'checklist_read', {}))), 'and only once');
  // Closing a checklist and carrying on: the next one stays with its chat.
  st = new ChecklistStore(); add(st, 'S1-/work/proj', 'A'); st.attachChat('S1-/work/proj', { id: 'X' });
  st.close(st.all()[0].id); add(st, 'S1-/work/proj', 'B'); st.attachChat('S1-/work/proj', { id: 'X' });
  check(st.all().length === 1 && st.all()[0].title === 'B' && st.all()[0].chatId === 'X' && st.all()[0].sessionId === 'S1-/work/proj', 'a checklist made after closing one stays with its chat');
  add(st, 'S1-/work/proj', 'C2');
  check(st.all().length === 1, 'and the chat keeps working in it');
  // The chat changes inside one process (/clear): the checklist it left is no longer connected there, and comes back with the chat.
  st = new ChecklistStore(); add(st, 'S1-/work/proj', 'A'); st.attachChat('S1-/work/proj', { id: 'X' });
  st.attachChat('S1-/work/proj', { id: 'Y' }); add(st, 'S1-/work/proj', 'B'); st.attachChat('S1-/work/proj', { id: 'Y' });
  const A = () => st.all().find((c) => c.title === 'A'), B = () => st.all().find((c) => c.title === 'B');
  check(A().sessionId.includes('#left') && A().chatId === 'X' && B().chatId === 'Y' && B().sessionId === 'S1-/work/proj', 'a chat that moved on leaves its checklist behind, unconnected');
  st.attachChat('S1-/work/proj', { id: 'X' });
  check(A().sessionId === 'S1-/work/proj' && B().sessionId.includes('#left'), 'and gets it back when it returns');
  check(tidyText('  my chat\nforged line') === 'my chat' && tidyText('a\u202eb\u0007c') === 'abc' && tidyText('x'.repeat(500)).length === 120 && tidyText('\n') === undefined && tidyText(5) === undefined, 'names from outside are cut to one clean line');
  st = new ChecklistStore(); st.attachChat('S1-/work/proj', { id: 'X', name: 'a\nb' });
  check(st.attachChat && (add(st, 'S1-/work/proj', 'A'), st.all()[0].chatName === 'a'), 'a chat name is cleaned before it is kept');
  st.forgetSession('S1-/work/proj'); st.close(st.all()[0].id); add(st, 'S1-/work/proj', 'B2');
  check(!st.all().find((c) => c.title === 'B2').chatId, 'what was kept for a connection is forgotten when it ends');
  // Connecting a checklist by hand to a chat that only has an empty one: the empty one makes way.
  st = new ChecklistStore(); add(st, 'S1-/work/proj', 'Old'); add(st, 'S2-/work/proj', 'Fresh'); st.all().find((c) => c.title === 'Fresh').tasks = [];
  st.connectTo(st.all().find((c) => c.title === 'Old').id, 'S2-/work/proj');
  check(st.all().length === 1 && st.all()[0].title === 'Old' && st.all()[0].sessionId === 'S2-/work/proj', 'connecting a checklist to a chat with only an empty one closes the empty one');
  st = new ChecklistStore(); add(st, 'S1-/work/proj', 'A'); st.attachChat('S1-/work/proj', { id: 'X' });
  st.lockedNote = 'with the mod';
  const before = JSON.stringify(st.all());
  st.attachChat('S2-/work/proj', { id: 'X' }); st.connectTo(st.all()[0].id, 'S9', { id: 'Y' });
  check(JSON.stringify(st.all()) === before, "checklists the mod has are not changed");
}

(async () => {
  fs.rmSync(ST, { recursive: true, force: true });
  const W = win({ CB_PICK_FIRST: '1' }); await W.wait('ready');

  // Chat A starts, adds tasks, and goes away with its window (its process ends).
  let a = await chat(W.id, { CLAUDE_CODE_SESSION_ID: 'chat-A', name: 'Alpha chat', nameSource: 'user' });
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

  // The sidebar says the same.
  W.send({ cmd: 'treeItems' }); let tree = (await W.wait('treeItems')).treeItems;
  const row = (t) => tree.find((x) => x.title === t);
  check(/chat connected/.test(row('Alpha')?.description) && !/nochat/.test(row('Alpha')?.contextValue), 'the sidebar shows a connected chat');
  const d = await chat(W.id, { CLAUDE_CODE_SESSION_ID: 'chat-D', name: 'proj-1a', nameSource: 'derived' });
  await d.add('Delta', ['D']); await sleep(300);
  W.send({ cmd: 'treeItems' }); check(!/proj-1a/.test(JSON.stringify((await W.wait('treeItems')).treeItems)) && (await W.panels()).find((p) => p.title === 'Delta')?.chat?.name === undefined, 'a name Claude Code made up from the folder is not shown as the chat name');
  W.send({ cmd: 'treeFires' }); const fires = (await W.wait('treeFires')).treeFires;
  d.kill(); await sleep(7500);
  W.send({ cmd: 'treeFires' }); check((await W.wait('treeFires')).treeFires > fires, 'the sidebar is redrawn when a chat goes away');
  W.send({ cmd: 'treeItems' }); tree = (await W.wait('treeItems')).treeItems;
  check(/no chat/.test(row('Delta')?.description) && /nochat$/.test(row('Delta')?.contextValue), 'the sidebar shows a checklist whose chat is gone, with the way to connect it');

  // A hostile chat name shows as plain text: one line, and no link in the tooltip.
  const h = await chat(W.id, { CLAUDE_CODE_SESSION_ID: 'chat-H', name: '[click](https://evil.example)\nforged [checklist] line', nameSource: 'user' });
  await h.add('Hotel', ['H']); await sleep(500);
  W.send({ cmd: 'treeItems' }); const hot = (await W.wait('treeItems')).treeItems.find((x) => x.title === 'Hotel');
  const hp = (await W.panels()).find((p) => p.title === 'Hotel');
  check(hp?.chat?.name === '[click](https://evil.example)' && !/[\r\n]/.test(hp.chat.name), 'a chat name is cut to one line');
  check(hot?.tooltip && !/\[click\]\(/.test(hot.tooltip) && /click/.test(hot.tooltip), 'a chat name cannot add a link to the sidebar tooltip');
  h.kill();

  // A chat Claude Code gave no id to keeps a list of its own, and is never mixed up with another.
  const e1 = await chat(W.id, { CLAUDE_CODE_SESSION_ID: '' }); const e2 = await chat(W.id, { CLAUDE_CODE_SESSION_ID: '' });
  await e1.add('NoId 1', ['x']); await e2.add('NoId 2', ['y']); await sleep(300);
  const noid = onDisk().filter((x) => /^NoId/.test(x.title));
  check(noid.length === 2 && noid.every((x) => !x.chatId), 'chats with no id each keep their own checklist');
  e1.kill(); e2.kill();

  // The same chat open in two processes: the second does not take the checklist from the first.
  const f1 = await chat(W.id, { CLAUDE_CODE_SESSION_ID: 'chat-F' });
  await f1.add('Foxtrot', ['F']); await sleep(300);
  const f2 = await chat(W.id, { CLAUDE_CODE_SESSION_ID: 'chat-F' });
  await f2.add('Foxtrot 2', ['G']); await sleep(300);
  const fox = onDisk().find((x) => x.title === 'Foxtrot');
  W.send({ cmd: 'treeItems' }); tree = (await W.wait('treeItems')).treeItems;
  check(fox.tasks.length === 1 && /chat connected/.test(row('Foxtrot')?.description), 'a second process with the same chat id does not take the checklist');
  f1.kill(); f2.kill();

  // A resumed chat whose first call comes before Claude Code has written its record: no second list takes over.
  const g1 = await chat(W.id, { CLAUDE_CODE_SESSION_ID: 'chat-G' });
  await g1.add('Golf', ['1']); await sleep(300); g1.kill(); await sleep(7500);
  const g2 = await chat(W.id, { CLAUDE_CODE_SESSION_ID: 'chat-G', late: 1 });
  await g2.add('Early', ['too soon']); await sleep(300);
  g2.record(); await g2.add('Golf', ['2']); await sleep(1500);
  const golf = onDisk().find((x) => x.title === 'Golf');
  const early = onDisk().find((x) => x.title === 'Early');
  check(golf.tasks.length === 2 && golf.chatId === 'chat-G' && early && !early.chatId && early.sessionId !== golf.sessionId, 'a list made before the chat id was known does not take over the chat');

  // Something between Claude Code and the connector (a .cmd shim or shell): the chat is still found, from
  // Claude Code's own process. On Windows this is the case that matters, so CI runs it there by name.
  const w1 = await chat(W.id, { CLAUDE_CODE_SESSION_ID: 'chat-W', name: 'Wrapped', nameSource: 'user' }, true);
  await w1.add('Whiskey', ['W']); await sleep(800);
  const whiskey = onDisk().find((x) => x.title === 'Whiskey');
  check(whiskey?.chatId === 'chat-W' && whiskey.chatName === 'Wrapped', 'the chat is found when a wrapper sits between Claude Code and the connector');
  w1.kill();

  a.kill(); c.kill(); g2.kill();
  W.send({ cmd: 'quit' }); await W.exited;
  try { fs.rmSync(HOME, { recursive: true, force: true }); } catch {} // Windows may still hold a file for a moment
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('FAIL ' + e.stack); process.exit(1); });
