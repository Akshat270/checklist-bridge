// The clipboard commands the mod runs are written out in mod/README.md, and the plugin directory's scan compares
// that text with the code. This fails when the two stop matching.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
let failed = 0;
const check = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };

const code = fs.readFileSync(path.join(ROOT, 'mod/hooks/clipboard.ts'), 'utf8');
const readme = fs.readFileSync(path.join(ROOT, 'mod/README.md'), 'utf8');

// Run pasteCommand() itself (types stripped), so the README is compared with what really runs.
const start = code.indexOf('export function pasteCommand');
const end = code.indexOf('/** How to put a screenshot');
check(start >= 0 && end > start, 'clipboard.ts has pasteCommand');
const src = code.slice(start, end).replace('export function pasteCommand(p: Platform): string[]', 'function pasteCommand(p)');
const pasteCommand = new Function(src + '; return pasteCommand;')();

const win = pasteCommand('windows'), linux = pasteCommand('linux');
check(win[0] === 'powershell.exe' && win.at(-2) === '-Command', 'the Windows command is PowerShell -Command');
check(linux[0] === 'sh' && linux[1] === '-c', 'the Linux command is sh -c');
check(readme.includes(win.at(-1)), 'the README shows the Windows command that runs');
check(readme.includes(linux.at(-1)), 'the README shows the Linux command that runs');
check(readme.includes('hooks/clipboard.ts'), 'the README says where the macOS script is');

console.log(failed ? `\n${failed} FAILED` : '\nALL PASS');
process.exit(failed ? 1 : 0);
