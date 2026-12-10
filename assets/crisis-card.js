/* My crisis card. Everything stays in this browser: nothing is sent anywhere.
   If "keep on this device" is ticked, the answers are saved in localStorage
   under "na-crisis-card"; untick it or press Clear to erase them. */
(function () {
  var ES = document.documentElement.lang === 'es';
  var T = ES ? {
    front: 'Si las cosas se <em>ponen difíciles</em>', people: 'Mi gente', doc: 'Mi consejero o clínica',
    back: 'No estás <em>solo</em> en esto.', reasons: 'Mis razones', helps: 'Lo que me ayuda',
    noPeople: 'Agrega a alguien a quien llamar', noReasons: 'Agrega una razón', noHelps: 'Agrega algo que te ayude',
    f988: 'Llama o envía texto al 988', f911: 'Emergencia 911', il: 'Línea de IL 833-234-6343', samhsa: 'SAMHSA 1-800-662-4357',
    imgTitle: 'Mi tarjeta de crisis', saved: 'Guardado solo en este dispositivo.', cleared: 'Listo, se borró todo.',
    notSaved: 'No se guarda. Se borra al cerrar la página.', file: 'mi-tarjeta-de-crisis.png', clearAsk: '¿Borrar todo lo que escribiste?'
  } : {
    front: 'If things get <em>hard</em>', people: 'My people', doc: 'My counselor or clinic',
    back: "You're not <em>alone</em> in this.", reasons: 'My reasons', helps: 'What helps me',
    noPeople: 'Add someone to call', noReasons: 'Add a reason', noHelps: 'Add something that helps',
    f988: 'Call or text 988', f911: 'Emergency 911', il: 'IL Helpline 833-234-6343', samhsa: 'SAMHSA 1-800-662-4357',
    imgTitle: 'My crisis card', saved: 'Saved on this device only.', cleared: 'Done, everything is erased.',
    notSaved: "Not saved. It's gone when you close the page.", file: 'my-crisis-card.png', clearAsk: 'Erase everything you typed?'
  };
  var KEY = 'na-crisis-card';
  var form = document.getElementById('cc-form');
  if (!form) return;
  var inputs = form.querySelectorAll('[data-k]');
  var keep = document.getElementById('cc-keep');
  var status = document.getElementById('cc-saved');
  var front = document.getElementById('cc-front');
  var back = document.getElementById('cc-back');

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function tel(p) { return p.replace(/[^\d+]/g, ''); }
  function data() { var d = {}; inputs.forEach(function (i) { d[i.dataset.k] = i.value.trim(); }); return d; }
  function people(d) {
    var out = [];
    [1, 2, 3].forEach(function (n) { if (d['p' + n + 'n'] || d['p' + n + 'p']) out.push([d['p' + n + 'n'], d['p' + n + 'p']]); });
    return out;
  }
  function list(d, k) { return [1, 2, 3].map(function (n) { return d[k + n]; }).filter(Boolean); }
  var flower = '<svg class="cc-flower" viewBox="0 0 80 110" fill="none" stroke="#D1FAE5" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M40 110 C 40 80, 44 60, 40 40"/><path d="M41 84 C 30 80, 24 70, 26 62 C 36 64, 42 74, 41 84 Z" fill="#D1FAE5" fill-opacity=".15"/><g transform="translate(40 30)"><ellipse cx="0" cy="-12" rx="5" ry="11" stroke="#F5A3BF" fill="#F5A3BF" fill-opacity=".2"/><ellipse cx="0" cy="-12" rx="5" ry="11" transform="rotate(72)" stroke="#F5A3BF" fill="#F5A3BF" fill-opacity=".2"/><ellipse cx="0" cy="-12" rx="5" ry="11" transform="rotate(144)" stroke="#F5A3BF" fill="#F5A3BF" fill-opacity=".2"/><ellipse cx="0" cy="-12" rx="5" ry="11" transform="rotate(216)" stroke="#F5A3BF" fill="#F5A3BF" fill-opacity=".2"/><ellipse cx="0" cy="-12" rx="5" ry="11" transform="rotate(288)" stroke="#F5A3BF" fill="#F5A3BF" fill-opacity=".2"/><circle r="4" fill="#D1FAE5"/></g></svg>';

  function render() {
    var d = data();
    var ps = people(d);
    var h = flower + (d.name ? '<div class="cc-name">' + esc(d.name) + '</div>' : '') + '<p class="cc-title">' + T.front + '</p>';
    h += '<p class="cc-h">' + T.people + '</p><ul>';
    h += ps.length ? ps.map(function (p) {
      return '<li><span>' + esc(p[0]) + '</span>' + (p[1] ? '<a href="tel:' + esc(tel(p[1])) + '">' + esc(p[1]) + '</a>' : '') + '</li>';
    }).join('') : '<li class="cc-empty">' + T.noPeople + '</li>';
    h += '</ul>';
    if (d.docn || d.docp) h += '<p class="cc-h">' + T.doc + '</p><ul><li><span>' + esc(d.docn) + '</span>' + (d.docp ? '<a href="tel:' + esc(tel(d.docp)) + '">' + esc(d.docp) + '</a>' : '') + '</li></ul>';
    h += '<div class="cc-foot"><a href="tel:988">' + T.f988 + '</a><a href="tel:911">' + T.f911 + '</a></div>';
    front.innerHTML = h;

    var r = list(d, 'r'), w = list(d, 'h');
    var b = '<p class="cc-title">' + T.back + '</p><div class="cc-cols"><div><p class="cc-h">' + T.reasons + '</p><ul>' +
      (r.length ? r.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') : '<li class="cc-empty">' + T.noReasons + '</li>') +
      '</ul></div><div><p class="cc-h">' + T.helps + '</p><ul>' +
      (w.length ? w.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') : '<li class="cc-empty">' + T.noHelps + '</li>') +
      '</ul></div></div><div class="cc-foot"><a href="tel:8332346343">' + T.il + '</a><a href="tel:18006624357">' + T.samhsa + '</a></div>';
    back.innerHTML = b;
  }

  function save() {
    try {
      if (keep.checked) { localStorage.setItem(KEY, JSON.stringify(data())); status.textContent = T.saved; }
      else { localStorage.removeItem(KEY); status.textContent = T.notSaved; }
    } catch (e) { status.textContent = ''; }
  }

  try {
    var stored = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (stored) {
      inputs.forEach(function (i) { if (stored[i.dataset.k]) i.value = stored[i.dataset.k]; });
      keep.checked = true;
      status.textContent = T.saved;
      var first = form.querySelector('details');
      if (first) first.open = true;
    }
  } catch (e) {}

  form.addEventListener('input', function () { render(); save(); });
  keep.addEventListener('change', save);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  document.getElementById('cc-print').addEventListener('click', function () { window.print(); });
  document.getElementById('cc-clear').addEventListener('click', function () {
    if (!window.confirm(T.clearAsk)) return;
    inputs.forEach(function (i) { i.value = ''; });
    try { localStorage.removeItem(KEY); } catch (e) {}
    render();
    status.textContent = T.cleared;
  });

  /* ── Save as a picture (drawn on a canvas, never uploaded) ── */
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function fit(c, text, max) {
    if (c.measureText(text).width <= max) return text;
    while (text.length && c.measureText(text + '…').width > max) text = text.slice(0, -1);
    return text + '…';
  }
  function wrap(c, text, max) {
    var words = text.split(/\s+/), lines = [], cur = '';
    words.forEach(function (wd) {
      var t = cur ? cur + ' ' + wd : wd;
      if (c.measureText(t).width > max && cur) { lines.push(cur); cur = wd; } else cur = t;
    });
    if (cur) lines.push(cur);
    return lines.map(function (l) { return fit(c, l, max); });
  }
  function plain(html) { return html.replace(/<[^>]+>/g, ''); }

  function draw() {
    var d = data(), W = 1080, CW = 960, CH = Math.round(CW * 2.2 / 3.5), X = 60, P = 48;
    var H = 150 + CH * 2 + 50 + 120;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var c = cv.getContext('2d');
    var bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0F2A20'); bg.addColorStop(1, '#0B1611');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.fillStyle = '#fff'; c.textBaseline = 'alphabetic';
    c.font = '600 64px "Cormorant Garamond", Georgia, serif'; c.fillText(T.imgTitle, X, 110);

    // front
    var y0 = 150;
    var g = c.createLinearGradient(X, y0, X + CW, y0 + CH); g.addColorStop(0, '#12A574'); g.addColorStop(0.5, '#0E9E6E'); g.addColorStop(1, '#0B8660');
    rr(c, X, y0, CW, CH, 40); c.fillStyle = g; c.fill();
    c.save(); c.clip();
    var gl = c.createRadialGradient(X + CW, y0 + CH, 0, X + CW, y0 + CH, CW * 0.5); gl.addColorStop(0, 'rgba(245,163,191,0.4)'); gl.addColorStop(1, 'rgba(245,163,191,0)');
    c.fillStyle = gl; c.fillRect(X, y0, CW, CH); c.restore();
    var y = y0 + P + 50;
    c.fillStyle = '#fff'; c.font = '600 60px "Cormorant Garamond", Georgia, serif'; c.fillText(plain(T.front), X + P, y);
    if (d.name) { c.font = '600 48px Caveat, cursive'; c.textAlign = 'right'; c.fillText(fit(c, d.name, 360), X + CW - P, y0 + P + 36); c.textAlign = 'left'; }
    function head(t, yy, col) { c.fillStyle = col; c.font = '700 26px "DM Sans", sans-serif'; c.fillText(t.toUpperCase().split('').join(String.fromCharCode(8202)), X + P, yy); }
    function row(a, b, yy) {
      c.fillStyle = '#fff'; c.font = '500 34px "DM Sans", sans-serif';
      c.textAlign = 'right'; c.font = '700 34px "DM Sans", sans-serif'; c.fillText(b || '', X + CW - P, yy);
      var bw = b ? c.measureText(b).width + 24 : 0;
      c.textAlign = 'left'; c.font = '500 34px "DM Sans", sans-serif'; c.fillText(fit(c, a || '', CW - 2 * P - bw), X + P, yy);
    }
    y += 62; head(T.people, y, '#D1FAE5');
    var ps = people(d);
    if (!ps.length) { y += 46; c.fillStyle = 'rgba(255,255,255,0.6)'; c.font = 'italic 32px "DM Sans", sans-serif'; c.fillText(T.noPeople, X + P, y); }
    ps.forEach(function (p) { y += 46; row(p[0], p[1], y); });
    if (d.docn || d.docp) { y += 58; head(T.doc, y, '#D1FAE5'); y += 46; row(d.docn, d.docp, y); }
    var fy = y0 + CH - P + 6;
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(X + P, fy - 52, CW - 2 * P, 2);
    c.fillStyle = '#fff'; c.font = '700 30px "DM Sans", sans-serif'; c.fillText(T.f988, X + P, fy);
    c.textAlign = 'right'; c.fillText(T.f911, X + CW - P, fy); c.textAlign = 'left';

    // back
    var y1 = y0 + CH + 50;
    var g2 = c.createLinearGradient(X, y1, X + CW, y1 + CH); g2.addColorStop(0, '#14352A'); g2.addColorStop(1, '#0F2219');
    rr(c, X, y1, CW, CH, 40); c.fillStyle = g2; c.fill();
    c.strokeStyle = 'rgba(126,227,190,0.3)'; c.lineWidth = 2; c.stroke();
    y = y1 + P + 50;
    c.fillStyle = '#fff'; c.font = '600 58px "Cormorant Garamond", Georgia, serif'; c.fillText(plain(T.back), X + P, y);
    var colW = (CW - 2 * P - 40) / 2;
    [[T.reasons, list(d, 'r'), T.noReasons, X + P], [T.helps, list(d, 'h'), T.noHelps, X + P + colW + 40]].forEach(function (col) {
      var yy = y + 62;
      c.fillStyle = '#7EE3BE'; c.font = '700 26px "DM Sans", sans-serif'; c.fillText(col[0].toUpperCase(), col[3], yy);
      c.font = '500 32px "DM Sans", sans-serif';
      if (!col[1].length) { yy += 44; c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillText(col[2], col[3], yy); }
      col[1].forEach(function (item) {
        wrap(c, item, colW - 30).slice(0, 2).forEach(function (line, i) {
          yy += 42;
          if (i === 0) { c.fillStyle = '#7EE3BE'; c.fillText('•', col[3], yy); }
          c.fillStyle = '#fff'; c.fillText(line, col[3] + 26, yy);
        });
      });
    });
    fy = y1 + CH - P + 6;
    c.fillStyle = 'rgba(126,227,190,0.3)'; c.fillRect(X + P, fy - 52, CW - 2 * P, 2);
    c.fillStyle = 'rgba(255,255,255,0.85)'; c.font = '600 28px "DM Sans", sans-serif'; c.fillText(T.il, X + P, fy);
    c.textAlign = 'right'; c.fillText(T.samhsa, X + CW - P, fy); c.textAlign = 'left';

    c.fillStyle = 'rgba(255,255,255,0.55)'; c.font = '500 26px "DM Sans", sans-serif'; c.textAlign = 'center';
    c.fillText('notaloneinthis.com', W / 2, H - 50);
    return cv;
  }

  document.getElementById('cc-image').addEventListener('click', function () {
    var fontsReady = document.fonts && document.fonts.load ? Promise.all([
      document.fonts.load('600 60px "Cormorant Garamond"'), document.fonts.load('500 32px "DM Sans"'), document.fonts.load('700 32px "DM Sans"'), document.fonts.load('600 48px Caveat')
    ]).catch(function () {}) : Promise.resolve();
    fontsReady.then(function () {
      draw().toBlob(function (blob) {
        if (!blob) return;
        var file = window.File ? new File([blob], T.file, { type: 'image/png' }) : null;
        var touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        if (touch && file && navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: T.imgTitle }).catch(function () {});
          return;
        }
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = T.file;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      }, 'image/png');
    });
  });

  render();
})();
