#!/usr/bin/env node
// Builds the web page (site/) into a folder GitHub Pages can serve.
//   node scripts/build-site.js [out-dir]        (default: _site)
// It copies site/ and the pictures the page uses, fills in the current version from latest.json, and turns
// CHANGELOG.md into changelog.html, so those two never go stale. Uses no packages, only Node.
const fs = require('fs'), path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '_site'));
const SITE_URL = 'https://akshat270.github.io/checklist-bridge/';
const REPO_RAW = 'https://github.com/Akshat270/checklist-bridge/raw/main/';

// Pictures from docs/ and media/ that the page uses, and the name they get under img/.
const IMAGES = [
  ['docs/checklist-dark.png'], ['docs/checklist-light.png'], ['docs/checklist-steps.png'],
  ['docs/checklist-decide.png'], ['docs/checklist-shared.png'], ['docs/video-preview.gif'],
  ['media/icon.png'],
];

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// The few kinds of inline text the changelog uses: **bold**, *italic*, `code` and [links](url).
function inline(text) {
  const codes = [];
  let s = esc(text).replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, url) => (/^(https?:\/\/|#|[\w./-]+$)/.test(url) ? `<a href="${url}">${label}</a>` : m));
  s = s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*\w])\*([^*]+)\*(?![*\w])/g, '$1<i>$2</i>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`);
}

function changelogHtml(md) {
  const out = [];
  let open = false;
  const close = () => { if (open) out.push('</ul></section>'); open = false; };
  for (const line of md.split(/\r?\n/)) {
    const h = /^##\s+(.+?)\s*$/.exec(line);
    if (h) {
      close();
      const name = h[1];
      const id = 'v' + name.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
      const label = /^unreleased$/i.test(name) ? 'Coming in the next version' : `Version ${esc(name)}`;
      out.push(`<section class="release" id="${id}"><h2>${label}</h2><ul>`);
      open = true;
    } else if (open && /^-\s+/.test(line)) {
      out.push(`<li>${inline(line.replace(/^-\s+/, ''))}</li>`);
    }
  }
  close();
  return out.join('\n    ');
}

function fill(template, vars) {
  return template.replace(/\{\{(\w+)\}\}/g, (m, k) => {
    if (!(k in vars)) throw new Error(`Unknown placeholder ${m} in the page`);
    return vars[k];
  });
}

function build() {
  const latest = JSON.parse(fs.readFileSync(path.join(ROOT, 'latest.json'), 'utf8'));
  const vars = {
    site: SITE_URL,
    version: esc(latest.version),
    vsix: REPO_RAW + latest.vsix,
    changelog: changelogHtml(fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')),
  };

  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT, 'img'), { recursive: true });

  for (const f of fs.readdirSync(path.join(ROOT, 'site'))) {
    const src = path.join(ROOT, 'site', f);
    if (!fs.statSync(src).isFile()) continue;
    if (f.endsWith('.html')) fs.writeFileSync(path.join(OUT, f), fill(fs.readFileSync(src, 'utf8'), vars));
    else fs.copyFileSync(src, path.join(OUT, f));
  }
  for (const [rel] of IMAGES) fs.copyFileSync(path.join(ROOT, rel), path.join(OUT, 'img', path.basename(rel)));

  const pages = fs.readdirSync(OUT).filter((f) => f.endsWith('.html')).sort();
  const today = new Date().toISOString().slice(0, 10);
  const urls = pages.map((f) => SITE_URL + (f === 'index.html' ? '' : f));
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'),
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n') + '\n</urlset>\n');
  fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`);
  fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
  return { out: OUT, pages };
}

if (require.main === module) {
  const r = build();
  console.log(`Built ${r.pages.join(', ')} into ${path.relative(process.cwd(), r.out) || '.'}`);
}
module.exports = { build, changelogHtml, inline };
