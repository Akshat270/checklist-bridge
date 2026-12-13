// How the connector speaks MCP to Claude Code: the 2026-07-28 ("MCP 2.0") probe, the versions it answers with, and cancelled calls.
// Claude Code asks every stdio server `server/discover` first. This connector must answer "method not found" (so Claude Code
// falls back to `initialize` and keeps the claude/channel capability that "Send now" needs), never a modern reply or error.
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs'), os = require('os'), net = require('net');
const DIST = path.resolve(__dirname, '..', 'dist');
const pkg = require('../package.json');
const HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'cbproto-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };

// What Claude Code puts on every request on 2026-07-28.
const META = {
  'io.modelcontextprotocol/protocolVersion': '2026-07-28',
  'io.modelcontextprotocol/clientInfo': { name: 'claude-code', version: 'x' },
  'io.modelcontextprotocol/clientCapabilities': {},
};

function connector(env = {}) {
  const p = spawn(process.execPath, [path.join(DIST, 'connector.js')], {
    env: { ...process.env, HOME, USERPROFILE: HOME, CHECKLIST_BRIDGE_HOME: HOME, CHECKLIST_BRIDGE_SESSION: 'proto', CLAUDE_PROJECT_DIR: '/work/proto', ...env },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const seen = [], wait = {};
  let buf = '';
  p.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); seen.push(m); wait[m.id]?.(m); } });
  const send = (o) => p.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...o }) + '\n');
  const rpc = (id, method, params) => new Promise((r) => { wait[id] = r; send({ id, method, params }); });
  return { p, seen, send, rpc, kill: () => p.kill() };
}

(async () => {
  // ---- The probe: "method not found", quickly, and nothing that says "modern server".
  const A = connector();
  let t0 = Date.now();
  const probe = await A.rpc('server-discover-probe-1', 'server/discover', { _meta: META });
  check(probe.error && probe.error.code === -32601, 'server/discover is answered with "method not found" (-32601), so Claude Code falls back to initialize');
  check(Date.now() - t0 < 2000, `the probe is answered at once (${Date.now() - t0} ms): Claude Code remembers a slow probe for 7 days`);
  check(!probe.result && !probe.error.data, 'the probe reply is neither a discover result nor a modern version error (the spec treats both as "a 2026-07-28 server", where Claude Code has no channels)');

  // ---- initialize after the probe: the earlier handshake, with the channel capability.
  const init = await A.rpc(1, 'initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'claude-code', version: 'x' } });
  check(init.result.protocolVersion === '2025-11-25', 'initialize on 2025-11-25 is answered on 2025-11-25');
  check(!!init.result.capabilities.experimental?.['claude/channel'], 'the connector still declares the claude/channel capability');
  check(init.result.serverInfo.version === pkg.version, `the connector reports the extension's version (${init.result.serverInfo.version} vs package.json ${pkg.version}): scripts/release.py keeps them equal`);
  const tl = await A.rpc(2, 'tools/list', {});
  check(tl.result.tools.length === 5, 'tools/list works after the fallback');
  check(!!(await A.rpc(3, 'ping', {})).result, 'ping is answered (earlier clients send it)');

  // ---- Versions: the client's if we speak it, else our newest.
  for (const [asked, want] of [['2025-06-18', '2025-06-18'], ['2025-03-26', '2025-03-26'], ['2024-11-05', '2024-11-05'], ['2099-01-01', '2025-11-25'], [undefined, '2025-11-25']]) {
    const C = connector();
    const r = await C.rpc(1, 'initialize', { protocolVersion: asked, capabilities: {}, clientInfo: { name: 'c', version: '1' } });
    check(r.result.protocolVersion === want, `initialize asking for ${asked} is answered with ${want} (got ${r.result.protocolVersion})`);
    C.kill();
  }
  A.kill();

  // ---- Cancelling a call: no reply for it, and the connector carries on.
  // A window that takes the call and never answers, so the call is still in flight when it is cancelled.
  const hang = net.createServer((s) => s.on('error', () => {}));
  await new Promise((r) => hang.listen(0, '127.0.0.1', r));
  fs.mkdirSync(path.join(HOME, 'windows'), { recursive: true });
  fs.writeFileSync(path.join(HOME, 'windows', 'hang.json'), JSON.stringify({ windowId: 'hang', port: hang.address().port, token: 'x', pid: process.pid, folders: ['/work/proto'], focusedAt: Date.now() + 1e6, name: 'hang' }));
  const B = connector({ CHECKLIST_BRIDGE_WINDOW: 'hang' });
  await B.rpc(1, 'initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'claude-code', version: 'x' } });
  B.send({ id: 10, method: 'tools/call', params: { name: 'checklist_read', arguments: {} } });
  await sleep(500);
  B.send({ method: 'notifications/cancelled', params: { requestId: 10, reason: 'User requested cancellation' } });
  await sleep(1500);
  check(!B.seen.some((m) => m.id === 10), 'a cancelled call gets no reply (the spec: no further messages for a cancelled request)');
  check(!!(await B.rpc(11, 'ping', {})).result, 'the connector still answers after a call was cancelled');
  B.kill();
  hang.close();

  fs.rmSync(HOME, { recursive: true, force: true });
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASS');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
