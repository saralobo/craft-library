/*! Record crate · Sara Lobo Library · https://saralobolibrary.com/crate · MIT */
/* A record collection browsed like a crate. The records stand in depth and drift on their own, slowing while one is in
   front; the one in front tips forward as you drag or scroll, and its title, artist and year tip with it while the
   next record's stand up behind. Play turns the cover into the record itself: it flies to the player, rounds into a
   circle, and its art shrinks into the label to uncover the vinyl, while the cover's square widens into the player's
   ground. The player's things pop and rise in; play and pause are one shape; the next track presses a new label on and
   floods the backdrop from the record. Minimising contracts the ground into the mini player, bottom edge first, and
   the record keeps spinning in it. Nothing fades in: every state grows out of the one before, on springs that keep
   their speed, so any change can be interrupted half-way.
   crate(el, { records, layout, autoplay, playing, start, avatar, labels, fonts, base, assets }) -> { open(i), close, play, pause,
   toggle, next, prev, go(i), index, playing, isOpen, destroy }. Events on el: cratechange, crateopen, crateclose,
   crateplay, cratepause, crateskip (detail: { index }). */
(function () {
  'use strict';

  var FONTS = 'https://fonts.googleapis.com/css2?family=Figtree:wght@500;600;700;800&display=swap';
  var REDUCE = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var RECORDS = [
    { title: 'Midnight Drive', artist: 'Night Sail', year: '1986', cover: 'records/midnight.jpg', track: 'Highway 84', duration: 252, songs: 9, tint: '#52274A' },
    { title: 'Chrome Heart', artist: 'Coral Static', year: '1984', cover: 'records/chrome.jpg', track: 'Heart of Chrome', duration: 236, songs: 10, tint: '#332950' },
    { title: 'Grid Runner', artist: 'Polygon', year: '1986', cover: 'records/grid.jpg', track: 'Run the Grid', duration: 301, songs: 8, tint: '#302B4E' },
    { title: 'Analog Ghost', artist: 'Polar Arcade', year: '1985', cover: 'records/ghost.jpg', track: 'Static Phantom', duration: 268, songs: 11, tint: '#392D4C' },
    { title: 'Cathedral', artist: 'Groove', year: '1987', cover: 'records/cathedral.jpg', track: 'Central Nave', duration: 344, songs: 7, tint: '#2E2F4C' },
    { title: 'Mirage', artist: 'Dune FM', year: '1983', cover: 'records/mirage.jpg', track: 'Asphalt Heat', duration: 217, songs: 9, tint: '#5E1C1E' },
    { title: 'Neon Archive', artist: 'Lumen', year: '1988', cover: 'records/archive.jpg', track: 'B-Side', duration: 289, songs: 12, tint: '#3D2E4B' },
    { title: 'Corridor', artist: 'Night Arcade', year: '1984', cover: 'records/corridor.jpg', track: 'Magnetic Tape', duration: 255, songs: 10, tint: '#393248' }
  ];
  var VINYL = 'records/vinyl.webp', AVATAR = 'records/chrome.jpg';
  var LABELS = {
    region: 'Your records', home: 'Home', search: 'Search', library: 'Your Library', album: 'Album', songs: 'songs',
    playingFrom: 'Playing from your library', play: 'Play', pause: 'Pause', previous: 'Previous', next: 'Next',
    shuffle: 'Shuffle', repeat: 'Repeat', like: 'Like', save: 'Save to library', download: 'Download', more: 'More options',
    minimize: 'Minimize player', add: 'Add'
  };

  /* ------------------------------------------------------------------ small tools */
  var clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  var smooth = function (a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var wrapN = function (x, m) { return ((x % m) + m) % m; };
  var wdiff = function (x, m) { return wrapN(x + m / 2, m) - m / 2; };
  var f2 = function (x) { return x.toFixed(2); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var mmss = function (t) { return Math.floor(t / 60) + ':' + pad(Math.floor(t % 60)); };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var mk = function (cls, tag) { var e = document.createElement(tag || 'div'); if (cls) e.className = cls; return e; };
  // cubic-bezier as a function, for the few scripted moves that are not springs
  var bez = function (x1, y1, x2, y2) {
    var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    return function (x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      var t = x;
      for (var i = 0; i < 8; i++) { var e = ((ax * t + bx) * t + cx) * t - x, d = (3 * ax * t + 2 * bx) * t + cx; if (Math.abs(e) < 1e-5 || Math.abs(d) < 1e-6) break; t -= e / d; }
      t = clamp(t, 0, 1); return ((ay * t + by) * t + cy) * t;
    };
  };
  var EASE_K = bez(0.45, 0, 0.25, 1), EASE_OUT = bez(0.2, 0, 0, 1);
  var tween = function (tw, clock) { return tw.from + (tw.to - tw.from) * tw.ease(clamp((clock - tw.t0) / tw.dur, 0, 1)); };

  function Spring(value, stiffness, zeta) {
    this.x = value; this.v = 0; this.target = value; this.k = stiffness || 42; this.c = 2 * (zeta || 1) * Math.sqrt(this.k);
  }
  Spring.prototype.step = function (dt) {
    var n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (var i = 0; i < n; i++) { this.v += (-this.k * (this.x - this.target) - this.c * this.v) * h; this.x += this.v * h; }
    return this.x;
  };

  /* The crate's one position s (in records). On its own it drifts forward with a speed that breathes: slow while a
     record stands in front, quick between records, never a stop. Any input hands over to a critically damped spring
     that keeps the current velocity, so the two never meet with a hitch. */
  function Track(M, period, start) {
    this.M = M; this.s = start; this.vel = 0; this.mode = 'auto'; this.gain = 0;
    this.hover = false; this.focus = false; this.paused = REDUCE; this.idle = 99; this.wheelT = 0; this.lock = false;
    this.eps = 0.12; this.vmax = (1 / Math.sqrt(this.eps)) / period;
    this.sp = new Spring(start, 42);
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

  // a damped spring's step response as a CSS linear() easing, for the one-shot moves (text, washes, the label)
  var springEase = (function () {
    var cache = {};
    return function (k, zeta) {
      var key = k + '/' + zeta;
      if (cache[key]) return cache[key];
      var c = 2 * zeta * Math.sqrt(k), h = 1 / 600, pts = [0], x = 0, v = 0, t = 0;
      for (var i = 1; i < 1800; i++) {
        v += (-k * (x - 1) - c * v) * h; x += v * h; t += h;
        if (i % 10 === 0) { pts.push(+x.toFixed(4)); if (t > 0.1 && Math.abs(1 - x) < 4e-4 && Math.abs(v) < 4e-3) break; }
      }
      pts[pts.length - 1] = 1;
      return (cache[key] = { easing: 'linear(' + pts.join(',') + ')', dur: Math.round(t * 1000) });
    };
  })();
  // a text change: the old letters rise out through the line's mask, then the new ones rise in from under it, one after
  // another (dir -1 runs it downwards, for going back)
  function rise(el, text, o) {
    o = o || {};
    var dir = o.dir || 1, cur = el.querySelector('.cr-mw.cr-cur');
    if (cur && cur.dataset.text === text) return;
    var nw = mk('cr-mw cr-cur', 'span');
    nw.dataset.text = text;
    Array.from(String(text)).forEach(function (ch) { var s = document.createElement('span'); s.textContent = ch; nw.appendChild(s); });
    el.appendChild(nw);
    var off = function (d) { return 'translateY(calc(' + d * 100 + '% + ' + d * 0.5 + 'em))'; };
    if (cur) {
      cur.classList.remove('cr-cur');
      var ls = Array.from(cur.children);
      if (o.instant || REDUCE || !ls.length) cur.remove();
      else {
        var left = ls.length;
        ls.forEach(function (s, i) {
          var from = 'translateY(0)', run = s.getAnimations();
          if (run.length) { from = getComputedStyle(s).transform; run.forEach(function (a) { a.cancel(); }); }
          s.animate([{ transform: from === 'none' ? 'translateY(0)' : from }, { transform: off(-dir) }],
            { duration: 150, delay: i * 5, easing: 'cubic-bezier(.55,0,.85,.4)', fill: 'forwards' }).onfinish = function () { if (--left === 0) cur.remove(); };
        });
      }
    }
    if (o.instant || REDUCE || !cur) return;
    var sp = springEase(200, 0.8);
    Array.from(nw.children).forEach(function (s, i) {
      s.animate([{ transform: off(dir) }, { transform: 'translateY(0)' }], { duration: sp.dur, delay: (o.delay || 0) + 115 + i * 11, easing: sp.easing, fill: 'backwards' });
    });
  }
  // play and pause are one shape: the two bars fold into the two halves of the triangle
  var PP_SHAPE = (function () {
    var A = [8, 4.9], B = [8, 19.1], C = [20.2, 12];
    var at = function (x) { var u = (x - A[0]) / (C[0] - A[0]); return [A[1] + (C[1] - A[1]) * u, B[1] + (C[1] - B[1]) * u]; };
    var p1 = at(14.4), p2 = at(14.1);
    return {
      pause: [[5.8, 4.4, 9.9, 4.4, 9.9, 19.6, 5.8, 19.6], [14.1, 4.4, 18.2, 4.4, 18.2, 19.6, 14.1, 19.6]],
      play: [[8, 4.9, 14.4, p1[0], 14.4, p1[1], 8, 19.1], [14.1, p2[0], 20.2, 12, 20.2, 12, 14.1, p2[1]]]
    };
  })();
  var ppD = function (v, i) {
    var a = PP_SHAPE.pause[i], b = PP_SHAPE.play[i], d = '';
    for (var j = 0; j < 8; j += 2) d += (j ? 'L' : 'M') + (a[j] + (b[j] - a[j]) * v).toFixed(2) + ' ' + (a[j + 1] + (b[j + 1] - a[j + 1]) * v).toFixed(2);
    return d + 'Z';
  };
  var PPM = function (w) {
    return '<svg class="cr-ppm" width="' + w + '" height="' + w + '" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" aria-hidden="true"><path d="' + ppD(1, 0) + '"/><path d="' + ppD(1, 1) + '"/></svg>';
  };
  // the player's things, each on its own spring, set off in order. pop: an icon that grows from nothing. line: a line
  // of text that rises out of its mask. bar: a bar that draws across from the left
  var Chrome = {
    make: function (el, kind, order) { return { el: el, kind: kind, order: order, sp: new Spring(1, 220), want: 1, at: 0, last: -1 }; },
    to: function (items, on, t0, o) {
      o = o || {};
      items.forEach(function (it) {
        var k = o.k || (on ? (it.kind === 'pop' ? 320 : it.kind === 'bar' ? 150 : 210) : 560);
        var z = on ? (it.kind === 'pop' ? 0.72 : it.kind === 'bar' ? 1 : 0.84) : 1;
        it.sp.k = k; it.sp.c = 2 * z * Math.sqrt(k);
        it.at = t0 + (on ? it.order * 34 : 0);
        it.want = on ? 1 : 0;
      });
    },
    set: function (items, v) { var self = this; items.forEach(function (it) { it.sp.x = it.sp.target = it.want = v; it.sp.v = 0; it.at = 0; self.apply(it, v); it.last = v; }); },
    step: function (items, clock, dt) {
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (clock >= it.at) it.sp.target = it.want;
        var v = it.sp.step(dt);
        if (Math.abs(v - it.last) > 1e-4) { this.apply(it, v); it.last = v; }
      }
    },
    apply: function (it, v) {
      var s = it.el.style;
      if (it.kind === 'pop') s.scale = Math.max(0, v).toFixed(4);
      else if (it.kind === 'bar') s.scale = clamp(v, 0, 1.02).toFixed(4) + ' 1';
      else { var u = clamp(1 - v, -0.2, 1.2); s.setProperty('--cr-ry', 'calc(' + (u * 100).toFixed(2) + '% + ' + (u * 0.5).toFixed(3) + 'em)'); }
    }
  };
  // the ground's four edges and corner, each on its own spring: growing out of a cover the top runs a little behind, and
  // shrinking into the mini player the bottom lands first and the top last, so the sheet stretches as it goes
  var SHEET_OPEN = { t: [200, 0.9], r: [250, 0.9], b: [290, 0.9], l: [250, 0.9], rad: [300, 1] };
  var SHEET_CLOSE = { t: [190, 1], r: [260, 1], b: [340, 1], l: [260, 1], rad: [280, 1] };
  var FBG = [11, 8, 18];
  var rgbOf = function (s) { var m = String(s).match(/[\d.]+/g); return m && m.length >= 3 ? m.slice(0, 3).map(Number) : FBG; };
  var mixRGB = function (a, b, u) { return 'rgb(' + a.map(function (x, i) { return Math.round(x + (b[i] - x) * u); }).join(',') + ')'; };

  var SV = function (w, inner, fill) {
    return '<svg width="' + w + '" height="' + w + '" viewBox="0 0 24 24" ' + (fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"') + ' aria-hidden="true">' + inner + '</svg>';
  };
  var I = {
    prev: function (w) { return SV(w, '<rect x="4.5" y="5" width="2.4" height="14" rx="1"/><path d="M19.5 6.2v11.6c0 .8-.9 1.2-1.5.8l-9-5.8c-.6-.4-.6-1.2 0-1.6l9-5.8c.6-.4 1.5 0 1.5.8Z"/>', true); },
    next: function (w) { return SV(w, '<path d="M4.5 6.2v11.6c0 .8.9 1.2 1.5.8l9-5.8c.6-.4.6-1.2 0-1.6l-9-5.8c-.6-.4-1.5 0-1.5.8Z"/><rect x="17.1" y="5" width="2.4" height="14" rx="1"/>', true); },
    chev: function (w) { return SV(w, '<path d="M6 9.5l6 6 6-6"/>'); },
    more: function (w) { return SV(w, '<circle cx="5.5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18.5" cy="12" r="1.7"/>', true); },
    search: function (w) { return SV(w, '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>'); },
    plus: function (w) { return SV(w, '<path d="M12 5v14M5 12h14"/>'); },
    addc: function (w) { return SV(w, '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'); },
    down: function (w) { return SV(w, '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v8M8.5 12.5 12 16l3.5-3.5"/>'); },
    shuffle: function (w) { return SV(w, '<path d="M3 7h3.5c2.2 0 3.4 1.1 4.6 3.3l1.8 3.4c1.2 2.2 2.4 3.3 4.6 3.3H21"/><path d="M3 17h3.5c1.4 0 2.4-.5 3.2-1.4M13.3 8.4c.8-.9 1.8-1.4 3.2-1.4H21"/><path d="m18.5 4.5 2.5 2.5-2.5 2.5M18.5 14.5l2.5 2.5-2.5 2.5"/>'); },
    repeat: function (w) { return SV(w, '<path d="M17 3.5 20 6.5 17 9.5"/><path d="M4 11.5v-1a4 4 0 0 1 4-4h12"/><path d="M7 20.5 4 17.5 7 14.5"/><path d="M20 12.5v1a4 4 0 0 1-4 4H4"/>'); },
    heart: function (w) { return SV(w, '<path d="M12 20s-7-4.4-8.6-8.8C2.3 8 4.4 5 7.6 5c1.9 0 3.3 1 4.4 2.5C13.1 6 14.5 5 16.4 5c3.2 0 5.3 3 4.2 6.2C19 15.6 12 20 12 20Z"/>'); },
    heartF: function (w) { return SV(w, '<path d="M12 20s-7-4.4-8.6-8.8C2.3 8 4.4 5 7.6 5c1.9 0 3.3 1 4.4 2.5C13.1 6 14.5 5 16.4 5c3.2 0 5.3 3 4.2 6.2C19 15.6 12 20 12 20Z"/>', true); },
    vol: function (w) { return SV(w, '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" fill="currentColor" stroke="none"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'); },
    home: function (w) { return SV(w, '<path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1v-8.5Z"/>'); },
    lib: function (w) { return SV(w, '<path d="M5 4v16M10 4v16M14.5 4.8l5 15"/>'); }
  };

  /* ------------------------------------------------------------------ the piece */
  function crate(host, o) {
    o = o || {};
    var L = Object.assign({}, LABELS, o.labels || {});
    // base: where your covers are, when their addresses are relative. assets: where the piece's own pictures are (the
    // vinyl, the demo records, the avatar); it follows base unless given
    var abs = function (u) { return /^(https?:|data:|blob:|\/)/.test(u); };
    var base = o.base || '', assets = o.assets !== undefined ? o.assets : base;
    var src = function (u) { return abs(u) ? u : base + u; }, asrc = function (u) { return abs(u) ? u : assets + u; };
    var own = !!(o.records && o.records.length);
    var RECS = (own ? o.records : RECORDS).map(function (r, i) {
      var d = RECORDS[i % RECORDS.length];
      return { t: r.title || '', a: r.artist || '', y: String(r.year || ''), img: r.cover ? (own ? src(r.cover) : asrc(r.cover)) : asrc(d.cover),
        tr: r.track || r.title || '', dur: +r.duration || 240, n: +r.songs || 10, tint: r.tint || d.tint };
    });
    var N = RECS.length, M = N * Math.max(2, Math.ceil(16 / N));
    if (o.fonts !== false && !document.querySelector('link[data-crate-fonts]')) {
      var ln = document.createElement('link'); ln.rel = 'stylesheet'; ln.href = FONTS; ln.setAttribute('data-crate-fonts', '');
      document.head.appendChild(ln);
    }
    var want = o.layout === 'phone' || o.layout === 'desktop' ? o.layout : 'auto';
    var pickMode = function () { return want === 'auto' ? (host.clientWidth >= 720 ? 'desk' : 'phone') : (want === 'desktop' ? 'desk' : 'phone'); };
    var track = new Track(M, 3.6, +o.start >= 0 ? +o.start : 2);
    track.paused = REDUCE || o.autoplay === false;
    var st = { track: track, mode: pickMode(), root: null, g: null, lastS: null, dirty: true, visible: true };
    var emit = function (name, index) { host.dispatchEvent(new CustomEvent(name, { detail: { index: index } })); };
    var alive = true, raf = 0, ro = null, io = null;

    function frameHTML(mode) {
      var desk = mode === 'desk';
      var FL = function (cls, inner) { return '<div class="cr-fl ' + cls + '"><div class="cr-fl-f">' + inner + '</div><div class="cr-fl-f" aria-hidden="true">' + inner + '</div></div>'; };
      var top = '<div class="cr-top"><span class="cr-av" aria-hidden="true"></span><span class="cr-sp"></span><span class="cr-ico">' + I.search(22) + I.plus(22) + '</span></div>';
      var info = '<div class="cr-info"><span class="cr-kind">' + esc(L.album) + '</span>' + FL('cr-fl-t', '<span class="cr-x"></span>') + FL('cr-fl-b', '<i></i><span class="cr-x"></span>') + FL('cr-fl-m', '<span class="cr-x"></span>') +
        '<div class="cr-act"><button type="button" aria-label="' + esc(L.save) + '">' + I.addc(26) + '</button><button type="button" aria-label="' + esc(L.download) + '">' + I.down(26) + '</button><button type="button" aria-label="' + esc(L.more) + '">' + I.more(24) + '</button>' +
        '<span class="cr-grow"></span><button class="cr-shuf" type="button" aria-label="' + esc(L.shuffle) + '">' + I.shuffle(24) + '</button><button class="cr-play" type="button" aria-label="' + esc(L.play) + '">' + PPM(desk ? 24 : 22) + '</button></div></div>';
      var tx = '<div class="cr-mtx"><span class="cr-mt cr-morph cr-rise"></span><span class="cr-ma cr-morph cr-rise"></span></div>';
      var bottom = desk
        ? '<div class="cr-nowbar"><div class="cr-nb-l"><div class="cr-mslot"></div>' + tx + '<span class="cr-heart">' + I.heartF(18) + '</span></div>' +
          '<div class="cr-nb-c"><div class="cr-nb-btns"><button type="button" aria-label="' + esc(L.shuffle) + '">' + I.shuffle(18) + '</button><button class="cr-mprev" type="button" aria-label="' + esc(L.previous) + '">' + I.prev(18) + '</button>' +
          '<button class="cr-mpp" type="button" aria-label="' + esc(L.play) + '">' + PPM(16) + '</button><button class="cr-mnext" type="button" aria-label="' + esc(L.next) + '">' + I.next(18) + '</button><button type="button" aria-label="' + esc(L.repeat) + '">' + I.repeat(18) + '</button></div>' +
          '<div class="cr-nb-prog"><span class="cr-mt0">0:00</span><span class="cr-mprog"><b></b></span><span class="cr-mt1">0:00</span></div></div>' +
          '<div class="cr-nb-r">' + I.vol(18) + '<span class="cr-nb-vol"><b></b></span></div></div>'
        : '<div class="cr-mini"><div class="cr-mslot"></div>' + tx + '<button class="cr-heart" type="button" aria-label="' + esc(L.like) + '">' + I.heart(20) + '</button>' +
          '<button class="cr-mpp" type="button" aria-label="' + esc(L.play) + '">' + PPM(22) + '</button><span class="cr-mprog"><b></b></span></div>' +
          '<div class="cr-tabs"><span>' + I.home(24) + esc(L.home) + '</span><span>' + I.search(24) + esc(L.search) + '</span><span class="cr-on">' + I.lib(24) + esc(L.library) + '</span></div>';
      var scene = '<div class="cr-scene" tabindex="0" role="region" aria-roledescription="carousel" aria-label="' + esc(L.region) + '"></div>';
      var browse = '<div class="cr-browse">' + top + '<div class="cr-main">' + scene + info + '</div>' + bottom + '</div>';
      var player = '<div class="cr-player" aria-hidden="true"><div class="cr-sheet"><div class="cr-bgl"><img alt="" src="' + RECS[0].img + '"></div></div>' +
        '<div class="cr-ptop"><button class="cr-close" type="button" aria-label="' + esc(L.minimize) + '">' + I.chev(22) + '</button><span class="cr-from cr-rise"><span>' + esc(L.playingFrom) + '</span></span><button class="cr-more" type="button" aria-label="' + esc(L.more) + '">' + I.more(20) + '</button></div>' +
        '<div class="cr-pmain"><div class="cr-pslot"></div><div class="cr-pside"><div><span class="cr-pt cr-morph cr-rise"></span><span class="cr-pa cr-morph cr-rise"></span></div>' +
        '<div><div class="cr-pbar"><b></b></div><div class="cr-ptimes cr-rise"><span class="cr-pt0">0:00</span><span class="cr-pt1">0:00</span></div>' +
        '<div class="cr-pctl"><button class="cr-side cr-acc" type="button" aria-label="' + esc(L.shuffle) + '">' + I.shuffle(22) + '</button><button class="cr-pprev" type="button" aria-label="' + esc(L.previous) + '">' + I.prev(30) + '</button>' +
        '<button class="cr-ppp" type="button" aria-label="' + esc(L.pause) + '">' + PPM(26) + '</button><button class="cr-pnext" type="button" aria-label="' + esc(L.next) + '">' + I.next(30) + '</button><button class="cr-side" type="button" aria-label="' + esc(L.repeat) + '">' + I.repeat(22) + '</button></div></div></div></div></div>';
      var disc = '<div class="cr-disc" aria-hidden="true"><div class="cr-dx"><div class="cr-dy"><div class="cr-ds"><div class="cr-dshadow"></div><img class="cr-vinyl" alt="" src="' + asrc(VINYL) + '" draggable="false">' +
        '<div class="cr-drot"><div class="cr-dart"><img alt="" draggable="false"></div><div class="cr-dart cr-next"><img alt="" draggable="false"></div></div><i class="cr-hole"></i></div></div></div></div>';
      return browse + player + disc;
    }

    /* ---- mount: the screen for one layout; the record playing, its time and the crate's place carry across */
    function mount() {
      if (st.root) { if (ro) ro.disconnect(); st.root.remove(); }
      var R = mk('cr ' + (st.mode === 'desk' ? 'cr-desk' : 'cr-phone'));
      R.innerHTML = frameHTML(st.mode);
      host.appendChild(R);
      st.root = R;
      var q = function (c) { return R.querySelector(c); }, qa = function (c) { return Array.from(R.querySelectorAll(c)); };
      q('.cr-av').style.backgroundImage = "url('" + (o.avatar ? src(o.avatar) : asrc(AVATAR)) + "')";
      st.scene = q('.cr-scene');
      var world = mk('cr-world');
      st.scene.appendChild(world);
      st.items = [];
      for (var i = 0; i < M; i++) {
        var el = mk('cr-card');
        el.dataset.slot = i;
        el.innerHTML = '<img src="' + RECS[i % N].img + '" alt="" draggable="false" decoding="async"><div class="cr-sh"></div>';
        world.appendChild(el);
        st.items.push({ el: el, sh: el.querySelector('.cr-sh'), vis: true });
      }
      Object.assign(st, {
        browse: q('.cr-browse'), player: q('.cr-player'), slotEl: q('.cr-pslot'), playBtn: q('.cr-play'),
        plT: q('.cr-pt'), plA: q('.cr-pa'), bar: q('.cr-pbar b'), t0El: q('.cr-pt0'), t1El: q('.cr-pt1'), plPP: q('.cr-ppp'),
        prevB: q('.cr-pprev'), nextB: q('.cr-pnext'), sheet: q('.cr-sheet'), bgWrap: q('.cr-bgl'), bgImg: q('.cr-bgl img'),
        miniSlot: q('.cr-mslot'), miniBox: q('.cr-mini') || q('.cr-nowbar'), mT: q('.cr-mt'), mA: q('.cr-ma'), mBar: q('.cr-mprog b'),
        mT0: q('.cr-mt0'), mT1: q('.cr-mt1'), mPP: q('.cr-mpp'),
        dX: q('.cr-dx'), dY: q('.cr-dy'), dS: q('.cr-ds'), dShadow: q('.cr-dshadow'), dRot: q('.cr-drot'),
        dArt: qa('.cr-dart')[0], dArt2: qa('.cr-dart')[1], dHole: q('.cr-hole'), discWrap: q('.cr-disc')
      });
      // the last record played waits in the mini player (paused unless asked to play), like the app remembers it
      var prev = st.g, edge = function () { return new Spring(0, 250); };
      st.g = { mode: 'mini', clock: 0, queue: [], X: new Spring(0, 110), Y: new Spring(0, 140), S: new Spring(1, 120),
        A: new Spring(0.36, 70), W: new Spring(0, 20), ang: prev ? prev.ang : 0, kT: null, kv: 1, shT: null, shv: 0,
        idx: prev ? prev.idx : wrapN(Math.round(track.s), N), slot: -1, t: prev ? prev.t : 64, playing: prev ? prev.playing : !!o.playing, barShown: 0,
        E: { t: edge(), r: edge(), b: edge(), l: edge(), rad: edge() }, look: { op0: 0.3, col0: FBG }, qRef: 1, sheetOn: false, landing: false };
      if (st.g.playing) { st.g.W.x = st.g.W.target = 200; }
      var P = function (el, kind, order) { return el ? Chrome.make(el, kind, order) : null; };
      st.plChrome = [P(q('.cr-close'), 'pop', 0), P(q('.cr-from'), 'line', 1), P(q('.cr-more'), 'pop', 2), P(st.plT, 'line', 3), P(st.plA, 'line', 4),
        P(q('.cr-pbar'), 'bar', 5), P(q('.cr-ptimes'), 'line', 6), P(st.plPP, 'pop', 6), P(st.prevB, 'pop', 7), P(st.nextB, 'pop', 7)]
        .concat(qa('.cr-pctl .cr-side').map(function (b) { return P(b, 'pop', 8); })).filter(Boolean);
      var mb = st.miniBox;
      st.miniChrome = [P(st.mT, 'line', 0), P(st.mA, 'line', 1)]
        .concat(Array.from(mb.querySelectorAll('button')).map(function (b, i) { return P(b, 'pop', 2 + i * 0.6); }))
        .concat(Array.from(mb.querySelectorAll('.cr-mprog,.cr-nb-vol')).map(function (b) { return P(b, 'bar', 3); })).filter(Boolean);
      Chrome.set(st.plChrome, 0); Chrome.set(st.miniChrome, 1);
      st.ppm = [st.plPP, st.playBtn, st.mPP].map(function (b) { var ps = b.querySelectorAll('.cr-ppm path'); return { a: ps[0], b: ps[1], sp: new Spring(1, 420, 0.86), last: -1 }; });
      st.fl = qa('.cr-info .cr-fl').map(function (l) { return Array.from(l.children); }); st.flK = null;
      var rec = RECS[st.g.idx];
      [st.dArt, st.dArt2].forEach(function (a) { a.querySelector('img').src = rec.img; });
      setNow(rec, true);
      st.idx = -1; st.lastSec = -1;
      st.playBtn.addEventListener('click', function () {
        var front = wrapN(Math.round(track.s), M);
        if (front % N === st.g.idx && st.g.mode === 'mini') toggle(); else open(front);
      });
      q('.cr-close').addEventListener('click', close);
      st.plPP.addEventListener('click', toggle);
      st.mPP.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
      st.prevB.addEventListener('click', function () { skip(-1); });
      st.nextB.addEventListener('click', function () { skip(1); });
      var mp = q('.cr-mprev'), mn = q('.cr-mnext');
      if (mp) mp.addEventListener('click', function (e) { e.stopPropagation(); skip(-1); });
      if (mn) mn.addEventListener('click', function (e) { e.stopPropagation(); skip(1); });
      (q('.cr-nb-l') || st.miniBox).addEventListener('click', function (e) { if (!e.target.closest('button')) expand(); });
      R.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
      syncPP();
      st.ppm.forEach(function (p) { p.sp.x = p.sp.target; p.sp.v = 0; });
      bind();
      ro = new ResizeObserver(measure); ro.observe(st.scene);
      measure();
    }

    function measure() {
      if (!alive) return;
      var m = pickMode();
      if (m !== st.mode && st.g && (st.g.mode === 'mini')) { st.mode = m; mount(); return; }
      st.W = st.scene.clientWidth; st.H = st.scene.clientHeight;
      if (!st.W || !st.H) return;
      layout(); st.dirty = true;
    }

    function setNow(rec, instant, dir) {
      rise(st.mT, rec.tr, { dir: dir || 1, instant: instant }); rise(st.mA, rec.a, { dir: dir || 1, instant: instant, delay: 30 });
      if (st.miniBox.classList.contains('cr-mini')) tint(rec.tint, instant);
      if (st.mT1) st.mT1.textContent = mmss(rec.dur);
    }
    // the mini player takes the new record's colour by painting it across, left to right
    function tint(col, instant) {
      var box = st.miniBox;
      if (instant || REDUCE) { box.querySelectorAll('.cr-wash').forEach(function (w) { w.remove(); }); box.style.setProperty('--cr-tint', col); return; }
      var w = mk('cr-wash', 'i');
      w.style.background = col; box.appendChild(w);
      var sp = springEase(150, 1);
      w.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: sp.dur, easing: sp.easing, fill: 'forwards' }).onfinish = function () {
        box.style.setProperty('--cr-tint', col);
        var all = Array.from(box.querySelectorAll('.cr-wash'));
        for (var i = 0; i < all.length && all[i] !== w; i++) all[i].remove();
        w.remove();
      };
    }

    function layout() {
      var desk = st.mode === 'desk';
      st.S = desk ? clamp(st.H * 0.62, 180, 260) : clamp(st.W * 0.52, 132, 180);
      st.gap = st.S * 0.11; st.ppu = st.S * 0.6;
      st.baseY = st.H * 0.5 + st.S * 0.5 + st.S * 0.14;
      st.scene.style.perspectiveOrigin = '50% ' + f2(st.baseY - 2.4 * st.S) + 'px';
      st.items.forEach(function (it) { Object.assign(it.el.style, { width: st.S + 'px', height: st.S + 'px', left: (st.W / 2 - st.S / 2) + 'px', top: (st.baseY - st.S) + 'px' }); });
      var fw = st.root.clientWidth, fh = st.root.clientHeight;
      // the record in the player: on a narrow desktop it gives way to the words beside it (340 px, a 72 px gap, the margins)
      st.D = Math.round(desk ? Math.min(fh * 0.66, 400, fw - 560) : Math.min(fw - 64, fh * 0.44));
      st.player.style.setProperty('--cr-d', st.D + 'px');
      Object.assign(st.dS.style, { width: st.D + 'px', height: st.D + 'px', left: -st.D / 2 + 'px', top: -st.D / 2 + 'px' });
      var g = st.g;
      if (g.mode === 'mini') { var p = miniPose(); g.X.x = g.X.target = p.x; g.Y.x = g.Y.target = p.y; g.S.x = g.S.target = p.s; g.X.v = g.Y.v = g.S.v = 0; }
      else if (g.mode === 'player') { var c2 = local(st.slotEl.getBoundingClientRect()); g.X.x = g.X.target = c2.x; g.Y.x = g.Y.target = c2.y; }
    }
    function render(s) {
      var S = st.S, gap = st.gap;
      for (var i = 0; i < M; i++) {
        var it = st.items[i], d = wdiff(i - s, M);
        if (d < -0.96 || d > 6.3) { if (it.vis) { it.el.style.visibility = 'hidden'; it.vis = false; } continue; }
        if (!it.vis) { it.el.style.visibility = ''; it.vis = true; }
        var phi, z, y, sh, op, lift = S * 0.045 * (1 - smooth(0, 1, Math.abs(d)));
        if (d >= 0) { phi = 9 * smooth(0, 1.6, d); z = -d * gap; y = -S * 0.03 * d - lift; sh = Math.min(0.66, 0.13 * d); op = 1 - smooth(4.8, 6.2, d); }
        else { var e = -d; phi = -84 * smooth(0, 0.85, e); z = e * gap * 1.5; y = -lift; sh = 0.5 * smooth(0.1, 0.8, e); op = 1 - smooth(0.55, 0.95, e); }
        it.el.style.transform = 'translate3d(0,' + f2(y) + 'px,' + f2(z) + 'px) rotateX(' + phi.toFixed(3) + 'deg)';
        it.el.style.opacity = op.toFixed(3);
        it.sh.style.opacity = sh.toFixed(3);
      }
    }
    // the caption tips forward with the record in front, by the same amount, and the next one stands up behind it: it is
    // driven by the crate's position, so a slow drag holds it half-way and a fling turns it as fast as the records
    function ui(s) {
      var k0 = Math.floor(s), u = s - k0;
      if (k0 !== st.flK) { st.flK = k0; flFill(0, RECS[wrapN(k0, N)]); flFill(1, RECS[wrapN(k0 + 1, N)]); }
      st.fl.forEach(function (faces, j) {
        var uj = clamp((u - 0.06 * j) / 0.88, 0, 1), a0 = -90 * smooth(0, 0.56, uj), a1 = 90 * (1 - smooth(0.44, 1, uj));
        faces[0].style.transform = 'rotateX(' + a0.toFixed(2) + 'deg)'; faces[1].style.transform = 'rotateX(' + a1.toFixed(2) + 'deg)';
        // a face lying flat still leaves a hairline of its letters: off while it lies flat
        faces[0].style.visibility = a0 <= -89.5 ? 'hidden' : ''; faces[1].style.visibility = a1 >= 89.5 ? 'hidden' : '';
      });
      var idx = wrapN(Math.round(s), N);
      if (idx !== st.idx) { var first = st.idx < 0; st.idx = idx; syncPP(); if (!first) emit('cratechange', idx); }
    }
    function flFill(face, r) {
      var t = st.fl[0][face], b = st.fl[1][face], m = st.fl[2][face];
      t.querySelector('.cr-x').textContent = r.t;
      b.querySelector('.cr-x').textContent = r.a; b.querySelector('i').style.backgroundImage = "url('" + r.img + "')";
      m.querySelector('.cr-x').textContent = st.mode === 'desk' ? r.y + ' · ' + r.n + ' ' + L.songs : L.album + ' · ' + r.y;
    }
    function local(r) { var fb = st.root.getBoundingClientRect(); return { x: r.left + r.width / 2 - fb.left, y: r.top + r.height / 2 - fb.top }; }
    function rectOf(el) { var r = el.getBoundingClientRect(), fb = st.root.getBoundingClientRect(); return { x: r.left - fb.left, y: r.top - fb.top, w: r.width, h: r.height }; }
    function cardPose(slot) { var r = st.items[slot].el.getBoundingClientRect(), c = local(r); return { x: c.x, y: c.y, s: r.width / st.D, k: 8 / r.width }; }
    function miniPose() { var r = st.miniSlot.getBoundingClientRect(), c = local(r); return { x: c.x, y: c.y, s: r.width / st.D }; }
    function miniRad() { return st.miniBox.classList.contains('cr-mini') ? 9 : 0; }
    function miniLook() { return { op0: 0, col0: rgbOf(getComputedStyle(st.miniBox).backgroundColor) }; }
    // the player's ground: one sheet whose outline is four edges on springs
    function sheetFrom(rect, look) {
      var g = st.g, E = g.E, W = st.root.clientWidth, H = st.root.clientHeight;
      var at = { t: rect.y, l: rect.x, r: W - rect.x - rect.w, b: H - rect.y - rect.h, rad: rect.r || 0 };
      Object.keys(E).forEach(function (k) { E[k].x = E[k].target = at[k]; E[k].v = 0; });
      g.look = look; g.qRef = Math.max(1, rect.y); g.sheetOn = true; g.landing = false;
      st.sheet.style.visibility = 'visible';
      paintSheet();
    }
    function sheetTo(rect, ks) {
      var E = st.g.E, W = st.root.clientWidth, H = st.root.clientHeight;
      var to = rect ? { t: rect.y, l: rect.x, r: W - rect.x - rect.w, b: H - rect.y - rect.h, rad: rect.r || 0 } : { t: 0, l: 0, r: 0, b: 0, rad: 0 };
      Object.keys(E).forEach(function (k) { var kk = ks[k][0], z = ks[k][1]; E[k].k = kk; E[k].c = 2 * z * Math.sqrt(kk); E[k].target = to[k]; });
    }
    function sheetFull() {
      var g = st.g;
      Object.keys(g.E).forEach(function (k) { g.E[k].x = g.E[k].target = 0; g.E[k].v = 0; });
      g.look = { op0: 0.3, col0: FBG }; g.qRef = 1; g.sheetOn = true; g.landing = false;
      st.sheet.style.visibility = 'visible'; paintSheet();
    }
    function sheetHide() {
      var g = st.g;
      g.sheetOn = false; g.landing = false;
      st.sheet.style.visibility = 'hidden';
      Array.from(st.sheet.querySelectorAll('.cr-bgl')).forEach(function (l) { if (l !== st.bgWrap) l.remove(); });
    }
    function paintSheet() {
      var g = st.g, E = g.E, s = st.sheet.style, px = function (v) { return f2(Math.max(0, v)) + 'px'; };
      s.clipPath = 'inset(' + px(E.t.x) + ' ' + px(E.r.x) + ' ' + px(E.b.x) + ' ' + px(E.l.x) + ' round ' + px(E.rad.x) + ')';
      var q = clamp(1 - E.t.x / g.qRef, 0, 1);
      s.backgroundColor = mixRGB(g.look.col0, FBG, smooth(0, 0.8, q));
      s.setProperty('--cr-bgop', (g.look.op0 + (0.3 - g.look.op0) * smooth(0.05, 0.9, q)).toFixed(3));
    }
    function showPlayer(rec) {
      rise(st.plT, rec.tr, { instant: true }); rise(st.plA, rec.t + ' · ' + rec.a, { instant: true });
      st.bgImg.src = rec.img; st.t1El.textContent = mmss(rec.dur);
      st.browse.classList.add('cr-off'); st.player.classList.add('cr-on'); st.player.setAttribute('aria-hidden', 'false');
      track.lock = true;
    }
    // a new cover becomes the record: one object with a fixed outline, flown on three springs, rounded into a circle on
    // the way, then the artwork contracts into the label and uncovers the vinyl from the rim inward. Around it the cover's
    // square widens into the player's ground, its light spilling over it, and the player's things pop and rise in
    function open(slot) {
      var g = st.g;
      if (g.mode === 'opening' || g.mode === 'player') return;
      var k = slot % N;
      if (k === g.idx && (g.mode === 'mini' || g.mode === 'closing')) { expand(); return; }
      var rec = RECS[k], regrow = g.sheetOn;
      track.holdAt(slot);
      if (!REDUCE && st.dS.style.transform) {   // the record that waited in the mini player shrinks away into its slot
        var ghost = st.discWrap.cloneNode(true), gs = ghost.querySelector('.cr-ds');
        st.root.appendChild(ghost);
        gs.animate([{ transform: st.dS.style.transform || 'scale(1)' }, { transform: 'scale(0)' }], { duration: 240, easing: 'cubic-bezier(.45,0,.85,.4)', fill: 'forwards' }).onfinish = function () { ghost.remove(); };
      }
      var pose = cardPose(slot), coverRect = rectOf(st.items[slot].el);
      g.X.x = g.X.target = pose.x; g.Y.x = g.Y.target = pose.y; g.S.x = g.S.target = pose.s; g.X.v = g.Y.v = g.S.v = 0;
      g.A.x = g.A.target = 1; g.A.v = 0; g.kv = pose.k; g.shv = 0; g.ang = 0; g.W.x = g.W.target = 0; g.W.v = 0;
      [st.dArt, st.dArt2].forEach(function (a) { a.querySelector('img').src = rec.img; });
      st.dArt2.getAnimations().forEach(function (a) { a.cancel(); });
      g.slot = slot; g.idx = k; g.t = 0; g.barShown = 0; g.playing = false; st.lastSec = -1;
      st.items[slot].el.classList.add('cr-lifted');
      if (!regrow) sheetFrom(Object.assign(coverRect, { r: 4 }), { op0: 0.3, col0: FBG });   // the dark ground, already lit by the cover
      showPlayer(rec);
      var c2 = local(st.slotEl.getBoundingClientRect());
      g.mode = 'opening'; g.clock = 0; g.queue = [];
      syncPP(); emit('crateopen', k);
      if (REDUCE) {
        g.X.x = g.X.target = c2.x; g.Y.x = g.Y.target = c2.y; g.S.x = g.S.target = 1; g.A.x = g.A.target = 0.36; g.kv = 1; g.shv = 1;
        g.kT = g.shT = null; g.playing = true; g.mode = 'player'; sheetFull(); Chrome.set(st.plChrome, 1); setNow(rec, true); syncPP(); emit('crateplay', k); return;
      }
      g.landing = false; sheetTo(null, SHEET_OPEN);
      Chrome.to(st.plChrome, true, 300);
      g.queue.push({ at: 30, fn: function () { g.X.target = c2.x; g.Y.target = c2.y; g.S.target = 1; } });
      g.kT = { from: g.kv, to: 1, t0: 60, dur: 460, ease: EASE_K };
      g.shT = { from: 0, to: 1, t0: 0, dur: 720, ease: EASE_OUT };
      g.queue.push({ at: 600, fn: function () { g.A.target = 0.36; } });
      g.queue.push({ at: 650, fn: function () { g.playing = true; spin(true); syncPP(); emit('crateplay', k); } });
      g.queue.push({ at: 760, fn: function () { setNow(rec, true); } });   // under the ground, the mini player takes it too
      g.queue.push({ at: 1300, fn: function () { g.mode = 'player'; st.items[slot].el.classList.remove('cr-lifted'); } });
    }
    // the mini player grows back into the full player: its things step back, its bar becomes the ground and widens
    function expand() {
      var g = st.g;
      if (g.mode !== 'mini' && g.mode !== 'closing') return;
      var rec = RECS[g.idx], fromMini = g.mode === 'mini';
      showPlayer(rec);
      var c2 = local(st.slotEl.getBoundingClientRect());
      g.mode = 'opening'; g.clock = 0; g.queue = [];
      g.A.target = 0.36; g.kT = null; g.kv = 1;
      emit('crateopen', g.idx);
      if (REDUCE) { g.X.x = g.X.target = c2.x; g.Y.x = g.Y.target = c2.y; g.S.x = g.S.target = 1; g.shv = 1; g.mode = 'player'; sheetFull(); Chrome.set(st.plChrome, 1); return; }
      g.X.target = c2.x; g.Y.target = c2.y; g.S.target = 1;
      g.shT = { from: g.shv, to: 1, t0: 0, dur: 620, ease: EASE_OUT };
      if (fromMini) {
        Chrome.to(st.miniChrome, false, 0, { k: 900 });
        var r = rectOf(st.miniBox), look = miniLook();
        g.queue.push({ at: 110, fn: function () { sheetFrom(Object.assign(r, { r: miniRad() }), look); sheetTo(null, SHEET_OPEN); } });
        Chrome.to(st.plChrome, true, 300);
      } else {   // caught on its way down: the ground turns round where it is
        g.landing = false; sheetTo(null, SHEET_OPEN); Chrome.to(st.plChrome, true, 120);
      }
      g.queue.push({ at: 900, fn: function () { g.mode = 'player'; } });
    }
    // closing keeps the music on: the player's things drop away, the ground contracts into the mini player, the bottom
    // edge landing first, and the spinning record shrinks into its slot; as the ground lands the mini player's words rise
    function close() {
      var g = st.g;
      if (g.mode !== 'player' && g.mode !== 'opening') return;
      g.mode = 'closing'; g.clock = 0; g.queue = [];
      st.player.classList.remove('cr-on'); st.player.setAttribute('aria-hidden', 'true');
      st.browse.classList.remove('cr-off');
      if (g.slot >= 0) st.items[g.slot].el.classList.remove('cr-lifted');
      g.A.target = 0.36;
      if (g.kv < 1) g.kT = { from: g.kv, to: 1, t0: g.clock, dur: 300, ease: EASE_K };
      setNow(RECS[g.idx], true);
      Chrome.to(st.plChrome, false, 0);
      Chrome.set(st.miniChrome, 0);
      emit('crateclose', g.idx);
      var fly = function () { var p = miniPose(); g.X.target = p.x; g.Y.target = p.y; g.S.target = p.s; };
      var shrink = function () { var r = rectOf(st.miniBox); g.look = miniLook(); g.qRef = Math.max(1, r.y); sheetTo(Object.assign(r, { r: miniRad() }), SHEET_CLOSE); g.landing = true; };
      if (REDUCE) { fly(); g.X.x = g.X.target; g.Y.x = g.Y.target; g.S.x = g.S.target; g.shv = 0; Chrome.set(st.plChrome, 0); Chrome.set(st.miniChrome, 1); sheetHide(); settleMini(); return; }
      g.queue.push({ at: 70, fn: shrink });
      g.queue.push({ at: 140, fn: fly });
      g.shT = { from: g.shv, to: 0, t0: 80, dur: 420, ease: EASE_K };
      g.queue.push({ at: 1100, fn: settleMini });
    }
    function settleMini() {
      var g = st.g;
      if (g.sheetOn) { sheetHide(); Chrome.to(st.miniChrome, true, g.clock); }
      g.mode = 'mini'; g.queue = []; g.kT = g.shT = null;
      track.lock = false; track.touch();
      if (pickMode() !== st.mode) measure();
    }
    function spin(on) { var W = st.g.W, k = on ? 20 : 11; W.k = k; W.c = 2 * Math.sqrt(k); W.target = on ? 200 : 0; }   // from rest, and coasting to a stop: never a brake
    function toggle() { var g = st.g; g.playing = !g.playing; spin(g.playing); syncPP(); emit(g.playing ? 'crateplay' : 'cratepause', g.idx); }
    // the next cover floods the backdrop from the record outward, past the corners
    function flood(img) {
      var g = st.g, layer = mk('cr-bgl');
      layer.innerHTML = '<img alt="" src="' + img + '">';
      st.sheet.appendChild(layer);
      var W = st.root.clientWidth, H = st.root.clientHeight, cx = g.X.x, cy = g.Y.x, ox = W * 0.15, oy = H * 0.15;
      var R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 30, at = 'at ' + f2(cx + ox) + 'px ' + f2(cy + oy) + 'px';
      var sp = springEase(110, 1);
      layer.animate([{ clipPath: 'circle(0px ' + at + ')' }, { clipPath: 'circle(' + f2(R) + 'px ' + at + ')' }], { duration: sp.dur, easing: sp.easing, fill: 'forwards' }).onfinish = function () {
        st.bgImg.src = img;
        st.bgImg.decode().catch(function () {}).then(function () {
          var all = Array.from(st.sheet.querySelectorAll('.cr-bgl'));
          for (var i = 0; i < all.length && all[i] !== layer; i++) if (all[i] !== st.bgWrap) all[i].remove();
          layer.remove();
        });
      };
    }
    function skip(d) {
      var g = st.g;
      if (g.mode !== 'player' && g.mode !== 'mini') return;
      var k = wrapN(g.idx + d, N), rec = RECS[k];
      g.idx = k; g.slot = -1; g.t = 0; st.lastSec = -1;
      // the new label is pressed on from the centre while the record keeps turning
      var img2 = st.dArt2.querySelector('img');
      st.dArt2.getAnimations().forEach(function (a) { a.cancel(); });
      img2.src = rec.img;
      var sp = springEase(170, 0.94);
      var an = st.dArt2.animate([{ clipPath: 'circle(0% at 50% 50%)' }, { clipPath: 'circle(50% at 50% 50%)' }], { duration: REDUCE ? 120 : sp.dur, easing: REDUCE ? 'linear' : sp.easing, fill: 'forwards' });
      an.onfinish = function () { st.dArt.querySelector('img').src = rec.img; requestAnimationFrame(function () { an.cancel(); }); };
      rise(st.plT, rec.tr, { dir: d }); rise(st.plA, rec.t + ' · ' + rec.a, { dir: d, delay: 40 });
      setNow(rec, g.mode === 'player', d);
      if (g.mode === 'player' && !REDUCE) flood(rec.img); else st.bgImg.src = rec.img;
      st.t1El.textContent = mmss(rec.dur);
      syncPP(); emit('crateskip', k);
    }
    function syncPP() {
      var g = st.g, on = g.playing;
      st.plPP.classList.toggle('cr-paused', !on); st.plPP.setAttribute('aria-label', on ? L.pause : L.play);
      st.mPP.classList.toggle('cr-playing', on); st.mPP.setAttribute('aria-label', on ? L.pause : L.play);
      var same = st.idx === g.idx && on;
      st.playBtn.classList.toggle('cr-playing', same); st.playBtn.setAttribute('aria-label', same ? L.pause : L.play);
      st.ppm[0].sp.target = on ? 0 : 1; st.ppm[1].sp.target = same ? 0 : 1; st.ppm[2].sp.target = on ? 0 : 1;
    }
    function tick(dt) {
      var g = st.g;
      g.clock += dt * 1000;
      while (g.queue.length && g.queue[0].at <= g.clock) g.queue.shift().fn();
      g.X.step(dt); g.Y.step(dt); g.S.step(dt); g.A.step(dt); g.W.step(dt);
      Object.keys(g.E).forEach(function (k) { g.E[k].step(dt); });
      if (g.sheetOn) {
        paintSheet();
        if (g.landing) {
          var E = g.E;
          if (['t', 'r', 'b', 'l'].every(function (k) { return Math.abs(E[k].x - E[k].target) < 1.2; })) { sheetHide(); Chrome.to(st.miniChrome, true, g.clock); }
        }
      }
      Chrome.step(st.plChrome, g.clock, dt); Chrome.step(st.miniChrome, g.clock, dt);
      st.ppm.forEach(function (p) {
        var v = p.sp.step(dt);
        if (Math.abs(v - p.last) > 1e-4) { p.a.setAttribute('d', ppD(v, 0)); p.b.setAttribute('d', ppD(v, 1)); p.last = v; }
      });
      g.ang = (g.ang + g.W.x * dt) % 3600;
      if (g.kT) g.kv = tween(g.kT, g.clock);
      if (g.shT) g.shv = tween(g.shT, g.clock);
      st.dX.style.transform = 'translate3d(' + f2(g.X.x) + 'px,0,0)';
      st.dY.style.transform = 'translate3d(0,' + f2(g.Y.x) + 'px,0)';
      st.dS.style.transform = 'scale(' + g.S.x.toFixed(4) + ')';
      var br = (clamp(g.kv, 0, 1) * 50).toFixed(2) + '%', sc = 'scale(' + g.A.x.toFixed(4) + ')';
      st.dArt.style.borderRadius = br; st.dArt.style.transform = sc;
      st.dArt2.style.borderRadius = br; st.dArt2.style.transform = sc;
      st.dRot.style.transform = 'rotate(' + g.ang.toFixed(2) + 'deg)';
      st.dShadow.style.opacity = (g.shv * 0.85).toFixed(3);
      st.dShadow.style.transform = 'translateY(' + f2(2 + 4 * g.shv) + '%) scale(' + (0.96 + 0.08 * g.shv).toFixed(3) + ')';
      st.dHole.style.opacity = (1 - smooth(0.45, 0.8, g.A.x)).toFixed(3);
      var rec = RECS[g.idx];
      if (g.playing) { g.t += dt * clamp(g.W.x / 200, 0, 1); if (g.t >= rec.dur) g.t = 0; }
      g.barShown += (g.t / rec.dur - g.barShown) * (1 - Math.exp(-12 * dt));
      var bx = 'scaleX(' + g.barShown.toFixed(4) + ')';
      st.bar.style.transform = bx; st.mBar.style.transform = bx;
      var sec = Math.floor(g.t);
      if (sec !== st.lastSec) { st.lastSec = sec; st.t0El.textContent = mmss(g.t); if (st.mT0) st.mT0.textContent = mmss(g.t); }
      var lockSkip = g.mode !== 'player';
      if (st.prevB.disabled !== lockSkip) { st.prevB.disabled = lockSkip; st.nextB.disabled = lockSkip; }
    }

    /* ---- input: drag or scroll the crate up and down, arrow keys, a click on a record brings it to the front, and a
       click on the record in front plays it */
    function bind() {
      var sc = st.scene, drag = null, engaged = false;
      sc.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') track.hover = true; });
      sc.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { track.hover = false; track.touch(); track.idle = 1.4; } engaged = false; });
      sc.addEventListener('focus', function () { track.focus = sc.matches(':focus-visible'); });
      sc.addEventListener('blur', function () { track.focus = false; });
      sc.addEventListener('pointerdown', function (e) {
        if (e.button !== 0) return;
        engaged = true;
        drag = { id: e.pointerId, p0: e.clientY, s0: track.s, moved: false, t: e.timeStamp, vel: 0 };
      });
      sc.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var p = e.clientY;
        if (!drag.moved) {
          if (Math.abs(p - drag.p0) < 5) return;
          drag.moved = true; drag.p0 = p; drag.s0 = track.s; drag.t = e.timeStamp;
          sc.setPointerCapture(e.pointerId); sc.classList.add('cr-dragging'); track.mode = 'drag'; track.touch();
          return;
        }
        var dts = Math.max(4, e.timeStamp - drag.t) / 1000, ns = drag.s0 + (p - drag.p0) / st.ppu;
        var inst = (ns - track.s) / dts, k = 1 - Math.exp(-dts / 0.05);
        drag.vel += (inst - drag.vel) * k;
        track.s = ns; track.vel = drag.vel; drag.t = e.timeStamp;
      });
      var end = function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var d = drag; drag = null;
        sc.classList.remove('cr-dragging');
        if (d.moved) { track.release(e.timeStamp - d.t > 90 ? 0 : d.vel); return; }
        if (e.type !== 'pointerup') return;
        var card = e.target.closest && e.target.closest('[data-slot]');
        if (!card) return;
        var slot = +card.dataset.slot;
        if (slot === wrapN(Math.round(track.s), M)) open(slot); else track.goto(slot);
      };
      sc.addEventListener('pointerup', end);
      sc.addEventListener('pointercancel', end);
      sc.addEventListener('wheel', function (e) {
        if (!engaged) return;                                   // the page keeps its own scroll until the crate is touched
        var unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? st.H : 1;
        e.preventDefault();
        track.wheel(e.deltaY * unit / st.ppu);
      }, { passive: false });
      sc.addEventListener('keydown', function (e) {
        var nx = e.key === 'ArrowRight' || e.key === 'ArrowDown', pv = e.key === 'ArrowLeft' || e.key === 'ArrowUp';
        if (e.key === 'Enter') { open(wrapN(Math.round(track.s), M)); return; }
        if (!nx && !pv) return;
        e.preventDefault(); track.nudge(nx ? 1 : -1);
      });
    }

    /* ---- the loop */
    var last = performance.now();
    function frame(now) {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      var dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000)); last = now;
      if (!st.visible || document.hidden || dt === 0 || !st.W) return;
      track.step(dt);
      var s = track.s;
      if (st.dirty || s !== st.lastS) { render(s); ui(s); st.lastS = s; st.dirty = false; }
      tick(dt);
    }
    mount();
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(function (es) { st.visible = es[0].isIntersecting; }, { rootMargin: '120px' });
      io.observe(host);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); });
    raf = requestAnimationFrame(frame);

    var slotOf = function (i) { var b = Math.round(track.s); return wrapN(b + wdiff(wrapN(i, N) - wrapN(b, N), N), M); };
    return {
      open: function (i) {
        if (i === undefined || wrapN(i, N) === wrapN(Math.round(track.s), N)) { open(wrapN(Math.round(track.s), M)); return; }
        var slot = slotOf(i); track.holdAt(slot);
        setTimeout(function () { if (alive) open(slot); }, REDUCE ? 0 : 700);
      },
      close: close,
      play: function () { if (!st.g.playing) { if (st.g.mode === 'mini' || st.g.mode === 'player') toggle(); } },
      pause: function () { if (st.g.playing) toggle(); },
      toggle: toggle,
      next: function () { if (st.g.mode === 'player') skip(1); else track.nudge(1); },
      prev: function () { if (st.g.mode === 'player') skip(-1); else track.nudge(-1); },
      go: function (i) { track.goto(slotOf(i)); },
      autoplay: function (on) { track.paused = REDUCE || on === false; track.idle = 99; },
      get index() { return wrapN(Math.round(track.s), N); },
      get playing() { return st.g.playing; },
      get isOpen() { return st.g.mode === 'player' || st.g.mode === 'opening'; },
      destroy: function () { alive = false; cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (io) io.disconnect(); if (st.root) st.root.remove(); }
    };
  }

  window.crate = crate;
})();
