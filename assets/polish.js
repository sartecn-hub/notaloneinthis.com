/* Polish for the reading pages. Glossary: turns each word into a compact
   tap-to-open tile, adds A-Z letter chips and an Open all / Close all button.
   Without JavaScript every definition simply stays visible. */
(function () {
  var grid = document.querySelector('.gl-grid');
  if (!grid) return;
  var es = (document.documentElement.lang || '').indexOf('es') === 0;
  var cards = Array.prototype.slice.call(grid.querySelectorAll('.gl-card'));

  cards.forEach(function (c) {
    var h = c.querySelector('h2'); if (!h) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = h.textContent;
    b.setAttribute('aria-expanded', 'false');
    h.textContent = '';
    h.appendChild(b);
    b.addEventListener('click', function () { set(c, !c.classList.contains('open')); });
  });
  function set(c, open) {
    c.classList.toggle('open', open);
    var b = c.querySelector('h2 button'); if (b) b.setAttribute('aria-expanded', String(open));
  }

  // A-Z chips: one per first letter that has words
  var bar = document.createElement('nav');
  bar.className = 'gl-letters';
  bar.setAttribute('aria-label', es ? 'Saltar a una letra' : 'Jump to a letter');
  var seen = {};
  cards.forEach(function (c) {
    var t = (c.querySelector('h2').textContent || '').trim();
    var L = t.normalize ? t.normalize('NFD').charAt(0).toUpperCase() : t.charAt(0).toUpperCase();
    if (!/[A-Z]/.test(L) || seen[L]) return;
    seen[L] = true;
    var a = document.createElement('a');
    a.href = '#' + c.id; a.textContent = L;
    a.addEventListener('click', function (e) {
      e.preventDefault(); set(c, true);
      c.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.replaceState(null, '', '#' + c.id);
    });
    bar.appendChild(a);
  });
  var all = document.createElement('button');
  all.type = 'button'; all.className = 'gl-all';
  var openTxt = es ? 'Abrir todas' : 'Open all', closeTxt = es ? 'Cerrar todas' : 'Close all';
  all.textContent = openTxt;
  all.addEventListener('click', function () {
    var open = all.textContent === openTxt;
    cards.forEach(function (c) { set(c, open); });
    all.textContent = open ? closeTxt : openTxt;
  });
  bar.appendChild(all);
  grid.parentNode.insertBefore(bar, grid);

  document.body.classList.add('gl-ready');

  // search: open every match while typing, close them again when cleared
  var q = document.getElementById('gl-search');
  if (q) q.addEventListener('input', function () {
    var v = q.value.trim();
    cards.forEach(function (c) { set(c, !!v && !c.hidden); });
  });

  // a link straight to a word opens it
  function fromHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    var c = id && document.getElementById(id);
    if (c && c.classList.contains('gl-card')) { set(c, true); c.scrollIntoView({ block: 'start' }); }
  }
  fromHash();
  window.addEventListener('hashchange', fromHash);
})();
