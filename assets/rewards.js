/* Gentle rewards for notaloneinthis.com
   1) Milestone badges on the day counter (1 day, 1 week, 30 days, 90 days, 1 year)
   2) Toolkit stamps: each tool you try lights up a stamp; trying them all
      unlocks the "Full toolkit" badge.
   Everything is saved only in this browser (localStorage). Nothing is sent
   anywhere. Badges you earn stay yours, even if you start your count again. */
(function () {
  var es = (document.documentElement.lang || '').slice(0, 2) === 'es';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function get(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var S = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var ICON = {
    sprout: S + '<path d="M12 21v-9"/><path d="M12 12C12 8 9 5 4 5c0 4 3 7 8 7z"/><path d="M12 14c0-3 2.5-6 7-6 0 3.5-2.5 6-7 6z"/></svg>',
    sun: S + '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: S + '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
    mountain: S + '<path d="M3 20l6.5-11 4 6.5L16 12l5 8z"/><path d="M8 11.5l1.5 1.5 1.5-1.5"/></svg>',
    star: S + '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
    wave: S + '<path d="M2 12c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2 5-1.5"/><path d="M2 17c2.5-3 5-3 7.5 0s5 3 7.5 0 3.5-2 5-1.5"/></svg>',
    count: S + '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    card: S + '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h6M7 14h10"/></svg>',
    bubble: S + '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.4A8 8 0 1 1 21 12z"/></svg>',
    glass: S + '<path d="M5 4h14l-7 8z"/><path d="M12 12v8M8 20h8"/></svg>',
    seal: S + '<circle cx="12" cy="9" r="6"/><path d="M9 9l2 2 4-4"/><path d="M8.5 14L7 21l5-2.5L17 21l-1.5-7"/></svg>',
    lock: S + '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>'
  };

  var T = es ? {
    badges: 'Tus insignias', earned: 'Ganada', still: 'Sigue siendo tuya', tomorrow: 'mañana', inDays: function (n) { return 'en ' + n + ' días'; },
    newBadge: function (l) { return '¡Nueva insignia: ' + l + '!'; },
    stampsH: 'Tus sellos', stampsP: 'Cada herramienta que pruebas enciende un sello. Pruébalas todas y gana la insignia de kit completo.',
    count: function (a, b) { return a + ' de ' + b + ' probadas'; }, none: 'Toca una herramienta para conseguir tu primer sello.',
    fullH: 'Kit completo', fullOff: 'Prueba todas las herramientas para ganarla.', fullOn: 'Las probaste todas. Eso es cuidarte.',
    private: 'Se guarda solo en este dispositivo.', tried: 'Probada',
    stamp: function (l) { return 'Sello ganado: ' + l; }, see: 'Ver mis sellos', fullToast: '¡Kit completo desbloqueado!'
  } : {
    badges: 'Your badges', earned: 'Earned', still: 'Still yours', tomorrow: 'tomorrow', inDays: function (n) { return 'in ' + n + ' days'; },
    newBadge: function (l) { return 'New badge: ' + l + '!'; },
    stampsH: 'Your stamps', stampsP: 'Every tool you try lights up a stamp. Try them all to unlock the Full toolkit badge.',
    count: function (a, b) { return a + ' of ' + b + ' tried'; }, none: 'Tap any tool to get your first stamp.',
    fullH: 'Full toolkit', fullOff: 'Try every tool to unlock it.', fullOn: 'You tried them all. That is taking care of yourself.',
    private: 'Saved only on this device.', tried: 'Tried',
    stamp: function (l) { return 'Stamp earned: ' + l; }, see: 'See my stamps', fullToast: 'Full toolkit unlocked!'
  };

  var MILES = es
    ? [[1, '1 día', 'sprout'], [7, '1 semana', 'sun'], [30, '30 días', 'moon'], [90, '90 días', 'mountain'], [365, '1 año', 'star']]
    : [[1, '1 day', 'sprout'], [7, '1 week', 'sun'], [30, '30 days', 'moon'], [90, '90 days', 'mountain'], [365, '1 year', 'star']];

  var TOOLS = [
    { id: 'breathe', sec: 'breathe-break', icon: 'wave', en: 'Breathe', es: 'Respira' },
    { id: 'counter', sec: 'counter-break', icon: 'count', en: 'Day counter', es: 'Contador' },
    { id: 'card', sec: 'crisis-break', icon: 'card', en: 'Crisis card', es: 'Tarjeta' },
    { id: 'sayno', sec: 'sayno-break', icon: 'bubble', en: 'Say no', es: 'Decir no', enOnly: true },
    { id: 'mocktail', sec: 'mocktail-break', icon: 'glass', en: 'Mocktail', es: 'Mocktail' }
  ].filter(function (t) { return !(es && t.enOnly); });
  function label(t) { return es ? t.es : t.en; }

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* ---------- confetti ---------- */
  function confetti() {
    if (reduce) return;
    var c = el('canvas', 'rw-confetti'), x = c.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
    c.setAttribute('aria-hidden', 'true');
    var W = innerWidth, H = innerHeight; c.width = W * dpr; c.height = H * dpr; x.scale(dpr, dpr);
    document.body.appendChild(c);
    var cols = ['#5DE8B8', '#A7F3D0', '#FFFFFF', '#7EE3BE', '#DBEAFE', '#FCE1EC', '#12A574'], P = [];
    for (var i = 0; i < 110; i++) {
      var a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9, v = 7 + Math.random() * 8;
      P.push({ x: W / 2 + (Math.random() - 0.5) * 60, y: H * 0.42, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3,
        w: 5 + Math.random() * 6, h: 8 + Math.random() * 8, c: cols[i % cols.length], round: Math.random() < 0.3 });
    }
    var t0 = performance.now();
    (function step(ts) {
      var t = ts - t0; x.clearRect(0, 0, W, H);
      P.forEach(function (p) {
        p.vy += 0.22; p.vx *= 0.99; p.vy *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        x.save(); x.globalAlpha = Math.max(0, 1 - t / 2600); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c;
        if (p.round) { x.beginPath(); x.arc(0, 0, p.w / 2, 0, 6.28); x.fill(); } else x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 2);
        x.restore();
      });
      if (t < 2600) requestAnimationFrame(step); else c.remove();
    })(t0);
  }

  /* ---------- toast ---------- */
  var toastEl, toastTimer;
  function toast(icon, text, link) {
    if (!toastEl) { toastEl = el('div', 'rw-toast'); toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.innerHTML = '<span class="rw-badge on"><span class="rw-medal">' + ICON[icon] + '</span></span><span></span>';
    var s = toastEl.lastChild; s.textContent = text + ' ';
    if (link) { var a = el('a'); a.href = link; a.textContent = T.see; s.appendChild(a); }
    requestAnimationFrame(function () { toastEl.classList.add('show'); });
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 5200);
  }

  /* ---------- stamps ---------- */
  function stamps() { var s = get('nait-stamps', {}); return s && typeof s === 'object' ? s : {}; }
  function doneCount(s) { return TOOLS.filter(function (t) { return s[t.id]; }).length; }
  function stamp(id, quiet) {
    var s = stamps(); if (s[id]) return false;
    var t = TOOLS.filter(function (x) { return x.id === id; })[0]; if (!t) return false;
    s[id] = new Date().toISOString().slice(0, 10); put('nait-stamps', s);
    var full = doneCount(s) === TOOLS.length;
    if (!quiet) {
      if (full) { put('nait-full-seen', 1); confetti(); toast('seal', T.fullToast, 'tools.html#rw-stamps'); }
      else toast(t.icon, T.stamp(label(t)), 'tools.html#rw-stamps');
    }
    return true;
  }
  window.naitStamp = stamp;

  /* Toolkit page: stamp card + "Tried" chips */
  function toolsPage() {
    var list = document.querySelector('.tools-list'); if (!list || !document.getElementById('breathe-break')) return;
    var box = el('section', 'rw-stamps'); box.id = 'rw-stamps'; box.setAttribute('aria-labelledby', 'rw-stamps-h');
    var wrap = el('div', 'section'); wrap.style.paddingTop = '8px'; wrap.style.paddingBottom = '8px'; wrap.appendChild(box);
    list.insertBefore(wrap, list.firstChild);
    function render() {
      var s = stamps(), n = doneCount(s), full = n === TOOLS.length;
      box.innerHTML = '';
      var h = el('h2'); h.id = 'rw-stamps-h'; h.textContent = T.stampsH; box.appendChild(h);
      var p = el('p', 'rw-sub'); p.textContent = T.stampsP; box.appendChild(p);
      var ul = el('ul', 'rw-shelf');
      TOOLS.forEach(function (t) {
        var li = el('li'), a = el('a', 'rw-badge' + (s[t.id] ? ' on' : '')); a.href = '#' + t.sec;
        a.innerHTML = '<span class="rw-medal">' + ICON[t.icon] + '</span><span class="rw-name"></span><span class="rw-note"></span>';
        a.querySelector('.rw-name').textContent = label(t);
        a.querySelector('.rw-note').textContent = s[t.id] ? T.tried : '';
        a.setAttribute('aria-label', label(t) + (s[t.id] ? ', ' + T.tried : ''));
        li.appendChild(a); ul.appendChild(li);
        var sec = document.getElementById(t.sec), h2 = sec && sec.querySelector('h2');
        if (h2) { var chip = h2.querySelector('.rw-tried'); if (s[t.id] && !chip) { chip = el('span', 'rw-tried', ICON.check); chip.appendChild(document.createTextNode(T.tried)); h2.appendChild(chip); } }
      });
      box.appendChild(ul);
      var bar = el('div', 'rw-bar'), fill = el('i'); bar.appendChild(fill); box.appendChild(bar);
      setTimeout(function () { fill.style.width = (100 * n / TOOLS.length) + '%'; }, 60);
      var cnt = el('p', 'rw-count'); cnt.textContent = n ? T.count(n, TOOLS.length) : T.none; box.appendChild(cnt);
      var f = el('div', 'rw-full' + (full ? ' on' : ''));
      f.innerHTML = '<span class="rw-badge' + (full ? ' on' : '') + '"><span class="rw-medal">' + ICON.seal + '</span></span><span><b></b><span></span></span>';
      f.querySelector('b').textContent = T.fullH; f.querySelector('b + span').textContent = full ? T.fullOn : T.fullOff;
      box.appendChild(f);
      var pr = el('p', 'rw-private', ICON.lock); pr.appendChild(document.createTextNode(T.private)); box.appendChild(pr);
      if (full && !get('nait-full-seen', 0)) { put('nait-full-seen', 1); f.querySelector('.rw-badge').classList.add('new'); setTimeout(confetti, 400); }
    }
    if (get('nait-counter', null)) stamp('counter', true);
    render();
    var b = document.getElementById('breathe-open');
    if (b) b.addEventListener('click', function () { if (stamp('breathe', true)) render(); });
  }

  /* Tool pages: stamp on first real use */
  function toolPages() {
    function on(id, tool, ev) { var e = document.getElementById(id); if (e) e.addEventListener(ev || 'click', function () { stamp(tool); }); }
    on('sn-next', 'sayno'); on('mk-next', 'mocktail');
    on('cc-image', 'card'); on('cc-print', 'card');
    if (document.getElementById('cc-image')) {
      var main = document.querySelector('main') || document.body, typed = false;
      main.addEventListener('change', function (e) { if (!typed && e.target.matches('input[type=text],input:not([type]),textarea,input[type=tel]') && e.target.value.trim()) { typed = true; stamp('card'); } });
    }
  }

  /* ---------- counter badges ---------- */
  function counterPage() {
    var ms = document.getElementById('ctr-ms'); if (!ms) return;
    ms.style.display = 'none';
    var head = el('p', 'ctr-label'); head.textContent = T.badges; head.style.margin = '22px 0 0';
    var shelf = el('ul', 'rw-shelf'); shelf.setAttribute('aria-label', T.badges);
    ms.parentNode.insertBefore(head, ms); ms.parentNode.insertBefore(shelf, ms);
    function days() {
      var v = get('nait-counter', null); if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v.start)) return null;
      var p = v.start.split('-'), s = new Date(+p[0], p[1] - 1, +p[2]), t = new Date(); t = new Date(t.getFullYear(), t.getMonth(), t.getDate());
      return Math.max(0, Math.round((t - s) / 864e5));
    }
    function render() {
      var d = days(); if (d == null) return;
      stamp('counter');
      var earned = get('nait-badges', []), seen = get('nait-badges-seen', []), fresh = [];
      if (!Array.isArray(earned)) earned = []; if (!Array.isArray(seen)) seen = [];
      MILES.forEach(function (m) { if (d >= m[0] && earned.indexOf(m[0]) < 0) earned.push(m[0]); });
      put('nait-badges', earned);
      shelf.innerHTML = '';
      MILES.forEach(function (m) {
        var now = d >= m[0], had = earned.indexOf(m[0]) > -1, isNew = had && seen.indexOf(m[0]) < 0;
        var li = el('li', 'rw-badge' + (had ? ' on' : '') + (isNew ? ' new' : ''));
        li.innerHTML = '<span class="rw-medal">' + ICON[m[2]] + '</span><span class="rw-name"></span><span class="rw-note"></span>';
        li.querySelector('.rw-name').textContent = m[1];
        var left = m[0] - d;
        li.querySelector('.rw-note').textContent = now ? T.earned : had ? T.still : left === 1 ? T.tomorrow : T.inDays(left);
        shelf.appendChild(li);
        if (isNew) { fresh.push(m); seen.push(m[0]); }
      });
      put('nait-badges-seen', seen);
      if (fresh.length) { setTimeout(confetti, 500); var top = fresh[fresh.length - 1]; toast(top[2], T.newBadge(top[1])); }
    }
    new MutationObserver(render).observe(ms, { childList: true });
    render();
  }

  function init() { toolsPage(); toolPages(); counterPage(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
