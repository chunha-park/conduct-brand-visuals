(function () {
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pieces = [].slice.call(document.querySelectorAll('.piece'));
  var inView = new Set(), open = false;


  // Lay the pieces out as a wall: each goes to the shortest column, so the order reads across.
  var board = document.querySelector('.board'), unit = { wide: 0.5625, sq: 1, tall: 1.7778 }, laid = 0;
  function lay() {
    var n = window.innerWidth <= 720 ? 2 : window.innerWidth <= 1160 ? 3 : 4;
    if (n === laid) return; laid = n;
    var cols = [], hs = [], kinds = [];
    for (var i = 0; i < n; i++) { var c = document.createElement('div'); c.className = 'col'; cols.push(c); hs.push(0); kinds.push({ wide: 0, sq: 0, tall: 0 }); }
    pieces.forEach(function (p) {
      // among the columns near the shortest, take the one with the fewest pieces of this shape
      var kind = p.classList.contains('sq') ? 'sq' : p.classList.contains('tall') ? 'tall' : 'wide';
      var min = Math.min.apply(null, hs), k = -1;
      for (var j = 0; j < n; j++) {
        if (hs[j] > min + 0.6) continue;
        if (k < 0 || kinds[j][kind] < kinds[k][kind] || (kinds[j][kind] === kinds[k][kind] && hs[j] < hs[k] - 0.01)) k = j;
      }
      cols[k].appendChild(p); hs[k] += unit[kind] + 0.02; kinds[k][kind]++;
    });
    board.textContent = ''; board.classList.add('laid'); cols.forEach(function (c) { board.appendChild(c); });
  }
  lay(); window.addEventListener('resize', lay);

  // Only pieces in view play. A film that left view is paused, and the oldest ones are let go so memory stays flat.
  var loaded = [], KEEP = 18;
  function play(p) {
    var v = p.querySelector('video');
    if (!v.getAttribute('src')) {
      v.src = v.dataset.src; loaded.push(p);
      v.addEventListener('playing', function () { p.classList.add('on'); }, { once: true });
    }
    if (v.paused) { var r = v.play(); if (r && r.catch) r.catch(function () {}); }
  }
  function rest(p) { var v = p.querySelector('video'); if (v.getAttribute('src')) v.pause(); }
  function trim() {
    for (var i = 0; loaded.length > KEEP && i < loaded.length;) {
      var p = loaded[i];
      if (inView.has(p)) { i++; continue; }
      var v = p.querySelector('video'); p.classList.remove('on'); v.removeAttribute('src'); v.load(); loaded.splice(i, 1);
    }
  }
  function sync() {
    pieces.forEach(function (p) { if (!open && !still && inView.has(p)) play(p); else rest(p); });
    trim();
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) inView.add(e.target); else inView.delete(e.target); });
      sync();
    }, { threshold: 0.2 });
    pieces.forEach(function (p) { io.observe(p); });
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) sync(); });

  // The large view: a piece drawn in code runs live on a computer, and plays as film elsewhere.
  var dlg = document.querySelector('dialog'), stage = dlg.querySelector('.stage');
  var get = dlg.querySelector('.get'), menu = dlg.querySelector('.menu');
  function webgl() { try { var c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } }
  var live = !still && window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 900px)').matches && webgl();
  function shut() { menu.hidden = true; get.setAttribute('aria-expanded', 'false'); }

  pieces.forEach(function (p) {
    p.addEventListener('click', function () {
      stage.textContent = ''; shut();
      dlg.style.setProperty('--ar', p.dataset.ar);
      stage.style.backgroundImage = p.dataset.ar === '1' || !p.classList.contains('tall') ? 'url("' + p.querySelector('img').getAttribute('src') + '")' : 'none';
      if (live && p.dataset.live) {
        var fr = document.createElement('iframe'); fr.src = p.dataset.live; fr.title = ''; stage.appendChild(fr);
      } else {
        var v = document.createElement('video'); v.src = p.dataset.film; v.loop = true; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.autoplay = !still; v.controls = still; stage.appendChild(v);
      }
      menu.textContent = '';
      p.dataset.files.split(',').forEach(function (f) {
        var a = document.createElement('a'), s = f.split('|'); a.href = s[0]; a.download = ''; a.textContent = s[1]; menu.appendChild(a);
      });
      open = true; sync(); dlg.showModal();
    });
  });
  get.addEventListener('click', function (e) { e.stopPropagation(); var o = menu.hidden; menu.hidden = !o; get.setAttribute('aria-expanded', String(o)); });
  dlg.addEventListener('close', function () { stage.textContent = ''; open = false; sync(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); else if (!menu.contains(e.target)) shut(); });
  dlg.querySelector('.close').addEventListener('click', function () { dlg.close(); });
})();
