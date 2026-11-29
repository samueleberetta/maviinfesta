(function () {
  var box = document.getElementById('countdown'); if (!box) return;
  var fine = new Date(box.getAttribute('data-scadenza')).getTime();
  var sez = box.closest('.countdown');
  var el = { g: document.getElementById('cd-g'), h: document.getElementById('cd-h'), m: document.getElementById('cd-m'), s: document.getElementById('cd-s') };
  function due(n) { return (n < 10 ? '0' : '') + n; }
  function tick() {
    var r = Math.max(0, Math.floor((fine - Date.now()) / 1000));
    if (r === 0) {
      sez.classList.add('scaduto');
      document.getElementById('cd-titolo').textContent = '⏰ Il termine per le adesioni è scaduto';
      document.getElementById('cd-sotto').textContent = 'Scadenza: venerdì 4 dicembre, ore 23:59';
      clearInterval(t); return;
    }
    el.g.textContent = Math.floor(r / 86400);
    el.h.textContent = due(Math.floor(r % 86400 / 3600));
    el.m.textContent = due(Math.floor(r % 3600 / 60));
    el.s.textContent = due(r % 60);
  }
  var t = setInterval(tick, 1000); tick();
})();
