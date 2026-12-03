const __ROOT = require('path').resolve(__dirname, '..');
// Each checklist names its chat (from Claude Code's own files) and says when that chat has ended.
// First chats.js on its own, then the real extension in a fake window with two chats, one of which ends.
const { fork, spawn, spawnSync } = require('child_process');
const path = require('path'), fs = require('fs'), os = require('os');
const EXT = __ROOT;
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'cbchat-'));
const CLAUDE = path.join(HOME, 'claude');
process.env.CHECKLIST_BRIDGE_HOME = HOME;
process.env.CLAUDE_CONFIG_DIR = CLAUDE;
process.env.HOME = process.env.USERPROFILE = HOME;
process.env.CHECKLIST_BRIDGE_TEST = '1'; // the window's test-only hooks, also when run on its own
process.env.CHECKLIST_BRIDGE_PRUNE_TICK_MS = '500'; // how often the window looks at its chats (test only)
const { Chats, chatLabel, keyOf, isSessionId } = require(EXT + '/dist/chats.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };

const slug = (cwd) => path.resolve(cwd).replace(/[^a-zA-Z0-9]/g, '-');
function running(pid, session, cwd, extra = {}) {
  fs.mkdirSync(path.join(CLAUDE, 'sessions'), { recursive: true });
  const f = path.join(CLAUDE, 'sessions', `${pid}.json`);
  fs.writeFileSync(f, JSON.stringify({ pid, sessionId: session, cwd: path.resolve(cwd), startedAt: Date.now(), procStart: `start-${pid}`, name: 'app-1a', nameSource: 'derived', ...extra }));
  return f;
}
function transcript(session, cwd, dir = slug(cwd)) {
  const f = path.join(CLAUDE, 'projects', dir, `${session}.jsonl`);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, '');
  return (...lines) => fs.appendFileSync(f, lines.map((l) => (typeof l === 'string' ? l : JSON.stringify(l) + '\n')).join(''));
}
const deadPid = () => spawnSync(process.execPath, ['-e', '0']).pid;

/* ---------------- chats.js on its own ---------------- */
{
  const S = '11111111-2222-4333-8444-555555555555';
  running(process.pid, S, '/work/app');
  const add = transcript(S, '/work/app');
  // A message that only mentions a title entry must not be taken for one.
  add({ type: 'user', message: { content: 'see "type":"custom-title" in the log' }, sessionId: S }, { type: 'ai-title', aiTitle: 'Fix login bug', sessionId: S });
  const chats = new Chats(CLAUDE);
  let ref = chats.lookup(process.pid);
  check(ref?.name === 'Fix login bug' && ref.session === S && ref.procStart === `start-${process.pid}`, `the chat is named after its title in Claude Code: ${JSON.stringify(ref)}`);
  add({ type: 'custom-title', customTitle: 'Login work', sessionId: S });
  check(chats.lookup(process.pid, ref)?.name === 'Login work', 'a name the user gave the chat (/rename) is picked up');
  add({ type: 'ai-title', aiTitle: 'Something else', sessionId: S });
  check(chats.lookup(process.pid, ref)?.name === 'Login work', 'and wins over Claude\'s titles written after it');
  add(JSON.stringify({ type: 'custom-title', customTitle: 'Half written', sessionId: S }));
  check(chats.lookup(process.pid, ref)?.name === 'Login work', 'a line still being written is not read yet');
  add('\n');
  check(chats.lookup(process.pid, ref)?.name === 'Half written', 'and is read once it is finished');
  check(chats.isRunning(ref), 'a running chat counts as running');
  check(!chats.isRunning({ ...ref, procStart: 'start-other' }), 'a process with the same id that started at another time is not the chat');
  const gone = deadPid();
  check(!chats.isRunning({ pid: gone }), 'a process that exited is not running');
  check(chats.lookup(gone) === undefined, 'nothing is known about a process Claude Code has no record of');
  check(chats.lookup(process.pid, undefined, '/work/other') === undefined, 'an id used by a chat in another folder is not taken for this one');
  check(chats.lookup(process.pid, undefined, '/work/app')?.name === 'Half written', 'but one in the same folder is');

  // A transcript in a folder named some other way is still found.
  const S2 = '99999999-2222-4333-8444-555555555555';
  running(1, S2, '/work/x'); // pid 1 stands for some other chat: never this test
  transcript(S2, '/work/x', 'elsewhere')({ type: 'agent-name', agentName: '/sales/calling', sessionId: S2 });
  check(chats.title(S2, '/work/x') === '/sales/calling', 'a transcript is found in any project folder, and an agent name counts');

  // No title yet: named by when it started. Claude Code's made-up name is not used; one the user gave is.
  const S3 = '33333333-2222-4333-8444-555555555555';
  const f3 = running(process.pid, S3, '/work/app');
  ref = chats.lookup(process.pid);
  check(!ref.name && /^Chat started \d/.test(chatLabel(ref)), `with no title, it is named by when it started: ${chatLabel(ref)}`);
  fs.writeFileSync(f3, JSON.stringify({ ...JSON.parse(fs.readFileSync(f3, 'utf8')), name: 'billing', nameSource: 'user' }));
  check(new Chats(CLAUDE).lookup(process.pid)?.name === 'billing', 'a name the user gave in Claude Code\'s record is used');
  check(chatLabel(undefined) === undefined, 'nothing known: no label');

  check(JSON.stringify(keyOf('4242-/work/app')) === JSON.stringify({ pid: 4242, cwd: '/work/app' }), 'a connector\'s name for its chat gives the process and folder');
  check(keyOf('C:\\x') === undefined && keyOf('12345678-1234-4abc-8def-123456789012') === undefined, 'a Claude Code session id (the mod\'s chats) is not taken for one');
  check(isSessionId('12345678-1234-4abc-8def-123456789012') && !isSessionId('4242-/work/app'), 'session ids are told apart');
  fs.rmSync(path.join(CLAUDE, 'sessions'), { recursive: true, force: true });
}

