/* Small, calm touches that echo the homepage welcome screen.
   Nothing here is saved or sent anywhere. */
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var es = document.documentElement.lang === 'es';

  // 1. Glows and a few falling petals in each page header.
  var hero = document.querySelector('.page-hero');
  if (hero) {
    var petal = '<svg viewBox="0 0 20 28" aria-hidden="true" focusable="false"><path d="M10 2 C 18 8, 18 20, 10 26 C 2 20, 2 8, 10 2 Z" fill="#F5A3BF" fill-opacity="0.55" stroke="#F5A3BF" stroke-width="1.5"/></svg>';
    var bits = '<div class="sp-sky" aria-hidden="true"><div class="sp-glow g1"></div><div class="sp-glow g2"></div><div class="sp-glow g3"></div></div>';
    if (!reduce) bits += ['p1', 'p2', 'p3'].map(function (p) { return '<div class="sp-petal ' + p + '" aria-hidden="true">' + petal + '</div>'; }).join('');
    hero.insertAdjacentHTML('afterbegin', bits);
  }

  // 2. Thin green reading bar, and a back-to-top button on long pages.
  var bar = document.createElement('div');
  bar.className = 'sp-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  var top = document.createElement('button');
  top.type = 'button';
  top.className = 'sp-top';
  top.setAttribute('aria-label', es ? 'Volver arriba' : 'Back to top');
  top.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  document.body.appendChild(top);
  var ticking = false;
  function onScroll() {
    ticking = false;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var y = window.scrollY || window.pageYOffset;
    bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
    top.classList.toggle('show', y > window.innerHeight * 1.2);
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // 3. A soft ripple where a button is tapped.
  if (!reduce) {
    document.addEventListener('pointerdown', function (e) {
      var b = e.target.closest && e.target.closest('.btn-primary, .btn-rose, .btn-outline, .nav-cta, .boom-btn, .sp-top');
      if (!b) return;
      var r = b.getBoundingClientRect();
      var s = Math.max(r.width, r.height) * 2;
      var d = document.createElement('span');
      d.className = 'sp-ripple';
      d.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + (e.clientX - r.left - s / 2) + 'px;top:' + (e.clientY - r.top - s / 2) + 'px';
      b.classList.add('sp-ripple-host');
      b.appendChild(d);
      setTimeout(function () { d.remove(); }, 650);
    });
  }

  // 4. Cards and sections fade up gently as they scroll into view.
  if (!reduce && 'IntersectionObserver' in window) {
    var els = document.querySelectorAll('main .home-card, main .res-card, main .value-card, main .fact-card, main .aa-card, main .go-item, main .gl-card, main .ctr-card, main .section h2, main .prose-block, main .photo-strip-item');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('sp-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    var vh = window.innerHeight;
    Array.prototype.forEach.call(els, function (el, i) {
      if (el.getBoundingClientRect().top < vh) return; // already on screen: leave as is
      el.classList.add('sp-reveal');
      el.style.transitionDelay = ((i % 4) * 70) + 'ms';
      io.observe(el);
    });
  }
})();
