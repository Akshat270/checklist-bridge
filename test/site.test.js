// The web page (site/) is built by scripts/build-site.js and published to GitHub Pages under /checklist-bridge/.
// This builds it into a temp folder and checks what would break the live page: a link that points nowhere, a
// root-relative path (breaks under the subpath), a stale version, and the copy buttons and share tags.
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(__dirname, '..');
let failed = 0;
const check = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };

const { changelogHtml, inline } = require(path.join(ROOT, 'scripts/build-site.js'));
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'cb-site-'));
const r = require('child_process').spawnSync(process.execPath, [path.join(ROOT, 'scripts/build-site.js'), out], { encoding: 'utf8' });
check(r.status === 0, 'the page builds' + (r.status ? ': ' + r.stderr : ''));

const latest = JSON.parse(fs.readFileSync(path.join(ROOT, 'latest.json'), 'utf8'));
const read = (f) => fs.readFileSync(path.join(out, f), 'utf8');
const pages = fs.readdirSync(out).filter((f) => f.endsWith('.html'));
check(pages.includes('index.html') && pages.includes('changelog.html'), 'index.html and changelog.html are built');

for (const f of pages) {
  const html = read(f);
  check(!/\{\{\w+\}\}/.test(html), `${f}: every placeholder is filled in`);
  check(html.includes(`v${latest.version}`), `${f}: shows the current version ${latest.version}`);
  const refs = [...html.matchAll(/\b(?:href|src)="([^"]*)"/g)].map((m) => m[1]);
  const bad = refs.filter((u) => /^\/(?!\/)/.test(u));
  check(!bad.length, `${f}: no root-relative links (they break under /checklist-bridge/)` + (bad.length ? ': ' + bad.join(', ') : ''));
  const missing = refs
    .filter((u) => u && !/^(https?:|mailto:|#|\/\/)/.test(u))
    .map((u) => u.split('#')[0].split('?')[0] || '.')
    .filter((u) => !fs.existsSync(path.join(out, u)));
  check(!missing.length, `${f}: every local link and picture exists` + (missing.length ? ': ' + missing.join(', ') : ''));
  const idsHere = new Set([...html.matchAll(/\bid="([\w-]+)"/g)].map((m) => m[1]));
  const idsIndex = new Set([...read('index.html').matchAll(/\bid="([\w-]+)"/g)].map((m) => m[1]));
  const dead = [...html.matchAll(/href="(\.\/)?#([\w-]+)"/g)].filter((m) => !(m[1] ? idsIndex : idsHere).has(m[2])).map((m) => m[2]);
  check(!dead.length, `${f}: every #link has a target` + (dead.length ? ': ' + dead.join(', ') : ''));
  check(!/\bon\w+="/.test(html), `${f}: no inline event handlers`);
  check(/<html lang="en">/.test(html) && /<meta name="viewport"/.test(html) && /<title>[^<]+<\/title>/.test(html), `${f}: has lang, viewport and title`);
  check(!/<img(?![^>]*\balt=)[^>]*>/.test(html), `${f}: every picture has alt text`);
}

const index = read('index.html');
check(/<link rel="canonical" href="https:\/\/akshat270\.github\.io\/checklist-bridge\/">/.test(index), 'index.html names its canonical address');
check(/property="og:image" content="https:\/\/akshat270\.github\.io\/checklist-bridge\/og\.png"/.test(index) && fs.existsSync(path.join(out, 'og.png')), 'the share image is an absolute address and exists');
const ld = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(index);
let ldOk = false; try { ldOk = JSON.parse(ld[1]).softwareVersion === latest.version; } catch {}
check(ldOk, 'the structured data parses and has the current version');
const copies = [...index.matchAll(/data-copy="([^"]+)"/g)].map((m) => m[1]);
check(copies.includes('/plugin install checklist-bridge --marketplace Akshat270/checklist-bridge'), 'the mod install command is copyable');
check(copies.includes('code --install-extension Akshat270.checklist-bridge'), 'the extension install command is copyable');
check(index.includes('releases/') && index.includes(latest.vsix), 'the .vsix link points at the current release file');
check(index.includes('github.com/Akshat270/checklist-bridge/issues'), 'the page links to GitHub issues');
check(index.includes('class="on-dark"') && index.includes('class="on-light"'), 'the hero has a dark and a light picture');

const css = fs.readFileSync(path.join(ROOT, 'site/style.css'), 'utf8');
check(/prefers-color-scheme:\s*light/.test(css) && /data-theme="light"/.test(css), 'the style has a light theme, from the system and from the toggle');
check(/prefers-reduced-motion/.test(css), 'the style turns motion off for people who ask');
check(!/@import|https?:\/\/[^)'"]*\.(woff2?|ttf)/i.test(css), 'no network fonts');

// The changelog is made from CHANGELOG.md.
const md = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const versions = [...md.matchAll(/^## (\d[^\s]*)\s*$/gm)].map((m) => m[1]);
const log = read('changelog.html');
check(versions.length > 5 && versions.every((v) => log.includes(`Version ${v}`)), 'every version in CHANGELOG.md is on the changelog page');
check(inline('**New:** run `a<b` and [see](https://x.test/?a=1&b=2)') === '<b>New:</b> run <code>a&lt;b</code> and <a href="https://x.test/?a=1&amp;b=2">see</a>', 'changelog text keeps bold, code and links, and escapes the rest');
check(!changelogHtml('## 9.9.9\n- <script>alert(1)</script>').includes('<script>'), 'changelog text cannot inject HTML');
check(!/href="\s*javascript:/i.test(changelogHtml('## 1.0.0\n- [x](javascript:alert(1))')), 'changelog links cannot run script');

const sm = read('sitemap.xml'), rb = read('robots.txt');
check(sm.includes('https://akshat270.github.io/checklist-bridge/</loc>') && sm.includes('changelog.html</loc>'), 'the sitemap lists both pages');
check(rb.includes('Sitemap: https://akshat270.github.io/checklist-bridge/sitemap.xml'), 'robots.txt points at the sitemap');

fs.rmSync(out, { recursive: true, force: true });
console.log(failed ? `\n${failed} FAILED` : '\nALL PASS');
process.exit(failed ? 1 : 0);
