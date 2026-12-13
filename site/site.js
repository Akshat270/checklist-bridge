// Three small things: the light/dark toggle, the copy buttons and the release bar. The page works without this file.
(function () {
  var root = document.documentElement;

  // The demo needs JavaScript, so its menu link only shows when JavaScript runs.
  var tryLink = document.getElementById('nav-try');
  if (tryLink) tryLink.hidden = false;

  var toggle = document.getElementById('theme');
  if (toggle) toggle.addEventListener('click', function () {
    var dark = root.dataset.theme ? root.dataset.theme === 'dark' : !matchMedia('(prefers-color-scheme: light)').matches;
    var next = dark ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('cb-theme', next); } catch (e) {}
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = next === 'light' ? '#ffffff' : '#1f1f1f';
  });

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? resolve() : reject(); } catch (e) { reject(e); } finally { ta.remove(); }
    });
  }

  // One listener for every copy button, including the ones the demo draws later.
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('button[data-copy]');
    if (!btn) return;
    var label = btn.querySelector('span');
    var idle = btn.getAttribute('data-idle') || (label ? label.textContent : '');
    btn.setAttribute('data-idle', idle);
    copyText(btn.dataset.copy).then(function () {
      btn.classList.add('copied');
      if (label) label.textContent = 'Copied';
    }, function () {
      if (label) label.textContent = 'Press Ctrl+C';
    }).then(function () {
      setTimeout(function () { btn.classList.remove('copied'); if (label) label.textContent = idle; }, 1800);
    });
  });

  // The "new version" bar shows until it is dismissed, and comes back with the next version.
  var bar = document.getElementById('announce');
  if (bar) {
    var seen = '';
    try { seen = localStorage.getItem('cb-announce') || ''; } catch (e) {}
    if (seen !== bar.dataset.version) bar.hidden = false;
    var close = document.getElementById('announce-close');
    if (close) close.addEventListener('click', function () {
      bar.hidden = true;
      try { localStorage.setItem('cb-announce', bar.dataset.version); } catch (e) {}
    });
  }
})();
