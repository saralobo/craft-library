// Thermal receipt · Sara Lobo Library
// A receipt that prints out of a slot, line by line, in the stepping way a thermal printer feeds paper. It hangs like
// real paper: it swings when the phone tilts, breathes in the air, and its end curls up as it cools. Grab it and pull:
// it stretches a little, then tears at the perforation, leaving a stub in the slot, and the piece falls away.
// Markup (styled by receipt.css), built by receipt(host, options):
//   <div class="receipt" role="button" tabindex="0" aria-label="Tear off the receipt">
//     <canvas class="receipt-canvas" aria-hidden="true"></canvas>
//     <button class="receipt-again" type="button" hidden>Print again</button>
//     <span class="receipt-live" aria-live="polite"></span>
//   </div>
// receipt(host, options) returns { print, tear, tilt, gyroscope, destroy }. options: { receipt: { merchant, meta,
// lines: [[label, amount]], total: [label, amount], paid, footer }, labels: { tear, torn, again }, autoplay (false: wait
// for print()), gyroscope (false: never read the phone's tilt), onPrinted(), onTear() }.
// The paper is a chain of short segments (verlet), pinned at the slot, with a little bending stiffness; the curl is drawn
// on top of it, so the swing and the roll never fight. Everything runs on the frame's real time, at a fixed step.
(function () {
  var D = 6;                       // one segment of paper, px
  var G = 1100;                    // gravity, px/s²
  var STEP = 1 / 120;              // the simulation's fixed step
  var PERF = 12;                   // where the perforation is, px below the slot
  var TEAR = 34;                   // how far past its length the paper stretches before it tears, px
  var CURL = 44, CURL_MAX = 3.4;   // the curl at the end: its length (px) and how far it rolls (radians)
  var reduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  var RECEIPT = {
    merchant: 'Sara Lobo Library', meta: 'Order 0421 · 6 Dec 2026 · 10:42',
    lines: [['Flat white', '4.50'], ['Oat milk', '0.60'], ['Butter croissant', '3.80'], ['Sparkling water', '2.20']],
    total: ['Total', '$11.10'], paid: 'Paid by card •••• 4242', footer: 'Thank you. Come back soon.'
  };
  var LABELS = { tear: 'Tear off the receipt', torn: 'Receipt torn off', again: 'Print again' };

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function ease(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }

  // ---- the paper's simulation, with no DOM: points from the slot (0) to the end; each knows how far along the paper it is
  function Sim(sx, sy) {
    this.sx = sx; this.sy = sy;
    this.pts = [];                 // { x, y, px, py, s }
    this.top = 0;                  // the first segment's length, between 0 and D, as the paper feeds out
    this.attached = true;
    this.grab = -1; this.gx = 0; this.gy = 0;
    this.gravX = 0; this.gravY = 1;
    this.wind = 0;
  }
  Sim.prototype.length = function () {
    var n = this.pts.length;
    return n < 2 ? 0 : this.top + D * (n - 2);
  };
  // feed the paper out of the slot by dl px
  Sim.prototype.feed = function (dl) {
    var p = this.pts;
    if (!p.length) p.push({ x: this.sx, y: this.sy, px: this.sx, py: this.sy, s: 0 });
    if (p.length === 1) p.push({ x: this.sx, y: this.sy, px: this.sx, py: this.sy, s: 0 });
    this.top += dl;
    while (this.top > D) {
      // a new point comes out of the slot, between the slot and the paper already out
      var a = p[0], b = p[1], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, k = (this.top - D) / l;
      var q = { x: a.x + dx * k, y: a.y + dy * k, px: 0, py: 0, s: 0 };
      q.px = q.x; q.py = q.y;
      p.splice(1, 0, q);
      this.top -= D;
    }
    // the paper leaves the slot heading straight down
    var f = p[1];
    if (this.attached && p.length === 2) { f.x = this.sx; f.y = this.sy + this.top; f.px = f.x; f.py = f.y; }
  };
  Sim.prototype.measure = function () {
    if (!this.attached) return;
    var p = this.pts;
    for (var i = 0; i < p.length; i++) p[i].s = i === 0 ? 0 : this.top + D * (i - 1);
  };
  Sim.prototype.rest = function (i) {              // the length of the segment from point i to i + 1
    return this.attached && i === 0 ? this.top : D;
  };
  Sim.prototype.step = function (dt) {
    var p = this.pts, n = p.length, i, a, b;
    if (n < 2) return;
    var ax = (this.gravX + this.wind) * G, ay = this.gravY * G, damp = 0.987;
    for (i = 0; i < n; i++) {
      a = p[i];
      if (i === 0 && this.attached) continue;
      var vx = (a.x - a.px) * damp, vy = (a.y - a.py) * damp;
      a.px = a.x; a.py = a.y;
      a.x += vx + ax * dt * dt; a.y += vy + ay * dt * dt;
    }
    for (var it = 0; it < 24; it++) {
      if (this.attached) { p[0].x = this.sx; p[0].y = this.sy; }
      if (this.grab >= 0 && this.grab < n) {
        var g = p[this.grab], pull = this.attached ? 0.3 : 0.6;
        g.x += (this.gx - g.x) * pull; g.y += (this.gy - g.y) * pull;
      }
      // length: each segment keeps its length (the pinned end doesn't move)
      for (i = 0; i < n - 1; i++) {
        a = p[i]; b = p[i + 1];
        var r = this.rest(i), dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy);
        if (l < 1e-6) { b.y += 0.01; continue; }
        var e = (l - r) / l, wa = i === 0 && this.attached ? 0 : 0.5, wb = 1 - wa;
        a.x += dx * e * wa; a.y += dy * e * wa; b.x -= dx * e * wb; b.y -= dy * e * wb;
      }
      // stiffness: paper resists bending, so every other point keeps its distance too, a little
      for (i = 0; i < n - 2; i++) {
        a = p[i]; b = p[i + 2];
        var r2 = this.rest(i) + this.rest(i + 1), dx2 = b.x - a.x, dy2 = b.y - a.y, l2 = Math.hypot(dx2, dy2);
        if (l2 < 1e-6 || l2 >= r2) continue;
        var e2 = (l2 - r2) / l2 * 0.18, w2 = i === 0 && this.attached ? 0 : 0.5;
        a.x += dx2 * e2 * w2; a.y += dy2 * e2 * w2; b.x -= dx2 * e2 * (1 - w2); b.y -= dy2 * e2 * (1 - w2);
      }
    }
  };
  // how hard the hand is pulling: how far the hand is from the slot, past the paper's length up to the held point
  Sim.prototype.strain = function () {
    if (this.grab < 0 || !this.attached) return 0;
    var s = this.pts[this.grab] ? this.pts[this.grab].s : 0;
    return Math.hypot(this.gx - this.sx, this.gy - this.sy) - s;
  };
  // tear at the perforation: the points above it stay as the stub; the rest falls free
  Sim.prototype.tear = function () {
    if (!this.attached) return false;
    var p = this.pts, k = 1;
    while (k < p.length && p[k].s < PERF) k++;
    this.pts = p.slice(k);
    if (this.pts.length < 2) { this.pts = []; return false; }
    if (this.grab >= 0) this.grab = Math.max(0, this.grab - k);
    this.attached = false;
    return true;
  };

  // ---- the printed paper, drawn once, at the screen's density
  function printPaper(W, r, dpr) {
    var mono = 'ui-monospace, "SF Mono", "JetBrains Mono", Menlo, Consolas, monospace';
    var rows = [], y = 22;
    function row(h, draw) { rows.push({ y: y, h: h, draw: draw }); y += h; }
    row(30, function (c, t) { c.font = '700 15px ' + mono; c.textAlign = 'center'; c.fillText(r.merchant, W / 2, t + 20); });
    row(22, function (c, t) { c.font = '400 11px ' + mono; c.textAlign = 'center'; c.fillText(r.meta, W / 2, t + 13); });
    row(18, function (c, t) { dashes(c, t + 9); });
    (r.lines || []).forEach(function (l) {
      row(22, function (c, t) {
        c.font = '400 12px ' + mono; c.textAlign = 'left'; c.fillText(l[0], 18, t + 15);
        c.textAlign = 'right'; c.fillText(l[1], W - 18, t + 15);
      });
    });
    row(18, function (c, t) { dashes(c, t + 9); });
    row(34, function (c, t) {
      c.font = '700 17px ' + mono; c.textAlign = 'left'; c.fillText(r.total[0], 18, t + 23);
      c.textAlign = 'right'; c.fillText(r.total[1], W - 18, t + 23);
    });
    if (r.paid) row(20, function (c, t) { c.font = '400 11px ' + mono; c.textAlign = 'left'; c.fillText(r.paid, 18, t + 13); });
    row(18, function (c, t) { dashes(c, t + 9); });
    if (r.footer) row(30, function (c, t) { c.font = '400 12px ' + mono; c.textAlign = 'center'; c.fillText(r.footer, W / 2, t + 19); });
    row(58, function (c, t) { barcode(c, W, t + 8, 42, r.total[1] + r.meta); });
    var H = y + 30;

    var cv = document.createElement('canvas');
    cv.width = Math.ceil(W * dpr); cv.height = Math.ceil(H * dpr);
    var c = cv.getContext('2d');
    c.scale(dpr, dpr);
    // thermal paper: warm white, a breath of grain, a faint sheen across
    c.fillStyle = '#f7f5ef'; c.fillRect(0, 0, W, H);
    var sheen = c.createLinearGradient(0, 0, W, 0);
    sheen.addColorStop(0, 'rgba(0,0,0,.035)'); sheen.addColorStop(.5, 'rgba(255,255,255,.0)'); sheen.addColorStop(1, 'rgba(0,0,0,.05)');
    c.fillStyle = sheen; c.fillRect(0, 0, W, H);
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < W * H / 18; i++) { c.fillStyle = 'rgba(60,50,30,' + (rnd() * 0.05).toFixed(3) + ')'; c.fillRect(rnd() * W, rnd() * H, 1, 1); }
    // the perforation, a row of tiny holes
    c.fillStyle = 'rgba(40,36,30,.28)';
    for (var x = 5; x < W - 3; x += 7) c.fillRect(x, PERF - 0.5, 3, 1);
    // the print: dark grey, the way thermal print is never quite black
    c.fillStyle = 'rgba(32,30,28,.9)'; c.strokeStyle = 'rgba(32,30,28,.55)';
    rows.forEach(function (rw) { rw.draw(c, rw.y); });
    return { canvas: cv, H: H };

    function dashes(c2, yy) { c2.save(); c2.setLineDash([3, 3]); c2.lineWidth = 1; c2.beginPath(); c2.moveTo(18, yy + .5); c2.lineTo(W - 18, yy + .5); c2.stroke(); c2.restore(); }
    function barcode(c2, w, top, h, text) {
      var s = 0, i2, xx = 34, wide;
      for (i2 = 0; i2 < text.length; i2++) s = (s * 31 + text.charCodeAt(i2)) >>> 0;
      while (xx < w - 34) {
        s = (s * 1103515245 + 12345) >>> 0;
        wide = 1 + (s >>> 16) % 3;
        if ((s >>> 8) & 1) c2.fillRect(xx, top, wide, h);
        xx += wide + 1;
      }
    }
  }

  // ---- the piece
  function receipt(host, o) {
    o = o || {};
    var r = {}, k;
    for (k in RECEIPT) r[k] = RECEIPT[k];
    for (k in (o.receipt || {})) if (o.receipt[k] != null) r[k] = o.receipt[k];
    var labels = {};
    for (k in LABELS) labels[k] = (o.labels && o.labels[k]) || LABELS[k];

    host.innerHTML = '<div class="receipt" role="button" tabindex="0"><canvas class="receipt-canvas" aria-hidden="true"></canvas>' +
      '<button class="receipt-again" type="button" hidden></button><span class="receipt-live" aria-live="polite"></span></div>';
    var el = host.firstChild, cv = el.firstChild, again = cv.nextSibling, live = again.nextSibling;
    el.setAttribute('aria-label', labels.tear);
    again.textContent = labels.again;
    var ctx = cv.getContext('2d');

    var W = 0, Hc = 0, dpr = 1, paperW = 264, paper = null, sim = null;
    var state = 'idle';            // idle · printing · ready · torn · gone
    var printed = 0, curl = 0, t = 0, acc = 0, last = 0, raf = 0, onScreen = true, wantPrint = false;
    var tiltTarget = 0, tilt = 0, gyroOn = false, onTilt = null, fall = 0, buzz = 0, pointer = null, auto = null;

    function slotY() { return 64; }
    function layout() {
      var b = el.getBoundingClientRect();
      W = Math.max(1, b.width); Hc = Math.max(1, b.height);
      dpr = Math.min(typeof devicePixelRatio === 'number' ? devicePixelRatio : 1, 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(Hc * dpr);
      var pw = Math.round(clamp(W - 56, 180, 264));
      if (!paper || pw !== paperW) { paperW = pw; paper = printPaper(paperW, r, dpr); }
      if (sim) {
        var dx = W / 2 - sim.sx, dy = slotY() - sim.sy;
        sim.sx += dx; sim.sy += dy;
        sim.pts.forEach(function (p) { p.x += dx; p.px += dx; p.y += dy; p.py += dy; });
      }
      draw();
    }

    function print() {
      if (!W) { wantPrint = true; return; }
      sim = new Sim(W / 2, slotY());
      printed = 0; curl = 0; fall = 0; state = 'printing';
      again.hidden = true; live.textContent = '';
      el.setAttribute('aria-disabled', 'false');
      if (reduce.matches) {
        sim.feed(paper.H);
        // lay it out hanging straight, at rest
        sim.pts.forEach(function (p, i) { p.x = p.px = sim.sx; p.y = p.py = sim.sy + (i === 0 ? 0 : sim.top + D * (i - 1)); });
        printed = paper.H; curl = 1; done();
      }
      run();
    }
    function done() {
      state = 'ready';
      if (o.onPrinted) o.onPrinted();
    }
    function tear() {
      if (state !== 'ready' || !sim) return false;
      sim.measure();
      if (!sim.tear()) return false;
      state = 'torn'; fall = 0;
      live.textContent = labels.torn;
      el.setAttribute('aria-disabled', 'true');
      if (reduce.matches) sim.grab = -1;
      if (o.onTear) o.onTear();
      run();
      return true;
    }
    // Enter, Space, or tear() from code: a hand takes the end and pulls down and a little aside
    function autoTear() {
      if (state !== 'ready' || !sim || auto) return;
      if (reduce.matches) { tear(); return; }
      var n = sim.pts.length, g = n - 1, e = sim.pts[g];
      auto = { t: 0, x: e.x, y: e.y };
      sim.grab = g; sim.gx = e.x; sim.gy = e.y;
      run();
    }

    // the hand
    function local(ev) { var b = cv.getBoundingClientRect(); return { x: ev.clientX - b.left, y: ev.clientY - b.top }; }
    function hit(x, y) {
      if (!sim || sim.pts.length < 2) return -1;
      var best = -1, bd = 1e9, p = sim.pts;
      for (var i = 1; i < p.length; i++) {
        var a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
        var u = ((x - a.x) * dx + (y - a.y) * dy) / (l * l), v = Math.abs((x - a.x) * dy - (y - a.y) * dx) / l;
        if (u < -0.5 || u > 1.5 || v > paperW / 2 + 10) continue;
        var dist = Math.hypot(x - (a.x + dx * u), y - (a.y + dy * u));
        if (dist < bd) { bd = dist; best = i; }
      }
      return best;
    }
    function down(ev) {
      if (o.gyroscope !== false && !gyroOn) gyroscope();
      if (state === 'idle' || state === 'gone') { print(); return; }
      if ((state !== 'ready' && state !== 'printing') || auto) return;
      var q = local(ev), i = hit(q.x, q.y);
      if (i < 0) return;
      pointer = ev.pointerId;
      try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
      sim.grab = i; sim.gx = q.x; sim.gy = q.y;
      ev.preventDefault();
      run();
    }
    function move(ev) {
      if (ev.pointerId !== pointer || !sim) return;
      var q = local(ev); sim.gx = q.x; sim.gy = q.y;
    }
    function up(ev) {
      if (ev.pointerId !== pointer) return;
      pointer = null;
      if (sim) sim.grab = -1;
    }
    function key(ev) {
      if (ev.target !== el) return;
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        if (state === 'idle' || state === 'gone') print(); else autoTear();
      }
    }
    cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    el.addEventListener('keydown', key);
    again.addEventListener('click', function () { print(); el.focus(); });

    // the phone's tilt moves gravity: the paper swings toward the low side
    function gyroscope() {
      if (gyroOn || typeof DeviceOrientationEvent === 'undefined' || o.gyroscope === false) return Promise.resolve(gyroOn);
      gyroOn = true;
      var ask = typeof DeviceOrientationEvent.requestPermission === 'function' ? DeviceOrientationEvent.requestPermission().catch(function () { return 'denied'; }) : Promise.resolve('granted');
      return ask.then(function (a) {
        if (a !== 'granted') { gyroOn = false; return false; }
        onTilt = function (e) { if (e.gamma != null) tiltTarget = clamp(e.gamma, -60, 60) * Math.PI / 180; };
        addEventListener('deviceorientation', onTilt);
        return true;
      });
    }
    function setTilt(deg) { tiltTarget = clamp(+deg || 0, -60, 60) * Math.PI / 180; run(); }

    // ---- time
    function run() { if (!raf && onScreen) { last = 0; raf = requestAnimationFrame(frame); } }
    function frame(now) {
      raf = 0;
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now; t += dt;
      update(dt);
      draw();
      if (state !== 'gone' && state !== 'idle' && onScreen) raf = requestAnimationFrame(frame);
    }
    function update(dt) {
      if (!sim) return;
      tilt += (tiltTarget - tilt) * (1 - Math.exp(-dt * 6));
      if (reduce.matches) tilt = tiltTarget = 0;                 // reduced motion: the paper hangs still
      sim.gravX = Math.sin(tilt); sim.gravY = Math.cos(tilt);
      sim.wind = reduce.matches ? 0 : Math.sin(t * 1.3) * 0.012 + Math.sin(t * 0.47 + 1) * 0.008;
      if (state === 'printing') {
        // a thermal printer feeds in short steps: fast pushes, tiny rests, a longer rest at each printed line
        var phase = (t * 9) % 1, speed = phase < 0.62 ? 300 : 18;
        var dl = Math.min(speed * dt, paper.H - printed);
        if (dl > 0) { sim.feed(dl); printed += dl; buzz = phase < 0.62 ? 1 : 0; }
        curl = Math.min(curl + dt * 0.25, 0.3);
        if (printed >= paper.H - 1e-3) { buzz = 0; done(); }
      } else {
        buzz = 0;
        curl += (1 - curl) * (1 - Math.exp(-dt * 1.8));       // it curls as it cools
      }
      if (auto) {
        auto.t += dt;
        var k2 = ease(auto.t / 0.45);
        sim.gx = auto.x + 26 * k2; sim.gy = auto.y + (TEAR + 30) * k2;
        if (state === 'ready' && auto.t > 1) tear();                   // a stiff paper: tear it anyway
        if (state === 'torn' && auto.t > 0.7) { sim.grab = -1; auto = null; }
      }
      acc += dt;
      while (acc >= STEP) { sim.step(STEP); acc -= STEP; }
      sim.measure();
      if (state === 'ready' && sim.strain() > TEAR) tear();
      if (state === 'torn') {
        fall += dt;
        var gone = reduce.matches ? fall > 0.35 : sim.pts.every(function (p) { return p.y > Hc + 80; }) || fall > 3;
        if (gone) {
          state = 'gone'; sim.pts = []; sim.grab = -1; pointer = null; auto = null;
          again.hidden = false;
        }
      }
    }

    // ---- drawing: the stub and the paper as short quads along the chain, the curl folded in at the end
    function quads() {
      var out = [];
      if (!sim || sim.pts.length < 2) return out;
      var p = sim.pts, n = p.length, end = p[n - 1].s, cx = p[0].x, cy = p[0].y;
      var roll = curl * CURL_MAX, phi = 0;
      for (var i = 0; i < n - 1; i++) {
        var a = p[i], b = p[i + 1], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy);
        if (l < 1e-4) continue;
        var ux = dx / l, uy = dy / l;
        var sm = (a.s + b.s) / 2, c0 = end - CURL;
        phi = sm > c0 ? roll * Math.pow((sm - c0) / CURL, 1.5) : 0;
        var h = l * Math.cos(phi);
        out.push({ x: cx, y: cy, ux: ux, uy: uy, h: h, s0: a.s, s1: b.s, phi: phi });
        cx += ux * h; cy += uy * h;
      }
      return out;
    }
    function draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (!W) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var sx = W / 2, sy = slotY(), hw = paperW / 2;
      var jig = buzz && !reduce.matches ? (Math.random() - 0.5) * 0.6 : 0;
      var q = quads(), off = paper ? paper.H - (sim && sim.attached ? sim.length() : paper.H) : 0;
      var alpha = state === 'torn' && reduce.matches ? Math.max(0, 1 - fall / 0.35) : 1;

      // the stub left in the slot, with its torn edge
      if (state === 'torn' || state === 'gone') {
        ctx.drawImage(paper.canvas, 0, 0, paperW * dpr, PERF * dpr, sx - hw, sy, paperW, PERF);
        zigzag(sx - hw, sy + PERF, paperW, -1);
      }
      if (q.length && paper) {
        ctx.globalAlpha = alpha;
        // a soft shadow under the paper: the shape is drawn far off to the left and only its shadow lands here
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 22 * dpr; ctx.shadowOffsetY = 14 * dpr; ctx.shadowOffsetX = 10000 * dpr;
        ctx.translate(-10000, 0);
        ctx.fillStyle = '#000';
        ctx.beginPath();
        q.forEach(function (s, i) { var nx = -s.uy * hw, ny = s.ux * hw; if (i === 0) ctx.moveTo(s.x + nx, s.y + ny); else ctx.lineTo(s.x + nx, s.y + ny); });
        for (var j = q.length - 1; j >= 0; j--) { var s = q[j], ex = s.x + s.ux * s.h, ey = s.y + s.uy * s.h; ctx.lineTo(ex - (-s.uy) * hw, ey - s.ux * hw); }
        ctx.closePath(); ctx.globalAlpha = alpha * 0.55; ctx.fill();
        ctx.restore();
        ctx.globalAlpha = alpha;
        // the paper, a slice of the print in each quad; past a quarter turn the curl shows the paper's back
        q.forEach(function (s) {
          var hgt = Math.abs(s.h), up = s.h < 0;
          if (hgt < 0.05) return;
          var ang = Math.atan2(s.uy, s.ux) - Math.PI / 2;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.translate(s.x, s.y); ctx.rotate(ang);
          var y0 = up ? -hgt : 0, over = 0.6;
          if (up) {
            ctx.fillStyle = '#e9e5db'; ctx.fillRect(-hw, y0 - over / 2, paperW, hgt + over);
          } else {
            var r0 = (s.s0 + off) * dpr, r1 = (s.s1 + off) * dpr;
            if (r1 > r0) ctx.drawImage(paper.canvas, 0, r0, paperW * dpr, Math.max(0.5, r1 - r0), -hw, y0, paperW, hgt + over);
          }
          // light from above and in front: the roll darkens as it turns away, and lights up on its back
          var lit = Math.cos(s.phi - 0.35), shade = up ? 0.18 + 0.12 * (1 - Math.abs(lit)) : 0.24 * (1 - clamp(lit, 0, 1));
          if (shade > 0.01) { ctx.fillStyle = 'rgba(20,16,10,' + shade.toFixed(3) + ')'; ctx.fillRect(-hw, y0 - over / 2, paperW, hgt + over); }
        });
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        // the torn edge on the piece that fell
        if (sim && !sim.attached && q.length) {
          var f = q[0];
          ctx.translate(f.x, f.y); ctx.rotate(Math.atan2(f.uy, f.ux) - Math.PI / 2);
          zigzag(-hw, 0, paperW, 1);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        ctx.globalAlpha = 1;
      }
      // the slot, drawn last so the paper comes out of it
      ctx.save();
      ctx.translate(jig, 0);
      var sw = paperW + 40;
      round(sx - sw / 2, sy - 9, sw, 16, 8);
      var gr = ctx.createLinearGradient(0, sy - 9, 0, sy + 7);
      gr.addColorStop(0, '#2c2c30'); gr.addColorStop(1, '#0a0a0b');
      ctx.fillStyle = gr; ctx.fill();
      ctx.fillStyle = '#000'; round(sx - hw - 6, sy - 2, paperW + 12, 4, 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.09)'; ctx.fillRect(sx - sw / 2 + 8, sy + 7, sw - 16, 1);
      ctx.restore();
    }
    function round(x, y, w, h, rr) {
      ctx.beginPath(); ctx.moveTo(x + rr, y); ctx.arcTo(x + w, y, x + w, y + h, rr); ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr); ctx.arcTo(x, y, x + w, y, rr); ctx.closePath();
    }
    // cut the torn edge at line y: little teeth of paper taken away (inward: 1 when the paper lies below the line, -1 above)
    function zigzag(x, y, w, inward) {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.moveTo(x - 2, y - inward);
      for (var xx = 0, i = 0; xx <= w + 4; xx += 3.5, i++) ctx.lineTo(x + xx, y + inward * (i % 2 ? 0 : 1 + ((i * 7) % 5) * 0.35));
      ctx.lineTo(x + w + 2, y - inward); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(layout) : null;
    if (ro) ro.observe(el);
    var io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(function (en) {
      onScreen = en[0].isIntersecting;
      if (onScreen && state === 'idle' && o.autoplay !== false) print();
      else if (onScreen) run();
    }) : null;
    if (io) io.observe(el);
    layout();
    if (wantPrint) print();
    if (!io && o.autoplay !== false) print();

    return {
      element: el,
      print: print,
      tear: function () { autoTear(); },
      tilt: setTilt,
      gyroscope: gyroscope,
      get state() { return state; },
      destroy: function () {
        cancelAnimationFrame(raf); raf = 0;
        if (ro) ro.disconnect(); if (io) io.disconnect();
        if (onTilt) removeEventListener('deviceorientation', onTilt);
        host.innerHTML = '';
      }
    };
  }

  window.receipt = receipt;
  window.ReceiptSim = Sim;
})();
