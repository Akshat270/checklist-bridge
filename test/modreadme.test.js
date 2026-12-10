// The clipboard commands the mod runs are written out in mod/README.md, and the plugin directory's scan compares
// that text with the code. This fails when the two stop matching.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
let failed = 0;
const check = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };

const code = fs.readFileSync(path.join(ROOT, 'mod/hooks/register.tsx'), 'utf8');
const readme = fs.readFileSync(path.join(ROOT, 'mod/README.md'), 'utf8');

// The Windows script is the string after '-Command', the Linux one the string after 'sh', '-c'.
const win = [...code.matchAll(/'-Command', "((?:[^"\\]|\\.)*)"/g)];
const linux = [...code.matchAll(/\['sh', '-c', '((?:[^'\\]|\\.)*)'\]/g)];
check(win.length === 1, 'register.tsx has one Windows clipboard command');
check(linux.length === 1, 'register.tsx has one Linux clipboard command');
// No escapes in either, so the text in the code is the text a person reads in the README.
check(win.length === 1 && !win[0][1].includes('\\'), 'the Windows command has no escapes');
check(linux.length === 1 && !linux[0][1].includes('\\'), 'the Linux command has no escapes');
check(win.length === 1 && readme.includes(win[0][1]), 'the README shows the Windows command that runs');
check(linux.length === 1 && readme.includes(linux[0][1]), 'the README shows the Linux command that runs');
check(readme.includes('hooks/register.tsx'), 'the README says where the macOS script is');

console.log(failed ? `\n${failed} FAILED` : '\nALL PASS');
process.exit(failed ? 1 : 0);
