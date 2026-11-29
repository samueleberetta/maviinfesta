(function () {
  var g = document.getElementById('galleria'), dots = document.getElementById('puntini');
  if (!g || !dots) return;
  var foto = [].slice.call(g.querySelectorAll('figure'));
  var fermo = matchMedia('(prefers-reduced-motion: reduce)').matches, timer;

  foto.forEach(function (f, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', 'Foto ' + (i + 1));
    b.addEventListener('click', function () { vai(i); ferma(); });
    dots.appendChild(b);
  });
  function attuale() {
    var c = g.scrollLeft + g.clientWidth / 2, best = 0, d = Infinity;
    foto.forEach(function (f, i) { var x = Math.abs(f.offsetLeft + f.offsetWidth / 2 - c); if (x < d) { d = x; best = i; } });
    return best;
  }
  function vai(i) { var f = foto[i]; g.scrollTo({ left: f.offsetLeft - (g.clientWidth - f.offsetWidth) / 2, behavior: fermo ? 'auto' : 'smooth' }); }
  function segna() { var a = attuale(); [].forEach.call(dots.children, function (b, i) { b.setAttribute('aria-current', i === a ? 'true' : 'false'); }); }
  function avvia() { if (fermo) return; clearInterval(timer); timer = setInterval(function () { vai((attuale() + 1) % foto.length); }, 1500); }
  function ferma() { clearInterval(timer); clearTimeout(ferma.t); ferma.t = setTimeout(avvia, 8000); }

  g.addEventListener('scroll', function () { clearTimeout(segna.t); segna.t = setTimeout(segna, 80); }, { passive: true });
  ['touchstart', 'pointerdown', 'wheel', 'keydown'].forEach(function (e) { g.addEventListener(e, ferma, { passive: true }); });
  g.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') vai(Math.min(attuale() + 1, foto.length - 1));
    if (e.key === 'ArrowLeft') vai(Math.max(attuale() - 1, 0));
  });
  segna(); avvia();
})();
