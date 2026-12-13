#!/usr/bin/env node
// Builds the web page (site/) into a folder GitHub Pages can serve.
//   node scripts/build-site.js [out-dir]        (default: _site)
// It copies site/ and the pictures the page uses, fills in the current version from latest.json, turns
// CHANGELOG.md into changelog.html and the wiki/ pages into docs/*.html, so those never go stale.
// Uses no packages, only Node.
//
// Files in site/ whose names start with "_" are templates and partials, not pages:
//   _partials/<name>.html   included with {{>name}}
//   _doc.html               the template for every docs page
// Placeholders look like {{name}}. A page that uses one this script doesn't know is an error.
//
// Analytics are off unless the GOATCOUNTER_CODE environment variable is set and valid (the Pages workflow reads it from a
// repository variable of the same name). Then the page counts visits with GoatCounter, which sets no cookies.
const fs = require('fs'), path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SITE_URL = 'https://akshat270.github.io/checklist-bridge/';
const REPO_URL = 'https://github.com/Akshat270/checklist-bridge';
const REPO_RAW = REPO_URL + '/raw/main/';

// Pictures from docs/ and media/ that the page uses; they are copied to img/.
const IMAGES = [
  'docs/checklist-dark.png', 'docs/checklist-light.png', 'docs/checklist-steps.png',
  'docs/checklist-decide.png', 'docs/checklist-shared.png', 'docs/video-preview.gif', 'media/icon.png',
];
// Wiki pages that stay on GitHub: they are for the people who work on the project.
const WIKI_ONLY = new Set(['Contributing', 'Releasing']);

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- Inline text: **bold**, *italic*, `code` and [links](url) ----------
function inline(text, rewrite) {
  const codes = [];
  let s = esc(text).replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, url) => {
    if (!/^(https?:\/\/|#|[\w./#-]+$)/.test(url)) return m;       // never a javascript: or data: link
    return `<a href="${rewrite ? rewrite(url) : url}">${label}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*\w])\*([^*]+)\*(?![*\w])/g, '$1<i>$2</i>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`);
}

const plain = (s) => s.replace(/`([^`]*)`/g, '$1').replace(/\*\*?([^*]+)\*\*?/g, '$1').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
const slug = (s) => plain(s).toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s+/g, '-');

// ---------- Markdown blocks: headings, paragraphs, lists, tables, code ----------
// Enough of Markdown for the changelog and the wiki. `ctx.rewrite` fixes links; `ctx.ids` keeps heading ids unique.
function blocks(lines, ctx) {
  const out = [];
  const isFence = (l) => /^```/.test(l);
  const isHeading = (l) => /^#{1,4}\s+\S/.test(l);
  const isItem = (l) => /^([-*]|\d+\.)\s+/.test(l);
  const isTableAt = (i) => /^\|/.test(lines[i] || '') && /^\|[\s:|-]+\|?\s*$/.test(lines[i + 1] || '');
  const startsBlock = (i) => isFence(lines[i]) || isHeading(lines[i]) || isItem(lines[i]) || isTableAt(i);
  const cells = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (isFence(line)) {
      const code = [];
      for (i++; i < lines.length && !isFence(lines[i]); i++) code.push(lines[i]);
      i++;
      out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`);
    } else if (isHeading(line)) {
      const m = /^(#{1,4})\s+(.+?)\s*$/.exec(line);
      let id = slug(m[2]), n = 1;
      while (ctx.ids.has(id)) id = `${slug(m[2])}-${++n}`;
      ctx.ids.add(id);
      if (m[1].length === 1 && !ctx.title) ctx.title = plain(m[2]);
      out.push(`<h${m[1].length} id="${id}">${inline(m[2], ctx.rewrite)}</h${m[1].length}>`);
      i++;
    } else if (isTableAt(i)) {
      const head = cells(lines[i]);
      const rows = [];
      for (i += 2; i < lines.length && /^\|/.test(lines[i]); i++) rows.push(cells(lines[i]));
      const th = head.map((c) => `<th scope="col">${inline(c, ctx.rewrite)}</th>`).join('');
      const body = rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c, ctx.rewrite)}</td>`).join('')}</tr>`).join('');
      out.push(`<div class="tablewrap"><table><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table></div>`);
    } else if (isItem(line)) {
      const ordered = /^\d+\./.test(line);
      const items = [];
      while (i < lines.length && isItem(lines[i])) {
        const m = /^([-*]|\d+\.)\s+(.*)$/.exec(lines[i]);
        const width = m[1].length + 1;
        const body = [m[2]];
        for (i++; i < lines.length; i++) {
          const l = lines[i];
          if (!l.trim()) { if (/^\s{2,}\S/.test(lines[i + 1] || '')) { body.push(''); continue; } break; }
          if (/^\s{2,}/.test(l)) body.push(l.slice(Math.min(width, l.match(/^\s*/)[0].length)));
          else if (!isItem(l) && !isHeading(l) && !isFence(l) && body[body.length - 1] !== '') body.push(l);
          else break;
        }
        let html = blocks(body, ctx);
        if (/^<p>/.test(html) && html.indexOf('<p>', 3) < 0) html = html.replace(/^<p>([\s\S]*?)<\/p>/, '$1');
        items.push(`<li>${html}</li>`);
      }
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.join('')}</${ordered ? 'ol' : 'ul'}>`);
    } else {
      const para = [line.trim()];
      for (i++; i < lines.length && lines[i].trim() && !startsBlock(i); i++) para.push(lines[i].trim());
      out.push(`<p>${inline(para.join(' '), ctx.rewrite)}</p>`);
    }
  }
  return out.join('\n');
}

