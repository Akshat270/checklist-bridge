// Stands in for a `claude` process: its command line carries whatever flags the test passes,
// and it runs the connector as its child with the same stdio (like Claude Code does).
// With FAKE_CLAUDE_WRAP=1 something sits between them, as on Windows when a .cmd shim or a shell starts the
// connector: the connector's parent is then that wrapper, and Claude Code is one step further up.
const { spawn } = require('child_process');
const [connector] = process.argv.slice(2).filter((a) => a.endsWith('connector.js'));
const opts = { stdio: 'inherit', env: process.env };
let child;
if (!process.env.FAKE_CLAUDE_WRAP) child = spawn(process.execPath, [connector], opts);
else if (process.platform === 'win32')
  child = spawn(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', `""${process.execPath}" "${connector}""`], { ...opts, windowsVerbatimArguments: true });
else child = spawn('sh', ['-c', '"$0" "$1"; exit $?', process.execPath, connector], opts); // no `exec`: sh stays the parent
child.on('exit', (c) => process.exit(c ?? 0));
process.on('SIGTERM', () => child.kill());
