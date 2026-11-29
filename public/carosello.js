(function () {
  var g = document.getElementById('galleria'), dots = document.getElementById('puntini');
  if (!g || !dots) return;
  var originali = [].slice.call(g.querySelectorAll('figure'));
  var n = originali.length; if (n < 2) return;
  var fermo = matchMedia('(prefers-reduced-motion: reduce)').matches, timer;

  // Loop infinito: una copia delle foto prima e una dopo; quando si finisce su una copia
  // si salta senza animazione alla foto equivalente del gruppo centrale.
  function copia(f) {
    var c = f.cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    c.querySelectorAll('img').forEach(function (i) { i.alt = ''; });
    return c;
  }
  originali.forEach(function (f) { g.appendChild(copia(f)); });
  originali.slice().reverse().forEach(function (f) { g.insertBefore(copia(f), g.firstChild); });
  var foto = [].slice.call(g.querySelectorAll('figure'));

  function posizione(i) { var f = foto[i]; return f.offsetLeft - (g.clientWidth - f.offsetWidth) / 2; }
  function salta(i) {
    g.style.scrollBehavior = 'auto'; g.style.scrollSnapType = 'none';
    g.scrollLeft = posizione(i);
    g.offsetHeight; // forza il reflow prima di ripristinare
    g.style.scrollBehavior = ''; g.style.scrollSnapType = '';
  }
  function attuale() {
    var c = g.scrollLeft + g.clientWidth / 2, best = 0, d = Infinity;
    foto.forEach(function (f, i) { var x = Math.abs(f.offsetLeft + f.offsetWidth / 2 - c); if (x < d) { d = x; best = i; } });
    return best;
  }
  function vai(i) { g.scrollTo({ left: posizione(i), behavior: fermo ? 'auto' : 'smooth' }); }
  function normalizza() {
    var a = attuale();
    if (a < n) salta(a + n); else if (a >= 2 * n) salta(a - n);
    segna();
  }
  function segna() {
    var a = attuale() % n;
    [].forEach.call(dots.children, function (b, i) { b.setAttribute('aria-current', i === a ? 'true' : 'false'); });
  }

  originali.forEach(function (f, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', 'Foto ' + (i + 1));
    b.addEventListener('click', function () { vai(n + i); ferma(); });
    dots.appendChild(b);
  });

  function avvia() { if (fermo) return; clearInterval(timer); timer = setInterval(function () { vai(attuale() + 1); }, 1500); }
  function ferma() { clearInterval(timer); clearTimeout(ferma.t); ferma.t = setTimeout(avvia, 8000); }

  g.addEventListener('scroll', function () { clearTimeout(normalizza.t); normalizza.t = setTimeout(normalizza, 140); }, { passive: true });
  ['touchstart', 'pointerdown', 'wheel'].forEach(function (e) { g.addEventListener(e, ferma, { passive: true }); });
  g.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { vai(attuale() + 1); ferma(); }
    if (e.key === 'ArrowLeft') { vai(attuale() - 1); ferma(); }
  });

  function inizia() { salta(n); segna(); avvia(); }
  if (document.readyState === 'complete') inizia(); else addEventListener('load', inizia);
  addEventListener('resize', function () { salta(n + (attuale() % n)); });
})();
