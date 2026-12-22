/* the Winter set's demo. In a tile it is a short film of the pieces (winter-film.mp4), playing while the tile is on
   screen, so the home and the library don't run a 3D scene per card. On the piece page the film gives way to the real
   pieces (winter.js), one at a time: the states pick the piece, the three dots its climate (night, snow, classic) and
   "Reproduzir" uses it once. The pieces' own words are in English, as they were made (data-i18n-skip). */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var THEMES = [['night', 'Noite'], ['snow', 'Manhã de neve'], ['classic', 'Brinquedo clássico']];
  var WAYS = ['Standard', 'Express', 'Pickup'];
  // each piece: its mount in winter.js, the climate it opens in, its options (small: a phone) and what "Reproduzir" does
  var SET = {
    toggle: ['mountToggle', 'night', function (s) { return { size: s ? 104 : 150, checked: false, label: 'Snow mode' }; }, function (p) { p.set(!p.checked); }],
    slider: ['mountSlider', 'classic', function (s) { return { size: s ? 48 : 60, value: 30, label: 'Volume' }; }, function (p) { glide(p, p.value > 55 ? 22 : 78); }],
    radio: ['mountRadio', 'night', function (s) { return { size: s ? 62 : 92, value: 0, options: WAYS, label: 'Delivery' }; }, function (p) { p.set((WAYS.indexOf(p.value) + 1) % 3); }],
    checkbox: ['mountCheckbox', 'night', function (s) { return { size: s ? 84 : 124, checked: false, text: 'Gift wrap' }; }, function (p) { p.set(!p.checked); }],
    sleigh: ['mountButton', 'snow', function (s) { return { size: s ? 68 : 88, text: 'Send gift', done: 'Sent', variant: 'sleigh' }; }, function (p) { p.press(); }],
    gift: ['mountButton', 'classic', function (s) { return { size: s ? 68 : 88, text: 'Send gift', done: 'Sent', variant: 'gift' }; }, function (p) { p.press(); }],
    progress: ['mountProgress', 'night', function (s) { return { size: s ? 32 : 38, value: 12 }; }, function (p) { p.set(p.value >= 90 ? 12 : 100); }],
    tabs: ['mountTabs', 'classic', function (s) { return { size: s ? 68 : 82, value: 0, tabs: ['Home', 'Shop', 'Cart', 'Profile'] }; }, function (p) { p.set((p.value + 1) % 4); }],
    bell: ['mountBell', 'classic', function (s) { return { size: s ? 112 : 150, count: 0 }; }, function (p) { p.set(p.count + 1); }],
    loader: ['mountLoader', 'night', function (s) { return { size: s ? 116 : 150, text: 'Loading' }; }, null]
  };
  var raf = 0;
  function glide(p, to) {                                      // a hand moving the snowball, not a jump
    var from = p.value, t0 = performance.now();
    cancelAnimationFrame(raf);
    if (reduce) return p.set(to);
    (function step(now) {
      var k = Math.min(1, Math.max(0, (now - t0) / 1100)), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      p.set(from + (to - from) * e);
      if (k < 1) raf = requestAnimationFrame(step);
    })(t0);
  }
  var lib = null;
  function load() { return lib || (lib = import('./winter.js').catch(function (e) { lib = null; throw e; })); }

  window.__demosExtra = window.__demosExtra || {};
  window.__demosExtra.winter = function (t) {
    var box = t.querySelector('.d-winter');
    if (!box) return null;
    if (t.id === 'stage') {                                   // the piece page: the real pieces, to try out
      box.innerHTML = '<div class="wn-slot" data-i18n-skip></div><div class="wn-dots" role="group" aria-label="Clima"></div>';
      t.querySelector('.demo').removeAttribute('aria-hidden');
      var slot = box.firstChild, dots = box.lastChild, kind = 'toggle', piece = null, turn = 0, chosen = {};
      var theme = function () { return chosen[kind] || SET[kind][1]; };
      var mount = function () {
        var my = ++turn, was = piece, keep = {}, th = theme();
        cancelAnimationFrame(raf);
        if (was && was.kind === kind) ['checked', 'value', 'count'].forEach(function (k) { if (was.p[k] !== undefined) keep[k] = was.p[k]; });
        t.dataset.climate = th;
        dots.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.t === th)); });
        return load().then(function (W) {
          if (my !== turn || !box.isConnected) return null;
          if (piece) piece.p.destroy();
          slot.innerHTML = '';
          var o = SET[kind][2](box.clientWidth < 560); o.theme = th;
          for (var k in keep) o[k] = kind === 'radio' ? WAYS.indexOf(keep[k]) : keep[k];   // the radio reports its option, and opens on an index
          piece = { kind: kind, p: W[SET[kind][0]](slot, o) };
          return piece.p;
        });
      };
      THEMES.forEach(function (d) {
        var b = document.createElement('button');
        b.type = 'button'; b.dataset.t = d[0]; b.title = d[1]; b.setAttribute('aria-label', d[1]);
        b.addEventListener('click', function () { chosen[kind] = d[0]; mount(); });
        dots.appendChild(b);
      });
      var markState = function () {
        var st = document.getElementById('states'), i = Object.keys(SET).indexOf(kind);
        if (st && st.firstChild) st.firstChild.textContent = 'Componentes';   // here the row picks a component, not a state
        if (st && st.__mark) st.__mark(st.querySelectorAll('button')[i]);
      };
      setTimeout(markState, 0);                                // once the page has written the row
      var ready = mount();
      t.__winter = { show: function (k) { kind = k; ready = mount(); } };
      return {
        play: function () {
          markState();
          ready.then(function (p) {
            if (piece && box.isConnected) { if (SET[kind][3]) SET[kind][3](piece.p); else if (p !== piece.p || turn > 1) ready = mount(); }
          });
        },
        // the page calls this between states and when it moves on to another piece: only then the scene goes
        stop: function () {
          cancelAnimationFrame(raf);
          setTimeout(function () { if (!box.isConnected) { turn++; if (piece) piece.p.destroy(); piece = null; delete t.dataset.climate; } }, 0);
        }
      };
    }
    // a tile: the film loops while the tile is on screen; with reduced motion it stays on its poster
    var film = box.querySelector('video');
    if (!film || reduce) return null;
    film.muted = true;
    function go() { var p = film.play(); if (p && p.catch) p.catch(function () {}); }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) go(); else film.pause(); });
    }, { threshold: 0.3 }).observe(t);
    else go();
    return null;                                              // it runs on its own: hover neither starts nor stops it
  };
  window.__make = window.__make || {};                        // the piece page renders before its demo table exists
  window.__make.winter = window.__demosExtra.winter;
})();