// `ctx` is filled in as it goes (ctx.title is the first h1), so the caller must pass the object it will read from.
function markdown(text, ctx = {}) {
  ctx.ids = new Set();
  return blocks(text.split(/\r?\n/), ctx);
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

// ---------- Docs pages, from wiki/ ----------
const wikiFile = (name) => name.toLowerCase();                       // Getting-Started -> getting-started
const docHref = (name) => (name === 'Home' ? 'index.html' : `${wikiFile(name)}.html`);

// The sidebar order and group names come from wiki/_Sidebar.md.
function wikiNav() {
  const groups = [];
  for (const line of fs.readFileSync(path.join(ROOT, 'wiki/_Sidebar.md'), 'utf8').split(/\r?\n/)) {
    const g = /^\*\*([^[*]+)\*\*\s*$/.exec(line);
    const l = /^-\s+\[([^\]]+)\]\(([\w-]+)\)/.exec(line);
    if (g) groups.push({ name: g[1], pages: [] });
    else if (l && groups.length && !WIKI_ONLY.has(l[2])) groups[groups.length - 1].pages.push({ title: l[1], name: l[2] });
  }
  return groups.filter((g) => g.pages.length);
}

function docRewrite(url) {
  if (/^(https?:\/\/|#)/.test(url)) return url;
  const [name, hash] = url.split('#');
  if (!fs.existsSync(path.join(ROOT, 'wiki', name + '.md'))) return url;
  if (WIKI_ONLY.has(name)) return `${REPO_URL}/wiki/${name}${hash ? '#' + hash : ''}`;
  return docHref(name) + (hash ? '#' + hash : '');
}

// ---------- Templates ----------
function fill(template, vars, partials) {
  let s = template;
  for (let n = 0; n < 5 && /\{\{>/.test(s); n++) {
    s = s.replace(/\{\{>(\w+)\}\}/g, (m, k) => {
      if (!(k in partials)) throw new Error(`Unknown partial ${m}`);
      return partials[k];
    });
  }
  return s.replace(/\{\{(\w+)\}\}/g, (m, k) => {
    if (!(k in vars)) throw new Error(`Unknown placeholder ${m}`);
    return vars[k];
  });
}

function build(outDir) {
  const OUT = path.resolve(outDir || process.argv[2] || path.join(ROOT, '_site'));
  const latest = JSON.parse(fs.readFileSync(path.join(ROOT, 'latest.json'), 'utf8'));
  // A repository variable often arrives with a stray space, newline or capital. Tidy it; if it still isn't a valid
  // GoatCounter code, skip analytics rather than stop the whole page from publishing.
  let code = (process.env.GOATCOUNTER_CODE || '').trim().toLowerCase();
  if (code && !/^[a-z0-9-]{1,40}$/.test(code)) {
    console.error('GOATCOUNTER_CODE can only hold letters, numbers and hyphens, so the page is built without visit counts.');
    code = '';
  }
  const common = {
    site: SITE_URL,
    version: esc(latest.version),
    notes: esc(latest.notes || ''),
    vsix: REPO_RAW + latest.vsix,
    changelog: changelogHtml(fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8')),
    analytics: code ? `<script data-goatcounter="https://${code}.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>` : '',
    analytics_note: code ? ' This page counts visits with GoatCounter, without cookies or personal data.' : '',
  };

  const partials = {};
  const pdir = path.join(ROOT, 'site', '_partials');
  for (const f of fs.readdirSync(pdir)) partials[f.replace(/\.html$/, '')] = fs.readFileSync(path.join(pdir, f), 'utf8');

  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT, 'img'), { recursive: true });
  fs.mkdirSync(path.join(OUT, 'docs'), { recursive: true });

  const pages = [];   // [path under OUT]
  const write = (rel, template, vars) => {
    const canonical = SITE_URL + rel.replace(/(^|\/)index\.html$/, '$1');
    const feedback = `${REPO_URL}/issues/new?title=${encodeURIComponent('Web page feedback')}&body=${encodeURIComponent(`About this page: ${canonical}\n\nWhat I saw, or what I'd like to see:\n`)}`;
    const all = { ...common, root: rel.includes('/') ? '../' : '', canonical, feedback, description: '', ...vars };
    all.feedback = esc(all.feedback);
    fs.writeFileSync(path.join(OUT, rel), fill(template, all, partials));
    pages.push(rel);
  };

  // The top-level pages.
  const titles = {
    'index.html': ['Checklist Bridge: a checklist for every Claude Code chat', 'Give every Claude Code chat its own checklist of manual tasks and questions for later, in VS Code or right inside Claude Code. Claude sees only what you share. Free and open source.'],
    'changelog.html': ['Changelog · Checklist Bridge', 'What changed in each version of Checklist Bridge, the checklist for every Claude Code chat.'],
  };
  for (const f of fs.readdirSync(path.join(ROOT, 'site'))) {
    const src = path.join(ROOT, 'site', f);
    if (f.startsWith('_') || !fs.statSync(src).isFile()) continue;
    if (f.endsWith('.html')) {
      const [title, description] = titles[f] || [f, ''];
      write(f, fs.readFileSync(src, 'utf8'), { title: esc(title), description: esc(description) });
    } else fs.copyFileSync(src, path.join(OUT, f));
  }
  for (const rel of IMAGES) fs.copyFileSync(path.join(ROOT, rel), path.join(OUT, 'img', path.basename(rel)));

  // The docs: one page per wiki page.
  const nav = wikiNav();
  const docTemplate = fs.readFileSync(path.join(ROOT, 'site', '_doc.html'), 'utf8');
  const docNames = ['Home', ...nav.flatMap((g) => g.pages.map((p) => p.name))];
  for (const name of docNames) {
    const ctx = { rewrite: docRewrite };
    const content = markdown(fs.readFileSync(path.join(ROOT, 'wiki', name + '.md'), 'utf8'), ctx);
    const here = docHref(name);
    const sidebar = [`<a href="index.html"${name === 'Home' ? ' aria-current="page"' : ''}>Docs home</a>`]
      .concat(nav.map((g) => `<h2>${esc(g.name)}</h2><ul>${g.pages.map((p) =>
        `<li><a href="${docHref(p.name)}"${docHref(p.name) === here ? ' aria-current="page"' : ''}>${esc(p.title)}</a></li>`).join('')}</ul>`)).join('\n');
    const firstPara = /<p>([\s\S]*?)<\/p>/.exec(content);
    const description = firstPara ? firstPara[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').slice(0, 200) : '';
    const listed = nav.flatMap((g) => g.pages).find((p) => p.name === name);
    const title = name === 'Home' ? 'Documentation' : ctx.title || (listed && listed.title) || name.replace(/-/g, ' ');
    write('docs/' + here, docTemplate, { title: esc(`${title} · Checklist Bridge docs`), description: esc(description), content, sidebar, edit: `${REPO_URL}/blob/main/wiki/${name}.md` });
  }

  const today = new Date().toISOString().slice(0, 10);
  const urls = pages.sort().map((f) => SITE_URL + f.replace(/(^|\/)index\.html$/, '$1'));
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'),
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n') + '\n</urlset>\n');
  fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`);
  fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
  return { out: OUT, pages };
}

if (require.main === module) {
  const r = build();
  console.log(`Built ${r.pages.length} pages into ${path.relative(process.cwd(), r.out) || '.'}`);
}
module.exports = { build, changelogHtml, inline, markdown };
