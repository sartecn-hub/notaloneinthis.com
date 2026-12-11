/* Resource tile pages (Chicago + Nationwide, EN + ES): turns each tile's phone, text line,
   website and address into tap buttons: Call, Text, Website, Directions,
   Copy. Without this script the tiles still work as plain links. */
(function () {
  var es = document.documentElement.lang === 'es';
  var L = es
    ? { call: 'Llamar', text: 'Textear', web: 'Sitio web', map: 'Cómo llegar', copy: 'Copiar', copied: 'Copiado', read: 'Leer la guía' }
    : { call: 'Call', text: 'Text', web: 'Website', map: 'Directions', copy: 'Copy', copied: 'Copied', read: 'Read the guide' };
  var ICON = {
    call: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
    text: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    web: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
    map: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'
  };
  function svg(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + '</svg>'; }
  function btn(kind, label, href, primary) {
    var a = document.createElement(href ? 'a' : 'button');
    a.className = 'cr-btn' + (primary ? ' cr-primary' : '');
    if (href) { a.href = href; if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; } }
    else a.type = 'button';
    a.innerHTML = svg(kind) + '<span>' + label + '</span>';
    return a;
  }
  function digits(s) { return s.replace(/[^\d]/g, ''); }
  function copyBtn(num) {
    var b = btn('copy', L.copy);
    b.setAttribute('aria-label', L.copy + ' ' + num);
    b.addEventListener('click', function () {
      var done = function () {
        b.classList.add('cr-done'); b.querySelector('span').textContent = L.copied;
        setTimeout(function () { b.classList.remove('cr-done'); b.querySelector('span').textContent = L.copy; }, 1600);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(num).then(done, function () {});
      else { var t = document.createElement('textarea'); t.value = num; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); done(); } catch (e) {} t.remove(); }
    });
    return b;
  }
  function mapsUrl(addr) { return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(addr.replace(/\s*·\s*/g, ', ')); }

  // resource tiles
  Array.prototype.forEach.call(document.querySelectorAll('a.res-card'), function (card) {
    var href = card.getAttribute('href') || '';
    var info = Array.prototype.map.call(card.querySelectorAll('.res-phone, .res-url'), function (e) { return e.textContent.replace(/ /g, ' '); }).join(' · ');
    var phone = (info.match(/(?:1-)?\d{3}-\d{3}-\d{4}/) || [])[0] || '';
    var short = (info.match(/\b(?:call|llama)\b[^·]*?\b(988|211|911)\b/i) || [])[1] || '';
    if (!phone && !short && /^tel:/.test(href)) phone = href.slice(4);
    var callNum = phone || short;
    var tm = info.match(/\b(?:text|texto|textea)\b\s*(?:"([^"]+)"\s*)?(?:to|al)?\s*((?:1-)?\d{3}-\d{3}-\d{4}|\d{3,6})\b/i);
    var site = /^https?:/.test(href) ? href : '';
    if (!site) { var dm = info.match(/\b([a-z0-9-]+\.(?:org|com|gov|net))\b/i); if (dm) site = 'https://' + dm[1]; }
    var guide = !site && href && !/^(tel|sms|mailto):/.test(href) && !/^https?:/.test(href) ? href : '';
    var addr = '';
    info.split('·').forEach(function (part) { part = part.trim(); if (/^\d/.test(part) && /chicago/i.test(part) && /[a-z]/i.test(part)) addr = part; });

    var row = document.createElement('div');
    row.className = 'cr-actions';
    if (callNum) row.appendChild(btn('call', L.call + ' ' + (phone ? phone.replace(/^1-/, '') : short), 'tel:' + digits(callNum), true));
    if (tm) row.appendChild(btn('text', L.text + (tm[2].length > 6 ? '' : ' ' + tm[2]), 'sms:' + digits(tm[2]) + (tm[1] ? (/iPhone|iPad/.test(navigator.userAgent) ? '&' : '?') + 'body=' + encodeURIComponent(tm[1]) : ''), !callNum));
    if (site) row.appendChild(btn('web', L.web, site, !callNum && !tm));
    if (guide) row.appendChild(btn('web', L.read, guide, true));
    if (addr) row.appendChild(btn('map', L.map, mapsUrl(addr)));
    if (phone) row.appendChild(copyBtn(phone));
    if (!row.children.length) return;

    // swap the whole-card link for a plain tile so the buttons can sit inside it
    var div = document.createElement('div');
    div.className = card.className;
    // the page's fade-in watcher tracked the old tile, so show this one now
    div.classList.remove('sp-reveal');
    while (card.firstChild) div.appendChild(card.firstChild);
    Array.prototype.forEach.call(div.querySelectorAll('.res-phone, .res-url'), function (e) { e.remove(); });
    (div.querySelector('.res-card-body') || div).appendChild(row);
    card.parentNode.replaceChild(div, card);
  });

  // "Save or share this page": the phone's share sheet (text it, save it,
  // add it to the home screen), or copy the link where that isn't offered.
  Array.prototype.forEach.call(document.querySelectorAll('[data-share]'), function (b) {
    var label = b.textContent;
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M16 6l-4-4-4 4M12 2v13"/></svg><span>' + label + '</span>';
    b.addEventListener('click', function () {
      var url = location.href.split('#')[0];
      var data = { title: document.title, text: es ? 'Recursos gratis en Chicago para el uso de alcohol y drogas' : 'Free help with drugs and alcohol in Chicago', url: url };
      if (navigator.share) { navigator.share(data).catch(function () {}); return; }
      var done = function () {
        b.querySelector('span').textContent = es ? 'Enlace copiado. Pégalo en un mensaje.' : 'Link copied. Paste it in a message.';
        setTimeout(function () { b.querySelector('span').textContent = label; }, 2600);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { window.prompt('', url); });
      else window.prompt('', url);
    });
  });

  // AA office tiles
  Array.prototype.forEach.call(document.querySelectorAll('.aa-card'), function (card) {
    var ph = card.querySelector('.aa-phone');
    var ad = card.querySelector('.aa-address');
    var row = document.createElement('div');
    row.className = 'cr-actions';
    if (ph && /^tel:/.test(ph.getAttribute('href') || '')) {
      row.appendChild(btn('call', L.call + ' ' + ph.textContent.trim(), ph.getAttribute('href'), true));
      row.appendChild(copyBtn(ph.textContent.trim()));
      ph.remove();
    } else if (ph && /^https?:/.test(ph.getAttribute('href') || '')) {
      row.appendChild(btn('web', L.web, ph.getAttribute('href'), true));
      ph.remove();
    }
    if (ad && /\d/.test(ad.textContent) && /chicago/i.test(ad.textContent)) row.appendChild(btn('map', L.map, mapsUrl(ad.textContent.trim())));
    if (row.children.length) card.appendChild(row);
  });
})();
