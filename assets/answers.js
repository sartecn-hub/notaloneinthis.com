// Plain-answer pages: add a pair of cara's photos partway down (EN + ES).
// Each entry: [insert before this prose-block (1 = first), photo A, photo B, EN line, ES line]
(function () {
  var es = (document.documentElement.lang || '').indexOf('es') === 0;
  var page = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  var PAIRS = {
    'overdose-signs-what-to-do': [3, 'chicago-river', 'harbor-sunset', 'Calling saves lives.', 'Llamar salva vidas.'],
    'alcohol-withdrawal-how-long': [3, 'foggy-pines', 'waterfall', 'It gets better.', 'Esto mejora.'],
    'iop-vs-php-vs-inpatient': [2, 'pond-chairs', 'balcony-bench', 'Care that fits your life.', 'Ayuda que se adapta a tu vida.'],
    'help-family-member-addiction': [3, 'signs-fence', 'lake-overlook', '', ''],
    'is-my-drinking-a-problem': [3, 'stacked-stones', 'rock-path', 'One honest step at a time.', 'Un paso honesto a la vez.'],
    'taking-a-break-from-drinking': [3, 'skyline-sunset', 'pond-chairs', 'Your evenings, your way.', 'Tus noches, a tu manera.'],
    'alcohol-and-sleep': [2, 'breathing-bg', 'foggy-pines', 'Rest that actually restores.', 'Un descanso que de verdad descansa.'],
    'weed-and-anxiety': [3, 'waterfall', 'stacked-stones', 'Calm without the rebound.', 'Calma sin el rebote.'],
    'drug-resources': [0, 'lake-overlook', 'chicago-river', 'Help is close by.', 'La ayuda está cerca.']
  };
  var p = PAIRS[page];
  if (!p) return;
  var base = es ? '../images/' : 'images/';
  var ext = function (name) { return name === 'stacked-stones' ? '.jpg' : '.webp'; };
  var line = es ? p[4] : p[3];
  var html = '<div class="ans-photos' + (p[0] % 2 ? ' flip' : '') + '" aria-hidden="true">' +
    '<figure><img src="' + base + p[1] + ext(p[1]) + '" alt="" loading="lazy" decoding="async" />' +
    (line ? '<figcaption>' + line + '</figcaption>' : '') + '</figure>' +
    '<figure><img src="' + base + p[2] + ext(p[2]) + '" alt="" loading="lazy" decoding="async" /></figure></div>';
  var prose = document.querySelector('.prose');
  if (!prose) return;
  var target = p[0] ? prose.querySelectorAll(':scope > .prose-block')[p[0] - 1] : prose.querySelector(':scope > .ans-quick');
  if (target) target.insertAdjacentHTML('beforebegin', html);
  else prose.insertAdjacentHTML('beforeend', html);

  // Fold each answer section into a tap-to-open tile (the first one starts open),
  // the compact style cara likes. Sources, notes and "More answers" stay as they are.
  var blocks = Array.prototype.slice.call(prose.querySelectorAll(':scope > .prose-block'));
  var n = 0;
  blocks.forEach(function (b) {
    var h = b.querySelector(':scope > h2');
    if (!h || b.querySelector('.ans-more')) return;
    var d = document.createElement('details');
    d.className = 'ans-fold';
    if (n++ === 0) d.open = true;
    var sm = document.createElement('summary');
    var t = document.createElement('h2');
    t.className = 'ans-fold-t';
    t.innerHTML = h.innerHTML;
    sm.appendChild(t);
    d.appendChild(sm);
    h.remove();
    b.parentNode.insertBefore(d, b);
    b.classList.remove('sp-reveal');
    b.classList.add('sp-in', 'ans-fold-panel');
    d.appendChild(b);
  });
  var el = prose.querySelector('.ans-photos');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es2) { es2.forEach(function (e) { if (e.isIntersecting) { el.classList.add('sp-in'); io.disconnect(); } }); }, { threshold: 0.2 });
    io.observe(el);
  } else { el.classList.add('sp-in'); }
})();
