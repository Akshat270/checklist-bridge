// Optional: checks the connection against the REAL `claude` command, if one is installed.
// Runs in a throwaway home folder, so the real Claude Code setup is never touched. Skipped otherwise.
const path = require('path'), fs = require('fs'), os = require('os');
const C = require(path.resolve(__dirname, '..', 'dist', 'claudeConnect.js'));
let failed = 0;
const check = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };

(async () => {
  const claude = C.findOnPath('claude');
  if (!claude) { console.log('SKIP no real claude command installed'); process.exit(0); }
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'cbreal-'));
  const env = { ...process.env, HOME: home, USERPROFILE: home, CLAUDE_CONFIG_DIR: '' };
  delete env.CLAUDE_CONFIG_DIR;
  const connector = path.join(home, 'with space', 'connector', 'connector.js');
  fs.mkdirSync(path.dirname(connector), { recursive: true }); fs.writeFileSync(connector, '');

  const r = await C.connect({ connectorPath: connector, electronPath: process.execPath, claude, env });
  check(r.status === 'connected', `real claude: connect succeeds (${r.status}${r.detail ? ': ' + r.detail : ''})`);
  check(C.registeredInConfig(connector, env), 'real claude writes the connection where the extension looks (~/.claude.json)');
  const reg = C.registration(env);
  check(reg && path.isAbsolute(reg.command), `real claude records the full runtime path (${reg && reg.command})`);

  const cfgDir = path.join(home, 'cfg');
  const env2 = { ...env, CLAUDE_CONFIG_DIR: cfgDir };
  const r2 = await C.connect({ connectorPath: connector, electronPath: process.execPath, claude, env: env2 });
  check(r2.status === 'connected' && fs.existsSync(path.join(cfgDir, '.claude.json')), 'with CLAUDE_CONFIG_DIR set, it uses that folder, as the extension expects');

  // The real connector, started by the real Claude Code. Since Claude Code 2.1.292 it asks every stdio server for MCP 2026-07-28
  // first (`server/discover`) and falls back to `initialize` for a server that isn't a 2026-07-28 one. `claude mcp list` starts each
  // server and reports whether it connected. Both modes must connect: `auto` asks for 2026-07-28, `legacy` skips the question.
  // This only guards that the connection works. That the probe is answered "method not found" (so channels keep working) is
  // checked in protocol.test.js, because `claude mcp list` connects either way.
  const real = path.resolve(__dirname, '..', 'dist', 'connector.js');
  const cfg3 = path.join(home, 'cfg3');
  const proj = path.join(home, 'proj');
  fs.mkdirSync(proj, { recursive: true });
  const env3 = { ...env, CLAUDE_CONFIG_DIR: cfg3, CHECKLIST_BRIDGE_HOME: path.join(home, 'cb3') };
  const r3 = await C.connect({ connectorPath: real, electronPath: process.execPath, claude, env: env3 });
  check(r3.status === 'connected', `real claude registers the real connector (${r3.status}${r3.detail ? ': ' + r3.detail : ''})`);
  // `claude mcp list` skips servers in a folder it doesn't trust yet: trust the throwaway project folder (this config is a temp one).
  const cfgFile = path.join(cfg3, '.claude.json');
  const cj = JSON.parse(fs.readFileSync(cfgFile, 'utf8'));
  cj.projects = { ...(cj.projects || {}), [proj]: { hasTrustDialogAccepted: true } };
  fs.writeFileSync(cfgFile, JSON.stringify(cj));
  const here = process.cwd();
  process.chdir(proj);
  for (const mode of ['auto', 'legacy']) {
    const l = await C.run(claude, ['mcp', 'list'], 90_000, { ...env3, MCP_PROTOCOL_NEGOTIATION: mode });
    check(/checklist.*Connected/i.test(l.out) && !/checklist.*(Failed|Needs auth)/i.test(l.out), `real claude connects to the real connector with MCP_PROTOCOL_NEGOTIATION=${mode}${/Connected/i.test(l.out) ? '' : ': ' + l.out.trim().slice(0, 300)}`);
  }
  process.chdir(here);

  await C.disconnect(claude, C.run, env3);
  await C.disconnect(claude, C.run, env2);
  await C.disconnect(claude, C.run, env);
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASS');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