/* ---------------- the real extension ---------------- */
const ST = path.join(HOME, 'st');
let W;
const waiters = [];
let windowId;
function startWindow() {
  W = fork(path.join(__dirname, 'harness', 'fakewin.js'), ['unilytic', '/work/unilytic', EXT, ST, '1'], { env: process.env });
  W.on('message', (m) => {
    if (m.windowId) windowId = m.windowId;
    if (process.env.VERBOSE && m.log) console.log('   ' + m.log);
    const i = waiters.findIndex((x) => x.k in m);
    if (i >= 0) waiters.splice(i, 1)[0].r(m);
  });
}
const wwait = (k) => new Promise((r) => waiters.push({ k, r }));
const panels = async () => (W.send({ cmd: 'panels' }), (await wwait('panels')).panels);
const tree = async () => (W.send({ cmd: 'tree' }), (await wwait('tree')).tree);
const until = async (fn, ms = 8000) => {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn();
    if (v || Date.now() > end) return v;
    await sleep(150);
  }
};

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
  return { pid: p.pid, rpc, tool, exited: new Promise((r) => p.on('exit', r)), kill: () => p.kill() };
}

(async () => {
  startWindow();
  await wwait('ready');

  // Chat A is one Claude Code knows about, with a title. Chat B gives nothing (an older Claude Code).
  const A = chat('A'), B = chat('B'), C = chat('C');
  const SA = 'aaaaaaaa-2222-4333-8444-555555555555';
  running(A.pid, SA, '/work/unilytic');
  const addA = transcript(SA, '/work/unilytic');
  addA({ type: 'ai-title', aiTitle: 'Fix login bug', sessionId: SA });
  for (const c of [A, B, C]) await c.rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'claude-code', version: 'x' } });
  await A.tool('checklist_add_tasks', { title: 'Supabase setup', tasks: ['Create a project'] });
  await B.tool('checklist_add_tasks', { title: 'Deploy', tasks: ['Push to main'] });
  await C.tool('checklist_add_tasks', { title: 'Notes', tasks: ['Read the notes'] });

  let a = await until(async () => (await panels()).find((p) => p.title === 'Supabase setup · Fix login bug'));
  check(!!a, `the tab names the chat: ${(await panels()).map((p) => p.title).join(' | ')}`);
  check(a?.chat?.name === 'Fix login bug' && a.chat.ended === false, `the panel is told the chat's name, and that it is running: ${JSON.stringify(a?.chat)}`);
  let b = await until(async () => (await panels()).find((p) => p.title === 'Deploy' && p.chat));
  check(b?.title === 'Deploy' && !b.chat?.name && b.chat?.ended === false, 'a chat with no name keeps the plain title, and is not called ended');
  let items = await tree();
  check(/Fix login bug/.test(items.find((i) => i.label === 'Supabase setup')?.description), `the sidebar names the chat: ${items.map((i) => i.description).join(' | ')}`);

  // Renamed in Claude Code: the next time Claude adds something, the tab follows.
  addA({ type: 'custom-title', customTitle: 'Login work', sessionId: SA });
  await A.tool('checklist_add_tasks', { tasks: ['Turn on email login'] });
  check(!!(await until(async () => (await panels()).find((p) => p.title === 'Supabase setup · Login work'))), 'renaming the chat renames the tab');

  // Chat A ends: its record goes (Claude Code deletes it) and its process exits.
  fs.rmSync(path.join(CLAUDE, 'sessions', `${A.pid}.json`));
  A.kill();
  await A.exited;
  a = await until(async () => (await panels()).find((p) => p.chat?.ended && p.title.startsWith('Supabase setup')));
  check(!!a && a.chat.name === 'Login work', `once the chat ends, the panel says so and still names it: ${JSON.stringify(a?.chat)}`);
  items = await tree();
  check(/Login work.*chat ended/.test(items.find((i) => i.label === 'Supabase setup')?.description), 'the sidebar says the chat ended');
  check(/has ended/.test(items.find((i) => i.label === 'Supabase setup')?.tooltip), 'and its tooltip says what that means');
  b = (await panels()).find((p) => p.title === 'Deploy');
  check(b?.chat?.ended === false, 'the other chat is still running');

  // Reload. Chat A's checklist remembers its chat. Make B's look like one saved by an older version, whose chat is
  // this test's own process (still running, known to Claude Code).
  W.send({ cmd: 'quit' });
  await new Promise((r) => W.on('exit', r));
  const dir = path.join(ST, 'checklists');
  const fileOf = (title) => fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => path.join(dir, f)).find((f) => JSON.parse(fs.readFileSync(f, 'utf8')).title === title);
  const fileB = fileOf('Deploy');
  const saved = JSON.parse(fs.readFileSync(fileB, 'utf8'));
  delete saved.chat;
  saved.sessionId = `${process.pid}-${path.resolve('/work/unilytic')}`;
  fs.writeFileSync(fileB, JSON.stringify(saved));
  const SB = 'bbbbbbbb-2222-4333-8444-555555555555';
  running(process.pid, SB, '/work/unilytic');
  transcript(SB, '/work/unilytic')({ type: 'ai-title', aiTitle: 'Release notes', sessionId: SB });
  B.kill();
  // C's checklist was taken over by a chat in the Claude Code mod (it goes by its session id), from a chat that ended.
  const SC = 'cccccccc-2222-4333-8444-555555555555';
  const fileC = fileOf('Notes');
  fs.writeFileSync(fileC, JSON.stringify({ ...JSON.parse(fs.readFileSync(fileC, 'utf8')), sessionId: SC, chat: { pid: deadPid(), procStart: 'old', session: 'old', name: 'Old chat' } }));
  transcript(SC, '/work/unilytic')({ type: 'ai-title', aiTitle: 'Mod chat', sessionId: SC });
  C.kill();
  startWindow();
  await wwait('ready');
  const after = await until(async () => {
    const ps = await panels();
    return ps.length === 3 && ps.every((p) => p.chat) ? ps : undefined;
  });
  a = after?.find((p) => p.title.startsWith('Supabase setup'));
  check(a?.title === 'Supabase setup · Login work' && a.chat.ended, `after a reload, the ended chat is still named and still ended: ${a?.title} ${JSON.stringify(a?.chat)}`);
  b = after?.find((p) => p.title.startsWith('Deploy'));
  check(b?.title === 'Deploy · Release notes' && !b.chat.ended, `a checklist saved by an older version finds its running chat: ${b?.title} ${JSON.stringify(b?.chat)}`);
  const c = after?.find((p) => p.title.startsWith('Notes'));
  check(c?.title === 'Notes · Mod chat' && !c.chat.ended, `a checklist a Claude Code mod chat took over is named after that chat, not called ended: ${c?.title} ${JSON.stringify(c?.chat)}`);
  check(after?.length === 3, 'no checklist got a second tab');

  // A chat that ends and comes back (resumed, or restarted with VS Code) runs in a new process, with the same
  // Claude Code session. It is not called ended, and it gets its checklist back instead of a new one.
  const SD = 'dddddddd-2222-4333-8444-555555555555';
  const D = chat('D');
  running(D.pid, SD, '/work/unilytic');
  transcript(SD, '/work/unilytic')({ type: 'ai-title', aiTitle: 'Resumable', sessionId: SD });
  await D.rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'claude-code', version: 'x' } });
  await D.tool('checklist_add_tasks', { title: 'Resume me', tasks: ['First'] });
  check(!!(await until(async () => (await panels()).find((p) => p.title === 'Resume me · Resumable'))), 'a fourth chat gets its named checklist');
  fs.rmSync(path.join(CLAUDE, 'sessions', `${D.pid}.json`));
  D.kill();
  await D.exited;
  check(!!(await until(async () => (await panels()).find((p) => p.title === 'Resume me · Resumable' && p.chat?.ended))), 'its chat ends');
  const D2 = chat('D2');
  running(D2.pid, SD, '/work/unilytic');
  const d = await until(async () => (await panels()).find((p) => p.title === 'Resume me · Resumable' && p.chat && !p.chat.ended));
  check(!!d, 'resumed in a new process, it is no longer called ended, before the chat calls');
  await D2.rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'claude-code', version: 'x' } });
  const read = (await D2.tool('checklist_read', {})).content.map((x) => x.text).join('\n');
  check(/Resume me/.test(read), `the resumed chat reads its old checklist: ${read.split('\n')[0]}`);
  await D2.tool('checklist_add_tasks', { tasks: ['Second'] });
  const resumed = (await panels()).filter((p) => p.title.startsWith('Resume me'));
  check(resumed.length === 1 && resumed[0].tasks.join() === 't1,t2', `and adds to it, with no second checklist: ${JSON.stringify(resumed.map((p) => [p.title, p.tasks]))}`);
  check((await panels()).length === 4, 'four checklists, four tabs');
  check(new Chats(CLAUDE).runningSession(SD)?.pid === D2.pid, 'the running process of a session is found by its session id');
  D2.kill();

  W.send({ cmd: 'quit' });
  await new Promise((r) => W.on('exit', r));
  fs.rmSync(HOME, { recursive: true, force: true });
  console.log(failed ? `${failed} FAILED` : 'all passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.log('FAIL ' + e.stack);
  W?.kill();
  process.exit(1);
});
