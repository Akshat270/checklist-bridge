// The web page (site/) is built by scripts/build-site.js and published to GitHub Pages under /checklist-bridge/.
// This builds it into a temp folder and checks what would break the live page: a link that points nowhere, a
// root-relative path (breaks under the subpath), a stale version, and the copy buttons and share tags.
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(__dirname, '..');
let failed = 0;
const check = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };

const { changelogHtml, inline, markdown } = require(path.join(ROOT, 'scripts/build-site.js'));
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'cb-site-'));
const r = require('child_process').spawnSync(process.execPath, [path.join(ROOT, 'scripts/build-site.js'), out], { encoding: 'utf8', env: { ...process.env, GOATCOUNTER_CODE: '' } });
check(r.status === 0, 'the page builds' + (r.status ? ': ' + r.stderr : ''));

const latest = JSON.parse(fs.readFileSync(path.join(ROOT, 'latest.json'), 'utf8'));
const read = (f) => fs.readFileSync(path.join(out, f), 'utf8');
const walk = (d) => fs.readdirSync(path.join(out, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const pages = walk('.').filter((f) => f.endsWith('.html'));
check(pages.includes('index.html') && pages.includes('changelog.html'), 'index.html and changelog.html are built');
const docs = pages.filter((f) => f.startsWith('docs' + path.sep));
check(docs.length >= 12 && docs.includes(path.join('docs', 'index.html')) && docs.includes(path.join('docs', 'privacy-and-safety.html')), `the docs are built from wiki/ (${docs.length} pages)`);

const ids = (f) => new Set([...read(f).matchAll(/\bid="([\w-]+)"/g)].map((m) => m[1]));
for (const f of pages) {
  const html = read(f);
  const dir = path.dirname(f);
  check(!/\{\{[>\w]+\}\}/.test(html), `${f}: every placeholder is filled in`);
  check(html.includes(`v${latest.version}`), `${f}: shows the current version ${latest.version}`);
  const refs = [...html.matchAll(/\b(?:href|src)="([^"]*)"/g)].map((m) => m[1]);
  const bad = refs.filter((u) => /^\/(?!\/)/.test(u));
  check(!bad.length, `${f}: no root-relative links (they break under /checklist-bridge/)` + (bad.length ? ': ' + bad.join(', ') : ''));
  const local = refs.filter((u) => u && !/^(https?:|mailto:|\/\/)/.test(u));
  const missing = [], dead = [];
  for (const u of local) {
    const [file, hash] = u.split('#');
    let target = file ? path.join(dir, file.split('?')[0]) : f;
    if (file && (file.endsWith('/') || file === '.' || file === './')) target = path.join(target, 'index.html');
    if (!fs.existsSync(path.join(out, target))) { missing.push(u); continue; }
    if (hash && target.endsWith('.html') && !ids(target).has(hash)) dead.push(u);
  }
  check(!missing.length, `${f}: every local link and picture exists` + (missing.length ? ': ' + missing.join(', ') : ''));
  check(!dead.length, `${f}: every #link has a target` + (dead.length ? ': ' + dead.join(', ') : ''));
  check(!/\bon\w+="/.test(html), `${f}: no inline event handlers`);
  check(/<html lang="en">/.test(html) && /<meta name="viewport"/.test(html) && /<title>[^<]+<\/title>/.test(html), `${f}: has lang, viewport and title`);
  check(!/<title>[^<]*\b(undefined|null|NaN)\b/.test(html) && !/content="[^"]*\b(undefined|null)\b[^"]*"/.test(html), `${f}: no "undefined" in the title or the share text`);
  check(!/<img(?![^>]*\balt=)[^>]*>/.test(html), `${f}: every picture has alt text`);
  check(/<link rel="canonical" href="https:\/\/akshat270\.github\.io\/checklist-bridge\//.test(html), `${f}: names its canonical address`);
  check(!/<script[^>]+goatcounter/.test(html), `${f}: no analytics unless GOATCOUNTER_CODE is set`);
}

const index = read('index.html');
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

// The demo, the release bar and the analytics switch.
check(/id="nav-try"[^>]*hidden/.test(read('index.html')) && /nav-try/.test(fs.readFileSync(path.join(ROOT, 'site/site.js'), 'utf8')), 'the "Try it" menu link stays hidden until JavaScript shows it');
check(index.includes('id="demo"') && index.includes('demo.js') && fs.existsSync(path.join(out, 'demo.js')), 'the live demo is on the home page');
check(index.includes('data-version="' + latest.version + '"') && index.includes('id="announce-close"'), 'the release bar names the current version and can be dismissed');
check(index.includes('issues/new?title=Web%20page%20feedback&amp;body='), 'every page links to a pre-filled feedback issue');
const on = require('child_process').spawnSync(process.execPath, [path.join(ROOT, 'scripts/build-site.js'), out + '-on'], { encoding: 'utf8', env: { ...process.env, GOATCOUNTER_CODE: 'checklist-bridge' } });
const onHtml = on.status === 0 ? fs.readFileSync(path.join(out + '-on', 'index.html'), 'utf8') : '';
check(onHtml.includes('data-goatcounter="https://checklist-bridge.goatcounter.com/count"') && onHtml.includes('without cookies'), 'with GOATCOUNTER_CODE set, the page counts visits and says so');
const badCode = require('child_process').spawnSync(process.execPath, [path.join(ROOT, 'scripts/build-site.js'), out + '-bad'], { encoding: 'utf8', env: { ...process.env, GOATCOUNTER_CODE: '"><script>x' } });
check(badCode.status === 0 && /GOATCOUNTER_CODE/.test(badCode.stderr) && !/goatcounter/.test(fs.readFileSync(path.join(out + '-bad', 'index.html'), 'utf8').replace(/GoatCounter/g, '')), 'a bad GOATCOUNTER_CODE is reported and the page is built without analytics');
const spaced = require('child_process').spawnSync(process.execPath, [path.join(ROOT, 'scripts/build-site.js'), out + '-sp'], { encoding: 'utf8', env: { ...process.env, GOATCOUNTER_CODE: ' Checklist-Bridge\n' } });
check(spaced.status === 0 && fs.readFileSync(path.join(out + '-sp', 'index.html'), 'utf8').includes('https://checklist-bridge.goatcounter.com/count'), 'a code with spaces or capitals is tidied up and used');
fs.rmSync(out + '-bad', { recursive: true, force: true });
fs.rmSync(out + '-sp', { recursive: true, force: true });
fs.rmSync(out + '-on', { recursive: true, force: true });

// Docs come from the wiki: links between wiki pages become links between docs pages.
const gs = read('docs/getting-started.html');
check(!/href="(Getting-Started|Send-Now|Using-the-Checklist)/.test(gs) && gs.includes('href="send-now.html'), 'wiki links become docs links');
check(/<title>Send now · Checklist Bridge docs<\/title>/.test(read('docs/send-now.html')) && /<title>Away mode · /.test(read('docs/away-mode.html')), 'a docs page is titled after its heading')
check(read('docs/index.html').includes('href="getting-started.html"'), 'the docs home links to the other docs');
check(read('docs/privacy-and-safety.html').includes('<h1 id="privacy-and-safety">'), 'the privacy page is the wiki page');
const mdOut = markdown('# T\n\n1. one\n   ```\n   code <b>\n   ```\n2. two\n\n| a | b |\n|---|---|\n| `x` | y |\n\n## Same\n\n## Same\n');
check(/<ol><li>one\s*<pre><code>code &lt;b&gt;<\/code><\/pre><\/li><li>two<\/li><\/ol>/.test(mdOut), 'markdown: a list item can hold a code block, which is escaped');
check(mdOut.includes('<td><code>x</code></td>') && mdOut.includes('<th scope="col">a</th>'), 'markdown: tables');
check(mdOut.includes('id="same"') && mdOut.includes('id="same-2"'), 'markdown: repeated headings get different ids');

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
check(sm.includes('https://akshat270.github.io/checklist-bridge/</loc>') && sm.includes('changelog.html</loc>') && sm.includes('checklist-bridge/docs/</loc>') && sm.includes('docs/send-now.html</loc>'), 'the sitemap lists the home page, the changelog and the docs');
check(rb.includes('Sitemap: https://akshat270.github.io/checklist-bridge/sitemap.xml'), 'robots.txt points at the sitemap');

fs.rmSync(out, { recursive: true, force: true });
console.log(failed ? `\n${failed} FAILED` : '\nALL PASS');
process.exit(failed ? 1 : 0);
