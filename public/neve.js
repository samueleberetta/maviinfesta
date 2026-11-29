(function () {
  var c = document.querySelector('.neve');
  if (!c) return;
  for (var i = 0; i < 24; i++) {
    var s = document.createElement('span');
    s.textContent = '❄';
    s.style.left = Math.random() * 100 + 'vw';
    s.style.fontSize = 8 + Math.random() * 14 + 'px';
    s.style.animationDuration = 8 + Math.random() * 12 + 's';
    s.style.animationDelay = -Math.random() * 20 + 's';
    s.style.opacity = 0.3 + Math.random() * 0.6;
    c.appendChild(s);
  }
})();
