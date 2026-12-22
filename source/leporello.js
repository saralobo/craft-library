/*! Leporello · Sara Lobo Library · https://saralobolibrary.com/leporello · MIT */
/* A brand book as a folded paper strip (a leporello) in CSS 3D. Pages fold against each other on alternate creases;
   the strip drifts on its own, slows while a page sits in the middle, and stops when the pointer comes in. The stage
   takes the light of the page in the middle (a blurred copy of it, cross-faded as pages pass). A click on that page
   grows it out of the strip into a page of its own, with its text and arrows; the strip turns behind it, so closing
   lands on the page you were reading.
   leporello(el, { pages, kicker, title, labels, autoplay, period, page, fonts, base }) -> { open, close, next, prev, go,
   play, pause, destroy, index, position, isOpen }. Events on el: leporellochange, leporelloopen, leporelloclose (detail: { index }). */
(function () {
  'use strict';

  var FONTS = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400&display=swap';
  var REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var OLEA = [
    { title: 'Cover', html: '<div class="lep-cover"><b>OLEA</b></div>', ambient: '#5E6442', text: 'The brand in one word: the name in a fine serif, with room to breathe.' },
    { title: 'Label', image: 'olea/rotulo.jpg', ambient: 'olea/amb-rotulo.jpg', text: 'Cotton paper with a blind emboss, and the harvest printed on every bottle.' },
    { title: 'Palette', html: '<div class="lep-pal"><div style="background:#5E6442;color:#F2EEE3">Olive</div><div style="background:#E9E3D6;color:#3B3A33">Stone</div><div style="background:#A66A3F;color:#F6ECE3">Earth</div><div style="background:#23241F;color:#E9E3D6">Ink</div></div>', ambient: 'linear-gradient(160deg,#5E6442,#A66A3F)', text: 'Four colours taken from the grove: the leaf, the stone, the earth and the ink.' },
    { title: 'Full range', image: 'olea/linha.jpg', ambient: 'olea/amb-linha.jpg', text: 'Three sizes and a gift box, in one family of frosted glass.' },
    { title: 'Typography', html: '<div class="lep-type"><b>Aa</b></div>', ambient: '#6A645A', text: 'A high-contrast serif for headings and a quiet sans for everything else.' },
    { title: 'Stationery', image: 'olea/papelaria.jpg', ambient: 'olea/amb-papelaria.jpg', text: 'Linen paper and olive green in a single colour, with no varnish or gloss.' },
    { title: 'Tote bag', image: 'olea/ecobag.jpg', ambient: 'olea/amb-ecobag.jpg', text: 'Raw cotton and the name in green, for the market and the shop.' },
    { title: 'At the table', image: 'olea/mesa.jpg', ambient: 'olea/amb-mesa.jpg', text: 'The product where it belongs: bread, salt and this year’s oil.' }
  ];

  /* ------------------------------------------------------------------ small tools */
  var clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  var smooth = function (a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var wrapN = function (x, m) { return ((x % m) + m) % m; };
  var wdiff = function (x, m) { return wrapN(x + m / 2, m) - m / 2; };
  var f2 = function (x) { return x.toFixed(2); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var mk = function (cls, tag) { var e = document.createElement(tag || 'div'); if (cls) e.className = cls; return e; };
  // cubic-bezier as a function, for the two fades that are not springs
  var bez = function (x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    return function (x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      var t = x;
      for (var i = 0; i < 8; i++) { var e = ((ax * t + bx) * t + cx) * t - x, d = (3 * ax * t + 2 * bx) * t + cx; if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break; t -= e / d; }
      t = clamp(t, 0, 1); return ((ay * t + by) * t + cy) * t;
    };
  };
  var EASE_OUT = bez(0.2, 0, 0, 1), EASE_IO = bez(0.45, 0, 0.25, 1);
  var tween = function (tw, clock) { return tw.from + (tw.to - tw.from) * tw.ease(clamp((clock - tw.t0) / tw.dur, 0, 1)); };

  function Spring(value, stiffness) { this.x = value; this.v = 0; this.target = value; this.k = stiffness; this.c = 2 * Math.sqrt(stiffness); }
  Spring.prototype.step = function (dt) {   // critically damped: it never overshoots
    var n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (var i = 0; i < n; i++) { this.v += (-this.k * (this.x - this.target) - this.c * this.v) * h; this.x += this.v * h; }
    return this.x;
  };

  /* One position s (in pages) for the strip. On its own it drifts forward with a speed that breathes: slow while a page
     sits in the middle, full speed between pages, never a stop. Any input hands over to a critically damped spring
     that keeps the current velocity, so the two never meet with a hitch. */
  function Track(M, period) {
    this.M = M; this.s = 0; this.vel = 0; this.mode = 'auto'; this.gain = 0;
    this.hover = false; this.focus = false; this.paused = REDUCE; this.lock = false; this.idle = 99; this.wheelT = 0;
    this.eps = 0.12; this.vmax = (1 / Math.sqrt(this.eps)) / period;
    this.sp = new Spring(0, 42);
  }
  Track.prototype = {
    touch: function () { this.idle = 0; },
    wantAuto: function () { return !this.lock && !this.paused && !this.hover && !this.focus && this.idle > 2.4; },
    settleTo: function (target, v) { this.mode = 'settle'; this.sp.x = this.s; this.sp.v = v === undefined ? this.vel : v; this.sp.target = target; },
    base: function () { return this.mode === 'settle' ? Math.round(this.sp.target) : (this.vel > 0.02 ? Math.ceil(this.s - 0.04) : Math.round(this.s)); },
    release: function (v) { this.touch(); this.settleTo(Math.round(this.s + clamp(v * 0.22, -2.5, 2.5)), v); },
    goto: function (slot) { this.touch(); var b = this.base(); this.settleTo(b + wdiff(slot - b, this.M)); },
    holdAt: function (slot) { this.touch(); this.settleTo(this.s + wdiff(slot - this.s, this.M)); },
    nudge: function (n) { this.touch(); this.settleTo(this.base() + n); },
    wheel: function (ds) { this.touch(); if (this.mode !== 'settle') this.settleTo(this.s); this.sp.target += ds; this.wheelT = 0.16; },
    step: function (dt) {
      this.idle += dt;
      if (this.mode === 'drag') return;
      if (this.mode === 'auto') {
        if (!this.wantAuto()) {
          var fr = this.s - Math.floor(this.s);
          this.settleTo(fr < 0.03 ? Math.floor(this.s) : Math.ceil(this.s), this.vel);
          this.gain = 0;
          return;
        }
        this.gain += (1 - this.gain) * (1 - Math.exp(-1.6 * dt));
        var sn = Math.sin(Math.PI * (this.s - Math.round(this.s)));
        this.vel = this.vmax * (this.eps + (1 - this.eps) * sn * sn) * this.gain;
        this.s += this.vel * dt;
        return;
      }
      if (this.wheelT > 0) { this.wheelT -= dt; if (this.wheelT <= 0) this.sp.target = Math.round(this.sp.target); }
      var prev = this.s;
      this.s = this.sp.step(dt);
      this.vel = (this.s - prev) / dt;
      if (this.wheelT <= 0 && Math.abs(this.s - this.sp.target) < 1e-3 && Math.abs(this.sp.v) < 3e-3) {
        this.s = this.sp.target; this.sp.v = 0; this.vel = 0;
        if (this.wantAuto()) { this.mode = 'auto'; this.gain = 0; }
      }
    }
  };

  // letters blur out and in, one after another; a caption never pops
  function morph(el, text, instant) {
    var cur = el.querySelector('.lep-mw.on');
    if (cur && cur.getAttribute('data-t') === text) return;
    var nw = mk('lep-mw on', 'span'); nw.setAttribute('data-t', text);
    Array.from(text).forEach(function (ch) { var s = mk('', 'span'); s.textContent = ch; nw.appendChild(s); });
    el.appendChild(nw);
    if (cur) {
      cur.classList.remove('on');
      if (instant || !cur.animate) { cur.remove(); return; }
      var a = cur.animate(REDUCE ? [{ opacity: 1 }, { opacity: 0 }] :
        [{ opacity: 1, filter: 'blur(0px)', transform: 'translateY(0)' }, { opacity: 0, filter: 'blur(4px)', transform: 'translateY(-.22em)' }],
        { duration: REDUCE ? 160 : 280, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
      a.onfinish = function () { cur.remove(); };
    }
    if (instant || !cur || !nw.animate) return;
    Array.from(nw.children).forEach(function (s, i) {
      s.animate(REDUCE ? [{ opacity: 0 }, { opacity: 1 }] :
        [{ opacity: 0, filter: 'blur(5px)', transform: 'translateY(.28em)' }, { opacity: 1, filter: 'blur(0px)', transform: 'translateY(0)' }],
        { duration: REDUCE ? 200 : 560, delay: REDUCE ? 0 : 70 + i * 14, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' });
    });
  }

  var ARROW_L = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 2.5 4 6l3.5 3.5"/></svg>';
  var ARROW_R = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 2.5 8 6 4.5 9.5"/></svg>';
  var PLUS = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M6 2v8M2 6h8"/></svg>';
  var CLOSE = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8"/></svg>';

  function leporello(host, o) {
    o = o || {};
    var base = o.base || '';
    var src = function (u) { return /^(https?:|data:|blob:|\/)/.test(u) ? u : base + u; };
    var pages = (o.pages && o.pages.length ? o.pages : OLEA).map(function (p) {
      return { title: p.title || '', text: p.text || '', image: p.image ? src(p.image) : '', html: p.html || '', ambient: p.ambient ? (/\.(jpe?g|png|webp|avif)(\?|$)/i.test(p.ambient) ? 'url(\'' + src(p.ambient) + '\') center/cover' : p.ambient) : '' };
    });
    var N = pages.length, k = Math.ceil(16 / N);
    if ((N * k) % 2) k++;
    var M = N * k;                                     // slots: each page several times round the loop, an even count
    var L = Object.assign({ region: 'Brand book', open: 'Open', close: 'Back to the book', prev: 'Previous page', next: 'Next page' }, o.labels || {});
    var kicker = o.kicker === undefined ? 'OLEA' : o.kicker, title = o.title === undefined ? 'Brand <em>book</em>' : o.title;
    if (o.fonts !== false && !document.querySelector('link[data-leporello-fonts]')) {
      var ln = document.createElement('link'); ln.rel = 'stylesheet'; ln.href = FONTS; ln.setAttribute('data-leporello-fonts', '');
      document.head.appendChild(ln);
    }

    /* ---------------------------------------------------------------- markup */
    var root = mk('lep');
    root.setAttribute('role', 'region'); root.setAttribute('aria-roledescription', 'carousel'); root.setAttribute('aria-label', L.region);
    var amb = mk('lep-amb');
    pages.forEach(function (p) {
      var i = mk('', 'i');
      if (p.ambient) i.style.background = p.ambient;
      else if (p.image) { i.style.background = 'url(\'' + p.image + '\') center/cover'; i.className = 'blur'; }
      amb.appendChild(i);
    });
    var head = mk('lep-head');
    head.innerHTML = (kicker ? '<small>' + esc(kicker) + '</small>' : '') + (title ? '<h3 class="lep-title">' + title + '</h3>' : '');
    var scene = mk('lep-scene'); scene.tabIndex = 0;
    var floor = mk('lep-floor'), world = mk('lep-world'), cur = mk('lep-cur');
    cur.textContent = L.open;
    scene.append(floor, world, cur);
    var cap = mk('lep-cap');
    cap.innerHTML = '<div class="lep-row"><span class="lep-num lep-morph"></span><span class="lep-name lep-morph"></span></div><div class="lep-dots" aria-hidden="true"><span class="lep-dt-row"></span><b></b><b></b></div>';
    var od = mk('lep-od'); od.setAttribute('aria-hidden', 'true');
    od.innerHTML = '<div class="lep-od-bg"></div><div class="lep-od-media"></div><div class="lep-od-text"><span class="lep-od-k"></span><h4></h4><p></p>' +
      '<div class="lep-od-nav"><button type="button" class="lep-od-prev" aria-label="' + esc(L.prev) + '">' + ARROW_L + '</button><button type="button" class="lep-od-next" aria-label="' + esc(L.next) + '">' + ARROW_R + '</button></div></div>' +
      '<button type="button" class="lep-od-x" aria-label="' + esc(L.close) + '">' + CLOSE + '</button>';
    root.append(amb, head, scene, cap, od);
    host.innerHTML = '';
    host.appendChild(root);

    var items = [];
    for (var i = 0; i < M; i++) {
      var p = pages[i % N], el = mk('lep-page');
      el.setAttribute('data-slot', i);
      el.innerHTML = (p.html || (p.image ? '<img class="lep-img" src="' + esc(p.image) + '" alt="" draggable="false" decoding="async">' : '')) +
        '<div class="lep-sh"></div><span class="lep-plus" aria-hidden="true">' + PLUS + '</span>';
      world.appendChild(el);
      items.push({ el: el, sh: el.querySelector('.lep-sh'), vis: true });
    }
    var ambEls = Array.from(amb.children), ambW = new Float64Array(N).fill(-1);
    var numEl = cap.querySelector('.lep-num'), nameEl = cap.querySelector('.lep-name');
    var dotRow = cap.querySelector('.lep-dt-row'), pills = cap.querySelectorAll('.lep-dots b');
    dotRow.innerHTML = new Array(N + 1).join('<i></i>');
    cap.querySelector('.lep-dots').style.width = (N * 24 - 6) + 'px';
    var odBg = od.querySelector('.lep-od-bg'), odMedia = od.querySelector('.lep-od-media'), odText = od.querySelector('.lep-od-text');
    var odK = od.querySelector('.lep-od-k'), odH = od.querySelector('h4'), odP = od.querySelector('p');

    /* ---------------------------------------------------------------- layout */
    var tr = new Track(M, o.period || 3.6);
    tr.paused = REDUCE || o.autoplay === false;
    var W = 0, H = 0, Wp = 180, Hp = 240, ppu = 180, ax = new Float64Array(M + 1), px = new Float64Array(M + 1), pz = new Float64Array(M + 1);
    var dirty = true, lastS = NaN, idx = -1, centre = -1;
    function measure() {
      W = scene.clientWidth; H = scene.clientHeight;
      if (!W || !H) return;
      Wp = o.page || clamp(W * 0.2, 104, 240); Hp = Math.min(Wp * 4 / 3, H - 24); Wp = Math.min(Wp, Hp * 0.75);
      ppu = Wp;
      root.style.setProperty('--lep-pw', Wp + 'px');
      items.forEach(function (it) { it.el.style.width = Wp + 'px'; it.el.style.height = Hp + 'px'; });
      floor.style.top = (H / 2 + Hp / 2 + 12) + 'px';
      if (D.mode === 'open') { var t = target(); D.X.target = t.x; D.Y.target = t.y; D.Wd.target = t.w; D.Hd.target = t.h; }
      dirty = true;
    }

    /* ---------------------------------------------------------------- the strip */
    function render(s) {
      var k0 = Math.round(s), u = s - (k0 - 0.5), cx = W / 2, top = H / 2 - Hp / 2 - 4, half = W / 2 + 40;
      var maxA = 80 * Math.PI / 180, C = M / 2;
      // page j spans chain positions [j - 0.5, j + 0.5]; alternate creases fold the opposite way, more so far from the middle
      for (var n = 0; n < M; n++) { var j = k0 - C + n; ax[n] = (wrapN(j, 2) ? -1 : 1) * maxA * smooth(0.3, 3.2, Math.abs(j - s)); }
      px[C] = -u * Wp * Math.cos(ax[C]); pz[C] = -u * Wp * Math.sin(ax[C]);
      for (n = C; n < M; n++) { px[n + 1] = px[n] + Wp * Math.cos(ax[n]); pz[n + 1] = pz[n] + Wp * Math.sin(ax[n]); }
      for (n = C; n > 0; n--) { px[n - 1] = px[n] - Wp * Math.cos(ax[n - 1]); pz[n - 1] = pz[n] - Wp * Math.sin(ax[n - 1]); }
      var z0 = -Wp * 0.25;
      for (n = 0; n < M; n++) {
        var it = items[wrapN(k0 - C + n, M)], a = ax[n];
        if (px[n + 1] < -half || px[n] > half) { if (it.vis) { it.el.style.visibility = 'hidden'; it.vis = false; } continue; }
        if (!it.vis) { it.el.style.visibility = ''; it.vis = true; }
        it.el.style.transform = 'translate3d(' + f2(cx + px[n]) + 'px,' + f2(top) + 'px,' + f2(pz[n] + z0) + 'px) rotateY(' + (-a).toFixed(4) + 'rad)';
        it.sh.style.opacity = (0.02 + 0.3 * (1 - Math.cos(a - 0.52))).toFixed(3);   // light from the front left
      }
    }
    function captions(s) {
      var i = wrapN(Math.round(s), N);
      if (i !== idx) {
        var first = idx < 0; idx = i;
        morph(numEl, pad(i + 1), first); morph(nameEl, pages[i].title, first);
        if (!first) host.dispatchEvent(new CustomEvent('leporellochange', { bubbles: true, detail: { index: i } }));
      }
      var p = wrapN(s, N);
      pills[0].style.transform = 'translate3d(' + f2(p * 24) + 'px,0,0)';
      pills[1].style.transform = 'translate3d(' + f2((p - N) * 24) + 'px,0,0)';
      // the stage takes the light of the page in the middle, cross-faded as pages pass
      for (var k = 0; k < N; k++) {
        var w = Math.max(0, 1 - Math.abs(wdiff(k - s, N)));
        if (Math.abs(w - ambW[k]) > 0.004) { ambW[k] = w; ambEls[k].style.opacity = w.toFixed(3); }
      }
      var c = wrapN(Math.round(s), M), want = Math.abs(s - Math.round(s)) < 0.18 ? c : -1;
      if (want !== centre) {
        if (centre >= 0) items[centre].el.classList.remove('lep-center');
        if (want >= 0) items[want].el.classList.add('lep-center');
        centre = want;
      }
    }

    /* ---------------------------------------------------------------- the page of its own */
    var D = { mode: 'closed', clock: 0, queue: [], X: new Spring(0, 150), Y: new Spring(0, 150), Wd: new Spring(0, 150), Hd: new Spring(0, 150), bgT: null, bg: 0, slot: -1 };
    function local(r) { var b = root.getBoundingClientRect(); return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height }; }
    function target() {
      var w = root.clientWidth, h = root.clientHeight;
      return w >= 600 ? { x: 0, y: 0, w: Math.round(w * 0.58), h: h } : { x: 0, y: 0, w: w, h: Math.round(h * 0.52) };
    }
    function fillMedia(i, fresh) {
      var box = mk('');
      box.innerHTML = pages[i].html || (pages[i].image ? '<img class="lep-img" src="' + esc(pages[i].image) + '" alt="">' : '');
      if (fresh || !box.animate) { odMedia.innerHTML = ''; odMedia.appendChild(box); return; }
      box.style.opacity = '0'; odMedia.appendChild(box);
      box.animate([{ opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)' }], { duration: 420, easing: 'cubic-bezier(.2,0,0,1)', fill: 'forwards' })
        .onfinish = function () { box.style.opacity = '1'; Array.from(odMedia.children).forEach(function (c) { if (c !== box) c.remove(); }); };
    }
    function fillText(i) { odK.textContent = pad(i + 1) + ' / ' + pad(N); odH.textContent = pages[i].title; odP.textContent = pages[i].text; }
    // the page in the middle grows out of the strip into a page of its own; four springs carry its box
    function openPage(slot) {
      if (D.mode !== 'closed') return;
      if (slot === undefined) slot = wrapN(Math.round(tr.s), M);
      var i = slot % N, page = items[slot].el, a = local(page.getBoundingClientRect()), b = target();
      tr.holdAt(slot); tr.lock = true;
      D.slot = slot;
      fillMedia(i, true); fillText(i);
      D.X.x = a.x; D.Y.x = a.y; D.Wd.x = a.w; D.Hd.x = a.h; D.X.v = D.Y.v = D.Wd.v = D.Hd.v = 0;
      D.X.target = b.x; D.Y.target = b.y; D.Wd.target = b.w; D.Hd.target = b.h;
      if (REDUCE) { D.X.x = b.x; D.Y.x = b.y; D.Wd.x = b.w; D.Hd.x = b.h; }
      page.classList.add('lep-held'); odMedia.style.visibility = 'visible'; scene.style.pointerEvents = 'none';
      cur.classList.remove('lep-on'); scene.classList.remove('lep-peek'); cs.on = false;
      od.classList.add('lep-on'); od.setAttribute('aria-hidden', 'false');
      D.mode = 'open'; D.clock = 0; D.queue = [];
      D.bgT = { from: D.bg, to: 1, t0: 60, dur: 520, ease: EASE_OUT };
      D.queue.push({ at: REDUCE ? 0 : 420, fn: function () { od.classList.add('lep-ui'); od.querySelector('.lep-od-x').focus({ preventScroll: true }); } });
      host.dispatchEvent(new CustomEvent('leporelloopen', { bubbles: true, detail: { index: i } }));
    }
    function closePage() {
      if (D.mode !== 'open') return;
      od.classList.remove('lep-ui');
      D.mode = 'closing'; D.clock = 0; D.queue = [];
      D.bgT = { from: D.bg, to: 0, t0: 120, dur: 480, ease: EASE_IO };
      D.queue.push({ at: 120, fn: function () {
        var a = local(items[D.slot].el.getBoundingClientRect());
        D.X.target = a.x; D.Y.target = a.y; D.Wd.target = a.w; D.Hd.target = a.h;
        if (REDUCE) { D.X.x = a.x; D.Y.x = a.y; D.Wd.x = a.w; D.Hd.x = a.h; }
      } });
      D.queue.push({ at: REDUCE ? 200 : 900, fn: function () {
        items[D.slot].el.classList.remove('lep-held');
        odMedia.style.visibility = 'hidden';
        od.classList.remove('lep-on'); od.setAttribute('aria-hidden', 'true');
        D.mode = 'closed'; tr.lock = false; tr.touch(); scene.style.pointerEvents = ''; scene.style.opacity = '';
        scene.focus({ preventScroll: true });
      } });
      host.dispatchEvent(new CustomEvent('leporelloclose', { bubbles: true, detail: { index: D.slot % N } }));
    }
    // inside the page, the strip turns behind it, so closing lands on the page you were reading
    function turnPage(dir) {
      if (D.mode !== 'open') return;
      var slot = wrapN(D.slot + dir, M), i = slot % N;
      items[D.slot].el.classList.remove('lep-held'); items[slot].el.classList.add('lep-held');
      tr.holdAt(slot);
      D.slot = slot;
      fillMedia(i, false);
      odText.classList.add('lep-swap');
      setTimeout(function () { fillText(i); odText.classList.remove('lep-swap'); }, 170);
    }
    od.querySelector('.lep-od-x').addEventListener('click', closePage);
    od.querySelector('.lep-od-prev').addEventListener('click', function () { turnPage(-1); });
    od.querySelector('.lep-od-next').addEventListener('click', function () { turnPage(1); });

    /* ---------------------------------------------------------------- input */
    var cs = { x: 0, y: 0, tx: 0, ty: 0, on: false }, drag = null, engaged = false;
    scene.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') tr.hover = true; });
    scene.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'mouse') { tr.hover = false; tr.touch(); tr.idle = 1.4; }
      engaged = false; cs.on = false; cur.classList.remove('lep-on'); scene.classList.remove('lep-peek');
    });
    scene.addEventListener('focus', function () { tr.focus = scene.matches(':focus-visible'); });
    scene.addEventListener('blur', function () { tr.focus = false; });
    // a paper disc follows the pointer over the page that opens
    scene.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse' && !drag) {
        var r = scene.getBoundingClientRect(), over = !!(e.target.closest && e.target.closest('.lep-page.lep-center')) && D.mode === 'closed';
        cs.tx = e.clientX - r.left; cs.ty = e.clientY - r.top;
        if (over && !cs.on) { cs.x = cs.tx; cs.y = cs.ty; }
        cs.on = over; cur.classList.toggle('lep-on', over); scene.classList.toggle('lep-peek', over);
      }
      if (!drag || e.pointerId !== drag.id) return;
      var p = e.clientX;
      if (!drag.moved) {
        if (Math.abs(p - drag.p0) < 5) return;
        drag.moved = true; drag.p0 = p; drag.s0 = tr.s; drag.t = e.timeStamp;
        scene.setPointerCapture(e.pointerId); scene.classList.add('lep-drag'); tr.mode = 'drag'; tr.touch();
        cs.on = false; cur.classList.remove('lep-on'); scene.classList.remove('lep-peek');   // a drag from the open-able page keeps its cursor
        return;
      }
      var dts = Math.max(4, e.timeStamp - drag.t) / 1000, ns = drag.s0 - (p - drag.p0) / ppu;
      var inst = (ns - tr.s) / dts, kk = 1 - Math.exp(-dts / 0.05);
      drag.vel += (inst - drag.vel) * kk;
      tr.s = ns; tr.vel = drag.vel; drag.t = e.timeStamp;
    });
    scene.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      engaged = true;
      drag = { id: e.pointerId, p0: e.clientX, s0: tr.s, moved: false, t: e.timeStamp, vel: 0 };
    });
    function end(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag; drag = null;
      scene.classList.remove('lep-drag');
      if (d.moved) { tr.release(e.timeStamp - d.t > 90 ? 0 : d.vel); return; }
      if (e.type !== 'pointerup') return;
      var card = e.target.closest && e.target.closest('[data-slot]');
      if (!card) return;
      var slot = +card.getAttribute('data-slot');
      if (slot === wrapN(Math.round(tr.s), M) && Math.abs(tr.s - Math.round(tr.s)) < 0.2) openPage(slot);
      else tr.goto(slot);
    }
    scene.addEventListener('pointerup', end);
    scene.addEventListener('pointercancel', end);
    scene.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      tr.wheel(e.deltaX * (e.deltaMode === 1 ? 16 : 1) / ppu);
    }, { passive: false });
    scene.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPage(); return; }
      var next = e.key === 'ArrowRight' || e.key === 'ArrowDown', prev = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
      if (!next && !prev) return;
      e.preventDefault(); tr.nudge(next ? 1 : -1);
    });
    root.addEventListener('keydown', function (e) {
      if (D.mode !== 'open') return;
      if (e.key === 'Escape') closePage();
      else if (e.key === 'ArrowRight') turnPage(1);
      else if (e.key === 'ArrowLeft') turnPage(-1);
    });

    /* ---------------------------------------------------------------- the loop */
    var raf = 0, last = performance.now(), visible = true, alive = true;
    function frame(now) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      var dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000)); last = now;
      if (!visible || document.hidden || dt === 0) return;
      tr.step(dt);
      var s = tr.s;
      if (dirty || s !== lastS) { render(s); captions(s); lastS = s; dirty = false; }
      if (cs.on) {
        var kc = 1 - Math.exp(-18 * dt); cs.x += (cs.tx - cs.x) * kc; cs.y += (cs.ty - cs.y) * kc;
        cur.style.transform = 'translate3d(' + f2(cs.x) + 'px,' + f2(cs.y) + 'px,0)';
      }
      if (D.mode === 'closed') return;
      D.clock += dt * 1000;
      while (D.queue.length && D.queue[0].at <= D.clock) D.queue.shift().fn();
      D.X.step(dt); D.Y.step(dt); D.Wd.step(dt); D.Hd.step(dt);
      if (D.bgT) D.bg = tween(D.bgT, D.clock);
      var m = odMedia.style, mw = Math.max(1, D.Wd.x);
      m.transform = 'translate3d(' + f2(D.X.x) + 'px,' + f2(D.Y.x) + 'px,0)';
      m.width = f2(mw) + 'px'; m.height = f2(Math.max(1, D.Hd.x)) + 'px';
      odMedia.style.setProperty('--lep-pw', f2(mw) + 'px');
      odBg.style.opacity = D.bg.toFixed(3);
      head.style.opacity = (1 - D.bg).toFixed(3);
      scene.style.opacity = (1 - 0.92 * D.bg).toFixed(3);
    }
    var ro = new ResizeObserver(measure); ro.observe(scene);
    var io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { rootMargin: '120px' }) : null;
    if (io) io.observe(root);
    measure();
    raf = requestAnimationFrame(frame);

    return {
      open: function (i) { if (i === undefined) openPage(); else { var slot = wrapN(Math.round(tr.s), M); slot += wdiff(i - slot % N, N); tr.holdAt(wrapN(slot, M)); setTimeout(function () { openPage(wrapN(slot, M)); }, REDUCE ? 0 : 700); } },
      close: closePage,
      next: function () { if (D.mode === 'open') turnPage(1); else tr.nudge(1); },
      prev: function () { if (D.mode === 'open') turnPage(-1); else tr.nudge(-1); },
      go: function (i) { var b = Math.round(tr.s); tr.goto(wrapN(b + wdiff(i - wrapN(b, N), N), M)); },
      play: function () { closePage(); tr.paused = false; tr.idle = 99; },
      pause: function () { tr.paused = true; },
      get index() { return idx; },
      get position() { return tr.s; },
      get isOpen() { return D.mode === 'open'; },
      destroy: function () { alive = false; cancelAnimationFrame(raf); ro.disconnect(); if (io) io.disconnect(); root.remove(); }
    };
  }

  window.leporello = leporello;
})();
