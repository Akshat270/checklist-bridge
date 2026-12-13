// Two small things: the light/dark toggle, and the copy buttons. The page works without this file.
(function () {
  var root = document.documentElement;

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

  document.querySelectorAll('button[data-copy]').forEach(function (btn) {
    var label = btn.querySelector('span');
    var idle = label ? label.textContent : '';
    btn.addEventListener('click', function () {
      copyText(btn.dataset.copy).then(function () {
        btn.classList.add('copied');
        if (label) label.textContent = 'Copied';
      }, function () {
        if (label) label.textContent = 'Press Ctrl+C';
      }).then(function () {
        setTimeout(function () { btn.classList.remove('copied'); if (label) label.textContent = idle; }, 1800);
      });
    });
  });
})();
