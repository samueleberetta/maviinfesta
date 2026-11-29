(function () {
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.copia'); if (!b) return;
    var testo = b.getAttribute('data-copia'), etichetta = b.textContent;
    function fatto(ok) {
      b.textContent = ok ? 'IBAN copiato ✓' : 'Tieni premuto sull\'IBAN per copiarlo';
      b.classList.toggle('fatto', ok);
      setTimeout(function () { b.textContent = etichetta; b.classList.remove('fatto'); }, 2500);
    }
    function ripiego() {
      var t = document.createElement('textarea'); t.value = testo; t.setAttribute('readonly', '');
      t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (_) {}
      document.body.removeChild(t);
      if (!ok) { var s = b.parentNode.querySelector('.iban-testo'); if (s) { var r = document.createRange(); r.selectNodeContents(s); var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); } }
      fatto(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(testo).then(function () { fatto(true); }, ripiego);
    else ripiego();
  });
})();
