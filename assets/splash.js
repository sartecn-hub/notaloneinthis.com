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
  // 5. Soft edges: each section's faded background photo fades to nothing
  //    exactly at the section's top and bottom edge, wherever the photo has
  //    drifted to, so no hard line shows between sections.
  var fadeEls = Array.prototype.slice.call(document.querySelectorAll('#start, #facts, #resources, #expect, #suggest, .page-hero, .hero-wrap'));
  if (fadeEls.length) {
    var fadeTick = false;
    var fadeAll = function () {
      fadeTick = false;
      var vh = window.innerHeight;
      fadeEls.forEach(function (el) {
        var pseudo = el.classList.contains('hero-wrap') ? '::before' : '::after';
        var cs = getComputedStyle(el, pseudo);
        if (!cs || cs.content === 'none') return;
        var r = el.getBoundingClientRect();
        var h = r.height;
        // same drift the page's own photo script uses
        var py = reduce ? 0 : (r.top + 300 - vh / 2) * -0.12;
        if (!reduce && (r.bottom < -200 || r.top > vh + 200)) py = parseFloat(el.style.getPropertyValue('--py')) || 0;
        var t = (parseFloat(cs.top) || 0) + py;      // photo's top, measured from the section's top
        var boxH = parseFloat(cs.height) || h;
        var a = Math.max(-t, 0), d = Math.min(h - t, boxH); // visible part of the photo, in its own box
        h = d - a;
        var fTop = el.classList.contains('page-hero') ? Math.min(h * 0.3, 140) : Math.min(h * 0.35, 220);
        var fBot = Math.min(h * 0.4, 240);
        el.style.setProperty('--sm-a', a.toFixed(1) + 'px');
        el.style.setProperty('--sm-b', (a + fTop).toFixed(1) + 'px');
        el.style.setProperty('--sm-c', Math.max(a + fTop, d - fBot).toFixed(1) + 'px');
        el.style.setProperty('--sm-d', d.toFixed(1) + 'px');
      });
    };
    var fadeSoon = function () { if (!fadeTick) { fadeTick = true; requestAnimationFrame(fadeAll); } };
    window.addEventListener('scroll', fadeSoon, { passive: true });
    window.addEventListener('resize', fadeSoon);
    window.addEventListener('load', fadeSoon);
    if ('ResizeObserver' in window) { var ro = new ResizeObserver(fadeSoon); fadeEls.forEach(function (el) { ro.observe(el); }); }
    fadeAll();
  }
  // 6. More nature: each page gets one wide, green-graded photo that rests
  //    just above the footer, plus a clearer photo in its header. Photos are
  //    cara's picks; the homepage keeps its own trio, so it is left out.
  var page = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
  var PHOTOS = {
    'about': ['', 'friends-hug'],
    'alcohol-and-sleep': ['', 'lake-sunset'],
    'alcohol-withdrawal-how-long': ['', 'grass-mountains'],
    'chicago-resources': ['', 'skyline-sunset', '#peer', 'friends-run'],
    'clinics': ['', 'chicago-aerial'],
    'counter': ['', 'grass-mountains'],
    'crisis-card': ['', 'signs-fence'],
    'detox-no-insurance-chicago': ['', 'chicago-aerial'],
    'drug-resources': ['lake-sunset', 'grass-mountains'],
    'free-narcan-chicago': ['', 'skyline-sunset'],
    'glossary': ['', 'pond-chairs'],
    'help-family-member-addiction': ['', 'friends-hug'],
    'illinois-medicaid-rehab': ['', 'chicago-aerial'],
    'iop-vs-php-vs-inpatient': ['', 'grass-mountains'],
    'is-my-drinking-a-problem': ['', 'lake-sunset'],
    'mocktail': ['', 'friends-run'],
    'overdose-signs-what-to-do': ['', 'lake-sunset'],
    'privacy': ['', 'grass-mountains'],
    'questions': ['grass-mountains', 'lake-sunset'],
    'resources': ['chicago-aerial', 'grass-mountains', '#meetings', 'friends-hug'],
    'drink-check': ['pond-chairs', 'grass-mountains'],
    'say-no': ['', 'friends-run'],
    'start-here': ['lake-sunset', 'signs-fence'],
    'suboxone-mat-chicago': ['', 'skyline-sunset'],
    'suggest': ['', 'lake-sunset'],
    'taking-a-break-from-drinking': ['', 'friends-run'],
    'tools': ['pond-chairs', 'lake-sunset'],
    'weed-and-anxiety': ['', 'grass-mountains'],
    'free-rehab-chicago': ['chicago-aerial', 'grass-mountains', '#qa-src', 'friends-run'],
    'aa-na-meetings-chicago': ['skyline-sunset', 'pond-chairs', '#qa-src', 'friends-hug'],
    'how-to-use-narcan': ['chicago-river', 'lake-sunset', '#qa-src', 'signs-fence'],
    'sober-living-chicago': ['pond-chairs', 'friends-hug', '#qa-src', 'balcony-bench'],
    'how-to-quit-drinking': ['lake-sunset', 'friends-run', '#qa-src', 'waterfall'],
    'rehab-and-your-job': ['chicago-riverwalk', 'grass-mountains', '#qa-src', 'rock-path']
  };
  var pick = PHOTOS[page];
  if (pick) {
    var base = es ? '../images/' : 'images/';
    if (hero) {
      hero.classList.add('nt-hero');
      if (pick[0]) hero.style.setProperty('--nt-hero', 'url("' + new URL(base + pick[0] + '.webp', location.href).href + '")');
    }
    var foot = document.querySelector('footer');
    if (foot && pick[1]) {
      var line = es ? 'Respira hondo. <em>Estamos contigo.</em>' : 'Take a slow breath. <em>You are not alone in this.</em>';
      // the signs photo already says it, so it gets no line on top
      if (pick[1] === 'signs-fence') line = '';
      foot.insertAdjacentHTML('beforebegin', band(pick[1], line, ''));
    }
    // a few community pages also get one photo partway down
    var mid = pick[2] && document.querySelector(pick[2]);
    if (mid && pick[3]) mid.insertAdjacentHTML('beforebegin', band(pick[3], '', ' nt-mid'));
  }
  function band(photo, line, extra) {
    return '<div class="nt-band nt-' + photo + extra + '" aria-hidden="true"><div class="nt-band-photo">' +
      '<img src="' + (es ? '../images/' : 'images/') + photo + '.webp" alt="" loading="lazy" decoding="async" /></div>' +
      (line ? '<p class="nt-band-line">' + line + '</p>' : '') + '</div>';
  }
})();
